"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { RecorderEngine, type RecorderOptions } from "@/lib/recorder-engine";
import {
  deleteRecording as deleteLocal,
  listRecordings,
  saveRecording,
  updateRecordingMeta,
} from "@/lib/local-store";
import type { LocalRecording, RecordingMeta } from "@/lib/types";

type Phase = "idle" | "countdown" | "recording" | "paused" | "processing";

function createId(): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return crypto.randomUUID();
  }
  return `rec_${Date.now()}_${Math.random().toString(36).slice(2)}`;
}

export function useRecorder() {
  const engineRef = useRef<RecorderEngine | null>(null);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const previewVideoRef = useRef<HTMLVideoElement | null>(null);
  const webcamVideoRef = useRef<HTMLVideoElement | null>(null);

  const [phase, setPhase] = useState<Phase>("idle");
  const [countdown, setCountdown] = useState(0);
  const [elapsedMs, setElapsedMs] = useState(0);
  const [chunkCount, setChunkCount] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [recordings, setRecordings] = useState<LocalRecording[]>([]);

  const refresh = useCallback(async () => {
    try {
      const items = await listRecordings();
      setRecordings(items);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load library");
    }
  }, []);

  useEffect(() => {
    // Loading persisted recordings from IndexedDB on mount is a valid
    // external-system sync; refresh batches its setState after the async read.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void refresh();
  }, [refresh]);

  useEffect(() => {
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
      engineRef.current?.cleanup();
    };
  }, []);

  const startTimer = useCallback((base: number) => {
    if (timerRef.current) clearInterval(timerRef.current);
    const start = Date.now() - base;
    timerRef.current = setInterval(() => {
      setElapsedMs(Date.now() - start);
    }, 250);
  }, []);

  const stopTimer = useCallback(() => {
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  const beginRecording = useCallback(
    async (options: RecorderOptions, countdownSeconds = 3) => {
      setError(null);
      const engine = new RecorderEngine();
      engineRef.current = engine;
      engine.onChunk = (_chunk, index) => setChunkCount(index + 1);

      try {
        await engine.prepare(options);
      } catch (err) {
        engine.cleanup();
        engineRef.current = null;
        setError(
          err instanceof Error ? err.message : "Permission denied or cancelled",
        );
        return;
      }

      if (previewVideoRef.current) {
        previewVideoRef.current.srcObject = engine.getDisplayStream();
        void previewVideoRef.current.play().catch(() => undefined);
      }
      if (webcamVideoRef.current && engine.getWebcamStream()) {
        webcamVideoRef.current.srcObject = engine.getWebcamStream();
        void webcamVideoRef.current.play().catch(() => undefined);
      }

      setChunkCount(0);
      setElapsedMs(0);

      for (let n = countdownSeconds; n > 0; n -= 1) {
        setPhase("countdown");
        setCountdown(n);
        await new Promise((resolve) => setTimeout(resolve, 1000));
        if (engineRef.current !== engine) return;
      }

      engine.start();
      setPhase("recording");
      startTimer(0);
    },
    [startTimer],
  );

  const pause = useCallback(() => {
    engineRef.current?.pause();
    stopTimer();
    setPhase("paused");
  }, [stopTimer]);

  const resume = useCallback(() => {
    engineRef.current?.resume();
    startTimer(elapsedMs);
    setPhase("recording");
  }, [elapsedMs, startTimer]);

  const stop = useCallback(
    async (options: RecorderOptions): Promise<LocalRecording | null> => {
      const engine = engineRef.current;
      if (!engine) return null;
      stopTimer();
      setPhase("processing");

      const result = await engine.stop();
      engineRef.current = null;
      if (previewVideoRef.current) previewVideoRef.current.srcObject = null;
      if (webcamVideoRef.current) webcamVideoRef.current.srcObject = null;

      const recording: LocalRecording = {
        id: createId(),
        title: `Recording ${new Date().toLocaleString()}`,
        source: options.source,
        durationMs: result.durationMs,
        sizeBytes: result.blob.size,
        mimeType: result.mimeType,
        createdAt: Date.now(),
        status: "local",
        hasMic: options.withMic,
        hasWebcam: options.withWebcam,
        blob: result.blob,
      };

      try {
        await saveRecording(recording);
        await refresh();
      } catch (err) {
        setError(err instanceof Error ? err.message : "Failed to save locally");
      }

      setPhase("idle");
      setElapsedMs(0);
      setChunkCount(0);
      return recording;
    },
    [refresh, stopTimer],
  );

  const remove = useCallback(
    async (id: string) => {
      await deleteLocal(id);
      await refresh();
    },
    [refresh],
  );

  const patchLocal = useCallback(
    async (id: string, patch: Partial<RecordingMeta>) => {
      await updateRecordingMeta(id, patch);
      await refresh();
    },
    [refresh],
  );

  return {
    phase,
    countdown,
    elapsedMs,
    chunkCount,
    error,
    recordings,
    previewVideoRef,
    webcamVideoRef,
    beginRecording,
    pause,
    resume,
    stop,
    remove,
    patchLocal,
    refresh,
    setError,
  };
}
