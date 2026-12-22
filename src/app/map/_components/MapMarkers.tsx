import type { Ref } from "react";

interface MarkerProps {
  transform?: string;
  ref?: Ref<SVGGElement>;
}

/** Where a trip starts, drawn around its origin. */
export const StartMarker = (props: MarkerProps) => (
  <g {...props}>
    <circle r={7} className="fill-surface stroke-accent" strokeWidth={5} />
  </g>
);

/** Where a trip ends: a pin with its tip at the origin. */
export const EndMarker = (props: MarkerProps) => (
  <g {...props}>
    <path d="M0 0s12-12.2 12-22a12 12 0 0 0-24 0c0 9.8 12 22 12 22Z" className="fill-ink stroke-surface" strokeWidth={2} />
    <circle cy={-22} r={4.5} className="fill-surface" />
  </g>
);
