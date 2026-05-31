"use client";

import type { LocalRecording, RecordingMeta } from "@/lib/types";

function ext(mimeType: string): string {
  return mimeType.includes("mp4") ? "mp4" : "webm";
}

export async function uploadRecording(
  recording: LocalRecording,
  onProgress?: (fraction: number) => void,
): Promise<RecordingMeta> {
  const form = new FormData();
  const filename = `${recording.id}.${ext(recording.mimeType)}`;
  form.append("file", recording.blob, filename);
  form.append("id", recording.id);
  form.append("title", recording.title);
  form.append("source", recording.source);
  form.append("durationMs", String(recording.durationMs));
  form.append("createdAt", String(recording.createdAt));
  form.append("hasMic", String(recording.hasMic));
  form.append("hasWebcam", String(recording.hasWebcam));

  const meta = await new Promise<RecordingMeta>((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open("POST", "/api/recordings");
    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable && onProgress) {
        onProgress(event.loaded / event.total);
      }
    };
    xhr.onload = () => {
      if (xhr.status >= 200 && xhr.status < 300) {
        resolve(JSON.parse(xhr.responseText).recording as RecordingMeta);
      } else {
        reject(new Error(`Upload failed with status ${xhr.status}`));
      }
    };
    xhr.onerror = () => reject(new Error("Network error during upload"));
    xhr.send(form);
  });

  onProgress?.(1);
  return meta;
}

export async function analyzeRecording(
  recording: LocalRecording,
): Promise<RecordingMeta> {
  const form = new FormData();
  const filename = `${recording.id}.${ext(recording.mimeType)}`;
  form.append("file", recording.blob, filename);

  const response = await fetch(`/api/recordings/${recording.id}/analyze`, {
    method: "POST",
    body: form,
  });

  if (!response.ok) {
    const payload = await response.json().catch(() => ({}));
    throw new Error(payload.error ?? `Analysis failed (${response.status})`);
  }

  const data = await response.json();
  return data.recording as RecordingMeta;
}

export async function searchRemoteRecordings(
  query: string,
): Promise<RecordingMeta[]> {
  const response = await fetch(
    `/api/recordings?q=${encodeURIComponent(query)}`,
  );
  if (!response.ok) throw new Error("Search failed");
  const data = await response.json();
  return data.recordings as RecordingMeta[];
}
