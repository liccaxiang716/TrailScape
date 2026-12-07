const assert = require("node:assert/strict");
const fs = require("node:fs");
const { JSDOM } = require("jsdom");
const esbuild = require("esbuild");
const React = require("react");
const dom = new JSDOM('<!doctype html><div id="root"></div>', {
  url: "https://trailscape.example",
  pretendToBeVisual: true,
});
for (const key of [
  "window",
  "document",
  "navigator",
  "HTMLElement",
  "HTMLInputElement",
  "MutationObserver",
  "localStorage",
  "Event",
  "MouseEvent",
  "getComputedStyle",
]) {
  Object.defineProperty(global, key, {
    value: dom.window[key],
    configurable: true,
    writable: true,
  });
}
global.requestAnimationFrame = (fn) =>
  setTimeout(() => fn(performance.now()), 8);
global.cancelAnimationFrame = clearTimeout;
window.scrollTo = () => {};
// jsdom lacks the browser's native dialog methods.
dom.window.HTMLDialogElement.prototype.showModal = function () { this.open = true; };
dom.window.HTMLDialogElement.prototype.close = function () {
  this.open = false;
  this.dispatchEvent(new Event("close"));
};
const {
  render,
  screen,
  within,
  fireEvent,
  act,
  waitFor,
  cleanup,
} = require("@testing-library/react");
const click = async (name, root = screen) =>
  act(async () => {
    fireEvent.click(root.getByRole("button", { name, exact: true }));
  });
const recorded = [];
let missingStudy = "",
  failNotes = false,
  printed = 0,
  download;
window.print = () => {
  printed++;
};
URL.createObjectURL = (blob) => {
  download = blob;
  return "blob:field-guide";
};
URL.revokeObjectURL = () => {};
dom.window.HTMLAnchorElement.prototype.click = function () {
  assert.ok(this.download.endsWith(".html"));
};
global.fetch = async (path, options = {}) => {
  const endpoint = new URL(String(path), window.location.origin);
  recorded.push({ path: endpoint.pathname, method: options.method || "GET" });
  if (endpoint.pathname.startsWith("/encounters/")) {
    const path = endpoint.pathname;
    if (path.includes(missingStudy || "no-missing-study")) return new Response(null, {status:503});
    return new Response(fs.readFileSync("public" + path), {
      headers: {"Content-Type": path.endsWith(".mp3") ? "audio/mpeg" : "image/webp"},
    });
  }
  const stop = endpoint.pathname.split("/")[5];
  let body = { user: null },
    status = 200;
  if (endpoint.pathname.endsWith("/notes")) {
    if (failNotes && stop === "river") {
      status = 503;
      body = { error: { message: "Notes temporarily unavailable" } };
    } else
      body = {
        notes:
          stop === "river"
            ? [
                {
                  id: "one",
                  checkpointId: stop,
                  type: "I noticed…",
                  text: "I could hear water before the bridge. <script>test()</script>",
                  username: "map.reader",
                  date: "2026-11-18T12:00:00Z",
                  verifiedLocation: true,
                },
              ]
            : [],
        nextCursor: null,
      };
  }
  return new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json" },
  });
};

