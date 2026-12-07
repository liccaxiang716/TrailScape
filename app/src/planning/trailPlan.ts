import {
  chosenInterests,
  hasRouteConstraints,
  undecidedEffort,
  walkingEfforts,
} from "../preferences";
import { stopDiscoveryCues } from "./stopDiscoveryCues";
import { fieldSpeciesAt, type FieldSpecies } from "./fieldSpecies";
import { timeWindow } from "./walkCatalog";
import type { Preferences } from "../preferences";
import type { ActiveTrailId, TrailConfig } from "../trailCatalog";

type MomentCue = {
  name: string;
  kind: string;
  preview: string;
  // Each activity is a short invitation specific to this place, safe to show before arrival.
  activities: Record<string, string>;
};
const wildlife = "Nature & Wildlife",
  scenery = "Scenic Views",
  stories = "Local Stories";
const cues: Record<ActiveTrailId, Record<string, MomentCue>> = {
  yosemite: {
    meadow: {
      name: "Into the valley forest",
      kind: "Forest transition",
      preview:
        "The western path enters cool woodland.",
      activities: {
        [wildlife]:
          "Compare birdsong at the edge and under the canopy.",
        Photography: "Frame the edge of the shade.",
        [scenery]:
          "Look for granite walls between the trees.",
      },
    },
    river: {
      name: "Lower Fall Footbridge",
      kind: "Seasonal waterfall · viewpoint",
      preview:
        "The bridge overlooks Lower Yosemite Fall. Spring can bring spray and late summer, bare rock.",
      activities: {
        Waterfalls:
          "Listen for the drop before looking up.",
        [scenery]:
          "Find a view of both cliff and creek.",
        Photography:
          "Frame the falls with granite in the foreground.",
        Geology: "Trace the water’s path down the granite.",
      },
    },
    pine: {
      name: "Where the valley trails meet",
      kind: "Trail junction",
      preview:
        "This junction connects to the Valley Loop Trail.",
      activities: {
        [stories]:
          "Follow the Valley Loop route on the sign.",
        Geology:
          "Look through the canopy for exposed granite.",
      },
    },
    wildlife: {
      name: "Eastern Woodland",
      kind: "Wildlife observation",
      preview:
        "The boardwalk crosses sheltered woodland.",
      activities: {
        [wildlife]:
          "Listen for the nearest and farthest bird calls.",
        Photography:
          "Look for patterns in bark from the boardwalk.",
      },
    },
    granite: {
      name: "Beside Yosemite Creek",
      kind: "Creek corridor · granite",
      preview:
        "Yosemite Creek runs beside the return path.",
      activities: {
        Geology: "Compare the shapes of creek stones.",
        Waterfalls: "Follow the sound of the creek downstream from the falls.",
        [stories]:
          "Trace the creek back to the footbridge.",
        [scenery]: "Find a view of water framed by the valley floor.",
      },
    },
  },
  joshua: {
    boulders: {
      name: "Granite passage",
      kind: "Granite formation",
      preview:
        "The northern path threads between granite boulders.",
      activities: {
        Geology:
          "Compare a rounded edge with a straight fracture.",
        Photography: "Frame the sky between two boulders.",
        [scenery]: "Pause where two outcrops narrow the view.",
      },
    },
    dam: {
      name: "Barker Dam Viewpoint",
      kind: "Historic dam · seasonal basin",
      preview:
        "Rain sometimes fills the basin among the boulders.",
      activities: {
        [stories]:
          "Find where the dam meets natural rock.",
        [scenery]: "Take in the full basin from the trail.",
        [wildlife]: "Listen for birds around the basin.",
        Photography: "Frame the changing edge of the basin against the rocks.",
      },
    },
    desert: {
      name: "Joshua tree silhouettes",
      kind: "Desert woodland",
      preview:
        "Beyond the boulders, Joshua trees dot the basin.",
      activities: {
        [wildlife]:
          "Compare plants in the open and beside rocks.",
        Photography: "Isolate a branching Joshua tree against the sky.",
        [scenery]:
          "Look back at the rock walls from the open desert.",
      },
    },
    wash: {
      name: "Southern Wash",
      kind: "Dry wash",
      preview:
        "The southern path crosses a sandy wash.",
      activities: {
        Geology:
          "Compare grains in the trail and the wash.",
        [wildlife]: "Look for signs of animal passage from the marked path.",
        [stories]:
          "Find the sign at the sandy crossing.",
      },
    },
    return: {
      name: "The returning boulder corridor",
      kind: "Trailhead approach",
      preview:
        "The loop rejoins the path to the parking area.",
      activities: {
        [stories]:
          "Find a detail you remember from the way in.",
        Photography: "Reframe an earlier boulder from the other direction.",
      },
    },
  },
};

