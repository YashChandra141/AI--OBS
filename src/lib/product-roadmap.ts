export const implementationStack = [
  {
    label: "Frontend",
    value: "Next.js App Router, React, TypeScript, Tailwind CSS, Zustand",
  },
  {
    label: "Recording Core",
    value: "getDisplayMedia, getUserMedia, MediaRecorder, Web Audio API",
  },
  {
    label: "Local Safety",
    value: "IndexedDB chunk persistence with object URL preview and download",
  },
  {
    label: "Backend",
    value: "Next.js route handlers now; Node workers, BullMQ, Redis later",
  },
  {
    label: "Storage",
    value: "S3-compatible storage target such as Cloudflare R2 or AWS S3",
  },
  {
    label: "AI",
    value: "Whisper or Deepgram transcription, LLM summaries and chapters",
  },
] as const;

export const mvpFeatures = [
  "Screen, tab, or window capture",
  "Microphone capture",
  "Webcam overlay preview",
  "Countdown, pause, resume, stop",
  "Local chunk fallback",
  "Cloud upload pipeline",
  "Recording library",
  "AI transcript and summary",
  "Auto chapters and action items",
  "Searchable recordings",
] as const;

export const laterFeatures = [
  "Scenes and sources",
  "Text, image, and browser overlays",
  "Annotation tools",
  "Keyboard and mouse visualizer",
  "Brand templates",
  "Smart clips and redaction",
] as const;
