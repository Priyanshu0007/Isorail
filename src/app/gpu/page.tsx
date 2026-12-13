import type { Metadata } from "next";
import { GradientCanvas } from "./_components/GradientCanvas";

export const metadata: Metadata = {
  title: "TypeGPU check",
};

export default function GpuPage() {
  return (
    <main className="flex flex-1 flex-col gap-6 p-6 sm:p-10">
      <header className="flex flex-col gap-1">
        <h1 className="text-2xl font-semibold tracking-tight">TypeGPU check</h1>
        <p className="text-zinc-600 dark:text-zinc-400">
          A fragment shader written in TypeScript with{" "}
          <code className="font-mono text-[0.9em]">&apos;use gpu&apos;</code>. If the
          gradient moves, WebGPU and the TypeGPU build plugin both work.
        </p>
      </header>
      <div className="flex aspect-video w-full max-w-4xl items-center justify-center overflow-hidden rounded-2xl border border-black/10 dark:border-white/10">
        <GradientCanvas />
      </div>
    </main>
  );
}
