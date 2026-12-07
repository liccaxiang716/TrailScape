import * as yosemiteGeo from "./geography";
import barkerData from "./joshuaRoute.json";
import barkerStops from "./joshuaStops.json";
import barkerItinerary from "./joshuaItinerary.json";
import { checkpoints as yosemiteCheckpoints, initialState } from "./data";
import type { Checkpoint, SavedState } from "./data";
import type { LonLat } from "./geography";
export type ActiveTrailId = "yosemite" | "joshua";
export type TrailGeography = {
  geographicRoute: LonLat[];
  geographicCheckpoints: {
    id: string;
    title: string;
    coordinates: LonLat;
    progress: number;
  }[];
  checkpointFractions: number[];
  mappedLengthMeters: number;
  mappedRouteInfo: {
    id: string;
    name: string;
    officialDistanceMiles: number;
    walkingMinutes: number;
    elevationGainFeet: number;
    difficulty: string;
    parkRating?: string;
    direction: string;
    surface: string;
    trailhead: string;
    shuttle: string;
    gpx: string;
    durationLabel: string;
  };
  itinerary: {
    title: string;
    instruction: string;
    terrain: string;
    feature: string;
    start: number;
    end: number;
  }[];
  routeSections: { startProgress: number; endProgress: number }[];
  routeSource: {
    title: string;
    geometry: string;
    guide: string;
    conditions: string;
  };
};
export type TrailConfig = {
  id: ActiveTrailId;
  walkId?: string;
  /** Catalog walk supplying mapped terrain and the location-specific stories. */
  sourceWalkId?: string;
  turnaroundIds?: string[];
  footing?: string;
  light?: string;
  walkingRange?: [number, number];
  stopCues?: Record<string, { name: string; kind: string; preview: string; activities: Record<string, string> }>;
  name: string;
  parkLabel: string;
  region: string;
  number: string;
  shortName: string;
  headline: [string, string];
  description: string;
  facts: [string, string, string];
  routeDescription: string;
  storageKey: string;
  geography: TrailGeography;
  checkpoints: Checkpoint[];
  surfaceLabel: string;
  accessNote: string;
  trailheadAccess: string;
  contextURL: string;
  distanceNote?: string;
};
const barkerCoordinates = barkerData.coordinates as LonLat[];
const barkerLength = barkerCoordinates.reduce(
  (m, p, i) =>
    m + (i ? yosemiteGeo.distanceMeters(barkerCoordinates[i - 1], p) : 0),
  0,
);
const barkerInfo = {
  id: "barker-dam-loop",
  name: "Barker Dam Loop",
  officialDistanceMiles: 1.1,
  walkingMinutes: 45,
  elevationGainFeet: 50,
  difficulty: "Easy",
  direction: "Counterclockwise",
  surface: "Dirt, rock & sand",
  trailhead: "Barker Dam parking area",
  shuttle: "Barker Dam trailhead",
  gpx: "/geodata/barker-dam.gpx",
  durationLabel: "~30–45 min",
};
const barkerGeo: TrailGeography = {
  geographicRoute: barkerCoordinates,
  geographicCheckpoints: barkerStops.map((c) => ({
    id: c.id,
    title: c.title,
    coordinates: c.coordinate as LonLat,
    progress: c.progress,
  })),
  checkpointFractions: barkerStops.map((c) => c.progress),
  mappedLengthMeters: barkerLength,
  mappedRouteInfo: barkerInfo,
  itinerary: barkerItinerary,
  routeSections: barkerItinerary.map((c) => ({
    startProgress: c.start,
    endProgress: c.end,
  })),
  routeSource: {
    ...yosemiteGeo.routeSource,
    guide: "https://www.nps.gov/jotr/planyourvisit/barker-dam-trail.htm",
    conditions: "https://www.nps.gov/jotr/planyourvisit/conditions.htm",
  },
};
const barkerStories = [
  {
    category: "Geology",
    icon: "mountain",
    teaser: "Look for cracks in the stone…",
    noticePrompt:
      "Find a crack, a curve and a patch of rough grain on one boulder.",
    story:
      "Some edges of these monzogranite boulders are round enough to sketch in one stroke. Look closer and you can still find straight cracks. Water worked into fractures like these, wearing the corners of great blocks into the rounded forms you see.",
    collectible: "Granite Fragment",
  },
  {
    category: "Water & history",
    icon: "water",
    teaser: "Where was the water?",
    noticePrompt:
      "Look for water, damp edges or exposed ground in the basin.",
    // Dam history: https://www.nps.gov/jotr/learn/news/barker-dam-restoration.htm
    story:
      "Ranchers closed a gap between these boulders to catch rainwater for cattle. Bill Keys later raised the wall to hold more. Even when the basin is dry, you can trace the shape of that reservoir from the marked trail.",
    collectible: "Seasonal Water Fragment",
  },
  {
    category: "Desert plants",
    icon: "tree",
    teaser: "Look between the rocks…",
    noticePrompt:
      "Compare plants in the open basin with those sheltered by rocks.",
    story:
      "Look at the little pockets of soil at the foot of the boulders, then out toward the Joshua trees. A few steps can take a plant from sheltered shade into open sun. The plants growing in each spot give that boundary a shape you can see.",
    collectible: "Desert Plants Fragment",
  },
  {
    category: "Desert wash",
    icon: "leaf",
    teaser: "The ground remembers moving water…",
    noticePrompt:
      "How does the sand underfoot compare with the rocky approach?",
    story:
      "A desert stream can last only as long as a storm, but its channel stays behind. From the crossing, follow the sand with your eyes. Its bends show where brief flows have carried grains between the rocks.",
    collectible: "Wash Fragment",
  },
  {
    category: "Reflection",
    icon: "bird",
    teaser: "Look back along the path…",
    noticePrompt:
      "Find a plant, shadow or line in the rock you missed on the way in.",
    story:
      "Choose one boulder you think you would recognize again. Turn to face the other way. A familiar gap can vanish behind a nearer rock, and a flat outline can split into separate stones. Which detail would you give someone trying to find this spot?",
    collectible: "Desert Memory Fragment",
  },
] as const;
const barkerNotes = [
  [
    "Look at the different textures on the boulders beside the path.",
    "Don’t miss…",
  ],
  [
    "The basin was dry on this visit. The shapes in the exposed ground were beautiful.",
    "I noticed…",
  ],
  [
    "The Joshua trees make such different silhouettes against the rock.",
    "I noticed…",
  ],
  [
    "The sandy stretch feels very different from the granite approach.",
    "Trail update…",
  ],
  [
    "Walking the access path again, I noticed a tiny plant tucked beside a boulder.",
    "My reflection…",
  ],
] as const;
const barkerCheckpoints: Checkpoint[] = barkerStops.map((c, i) => ({
  ...barkerStories[i],
  id: c.id,
  title: c.title,
  position: [0, 0],
  locked: true,
  peerNotes: [
    {
      id: `barker-example-${i}`,
      checkpointId: c.id,
      type: barkerNotes[i][1],
      username: [
        "stone.and.sky",
        "desert.notes",
        "mira.outside",
        "sam.walks",
        "fern.and.field",
      ][i],
      date: "example observation",
      text: barkerNotes[i][0],
      verifiedLocation: true,
    },
  ],
}));
export const trailConfigs: Record<ActiveTrailId, TrailConfig> = {
  yosemite: {
    id: "yosemite",
    name: "Yosemite Valley",
    parkLabel: "Yosemite National Park",
    shortName: "Yosemite",
    region: "SIERRA NEVADA",
    number: "01",
    headline: ["A valley of", "quiet wonders."],
    description:
      "The Merced River winds through meadows below granite cliffs.",
    facts: ["Granite walls", "Winding river", "Living forest"],
    routeDescription:
      "Walk through forest to the falls and return beside Yosemite Creek.",
    storageKey: "trailscape-lower-yosemite-fall-v1",
    geography: {
      ...yosemiteGeo,
      mappedRouteInfo: {
        ...yosemiteGeo.mappedRouteInfo,
        durationLabel: "~30 min",
      },
    },
    checkpoints: yosemiteCheckpoints,
    surfaceLabel: "Paved + boardwalk",
    accessNote:
      "The eastern section is accessible. West of the footbridge is a short, steep climb.",
    trailheadAccess: "Valley shuttle stop 6",
    contextURL: "/geodata/yosemite-context.geojson",
  },
  joshua: {
    id: "joshua",
    name: "Joshua Tree",
    parkLabel: "Joshua Tree National Park",
    shortName: "Joshua Tree",
    region: "MOJAVE DESERT",
    number: "02",
    headline: ["A desert, shaped", "by patience."],
    description:
      "Joshua trees grow between granite outcrops near the historic dam.",
    facts: ["Granite boulders", "Desert wash", "Joshua woodland"],
    routeDescription:
      "Walk through boulders to Barker Dam and return across a sandy wash.",
    storageKey: "trailscape-barker-dam-v1",
    geography: barkerGeo,
    walkingRange: [30, 45],
    checkpoints: barkerCheckpoints,
    surfaceLabel: "Dirt, granite & sand",
    accessNote:
      "Granite steps and loose sand limit access. This trail is not wheelchair accessible. Strollers are prohibited. The reservoir is often dry.",
    trailheadAccess: "Parking and vault restrooms at the trailhead",
    contextURL: "/geodata/joshua-context.geojson",
    distanceNote:
      "NPS lists 1.1 mi. The mapped 1.27 mi includes the return access path.",
  },
};
export function walkKey(trail: TrailConfig): string {
  return trail.walkId ?? trail.id;
}
export function sourceWalkKey(trail: TrailConfig) {
  return trail.sourceWalkId ?? walkKey(trail);
}
export function displayWalkMiles(trail: TrailConfig) {
  return trail.sourceWalkId
    ? (trail.geography.mappedLengthMeters / 1609.344).toFixed(2)
    : trail.geography.mappedRouteInfo.officialDistanceMiles.toFixed(1);
}
export function walkDirection(trail: TrailConfig): string {
  const direction = trail.geography.mappedRouteInfo.direction;
  return /clockwise/i.test(direction) ? direction + " loop" : direction;
}
export function isActiveTrail(id: string): id is ActiveTrailId {
  return id === "yosemite" || id === "joshua";
}
export function readTrailSaved(trail: TrailConfig): SavedState {
  try {
    const raw = localStorage.getItem(trail.storageKey);
    const p = raw ? JSON.parse(raw) : null;
    const base = {
      ...initialState,
      preferences: { ...initialState.preferences },
    };
    if (!p) return base;
    const ids = trail.checkpoints.map((c) => c.id);
    return {
      ...base,
      ...p,
      preferences: { ...base.preferences, ...p.preferences },
      unlockedDiscoveries: (p.unlockedDiscoveries || []).filter((id: string) =>
        ids.includes(id),
      ),
      collectedFragments: (p.collectedFragments || []).filter((id: string) =>
        ids.includes(id),
      ),
      userContributions: (p.userContributions || []).filter(
        (n: { checkpointId: string }) => ids.includes(n.checkpointId),
      ),
    };
  } catch {
    return { ...initialState, preferences: { ...initialState.preferences } };
  }
}
