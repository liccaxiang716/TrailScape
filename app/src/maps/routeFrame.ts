import { distanceMeters, type LonLat } from "../geography";

/** Local metric frame centered on the trace. Both paper artwork and overlays use this projection. */
export function routeFrame(
  route: LonLat[],
  width: number,
  height: number,
  padding: number,
) {
  const lons = route.map((p) => p[0]),
    lats = route.map((p) => p[1]);
  const west = Math.min(...lons),
    east = Math.max(...lons),
    south = Math.min(...lats),
    north = Math.max(...lats);
  const lon = (west + east) / 2,
    lat = (north + south) / 2;
  const yMeters = (6371000 * Math.PI) / 180,
    xMeters = yMeters * Math.cos((lat * Math.PI) / 180);
  const scale = Math.min(
    (width - 2 * padding) / ((east - west) * xMeters || 1),
    (height - 2 * padding) / ((north - south) * yMeters || 1),
  );
  function point([x, y]: LonLat): [number, number] {
    return [
      width / 2 + (x - lon) * xMeters * scale,
      height / 2 - (y - lat) * yMeters * scale,
    ];
  }
  return { point, scale };
}

export function routeMeasure(route: LonLat[]) {
  const cumulative = [0];
  for (let i = 1; i < route.length; i++) {
    cumulative.push(cumulative[i - 1] + distanceMeters(route[i - 1], route[i]));
  }
  return { cumulative, total: cumulative.at(-1) || 1 };
}

/** Interpolate distance along the mapped walk, including a shared return path. */
export function pointAt(
  route: LonLat[],
  cumulative: number[],
  total: number,
  progress: number,
): LonLat {
  if (route.length < 2) return route[0] ?? [0, 0];
  const target = Math.max(0, Math.min(1, progress)) * total;
  let i = 1;
  while (i < cumulative.length - 1 && cumulative[i] < target) i++;
  const span = cumulative[i] - cumulative[i - 1];
  const t =
    span > 0
      ? Math.max(0, Math.min(1, (target - cumulative[i - 1]) / span))
      : 0;
  const a = route[i - 1],
    b = route[i];
  return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
}
