import { NextResponse } from "next/server";
import { randomUUID } from "node:crypto";
import {
  listServerRecordings,
  saveVideo,
  searchRecordings,
  upsertRecording,
} from "@/lib/server-store";
import type { RecordingMeta, RecordingSource } from "@/lib/types";

export const runtime = "nodejs";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const query = searchParams.get("q");
  const records = query
    ? await searchRecordings(query)
    : await listServerRecordings();
  return NextResponse.json({ recordings: records });
}

export async function POST(request: Request) {
  const form = await request.formData();
  const file = form.get("file");
  if (!(file instanceof File)) {
    return NextResponse.json({ error: "Missing file" }, { status: 400 });
  }

  const id = (form.get("id") as string | null) ?? randomUUID();
  const mimeType = file.type || "video/webm";
  const extension = mimeType.includes("mp4") ? "mp4" : "webm";
  const bytes = Buffer.from(await file.arrayBuffer());
  const remoteUrl = await saveVideo(id, bytes, extension);

  const meta: RecordingMeta = {
    id,
    title: (form.get("title") as string | null) ?? "Untitled recording",
    source: ((form.get("source") as string | null) ?? "screen") as RecordingSource,
    durationMs: Number(form.get("durationMs") ?? 0),
    sizeBytes: bytes.byteLength,
    mimeType,
    createdAt: Number(form.get("createdAt") ?? Date.now()),
    status: "uploaded",
    hasMic: form.get("hasMic") === "true",
    hasWebcam: form.get("hasWebcam") === "true",
    remoteUrl,
  };

  await upsertRecording(meta);
  return NextResponse.json({ recording: meta });
}
