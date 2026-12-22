// The model's materials and light, written with TypeGPU. Track is lacquered, posts are matte white
// and the floor is a studio backdrop with the Yamuna let into it.
import { d, std, tgpu } from "typegpu";

export const Frame = d.struct({
  viewProj: d.mat4x4f,
  sunProj: d.mat4x4f,
  eye: d.vec3f,
  /** 0 by day, 1 at night. */
  night: d.f32,
  sun: d.vec3f,
  girth: d.f32,
  ground: d.vec3f,
  ink: d.vec3f,
  surface: d.vec3f,
  river: d.vec3f,
});

export const StripState = d.struct({
  color: d.vec3f,
  /** Height of its middle. */
  y: d.f32,
  fade: d.f32,
  swell: d.f32,
  reveal: d.f32,
});

export const TrackVertex = d.struct({
  center: d.vec2f,
  along: d.f32,
  slot: d.f32,
  offset: d.vec4f,
  normal: d.vec4f,
});
export const PostVertex = d.struct({ rim: d.vec4f, slope: d.vec4f });
export const Post = d.struct({ place: d.vec4f, look: d.vec4f });
export const Car = d.struct({ place: d.vec4f, heading: d.vec4f, color: d.vec4f });

export const LandmarkVertex = d.struct({ point: d.vec4f, normal: d.vec4f });
export const Landmark = d.struct({ place: d.vec4f, walls: d.vec4f, trim: d.vec4f });

export const landmarkLayout = tgpu.vertexLayout(d.arrayOf(LandmarkVertex));
export const landmarksLayout = tgpu.vertexLayout(d.arrayOf(Landmark), "instance");
export const trackLayout = tgpu.vertexLayout(d.arrayOf(TrackVertex));
export const postLayout = tgpu.vertexLayout(d.arrayOf(PostVertex));
export const postsLayout = tgpu.vertexLayout(d.arrayOf(Post), "instance");
export const carsLayout = tgpu.vertexLayout(d.arrayOf(Car), "instance");

export const MAX_STRIPS = 32;
export const RIVER_POINTS = 40;

export const frameLayout = tgpu.bindGroupLayout({
  frame: { uniform: Frame },
  strips: { storage: d.arrayOf(StripState, MAX_STRIPS), access: "readonly" },
});
export const lightLayout = tgpu.bindGroupLayout({
  shadow: { texture: d.textureDepth2d() },
  shadowTest: { sampler: "comparison" },
  river: { uniform: d.arrayOf(d.vec4f, RIVER_POINTS) },
});
export const SHADOW_SIZE = 2048;
/** The square of floor that takes shadows, around the middle of the diagram. */
export const FLOOR_CENTER = [18.5, 19.5] as const;
export const FLOOR_REACH = 34;
/** How deep the sun's view of the scene is. */
export const SUN_RANGE = 90;

// --- Light -------------------------------------------------------------------------

const GOLDEN_ANGLE = 2.39996;

