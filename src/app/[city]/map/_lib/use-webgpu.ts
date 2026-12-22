"use client";

import { useSyncExternalStore } from "react";

export type WebGpuSupport = "checking" | "yes" | "no";

let support: WebGpuSupport = "checking";
let asked = false;
const listeners = new Set<() => void>();

function settle(next: WebGpuSupport) {
  support = next;
  for (const listener of listeners) listener();
}

/** Browsers can have the API and still no graphics card it works with, so ask for one. */
async function check() {
  try {
    settle((await navigator.gpu?.requestAdapter()) ? "yes" : "no");
  } catch {
    settle("no");
  }
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  if (!asked) {
    asked = true;
    void check();
  }
  return () => {
    listeners.delete(listener);
  };
}

/** For when drawing fails although the check passed. */
export const reportNoWebGpu = () => settle("no");

export const useWebGpu = (): WebGpuSupport =>
  useSyncExternalStore(subscribe, () => support, () => "checking");
