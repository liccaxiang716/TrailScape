import {
  geographicRoute,
  geographicCheckpoints,
  itinerary,
  mappedRouteInfo,
  routeSource,
} from "./geography";
export type TerrainKind =
  | "yosemite"
  | "joshua"
  | "zion"
  | "acadia"
  | "rainier"
  | "minnewaska"
  | "grand";
export type Trail = {
  id: TerrainKind;
  name: string;
  location: string;
  landscapeType: string;
  shortDescription: string;
  durationOptions: string[];
  themes: string[];
  terrainStyle: TerrainKind;
  coordinates: string;
  number: string;
};
import { defaultPreferences, themes } from "./preferences";
import type { Preferences } from "./preferences";
export { themes };
export type { Preferences };
export const trails: Trail[] = [
  [
    "yosemite",
    "Yosemite Valley",
    "California",
    "Meadow · River · Granite",
    "A valley of quiet wonders.",
    "37.7459° N · 119.5937° W",
  ],
  [
    "joshua",
    "Joshua Tree",
    "California",
    "Desert · Boulder · Oasis",
    "Stillness, sculpted by the desert.",
    "34.0194° N · 116.1441° W",
  ],
  [
    "zion",
    "Zion Canyon",
    "Utah",
    "Canyon · River · Sandstone",
    "Follow the river into red rock country.",
    "37.2000° N · 112.9865° W",
  ],
  [
    "acadia",
    "Acadia",
    "Maine",
    "Coast · Granite · Ocean",
    "Where the forest meets the Atlantic.",
    "44.3174° N · 68.1909° W",
  ],
  [
    "rainier",
    "Mount Rainier",
    "Washington",
    "Alpine · Meadow · Glacier",
    "A world above the everyday.",
    "46.7865° N · 121.7350° W",
  ],
  [
    "minnewaska",
    "Minnewaska",
    "New York",
    "Forest · Cliff · Lake",
    "Beyond the trees, a different perspective.",
    "41.7352° N · 74.2361° W",
  ],
  [
    "grand",
    "Grand Canyon",
    "Arizona",
    "Canyon · Strata · River",
    "Deep time, written in stone.",
    "36.1069° N · 112.1129° W",
  ],
].map((a, i) => ({
  id: a[0] as TerrainKind,
  name: a[1],
  location: a[2],
  landscapeType: a[3],
  shortDescription: a[4],
  coordinates: a[5],
  number: String(i + 1).padStart(2, "0"),
  durationOptions: ["Under 1 hour", "1–2 hours", "2–4 hours"],
  themes,
  terrainStyle: a[0] as TerrainKind,
}));
export type NoteType =
  | "I noticed…"
  | "Trail update…"
  | "Don’t miss…"
  | "My reflection…";
