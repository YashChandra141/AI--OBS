"use client";

import { useState } from "react";
import { formatTimestamp } from "@/lib/format";
import type { RecordingAnalysis } from "@/lib/types";

export function AnalysisPanel({
  analysis,
  onSeek,
}: {
  analysis: RecordingAnalysis;
  onSeek?: (seconds: number) => void;
}) {
  const [tab, setTab] = useState<"summary" | "chapters" | "transcript">(
    "summary",
  );

  const tabs = [
    { id: "summary", label: "Summary" },
    { id: "chapters", label: `Chapters (${analysis.chapters.length})` },
    { id: "transcript", label: "Transcript" },
  ] as const;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2">
        {tabs.map((item) => (
          <button
            className={`rounded-full px-3 py-1.5 text-xs font-medium transition ${
              tab === item.id
                ? "bg-sky-500 text-white"
                : "bg-white/5 text-slate-300 hover:bg-white/10"
            }`}
            key={item.id}
            onClick={() => setTab(item.id)}
            type="button"
          >
            {item.label}
          </button>
        ))}
      </div>

      {tab === "summary" && (
        <div className="space-y-4">
          <p className="text-sm leading-6 text-slate-200">{analysis.summary}</p>
          {analysis.actionItems.length > 0 && (
            <div>
              <h4 className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-400">
                Action items
              </h4>
              <ul className="space-y-1.5">
                {analysis.actionItems.map((item, index) => (
                  <li
                    className="flex gap-2 text-sm text-slate-200"
                    key={index}
                  >
                    <span className="text-sky-400">-</span>
                    {item}
                  </li>
                ))}
              </ul>
            </div>
          )}
          {analysis.keywords.length > 0 && (
            <div className="flex flex-wrap gap-2">
              {analysis.keywords.map((keyword) => (
                <span
                  className="rounded-full bg-white/5 px-2.5 py-1 text-xs text-slate-300"
                  key={keyword}
                >
                  {keyword}
                </span>
              ))}
            </div>
          )}
        </div>
      )}

      {tab === "chapters" && (
        <ul className="space-y-1.5">
          {analysis.chapters.length === 0 && (
            <li className="text-sm text-slate-400">No chapters detected.</li>
          )}
          {analysis.chapters.map((chapter, index) => (
            <li key={index}>
              <button
                className="flex w-full items-center gap-3 rounded-lg px-2 py-2 text-left text-sm text-slate-200 hover:bg-white/5"
                onClick={() => onSeek?.(chapter.start)}
                type="button"
              >
                <span className="rounded bg-sky-500/20 px-2 py-0.5 font-mono text-xs text-sky-200">
                  {formatTimestamp(chapter.start)}
                </span>
                {chapter.title}
              </button>
            </li>
          ))}
        </ul>
      )}

      {tab === "transcript" && (
        <div className="max-h-72 space-y-2 overflow-y-auto pr-2">
          {analysis.transcript.map((segment, index) => (
            <button
              className="flex w-full gap-3 rounded-lg px-2 py-1.5 text-left text-sm hover:bg-white/5"
              key={index}
              onClick={() => onSeek?.(segment.start)}
              type="button"
            >
              <span className="shrink-0 font-mono text-xs text-slate-500">
                {formatTimestamp(segment.start)}
              </span>
              <span className="text-slate-200">{segment.text}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
