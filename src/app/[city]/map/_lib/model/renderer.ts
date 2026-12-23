// Draws the model with TypeGPU: the shadows, then the scene on its plain floor.
import { d, type TgpuRenderPipeline, type TgpuRoot } from "typegpu";
import { mat4 } from "wgpu-matrix";

import { areaOf } from "@/app/[city]/map/_lib/diagram";
import type { Pt } from "@/lib/metro/schematic";

import { LANDMARK_FLOATS, landmarkMesh } from "./landmarks";
import { CAR_LENGTH, carMesh, postMesh, trackMesh, type Mesh } from "./mesh";
import {
  CAR_FLOATS, CARS, MAX_PLACES, PLACE_FLOATS, POST_FLOATS, type NetworkModel,
} from "./network-model";
import type { OrbitCamera } from "./orbit-camera";
import {
  Car, carFragment, carShadow, carsLayout, carVertex, FLOOR_REACH,
  floorFragment, floorVertex, Frame, frameLayout, Landmark, landmarkFragment, landmarkLayout, landmarkShadow,
  landmarksLayout, landmarkVertex, lightLayout, MAX_STRIPS, Post, postFragment, postLayout, postShadow,
  postsLayout, postVertex, RIVER_POINTS, SHADOW_SIZE, StripState, SUN_RANGE, trackFragment, trackLayout,
  trackShadow, trackVertex,
} from "./shaders";

type Rgb = [number, number, number];
export interface ModelTheme {
  night: boolean;
  ground: Rgb;
  ink: Rgb;
  surface: Rgb;
  river: Rgb;
}

/** Towards the light: high, over the viewer's left shoulder. */
const SUN: Rgb = [-0.46, 0.8, 0.385];
const SAMPLES = 4;
const DEPTH = "depth24plus" as const;
const SHADOW_DEPTH = "depth32float" as const;

/** Where a city without a river has it: past the edge of the floor. */
const NOWHERE: Pt[] = [[1e4, 1e4], [1e4 + 1, 1e4]];

/** Rounds the river's bends and spreads it over exactly as many points as the shader reads. */
function riverPoints(path: Pt[]): Pt[] {
  const points: Pt[] = [path[0]!];
  for (let i = 1; i < path.length - 1; i++) {
    const [a, b, c] = [path[i - 1]!, path[i]!, path[i + 1]!];
    const towards = (q: Pt): Pt => {
      const length = Math.hypot(q[0] - b[0], q[1] - b[1]);
      const r = Math.min(1.2, length / 2);
      return [b[0] + ((q[0] - b[0]) * r) / length, b[1] + ((q[1] - b[1]) * r) / length];
    };
    const [p, q] = [towards(a), towards(c)];
    for (let s = 0; s <= 5; s++) {
      const t = s / 5;
      points.push([0, 1].map((k) => (1 - t) ** 2 * p[k]! + 2 * t * (1 - t) * b[k]! + t * t * q[k]!) as Pt);
    }
  }
  while (points.length < RIVER_POINTS) points.push(path.at(-1)!);
  return points.slice(0, RIVER_POINTS);
}

/** What lies past the floor: the floor's own colour, as the canvas stores it. */
const backdrop = (ground: Rgb): [number, number, number, number] => {
  const [r, g, b] = ground.map((v) => (v <= 0.0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - 0.055)) as Rgb;
  return [r, g, b, 1];
};

export type Renderer = Awaited<ReturnType<typeof createRenderer>>;

