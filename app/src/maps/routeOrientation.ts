import type { LonLat } from "../geography";
import { pointAt, routeMeasure } from "./routeFrame";
import { makeWalkSurface, surfaceGrid } from "./walkSurface";

const metersPerMile = 1609.344;

export function routeMileposts(route: LonLat[]) {
  if (route.length < 2) return [];
  const { total, cumulative } = routeMeasure(route);
  const miles = total / metersPerMile;
  // Whole and fractional miles are easier to recognize in the field than arbitrary fractions of a loop.
  const interval = [.05, .1, .25, .5, 1, 2, 5, 10].find(step => miles / step <= 5.5) ?? 10;
  const markers = [];
  for (let tick = 1; tick * interval < miles - interval * .15; tick++) {
    const distance = Number((tick * interval).toFixed(2));
    const progress = distance / miles;
    markers.push({ miles: distance, progress, coordinate: pointAt(route, cumulative, total, progress) });
  }
  return markers;
}

export function routeElevationProfile(walkKey: string, route: LonLat[]) {
  const { total, cumulative } = routeMeasure(route);
  const surface = makeWalkSurface(surfaceGrid(walkKey));
  const totalMiles = total / metersPerMile;
  const intervals = Math.max(2, Math.min(240, Math.ceil(total / 15)));
  const samples = Array.from({ length: intervals + 1 }, (_, index) => {
    const progress = index / intervals;
    const location = pointAt(route, cumulative, total, progress);
    return { progress, miles: totalMiles * progress, feet: surface.elevationMeters(location) / .3048 };
  });
  const heights = samples.map(sample => sample.feet);
  return { samples, minFeet: Math.min(...heights), maxFeet: Math.max(...heights), totalMiles };
}
