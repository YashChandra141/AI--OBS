# AI OBS Web Recorder

A browser-first, AI-powered screen recorder built with Bun, Next.js (App Router), TypeScript, and Tailwind CSS. It records the screen locally first (so a recording is never lost), then optionally uploads and runs AI transcription, summaries, chapters, and search.

## Why local-first

Recording happens entirely in the browser with `getDisplayMedia`, `getUserMedia`, `MediaRecorder`, and the Web Audio API. Chunks are persisted to IndexedDB as they are produced, so an upload or network failure never destroys the capture. Cloud upload and AI processing are separate, optional steps.

## Features (MVP)

- Screen, window, or browser-tab capture
- Microphone capture, mixed with system audio via Web Audio API
- Webcam overlay preview
- Countdown, pause, resume, stop
- Chunked local persistence in IndexedDB (local safety)
- In-browser preview and download
- Upload with progress to a server endpoint
- Recording library with inline rename and delete
- AI transcription, summary, auto chapters, action items, and keywords
- Search across titles, transcripts, and keywords

The recorder degrades gracefully: without `OPENAI_API_KEY`, the analyze action returns a clearly labelled demo transcript and summary so the full flow is testable offline.

## Tech stack

- Runtime / package manager: Bun
- Framework: Next.js App Router + React + TypeScript
- Styling: Tailwind CSS
- Recording: `getDisplayMedia`, `getUserMedia`, `MediaRecorder`, Web Audio API
- Local storage: IndexedDB
- Server storage: local `uploads/` directory (swap point for S3/R2 in `src/lib/server-store.ts`)
- AI: OpenAI Whisper transcription + chat model for analysis (`src/lib/ai.ts`)

## Getting started

```bash
bun install
cp .env.example .env   # optional: add OPENAI_API_KEY for real AI
bun run dev
```

Open http://localhost:3000. Screen capture requires a secure context, which `localhost` satisfies.

## Scripts

- `bun run dev` - start the dev server
- `bun run build` - production build
- `bun run start` - run the production server
- `bun run lint` - lint
- `bun run typecheck` - TypeScript check

## Architecture

```
Browser capture (MediaRecorder)
  -> IndexedDB chunks (local safety)        src/lib/local-store.ts
  -> Upload (XHR + progress)                src/lib/client-api.ts
     -> POST /api/recordings                src/app/api/recordings/route.ts
        -> uploads/ + index.json            src/lib/server-store.ts
  -> Analyze
     -> POST /api/recordings/[id]/analyze   src/app/api/recordings/[id]/analyze
        -> transcribe + summarize           src/lib/ai.ts
```

## Roadmap / swap points

- Storage: replace the filesystem logic in `src/lib/server-store.ts` with S3/R2 using the AWS SDK (already a dependency).
- Background jobs: move transcription/summarization to BullMQ + Redis workers for long recordings.
- Database: replace `index.json` with PostgreSQL + Prisma, and add `pgvector` for semantic search.
- OBS-style features: scenes, overlays, annotations, branding, and a desktop build (Electron/Tauri) for native power features.

## Browser notes

- System audio capture support varies by browser and OS.
- Global hotkeys are limited on the web; a desktop build is the path for stronger control.
- Long sessions rely on chunking + IndexedDB persistence to stay safe.