export async function createRenderer(root: TgpuRoot, model: NetworkModel) {
  const format = navigator.gpu.getPreferredCanvasFormat();
  const owned: { destroy: () => void }[] = [];
  const own = <T extends { destroy: () => void }>(resource: T): T => {
    owned.push(resource);
    return resource;
  };

  // --- Shapes ------------------------------------------------------------------

  const upload = <L extends typeof trackLayout | typeof postLayout>(layout: L, mesh: Mesh, floats: number) => {
    const vertices = root.createBuffer(layout.schemaForCount(mesh.vertices.length / floats)).$usage("vertex");
    vertices.write(mesh.vertices.buffer);
    const indices = root.createBuffer(d.arrayOf(d.u32, mesh.indices.length)).$usage("index");
    indices.write(mesh.indices.buffer);
    return { vertices, indices, count: mesh.indices.length };
  };
  const uploadTrack = (mesh: Mesh) => upload(trackLayout, mesh, 12);
  const { lines, walks } = model.schematic;
  const track = uploadTrack(
    trackMesh([
      ...lines.map((l, slot) => ({ slot, points: l.points })),
      ...walks.map((w, i) => ({ slot: lines.length + i, points: w.points, walk: true })),
    ]),
  );
  const post = upload(postLayout, postMesh(), 8);
  const car = uploadTrack(carMesh());
  for (const shape of [track, post, car]) {
    own(shape.vertices);
    own(shape.indices);
  }
  let legs: ReturnType<typeof uploadTrack> | null = null;
  let legsFor: NetworkModel["trip"] = null;

  const postCount = model.schematic.stations.size;
  const postData = new Float32Array(postCount * POST_FLOATS);
  const posts = own(root.createBuffer(d.arrayOf(Post, postCount)).$usage("vertex"));
  const carData = new Float32Array(CARS * CAR_FLOATS);
  const cars = own(root.createBuffer(d.arrayOf(Car, CARS)).$usage("vertex"));

  const buildings = landmarkMesh();
  const landmark = own(root.createBuffer(landmarkLayout.schemaForCount(buildings.vertices.length / LANDMARK_FLOATS)).$usage("vertex"));
  landmark.write(buildings.vertices.buffer);
  const placeData = new Float32Array(MAX_PLACES * PLACE_FLOATS);
  const places = own(root.createBuffer(d.arrayOf(Landmark, MAX_PLACES)).$usage("vertex"));

  // --- Light and state -------------------------------------------------------------

  const frame = own(root.createBuffer(Frame).$usage("uniform"));
  const strips = own(root.createBuffer(d.arrayOf(StripState, MAX_STRIPS)).$usage("storage"));
  const stripData = new Float32Array(MAX_STRIPS * 8);
  const shadow = own(root.createTexture({ size: [SHADOW_SIZE, SHADOW_SIZE], format: SHADOW_DEPTH }).$usage("render", "sampled"));
  const shadowTest = root.createComparisonSampler({ compare: "less", magFilter: "linear", minFilter: "linear" });
  const river = own(
    root
      .createBuffer(d.arrayOf(d.vec4f, RIVER_POINTS), riverPoints(model.schematic.water?.path ?? NOWHERE).map(([x, y]) => d.vec4f(x, y, 0, 0)))
      .$usage("uniform"),
  );

  const frameGroup = root.createBindGroup(frameLayout, { frame, strips });
  const lightGroup = root.createBindGroup(lightLayout, { shadow, shadowTest, river });

  // --- Pipelines ----------------------------------------------------------------------

  const targets = { format };
  const primitive = { topology: "triangle-list", cullMode: "none" } as const;
  const depthStencil = { format: DEPTH, depthWriteEnabled: true, depthCompare: "less" } as const;
  const multisample = { count: SAMPLES };
  const trackIn = trackLayout.attrib;
  const postIn = { ...postLayout.attrib, ...postsLayout.attrib };
  const carIn = {
    center: trackLayout.attrib.center, offset: trackLayout.attrib.offset, normal: trackLayout.attrib.normal,
    ...carsLayout.attrib,
  };
  const landmarkIn = { ...landmarkLayout.attrib, ...landmarksLayout.attrib };
  const shared = { targets, primitive, depthStencil, multisample };
  const scene = {
    track: root.createRenderPipeline({ attribs: trackIn, vertex: trackVertex, fragment: trackFragment, ...shared }).with(frameGroup).with(lightGroup),
    post: root.createRenderPipeline({ attribs: postIn, vertex: postVertex, fragment: postFragment, ...shared }).with(frameGroup).with(lightGroup),
    car: root.createRenderPipeline({ attribs: carIn, vertex: carVertex, fragment: carFragment, ...shared }).with(frameGroup).with(lightGroup),
    landmark: root.createRenderPipeline({ attribs: landmarkIn, vertex: landmarkVertex, fragment: landmarkFragment, ...shared }).with(frameGroup).with(lightGroup),
  };
  const floor = root
    .createRenderPipeline({
      vertex: floorVertex,
      fragment: floorFragment,
      targets,
      primitive: { topology: "triangle-strip", cullMode: "none" },
      depthStencil,
      multisample,
    })
    .with(frameGroup)
    .with(lightGroup);

  const casting = { primitive, depthStencil: { format: SHADOW_DEPTH, depthWriteEnabled: true, depthCompare: "less" } } as const;
  const casts = {
    track: root.createRenderPipeline({ attribs: trackIn, vertex: trackShadow, ...casting }).with(frameGroup),
    post: root.createRenderPipeline({ attribs: postIn, vertex: postShadow, ...casting }).with(frameGroup),
    car: root.createRenderPipeline({ attribs: carIn, vertex: carShadow, ...casting }).with(frameGroup),
    landmark: root.createRenderPipeline({ attribs: landmarkIn, vertex: landmarkShadow, ...casting }).with(frameGroup),
  };

  await Promise.all(
    [...Object.values(scene), floor, ...Object.values(casts)].map((p) => p.initAsync()),
  );

  // --- Size ----------------------------------------------------------------------------

  const targetsFor = (width: number, height: number) => ({
    width,
    height,
    color: root.createTexture({ size: [width, height], format, sampleCount: SAMPLES }).$usage("render"),
    depth: root.createTexture({ size: [width, height], format: DEPTH, sampleCount: SAMPLES }).$usage("render"),
  });
  let surface: ReturnType<typeof targetsFor> | null = null;
  const dropSurface = () => {
    surface?.color.destroy();
    surface?.depth.destroy();
    surface = null;
  };
  const dropLegs = () => {
    legs?.vertices.destroy();
    legs?.indices.destroy();
    legs = null;
  };

  const sunProj = d.mat4x4f();
  {
    const { x1, x2, y1, y2 } = areaOf(model.schematic.lines.flatMap((l) => l.points));
    const [cx, cz] = [(x1 + x2) / 2, (y1 + y2) / 2];
    const reach = FLOOR_REACH;
    const view = mat4.lookAt([cx + SUN[0] * 50, SUN[1] * 50, cz + SUN[2] * 50], [cx, 0, cz], [0, 0, -1]);
    mat4.multiply(mat4.ortho(-reach, reach, -reach, reach, 5, 5 + SUN_RANGE), view, sunProj);
  }
  const viewProj = d.mat4x4f();

  return {
    draw(context: GPUCanvasContext, camera: OrbitCamera, theme: ModelTheme) {
      const { width, height } = context.canvas;
      if (surface?.width !== width || surface.height !== height) {
        dropSurface();
        surface = targetsFor(width, height);
      }
      if (legsFor !== model.trip) {
        dropLegs();
        legsFor = model.trip;
        const first = lines.length + walks.length;
        if (legsFor && model.legs.length > 0) {
          const paths = model.legs.map((_, i) => {
            const { points, lineId } = legsFor!.legs[i]!;
            return { slot: first + i, points, walk: lineId === null };
          });
          legs = uploadTrack(trackMesh(paths));
        }
      }

      model.strips.forEach((s, i) => {
        stripData.set([...s.color, model.heightOf(s), s.fade.value, s.swell.value, s.reveal, 0], i * 8);
      });
      strips.write(stripData.buffer);
      model.writePosts(postData);
      posts.write(postData.buffer);
      const carCount = model.writeCars(carData, CAR_LENGTH);
      cars.write(carData.buffer);
      model.writePlaces(placeData);
      places.write(placeData.buffer);
      mat4.copy(camera.matrix, viewProj);
      frame.write({
        viewProj,
        sunProj,
        eye: d.vec3f(...camera.eye),
        night: theme.night ? 1 : 0,
        sun: d.vec3f(...SUN),
        girth: model.girth,
        ground: d.vec3f(...theme.ground),
        ink: d.vec3f(...theme.ink),
        surface: d.vec3f(...theme.surface),
        river: d.vec3f(...theme.river),
      });

      const encoder = root.createCommandEncoder();
      type Pass = ReturnType<typeof encoder.beginRenderPass>;
      const drawSolids = (pass: Pass, set: Record<"track" | "post" | "car" | "landmark", TgpuRenderPipeline>) => {
        for (const shape of legs ? [track, legs] : [track]) {
          set.track.with(pass).with(trackLayout, shape.vertices).withIndexBuffer(shape.indices).drawIndexed(shape.count);
        }
        set.post.with(pass).with(postLayout, post.vertices).with(postsLayout, posts).withIndexBuffer(post.indices).drawIndexed(post.count, postCount);
        if (carCount > 0) {
          set.car.with(pass).with(trackLayout, car.vertices).with(carsLayout, cars).withIndexBuffer(car.indices).drawIndexed(car.count, carCount);
        }
        for (let from = 0; from < model.places.length; ) {
          const { kind } = model.places[from]!.spot.place;
          let to = from;
          while (model.places[to]?.spot.place.kind === kind) to++;
          const part = buildings.parts.get(kind)!;
          set.landmark.with(pass).with(landmarkLayout, landmark).with(landmarksLayout, places).draw(part.count, to - from, part.first, from);
          from = to;
        }
      };

      const shadowPass = encoder.beginRenderPass({ colorAttachments: [], depthStencilAttachment: { view: shadow } });
      drawSolids(shadowPass, casts);
      shadowPass.end();

      const scenePass = encoder.beginRenderPass({
        colorAttachments: [{ view: surface.color, resolveTarget: context, clearValue: backdrop(theme.ground), storeOp: "discard" }],
        depthStencilAttachment: { view: surface.depth, depthStoreOp: "discard" },
      });
      floor.with(scenePass).draw(4);
      drawSolids(scenePass, scene);
      scenePass.end();
      encoder.submit();
    },
    destroy() {
      dropSurface();
      dropLegs();
      for (const resource of owned) resource.destroy();
    },
  };
}
