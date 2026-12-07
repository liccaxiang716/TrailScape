import { walkDirection, walkKey, type ActiveTrailId, type TrailConfig } from "../trailCatalog";
import { chosenInterests, type Preferences } from "../preferences";
import { pointAt, routeMeasure } from "../maps/routeFrame";
import { paperAccess } from "./paperAccess";
import { makeTrailPlan } from "./trailPlan";
import { timeWindow, variantsForWalk, walksInPark } from "./walkCatalog";

export function listParkPlaces(park: ActiveTrailId) {
  const places = new Map<string, { id: string; title: string }>();
  for (const walk of walksInPark(park)) {
    for (const { id, title } of walk.checkpoints) places.set(id, { id, title });
  }
  return [...places.values()];
}

const ratings = ["Easy", "Moderate", "Challenging"];
// Respect both published and measured mileage when a hiker sets a hard limit.
function maximumMiles(walk: TrailConfig) {
  const measured = walk.geography.mappedLengthMeters / 1609.344;
  return walk.sourceWalkId
    ? measured
    : Math.max(measured, walk.geography.mappedRouteInfo.officialDistanceMiles);
}
type Match = {
  walk: TrailConfig | null;
  options: TrailConfig[];
  issues: string[];
};

const traceCache = new WeakMap<TrailConfig, string>();
function traceSignature(walk: TrailConfig) {
  let signature = traceCache.get(walk);
  if (signature) return signature;
  const route = walk.geography.geographicRoute;
  const { cumulative, total } = routeMeasure(route);
  // Shared approaches can be cataloged under two names or with different vertex spacing.
  const samples = Array.from({ length: 9 }, (_, i) =>
    pointAt(route, cumulative, total, i / 8)
      .map((n) => n.toFixed(5))
      .join(","),
  );
  signature = [Math.round(total), ...samples].join(";");
  traceCache.set(walk, signature);
  return signature;
}

function isAvailable(walk: TrailConfig, now: number) {
  const source = walk.sourceWalkId ?? walkKey(walk);
  const found = (id: string) => walk.checkpoints.some((stop) => stop.id === id);
  // NPS Yosemite conditions, updated Nov 25 2026: Mist Trail closes from the
  // John Muir junction to the top. Recheck that source before enabling this segment.
  if (
    source === "yosemite-vernal-fall" &&
    now >= Date.parse("2026-11-25T00:00:00-08:00")
  ) {
    return !found("granite-stairs") && !found("upper-view");
  }
  if (!paperAccess(source, now)) return true;
  const [, forward, reverse] = walkKey(walk).split("~");
  if (source === "joshua")
    return !reverse && (forward === "boulders" || forward === "dam");
  if (source === "joshua-skull-rock")
    return (
      !!walk.sourceWalkId &&
      (!forward || forward === "skull-rock-view") &&
      (!reverse || reverse === "north-side-scrub")
    );
  return true;
}

