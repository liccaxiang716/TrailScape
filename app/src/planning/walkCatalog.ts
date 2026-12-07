import { stopDiscoveryCues } from "./stopDiscoveryCues";
import { customVariants } from "./customWalkGeometry";
import walks from "./walks.json";
import {
  trailConfigs,
  walkKey,
  type ActiveTrailId,
  type TrailConfig,
} from "../trailCatalog";
import { routeMeasure } from "../maps/routeFrame";
import type { LonLat } from "../geography";
import type { Checkpoint } from "../data";
import {
  chosenInterests,
  undecidedEffort,
  type Preferences,
} from "../preferences";

function formatTime(min: number, max: number) {
  if (min === max) return min % 60 === 0 ? `~${min / 60} hr` : `~${min} min`;
  return min % 60 === 0 && max % 60 === 0
    ? `${min / 60}–${max / 60} hr`
    : `${min}–${max} min`;
}

function makeWalk(data: (typeof walks)[number]): TrailConfig {
  const park = trailConfigs[data.park as ActiveTrailId];
  const coordinates = data.coordinates as LonLat[];
  const { cumulative, total } = routeMeasure(coordinates);
  const [min, max] = data.minutes;
  const geographicCheckpoints = data.stops.map((s) => ({
    id: s.id,
    title: s.title,
    coordinates: coordinates[s.vertex],
    progress: cumulative[s.vertex] / total,
  }));
  const checkpoints = data.stops.map(
    (s): Checkpoint => ({
      id: s.id,
      title: s.title,
      category: s.kind,
      teaser: s.teaser,
      story: s.story,
      noticePrompt: s.activity,
      icon: /water|river|creek|lake|oasis|fall|bridge/i.test(s.kind)
        ? "water"
        : /plant|forest|wood|scrub/i.test(s.kind)
          ? "tree"
          : "mountain",
      position: [0, 0],
      collectible: s.title + " fragment",
      locked: true,
      peerNotes: [],
    }),
  );
  const fractions = geographicCheckpoints.map((s) => s.progress);
  const phases = [
    ...data.stops.map((s) => ({
      title: s.title,
      instruction: s.teaser,
      feature: s.kind,
    })),
    {
      title: "Return to the trailhead",
      instruction:
        data.shape === "Loop"
          ? "Complete the marked loop back to the starting point."
          : "Retrace the marked path to the starting point.",
      feature: data.trailhead,
    },
  ];
  const itinerary = phases.map((s, i) => ({
    ...s,
    terrain: data.surface,
    start: fractions[i - 1] ?? 0,
    end: fractions[i] ?? 1,
  }));
  return {
    ...park,
    walkId: data.id,
    storageKey: `trailscape-${data.id}-v1`,
    contextURL: `/geodata/${data.id}-context.geojson`,
    surfaceLabel: data.surface,
    accessNote: data.access,
    trailheadAccess: data.trailhead,
    routeDescription: data.description,
    footing: data.footing,
    light: data.light,
    walkingRange: [min, max],
    distanceNote:
      data.distanceNote ??
      `The park guide lists ${data.officialMiles} mi. The complete mapped track measures ${(total / 1609.344).toFixed(2)} mi from this trailhead.`,
    stopCues: Object.fromEntries(
      data.stops.map((s) => [
        s.id,
        {
          name: s.title,
          kind: s.kind,
          preview: s.teaser,
          activities: {
            ...Object.fromEntries(s.interests.map((interest) => [interest, s.activity])),
            ...stopDiscoveryCues[s.id],
          },
        },
      ]),
    ),
    geography: {
      geographicRoute: coordinates,
      geographicCheckpoints,
      checkpointFractions: fractions,
      mappedLengthMeters: total,
      mappedRouteInfo: {
        id: data.id,
        name: data.name,
        officialDistanceMiles: data.officialMiles,
        walkingMinutes: Math.round((min + max) / 2),
        durationLabel: formatTime(min, max),
        elevationGainFeet: data.gainFeet,
        difficulty: data.difficulty,
        parkRating: data.difficulty === "Challenging" ? "Strenuous" : data.difficulty,
        direction: data.shape,
        surface: data.surface,
        trailhead: data.trailhead,
        shuttle: data.trailhead,
        gpx: `/geodata/${data.id}.gpx`,
      },
      itinerary,
      routeSections: itinerary.map((s) => ({
        startProgress: s.start,
        endProgress: s.end,
      })),
      routeSource: {
        ...park.geography.routeSource,
        title: data.sourceUrl.includes("openstreetmap.org")
          ? "© OpenStreetMap contributors"
          : "National Park Service — Public Trails",
        geometry: data.sourceUrl,
        guide: data.guideUrl,
      },
    },
    checkpoints,
  };
}
const catalog = [...Object.values(trailConfigs), ...walks.map(makeWalk)];
const byId = new Map(catalog.map((w) => [walkKey(w), w]));
// Both Vernal walks share the same source vertices from Happy Isles to the footbridge.
function sharedApproach(source: TrailConfig) {
  if (walkKey(source) !== "yosemite-vernal-fall") return source;
  const short = byId.get("yosemite-vernal-footbridge")!;
  const bend = short.checkpoints.find(stop => stop.id === "canyon-bend")!;
  const pin = short.geography.geographicCheckpoints.find(stop => stop.id === bend.id)!;
  return {
    ...source,
    checkpoints: [source.checkpoints[0], bend, ...source.checkpoints.slice(1)],
    stopCues: {...source.stopCues, [bend.id]: short.stopCues![bend.id]},
    geography: {...source.geography, geographicCheckpoints: [source.geography.geographicCheckpoints[0],pin,...source.geography.geographicCheckpoints.slice(1)]},
  };
}
export function variantsForWalk(source: TrailConfig) {
  return customVariants(sharedApproach(source));
}
export function walkById(id: string): TrailConfig | undefined {
  if (!id.includes("~")) return byId.get(id);
  const source = byId.get(id.split("~", 1)[0]);
  return source ? variantsForWalk(source).get(id) : undefined;
}
export const walksInPark = (park: ActiveTrailId) =>
  catalog.filter((w) => w.id === park);
