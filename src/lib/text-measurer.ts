"use client";

import { useEffect, useState, type RefObject } from "react";

/** Gives a text's width in ems, in the regular or the stronger face. */
export type TextMeasurer = (text: string, strong: boolean) => number;

function createMeasurer(fonts: { regular: string; strong: string }): TextMeasurer {
  const ctx = document.createElement("canvas").getContext("2d");
  const known = new Map<string, number>();
  return (text, strong) => {
    const key = `${strong}|${text}`;
    let width = known.get(key);
    if (width === undefined) {
      if (ctx) ctx.font = strong ? `600 100px ${fonts.strong}` : `400 100px ${fonts.regular}`;
      width = ctx ? ctx.measureText(text).width / 100 : text.length * 0.56;
      known.set(key, width);
    }
    return width;
  };
}

/** Measures text in the fonts these two elements use, or null until the fonts have loaded. */
export function useTextMeasurer(
  regularRef: RefObject<Element | null>,
  strongRef: RefObject<Element | null>,
): TextMeasurer | null {
  const [measurer, setMeasurer] = useState<TextMeasurer | null>(null);
  useEffect(() => {
    let live = true;
    if (!regularRef.current || !strongRef.current) return;
    const fonts = {
      regular: getComputedStyle(regularRef.current).fontFamily,
      strong: getComputedStyle(strongRef.current).fontFamily,
    };
    Promise.all([document.fonts.load(`400 16px ${fonts.regular}`), document.fonts.load(`600 16px ${fonts.strong}`)])
      .catch(() => {})
      .then(() => {
        if (live) setMeasurer(() => createMeasurer(fonts));
      });
    return () => {
      live = false;
    };
  }, [regularRef, strongRef]);
  return measurer;
}
