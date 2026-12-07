import { mapInk } from "./mapInk";
import { eyeProjection, ribbonRange, type EyeSurface, type TrailEyes, type TrailRibbon } from "./trailEye";
import type { SurfacePoint } from "./walkSurface";

const buffers = new WeakMap<CanvasRenderingContext2D, {image: ImageData; depths: Float32Array}>();

// Near-to-far heightfield columns keep the foreground and the horizon tied to the
// real DEM. Each column records the visible depth for the guide painted below.
export function drawEyeTerrain(ctx: CanvasRenderingContext2D, surface: EyeSurface, view: TrailEyes, texture: ImageData | null, ribbon: TrailRibbon, progress: number, desert: boolean) {
  const {width, height} = ctx.canvas;
  const screen = eyeProjection(view, width, height, true);
  let buffer = buffers.get(ctx);
  if (!buffer || buffer.image.width !== width || buffer.image.height !== height) {
    buffer = {image:ctx.createImageData(width, height), depths:new Float32Array(width * height)};
    buffers.set(ctx, buffer);
  }
  const {image, depths} = buffer, pixels = image.data;
  pixels.fill(0);
  depths.fill(Infinity);
  const far = Math.hypot(surface.width, surface.depth);
  const fog = desert ? [222, 207, 184] : [200, 215, 211];
  const ground = desert ? [146, 122, 91] : [99, 117, 91];
  const uEye = view.eye[0] / surface.width + .5, vEye = view.eye[2] / surface.depth + .5;
  for (let x = 0; x < width; x++) {
    const side = (x + .5 - width / 2) / screen.focal;
    const du = (screen.sx - screen.sz * side) / surface.width;
    const dv = (screen.sz + screen.sx * side) / surface.depth;
    let bottom = height, previousDepth = view.near, previousY = Infinity;
    for (let depth = view.near; depth < far; depth += Math.max(.1 * surface.scale, depth * .013)) {
      const u = uEye + depth * du, v = vEye + depth * dv;
      if (u < 0 || u > 1 || v < 0 || v > 1) break;
      const elevation = surface.heightAtUV(u, v);
      const currentY = screen.horizon - (elevation - view.eye[1]) * screen.focal / depth;
      const y = Math.max(0, Math.floor(currentY));
      if (y < bottom) {
        // Perspective-correct texel depth between samples preserves the texture on
        // granite faces and keeps the skyline from stretching into vertical bands.
        for (let line = y; line < bottom; line++) {
          const t = Number.isFinite(previousY) ? Math.max(0, Math.min(1, (line + .5 - currentY) / (previousY - currentY))) : 0;
          const distance = 1 / ((1 - t) / depth + t / previousDepth);
          let r = ground[0], g = ground[1], b = ground[2];
          if (texture) {
            const tx = Math.max(0, Math.min(texture.width - 1, (uEye + distance * du) * (texture.width - 1)));
            const ty = Math.max(0, Math.min(texture.height - 1, (vEye + distance * dv) * (texture.height - 1)));
            const col = Math.floor(tx), row = Math.floor(ty), base = (row * texture.width + col) * 4;
            const east = col + 1 < texture.width ? 4 : 0, south = row + 1 < texture.height ? texture.width * 4 : 0;
            const dx = tx - col, dy = ty - row, data = texture.data;
            const sample = (ch: number) => (data[base + ch] * (1 - dx) + data[base + east + ch] * dx) * (1 - dy) +
              (data[base + south + ch] * (1 - dx) + data[base + south + east + ch] * dx) * dy;
            r = sample(0); g = sample(1); b = sample(2);
          }
          const mist = Math.min(.62, distance / far * .84), pixel = line * width + x;
          depths[pixel] = distance;
          pixels[pixel * 4] = r * (1 - mist) + fog[0] * mist;
          pixels[pixel * 4 + 1] = g * (1 - mist) + fog[1] * mist;
          pixels[pixel * 4 + 2] = b * (1 - mist) + fog[2] * mist;
          pixels[pixel * 4 + 3] = 255;
        }
        bottom = y;
        if (!y) break;
      }
      previousDepth = depth; previousY = currentY;
    }
  }
  ctx.putImageData(image, 0, 0);
  const range = ribbonRange(ribbon, progress);
  function paint(a: SurfacePoint, b: SurfacePoint, c: SurfacePoint, d: SurfacePoint, color: string) {
    const poly = [screen.project(a), screen.project(b), screen.project(c), screen.project(d)];
    if (!poly.every(p => p !== null)) return;
    const cx = Math.round((poly[0].x + poly[2].x) / 2), cy = Math.round((poly[0].y + poly[2].y) / 2);
    const depth = (poly[0].depth + poly[2].depth) / 2;
    if (cx >= 0 && cx < width && cy >= 0 && cy < height && depth > depths[cy * width + cx] * 1.12 + surface.scale * 2) return;
    ctx.fillStyle = color; ctx.beginPath(); ctx.moveTo(poly[0].x, poly[0].y);
    for (let i = 1; i < 4; i++) ctx.lineTo(poly[i].x, poly[i].y);
    ctx.closePath(); ctx.fill();
  }
  const quads = [];
  for (let i = range.start; i < range.end; i++) {
    const row = ribbon.rows[i];
    const depth = screen.project(row.center)?.depth;
    if (depth) quads.push({i, depth});
  }
  quads.sort((a,b) => b.depth - a.depth);
  ctx.save();
  ctx.globalAlpha = .9;
  for (const {i} of quads) {
    const a = ribbon.rows[i].edges, b = ribbon.rows[i + 1].edges;
    for (let band = 0; band < a.length - 1; band++) {
      paint(a[band], b[band], b[band + 1], a[band + 1], band === 1 ? mapInk.route : mapInk.casing);
    }
  }
  ctx.restore();
}