export type PeerNote = {
  id: string;
  checkpointId: string;
  type: NoteType;
  username: string;
  date: string;
  text: string;
  optionalImage?: string;
  verifiedLocation: boolean;
};
export type Checkpoint = {
  id: string;
  title: string;
  position: [number, number];
  category: string;
  teaser: string;
  noticePrompt: string;
  story: string;
  collectible: string;
  icon: "leaf" | "water" | "tree" | "bird" | "mountain";
  peerNotes: PeerNote[];
  locked: boolean;
};
const checkpointContent: [
  string,
  string,
  [number, number],
  string,
  string,
  string,
  string,
  string,
  Checkpoint["icon"],
][] = [
  [
    "meadow",
    "Western Approach",
    [-1.9, 0.63],
    "Forest",
    "Under the canopy…",
    "Where does sunlight reach the forest floor?",
    "Look from the needles on the ground to the crowns overhead. A patch of sunlight at your feet marks a gap high above you. From the trail, try to find the branches that frame it.",
    "Forest Edge Fragment",
    "leaf",
  ],
  [
    "river",
    "Lower Fall Footbridge",
    [-0.9, -0.05],
    "Waterfall",
    "Listen before you look…",
    "At the viewing area, listen for water against the granite.",
    // Snowmelt and the Merced: https://www.nps.gov/yose/learn/nature/ccsnowpack.htm
    "High above this bridge, melting snow feeds Yosemite Creek. The water comes over the upper fall and middle cascades before its final 320-foot plunge here. The roar of spring and the quiet of a dry late summer both begin with that mountain snow.",
    "Waterfall Fragment",
    "water",
  ],
  [
    "pine",
    "Valley Loop Junction",
    [0.05, -0.56],
    "Connections",
    "Where two trails meet…",
    "At the junction, follow each trail with your eyes.",
    "The two paths at this sign tell you something about distance. You can circle the base of Lower Yosemite Fall in a short walk. The other path belongs to the Valley Loop, which follows the valley floor for miles beyond this stand of trees.",
    "Trail Connections Fragment",
    "tree",
  ],
  [
    "wildlife",
    "Eastern Woodland",
    [1.1, 0.04],
    "Forest habitat",
    "Listen beyond the path…",
    "Stand still. Which sounds are close? Which are farther away?",
    "Stand still on the boardwalk and let your own footsteps fade. The fallen wood and low plants beside it offer small animals cover. A rustle from that shelter may be all you hear of an animal going about its day.",
    "Woodland Fragment",
    "bird",
  ],
  [
    "granite",
    "Creekside Return",
    [2.05, 0.64],
    "Landscape",
    "Follow the sound of the creek…",
    "How have the water, stone and trees changed since the bridge?",
    "The same creek takes two very different shapes here. Up on the cliff, it falls in a long white ribbon when snow melts. Down on the valley floor, its channel bends between stones on the way to the Merced River.",
    "Creekside Fragment",
    "mountain",
  ],
];
const seedNotes: [number, NoteType, string, string, string][] = [
  [
    0,
    "I noticed…",
    "fern.and.field",
    "this morning",
    "Two deer were beside the woodland path this morning.",
  ],
  [
    0,
    "Don’t miss…",
    "sam.walks",
    "2 days ago",
    "Wildflowers are starting to bloom along the sunny edge.",
  ],
  [
    1,
    "I noticed…",
    "river.notes",
    "yesterday",
    "The falls sound much stronger than on my last visit.",
  ],
  [
    1,
    "Trail update…",
    "mira",
    "2 days ago",
    "Some muddy sections after the morning rain.",
  ],
  [
    2,
    "My reflection…",
    "eli.outside",
    "3 days ago",
    "This was the first place I stopped and really listened to the landscape.",
  ],
  [
    3,
    "I noticed…",
    "juniper",
    "yesterday",
    "Small birds were gathering near the river edge.",
  ],
  [
    4,
    "Don’t miss…",
    "alex.roams",
    "4 days ago",
    "Turn around before entering the forest for a beautiful valley view.",
  ],
];
export const checkpoints: Checkpoint[] = checkpointContent.map((c, i) => ({
  id: c[0],
  title: c[1],
  position: c[2],
  category: c[3],
  teaser: c[4],
  noticePrompt: c[5],
  story: c[6],
  collectible: c[7],
  icon: c[8],
  locked: true,
  peerNotes: seedNotes
    .filter((n) => n[0] === i)
    .map((n, j) => ({
      id: `seed-${i}-${j}`,
      checkpointId: c[0],
      type: n[1],
      username: n[2],
      date: n[3],
      text: n[4],
      verifiedLocation: true,
    })),
}));
/** Schematic terrain-model coordinates; never used for geographic routing. */
export const routePoints: [number, number][] = [
  [-2.6, 0.6],
  [-2.25, 0.8],
  [-1.9, 0.63],
  [-1.55, 0.34],
  [-1.2, 0.45],
  [-0.9, -0.05],
  [-0.55, -0.4],
  [0.05, -0.56],
  [0.4, -0.4],
  [0.7, -0.1],
  [1.1, 0.04],
  [1.45, 0.39],
  [1.8, 0.48],
  [2.05, 0.64],
  [2.45, 0.8],
];
export const segments = [
  {
    id: 0,
    name: "Trailhead → Meadow",
    duration: 16,
    terrain: "Flat, even path",
    exposure: "Open meadow",
    ahead: "A gentle beginning beside the grasses.",
    details: [
      "Wide, mostly even path",
      "Morning sun across the meadow",
      "Forest edge ahead",
    ],
    color: "#526789",
  },
  {
    id: 1,
    name: "Meadow → River",
    duration: 18,
    terrain: "Flat terrain",
    exposure: "Mostly exposed",
    ahead: "The sound of water draws closer.",
    details: [
      "Flat terrain",
      "Mostly exposed",
      "River viewpoint ahead",
      "Wildlife observation area nearby",
    ],
    color: "#707d93",
  },
  {
    id: 2,
    name: "River → Forest",
    duration: 22,
    terrain: "Gentle incline",
    exposure: "Mostly shaded",
    ahead: "Step from open riverbank into cool forest.",
    details: [
      "Gentle incline",
      "Mostly shaded",
      "Some uneven terrain",
      "Forest habitat ahead",
    ],
    color: "#67816b",
  },
  {
    id: 3,
    name: "Forest → Crossing",
    duration: 20,
    terrain: "Soft forest floor",
    exposure: "Dappled shade",
    ahead: "Follow the edge between two habitats.",
    details: [
      "Occasional roots underfoot",
      "Dappled shade",
      "A quiet wildlife corridor ahead",
    ],
    color: "#4b6c56",
  },
  {
    id: 4,
    name: "Crossing → Granite",
    duration: 24,
    terrain: "Gentle rolling path",
    exposure: "Open valley views",
    ahead: "The granite walls open above you.",
    details: [
      "Gentle rolling terrain",
      "A few rocky patches",
      "Wide valley views ahead",
    ],
    color: "#8e9581",
  },
];
export const route = {
  id: mappedRouteInfo.id,
  trailId: "yosemite",
  name: mappedRouteInfo.name,
  difficulty: "Easy",
  duration: "~30 min",
  distance: "1.0 mi",
  theme: "Nature & Wildlife",
  routePoints: geographicRoute,
  segments: itinerary,
  checkpoints: checkpoints.map((c, i) => ({
    ...c,
    coordinates: geographicCheckpoints[i].coordinates,
  })),
  source: routeSource,
};
export type SavedState = {
  preferences: Preferences;
  routeSaved: boolean;
  onTrailMode: boolean;
  unlockedDiscoveries: string[];
  collectedFragments: string[];
  userContributions: PeerNote[];
  reflection: string;
  routeFinished: boolean;
};
export const initialState: SavedState = {
  preferences: { ...defaultPreferences },
  routeSaved: false,
  onTrailMode: false,
  unlockedDiscoveries: [],
  collectedFragments: [],
  userContributions: [],
  reflection: "",
  routeFinished: false,
};
export const STORAGE_KEY = "trailscape-lower-yosemite-fall-v1";
export function readSaved(): SavedState {
  try {
    const p = JSON.parse(localStorage.getItem(STORAGE_KEY) || "null");
    if (!p) {
      const legacy = JSON.parse(
        localStorage.getItem("trailscape-living-atlas-v1") || "null",
      );
      return {
        ...initialState,
        preferences: { ...initialState.preferences, ...legacy?.preferences },
      };
    }
    return {
      ...initialState,
      ...p,
      preferences: { ...initialState.preferences, ...p.preferences },
      unlockedDiscoveries: (p.unlockedDiscoveries || []).filter((id: string) =>
        checkpoints.some((c) => c.id === id),
      ),
      collectedFragments: (p.collectedFragments || []).filter((id: string) =>
        checkpoints.some((c) => c.id === id),
      ),
    };
  } catch {
    return initialState;
  }
}
