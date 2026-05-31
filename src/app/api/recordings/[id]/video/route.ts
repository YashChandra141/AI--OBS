import { readVideo } from "@/lib/server-store";

export const runtime = "nodejs";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  const video = await readVideo(id);
  if (!video) {
    return new Response("Not found", { status: 404 });
  }

  return new Response(new Uint8Array(video.bytes), {
    headers: {
      "Content-Type": video.mimeType,
      "Content-Length": String(video.bytes.byteLength),
      "Cache-Control": "private, max-age=3600",
    },
  });
}
