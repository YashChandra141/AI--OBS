"use client";

import type { RecordingSource } from "@/lib/types";

export interface RecorderOptions {
  source: RecordingSource;
  withMic: boolean;
  withWebcam: boolean;
}

export interface RecorderResult {
  blob: Blob;
  mimeType: string;
  durationMs: number;
}

const PREFERRED_MIME_TYPES = [
  "video/webm;codecs=vp9,opus",
  "video/webm;codecs=vp8,opus",
  "video/webm",
  "video/mp4",
];

function pickMimeType(): string {
  if (typeof MediaRecorder === "undefined") return "video/webm";
  for (const type of PREFERRED_MIME_TYPES) {
    if (MediaRecorder.isTypeSupported(type)) return type;
  }
  return "video/webm";
}

const displaySurfaceBySource: Record<RecordingSource, string> = {
  screen: "monitor",
  window: "window",
  tab: "browser",
};

export class RecorderEngine {
  private recorder: MediaRecorder | null = null;
  private chunks: Blob[] = [];
  private displayStream: MediaStream | null = null;
  private micStream: MediaStream | null = null;
  private webcamStream: MediaStream | null = null;
  private audioContext: AudioContext | null = null;
  private mixedStream: MediaStream | null = null;
  private startedAt = 0;
  private pausedAccumMs = 0;
  private pausedAt = 0;
  private mimeType = "video/webm";

  onChunk?: (chunk: Blob, index: number) => void;

  getWebcamStream(): MediaStream | null {
    return this.webcamStream;
  }

  getDisplayStream(): MediaStream | null {
    return this.displayStream;
  }

  async prepare(options: RecorderOptions): Promise<MediaStream> {
    this.displayStream = await navigator.mediaDevices.getDisplayMedia({
      video: {
        displaySurface: displaySurfaceBySource[options.source],
      } as MediaTrackConstraints,
      audio: true,
    });

    if (options.withMic) {
      this.micStream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
        },
      });
    }

    if (options.withWebcam) {
      this.webcamStream = await navigator.mediaDevices.getUserMedia({
        video: { width: 640, height: 360 },
      });
    }

    return this.displayStream;
  }

  private buildRecordingStream(): MediaStream {
    if (!this.displayStream) {
      throw new Error("Display stream is not ready. Call prepare first.");
    }

    const videoTrack = this.displayStream.getVideoTracks()[0];
    const audioTracks: MediaStreamTrack[] = [];

    const displayAudio = this.displayStream.getAudioTracks();
    const micAudio = this.micStream?.getAudioTracks() ?? [];

    if (displayAudio.length > 0 || micAudio.length > 0) {
      this.audioContext = new AudioContext();
      const destination = this.audioContext.createMediaStreamDestination();

      const connect = (stream: MediaStream) => {
        if (stream.getAudioTracks().length === 0) return;
        const source = this.audioContext!.createMediaStreamSource(stream);
        source.connect(destination);
      };

      if (displayAudio.length > 0) connect(this.displayStream);
      if (micAudio.length > 0 && this.micStream) connect(this.micStream);

      audioTracks.push(...destination.stream.getAudioTracks());
    }

    this.mixedStream = new MediaStream([videoTrack, ...audioTracks]);
    return this.mixedStream;
  }

  start(timesliceMs = 3000): void {
    const stream = this.buildRecordingStream();
    this.mimeType = pickMimeType();
    this.chunks = [];
    this.pausedAccumMs = 0;

    this.recorder = new MediaRecorder(stream, { mimeType: this.mimeType });
    this.recorder.ondataavailable = (event) => {
      if (event.data && event.data.size > 0) {
        this.chunks.push(event.data);
        this.onChunk?.(event.data, this.chunks.length - 1);
      }
    };

    const [videoTrack] = stream.getVideoTracks();
    videoTrack?.addEventListener("ended", () => {
      if (this.recorder && this.recorder.state !== "inactive") {
        this.recorder.stop();
      }
    });

    this.startedAt = Date.now();
    this.recorder.start(timesliceMs);
  }

  pause(): void {
    if (this.recorder?.state === "recording") {
      this.recorder.pause();
      this.pausedAt = Date.now();
    }
  }

  resume(): void {
    if (this.recorder?.state === "paused") {
      this.pausedAccumMs += Date.now() - this.pausedAt;
      this.recorder.resume();
    }
  }

  get state(): RecordingState | "idle" {
    return this.recorder?.state ?? "idle";
  }

  async stop(): Promise<RecorderResult> {
    if (!this.recorder) {
      throw new Error("Recorder was never started.");
    }

    const recorder = this.recorder;
    const durationMs = Date.now() - this.startedAt - this.pausedAccumMs;

    const blob = await new Promise<Blob>((resolve) => {
      recorder.onstop = () => {
        resolve(new Blob(this.chunks, { type: this.mimeType }));
      };
      if (recorder.state !== "inactive") recorder.stop();
      else resolve(new Blob(this.chunks, { type: this.mimeType }));
    });

    this.cleanup();
    return { blob, mimeType: this.mimeType, durationMs };
  }

  cleanup(): void {
    this.displayStream?.getTracks().forEach((track) => track.stop());
    this.micStream?.getTracks().forEach((track) => track.stop());
    this.webcamStream?.getTracks().forEach((track) => track.stop());
    if (this.audioContext && this.audioContext.state !== "closed") {
      void this.audioContext.close();
    }
    this.displayStream = null;
    this.micStream = null;
    this.webcamStream = null;
    this.mixedStream = null;
    this.audioContext = null;
    this.recorder = null;
  }
}