/** 1 in the sun, 0 in shadow. The higher the thing in the way, the softer its shadow. */
const sunAt = (p: d.v3f, n: d.v3f, pixel: d.v2f) => {
  "use gpu";
  const m = frameLayout.$.frame.sunProj;
  const at = m.mul(d.vec4f(p, 1));
  // How the surface itself falls away from the sun, so the wide samples don't take it for a shadow.
  const right = d.vec3f(m.columns[0].x, m.columns[1].x, m.columns[2].x).mul(FLOOR_REACH);
  const top = d.vec3f(m.columns[0].y, m.columns[1].y, m.columns[2].y).mul(FLOOR_REACH);
  const facing = std.max(std.dot(n, frameLayout.$.frame.sun), 0.3) * SUN_RANGE;
  const slope = d.vec2f(std.dot(n, right), -std.dot(n, top)).mul((FLOOR_REACH * 2) / facing);
  const uv = d.vec2f(at.x * 0.5 + 0.5, 0.5 - at.y * 0.5);
  const spin = std.fract(52.9829189 * std.fract(0.06711056 * pixel.x + 0.00583715 * pixel.y)) * 6.2832;
  let gap = d.f32(0);
  let found = d.f32(0);
  for (let i = 0; i < 10; i++) {
    const a = d.f32(i) * GOLDEN_ANGLE + spin;
    const r = std.sqrt((d.f32(i) + 0.5) / 10) * 22;
    const shift = d.vec2f(std.cos(a), std.sin(a)).mul(r / SHADOW_SIZE);
    const depth = std.textureLoad(lightLayout.$.shadow, d.vec2i(uv.add(shift).mul(SHADOW_SIZE)), 0);
    const here = at.z + std.dot(slope, shift);
    if (depth < here - 0.0012) {
      gap += here - depth;
      found += 1;
    }
  }
  const spread = std.clamp((gap / std.max(found, 1)) * 190, 1.6, 18);
  let light = d.f32(0);
  for (let i = 0; i < 20; i++) {
    const a = d.f32(i) * GOLDEN_ANGLE + spin;
    const r = std.sqrt((d.f32(i) + 0.5) / 20) * spread;
    const shift = d.vec2f(std.cos(a), std.sin(a)).mul(r / SHADOW_SIZE);
    light += std.textureSampleCompareLevel(lightLayout.$.shadow, lightLayout.$.shadowTest, uv.add(shift), at.z + std.dot(slope, shift) - 0.0008);
  }
  const outside = uv.x < 0.01 || uv.x > 0.99 || uv.y < 0.01 || uv.y > 0.99;
  return std.select(light / 20, 1, outside);
};

/** The studio a glossy surface reflects: a pale ceiling with one long soft light. */
const studio = (dir: d.v3f) => {
  "use gpu";
  const ceiling = std.mix(0.25, 0.8, std.saturate(dir.y));
  const across = std.smoothstep(0.42, 0.2, std.abs(dir.x + dir.z * 0.35 + 0.32));
  const lamp = across * std.smoothstep(0.35, 0.75, dir.y);
  return ceiling + lamp * 2.6;
};

/** Lights a surface. Flat tops in the sun come out in very nearly their own colour. */
const lit = (albedo: d.v3f, normal: d.v3f, p: d.v3f, pixel: d.v2f, gloss: number) => {
  "use gpu";
  const frame = frameLayout.$.frame;
  const n = std.normalize(normal);
  const view = std.normalize(frame.eye.sub(p));
  const sun = std.saturate(std.dot(n, frame.sun)) * sunAt(p.add(n.mul(0.03)), n, pixel);
  const up = n.y * 0.5 + 0.5;
  const sky = std.mix(std.mix(0.34, 0.5, up), std.mix(0.5, 0.72, up), frame.night);
  const sunny = std.mix(0.68, 0.34, frame.night);
  const soft = albedo.mul(sky + sun * sunny);
  const fresnel = 0.045 + 0.7 * std.pow(1 - std.saturate(std.dot(n, view)), 5);
  const mirror = studio(std.reflect(view.mul(-1), n)) * std.mix(1, 0.5, frame.night);
  return soft.add(mirror * fresnel * gloss);
};

const toScreen = (color: d.v3f, pixel: d.v2f) => {
  "use gpu";
  const c = std.saturate(color);
  const srgb = std.select(
    std.pow(c, d.vec3f(1 / 2.4)).mul(1.055).sub(0.055),
    c.mul(12.92),
    std.lt(c, d.vec3f(0.0031308)),
  );
  // Half a step of noise, so the floor's slow gradients don't band.
  const noise = std.fract(52.9829189 * std.fract(0.06711056 * pixel.x + 0.00583715 * pixel.y)) - 0.5;
  return srgb.add(noise / 255);
};

/** Stepped back behind the subject: most of the way into the floor. */
const stepBack = (color: d.v3f, fade: number) => {
  "use gpu";
  const frame = frameLayout.$.frame;
  // Bright colours stand out more against the dark floor, so there they go further back.
  return std.mix(color, frame.ground, fade * std.mix(0.72, 0.88, frame.night));
};

const place = (p: d.v3f) => {
  "use gpu";
  return frameLayout.$.frame.viewProj.mul(d.vec4f(p, 1));
};

// --- Track ---------------------------------------------------------------------------