/** Search connected paths only. Exact limits and required places are never silently relaxed. */
export function buildPersonalWalk(
  park: ActiveTrailId,
  prefs: Preferences,
  now = Date.now(),
): Match {
  const required = new Set(prefs.mustSee ?? []);
  const byPlace = new Map(listParkPlaces(park).map((p) => [p.id, p.title]));
  if ([...required].some((id) => !byPlace.has(id)))
    return {
      walk: null,
      options: [],
      issues: [
        "A stop is in another park. Switch parks or remove it.",
      ],
    };
  const window = timeWindow(prefs.duration);
  const minutes = prefs.maxMinutes ?? window.max;
  const miles = prefs.maxMiles ?? Infinity;
  if (
    !Number.isFinite(minutes) ||
    minutes <= 0 ||
    Number.isNaN(miles) ||
    miles <= 0
  )
    return {
      walk: null,
      options: [],
      issues: ["Enter a positive distance and time limit."],
    };
  const effort = ratings.indexOf(prefs.difficulty);
  const interests = chosenInterests(prefs);
  const walks = walksInPark(park).flatMap((walk) => [
    walk,
    ...variantsForWalk(walk).values(),
  ]);
  const connected = walks.filter((walk) =>
    [...required].every((id) => walk.checkpoints.some((s) => s.id === id)),
  );
  const names = [...required].map((id) => byPlace.get(id)).join(" and ");
  if (!connected.length)
    return {
      walk: null,
      options: [],
      issues: [
        `No mapped walk connects ${names}. Choose stops from the same trailhead.`,
      ],
    };
  const open = connected.filter((walk) => isAvailable(walk, now));
  if (!open.length)
    return {
      walk: null,
      options: [],
      issues: [
        names
          ? `An NPS closure affects the route to ${names}. Choose another stop.`
          : "NPS closures affect all mapped walks here.",
      ],
    };
  const shape = prefs.routeShape ?? "any-shape";
  const shaped = shape === "any-shape" ? open : open.filter(walk => {
    const isLoop = /loop/i.test(walkDirection(walk));
    return shape === "loop" ? isLoop : !isLoop;
  });
  if (!shaped.length) {
    const label = shape === "loop" ? "loop" : "out-and-back";
    return {
      walk: null, options: [],
      issues: [names
        ? `No open ${label} walk reaches ${names}. Choose Any shape or change a stop.`
        : `No open ${label} walk fits here. Choose Any shape.`],
    };
  }
  const gentle = shaped.filter(
    (walk) =>
      effort < 0 ||
      ratings.indexOf(walk.geography.mappedRouteInfo.difficulty) <= effort,
  );
  if (!gentle.length)
    return {
      walk: null,
      options: [],
      issues: [
        "Your stops need more climbing. Allow steeper ground or change a stop.",
      ],
    };
  const withinDistance = gentle.filter((walk) => maximumMiles(walk) <= miles);
  if (!withinDistance.length) {
    const shortest = Math.min(...gentle.map(maximumMiles));
    return {
      walk: null,
      options: [],
      issues: [
        "The shortest option is " +
          (Math.ceil(shortest * 10) / 10).toFixed(1) +
          " mi round trip. Raise your distance limit or remove a stop.",
      ],
    };
  }
  // Enforce the upper walking estimate, including a minute at each must-see stop.
  const candidates = withinDistance.filter(
    (walk) =>
      (walk.walkingRange?.[1] ??
        walk.geography.mappedRouteInfo.walkingMinutes) +
        required.size <=
      minutes,
  );
  if (!candidates.length) {
    const minimum = Math.min(
      ...withinDistance.map(
        (w) =>
          (w.walkingRange?.[1] ?? w.geography.mappedRouteInfo.walkingMinutes) +
          required.size,
      ),
    );
    return {
      walk: null,
      options: [],
      issues: [
        "Allow at least " +
          minimum +
          " min round trip or choose a nearer stop.",
      ],
    };
  }
  const target = prefs.maxMinutes
    ? minutes * 0.8
    : Math.min(window.target, minutes);
  function score(walk: TrailConfig) {
    const plan = makeTrailPlan(walk, { ...prefs, tailored: true });
    const length = walk.geography.mappedLengthMeters / 1609.344;
    let score = 0;
    for (const [i, interest] of interests.entries()) {
      const places = plan.moments.filter((m) => m.activities[interest]).length;
      if (plan.matchedInterests.includes(interest)) score += i === 0 ? 95 : 60;
      score += Math.min(2, places) * (i === 0 ? 4 : 2);
    }
    // A closely matched walk that leaves real time at each stop suits a lingering visit.
    if (prefs.stopStyle === "linger" && plan.stops.length)
      score += Math.min(16, plan.pauseBudget / plan.stops.length);
    // For a list of named goals, prefer a direct visit over a long detour.
    if (required.size)
      score -= length * 24 + (walk.turnaroundIds?.length === 2 ? 2 : 0);
    else {
      score -= Math.abs(plan.totalMinutes - target) * 0.5;
      if (Number.isFinite(miles)) score -= Math.abs(miles - length) * 5;
      if (effort >= 0)
        score -= Math.abs(effort - ratings.indexOf(plan.difficulty)) * 8;
      if (length < 0.08) score -= 48;
    }
    return { walk, plan, value: score - (walk.sourceWalkId ? 0.5 : 0) };
  }
  const ranked = candidates.map(score).sort((a, b) => b.value - a.value);
  const first = ranked[0];
  const choices = [first];
  const displayedTraces = new Set([traceSignature(first.walk)]);
  while (choices.length < 3) {
    const unique = ranked.filter(
      (entry) => !displayedTraces.has(traceSignature(entry.walk)),
    );
    if (!unique.length) break;
    // Compare different approaches when they provide the same discovery interests.
    const bestFit = unique[0];
    const next =
      unique.find(
        (entry) =>
          entry.value >= bestFit.value - 15 &&
          entry.plan.matchedInterests.join("|") ===
            bestFit.plan.matchedInterests.join("|") &&
          choices.every(
            (chosen) =>
              chosen.walk.geography.mappedRouteInfo.trailhead !==
              entry.walk.geography.mappedRouteInfo.trailhead,
          ),
      ) ?? bestFit;
    choices.push(next);
    displayedTraces.add(traceSignature(next.walk));
  }
  return {
    walk: first.walk,
    options: choices.map((choice) => choice.walk),
    issues: first.plan.fitNotes,
  };
}