export function initialWalk() {
  try {
    return (
      walkById(localStorage.getItem("trailscape-selected-trail") ?? "") ??
      trailConfigs.yosemite
    );
  } catch {
    return trailConfigs.yosemite;
  }
}

const ratings = ["Easy", "Moderate", "Challenging"];
const baseInterests = {
  yosemite: [
    "Nature & Wildlife",
    "Scenic Views",
    "Geology",
    "Local Stories",
    "Waterfalls",
    "Photography",
    "Birdsong",
    "Plants & Trees",
  ],
  joshua: [
    "Nature & Wildlife",
    "Scenic Views",
    "Geology",
    "Local Stories",
    "Photography",
    "Birdsong",
    "Plants & Trees",
  ],
};

export function timeWindow(duration: string) {
  if (duration === "Under 1 hour") return { min: 0, max: 59, target: 35 };
  if (duration === "2–4 hours") return { min: 120, max: 240, target: 150 };
  return { min: 60, max: 120, target: 75 };
}

/** Compare actual walks. Time and uphill comfort take precedence over sightseeing interests. */
export function recommendWalk(
  park: ActiveTrailId,
  prefs: Preferences,
): TrailConfig {
  const { min, max, target } = timeWindow(prefs.duration);
  const interests = chosenInterests(prefs);
  const requested = ratings.indexOf(prefs.difficulty);
  function score(walk: TrailConfig) {
    const route = walk.geography.mappedRouteInfo;
    const effort = ratings.indexOf(route.difficulty);
    const upper = walk.walkingRange?.[1] ?? route.walkingMinutes;
    const matched = interests.filter((i) =>
      walk.stopCues
        ? Object.values(walk.stopCues).some((c) =>
            Object.hasOwn(c.activities, i),
          )
        : baseInterests[park].includes(i),
    ).length;
    const strain =
      requested >= 0 && effort > requested ? 2000 * (effort - requested) : 0;
    const overTime = upper > max ? 1200 + (upper - max) * 3 : 0;
    // When two walks finish early, prefer the one that uses more of the time offered.
    const unusedWindow = Math.max(0, min - upper) / 2;
    // A hiker who is unsure about hills can still choose any walk in the route menu.
    const effortGap =
      prefs.difficulty === undecidedEffort
        ? effort * 18 + (route.difficulty === "Challenging" ? 90 : 0)
        : Math.abs(requested - effort) * 160;
    return (
      strain +
      overTime +
      unusedWindow +
      effortGap +
      Math.abs(target - route.walkingMinutes) -
      matched * 10
    );
  }
  return walksInPark(park).reduce((best, w) =>
    score(w) < score(best) ? w : best,
  );
}