const stripAt = (center: d.v2f, offset: d.v4f, along: number, slot: number) => {
  "use gpu";
  const strip = frameLayout.$.strips[d.u32(slot)]!;
  // The end that is being drawn on is rounded, like the finished one.
  const head = 1 - std.saturate((strip.reveal - along) / 0.2);
  const g = frameLayout.$.frame.girth * std.sqrt(std.max(0, 1 - head * head));
  const wide = g * (1 + strip.swell * 0.35);
  return d.vec3f(center.x + offset.x * wide, strip.y + offset.y * g, center.y + offset.z * wide);
};

export const trackVertex = tgpu.vertexFn({
  in: { center: d.vec2f, along: d.f32, slot: d.f32, offset: d.vec4f, normal: d.vec4f },
  out: { position: d.builtin.position, p: d.vec3f, n: d.vec3f, color: d.vec4f },
})(({ center, along, slot, offset, normal }) => {
  "use gpu";
  const strip = frameLayout.$.strips[d.u32(slot)]!;
  const p = stripAt(center, offset, along, slot);
  return { position: place(p), p, n: normal.xyz, color: d.vec4f(strip.color, strip.fade) };
});

export const trackFragment = tgpu.fragmentFn({
  in: { pixel: d.builtin.position, p: d.vec3f, n: d.vec3f, color: d.vec4f },
  out: d.vec4f,
})(({ pixel, p, n, color }) => {
  "use gpu";
  const shaded = lit(color.xyz, n, p, pixel.xy, 1 - color.w * 0.8);
  return d.vec4f(toScreen(stepBack(shaded, color.w), pixel.xy), 1);
});

export const trackShadow = tgpu.vertexFn({
  in: { center: d.vec2f, along: d.f32, slot: d.f32, offset: d.vec4f },
  out: { position: d.builtin.position },
})(({ center, along, slot, offset }) => {
  "use gpu";
  return { position: frameLayout.$.frame.sunProj.mul(d.vec4f(stripAt(center, offset, along, slot), 1)) };
});

// --- Station posts -----------------------------------------------------------------------

const postAt = (rim: d.v4f, slope: d.v4f, spot: d.v4f, look: d.v4f) => {
  "use gpu";
  const radius = look.x;
  const edge = std.min(radius, (spot.w - spot.z) * 2);
  const y = std.mix(spot.z, spot.w - slope.x * edge, rim.w);
  return d.vec3f(spot.x + rim.x * rim.z * radius, y, spot.y + rim.y * rim.z * radius);
};

export const postVertex = tgpu.vertexFn({
  in: { rim: d.vec4f, slope: d.vec4f, place: d.vec4f, look: d.vec4f },
  out: { position: d.builtin.position, p: d.vec3f, n: d.vec3f, disc: d.vec2f, look: d.vec4f },
})((v) => {
  "use gpu";
  const p = postAt(v.rim, v.slope, v.place, v.look);
  return {
    position: place(p),
    p,
    n: d.vec3f(v.rim.x * v.slope.y, v.slope.z, v.rim.y * v.slope.y),
    disc: d.vec2f(v.rim.x, v.rim.y).mul(v.rim.z),
    look: v.look,
  };
});

export const postFragment = tgpu.fragmentFn({
  in: { pixel: d.builtin.position, p: d.vec3f, n: d.vec3f, disc: d.vec2f, look: d.vec4f },
  out: d.vec4f,
})(({ pixel, p, n, disc, look }) => {
  "use gpu";
  const frame = frameLayout.$.frame;
  const r = std.length(disc);
  const soft = std.fwidth(r) * 0.75 + 0.001;
  // The same mark as on the flat maps: a white disc ringed in ink.
  const top = std.smoothstep(0.2, 0.5, std.normalize(n).y);
  const ring = std.smoothstep(0.64 - soft, 0.64 + soft, r) * look.y * top;
  const body = std.mix(frame.surface, frame.ink, ring);
  const shaded = lit(body, n, p, pixel.xy, 0.5);
  return d.vec4f(toScreen(stepBack(shaded, look.z), pixel.xy), 1);
});

