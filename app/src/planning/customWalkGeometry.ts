import type { LonLat } from "../geography";
import { routeMeasure } from "../maps/routeFrame";
import { makeWalkSurface, surfaceGrid } from "../maps/walkSurface";
import { walkKey, type TrailConfig } from "../trailCatalog";
import { customWalkSpecs, type CustomWalkSpec } from "./customWalkSpecs";

type Segment = { points: LonLat[]; end: string; side: "forward" | "reverse" };

function prepare(source: TrailConfig) {
  const route = source.geography.geographicRoute;
  const { elevationMeters: elevation } = makeWalkSurface(
    surfaceGrid(walkKey(source)),
  );
  const measure = routeMeasure(route);
  const vertices = new Map(
    source.geography.geographicCheckpoints.map((stop) => {
      // Shared access spurs visit the same vertex twice. Use its registered passage.
      let vertex = -1;
      let best = Infinity;
      route.forEach(([lon, lat], i) => {
        if (
          Math.abs(lon - stop.coordinates[0]) > 1e-8 ||
          Math.abs(lat - stop.coordinates[1]) > 1e-8
        )
          return;
        const offset = Math.abs(
          measure.cumulative[i] / measure.total - stop.progress,
        );
        if (offset < best) {
          vertex = i;
          best = offset;
        }
      });
      if (vertex < 0) throw new Error("Missing source vertex for " + stop.id);
      return [stop.id, vertex];
    }),
  );
  return { route, vertices, elevation };
}
function routeGPX(name: string, coordinates: LonLat[]) {
  const escaped = name
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
  const points = coordinates
    .map(([lon, lat]) => '<trkpt lat="' + lat + '" lon="' + lon + '"/>')
    .join("");
  const xml =
    '<?xml version="1.0" encoding="UTF-8"?><gpx version="1.1" creator="TrailScape" xmlns="http://www.topografix.com/GPX/1/1"><trk><name>' +
    escaped +
    "</name><trkseg>" +
    points +
    "</trkseg></trk></gpx>";
  return "data:application/gpx+xml;charset=utf-8," + encodeURIComponent(xml);
}

