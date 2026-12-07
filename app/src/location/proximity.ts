import type { TrailConfig } from "../trailCatalog";
import type { DevicePosition } from "./useDeviceLocation";

type Coordinate = [number, number];
export function distanceMeters(a: Coordinate, b: Coordinate) {
  const radians = Math.PI / 180;
  const latitude = (b[1] - a[1]) * radians;
  const longitude = (b[0] - a[0]) * radians;
  const h = Math.sin(latitude / 2) ** 2 +
    Math.cos(a[1] * radians) * Math.cos(b[1] * radians) *
    Math.sin(longitude / 2) ** 2;
  return 12742000 * Math.atan2(Math.sqrt(h), Math.sqrt(Math.max(0, 1 - h)));
}

export function checkpointProximity(
  trail: TrailConfig,
  checkpointId: string,
  position: DevicePosition | null,
  now = Date.now(),
) {
  const target = checkpointId === "finish"
    ? trail.geography.geographicRoute[0]
    : trail.geography.geographicCheckpoints.find((place) => place.id === checkpointId)?.coordinates;
  const distance = position && target
    ? distanceMeters([position.longitude, position.latitude], target)
    : null;
  const fresh = !!position && now - position.timestamp <= 120000 && position.timestamp - now <= 30000;
  const accurate = !!position && Number.isFinite(position.accuracy) && position.accuracy >= 0 && position.accuracy <= 60;
  const nearby = distance !== null && distance <= 60;
  return { distance, fresh, accurate, nearby, eligible: fresh && accurate && nearby };
}

/** Nearest point on the route; a visual reference, not a record of a walk. */
export function nearestRoutePosition(route: Coordinate[], position: DevicePosition) {
  if (route.length < 2) return { progress: 0, distanceMeters: Infinity };
  const device: Coordinate = [position.longitude, position.latitude];
  const longitudeScale = Math.cos(position.latitude * Math.PI / 180);
  const lengths = route.slice(1).map((point, i) => distanceMeters(route[i], point));
  const total = lengths.reduce((sum, value) => sum + value, 0);
  let bestDistance = Infinity;
  let bestAlong = 0;
  let along = 0;
  for (let i = 1; i < route.length; i++) {
    const a = route[i - 1], b = route[i];
    const dx = (b[0] - a[0]) * longitudeScale, dy = b[1] - a[1];
    const px = (device[0] - a[0]) * longitudeScale, py = device[1] - a[1];
    const squared = dx * dx + dy * dy;
    const t = squared ? Math.max(0, Math.min(1, (px * dx + py * dy) / squared)) : 0;
    const point: Coordinate = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
    const separation = distanceMeters(device, point);
    if (separation < bestDistance) {
      bestDistance = separation;
      bestAlong = along + lengths[i - 1] * t;
    }
    along += lengths[i - 1];
  }
  return { progress: total ? bestAlong / total : 0, distanceMeters: bestDistance };
}