export const postShadow = tgpu.vertexFn({
  in: { rim: d.vec4f, slope: d.vec4f, place: d.vec4f, look: d.vec4f },
  out: { position: d.builtin.position },
})((v) => {
  "use gpu";
  return { position: frameLayout.$.frame.sunProj.mul(d.vec4f(postAt(v.rim, v.slope, v.place, v.look), 1)) };
});

// --- Train ----------------------------------------------------------------------------------

const carPoint = (local: d.v3f, spot: d.v4f, heading: d.v2f) => {
  "use gpu";
  const v = local.mul(spot.w);
  return d.vec3f(spot.x + heading.x * v.x - heading.y * v.z, spot.y + v.y, spot.z + heading.y * v.x + heading.x * v.z);
};

export const carVertex = tgpu.vertexFn({
  in: { center: d.vec2f, offset: d.vec4f, normal: d.vec4f, place: d.vec4f, heading: d.vec4f, color: d.vec4f },
  out: { position: d.builtin.position, p: d.vec3f, n: d.vec3f, local: d.vec3f, side: d.f32, color: d.vec3f },
})((v) => {
  "use gpu";
  const local = d.vec3f(v.center.x + v.offset.x, v.offset.y, v.center.y + v.offset.z);
  const p = carPoint(local, v.place, v.heading.xy);
  const n = d.vec3f(
    v.heading.x * v.normal.x - v.heading.y * v.normal.z,
    v.normal.y,
    v.heading.y * v.normal.x + v.heading.x * v.normal.z,
  );
  return { position: place(p), p, n, local, side: std.abs(v.normal.y), color: v.color.xyz };
});

export const carFragment = tgpu.fragmentFn({
  in: { pixel: d.builtin.position, p: d.vec3f, n: d.vec3f, local: d.vec3f, side: d.f32, color: d.vec3f },
  out: d.vec4f,
})(({ pixel, p, n, local, side, color }) => {
  "use gpu";
  const frame = frameLayout.$.frame;
  const steel = d.vec3f(0.86, 0.88, 0.9);
  const wall = std.step(side, 0.75);
  const stripe = wall * std.step(local.y, -0.045);
  const pane = std.smoothstep(0.1, 0.13, std.abs(std.fract(local.x * 4.2 + 0.5) - 0.5) + 0.02);
  const glass = wall * std.step(0.0, local.y) * std.step(local.y, 0.095) * pane;
  const paint = std.mix(std.mix(steel, color, stripe), d.vec3f(0.03, 0.04, 0.05), glass);
  const shaded = lit(paint, n, p, pixel.xy, d.f32(1)).add(d.vec3f(1, 0.78, 0.42).mul(glass * frame.night * 0.9));
  return d.vec4f(toScreen(shaded, pixel.xy), 1);
});

export const carShadow = tgpu.vertexFn({
  in: { center: d.vec2f, offset: d.vec4f, place: d.vec4f, heading: d.vec4f },
  out: { position: d.builtin.position },
})((v) => {
  "use gpu";
  const local = d.vec3f(v.center.x + v.offset.x, v.offset.y, v.center.y + v.offset.z);
  return { position: frameLayout.$.frame.sunProj.mul(d.vec4f(carPoint(local, v.place, v.heading.xy), 1)) };
});

// --- Public places ----------------------------------------------------------------------------

/** Stands a building on its spot; it rises out of the floor as it appears, from nothing at all. */
const landmarkPoint = (point: d.v4f, spot: d.v4f) => {
  "use gpu";
  const wide = spot.z * std.mix(0.6, 1, spot.w) * std.saturate(spot.w * 5);
  return d.vec3f(spot.x + point.x * wide, point.y * spot.z * spot.w, spot.y + point.z * wide);
};

