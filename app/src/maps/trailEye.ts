import type { LonLat } from "../geography";
import { pointAt, type routeMeasure } from "./routeFrame";
import type { makeWalkSurface, SurfacePoint } from "./walkSurface";

export type EyeSurface = ReturnType<typeof makeWalkSurface>;
type Measure = ReturnType<typeof routeMeasure>;
export const eyeHeightMeters = 1.68;
export const maxLookPitch = Math.PI * .32;
const clamp = (x: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, x));

export function trailEyes(surface: EyeSurface, route: LonLat[], measured: Measure, fraction: number, look: { yaw: number; pitch: number }, zoom: number) {
  const ground = (f: number) => surface.point(pointAt(route, measured.cumulative, measured.total, f));
  const point = ground(fraction);
  const ahead = ground(fraction + 4 / measured.total);
  const behind = ground(fraction - 2 / measured.total);
  let dx = ahead[0] - point[0], dz = ahead[2] - point[2], dy = ahead[1] - point[1];
  if (Math.hypot(dx, dz) < surface.scale * .3) {
    dx = point[0] - behind[0]; dz = point[2] - behind[2]; dy = point[1] - behind[1];
  }
  const yaw = Math.atan2(dx, dz) + look.yaw;
  // Preserve the horizon while letting the direction of travel pick up a steep pitch.
  const incline = clamp(Math.atan2(dy, Math.hypot(dx, dz)), -.38, .38);
  const pitch = clamp(-.105 + incline * .64 + look.pitch, -maxLookPitch, maxLookPitch);
  const eye: SurfacePoint = [point[0], point[1] + eyeHeightMeters * surface.scale, point[2]];
  return {eye, yaw, pitch, fov: clamp(66 / Math.sqrt(zoom), 48, 83), near: surface.scale * .12};
}
export type TrailEyes = ReturnType<typeof trailEyes>;

export function eyeProjection(view: TrailEyes, width: number, height: number, levelLens = false) {
  const sx = Math.sin(view.yaw), sz = Math.cos(view.yaw);
  const sin = Math.sin(view.pitch), cos = Math.cos(view.pitch);
  const focal = height / (2 * Math.tan(view.fov * Math.PI / 360));
  const horizon = height * .5 + focal * Math.tan(view.pitch);
  function project(p: SurfacePoint) {
    const x = p[0] - view.eye[0], y = p[1] - view.eye[1], z = p[2] - view.eye[2];
    const forward = sx * x + sz * z, right = -sz * x + sx * z;
    const depth = levelLens ? forward : forward * cos + y * sin;
    if (depth <= view.near) return null;
    return {x:width / 2 + right / depth * focal,
      y:levelLens ? horizon - y / depth * focal : height / 2 - (y * cos - forward * sin) / depth * focal, depth};
  }
  return {project, focal, horizon, sx, sz};
}

export function visibleFromTrail(surface: EyeSurface, eye: SurfacePoint, point: SurfacePoint) {
  const dx = point[0] - eye[0], dy = point[1] - eye[1], dz = point[2] - eye[2];
  const samples = Math.ceil(Math.hypot(dx, dz) / (surface.scale * 2));
  for (let i = 1; i < samples; i++) {
    const part = i / samples;
    const ground = surface.heightAtUV((eye[0] + dx * part) / surface.width + .5, (eye[2] + dz * part) / surface.depth + .5);
    if (ground > eye[1] + dy * part + surface.scale * .15) return false;
  }
  return true;
}

// The ground ribbon follows the exact geometry of the chosen walk.
export function trailRibbon(surface: EyeSurface, route: LonLat[], measured: Measure) {
  const meters = 1.6, steps = Math.max(2, Math.ceil(measured.total / meters));
  const rows: {edges: SurfacePoint[]; center: SurfacePoint}[] = [];
  let segment = 1;
  for (let i = 0; i <= steps; i++) {
    const d = i / steps * measured.total;
    while (segment < route.length - 1 && measured.cumulative[segment] < d) segment++;
    const a = route[segment - 1], b = route[segment];
    const t = (d - measured.cumulative[segment - 1]) / (measured.cumulative[segment] - measured.cumulative[segment - 1] || 1);
    const center = surface.point([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t], surface.scale * .12);
    const start = surface.point(a), finish = surface.point(b);
    const dx = finish[0] - start[0], dz = finish[2] - start[2], len = Math.hypot(dx, dz) || 1;
    function side(width: number): SurfacePoint {
      const x = center[0] - dz / len * width * surface.scale, z = center[2] + dx / len * width * surface.scale;
      return [x, surface.heightAtUV(x / surface.width + .5, z / surface.depth + .5) + surface.scale * .12, z];
    }
    // Keep a continuous, narrow casing readable over both dark forest and pale granite.
    rows.push({edges: [side(.15), side(.108), side(-.108), side(-.15)], center});
  }
  return {rows, metersPerRow:measured.total / steps};
}
export type TrailRibbon = ReturnType<typeof trailRibbon>;
export function ribbonRange(ribbon: TrailRibbon, progress: number) {
  const row = progress * (ribbon.rows.length - 1);
  return {start:Math.max(0, Math.floor(row - 55 / ribbon.metersPerRow)), end:Math.min(ribbon.rows.length - 1, Math.ceil(row + 150 / ribbon.metersPerRow))};
}