const priority: Record<ActiveTrailId, Record<string, string[]>> = {
  yosemite: {
    [wildlife]: ["wildlife", "meadow"],
    Birdsong: ["wildlife", "meadow", "granite"],
    "Plants & Trees": ["meadow", "wildlife"],
    [scenery]: ["river", "granite", "meadow"],
    Geology: ["granite", "river", "pine"],
    [stories]: ["pine", "granite"],
    Waterfalls: ["river", "granite"],
    Photography: ["river", "meadow", "wildlife"],
  },
  joshua: {
    [wildlife]: ["desert", "dam", "wash"],
    Birdsong: ["dam", "desert"],
    "Plants & Trees": ["desert", "return"],
    [scenery]: ["dam", "desert", "boulders"],
    Geology: ["boulders", "wash"],
    [stories]: ["dam", "return", "wash"],
    Waterfalls: [],
    Photography: ["desert", "boulders", "dam", "return"],
  },
};

export type InterestObservation = { interest: string; prompt: string; species?: FieldSpecies };
export type InterestStop = {
  momentId: string;
  number: number;
  observations: InterestObservation[];
};

export type PlannedMoment = MomentCue & {
  id: string;
  index: number;
  place: string;
  miles: number;
  progress: number;
  walkingMinutes: number;
  arrivalMinutes: number;
  pauseMinutes: number;
  observations: InterestObservation[];
  interest: string;
  activity: string;
};
export type TrailPlan = ReturnType<typeof makeTrailPlan>;

export function getInterestStops(plan: TrailPlan): InterestStop[] {
  return plan.stops
    .filter(stop => stop.observations.length > 0)
    .map(stop => ({ momentId: stop.id, number: stop.index + 1, observations: stop.observations }));
}

