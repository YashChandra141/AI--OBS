import { RecorderStudio } from "@/components/recorder-studio";
import { implementationStack, mvpFeatures } from "@/lib/product-roadmap";

export default function Home() {
  return (
    <main className="mx-auto flex min-h-screen w-full max-w-7xl flex-col gap-8 px-5 py-8 sm:px-8 lg:px-10">
      <section className="grid gap-8 lg:grid-cols-[1.15fr_0.85fr] lg:items-center">
        <div className="space-y-6">
          <div className="inline-flex rounded-full border border-sky-400/30 bg-sky-400/10 px-4 py-2 text-sm text-sky-100">
            Web-first recorder · Bun + Next.js · AI-ready pipeline
          </div>
          <div className="space-y-4">
            <h1 className="max-w-4xl text-4xl font-semibold tracking-tight sm:text-6xl">
              Record your screen, preserve it locally, then let AI turn it into
              useful notes.
            </h1>
            <p className="max-w-2xl text-lg leading-8 text-slate-300">
              This MVP focuses on a reliable browser recorder first: screen,
              mic, webcam preview, chunked safety, uploads, transcription,
              summaries, chapters, and searchable recordings.
            </p>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            {mvpFeatures.slice(0, 6).map((feature) => (
              <div
                className="rounded-2xl border border-white/10 bg-white/[0.04] p-4 text-sm text-slate-200"
                key={feature}
              >
                {feature}
              </div>
            ))}
          </div>
        </div>

        <aside className="rounded-3xl border border-white/10 bg-slate-950/60 p-5 shadow-2xl shadow-sky-950/30 backdrop-blur">
          <h2 className="mb-4 text-lg font-semibold">Chosen Stack</h2>
          <div className="space-y-3">
            {implementationStack.map((item) => (
              <div
                className="rounded-2xl border border-white/10 bg-white/[0.03] p-4"
                key={item.label}
              >
                <p className="text-sm font-medium text-sky-100">{item.label}</p>
                <p className="mt-1 text-sm text-slate-300">{item.value}</p>
              </div>
            ))}
          </div>
        </aside>
      </section>

      <RecorderStudio />
    </main>
  );
}
