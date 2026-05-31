export type RecordingSource = "screen" | "window" | "tab";

export type RecordingStatus =
  | "local"
  | "uploading"
  | "uploaded"
  | "processing"
  | "ready"
  | "failed";

export interface TranscriptSegment {
  start: number;
  end: number;
  text: string;
}

export interface Chapter {
  start: number;
  title: string;
}

export interface RecordingAnalysis {
  title: string;
  summary: string;
  chapters: Chapter[];
  actionItems: string[];
  keywords: string[];
  transcript: TranscriptSegment[];
}

export interface RecordingMeta {
  id: string;
  title: string;
  source: RecordingSource;
  durationMs: number;
  sizeBytes: number;
  mimeType: string;
  createdAt: number;
  status: RecordingStatus;
  hasMic: boolean;
  hasWebcam: boolean;
  remoteUrl?: string;
  analysis?: RecordingAnalysis;
  error?: string;
}

export interface LocalRecording extends RecordingMeta {
  blob: Blob;
}
