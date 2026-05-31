"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { AnalysisPanel } from "@/components/analysis-panel";
import { analyzeRecording, uploadRecording } from "@/lib/client-api";
import { formatBytes, formatDate, formatDuration } from "@/lib/format";
import type { LocalRecording, RecordingMeta } from "@/lib/types";

type Busy = "idle" | "uploading" | "analyzing";

const statusStyles: Record<string, string> = {
  local: "bg-slate-500/20 text-slate-200",
  uploading: "bg-amber-500/20 text-amber-200",
  uploaded: "bg-sky-500/20 text-sky-200",
  processing: "bg-violet-500/20 text-violet-200",
  ready: "bg-emerald-500/20 text-emerald-200",
  failed: "bg-rose-500/20 text-rose-200",
};

export function RecordingCard({
  recording,
  onPatch,
  onDelete,
  onError,
}: {
  recording: LocalRecording;
  onPatch: (id: string, patch: Partial<RecordingMeta>) => void;
  onDelete: (id: string) => void;
  onError: (message: string) => void;
}) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [busy, setBusy] = useState<Busy>("idle");
  const [progress, setProgress] = useState(0);
  const [title, setTitle] = useState(recording.title);

  const url = useMemo(
    () => URL.createObjectURL(recording.blob),
    [recording.blob],
  );

  useEffect(() => {
    return () => URL.revokeObjectURL(url);
  }, [url]);

  const seek = (seconds: number) => {
    if (videoRef.current) {
      videoRef.current.currentTime = seconds;
      void videoRef.current.play().catch(() => undefined);
    }
  };

  const download = () => {
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = `${title || "recording"}.${
      recording.mimeType.includes("mp4") ? "mp4" : "webm"
    }`;
    anchor.click();
  };

  const handleUpload = async () => {
    setBusy("uploading");
    setProgress(0);
    onPatch(recording.id, { status: "uploading" });
    try {
      const meta = await uploadRecording(recording, setProgress);
      onPatch(recording.id, { status: meta.status, remoteUrl: meta.remoteUrl });
    } catch (err) {
      onPatch(recording.id, { status: "failed" });
      onError(err instanceof Error ? err.message : "Upload failed");
    } finally {
      setBusy("idle");
    }
  };

  const handleAnalyze = async () => {
    setBusy("analyzing");
    onPatch(recording.id, { status: "processing" });
    try {
      if (recording.status === "local") {
        await uploadRecording(recording);
      }
      const meta = await analyzeRecording(recording);
      onPatch(recording.id, {
        status: meta.status,
        title: meta.title,
        analysis: meta.analysis,
      });
      setTitle(meta.title);
    } catch (err) {
      onPatch(recording.id, { status: "failed" });
      onError(err instanceof Error ? err.message : "Analysis failed");
    } finally {
      setBusy("idle");
    }
  };

  return (
    <article className="overflow-hidden rounded-2xl border border-white/10 bg-slate-950/50">
      <video
        className="aspect-video w-full bg-black"
        controls
        ref={videoRef}
        src={url}
      />
      <div className="space-y-3 p-4">
        <div className="flex items-start justify-between gap-3">
          <input
            className="w-full bg-transparent text-sm font-medium text-slate-100 outline-none focus:border-b focus:border-sky-500"
            onBlur={() => onPatch(recording.id, { title })}
            onChange={(event) => setTitle(event.target.value)}
            value={title}
          />
          <span
            className={`shrink-0 rounded-full px-2 py-0.5 text-[11px] font-medium ${
              statusStyles[recording.status] ?? statusStyles.local
            }`}
          >
            {recording.status}
          </span>
        </div>

        <div className="flex flex-wrap gap-x-3 gap-y-1 text-xs text-slate-400">
          <span>{formatDuration(recording.durationMs)}</span>
          <span>{formatBytes(recording.sizeBytes)}</span>
          <span>{formatDate(recording.createdAt)}</span>
          <span className="uppercase">{recording.source}</span>
          {recording.hasMic && <span>mic</span>}
          {recording.hasWebcam && <span>webcam</span>}
        </div>

        {busy === "uploading" && (
          <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/10">
            <div
              className="h-full bg-sky-500 transition-all"
              style={{ width: `${Math.round(progress * 100)}%` }}
            />
          </div>
        )}

        <div className="flex flex-wrap gap-2">
          <button
            className="rounded-lg bg-white/5 px-3 py-1.5 text-xs text-slate-200 hover:bg-white/10"
            onClick={download}
            type="button"
          >
            Download
          </button>
          <button
            className="rounded-lg bg-sky-500/90 px-3 py-1.5 text-xs font-medium text-white hover:bg-sky-500 disabled:opacity-50"
            disabled={busy !== "idle"}
            onClick={handleUpload}
            type="button"
          >
            {busy === "uploading" ? "Uploading..." : "Upload"}
          </button>
          <button
            className="rounded-lg bg-violet-500/90 px-3 py-1.5 text-xs font-medium text-white hover:bg-violet-500 disabled:opacity-50"
            disabled={busy !== "idle"}
            onClick={handleAnalyze}
            type="button"
          >
            {busy === "analyzing" ? "Analyzing..." : "Transcribe & summarize"}
          </button>
          <button
            className="ml-auto rounded-lg px-3 py-1.5 text-xs text-rose-300 hover:bg-rose-500/10"
            onClick={() => onDelete(recording.id)}
            type="button"
          >
            Delete
          </button>
        </div>

        {recording.analysis && (
          <div className="rounded-xl border border-white/10 bg-white/[0.02] p-3">
            <AnalysisPanel analysis={recording.analysis} onSeek={seek} />
          </div>
        )}
      </div>
    </article>
  );
}
