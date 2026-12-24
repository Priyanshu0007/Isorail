// Draws the app icon and writes every size of it. Run `node scripts/make-icons.mjs` after a change.
// The mark is a trip: a line that bends from one station up to the next.
import { mkdir, writeFile } from "node:fs/promises";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";

// sharp comes with Next, so it is looked up from there.
const require = createRequire(import.meta.url);
const sharp = createRequire(require.resolve("next/package.json"))("sharp");

const root = fileURLToPath(new URL("..", import.meta.url));

const GROUND = "#10295c"; // `--band` in globals.css
const STATION = "#ffffff";
const LINE = "#f9b233";

const CANVAS = 512;
const MIDDLE = CANVAS / 2;

/**
 * The trip, centred on the canvas. Its stations sit `dx` and `dy` either side of the middle, as rings
 * from `hole` to `rim`. The line between them is `line` thick, climbs at `SLOPE` and bends at `bend`.
 */
function mark({ dx, dy, bend, line, hole, rim }) {
  const SLOPE = (76 * Math.PI) / 180;
  const n = (v) => +v.toFixed(1);
  const at = (x, y) => `${n(MIDDLE + x)} ${n(MIDDLE + y)}`;

  // Where the level part would meet the slope, and how far before and after that the bend runs.
  const corner = dy / Math.tan(SLOPE);
  const reach = bend * Math.tan(SLOPE / 2);
  const level = [-corner - reach, dy];
  const slope = [-corner + reach * Math.cos(SLOPE), dy - reach * Math.sin(SLOPE)];
  const opposite = ([x, y]) => [-x, -y];

  const path =
    `M${at(-dx, dy)}L${at(...level)}A${bend} ${bend} 0 0 0 ${at(...slope)}` +
    `L${at(...opposite(slope))}A${bend} ${bend} 0 0 1 ${at(...opposite(level))}L${at(dx, -dy)}`;
  const station = (x, y) => {
    const [cx, cy] = at(x, y).split(" ");
    return (
      `<circle cx="${cx}" cy="${cy}" r="${n((hole + rim) / 2)}" fill="${GROUND}" ` +
      `stroke="${STATION}" stroke-width="${n(rim - hole)}"/>`
    );
  };
  return `<path fill="none" stroke="${LINE}" stroke-width="${n(line)}" d="${path}"/>${station(-dx, dy)}${station(dx, -dy)}`;
}

const tile = (radius, shape) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${CANVAS} ${CANVAS}">` +
  `<rect width="${CANVAS}" height="${CANVAS}" rx="${radius}" fill="${GROUND}"/>${mark(shape)}</svg>\n`;

const APP = { dx: 130, dy: 116, bend: 84, line: 62, hole: 29, rim: 59 };
// Heavier and larger, to read in a browser tab. At 16px each station is centred on a whole pixel.
const TAB = { dx: 144, dy: 144, bend: 100, line: 84, hole: 24, rim: 78 };

const shrink = (shape, by) => Object.fromEntries(Object.entries(shape).map(([key, v]) => [key, v * by]));

const tab = tile(104, TAB);
const rounded = tile(115, APP);
// Phones cut these to their own shape, so they fill the square. Android keeps only the middle 80%.
const square = tile(0, APP);
const maskable = tile(0, shrink(APP, 0.85));

const png = (svg, px) => sharp(Buffer.from(svg), { density: 288 }).resize(px, px).png().toBuffer();

/** An .ico is a header, one 16-byte entry per image, then the PNGs. */
function ico(images) {
  const header = Buffer.alloc(6 + 16 * images.length);
  header.writeUInt16LE(1, 2);
  header.writeUInt16LE(images.length, 4);
  let at = header.length;
  images.forEach(({ px, data }, i) => {
    const entry = 6 + 16 * i;
    header.writeUInt8(px, entry);
    header.writeUInt8(px, entry + 1);
    header.writeUInt16LE(1, entry + 4);
    header.writeUInt16LE(32, entry + 6);
    header.writeUInt32LE(data.length, entry + 8);
    header.writeUInt32LE(at, entry + 12);
    at += data.length;
  });
  return Buffer.concat([header, ...images.map(({ data }) => data)]);
}

await mkdir(`${root}/public/icons`, { recursive: true });
await Promise.all([
  writeFile(`${root}/src/app/icon.svg`, tab),
  writeFile(
    `${root}/src/app/favicon.ico`,
    ico(await Promise.all([16, 32, 48].map(async (px) => ({ px, data: await png(tab, px) })))),
  ),
  // iOS paints see-through pixels black, so this one has no alpha.
  writeFile(`${root}/src/app/apple-icon.png`, await sharp(await png(square, 180)).removeAlpha().png().toBuffer()),
  writeFile(`${root}/public/icons/icon-192.png`, await png(rounded, 192)),
  writeFile(`${root}/public/icons/icon-512.png`, await png(rounded, 512)),
  writeFile(`${root}/public/icons/maskable-512.png`, await png(maskable, 512)),
]);
