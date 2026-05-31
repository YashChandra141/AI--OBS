"use client";

import { useMemo, useState } from "react";
import { RecordingCard } from "@/components/recording-card";
import { useRecorder } from "@/lib/use-recorder";
import { formatDuration } from "@/lib/format";
import type { RecordingSource } from "@/lib/types";

const sources: { id: RecordingSource; label: string }[] = [
  { id: "screen", label: "Full screen" },
  { id: "window", label: "Window" },
  { id: "tab", label: "Browser tab" },
];

export function RecorderStudio() {
  const {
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
    setError,
  } = useRecorder();
  const [source, setSource] = useState<RecordingSource>("screen");
  const [withMic, setWithMic] = useState(true);
  const [withWebcam, setWithWebcam] = useState(false);
  const [query, setQuery] = useState("");

  const options = useMemo(
    () => ({ source, withMic, withWebcam }),
    [source, withMic, withWebcam],
  );

  const isRecording = phase === "recording";
  const isPaused = phase === "paused";
  const isActive = isRecording || isPaused || phase === "countdown";

  const filtered = useMemo(() => {
    const term = query.trim().toLowerCase();
    if (!term) return recordings;
    return recordings.filter((rec) => {
      const haystack = [
        rec.title,
        rec.analysis?.summary ?? "",
        rec.analysis?.keywords?.join(" ") ?? "",
        rec.analysis?.transcript?.map((s) => s.text).join(" ") ?? "",
      ]
        .join(" ")
        .toLowerCase();
      return haystack.includes(term);
    });
  }, [query, recordings]);

  return (
    <section className="space-y-8">
      <div className="grid gap-6 lg:grid-cols-[0.95fr_1.05fr]">
        <div className="rounded-3xl border border-white/10 bg-slate-950/60 p-6">
          <h2 className="text-lg font-semibold">Recorder</h2>
          <p className="mt-1 text-sm text-slate-400">
            Capture is local-first. Recordings are saved to your browser before
            any upload.
          </p>

          <div className="mt-5 space-y-5">
            <div>
              <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-400">
                Source
              </p>
              <div className="flex flex-wrap gap-2">
                {sources.map((item) => (
                  <button
                    className={`rounded-lg px-3 py-1.5 text-sm transition ${
                      source === item.id
                        ? "bg-sky-500 text-white"
                        : "bg-white/5 text-slate-300 hover:bg-white/10"
                    }`}
                    disabled={isActive}
                    key={item.id}
                    onClick={() => setSource(item.id)}
                    type="button"
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex flex-wrap gap-4">
              <label className="flex items-center gap-2 text-sm text-slate-200">
                <input
                  checked={withMic}
                  disabled={isActive}
                  onChange={(event) => setWithMic(event.target.checked)}
                  type="checkbox"
                />
                Microphone
              </label>
              <label className="flex items-center gap-2 text-sm text-slate-200">
                <input
                  checked={withWebcam}
                  disabled={isActive}
                  onChange={(event) => setWithWebcam(event.target.checked)}
                  type="checkbox"
                />
                Webcam overlay
              </label>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              {!isActive && (
                <button
                  className="rounded-xl bg-sky-500 px-5 py-2.5 text-sm font-semibold text-white hover:bg-sky-400"
                  onClick={() => beginRecording(options)}
                  type="button"
                >
                  Start recording
                </button>
              )}

              {isRecording && (
                <button
                  className="rounded-xl bg-amber-500 px-5 py-2.5 text-sm font-semibold text-white hover:bg-amber-400"
                  onClick={pause}
                  type="button"
                >
                  Pause
                </button>
              )}

              {isPaused && (
                <button
                  className="rounded-xl bg-emerald-500 px-5 py-2.5 text-sm font-semibold text-white hover:bg-emerald-400"
                  onClick={resume}
                  type="button"
                >
                  Resume
                </button>
              )}

              {(isRecording || isPaused) && (
                <button
                  className="rounded-xl bg-rose-500 px-5 py-2.5 text-sm font-semibold text-white hover:bg-rose-400"
                  onClick={() => stop(options)}
                  type="button"
                >
                  Stop
                </button>
              )}

              {isActive && (
                <div className="flex items-center gap-2 text-sm text-slate-300">
                  <span className="inline-block h-2.5 w-2.5 animate-pulse rounded-full bg-rose-500" />
                  <span className="font-mono">{formatDuration(elapsedMs)}</span>
                  <span className="text-slate-500">
                    {chunkCount} chunks saved
                  </span>
                </div>
              )}
            </div>

            {error && (
              <p className="rounded-lg bg-rose-500/10 px-3 py-2 text-sm text-rose-200">
                {error}
              </p>
            )}
          </div>
        </div>

        <div className="relative overflow-hidden rounded-3xl border border-white/10 bg-black">
          <video
            className="aspect-video w-full bg-black object-contain"
            muted
            playsInline
            ref={previewVideoRef}
          />
          {withWebcam && (
            <video
              className="absolute bottom-4 right-4 h-28 w-44 rounded-xl border border-white/20 object-cover shadow-lg"
              muted
              playsInline
              ref={webcamVideoRef}
            />
          )}
          {phase === "countdown" && (
            <div className="absolute inset-0 flex items-center justify-center bg-black/70">
              <span className="text-7xl font-bold text-white">{countdown}</span>
            </div>
          )}
          {phase === "idle" && (
            <div className="absolute inset-0 flex items-center justify-center text-sm text-slate-500">
              Live preview appears here while recording
            </div>
          )}
        </div>
      </div>

      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-lg font-semibold">
            Library ({recordings.length})
          </h2>
          <input
            className="w-full max-w-sm rounded-lg border border-white/10 bg-white/5 px-3 py-2 text-sm text-slate-100 outline-none placeholder:text-slate-500 focus:border-sky-500"
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search titles, transcripts, keywords..."
            value={query}
          />
        </div>

        {filtered.length === 0 ? (
          <p className="rounded-2xl border border-dashed border-white/10 bg-white/[0.02] p-8 text-center text-sm text-slate-400">
            {recordings.length === 0
              ? "No recordings yet. Start a recording to build your library."
              : "No recordings match your search."}
          </p>
        ) : (
          <div className="grid gap-5 md:grid-cols-2">
            {filtered.map((recording) => (
              <RecordingCard
                key={recording.id}
                onDelete={remove}
                onError={setError}
                onPatch={patchLocal}
                recording={recording}
              />
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
