"use client";

import { useMemo } from "react";
import { common, d, std } from "typegpu";
import {
  ClientOnly,
  Root,
  useConfigureContext,
  useFrame,
  useRoot,
  useUniform,
} from "@typegpu/react";

function Gradient() {
  const root = useRoot();
  const time = useUniform(d.f32);

  const pipeline = useMemo(
    () =>
      root.createRenderPipeline({
        vertex: common.fullScreenTriangle,
        fragment: ({ uv }) => {
          "use gpu";
          const wave = std.sin(uv.x * 6 + time.$) * 0.5 + 0.5;
          return d.vec4f(uv.x, wave * uv.y, 1 - uv.x, 1);
        },
      }),
    [root, time],
  );

  const { ref, ctxRef } = useConfigureContext();

  useFrame(({ elapsedSeconds }) => {
    const ctx = ctxRef.current;
    if (!ctx) {
      return;
    }
    time.write(elapsedSeconds);
    pipeline.withColorAttachment({ view: ctx }).draw(3);
  });

  return <canvas ref={ref} className="size-full" />;
}

export function GradientCanvas() {
  const fallback = (
    <p className="text-sm text-zinc-500">Starting WebGPU…</p>
  );
  return (
    <Root>
      <ClientOnly fallback={fallback}>
        <Gradient />
      </ClientOnly>
    </Root>
  );
}
