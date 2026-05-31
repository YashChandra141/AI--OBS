import { promises as fs } from "node:fs";
import path from "node:path";
import type { RecordingAnalysis, RecordingMeta } from "@/lib/types";

const DATA_DIR = path.join(process.cwd(), "uploads");
const INDEX_FILE = path.join(DATA_DIR, "index.json");

async function ensureDir(): Promise<void> {
  await fs.mkdir(DATA_DIR, { recursive: true });
}

async function readIndex(): Promise<RecordingMeta[]> {
  try {
    const raw = await fs.readFile(INDEX_FILE, "utf8");
    return JSON.parse(raw) as RecordingMeta[];
  } catch {
    return [];
  }
}

async function writeIndex(records: RecordingMeta[]): Promise<void> {
  await ensureDir();
  await fs.writeFile(INDEX_FILE, JSON.stringify(records, null, 2), "utf8");
}

export async function listServerRecordings(): Promise<RecordingMeta[]> {
  const records = await readIndex();
  return records.sort((a, b) => b.createdAt - a.createdAt);
}

export async function getServerRecording(
  id: string,
): Promise<RecordingMeta | undefined> {
  const records = await readIndex();
  return records.find((record) => record.id === id);
}

export async function saveVideo(
  id: string,
  bytes: Buffer,
  extension: string,
): Promise<string> {
  await ensureDir();
  const filename = `${id}.${extension}`;
  await fs.writeFile(path.join(DATA_DIR, filename), bytes);
  return `/api/recordings/${id}/video`;
}

export async function readVideo(
  id: string,
): Promise<{ bytes: Buffer; mimeType: string } | undefined> {
  const record = await getServerRecording(id);
  if (!record) return undefined;
  const extension = record.mimeType.includes("mp4") ? "mp4" : "webm";
  try {
    const bytes = await fs.readFile(path.join(DATA_DIR, `${id}.${extension}`));
    return { bytes, mimeType: record.mimeType };
  } catch {
    return undefined;
  }
}

export async function upsertRecording(
  meta: RecordingMeta,
): Promise<RecordingMeta> {
  const records = await readIndex();
  const index = records.findIndex((record) => record.id === meta.id);
  if (index >= 0) records[index] = meta;
  else records.push(meta);
  await writeIndex(records);
  return meta;
}

export async function patchRecording(
  id: string,
  patch: Partial<RecordingMeta> & { analysis?: RecordingAnalysis },
): Promise<RecordingMeta | undefined> {
  const records = await readIndex();
  const index = records.findIndex((record) => record.id === id);
  if (index < 0) return undefined;
  records[index] = { ...records[index], ...patch };
  await writeIndex(records);
  return records[index];
}

export async function searchRecordings(
  query: string,
): Promise<RecordingMeta[]> {
  const records = await listServerRecordings();
  const term = query.trim().toLowerCase();
  if (!term) return records;
  return records.filter((record) => {
    const haystack = [
      record.title,
      record.analysis?.summary ?? "",
      record.analysis?.keywords?.join(" ") ?? "",
      record.analysis?.transcript?.map((s) => s.text).join(" ") ?? "",
    ]
      .join(" ")
      .toLowerCase();
    return haystack.includes(term);
  });
}
