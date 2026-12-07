import type { TerrainKind } from "../data";
import { trailConfigs } from "../trailCatalog";

export type LandscapeProfile = {
  walk: string;
  feeling: string;
  difficulty: string;
  distance: string;
  duration: string;
  elevation: string;
  footing: string;
  light: string;
  landmarks: string;
  notice: string;
  source: string;
};

export const profiles: Record<TerrainKind, LandscapeProfile> = {
  yosemite: {
    walk: trailConfigs.yosemite.geography.mappedRouteInfo.name,
    feeling: "From forest shade to the foot of the falls.",
    difficulty: "Easy",
    distance: "1.0 mi loop",
    duration: "About 30 min",
    elevation: "50 ft gain",
    footing:
      "Pavement and boardwalk, with a short, steeper climb west of the footbridge.",
    light: "Woodland shade opens at the footbridge.",
    landmarks: "Lower Yosemite Fall, the footbridge and Yosemite Creek.",
    notice:
      "Listen for falling water. Flow varies by season.",
    source: trailConfigs.yosemite.geography.routeSource.guide,
  },
  joshua: {
    walk: trailConfigs.joshua.geography.mappedRouteInfo.name,
    feeling: "Boulder passages open onto Mojave sky.",
    difficulty: "Easy",
    distance: "1.1 mi loop",
    duration: "30–45 min",
    elevation: "50 ft gain",
    footing: "Firm dirt, granite steps and loose sand.",
    light: "Little shade.",
    landmarks: "Barker Dam, the seasonal basin and granite passages.",
    notice:
      "Look for Joshua trees around the often-dry basin.",
    source: trailConfigs.joshua.geography.routeSource.guide,
  },
  zion: {
    walk: "Pa’rus Trail",
    feeling: "Follow the Virgin River between high sandstone walls.",
    difficulty: "Easy",
    distance: "3.5 mi round trip",
    duration: "About 2 hr",
    elevation: "50 ft elevation change",
    footing: "Paved riverside path with bridges.",
    light: "Pockets of riverside shade.",
    landmarks: "Virgin River crossings and views of the Watchman.",
    notice: "Watch sandstone colors change at river bends.",
    source:
      "https://www.nps.gov/zion/planyourvisit/upload/25-26Winter-InfoGuide.pdf",
  },
  acadia: {
    walk: "Ocean Path",
    feeling: "Walk from spruce shade to the sound of the Atlantic.",
    difficulty: "Easy",
    distance: "4.4 mi round trip",
    duration: "2–4 hr",
    elevation: "Gentle rises and two staircases",
    footing: "Coastal gravel, granite and steps.",
    light: "Spruce shade gives way to open headlands.",
    landmarks: "Sand Beach, Thunder Hole and Otter Cliffs.",
    notice:
      "Listen at Thunder Hole. Look for pink granite.",
    source: "https://www.nps.gov/thingstodo/hike-ocean-path-trail.htm",
  },
  rainier: {
    walk: "Skyline Trail at Paradise",
    feeling: "Climb out of subalpine meadows to a glacier panorama.",
    difficulty: "Strenuous",
    distance: "5.5 mi loop",
    duration: "About 4½ hr",
    elevation: "1,700 ft gain",
    footing: "Sustained climbing, with seasonal snow.",
    light: "Open upper slopes above the meadows.",
    landmarks: "Panorama Point and views of Nisqually Glacier.",
    notice:
      "Watch meadow flowers give way to rock.",
    source: "https://www.nps.gov/mora/planyourvisit/skyline-trail.htm",
  },
  minnewaska: {
    walk: "Gertrude’s Nose and Millbrook Mountain",
    feeling: "Pitch-pine woods give way to exposed ledges.",
    difficulty: "Moderate to strenuous",
    distance: "7 mi loop",
    duration: "About 5½ hr",
    elevation: "Several steep descents and climbs",
    footing: "Carriage roads, woodland paths and exposed rock.",
    light: "Wooded approaches alternate with open ledges.",
    landmarks: "Lake Minnewaska, Patterson’s Pellet and Palmaghatt Ravine.",
    notice: "Find pitch pines rooted in rock crevices.",
    source:
      "https://parks.ny.gov/sites/default/files/MinnewaskaMinnewaskaStateParkPreserveTrailMap.pdf",
  },
  grand: {
    walk: "Trail of Time",
    feeling: "Follow a stone timeline along the South Rim.",
    difficulty: "Easy",
    distance: "1.3 mi one way",
    duration: "About 1 hr",
    elevation: "Relatively level rim path",
    footing:
      "Paved path from Yavapai to Grand Canyon Village.",
    light: "Shaded stretches between overlooks.",
    landmarks:
      "Yavapai Geology Museum, rock exhibits and Verkamp’s Visitor Center.",
    notice:
      "Match trail-side rocks to layers across the canyon.",
    source: "https://www.nps.gov/grca/planyourvisit/the-trail-of-time.htm",
  },
};
