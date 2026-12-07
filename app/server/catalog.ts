import { geographicCheckpoints, geographicRoute } from "../src/geography";
import barkerRoute from "../src/joshuaRoute.json";
import barkerStops from "../src/joshuaStops.json";

import { customWalkSpecs } from "../src/planning/customWalkSpecs";
import walks from "../src/planning/walks.json";

export interface ServerTrail {
  sharedNotes?: Record<string,string>;
  id: string;
  checkpoints: { id: string; coordinates: [number, number] }[];
  finish: [number, number];
}

// The API and map share the sourced route coordinates. No browser arrival or
// illustrated terrain coordinate is accepted as location evidence.
export const serverTrails: Record<string, ServerTrail> = {
  ...Object.fromEntries(walks.map(walk => [walk.id, {
    id:walk.id,
    checkpoints:walk.stops.map(stop => ({id:stop.id, coordinates:walk.coordinates[stop.vertex] as [number,number]})),
    finish:walk.coordinates[walk.coordinates.length-1] as [number,number],
    sharedNotes:walk.id === "yosemite-vernal-fall" ? {"valley-junction":"yosemite-vernal-footbridge", footbridge:"yosemite-vernal-footbridge"} : undefined,
  }])),
  yosemite: {
    id: "yosemite",
    checkpoints: geographicCheckpoints.map(({ id, coordinates }) => ({ id, coordinates })),
    finish: geographicRoute[0],
  },
  joshua: {
    id: "joshua",
    checkpoints: barkerStops.map((stop) => ({ id: stop.id, coordinates: stop.coordinate as [number, number] })),
    finish: barkerRoute.coordinates[0] as [number, number],
  },
};

// Rebuild each personalized walk from the same stop manifest the client uses.
// Only these source-registered points are eligible for on-site discovery check-ins.
for (const source of Object.values(serverTrails)) {
  let pins = source.checkpoints;
  if (source.id === "yosemite-vernal-fall") {
    const bend = serverTrails["yosemite-vernal-footbridge"].checkpoints.find(stop => stop.id === "canyon-bend")!;
    pins = [pins[0], bend, ...pins.slice(1)];
  }
  const byId = new Map(pins.map(stop => [stop.id, stop]));
  for (const spec of customWalkSpecs(source.id, pins.map(stop => stop.id))) {
    serverTrails[spec.id] = {
      id: spec.id, finish: source.finish,
      checkpoints: spec.stops.map(id => byId.get(id)!),
      sharedNotes: Object.fromEntries(spec.stops.map(id => [id, source.sharedNotes?.[id] ??
        (source.id === "yosemite-vernal-fall" && id === "canyon-bend" ? "yosemite-vernal-footbridge" : source.id)])),
    };
  }
}

export function distanceMeters(a: [number, number], b: [number, number]): number {
  const r = Math.PI / 180;
  const q = Math.sin((b[1] - a[1]) * r / 2) ** 2
    + Math.cos(a[1] * r) * Math.cos(b[1] * r) * Math.sin((b[0] - a[0]) * r / 2) ** 2;
  return 6_371_000 * 2 * Math.atan2(Math.sqrt(q), Math.sqrt(Math.max(0, 1 - q)));
}
