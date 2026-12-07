const assert = require("node:assert/strict");
const { buildSync } = require("esbuild");

buildSync({
  stdin: {
    contents: [
      'export * from "./src/planning/customWalkPlanner";',
      'export * from "./src/planning/walkCatalog";',
      'export * from "./src/planning/trailPlan";',
      'export {walkKey,sourceWalkKey} from "./src/trailCatalog";',
      'export {serverTrails} from "./server/catalog";',
      'export {fieldChapter} from "./server/fieldChapters";',
      'export {stopStoryLead,walkReadings,afterReadings} from "./src/discovery/storyLeads";',
    ].join("\n"),
    resolveDir: process.cwd(),
  },
  bundle: true,
  platform: "node",
  format: "cjs",
  outfile: ".qa/test-custom-walks.cjs",
});
const {
  buildPersonalWalk,
  listParkPlaces,
  getInterestStops,
  makeTrailPlan,
  walksInPark,
  variantsForWalk,
  walkById,
  walkKey,
  sourceWalkKey,
  serverTrails,
  fieldChapter, stopStoryLead, walkReadings, afterReadings,
} = require("../.qa/test-custom-walks.cjs");
for (const trail of Object.values(serverTrails)) {
  const base = sourceWalkKey(walkById(trail.id));
  assert.ok(walkReadings[base] && afterReadings[base], trail.id);
  for (const stop of trail.checkpoints) {
    const lead = stopStoryLead(stop.id), chapter = fieldChapter(stop.id);
    assert.ok(lead?.recall && lead.question && lead.title, stop.id);
    assert.match(chapter?.source.url ?? "", /^https:\/\/www\.nps\.gov\//);
    assert.ok(chapter.text !== lead.question && chapter.text !== lead.recall);
  }
}
const date = Date.parse("2026-12-01T12:00:00Z");
const defaultPrefs = {
  difficulty: "No preference",
  duration: "1–2 hours",
  theme: "Photography",
  tailored: true,
};
function match(park, preferences) {
  return buildPersonalWalk(park, { ...defaultPrefs, ...preferences }, date);
}

for (const park of ["yosemite", "joshua"]) {
  const places = listParkPlaces(park);
  assert.equal(places.length, new Set(places.map((p) => p.id)).size);
  for (const source of walksInPark(park)) {
    const edgeSet = new Set();
    const sourceRoute = source.geography.geographicRoute;
    for (let i = 1; i < sourceRoute.length; i++) {
      edgeSet.add(sourceRoute[i - 1] + ";" + sourceRoute[i]);
      edgeSet.add(sourceRoute[i] + ";" + sourceRoute[i - 1]);
    }
    for (const [id, walk] of variantsForWalk(source)) {
      const {
        geographicRoute: route,
        geographicCheckpoints: pins,
        mappedRouteInfo: info,
        itinerary,
      } = walk.geography;
      assert.equal(walkById(id), walk);
      assert.equal(sourceWalkKey(walk), walkKey(source));
      assert.deepEqual(route[0], route.at(-1));
      for (let i = 1; i < route.length; i++)
        assert.ok(
          edgeSet.has(route[i - 1] + ";" + route[i]),
          id + " invented an edge",
        );
      assert.deepEqual(
        pins.map(({ id, coordinates }) => ({ id, coordinates })),
        serverTrails[id].checkpoints,
      );
      assert.deepEqual(route.at(-1), serverTrails[id].finish);
      assert.equal(geoLengthFromGPX(info.gpx), route.length);
      assert.equal(itinerary.length, pins.length + 1);
      assert.equal(itinerary.at(-1).end, 1);
      assert.ok(
        pins.every(
          (p, i) => p.progress > 0 && (!i || p.progress > pins[i - 1].progress),
        ),
        id + " stop order",
      );
      assert.deepEqual(
        pins.map((s) => s.id),
        walk.checkpoints.map((s) => s.id),
      );
      assert.ok(
        Math.abs(
          walk.geography.mappedLengthMeters / 1609.344 -
            info.officialDistanceMiles,
        ) <= 0.005,
      );
      assert.ok(
        Number.isFinite(info.elevationGainFeet) && info.elevationGainFeet >= 0,
      );
    }
  }
}
function geoLengthFromGPX(url) {
  const xml = decodeURIComponent(url.slice(url.indexOf(",") + 1));
  return [...xml.matchAll(/<trkpt /g)].length;
}
const both = match("yosemite", {
  mustSee: ["meadow", "granite"],
  maxMiles: 0.55,
  maxMinutes: 45,
});
assert.ok(both.walk);
assert.deepEqual(both.walk.turnaroundIds, ["meadow", "granite"]);
assert.ok(both.walk.geography.mappedLengthMeters / 1609.344 <= 0.55);
const falls = match("yosemite", {
  mustSee: ["river"],
  maxMinutes: 60,
  maxMiles: 1,
  theme: "Waterfalls",
});
assert.deepEqual(falls.walk.turnaroundIds, ["river"]);
assert.deepEqual(
  falls.walk.checkpoints.map((p) => p.id),
  ["meadow", "river"],
);
assert.notEqual(walkKey(both.walk), walkKey(falls.walk));
assert.ok(
  falls.walk.geography.mappedRouteInfo.walkingMinutes >
    both.walk.geography.mappedRouteInfo.walkingMinutes,
);
const shared = match("yosemite", {
  mustSee: ["canyon-bend", "mist-junction"],
  maxMinutes: 140,
});
assert.ok(shared.walk.checkpoints.some((p) => p.id === "canyon-bend"));
assert.equal(
  serverTrails[walkKey(shared.walk)].sharedNotes["canyon-bend"],
  "yosemite-vernal-footbridge",
);
const barker = match("joshua", {
  mustSee: ["dam", "boulders"],
  maxMiles: 1.3,
  maxMinutes: 75,
});
assert.deepEqual(barker.walk.turnaroundIds, ["dam"]);
const tight = {
  ...defaultPrefs,
  mustSee: ["boulders", "dam"],
  maxMinutes: barker.walk.walkingRange[1] + 2,
};
const plan = makeTrailPlan(barker.walk, tight);
assert.deepEqual(
  plan.stops.map((s) => s.id),
  ["boulders", "dam"],
);
assert.equal(plan.pauseBudget, 2);
assert.ok(barker.walk.walkingRange[1] + plan.pauseBudget <= tight.maxMinutes);
for (const [park, prefs, why] of [
  ["joshua", { mustSee: ["dam"], maxMiles: 0.2 }, /distance/],
  ["yosemite", { mustSee: ["meadow", "mirror-view"] }, /same trailhead/],
  ["yosemite", { mustSee: ["river"], maxMinutes: 15 }, /at least/],
  ["yosemite", { mustSee: ["upper-view"] }, /closure/],
  ["joshua", { mustSee: ["desert"] }, /closure/],
  ["joshua", { mustSee: ["river"] }, /another park/],
]) {
  const result = match(park, prefs);
  assert.equal(result.walk, null);
  assert.match(result.issues.join(" "), why);
}
const desertPhoto = match("joshua", {
  mustSee: ["dam"],
  theme: "Waterfalls",
  interests: ["Photography"],
});
assert.ok(desertPhoto.walk);
assert.match(desertPhoto.issues.join(" "), /No matching place.*Waterfalls/);
const lowerFall = walkById("yosemite");
function footbridgePause(theme, otherInterest) {
  const plan = makeTrailPlan(lowerFall, {
    ...defaultPrefs,
    theme,
    interests: [otherInterest],
    maxMinutes: 43,
  });
  return plan.stops.find((stop) => stop.id === "river").pauseMinutes;
}
assert.ok(
  footbridgePause("Waterfalls", "Local Stories") >
    footbridgePause("Local Stories", "Waterfalls"),
);
const onlyOnePause = makeTrailPlan(lowerFall, {
  ...defaultPrefs,
  theme: "Waterfalls",
  mustSee: ["meadow"],
  maxMinutes: 31,
});
assert.deepEqual(
  onlyOnePause.stops.map((s) => s.id),
  ["meadow"],
);
assert.deepEqual(onlyOnePause.matchedInterests, []);
assert.deepEqual(getInterestStops(onlyOnePause), [], "a required pause alone cannot claim an interest");
assert.match(
  onlyOnePause.fitNotes.join(" "),
  /no planned pause for Waterfalls/,
);
assert.equal(walkById("yosemite~made-up~"), undefined);
for (const park of ["yosemite", "joshua"]) {
  const result = match(park, {maxMiles: 1.25, maxMinutes: 60, difficulty: "Easy"});
  assert.equal(result.options.length, 3);
  assert.equal(result.options[0], result.walk);
  assert.equal(new Set(result.options.map(walkKey)).size, result.options.length);
  for (const option of result.options) {
    assert.equal(option.id, park);
    assert.equal(option.geography.mappedRouteInfo.difficulty, "Easy");
    assert.ok(option.geography.mappedLengthMeters <= 1.25 * 1609.344);
    assert.ok((option.walkingRange?.[1] ?? option.geography.mappedRouteInfo.walkingMinutes) <= 60);
    assert.ok(walkById(walkKey(option)));
  }
}
assert.deepEqual(barker.options.map(walkKey), [walkKey(barker.walk)], "while the loop is closed only the dam approach qualifies");
assert.ok(falls.options.every(walk => walk.checkpoints.some(stop => stop.id === "river")));
assert.deepEqual(match("yosemite", {mustSee: ["meadow", "mirror-view"]}).options, []);
const vernalOptions = match("yosemite", {mustSee: ["footbridge"], maxMinutes: 150}).options;
const traceShapes = vernalOptions.map(walk => JSON.stringify(walk.geography.geographicRoute));
assert.equal(traceShapes.length, new Set(traceShapes).size, "a shared trace appears once");
// Shape is a constraint on every comparable walk, including seasonal approaches.
for (const park of ["yosemite", "joshua"]) {
  for (const routeShape of ["loop", "out-and-back"]) {
    const prefs = {...defaultPrefs, duration: "2–4 hours", maxMinutes: 240, routeShape,
      stopStyle: "linger", theme: "Birdsong", interests: ["Plants & Trees"]};
    const result = match(park, prefs);
    assert.ok(result.walk);
    for (const walk of result.options) {
      const info = walk.geography.mappedRouteInfo;
      const isLoop = /clockwise|loop/i.test(info.direction);
      assert.equal(isLoop, routeShape === "loop");
      const plan = makeTrailPlan(walk, prefs);
      assert.ok((walk.walkingRange?.[1] ?? info.walkingMinutes) + plan.pauseBudget <= prefs.maxMinutes);
    }
  }
  const source = walkById(park);
  const prefs = {...defaultPrefs, theme:"Birdsong", interests:["Plants & Trees"]};
  const original = makeTrailPlan(source, prefs);
  const quick = makeTrailPlan(source, {...prefs, stopStyle: "quick-pauses"});
  const linger = makeTrailPlan(source, {...prefs, stopStyle: "linger"});
  assert.deepEqual(original, makeTrailPlan(source, {...prefs, routeShape:"any-shape", stopStyle:"balanced"}));
  assert.ok(quick.pauseBudget < original.pauseBudget && original.pauseBudget < linger.pauseBudget);
  assert.ok(linger.stops.length <= original.stops.length);
  for (const plan of [quick, original, linger]) {
    assert.deepEqual(plan.matchedInterests, ["Birdsong", "Plants & Trees"]);
    assert.equal(plan.walkingMinutes + plan.pauseBudget, plan.totalMinutes);
    assert.equal(plan.stops.reduce((sum, stop) => sum + stop.pauseMinutes, 0), plan.pauseBudget);
    for (const interest of prefs.interests.concat(prefs.theme))
      assert.ok(plan.stops.some(stop => stop.interest === interest && stop.activity === stop.activities[interest]));
  }
}
const shapeConflict = match("joshua", {routeShape:"loop", mustSee:["dam"], maxMinutes:240});
assert.equal(shapeConflict.walk, null);
assert.match(shapeConflict.issues.join(" "), /No open loop.*Barker Dam.*Any shape/);
const tightLinger = makeTrailPlan(lowerFall, {...defaultPrefs, maxMinutes:31,
  stopStyle:"linger", mustSee:["meadow"], theme:"Waterfalls"});
assert.deepEqual(tightLinger.stops.map(stop => [stop.id,stop.pauseMinutes]), [["meadow", 1]]);

const observationPrefs = {...defaultPrefs, theme:"Birdsong", interests:["Plants & Trees", "Photography"]};
const observationPlan = makeTrailPlan(lowerFall, observationPrefs);
const observationStops = getInterestStops(observationPlan);
const boardwalk = observationStops.find(stop => stop.momentId === "wildlife");
assert.equal(boardwalk.number, 4);
assert.deepEqual(boardwalk.observations.map(cue => [cue.interest, cue.species?.id]), [
  ["Birdsong", "stellers-jay"], ["Plants & Trees", "ponderosa-pine"], ["Photography", undefined],
]);
assert.match(boardwalk.observations[0].species.cue, /boardwalk.*shook/);
assert.match(boardwalk.observations[1].species.cue, /boardwalk.*cinnamon/);
const desertWoodland = getInterestStops(makeTrailPlan(walkById("joshua"), observationPrefs))
  .find(stop => stop.momentId === "desert");
assert.deepEqual(desertWoodland.observations.map(cue => cue.species?.id),
  ["cactus-wren", "joshua-tree", undefined]);
assert.deepEqual(getInterestStops(makeTrailPlan(lowerFall, {...observationPrefs, maxMinutes:30})), []);
assert.deepEqual(getInterestStops(makeTrailPlan(walkById("joshua"), {...defaultPrefs, theme:"Waterfalls"})), []);
const legacyPlan = makeTrailPlan(lowerFall, {duration:"1–2 hours", difficulty:"Easy", theme:"Scenic Views"});
assert.ok(getInterestStops(legacyPlan).length);
assert.ok(getInterestStops(legacyPlan).every(stop => stop.observations.every(cue => cue.interest === "Scenic Views")));

for (const park of ["yosemite","joshua"]) {
  for (const source of walksInPark(park)) {
    for (const walk of [source, ...variantsForWalk(source).values()]) {
      const plan = makeTrailPlan(walk, observationPrefs);
      const marked = getInterestStops(plan);
      assert.equal(new Set(marked.map(stop => stop.number)).size, marked.length);
      for (const [i, stop] of marked.entries()) {
        const moment = plan.moments[stop.number - 1];
        assert.equal(walk.geography.geographicCheckpoints[stop.number - 1].id, stop.momentId);
        assert.equal(moment.id, stop.momentId);
        assert.ok(moment.pauseMinutes > 0 && (!i || stop.number > marked[i-1].number));
        assert.deepEqual(stop.observations, moment.observations);
        assert.equal(new Set(stop.observations.map(o => o.prompt)).size, stop.observations.length);
        for (const {interest, prompt, species} of stop.observations) {
          assert.ok(plan.interests.includes(interest) && prompt === moment.activities[interest] && prompt.length);
          if (interest === "Birdsong" || interest === "Plants & Trees") {
            assert.ok(species?.name && species.cue.length > 20, `${moment.id}: missing ${interest} field mark`);
            assert.ok(new URL(species.sourceUrl).protocol === "https:");
          } else assert.equal(species, undefined);
        }
      }
    }
  }
}
console.log(
  "PASS personalized network: every custom edge, server stop, return, GPX and route distance; combined arms, cross-catalog connected segments, prioritised stops, limited dwell and explicit constraint conflicts.",
);