export function makeTrailPlan(trail: TrailConfig, prefs: Preferences) {
  const geo = trail.geography;
  const route = geo.mappedRouteInfo;
  const interests = chosenInterests(prefs);
  const landmarks = trail.stopCues ?? Object.fromEntries(
    Object.entries(cues[trail.id]).map(([id, cue]) => [id, {
      ...cue, activities: { ...cue.activities, ...stopDiscoveryCues[id] },
    }]),
  );
  const stopIds = new Set(trail.checkpoints.map(stop => stop.id));
  const tailored = Boolean(prefs.tailored || trail.sourceWalkId || hasRouteConstraints(prefs) || (prefs.stopStyle && prefs.stopStyle !== "balanced"));
  const lists = interests.map(interest => {
    const relevant = trail.stopCues
      ? trail.checkpoints.filter(stop => landmarks[stop.id].activities[interest]).map(stop => stop.id)
      : (priority[trail.id][interest] ?? []).filter(id => stopIds.has(id));
    // A creek study can complement a falls visit, but a creek alone cannot satisfy a waterfall request.
    return tailored && interest === "Waterfalls"
      ? relevant.filter(id => /waterfall/i.test(landmarks[id].kind))
      : relevant;
  });
  const short = prefs.duration === "Under 1 hour";
  const extended = prefs.duration === "2–4 hours";
  const balancedCount = short
    ? Math.max(2, interests.length)
    : extended
      ? 5
      : Math.min(5, 2 + interests.length);
  // Reserve a stop for each interest. An interest with few places (such as
  // waterfalls) gets a matching location before a flexible one like photography.
  const focus = new Map<string, string>();
  const nominations = interests
    .map((interest, i) => ({ interest, candidates: lists[i] }))
    .filter((item) => item.candidates.length)
    .sort((a, b) => a.candidates.length - b.candidates.length);
  for (const { interest, candidates } of nominations) {
    const id = candidates.find((stop) => !focus.has(stop));
    if (id) focus.set(id, interest);
  }
  const required = [...new Set((prefs.mustSee ?? []).filter(id => stopIds.has(id)))];
  const ranked = new Set([...required, ...focus.keys()]);
  const count = prefs.stopStyle === "linger"
    ? Math.max(ranked.size, balancedCount - 1, 1)
    : balancedCount;
  for (let rank = 0; rank < trail.checkpoints.length; rank++) {
    for (const list of lists) if (list[rank]) ranked.add(list[rank]);
  }
  trail.checkpoints.forEach((stop) => ranked.add(stop.id));
  const picks = [...ranked].slice(0, Math.max(required.length,count));
  const window = timeWindow(prefs.duration);
  const limit = prefs.maxMinutes ?? window.max;
  const upper = trail.walkingRange?.[1] ?? route.walkingMinutes;
  const available = Math.max(0, limit - (tailored ? upper : route.walkingMinutes));
  const balancedMinutes = short ? 5 : extended ? 12 : 8;
  const lingerMinutes = short ? 12 : extended ? 20 : 16;
  const minutesPerStop = prefs.stopStyle === "quick-pauses" ? 2
    : prefs.stopStyle === "linger" ? lingerMinutes : balancedMinutes;
  const pauseBudget = Math.min(available, picks.length * minutesPerStop);
  const totalMinutes = route.walkingMinutes + pauseBudget;
  // Favor the stops nominated by the hiker’s interests, then allocate remaining
  // whole minutes by largest remainder so the printed and digital totals agree.
  const weights = picks.map(
    (id) =>
      1 +
      lists.reduce((sum, list, index) => {
        const rank = list.indexOf(id);
        const weight = tailored && index === 0 ? 2 : 1;
        return sum + (rank < 0 ? 0 : weight / (rank + 1));
      }, 0),
  );
  const totalWeight = weights.reduce((a, b) => a + b, 0);
  const reserved = new Set(required.slice(0, pauseBudget));
  const flexible = pauseBudget - reserved.size;
  const shares = weights.map((w) => (flexible * w) / totalWeight);
  const pauses = shares.map((share, i) => Math.floor(share) + Number(reserved.has(picks[i])));
  const remainder = pauseBudget - pauses.reduce((a, b) => a + b, 0);
  const residualOrder = shares
    .map((share, i) => ({ i, residual: share - Math.floor(share) }))
    .sort((a, b) => b.residual - a.residual);
  residualOrder.slice(0, remainder).forEach(({ i }) => {
    pauses[i]++;
  });
  let elapsedPauses = 0;
  const moments: PlannedMoment[] = geo.geographicCheckpoints.map(
    (stop, index) => {
      const cue = landmarks[stop.id];
      const rank = picks.indexOf(stop.id);
      const pauseMinutes = rank < 0 ? 0 : pauses[rank];
      const eligible = interests.filter((_, i) => lists[i].includes(stop.id));
      const observations: InterestObservation[] = pauseMinutes > 0
        ? eligible.map(interest => ({
            interest,
            prompt: cue.activities[interest],
            species: fieldSpeciesAt(trail.id, stop.id, interest),
          }))
        : [];
      const interest =
        focus.get(stop.id) ??
        eligible[0] ??
        "";
      const walkingMinutes = Math.round(route.walkingMinutes * stop.progress);
      const arrivalMinutes = walkingMinutes + elapsedPauses;
      elapsedPauses += pauseMinutes;
      return {
        ...cue,
        id: stop.id,
        place: stop.title,
        index,
        progress: stop.progress,
        miles: (stop.progress * geo.mappedLengthMeters) / 1609.344,
        walkingMinutes,
        arrivalMinutes,
        pauseMinutes,
        observations,
        interest,
        activity: cue.activities[interest] ?? cue.preview,
      };
    },
  );
  const fitNotes: string[] = [];
  const effortMismatch =
    prefs.difficulty !== undecidedEffort &&
    (prefs.tailored ? walkingEfforts.findIndex(e=>e.rating===route.difficulty) > walkingEfforts.findIndex(e=>e.rating===prefs.difficulty) : prefs.difficulty !== route.difficulty);
  const preferredEffort =
    walkingEfforts.find((effort) => effort.rating === prefs.difficulty)
      ?.label ?? prefs.difficulty;
  if (effortMismatch)
    fitNotes.push(
      `You chose ${preferredEffort.toLowerCase()}. ${trail.sourceWalkId ? "Estimated effort is" : "The park rates this"} ${route.parkRating ?? route.difficulty}, with ${route.elevationGainFeet} ft of climbing.`,
    );
  if (upper > limit) fitNotes.push(`Walking can take ${route.durationLabel.replace(/^~/,"")} before stops, beyond your limit.`);
  const matchedInterests = interests.filter((interest, i) =>
    tailored ? moments.some(m => m.observations.some(o => o.interest === interest)) : lists[i].length > 0);
  if (tailored) {
    const absent = interests.filter((_,i) => !lists[i].length);
    const noPause = interests.filter((key,i) => lists[i].length && !matchedInterests.includes(key));
    if (absent.length) fitNotes.push("No matching place on this walk for " + absent.join(" or ") + ".");
    if (noPause.length) fitNotes.push("This time limit leaves no planned pause for " + noPause.join(" or ") + ".");
  } else if (interests.includes("Waterfalls") && trail.id === "joshua") {
    fitNotes.push("For waterfalls, try Lower Yosemite Fall or Vernal Fall in Yosemite.");
  }
  return {
    moments,
    matchedInterests,
    stops: moments.filter((moment) => moment.pauseMinutes > 0),
    interests,
    totalMinutes,
    pauseBudget,
    fitNotes,
    effortMismatch,
    preferredEffort,
    difficulty: route.difficulty,
    requestedDifficulty: prefs.difficulty,
    duration: prefs.duration,
    walkingMinutes: route.walkingMinutes,
  };
}