async function run() {
  fs.mkdirSync(".qa", { recursive: true });
  await esbuild.build({
    stdin: {
      contents:
        'export {default as App} from "./tests/platform-app-entry";export {makeTrailPlan} from "./src/planning/trailPlan";export {encounterUrl} from "./src/planning/encounterLink";export {stopStoryLead} from "./src/discovery/storyLeads";export {trailConfigs} from "./src/trailCatalog";export {themes} from "./src/preferences";export {recommendWalk, walksInPark, walkById} from "./src/planning/walkCatalog";export {PaperSheets} from "./src/components/PaperGuide";export {default as PaperRouteMap} from "./src/components/PaperRouteMap";export {TrailContext} from "./src/TrailContext";export {routeFrame} from "./src/maps/routeFrame";',
      sourcefile: "guide-test.tsx",
      resolveDir: process.cwd(),
    },
    outfile: ".qa/guide-tests.cjs",
    bundle: true,
    platform: "node",
    format: "cjs",
    jsx: "automatic",
    loader: { ".css": "empty" },
    external: ["react", "react/jsx-runtime", "react-dom"],
    plugins: [
      {
        name: "isolate-terrain-rendering",
        setup(builder) {
          builder.onResolve(
            { filter: /\/(TerrainScene|GeographicMap)$/ },
            (args) => ({ path: args.path, namespace: "map-view" }),
          );
          builder.onLoad({ filter: /.*/, namespace: "map-view" }, (args) => ({
            loader: "tsx",
            contents: args.path.endsWith("TerrainScene")
              ? 'import React from "react";export default function Scene(p){return <div data-testid="model">{p.walk?.plan.moments.map(m=><button key={m.id} onClick={()=>p.walk.onPlace(m.index)}>{p.walk.community?"Community notes at "+m.place:"Along the Way: "+m.name}</button>)}</div>}'
              : 'import React from "react";export default function Geo(p){return <div>{p.moments?.map(m=><button key={m.id} onClick={()=>p.onMoment(m.index)}>{"Along the Way: "+m.name}</button>)}</div>}',
          }));
        },
      },
    ],
  });
  const {
    App,
    makeTrailPlan,
    encounterUrl,
    stopStoryLead,
    trailConfigs,
    themes,
  } = require("../.qa/guide-tests.cjs");
  const {recommendWalk, walksInPark} = require("../.qa/guide-tests.cjs");
  const {PaperRouteMap, TrailContext, routeFrame} = require("../.qa/guide-tests.cjs");
  const viewingStops = {
    yosemite: ["river", "wildlife"],
    "yosemite-mirror-lake": ["mirror-view"],
    "yosemite-vernal-fall": ["footbridge"],
    "yosemite-vernal-footbridge": ["footbridge"],
    joshua: ["boulders", "desert"],
    "joshua-mastodon-peak": ["peak-junction"],
    "joshua-ryan-mountain": ["ryan-summit"],
    "joshua-skull-rock": ["skull-rock-view", "jumbo-boulders"],
  };
  const periods = ["Under 1 hour", "1–2 hours", "2–4 hours"];
  for (const park of ["yosemite","joshua"]) {
    assert.equal(walksInPark(park).length,4);
    const matches = periods.map(duration => recommendWalk(park,{duration,difficulty:"No preference",theme:"Nature & Wildlife"}));
    assert.equal(new Set(matches.map(w=>w.geography.mappedRouteInfo.officialDistanceMiles)).size,3);
    assert.equal(new Set(matches.map(w=>w.geography.mappedRouteInfo.walkingMinutes)).size,3);
    for (const walk of walksInPark(park)) {
      const geo=walk.geography;
      const pinCount=geo.geographicCheckpoints.length;
      assert.equal(geo.itinerary.length,pinCount+1);
      assert.equal(geo.itinerary.at(-1).end,1);
      const gpx=fs.readFileSync("public"+geo.mappedRouteInfo.gpx,"utf8");
      assert.equal((gpx.match(/<trkpt[ >]/g)||[]).length,geo.geographicRoute.length);
      const plan=makeTrailPlan(walk,{duration:"Under 1 hour",difficulty:"Easy",theme:"Geology"});
      let mapView;
      await act(async () => {
        mapView = render(React.createElement(TrailContext.Provider, {value: walk},
          React.createElement(React.Suspense, {fallback: null},
            React.createElement(PaperRouteMap, {plan, landmarks: true, discoveries: true}))));
      });
      await waitFor(() => assert.ok(mapView.container.querySelector(".paper-route-map")));
      const drawings = [...mapView.container.querySelectorAll("[data-sight]")];
      assert.deepEqual(drawings.map(el => el.dataset.sightStop), viewingStops[walk.walkId ?? walk.id]);
      const frame = routeFrame(geo.geographicRoute, 600, 510, 58);
      const trace = geo.geographicRoute.map(frame.point);
      for (const el of drawings) {
        const checkpoint = geo.geographicCheckpoints.find(s => s.id === el.dataset.sightStop);
        assert.deepEqual(el.dataset.anchor.split(",").map(Number), frame.point(checkpoint.coordinates));
        const [x, y, width, height] = el.dataset.footprint.split(",").map(Number);
        for (let i = 1; i < trace.length; i++) {
          const [ax, ay] = trace[i - 1], [bx, by] = trace[i];
          const steps = Math.max(1, Math.ceil(Math.hypot(bx-ax, by-ay) / 3));
          for (let j = 0; j <= steps; j++) {
            const px = ax + (bx-ax)*j/steps, py = ay + (by-ay)*j/steps;
            assert.ok(px < x-5 || px > x+width+5 || py < y-5 || py > y+height+5,
              el.dataset.sightStop + " illustration must clear the walking line");
          }
        }
      }
      mapView.unmount();
      assert.ok(plan.pauseBudget>=0);
      assert.equal(plan.totalMinutes,plan.walkingMinutes+plan.pauseBudget);
    }
  }
  const {PaperSheets, walkById} = require("../.qa/guide-tests.cjs");
  for (const personalizedId of ["yosemite~river~wildlife", "joshua-skull-rock~jumbo-boulders~"]) {
    const walk = walkById(personalizedId), source = walkById(walk.sourceWalkId);
    const plan = makeTrailPlan(walk, {difficulty:"Easy", duration:"1–2 hours", theme:"Photography"});
    const earnedId = walk.checkpoints[0].id;
    const tree = (include) => React.createElement(TrailContext.Provider, {value: walk},
      React.createElement(React.Suspense, {fallback:null}, React.createElement(PaperSheets, {
        plan, layers:{landmarks:include, discoveries:include, notes:false, details:true},
        notes:[], noteStatus:"ready", unlockedStoryIds:[earnedId],
      })));
    let guide;
    await act(async () => { guide=render(tree(true)); });
    const map=guide.container.querySelector(".paper-route-map");
    assert.deepEqual([...guide.container.querySelectorAll("[data-story-stop]")].map(el=>el.dataset.storyStop),
      walk.checkpoints.map(cp => cp.id));
    assert.match(guide.container.querySelector('[data-story-stop="'+earnedId+'"]').textContent,/Story unlocked/);
    for (const cp of walk.checkpoints) assert.ok(!guide.container.textContent.includes(cp.story));
    const sourceFrame=routeFrame(source.geography.geographicRoute,600,510,58);
    const localFrame=routeFrame(walk.geography.geographicRoute,600,510,58);
    const transform=map.querySelector(".paper-relief").getAttribute("transform");
    const [dx,dy,sx,sy]=transform.match(/[-+0-9.e]+/g).map(Number).filter(Number.isFinite);
    for (const point of walk.geography.geographicRoute) {
      const [x,y]=sourceFrame.point(point), [px,py]=localFrame.point(point);
      assert.ok(Math.hypot(dx+x*sx-px,dy+y*sy-py)<0.02,"custom relief stays registered to the map");
    }
    await act(async () => { guide.rerender(tree(false)); });
    assert.deepEqual([...map.querySelectorAll("[data-turnaround]")].map(el=>el.dataset.turnaround), walk.turnaroundIds);
    assert.equal(guide.container.querySelector("[data-story-stop]"),null);
    guide.unmount();
  }
  const hillside=recommendWalk("yosemite",{duration:"1–2 hours",difficulty:"Moderate",theme:"Waterfalls"});
  assert.equal(hillside.walkId,"yosemite-vernal-footbridge");
  const summit=recommendWalk("yosemite",{duration:"2–4 hours",difficulty:"Challenging",theme:"Waterfalls"});
  assert.equal(summit.walkId,"yosemite-vernal-fall");
  assert.deepEqual([hillside.geography.mappedRouteInfo.officialDistanceMiles,summit.geography.mappedRouteInfo.officialDistanceMiles],[1.6,2.4]);
  for (const trail of Object.values(trailConfigs)) {
    for (const theme of themes)
      for (const duration of ["Under 1 hour", "1–2 hours", "2–4 hours"]) {
        const plan = makeTrailPlan(trail, {
          difficulty: "Easy",
          duration,
          theme,
        });
        assert.equal(
          plan.walkingMinutes +
            plan.stops.reduce((sum, s) => sum + s.pauseMinutes, 0),
          plan.totalMinutes,
        );
        assert.ok(
          plan.stops.every(
            (s) =>
              s.pauseMinutes > 0 &&
              s.miles > 0 &&
              s.arrivalMinutes < plan.totalMinutes,
          ),
        );
        assert.ok(
          plan.stops.every(
            (s, i) => i === 0 || plan.stops[i - 1].miles < s.miles,
          ),
        );
        if (duration === "Under 1 hour") assert.ok(plan.totalMinutes < 60);
        else if (duration === "1–2 hours")
          assert.ok(plan.totalMinutes > plan.walkingMinutes && plan.totalMinutes <= 120);
        else assert.ok(plan.totalMinutes > plan.walkingMinutes && plan.totalMinutes <= 240);
      }
  }
  assert.equal(
    makeTrailPlan(trailConfigs.joshua, {
      difficulty: "Moderate",
      duration: "2–4 hours",
      theme: "Waterfalls",
    }).fitNotes.length,
    2,
  );
  const geology = makeTrailPlan(trailConfigs.joshua, {
    difficulty: "Easy",
    duration: "Under 1 hour",
    theme: "Geology",
  });
  const nature = makeTrailPlan(trailConfigs.joshua, {
    difficulty: "Easy",
    duration: "Under 1 hour",
    theme: "Nature & Wildlife",
  });
  assert.deepEqual(
    geology.stops.map((s) => s.id),
    ["boulders", "wash"],
  );
  assert.notDeepEqual(geology.stops, nature.stops);
  const openEffort = makeTrailPlan(trailConfigs.joshua, {
    difficulty: "No preference",
    duration: "Under 1 hour",
    theme: "Geology",
  });
  assert.deepEqual(openEffort.stops, geology.stops);
  assert.equal(openEffort.difficulty, "Easy");
  assert.equal(openEffort.effortMismatch, false);
  assert.equal(openEffort.fitNotes.length, 0);
  render(React.createElement(App));
  await screen.findByText("Explore as a guest");
  await click("Compare landscapes in 3D");
  await click("Add Yosemite Valley to comparison");
  assert.ok(screen.getByRole("button", { name: "Compare 1 landscape" }).disabled);
  await click("Add Joshua Tree to comparison");
  await click("Add Acadia to comparison");
  assert.ok(
    screen.getByRole("button", { name: "Add Zion Canyon to comparison" })
      .disabled,
  );
  await click("Compare 3 landscapes");
  const comparedModels = [...document.querySelectorAll(".comparison-model .landscape-model")];
  assert.deepEqual(comparedModels.map(model => model.dataset.park), ["yosemite", "joshua", "acadia"]);
  const bearing = comparedModels[0].dataset.bearing;
  await click("Rotate right");
  assert.notEqual(comparedModels[0].dataset.bearing, bearing);
  assert.ok(comparedModels.every(model => model.dataset.bearing === comparedModels[0].dataset.bearing));
  await click("View from above");
  assert.ok(comparedModels.every(model => model.dataset.perspective === "overhead"));
  await click("Reset view");
  assert.ok(comparedModels.every(model => model.dataset.bearing === bearing && model.dataset.perspective === "oblique"));
  const acadia = document.querySelector('.comparison-card[data-kind="acadia"]');
  assert.ok(within(acadia).getByText("4.4 mi round trip"));
  await click("Explore this landscape", within(acadia));
  assert.ok(
    within(screen.getByRole("dialog")).getByRole("link", {
      name: "Official trail guide",
    }),
  );
  await click("Close dialog");
  await click("Change selection");
  await click("Remove Acadia from comparison");
  await click("Compare 2 landscapes");
  await click(
    "Explore this landscape",
    within(document.querySelector('.comparison-card[data-kind="yosemite"]')),
  );
  await click("Along the Way: Lower Fall Footbridge");
  const moment = screen.getByRole("region", {
    name: "Along the Way at Lower Fall Footbridge",
  });
  assert.ok(within(moment).getByRole("button", {name: "Add to my walk"}));
  assert.match(moment.querySelector(".postcard-preview").textContent, /footbridge/i);
  assert.ok(moment.querySelector('.place-portrait[data-view="ground"] img[alt]'));
  const coordinate = trailConfigs.yosemite.geography.geographicCheckpoints[1].coordinates;
  const maps = new URL(within(moment).getByRole("link", { name: "Open location in Maps" }).href);
  assert.equal(maps.searchParams.get("query"), [coordinate[1], coordinate[0]].join(","));
  await click("Next place: Where the valley trails meet", within(moment));
  assert.ok(moment.querySelector('.place-portrait[data-view="aerial"] svg[aria-label]'));
  await click("Previous place: Lower Fall Footbridge", within(moment));
  assert.equal(
    moment.textContent.includes(trailConfigs.yosemite.checkpoints[1].story),
    false,
  );
  await click("Preview story clue");
  assert.ok(screen.getByText("A waterfall in the moonlight"));
  assert.ok(screen.getByText("What could a full moon add to a waterfall?"));
  assert.equal(screen.queryByText(trailConfigs.yosemite.checkpoints[1].story), null);
  await click("Close discovery");
  await click("Along the Way: Lower Fall Footbridge");
  await click("Read local notes");
  await screen.findByText(/I could hear water before the bridge/);
  assert.equal(
    screen.queryByRole("button", { name: "Leave a community note" }),
    null,
  );
  await click("Close discovery");
  await click("Plan a walk");
  const effort = within(
    screen.getByRole("group", {
      name: "How much uphill walking feels comfortable?",
    }),
  );
  const unsure = effort.getByRole("radio", { name: "I’m not sure yet" });
  assert.equal(unsure.checked, true);
  assert.equal(effort.getAllByRole("radio").length, 4);
  fireEvent.change(screen.getByLabelText("Walking route"), {
    target: { value: "yosemite-mirror-lake" },
  });
  assert.match(
    screen.getByRole("complementary", {
      name: /Walking on Mirror Lake/,
    }).textContent,
    /Tenaya|lake|paved/i,
  );
  fireEvent.click(effort.getByRole("radio", { name: "A sustained climb" }));
  // The mismatch dialog also protects an intentional full-trail selection.
  fireEvent.change(screen.getByLabelText("Walking route"), {target: {value: "yosemite"}});
  await click("Use this route");
  assert.ok(
    within(
      screen.getByRole("dialog", { name: "Check your trail match" }),
    ).getByText(/you chose a sustained climb/i),
  );
  await click("Edit preferences");
  fireEvent.click(unsure);
  await click("Waterfalls");
  await click("Nature & Wildlife");
  await click("Photography");
  fireEvent.change(screen.getByLabelText("Top interest"), {
    target: { value: "Photography" },
  });
  await click("Under 1 hour");
  fireEvent.change(screen.getByLabelText("Walking route"), {target: {value: "yosemite"}});
  await click("Use this route");
  const plan = makeTrailPlan(trailConfigs.yosemite, {
    difficulty: "No preference",
    duration: "Under 1 hour",
    theme: "Photography",
    interests: ["Waterfalls"],
  });
  assert.equal(
    document.querySelectorAll(".along-list li").length,
    plan.stops.length,
  );
  const stopFold = screen.getByText("Stops along the way", {exact:true}).closest("details");
  const directionsFold = screen.getByText("Directions & trail details", {exact:true}).closest("details");
  assert.equal(stopFold.open, false);
  assert.equal(directionsFold.open, false);
  assert.ok(screen.getByRole("button", {name:"Start this walk"}));
  fireEvent.click(stopFold.querySelector("summary"));
  assert.equal(stopFold.open, true);
  const chapterButtons = [...stopFold.querySelectorAll(".place-sequence li button")];
  assert.deepEqual(chapterButtons.map(button => button.querySelector("strong").textContent), plan.stops.map(stop => stop.name));
  assert.ok(chapterButtons.every(button => button.querySelector(".chapter-copy > span").textContent.length > 10));
  fireEvent.click(chapterButtons[0]);
  const firstPostcard = document.querySelector(".place-postcard");
  if (plan.stops.length > 1) {
    assert.equal(firstPostcard.querySelector(".postcard-pager span").textContent, `Place 1 of ${plan.stops.length}`);
    await click(`Next place: ${plan.stops[1].name}`, within(firstPostcard));
    assert.equal(firstPostcard.querySelector("h3").textContent, plan.stops[1].name);
  }
  await click("Close trail moment");
  await click(
    "Take This Map With You",
    within(document.querySelector(".map-route-summary")),
  );
  await screen.findByRole("heading", { name: "Pocket field guide" });
  await waitFor(() =>
    assert.equal(
      screen.getByRole("button", { name: "Save Offline" }).disabled,
      false,
    ),
  );
  assert.equal(document.querySelectorAll(".paper-sheet").length, 2);
  assert.doesNotMatch(
    document.querySelector(".paper-cover").textContent,
    /requested|no preference|you chose a sustained climb/i,
  );
  assert.equal(document.querySelectorAll(".paper-register li").length, 5);
  assert.deepEqual(
    [...document.querySelectorAll(".paper-stop-list strong")].map(
      (el) => el.textContent,
    ),
    plan.stops.map((m) => m.name),
  );
  assert.ok(
    document.querySelector(".paper-note").textContent.includes("Nov 18, 2026"),
  );
  assert.ok(
    document
      .querySelector(".paper-note")
      .textContent.includes("Lower Fall Footbridge"),
  );
  assert.equal(screen.getByRole("button", {name: "Map & cover"}).getAttribute("aria-pressed"), "true");
  await click("Trail notes");
  assert.equal(document.querySelector(".paper-proof").dataset.face, "back");
  fireEvent.change(screen.getByLabelText("Paper size"), {target: {value: "a4"}});
  await click("Print Map");
  assert.equal(printed, 1);
  await click("Save Offline");
  const exported = new JSDOM(await download.text()).window.document;
  assert.equal(
    exported.querySelectorAll("script,link[rel=stylesheet],iframe").length,
    0,
  );
  assert.equal(
    exported.querySelectorAll("image[href^='http'],img[src^='http']").length,
    0,
  );
  assert.equal(exported.querySelectorAll(".paper-sheet").length, 2);
  const storyClues = [...exported.querySelectorAll("[data-story-stop]")];
  assert.deepEqual(storyClues.map(el => el.dataset.storyStop), plan.moments.map(m => m.id));
  for (const row of storyClues) {
    const checkpoint = trailConfigs.yosemite.checkpoints.find(c => c.id === row.dataset.storyStop);
    const lead = stopStoryLead(checkpoint.id);
    assert.ok(row.textContent.includes(lead.title));
    assert.ok(row.textContent.includes(lead.question));
    assert.ok(!exported.body.textContent.includes(checkpoint.story));
  }
  assert.equal(exported.querySelector(".paper-sheets").dataset.paperSize, "a4");
  assert.match(exported.querySelector("style").textContent, /@page\s*\{\s*size:A4 landscape/i);
  await click("Map & cover");
  assert.equal(document.querySelector(".paper-proof").dataset.face, "front");
  fireEvent.change(screen.getByLabelText("Paper size"), {target: {value: "letter"}});
  const numberedStops = (doc) =>
    [...doc.querySelectorAll(".paper-route-map [data-stop]")].map(
      (pin) => Number(pin.getAttribute("data-stop")),
    );
  assert.deepEqual(numberedStops(exported), plan.moments.map((m) => m.index + 1));
  assert.match(exported.querySelector(".paper-cover").textContent, /Lower Yosemite Fall/);
  assert.match(exported.querySelector(".paper-back").textContent, /Along the Way/);
  assert.match(exported.body.textContent, /short edge/i);
  assert.ok(
    exported
      .querySelector(".paper-note")
      .textContent.includes("<script>test()</script>"),
  );
  assert.ok(exported.querySelector(".paper-route-map").getAttribute("viewBox"));
  assert.match(exported.querySelector(".paper-elevation").textContent, /Start · 0 mi.*Finish · [0-9.]+ mi/);
  assert.match(exported.querySelector(".paper-contour-key").textContent, /Contours 20 m/);
  assert.ok(exported.querySelectorAll(".paper-milepost").length > 0);
  assert.deepEqual([...exported.querySelectorAll("[data-sight]")].map(el => el.dataset.sight), ["waterfall", "woodland"]);
  assert.equal(
    exported.documentElement.textContent.includes(
      trailConfigs.yosemite.checkpoints[1].story,
    ),
    false,
  );
  for (const label of [
    "Landmarks",
    "Discoveries",
    "Community Notes",
    "Trail Details",
  ])
    fireEvent.click(screen.getByRole("checkbox", { name: label }));
  assert.equal(
    document.querySelector(".paper-register,.paper-facts,.paper-note"),
    null,
  );
  assert.equal(
    document.querySelectorAll(".paper-map-label").length,
    1,
    "start/finish remains when optional landmarks are off",
  );
  await click("Save Offline");
  const minimal = await download.text();
  const minimalDoc = new JSDOM(minimal).window.document;
  assert.deepEqual(numberedStops(minimalDoc), plan.stops.map((m) => m.index + 1));
  assert.equal(minimalDoc.querySelectorAll(".paper-sheet").length, 2);
  assert.equal(minimalDoc.querySelector(".paper-register,.paper-facts,.paper-note"), null);
  assert.equal(minimalDoc.querySelector(".paper-elevation,.paper-contour-key,.paper-milepost"), null);
  assert.equal(minimalDoc.querySelector("[data-sight]"), null);
  assert.ok(!minimal.includes("map.reader"));
  assert.equal(minimalDoc.querySelector("[data-story-stop]"), null);
  failNotes = true;
  fireEvent.click(screen.getByRole("checkbox", { name: "Community Notes" }));
  await screen.findByRole("button", { name: "Retry notes" });
  failNotes = false;
  await click("Retry notes");
  await waitFor(() => assert.ok(document.querySelector(".paper-note")));
  await click("Back to my route");
  await click(
    "Simulate on trail",
    within(document.querySelector(".map-route-summary")),
  );
  await screen.findByRole("button", {
    name: "Simulate arrival",
  });
  const simulation = JSON.parse(
    localStorage.getItem(trailConfigs.yosemite.storageKey),
  );
  assert.deepEqual(simulation.preferences.interests, [
    "Photography",
    "Waterfalls",
  ]);
  assert.equal(simulation.preferences.duration, "Under 1 hour");
  assert.equal(simulation.preferences.difficulty, "No preference");
  assert.deepEqual(simulation.unlockedDiscoveries, []);
  cleanup();
  localStorage.clear();
  // A pre-picker practice journey only stored the park-style rating.
  localStorage.setItem(
    trailConfigs.joshua.storageKey,
    JSON.stringify({
      preferences: {
        difficulty: "Moderate",
        duration: "1–2 hours",
        theme: "Geology",
      },
    }),
  );
  render(React.createElement(App));
  await screen.findByText("Explore as a guest");
  await click("Practice mode");
  await click("Explore landscape: Joshua Tree");
  await click("Plan a walk");
  assert.equal(screen.getByRole("radio", { name: "Some hills" }).checked, true);
  fireEvent.change(screen.getByLabelText("Walking route"), {target:{value:"joshua"}});
  const barkerFacts = screen.getByRole("complementary", {
    name: "Walking on Barker Dam Loop",
  });
  const footing = within(barkerFacts).getByText('Footing & shade');
  fireEvent.click(footing);
  assert.equal(footing.closest('details').open, true);
  assert.match(barkerFacts.textContent, /granite steps/);
  assert.match(barkerFacts.textContent, /30–45 min/);
  fireEvent.click(screen.getByRole("radio", { name: "Mostly level ground" }));
  await click("Under 1 hour");
  fireEvent.change(screen.getByLabelText("Walking route"), {target: {value: "joshua"}});
  await click("Use this route");
  assert.equal(
    screen.queryByRole("dialog", { name: "Check your trail match" }),
    null,
  );
  assert.equal(
    JSON.parse(localStorage.getItem(trailConfigs.joshua.storageKey)).preferences
      .difficulty,
    "Easy",
  );
  assert.ok(
    recorded.every((req) => req.method === "GET"),
    "preview, comparison, paper and simulation never post account visits or observations",
  );
  cleanup();
  localStorage.clear();
  render(React.createElement(App));
  await screen.findByText("Explore as a guest");
  await click("Practice mode");
  await click("Explore landscape: Yosemite Valley");
  assert.deepEqual(within(screen.getByRole("navigation",{name:"Journey stages"})).getAllByRole("button").map(button=>button.getAttribute("aria-label")), [
    "Explore", "Plan", "Prepare", "Discover", "Living map",
  ]);
  fireEvent.change(screen.getByLabelText("Map area"), {target:{value:"yosemite-mirror-lake"}});
  await waitFor(()=>assert.equal(document.querySelector(".app-shell").dataset.walk,"yosemite-mirror-lake"));
  assert.equal(localStorage.getItem("trailscape-yosemite-mirror-lake-v1"),null);
  fireEvent.change(screen.getByLabelText("Map area"), {target:{value:"yosemite"}});
  await waitFor(()=>assert.equal(document.querySelector(".app-shell").dataset.walk,"yosemite"));
  await click("Along the Way: Lower Fall Footbridge");
  await click("Add to my walk");
  assert.ok(screen.getByRole("button",{name:"Remove Lower Fall Footbridge"}));
  await click("Waterfalls");
  const select = (label, value) => fireEvent.change(screen.getByLabelText(label), {target: {value}});
  select("Top interest", "Waterfalls");
  await click("Photography");
  assert.equal(screen.getByLabelText("Top interest").value, "Waterfalls");
  select("Exact time limit", "55");
  select("Distance limit", "0.75");
  await click("Living map");
  assert.ok(screen.getByRole("button",{name:"Read observations at Lower Fall Footbridge"}));
  await click("Plan");
  assert.ok(screen.getByRole("button",{name:"Remove Lower Fall Footbridge"}));
  assert.equal(screen.getByLabelText("Exact time limit").value, "55");
  assert.equal(screen.getByLabelText("Distance limit").value, "0.75");
  const preview = screen.getByRole("region", {name: "Your matched walk"});
  assert.match(preview.textContent, /Lower Fall Footbridge/);
  assert.ok(Number(preview.textContent.match(/([0-9.]+) mi round trip/)[1]) <= 0.75);
  assert.ok(Number(preview.textContent.match(/About (\d+) min including stops/)[1]) <= 55);
  select("Add a must-see place", "mirror-view");
  assert.ok(within(preview).getByRole("heading", {name: "No walk fits these choices"}));
  assert.ok(screen.getByRole("button", {name: "Use this route"}).disabled);
  await click("Remove Mirror Lake overlook");
  assert.equal(screen.getByLabelText("Exact time limit").value, "55");
  assert.equal(screen.getByLabelText("Top interest").value, "Waterfalls");
  assert.ok(!screen.getByRole("button", {name: "Use this route"}).disabled);
  await click("Use this route");
  await waitFor(() => assert.ok(document.querySelector(".map-route-summary")));
  const tailoredWalk = require("../.qa/guide-tests.cjs").walkById(localStorage.getItem("trailscape-selected-trail"));
  assert.ok(tailoredWalk);
  assert.ok(tailoredWalk.geography.mappedLengthMeters <= 0.75 * 1609.344);
  assert.ok(tailoredWalk.geography.geographicCheckpoints.some(stop => stop.id === "river"));
  const tailoredPrefs = JSON.parse(localStorage.getItem(tailoredWalk.storageKey)).preferences;
  assert.deepEqual([tailoredPrefs.maxMinutes, tailoredPrefs.maxMiles, tailoredPrefs.mustSee, tailoredPrefs.theme],
    [55, 0.75, ["river"], "Waterfalls"]);
  await click("Edit preferences");
  select("Distance limit", "1.5");
  await click("Compare walks in Yosemite Valley");
  const comparison = screen.getByRole("dialog", {name: "Compare your walks"});
  const cards = within(comparison).getAllByRole("article");
  assert.ok(cards.length >= 2 && cards.length <= 3);
  assert.equal(within(comparison).getAllByRole("img", {name: /Mapped route for/}).length, cards.length);
  const other = cards.find(card => card.dataset.current === "false");
  assert.ok(other);
  const otherName = within(other).getByRole("heading", {level: 3}).textContent;
  await click("Use " + otherName, within(other));
  await waitFor(() => assert.equal(screen.queryByRole("dialog", {name: "Compare your walks"}), null));
  await click("Field journey");
  assert.ok(within(screen.getByRole("region", {name: "Your matched walk"})).getByText(otherName));
  await click("Practice mode");
  assert.ok(within(screen.getByRole("region", {name: "Your matched walk"})).getByText(otherName));
  await click("Use this route");
  await waitFor(() => assert.ok(within(document.querySelector(".map-route-summary")).getByRole("heading", {name: otherName})));
  const comparedWalk = require("../.qa/guide-tests.cjs").walkById(localStorage.getItem("trailscape-selected-trail"));
  assert.ok(comparedWalk.checkpoints.some(stop => stop.id === "river"));
  const kept = JSON.parse(localStorage.getItem(comparedWalk.storageKey)).preferences;
  assert.deepEqual([kept.maxMinutes, kept.maxMiles, kept.mustSee, kept.theme], [55, 1.5, ["river"], "Waterfalls"]);
  await click("Edit preferences");
  assert.ok(within(screen.getByRole("region", {name: "Your matched walk"})).getByText(otherName));
  cleanup();
  localStorage.clear();
  render(React.createElement(App));
  await screen.findByText("Explore as a guest");
  await click("Practice mode");
  await click("Explore landscape: Yosemite Valley");
  await click("Plan a walk");
  await click("Birdsong");
  await click("Plants & Trees");
  await click("Nature & Wildlife");
  await click("Loop");
  await click("Quick pauses");
  assert.equal(screen.getByRole("button", {name:"Loop", exact:true}).getAttribute("aria-pressed"), "true");
  const facts = document.querySelector(".walk-match-facts");
  const quickTime = facts.textContent;
  await click("Linger longer");
  assert.notEqual(facts.textContent, quickTime);
  await click("Use this route");
  await waitFor(() => assert.ok(document.querySelector('.explore-page[data-view="route"]')));
  const selectedWalk = require("../.qa/guide-tests.cjs").walkById(document.querySelector(".app-shell").dataset.walk);
  const styledPrefs = JSON.parse(localStorage.getItem(selectedWalk.storageKey)).preferences;
  assert.deepEqual([styledPrefs.routeShape, styledPrefs.stopStyle, styledPrefs.interests], ["loop", "linger", ["Birdsong", "Plants & Trees"]]);
  const styledPlan = makeTrailPlan(selectedWalk, styledPrefs);
  await click("Take This Map With You", within(document.querySelector(".map-route-summary")));
  await waitFor(() => assert.ok(document.querySelector(".paper-cover-summary")));
  assert.ok(document.querySelector(".paper-cover-summary").textContent.includes(`~${styledPlan.totalMinutes} min with pauses`));
  assert.ok(document.querySelector(".paper-interests").textContent.includes("Birdsong"));
  const expectedStops = styledPlan.stops.filter(stop => stop.observations.length);
  const preparedMap = document.querySelector(".paper-route-map");
  const mapFrame = routeFrame(selectedWalk.geography.geographicRoute, 600, 510, 58);
  for (const stop of expectedStops) {
    const badge = preparedMap.querySelector('[data-interest-stop="' + stop.id + '"]');
    const row = document.querySelector('[data-field-stop="' + stop.id + '"]');
    assert.equal(Number(badge.dataset.stop), stop.index + 1);
    assert.deepEqual(badge.dataset.anchor.split(",").map(Number),
      mapFrame.point(selectedWalk.geography.geographicCheckpoints[stop.index].coordinates));
    assert.deepEqual([...badge.querySelectorAll("[data-interest]")].map(el => el.dataset.interest),
      stop.observations.map(o => o.interest));
    for (const cue of stop.observations) {
      const portrait = badge.querySelector(`[data-interest="${cue.interest}"] .species-portrait`);
      const fieldCue = row.querySelector(`[data-observation="${cue.interest}"]`);
      if (cue.species) {
        assert.equal(portrait?.dataset.species, cue.species.id);
        assert.equal(fieldCue.querySelector(".species-portrait")?.dataset.species, cue.species.id);
        const href = encounterUrl(selectedWalk.id, stop.id, cue.species.id);
        assert.equal(portrait.closest("a").getAttribute("href"), href);
        assert.equal(fieldCue.querySelector(".paper-study-link").href, href);
        assert.equal(fieldCue.querySelector(".paper-species-name").textContent, cue.species.name);
        assert.equal(fieldCue.querySelector(".paper-encounter-code").href, href);
        assert.ok(fieldCue.querySelector(".paper-encounter-code path").getAttribute("d").length > 500);
        assert.equal(fieldCue.querySelector("p").textContent, cue.species.cue);
      } else {
        assert.ok(badge.querySelector(`[data-interest="${cue.interest}"] .planner-stamp`));
        assert.equal(fieldCue.textContent, cue.prompt);
      }
    }
    const previous = styledPlan.stops[styledPlan.stops.indexOf(stop) - 1];
    assert.equal(row.querySelector("[data-leg-miles]").dataset.legMiles, (stop.miles - (previous?.miles ?? 0)).toFixed(2));
  }
  assert.ok(expectedStops.some(stop => stop.observations.length === 2), "one marker can carry both chosen interests");
  await click("Save Offline");
  const birdOffline = new JSDOM(await download.text()).window.document;
  assert.equal(birdOffline.querySelectorAll("[data-interest-stop] .planner-stamp, [data-interest-stop] .species-portrait").length,
    expectedStops.reduce((n, stop) => n + stop.observations.length, 0));
  assert.ok(birdOffline.querySelector('.paper-cover-species .species-portrait'));
  const links = doc => [...doc.querySelectorAll(".paper-encounter-code")].map(link => link.getAttribute("href"));
  const embeddedStudies = [...birdOffline.querySelectorAll(".paper-offline-studies article")];
  assert.deepEqual(new Set(embeddedStudies.map(card => card.id)), new Set(expectedStops.flatMap(stop =>
    stop.observations.filter(c => c.species).map(c => "study-" + c.species.id))));
  assert.ok(embeddedStudies.every(card => {
    const media = card.querySelector("audio,img");
    return media.src.startsWith(media.tagName === "AUDIO" ? "data:audio/mpeg;base64," : "data:image/webp;base64,") &&
      card.querySelector("small a[href^=https]");
  }));
  assert.ok(links(birdOffline).every(href => birdOffline.querySelector(href)));
  for (const stop of expectedStops) {
    const row = birdOffline.querySelector(`[data-field-stop="${stop.id}"]`);
    for (const cue of stop.observations.filter(item => item.species)) {
      const fragment = row.querySelector(`[data-observation="${cue.interest}"] .paper-encounter-code`).getAttribute("href");
      const target = birdOffline.querySelector(fragment);
      assert.equal(target.querySelector("p").textContent, cue.species.cue);
      assert.match(target.querySelector("strong").textContent, new RegExp("Stop " + (stop.index + 1) + " · "));
    }
  }
  assert.deepEqual([...birdOffline.querySelectorAll(".paper-encounter-code path")].map(code => code.getAttribute("d")),
    [...document.querySelectorAll(".paper-encounter-code path")].map(code => code.getAttribute("d")),
    "printed codes continue to encode the public stop, even though tapping the downloaded code opens local media");
  assert.equal(birdOffline.querySelectorAll(".paper-cue-list .paper-encounter-code").length,
    expectedStops.reduce((total, stop) => total + stop.observations.filter(cue => cue.species).length, 0));
  assert.equal(birdOffline.querySelectorAll("script,link[rel=stylesheet],iframe").length, 0);
  const failed = expectedStops.flatMap(stop => stop.observations).find(cue => cue.species).species;
  missingStudy = failed.id;
  const oldDownload = download;
  await click("Save Offline");
  await waitFor(() => assert.notEqual(download, oldDownload));
  const partial = new JSDOM(await download.text()).window.document;
  assert.ok(!partial.getElementById("study-" + failed.id));
  assert.ok(partial.querySelector(".paper-screen-only").textContent.includes("species have offline media"));
  const external = links(partial).filter(href => href.startsWith("https:"));
  assert.ok(external.length && external.every(href => href.includes(failed.id)));
  assert.ok(partial.querySelector(".paper-stop-list") && partial.querySelector(".paper-route-map"));
  missingStudy = "";
  fireEvent.click(screen.getByRole("checkbox", {name:"Interest stops"}));
  assert.equal(document.querySelector("[data-interest-stop],[data-observation],.paper-interest-log,.paper-interest-key,.paper-sheets .species-portrait,.paper-encounter-code"), null);
  assert.ok(document.querySelector("[data-story-stop]"), "story clues have their own layer");
  await click("Back to my route");
  await click("Preview walk", within(document.querySelector(".trail-panel")));
  fireEvent.click(screen.getByText("Stops along the way",{exact:true}).closest("summary"));
  assert.deepEqual([...document.querySelectorAll(".place-sequence .chapter-copy strong")].map(node => node.textContent),
    styledPlan.stops.map(stop => stop.name));
  assert.equal(JSON.parse(localStorage.getItem(selectedWalk.storageKey)).unlockedDiscoveries.length, 0);
  console.log(
    "PASS personalization, interest coverage, difficulty mismatches, 2–3 comparison, both map lenses, open place notes, no story spoilers, toggled print/offline delivery, note failure/retry and private simulation preferences.",
  );
}
run()
  .finally(() => {
    cleanup();
    dom.window.close();
  })
  .catch((err) => {
    console.error(err);
    process.exitCode = 1;
  });