function makeWalk(
  source: TrailConfig,
  spec: CustomWalkSpec,
  data: ReturnType<typeof prepare>,
): TrailConfig {
  const geo = source.geography;
  const original = geo.mappedRouteInfo;
  const legs: Segment[] = [];
  if (spec.forward)
    legs.push({
      end: spec.forward,
      side: "forward",
      points: data.route.slice(0, data.vertices.get(spec.forward)! + 1),
    });
  if (spec.reverse)
    legs.push({
      end: spec.reverse,
      side: "reverse",
      points: data.route.slice(data.vertices.get(spec.reverse)!).reverse(),
    });
  const coordinates: LonLat[] = [data.route[0]];
  const positions = new Map<string, number>();
  const outwardStop = new Map<string, number>();
  let walked = 0;
  let gain = 0;
  for (const leg of legs) {
    const startIndex = coordinates.length - 1;
    coordinates.push(...leg.points.slice(1));
    for (const [id, index] of data.vertices) {
      const fromStart =
        leg.side === "forward" ? index : data.route.length - 1 - index;
      if (fromStart < leg.points.length && !positions.has(id)) {
        positions.set(id, startIndex + fromStart);
        outwardStop.set(id, legs.indexOf(leg));
      }
    }
    coordinates.push(...leg.points.slice(0, -1).reverse());
    const measured = routeMeasure(leg.points);
    walked += 2 * measured.total;
    // Sample ground at least 20 m apart to reduce sub-cell elevation chatter.
    // On an out-and-back every change in height is climbed once in one direction.
    let priorDistance = 0,
      priorHeight = data.elevation(leg.points[0]);
    for (let i = 1; i < leg.points.length; i++) {
      if (
        measured.cumulative[i] - priorDistance < 20 &&
        i !== leg.points.length - 1
      )
        continue;
      const next = data.elevation(leg.points[i]);
      gain += Math.abs(next - priorHeight);
      priorDistance = measured.cumulative[i];
      priorHeight = next;
    }
  }
  const measured = routeMeasure(coordinates);
  const checkpoint = new Map(geo.geographicCheckpoints.map((s) => [s.id, s]));
  const title = (id: string) => checkpoint.get(id)!.title;
  const name = legs.map((leg) => title(leg.end)).join(" + ");
  const geographicCheckpoints = spec.stops.map((id) => ({
    ...checkpoint.get(id)!,
    progress: measured.cumulative[positions.get(id)!] / measured.total,
  }));
  const stops = new Map(source.checkpoints.map((s) => [s.id, s]));
  const checkpoints = spec.stops.map((id) => stops.get(id)!);
  const fractions = geographicCheckpoints.map((s) => s.progress);
  const miles = walked / 1609.344;
  const gainFeet = Math.round(gain / 0.3048 / 5) * 5;
  const ratio = walked / geo.mappedLengthMeters;
  const walkingMinutes = Math.max(
    3,
    Math.round(original.walkingMinutes * ratio),
  );
  const upper = Math.max(
    walkingMinutes,
    Math.ceil((source.walkingRange?.[1] ?? original.walkingMinutes) * ratio),
  );
  const lower = Math.min(
    walkingMinutes,
    Math.max(
      2,
      Math.floor((source.walkingRange?.[0] ?? original.walkingMinutes) * ratio),
    ),
  );
  // Segment effort is an estimate; the NPS rating is for the complete named trail.
  const difficulty =
    (gainFeet > 550 && miles > 1.5) ||
    (gainFeet > 240 && gain / (walked / 2) > 0.13)
      ? "Challenging"
      : gainFeet > 120 ||
          (gainFeet > 35 && gain / (walked / 2) > 0.075) ||
          (source.id === "yosemite" && spec.stops.includes("granite-stairs")) ||
          miles > 3
        ? "Moderate"
        : "Easy";
  const direction =
    legs.length === 1 ? "Out and back" : "Two out-and-back legs";
  const description =
    legs.length === 1
      ? "Follow the mapped trail to " + name + ", then retrace your steps."
      : "Walk to " +
        title(legs[0].end) +
        ", return to the trailhead, then walk to " +
        title(legs[1].end) +
        " and back.";
  const itinerary = geographicCheckpoints.map((s, i) => {
    const firstOnSecond =
      i > 0 &&
      outwardStop.get(s.id)! >
        outwardStop.get(geographicCheckpoints[i - 1].id)!;
    const detail = firstOnSecond
      ? "Retrace your steps to the trailhead. Follow the other marked approach to " +
        s.title +
        "."
      : "Follow the mapped trail to " + s.title + ".";
    return {
      title: s.title,
      instruction: detail,
      feature: s.title,
      terrain: source.surfaceLabel,
      start: fractions[i - 1] ?? 0,
      end: s.progress,
    };
  });
  itinerary.push({
    title: "Return to the trailhead",
    instruction: "Retrace your marked approach to " + original.trailhead + ".",
    feature: original.trailhead,
    terrain: source.surfaceLabel,
    start: fractions.at(-1)!,
    end: 1,
  });
  let gpx: string;
  return {
    ...source,
    walkId: spec.id,
    sourceWalkId: spec.source,
    turnaroundIds: legs.map((leg) => leg.end),
    storageKey: "trailscape-" + spec.id + "-v1",
    routeDescription: description,
    walkingRange: [lower, upper],
    checkpoints,
    distanceNote:
      "Distance follows the selected mapped sections. Climb is estimated from USGS terrain.",
    geography: {
      ...geo,
      geographicRoute: coordinates,
      geographicCheckpoints,
      checkpointFractions: fractions,
      mappedLengthMeters: measured.total,
      itinerary,
      routeSections: itinerary.map((s) => ({
        startProgress: s.start,
        endProgress: s.end,
      })),
      mappedRouteInfo: {
        ...original,
        id: spec.id,
        name,
        direction,
        officialDistanceMiles: Number(miles.toFixed(2)),
        walkingMinutes,
        durationLabel:
          lower === upper
            ? "~" + walkingMinutes + " min"
            : lower + "–" + upper + " min",
        elevationGainFeet: gainFeet,
        difficulty,
        parkRating: undefined,
        get gpx() {
          return (gpx ??= routeGPX(name, coordinates));
        },
      },
    },
  };
}

const cache = new Map<string, Map<string, TrailConfig>>();
export function customVariants(source: TrailConfig) {
  const key = walkKey(source);
  const stored = cache.get(key);
  if (stored) return stored;
  const data = prepare(source);
  const variants = customWalkSpecs(
    key,
    source.checkpoints.map((s) => s.id),
  );
  const result = new Map(
    variants.map((spec) => [spec.id, makeWalk(source, spec, data)]),
  );
  cache.set(key, result);
  return result;
}
