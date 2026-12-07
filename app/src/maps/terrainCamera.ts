import { MathUtils, Vector3 } from "three";
import type { makeWalkSurface, SurfacePoint } from "./walkSurface";
import { pointAt, type routeMeasure } from "./routeFrame";
import type { LonLat } from "../geography";

type WalkSurface = ReturnType<typeof makeWalkSurface>;
const vertical = new Vector3(0, 1, 0);

export function terrainFrame(surface: WalkSurface, overhead: boolean, aspect: number, fov: number) {
  const points: Vector3[] = [];
  let peak = 0, slopeX = 0, slopeZ = 0, totalHeight = 0;
  for (let j = 0; j <= 16; j++) {
    for (let i = 0; i <= 20; i++) {
      const x = i / 20 - .5, z = j / 16 - .5;
      const y = surface.height(Math.round(i / 20 * (surface.cols - 1)), Math.round(j / 16 * (surface.rows - 1)));
      peak = Math.max(peak, y);
      slopeX += x * y;
      slopeZ += z * y;
      totalHeight += y;
      points.push(new Vector3(x * surface.width, y, z * surface.depth));
    }
  }
  // Look into the actual hillside from its lower side so the near ridge
  // doesn't hide the valley. A small oblique angle keeps relief readable.
  const facing = new Vector3(-slopeX, 0, -slopeZ);
  if (facing.length() < .012 * totalHeight) facing.set(.52, 0, 1);
  facing.normalize().applyAxisAngle(vertical, .22);
  const target = new Vector3(0, peak * .33, 0);
  const viewHeight = Math.max(surface.depth / .80, surface.width / (.92 * aspect));
  if (overhead) return {
    target, viewHeight, direction: vertical.clone(), distance: peak + surface.width + 3,
  };
  const direction = facing.setY(.76).normalize();
  const right = vertical.clone().cross(direction).normalize();
  const up = direction.clone().cross(right).normalize();
  const halfFov = Math.tan(MathUtils.degToRad(fov / 2));
  // Fit against both viewport axes in perspective. A phone's tall map and
  // a wide desktop pane should each keep the mapped perimeter on screen.
  let distance = 0;
  for (const point of points) {
    const v = point.sub(target);
    const near = v.dot(direction);
    distance = Math.max(distance,
      near + Math.abs(v.dot(right)) / (halfFov * aspect * .92),
      near + Math.abs(v.dot(up)) / (halfFov * .80));
  }
  return { target, direction, distance, viewHeight };
}


// Keep the sight line from the hiker to the camera above the registered DEM,
// including ridges between them. Points outside the model have no terrain.
export function clearFollowSightline(surface: WalkSurface, target: Vector3, eye: Vector3) {
  for (let step = 1; step <= 12; step++) {
    const t = step / 12;
    const u = MathUtils.lerp(target.x, eye.x, t) / surface.width + .5;
    const v = MathUtils.lerp(target.z, eye.z, t) / surface.depth + .5;
    if (u < 0 || u > 1 || v < 0 || v > 1) continue;
    const crest = surface.heightAtUV(u, v) + .045;
    eye.y = Math.max(eye.y, target.y + (crest - target.y) / t);
  }
}

export function getWalkingPose(surface: WalkSurface, route: LonLat[], measured: ReturnType<typeof routeMeasure>, fraction: number) {
  function ground(f: number) {
    return surface.point(pointAt(route, measured.cumulative, measured.total, f), .024);
  }
  const point = ground(fraction);
  const step = Math.min(.014, 14 / measured.total);
  const before = ground(fraction - step), after = ground(fraction + step);
  let dx = after[0] - before[0], dz = after[2] - before[2];
  // A turnaround on an out-and-back can have identical samples on either side.
  if (Math.hypot(dx, dz) < .00001) { dx = point[0] - before[0]; dz = point[2] - before[2]; }
  return {point, heading: Math.atan2(dx, dz)};
}

// Oblique, over-the-shoulder view. Look a little ahead of the marker so the next
// stretch of terrain stays visible, even in a narrow portrait viewport.
export function followView(surface: WalkSurface, point: SurfacePoint, bearing: number, aspect: number, zoom: number) {
  const height = MathUtils.clamp(1.42 / zoom * Math.max(1, .78 / Math.max(.25, aspect)), .78, 3.8);
  const yaw = bearing + .19;
  const target = new Vector3(...point);
  target.x += Math.sin(bearing) * .09;
  target.z += Math.cos(bearing) * .09;
  const ground = surface.heightAtUV(target.x / surface.width + .5, target.z / surface.depth + .5);
  target.y = Math.max(point[1], ground) + .07;
  const eye = new Vector3(target.x - Math.sin(yaw) * height * 1.22, target.y + height * .98, target.z - Math.cos(yaw) * height * 1.22);
  clearFollowSightline(surface, target, eye);
  return {eye, target, height};
}
