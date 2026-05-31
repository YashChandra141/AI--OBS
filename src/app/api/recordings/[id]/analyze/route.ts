import { NextResponse } from "next/server";
import { analyzeTranscript, isAiConfigured, transcribeAudio } from "@/lib/ai";
import { getServerRecording, patchRecording } from "@/lib/server-store";

export const runtime = "nodejs";
export const maxDuration = 300;

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  const existing = await getServerRecording(id);
  if (!existing) {
    return NextResponse.json({ error: "Recording not found" }, { status: 404 });
  }

  await patchRecording(id, { status: "processing" });

  try {
    const form = await request.formData();
    const media = form.get("file");
    if (!(media instanceof File)) {
      return NextResponse.json(
        { error: "Missing media file for transcription" },
        { status: 400 },
      );
    }

    const transcript = await transcribeAudio(media);
    const analysis = await analyzeTranscript(transcript);

    const updated = await patchRecording(id, {
      status: "ready",
      title: analysis.title || existing.title,
      analysis,
    });

    return NextResponse.json({
      recording: updated,
      aiConfigured: isAiConfigured(),
    });
  } catch (error) {
    await patchRecording(id, {
      status: "failed",
      error: error instanceof Error ? error.message : "Analysis failed",
    });
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Analysis failed" },
      { status: 500 },
    );
  }
}
