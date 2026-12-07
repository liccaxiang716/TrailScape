const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const esbuild = require("esbuild");
const React = require("react");
const { renderToStaticMarkup } = require("react-dom/server");
const { JSDOM } = require("jsdom");

(async () => {
  await esbuild.build({
    stdin: { contents: `
      export { PocketEncounter } from "./src/components/FieldEncounter";
      export { assetUrl, appPath } from "./src/siteLocation";
      export { encounterUrl } from "./src/planning/encounterLink";
      export { encounterFromCode, placeEntry } from "./src/planning/fieldEncounter";
      export { fieldSpeciesAt } from "./src/planning/fieldSpecies";
      export { walksInPark } from "./src/planning/walkCatalog";
      export { speciesMedia } from "./src/planning/speciesMedia";`, resolveDir:process.cwd() },
    outfile:".qa/encounter-links.cjs", bundle:true, platform:"node", format:"cjs", jsx:"automatic",
    external:["react","react/jsx-runtime","react-dom"], loader:{".css":"empty"},
  });
  const { PocketEncounter, assetUrl, appPath, encounterUrl, encounterFromCode, placeEntry, fieldSpeciesAt, walksInPark, speciesMedia } = require("../.qa/encounter-links.cjs");
  const covered = new Set();
  for (const park of ["yosemite","joshua"]) {
    for (const walk of walksInPark(park)) {
      for (const stop of walk.checkpoints) {
        for (const interest of ["Birdsong","Plants & Trees"]) {
          const species = fieldSpeciesAt(park, stop.id, interest);
          if (!species) continue;
          const link = new URL(encounterUrl(park,stop.id,species.id));
          const code = link.searchParams.get("e");
          const entry = encounterFromCode(code);
          assert.equal(entry.stopId, stop.id);
          assert.equal(entry.park, park);
          assert.equal(entry.species.id, species.id);
          const root = new JSDOM(renderToStaticMarkup(React.createElement(PocketEncounter,{ code }))).window.document;
          assert.equal(root.querySelector("h1").textContent, species.name);
          const media = speciesMedia[species.id];
          const el = root.querySelector(interest === "Birdsong" ? "audio" : "img");
          assert.equal(el.getAttribute("src"), media.src);
          assert.ok(!root.querySelector("audio[autoplay]"), "scanning a guide never starts audio automatically");
          assert.ok(root.querySelector(".field-study-lead"), "public stop has a pre-visit clue");
          assert.equal(root.querySelector(".field-study-credits a").getAttribute("href"),media.sourceUrl);
          const place = placeEntry(new URL(root.querySelector(".field-study-maplink").getAttribute("href"),link).searchParams);
          assert.equal(place.stopId, stop.id);
          assert.match(place.walkId,new RegExp("^" + park));
          const file = path.join("public",media.src);
          assert.ok(fs.statSync(file).size > 2000, "actual licensed recording or photo is bundled");
          covered.add(species.id);
        }
      }
    }
  }
  assert.equal(covered.size, 12);

  // A printed GitHub field guide must reopen on the project subpath, including
  // its real recording and route link, even when the rest of the app is closed.
  const pages = "https://liccaxiang716.github.io/TrailScape/";
  const backend = "https://trailscape-living-atlas-licca.patientgoose2.chatgpt.site";
  global.window = new JSDOM("", {url:pages}).window;
  try {
    assert.equal(appPath(), "/TrailScape/");
    const url = new URL(encounterUrl("yosemite","wildlife","stellers-jay"));
    assert.equal(url.origin + url.pathname, pages);
    const code = url.searchParams.get("e");
    const html = renderToStaticMarkup(React.createElement(PocketEncounter, {code}));
    const view = new JSDOM(html, {url:url.href}).window.document;
    assert.equal(view.querySelector("audio").getAttribute("src"), "https://liccaxiang716.github.io/TrailScape/encounters/stellers-jay.mp3");
    assert.equal(view.querySelector(".encounter-wordmark").href, pages);
    const back = new URL(view.querySelector(".field-study-maplink").href);
    assert.equal(back.origin + back.pathname, pages);
    assert.equal(placeEntry(back.searchParams).stopId, "wildlife");
    assert.equal(assetUrl("/terrain/yosemite.bin"), "https://liccaxiang716.github.io/TrailScape/terrain/yosemite.bin");
    assert.equal(assetUrl("/api/media/photo-id"), backend + "/api/media/photo-id");
    const gpx = "data:application/gpx+xml,custom-track";
    assert.equal(assetUrl(gpx), gpx);
  } finally {
    global.window.close();
    delete global.window;
  }
  for (const bad of ["","j.wildlife.stellers-jay","y.wildlife.gambels-quail","y.__proto__.unknown","x.wildlife.stellers-jay","y.wildlife.stellers-jay.extra"]) {
    assert.equal(encounterFromCode(bad),undefined);
    assert.match(renderToStaticMarkup(React.createElement(PocketEncounter,{code:bad})),/Field stop unavailable/);
  }
  assert.equal(placeEntry(new URLSearchParams({view:"landscape",walk:"joshua",stop:"wildlife"})),undefined);
  console.log("PASS printed encounter links resolve to the correct species, stop, media, story clue and mapped place across both parks; all 12 reference assets are bundled, and invalid combinations are rejected.");
})().catch(e=>{console.error(e);process.exitCode=1;});
