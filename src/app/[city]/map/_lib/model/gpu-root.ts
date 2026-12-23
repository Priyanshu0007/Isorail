"use client";

import { useEffect, useState } from "react";
import { tgpu, type TgpuRoot } from "typegpu";

import { reportNoWebGpu } from "@/app/[city]/map/_lib/use-webgpu";

let asked: Promise<TgpuRoot> | null = null;

/** One graphics device for every visit to the 3D view, asked for again if the browser takes it away. */
function gpuRoot(): Promise<TgpuRoot> {
  asked ??= tgpu.init().then((root) => {
    void root.device.lost.then(() => (asked = null));
    return root;
  });
  return asked;
}

/**
 * The graphics device, or null until there is one. `<Root>` can make its own, but gives it up when
 * Next hides the page and then can't get another when the rider comes back.
 */
export function useGpuRoot(): TgpuRoot | null {
  const [root, setRoot] = useState<TgpuRoot | null>(null);
  useEffect(() => {
    let live = true;
    const failed = () => {
      if (live) reportNoWebGpu();
    };
    gpuRoot().then((next) => {
      if (!live) return;
      setRoot(next);
      void next.device.lost.then(failed);
    }, failed);
    return () => {
      live = false;
    };
  }, []);
  return root;
}