export const landmarkVertex = tgpu.vertexFn({
  in: { point: d.vec4f, normal: d.vec4f, place: d.vec4f, walls: d.vec4f, trim: d.vec4f },
  out: { position: d.builtin.position, p: d.vec3f, n: d.vec3f, paint: d.vec4f },
})((v) => {
  "use gpu";
  const p = landmarkPoint(v.point, v.place);
  const night = frameLayout.$.frame.night;
  const glass = std.mix(d.vec3f(0.09, 0.11, 0.14), d.vec3f(1, 0.68, 0.3), night);
  const leaves = d.vec3f(0.2, 0.42, 0.2);
  const m = v.point.w;
  const paint = std.select(
    std.select(std.select(leaves, glass, m < 2.5), v.trim.xyz, m < 1.5),
    v.walls.xyz,
    m < 0.5,
  );
  const glow = std.select(0, night, m > 1.5 && m < 2.5);
  return { position: place(p), p, n: v.normal.xyz, paint: d.vec4f(paint, glow) };
});

export const landmarkFragment = tgpu.fragmentFn({
  in: { pixel: d.builtin.position, p: d.vec3f, n: d.vec3f, paint: d.vec4f },
  out: d.vec4f,
})(({ pixel, p, n, paint }) => {
  "use gpu";
  // Thin parts are seen from both sides, so the side in view is the one that is lit.
  const towards = frameLayout.$.frame.eye.sub(p);
  const facing = n.mul(std.select(d.f32(-1), d.f32(1), std.dot(n, towards) >= 0));
  const shaded = std.mix(lit(paint.xyz, facing, p, pixel.xy, 0.25), paint.xyz, paint.w);
  return d.vec4f(toScreen(shaded, pixel.xy), 1);
});

export const landmarkShadow = tgpu.vertexFn({
  in: { point: d.vec4f, place: d.vec4f },
  out: { position: d.builtin.position },
})((v) => {
  "use gpu";
  return { position: frameLayout.$.frame.sunProj.mul(d.vec4f(landmarkPoint(v.point, v.place), 1)) };
});

// --- Floor -----------------------------------------------------------------------------------

const RIVER_HALF = 0.56;

/** Distance to the middle of the river, and which way it lies. */
const toRiver = (p: d.v2f) => {
  "use gpu";
  let best = d.vec3f(1e6, 0, 0);
  for (let i = 0; i < RIVER_POINTS - 1; i++) {
    const a = lightLayout.$.river[i]!.xy;
    const b = lightLayout.$.river[i + 1]!.xy;
    const ab = b.sub(a);
    const t = std.saturate(std.dot(p.sub(a), ab) / std.max(std.dot(ab, ab), 1e-6));
    const away = p.sub(a.add(ab.mul(t)));
    const far = std.length(away);
    if (far < best.x) {
      best = d.vec3f(far, away.div(std.max(far, 1e-4)));
    }
  }
  return best;
};

export const floorVertex = tgpu.vertexFn({
  in: { i: d.builtin.vertexIndex },
  out: { position: d.builtin.position, p: d.vec3f },
})(({ i }) => {
  "use gpu";
  const corner = d.vec2f(d.f32(i % 2), d.f32(std.intdiv(i, 2))).mul(2).sub(1);
  const p = d.vec3f(FLOOR_CENTER[0] + corner.x * 260, 0, FLOOR_CENTER[1] + corner.y * 260);
  return { position: frameLayout.$.frame.viewProj.mul(d.vec4f(p, 1)), p };
});

export const floorFragment = tgpu.fragmentFn({
  in: { pixel: d.builtin.position, p: d.vec3f },
  out: d.vec4f,
})(({ pixel, p }) => {
  "use gpu";
  const frame = frameLayout.$.frame;
  const sun = sunAt(p, d.vec3f(0, 1, 0), pixel.xy);

  const river = toRiver(p.xz);
  const soft = std.fwidth(river.x) * 0.75;
  const water = 1 - std.smoothstep(RIVER_HALF - soft, RIVER_HALF + soft, river.x);
  // Let into the floor: the bank towards the sun shades the water, the far one catches the light.
  const bank = std.smoothstep(RIVER_HALF - 0.26, RIVER_HALF, river.x) * std.dot(river.yz, std.normalize(frame.sun.xz));
  const flow = std.mix(frame.river, frame.river.mul(0.72), std.saturate(bank));
  const base = std.mix(frame.ground, flow, water);

  const shade = std.mix(std.mix(0.6, 1, sun), std.mix(0.62, 1, sun), frame.night);
  return d.vec4f(toScreen(base.mul(shade), pixel.xy), 1);
});
