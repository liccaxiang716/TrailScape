import type { ActiveTrailId } from "../trailCatalog";
import type { Preferences } from "../preferences";

type ParkWalk = {
  park: ActiveTrailId;
  name: string;
  difficulty: string;
  time: string;
  min: number;
  max: number;
  distance: string;
  source: string;
};
const mist = "https://www.nps.gov/yose/planyourvisit/vernalnevadatrail.htm";
const walks: ParkWalk[] = [
  {
    park: "yosemite",
    name: "Vernal Fall Footbridge",
    difficulty: "Moderate",
    time: "1–1½ hr",
    min: 60,
    max: 90,
    distance: "1.6 mi round trip",
    source: mist,
  },
  {
    park: "yosemite",
    name: "Columbia Rock",
    difficulty: "Moderate",
    time: "2–3 hr",
    min: 120,
    max: 180,
    distance: "2 mi round trip",
    source: "https://www.nps.gov/yose/planyourvisit/yosemitefallstrail.htm",
  },
  {
    park: "yosemite",
    name: "Top of Vernal Fall",
    difficulty: "Challenging",
    time: "About 3 hr",
    min: 180,
    max: 180,
    distance: "2.4 mi round trip",
    source: mist,
  },
  {
    park: "joshua",
    name: "Mastodon Peak",
    difficulty: "Moderate",
    time: "2–3 hr",
    min: 120,
    max: 180,
    distance: "3 mi loop",
    source: "https://www.nps.gov/thingstodo/hike-mastodon-peak.htm",
  },
  {
    park: "joshua",
    name: "Ryan Mountain",
    difficulty: "Challenging",
    time: "2–3 hr",
    min: 120,
    max: 180,
    distance: "3 mi round trip",
    source: "https://www.nps.gov/thingstodo/hike-ryan-mountain.htm",
  },
];
export function parkAlternative(park: ActiveTrailId, prefs: Preferences) {
  const [min, max] =
    prefs.duration === "Under 1 hour"
      ? [0, 59]
      : prefs.duration === "2–4 hours"
        ? [120, 240]
        : [60, 120];
  const options = walks.filter(
    (walk) => walk.park === park && walk.difficulty === prefs.difficulty,
  );
  const within = options.find((walk) => walk.min >= min && walk.max <= max);
  const walk = within ?? options[0];
  return walk ? { walk, fitsTime: Boolean(within) } : undefined;
}
