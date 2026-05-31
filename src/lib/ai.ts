import OpenAI from "openai";
import type { RecordingAnalysis, TranscriptSegment } from "@/lib/types";

const TRANSCRIPTION_MODEL =
  process.env.OPENAI_TRANSCRIBE_MODEL ?? "whisper-1";
const ANALYSIS_MODEL = process.env.OPENAI_ANALYSIS_MODEL ?? "gpt-4o-mini";

function getClient(): OpenAI | null {
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) return null;
  return new OpenAI({ apiKey });
}

export function isAiConfigured(): boolean {
  return Boolean(process.env.OPENAI_API_KEY);
}

export async function transcribeAudio(
  file: File,
): Promise<TranscriptSegment[]> {
  const client = getClient();
  if (!client) return demoTranscript();

  const response = await client.audio.transcriptions.create({
    file,
    model: TRANSCRIPTION_MODEL,
    response_format: "verbose_json",
    timestamp_granularities: ["segment"],
  });

  const segments =
    (response as unknown as {
      segments?: { start: number; end: number; text: string }[];
    }).segments ?? [];

  if (segments.length === 0 && response.text) {
    return [{ start: 0, end: 0, text: response.text }];
  }

  return segments.map((segment) => ({
    start: segment.start,
    end: segment.end,
    text: segment.text.trim(),
  }));
}

export async function analyzeTranscript(
  transcript: TranscriptSegment[],
): Promise<RecordingAnalysis> {
  const client = getClient();
  const transcriptText = transcript
    .map((segment) => `[${segment.start.toFixed(1)}s] ${segment.text}`)
    .join("\n");

  if (!client) {
    return demoAnalysis(transcript, transcriptText);
  }

  const completion = await client.chat.completions.create({
    model: ANALYSIS_MODEL,
    temperature: 0.3,
    response_format: { type: "json_object" },
    messages: [
      {
        role: "system",
        content:
          "You analyze screen recording transcripts. Return strict JSON with keys: title (string), summary (string), chapters (array of {start:number seconds, title:string}), actionItems (array of strings), keywords (array of strings). Keep it concise and useful.",
      },
      {
        role: "user",
        content: `Transcript with timestamps:\n${transcriptText}`,
      },
    ],
  });

  const raw = completion.choices[0]?.message?.content ?? "{}";
  const parsed = JSON.parse(raw) as Partial<RecordingAnalysis>;

  return {
    title: parsed.title?.trim() || "Untitled recording",
    summary: parsed.summary?.trim() || "No summary generated.",
    chapters: Array.isArray(parsed.chapters) ? parsed.chapters : [],
    actionItems: Array.isArray(parsed.actionItems) ? parsed.actionItems : [],
    keywords: Array.isArray(parsed.keywords) ? parsed.keywords : [],
    transcript,
  };
}

function demoTranscript(): TranscriptSegment[] {
  return [
    {
      start: 0,
      end: 6,
      text: "Welcome to this screen recording walkthrough of the dashboard.",
    },
    {
      start: 6,
      end: 15,
      text: "First I open the settings panel and configure the storage bucket.",
    },
    {
      start: 15,
      end: 27,
      text: "Then I show how the upload pipeline retries failed chunks automatically.",
    },
    {
      start: 27,
      end: 38,
      text: "Finally we review the AI summary and the generated chapters.",
    },
  ];
}

function demoAnalysis(
  transcript: TranscriptSegment[],
  transcriptText: string,
): RecordingAnalysis {
  const keywords = Array.from(
    new Set(
      transcriptText
        .toLowerCase()
        .replace(/\[[^\]]*\]/g, " ")
        .replace(/[^a-z0-9\s]/g, " ")
        .split(/\s+/)
        .filter((word) => word.length > 4),
    ),
  ).slice(0, 8);

  return {
    title: "Dashboard walkthrough (demo analysis)",
    summary:
      "Demo summary generated without an AI key. Set OPENAI_API_KEY to enable real transcription and analysis. The recording covers opening settings, configuring storage, the resilient upload pipeline, and reviewing AI output.",
    chapters: transcript.map((segment, index) => ({
      start: segment.start,
      title: `Section ${index + 1}`,
    })),
    actionItems: [
      "Set OPENAI_API_KEY to enable real AI features",
      "Connect S3/R2 storage for cloud uploads",
    ],
    keywords,
    transcript,
  };
}
