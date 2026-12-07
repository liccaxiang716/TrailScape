import { distanceMeters, type LonLat } from "../geography";
import grid0 from "./data/terrain/joshua-mastodon-peak.json";
import grid1 from "./data/terrain/joshua-ryan-mountain.json";
import grid2 from "./data/terrain/joshua-skull-rock.json";
import grid3 from "./data/terrain/joshua.json";
import grid4 from "./data/terrain/yosemite-mirror-lake.json";
import grid5 from "./data/terrain/yosemite-vernal-fall.json";
import grid6 from "./data/terrain/yosemite-vernal-footbridge.json";
import grid7 from "./data/terrain/yosemite.json";

export const elevationGrids = {
  "joshua-mastodon-peak": grid0,
  "joshua-ryan-mountain": grid1,
  "joshua-skull-rock": grid2,
  "joshua": grid3,
  "yosemite-mirror-lake": grid4,
  "yosemite-vernal-fall": grid5,
  "yosemite-vernal-footbridge": grid6,
  "yosemite": grid7,
};
type Grid = (typeof elevationGrids)[keyof typeof elevationGrids];
export type SurfacePoint = [number, number, number];

// Bounds are the four outer edges of the WGS84 USGS GeoTIFF. Rows run north to south.
export function makeWalkSurface(grid: Grid, detail?: ArrayBuffer) {
  const [west, south, east, north] = grid.bounds;
  const mid = (south + north) / 2;
  const widthMeters = distanceMeters([west,mid], [east,mid]);
  const depthMeters = distanceMeters([west,south], [west,north]);
  const scale = Math.min(6.2 / widthMeters, 5 / depthMeters);
  const width = widthMeters * scale, depth = depthMeters * scale;
  const header = detail ? new DataView(detail) : null;
  const cols = header?.getUint16(0, true) ?? grid.cols;
  const rows = header?.getUint16(2, true) ?? grid.rows;
  if (detail && (cols < 2 || rows < 2 || detail.byteLength !== 4 + cols * rows * 2))
    throw new Error("Invalid terrain detail grid.");
  const values = detail
    ? new DataView(detail, 4)
    : new DataView(Uint8Array.from(atob(grid.dm), c => c.charCodeAt(0)).buffer);
  function height(i: number, j: number) {
    return (values.getUint16((j * cols + i) * 2, true) - grid.minimumDm) * .1 * scale;
  }
  function uv([lon,lat]: LonLat) {
    return [(lon - west) / (east - west), (north - lat) / (north - south)];
  }
  function heightAtUV(u: number, v: number) {
    const col = Math.max(0,Math.min(cols - 1,u * (cols - 1)));
    const row = Math.max(0,Math.min(rows - 1,v * (rows - 1)));
    const i = Math.min(Math.floor(col),cols - 2), j = Math.min(Math.floor(row),rows - 2);
    const x = col - i, z = row - j;
    const a = height(i,j), b = height(i+1,j), c = height(i,j+1), d = height(i+1,j+1);
    // Use the same diagonal as the visible triangles.
    return x + z <= 1 ? a + x*(b-a) + z*(c-a) : d + (1-x)*(c-d) + (1-z)*(b-d);
  }
  function point(coord: LonLat, lift = 0): SurfacePoint {
    const [u,v] = uv(coord);
    return [(u-.5)*width, heightAtUV(u, v) + lift, (v-.5)*depth];
  }
  function drape(route: LonLat[], lift: number) {
    const line: SurfacePoint[] = [point(route[0], lift)];
    for (let i=1; i<route.length; i++) {
      const a=route[i-1], b=route[i], from=uv(a), to=uv(b);
      const steps=Math.max(1,Math.ceil(Math.max(Math.abs(to[0]-from[0])*cols,Math.abs(to[1]-from[1])*rows)*2));
      for (let n=1; n<=steps; n++) {
        const f=n/steps;
        line.push(point([a[0]+(b[0]-a[0])*f,a[1]+(b[1]-a[1])*f],lift));
      }
    }
    return line;
  }
  const elevationMeters = (coord: LonLat) => point(coord)[1] / scale + grid.minimumDm / 10;
  return {cols,rows,width,depth,scale,baseAltitude:grid.minimumDm / 10,point,height,heightAtUV,drape,elevationMeters};
}
export function surfaceGrid(key: string) {
  const grid = elevationGrids[key as keyof typeof elevationGrids];
  if (!grid) throw new Error("Missing elevation grid for " + key);
  return grid;
}
