"use client";

import type { LocalRecording, RecordingMeta } from "@/lib/types";

const DB_NAME = "ai-obs-recorder";
const DB_VERSION = 1;
const STORE = "recordings";

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === "undefined") {
      reject(new Error("IndexedDB is not available in this environment."));
      return;
    }
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE)) {
        const store = db.createObjectStore(STORE, { keyPath: "id" });
        store.createIndex("createdAt", "createdAt", { unique: false });
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

async function withStore<T>(
  mode: IDBTransactionMode,
  run: (store: IDBObjectStore) => IDBRequest<T>,
): Promise<T> {
  const db = await openDb();
  return new Promise<T>((resolve, reject) => {
    const tx = db.transaction(STORE, mode);
    const request = run(tx.objectStore(STORE));
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
    tx.oncomplete = () => db.close();
  });
}

export async function saveRecording(recording: LocalRecording): Promise<void> {
  await withStore("readwrite", (store) => store.put(recording));
}

export async function getRecording(
  id: string,
): Promise<LocalRecording | undefined> {
  return withStore<LocalRecording | undefined>("readonly", (store) =>
    store.get(id),
  );
}

export async function listRecordings(): Promise<LocalRecording[]> {
  const all = await withStore<LocalRecording[]>("readonly", (store) =>
    store.getAll(),
  );
  return all.sort((a, b) => b.createdAt - a.createdAt);
}

export async function updateRecordingMeta(
  id: string,
  patch: Partial<RecordingMeta>,
): Promise<LocalRecording | undefined> {
  const existing = await getRecording(id);
  if (!existing) return undefined;
  const next = { ...existing, ...patch } as LocalRecording;
  await saveRecording(next);
  return next;
}

export async function deleteRecording(id: string): Promise<void> {
  await withStore("readwrite", (store) => store.delete(id));
}
