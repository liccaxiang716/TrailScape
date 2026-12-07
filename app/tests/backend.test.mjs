import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { build } from "esbuild";
import { createBackendFixture } from "./backend-fixture.mjs";

await build({ entryPoints: ["server/api.ts"], outfile: ".qa/backend-api.mjs", bundle: true, platform: "neutral", format: "esm", target: "es2022" });
const { handleApi } = await import("../.qa/backend-api.mjs");
const fixture = createBackendFixture();
const { db, bucket } = fixture;
const env = { DB: db, BUCKET: bucket, MODERATOR_EMAIL: "moderator@example.test" };
const origin = "https://trailscape.example";
function request(path, { method = "GET", user = null, body, contentType = "application/json", requestOrigin = origin, headers = {} } = {}) {
  const supplied = new Headers(headers);
  if (user) {
    supplied.set("oai-authenticated-user-id", user);
    supplied.set("oai-authenticated-user-email", `${user}@example.test`);
  }
  if (method !== "GET") {
    if (requestOrigin) supplied.set("origin", requestOrigin);
    supplied.set("content-type", contentType);
  }
  return new Request(`${origin}${path}`, { method, headers: supplied, ...(body === undefined ? {} : { body: contentType === "application/json" && typeof body !== "string" ? JSON.stringify(body) : body }) });
}
async function call(path, options = {}, expected = 200) {
  const response = await handleApi(request(path, options), env);
  const body = await response.json();
  assert.equal(response.status, expected, `${options.method || "GET"} ${path}: ${JSON.stringify(body)}`);
  return body;
}
const yosemite = JSON.parse(readFileSync("public/geodata/yosemite-route-source.json", "utf8"));
const barkerStops = JSON.parse(readFileSync("src/joshuaStops.json", "utf8"));
const barkerRoute = JSON.parse(readFileSync("src/joshuaRoute.json", "utf8"));
function location(checkpointId, coordinates, extra = {}) {
  return { checkpointId, latitude: coordinates[1], longitude: coordinates[0], accuracy: 5, timestamp: Date.now(), ...extra };
}
const notesPath = "/api/trails/yosemite/checkpoints/meadow/notes";
let cases = 0;
async function test(name, run) { await run(); cases += 1; console.log(`PASS ${name}`); }

try {
  await test("anonymous public reads, health and storage failure", async () => {
    assert.deepEqual(await call("/api/session"), { user: null });
    assert.deepEqual(await call(notesPath), { notes: [], nextCursor: null });
    assert.deepEqual(await call("/api/health"), { ok: true, storage: "ready" });
    const unavailable = await handleApi(request("/api/health"), { DB: db });
    assert.equal(unavailable.status, 503);
    assert.equal((await unavailable.json()).error.code, "storage_unavailable");
    await call("/api/journeys/yosemite", {}, 401);
    await call(notesPath, { method: "POST", body: {} }, 401);
    await call("/api/journeys/yosemite", { headers: { "oai-authenticated-user-id": "partial-identity" } }, 401);
  });
  await test("alternate routes retain their own visits and shared physical places retain public notes", async () => {
    const walks = JSON.parse(readFileSync("src/planning/walks.json","utf8"));
    for (const walk of walks) {
      const stop = walk.stops[0], path = "/api/journeys/" + walk.id;
      await call(path + "/check-in", {method:"POST",user:"walker",body:location(stop.id,[0,0])},403);
      const saved = await call(path + "/check-in",{method:"POST",user:"walker",body:location(stop.id,walk.coordinates[stop.vertex])});
      assert.deepEqual(saved.state.unlockedDiscoveries,[stop.id]);
      assert.deepEqual((await call("/api/journeys/"+walk.park,{user:"walker"})).state.unlockedDiscoveries,[]);
    }
    const full = walks.find(w=>w.id==="yosemite-vernal-fall");
    const stop = full.stops.find(s=>s.id==="footbridge");
    const base = "/api/trails/yosemite-vernal-footbridge/checkpoints/footbridge/notes";
    const extended = "/api/trails/yosemite-vernal-fall/checkpoints/footbridge/notes";
    const body={type:"My reflection…",text:"Water drops near the bridge.",idempotencyKey:"walker-bridge-unique-key"};
    await call(extended,{method:"POST",user:"walker",body},403);
    await call("/api/journeys/"+full.id+"/check-in",{method:"POST",user:"walker",body:location(stop.id,full.coordinates[stop.vertex])});
    await call(extended,{method:"POST",user:"walker",body},201);
    assert.equal((await call(base)).notes[0].text,body.text);
    assert.equal((await call(extended)).notes.length,1);
  });
  await test("field chapters require a saved visit by this reader on this walk", async () => {
    const path = "/api/trails/yosemite/checkpoints/meadow/story";
    const reader = { user: "field-reader" };
    await call(path, {}, 401);
    await call(path, reader, 403);
    await call("/api/trails/yosemite/checkpoints/missing/story", reader, 404);
    const stop = yosemite.discoveryStops.find(stop => stop.id === "meadow");
    await call("/api/journeys/yosemite/check-in", { ...reader, method:"POST", body:location(stop.id, stop.coordinate) });
    const chapter = await call(path, reader);
    assert.match(chapter.text, /holes?/);
    assert.match(chapter.source.url, /nps\.gov/);
    await call(path, { user: "reader-without-visit" }, 403);
    await call("/api/trails/yosemite/checkpoints/river/story", reader, 403);
    assert.deepEqual(await call(path, reader), chapter);
  });
  await test("profile ownership, display validation and no email exposure", async () => {
    const profile = await call("/api/profile", { method: "PATCH", user: "alice", body: { displayName: "Alice on the trail" } });
    assert.equal(profile.user.displayName, "Alice on the trail");
    assert.equal(JSON.stringify(profile).includes("@"), false);
    await call("/api/profile", { method: "PATCH", user: "alice", body: { displayName: "ab" } }, 400);
    await call("/api/profile", { method: "PATCH", user: "alice", body: { displayName: "Valid" }, requestOrigin: "https://evil.example" }, 403);
    await call("/api/profile", { method: "PATCH", user: "alice", body: { displayName: "Valid" }, requestOrigin: null }, 403);
    await call("/api/profile", { method: "PATCH", user: "alice", body: "{oops" }, 400);
    await call("/api/profile", { method: "PATCH", user: "alice", body: "x", contentType: "text/plain" }, 415);
    const session = await call("/api/session", { user: "alice" });
    assert.equal(session.user.isModerator, false);
    assert.equal((await call("/api/session", { user: "moderator" })).user.isModerator, true);
  });
  await test("initial private journey, validation and optimistic concurrency", async () => {
    let journey = await call("/api/journeys/yosemite", { user: "alice" });
    assert.equal(journey.version, 0);
    const state = { ...journey.state, routeSaved: true, unlockedDiscoveries: ["meadow"], userContributions: [{ username: "fake" }] };
    const forged = { ...state, collectedFragments: ["meadow"] };
    await call("/api/journeys/yosemite", { method: "PUT", user: "alice", body: { version: 0, state: forged } }, 403);
    const saved = await call("/api/journeys/yosemite", { method: "PUT", user: "alice", body: { version: 0, state } });
    assert.equal(saved.version, 1);
    assert.deepEqual(saved.state.unlockedDiscoveries, []);
    assert.deepEqual(saved.state.userContributions, []);
    const stale = await call("/api/journeys/yosemite", { method: "PUT", user: "alice", body: { version: 0, state } }, 409);
    assert.equal(stale.current.version, 1);
    const parallel = await Promise.all([
      handleApi(request("/api/journeys/yosemite", { method: "PUT", user: "alice", body: { version: 1, state } }), env),
      handleApi(request("/api/journeys/yosemite", { method: "PUT", user: "alice", body: { version: 1, state: { ...state, reflection: "Other device" } } }), env),
    ]);
    assert.deepEqual(parallel.map((response) => response.status).sort(), [200, 409]);
    assert.equal((await call("/api/journeys/yosemite", { user: "bob" })).version, 0);
    journey = await call("/api/journeys/yosemite", { user: "alice" });
    await call("/api/journeys/yosemite", { method: "PUT", user: "alice", body: { version: journey.version, state: { ...journey.state, reflection: "x".repeat(601) } } }, 400);
    await call("/api/journeys/yosemite", { method: "PUT", user: "alice", body: { version: journey.version, state: { ...journey.state, preferences: { ...journey.state.preferences, theme: "anything" } } } }, 400);
  });
  await test("multiple discovery interests survive a signed-in round trip and invalid lists are rejected", async () => {
    const path = "/api/journeys/joshua";
    const owner = {user:"interest-hiker"};
    const start = await call(path,owner);
    assert.equal(start.state.preferences.difficulty, "No preference");
    const prefs = {difficulty:"Moderate",duration:"2–4 hours",theme:"Photography",interests:["Photography","Geology"],acceptedSubstitution:true};
    await call(path,{...owner,method:"PUT",body:{version:start.version,state:{...start.state,preferences:prefs}}});
    const stored = await call(path,owner);
    assert.deepEqual(stored.state.preferences,prefs);
    for(const invalid of [[],["Photography","Photography"],["Geology"],["Photography","Unknown"],["Photography","Waterfalls","Geology","Local Stories"]]) {
      await call(path,{...owner,method:"PUT",body:{version:stored.version,state:{...stored.state,preferences:{...prefs,interests:invalid}}}},400);
    }
    const undecided = {...prefs, difficulty:"No preference", acceptedSubstitution:false};
    await call(path,{...owner,method:"PUT",body:{version:stored.version,state:{...stored.state,preferences:undecided}}});
    const reopened = await call(path,owner);
    assert.deepEqual(reopened.state.preferences,undecided);
    await call(path,{...owner,method:"PUT",body:{version:reopened.version,state:{...reopened.state,preferences:{...prefs,difficulty:"unknown rating"}}}},400);
  });
  await test("geofence, freshness, accuracy and no stored raw coordinates", async () => {
    const cp = yosemite.discoveryStops[0];
    const path = "/api/journeys/yosemite/check-in";
    await call(path, { method: "POST", user: "alice", body: location(cp.id, cp.coordinate, { accuracy: 61 }) }, 403);
    await call(path, { method: "POST", user: "alice", body: location(cp.id, cp.coordinate, { timestamp: Date.now() - 121_000 }) }, 403);
    await call(path, { method: "POST", user: "alice", body: location(cp.id, cp.coordinate, { timestamp: Date.now() + 31_000 }) }, 403);
    await call(path, { method: "POST", user: "alice", body: location(cp.id, [0, 0]) }, 403);
    await call(path, { method: "POST", user: "alice", body: { checkpointId: cp.id, simulated: true } }, 400);
    await call(path, { method: "POST", user: "alice", body: location(cp.id, cp.coordinate, { simulated: true }) }, 400);
    const checked = await call(path, { method: "POST", user: "alice", body: location(cp.id, cp.coordinate) });
    assert.equal(checked.visit.method, "device-location");
    assert.deepEqual(checked.state.unlockedDiscoveries, [cp.id]);
    assert.equal(checked.visit.distanceMeters, 0);
    const row = await db.prepare("SELECT * FROM visits WHERE user_id = 'alice'").first();
    assert.equal(Object.hasOwn(row, "latitude"), false);
    assert.equal(Object.hasOwn(row, "longitude"), false);
    assert.equal(JSON.stringify(row).includes(String(cp.coordinate[0])), false);
    await call("/api/journeys/joshua/check-in", { method: "POST", user: "alice", body: location("boulders", barkerStops[0].coordinate) });
    assert.deepEqual((await call("/api/journeys/yosemite", { user: "alice" })).state.unlockedDiscoveries, ["meadow"]);
    assert.deepEqual((await call("/api/journeys/joshua", { user: "alice" })).state.unlockedDiscoveries, ["boulders"]);
  });
  let createdNote;
  let mediaId;
  await test("private media, type validation, bounds and ownership", async () => {
    const png = Uint8Array.from(Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/lX0AAAAASUVORK5CYII=", "base64"));
    await call("/api/media", { method: "POST", user: "alice", body: new Uint8Array(350 * 1024 + 1), contentType: "image/png" }, 413);
    await call("/api/media", { method: "POST", user: "alice", body: new TextEncoder().encode("<svg></svg>"), contentType: "image/svg+xml" }, 415);
    await call("/api/media", { method: "POST", user: "alice", body: png, contentType: "image/jpeg" }, 415);
    mediaId = (await call("/api/media", { method: "POST", user: "alice", body: png, contentType: "image/png" }, 201)).mediaId;
    assert.equal((await handleApi(request(`/api/media/${mediaId}`, { user: "alice" }), env)).status, 200);
    await call(`/api/media/${mediaId}`, {}, 404);
    await call(`/api/media/${mediaId}`, { user: "bob" }, 404);
  });
  await test("verified contribution, idempotency and public cross-user read", async () => {
    const body = { idempotencyKey: "observation-alice-one", type: "I noticed…", text: "A quiet place among the trees.", mediaId };
    await call(notesPath, { method: "POST", user: "bob", body }, 403);
    createdNote = (await call(notesPath, { method: "POST", user: "alice", body }, 201)).note;
    assert.equal(createdNote.username, "Alice on the trail");
    assert.equal(createdNote.verifiedLocation, true);
    assert.equal(createdNote.isMine, true);
    assert.equal(createdNote.optionalImage, `/api/media/${mediaId}`);
    assert.equal((await call(notesPath, { method: "POST", user: "alice", body })).note.id, createdNote.id);
    await call(notesPath, { method: "POST", user: "alice", body: { ...body, text: "Changed" } }, 409);
    const publicList = await call(notesPath);
    assert.equal(publicList.notes[0].id, createdNote.id);
    assert.equal(publicList.notes[0].isMine, false);
    assert.equal(JSON.stringify(publicList).includes("@example"), false);
    assert.equal((await handleApi(request(`/api/media/${mediaId}`), env)).status, 200);
    await call(`/api/notes/${createdNote.id}`, { method: "DELETE", user: "bob" }, 403);
  });
  await test("bounded pagination, note rate limit and retry safety", async () => {
    for (let i = 0; i < 4; i += 1) {
      await call(notesPath, { method: "POST", user: "alice", body: { idempotencyKey: `alice-note-extra-${i}`, type: "My reflection…", text: `Observation ${i}` } }, 201);
    }
    await call(notesPath, { method: "POST", user: "alice", body: { idempotencyKey: "alice-note-sixth", type: "I noticed…", text: "Too many" } }, 429);
    // Simulate the aligned rate bucket rolling over: the atomic rolling-window
    // insert guard must still reject a sixth observation within sixty seconds.
    await db.prepare("UPDATE rate_limits SET window_start = window_start - 1 WHERE user_id = 'alice' AND action = 'notes'").run();
    await call(notesPath, { method: "POST", user: "alice", body: { idempotencyKey: "alice-boundary-sixth", type: "I noticed…", text: "Still too many" } }, 429);
    const first = await call(`${notesPath}?limit=2`);
    assert.equal(first.notes.length, 2);
    assert.ok(first.nextCursor);
    const second = await call(`${notesPath}?limit=2&cursor=${first.nextCursor}`);
    assert.equal(second.notes.length, 2);
    assert.equal(first.notes.some((note) => second.notes.some((other) => other.id === note.id)), false);
    const third = await call(`${notesPath}?limit=2&cursor=${second.nextCursor}`);
    assert.equal(third.notes.length, 1);
    assert.equal(third.nextCursor, null);
    await call(`${notesPath}?limit=1000`, {}, 400);
    await call(`${notesPath}?cursor=broken`, {}, 400);
  });
  await test("report deduplication and moderator-only visibility controls", async () => {
    await call(`/api/notes/${createdNote.id}/report`, { method: "POST", user: "bob", body: { reason: "Please review this observation." } });
    await call(`/api/notes/${createdNote.id}/report`, { method: "POST", user: "bob", body: { reason: "Same report" } });
    await call("/api/moderation/reports", { user: "alice" }, 403);
    const reports = await call("/api/moderation/reports", { user: "moderator" });
    assert.equal(reports.reports.length, 1);
    assert.equal(reports.reports[0].noteId, createdNote.id);
    assert.equal(JSON.stringify(reports).includes("@"), false);
    await call(`/api/moderation/notes/${createdNote.id}`, { method: "POST", user: "bob", body: { action: "hide" } }, 403);
    await call(`/api/moderation/notes/${createdNote.id}`, { method: "POST", user: "moderator", body: { action: "hide" } });
    assert.equal((await call(notesPath)).notes.some((note) => note.id === createdNote.id), false);
    await call(`/api/media/${mediaId}`, {}, 404);
    await call(`/api/moderation/notes/${createdNote.id}`, { method: "POST", user: "moderator", body: { action: "restore" } });
    assert.equal((await handleApi(request(`/api/media/${mediaId}`), env)).status, 200);
  });
  await test("finish requires five collected discoveries and fresh trailhead arrival", async () => {
    await call("/api/journeys/yosemite/check-in", { method: "POST", user: "alice", body: location("finish", yosemite.startCoordinate) }, 403);
    for (const cp of yosemite.discoveryStops.slice(1)) await call("/api/journeys/yosemite/check-in", { method: "POST", user: "alice", body: location(cp.id, cp.coordinate) });
    let journey = await call("/api/journeys/yosemite", { user: "alice" });
    await call("/api/journeys/yosemite", { method: "PUT", user: "alice", body: { version: journey.version, state: { ...journey.state, routeFinished: true } } }, 403);
    journey = await call("/api/journeys/yosemite", { method: "PUT", user: "alice", body: { version: journey.version, state: { ...journey.state, collectedFragments: yosemite.discoveryStops.map((cp) => cp.id) } } });
    await call("/api/journeys/yosemite", { method: "PUT", user: "alice", body: { version: journey.version, state: { ...journey.state, routeFinished: true } } }, 403);
    journey = await call("/api/journeys/yosemite/check-in", { method: "POST", user: "alice", body: location("finish", yosemite.startCoordinate) });
    const finished = await call("/api/journeys/yosemite", { method: "PUT", user: "alice", body: { version: journey.version, state: { ...journey.state, routeFinished: true } } });
    assert.equal(finished.state.routeFinished, true);
    const list = await call("/api/journeys", { user: "alice" });
    assert.deepEqual(list.journeys.map((item) => item.trailId).sort(), ["joshua", "yosemite"]);
    assert.equal((await call("/api/journeys", { user: "bob" })).journeys.length, 0);
  });
  await test("reset clears visits, preserves public notes and invalidates stale writes", async () => {
    const before = await call("/api/journeys/yosemite", { user: "alice" });
    const reset = await call("/api/journeys/yosemite", { method: "DELETE", user: "alice" });
    assert.equal(reset.version, before.version + 1);
    assert.deepEqual(reset.state.unlockedDiscoveries, []);
    assert.deepEqual(reset.state.collectedFragments, []);
    assert.equal(reset.state.routeFinished, false);
    assert.ok((await call(notesPath)).notes.some((note) => note.id === createdNote.id));
    await call("/api/journeys/yosemite", { method: "PUT", user: "alice", body: { version: before.version, state: reset.state } }, 409);
    assert.deepEqual((await call("/api/journeys/joshua", { user: "alice" })).state.unlockedDiscoveries, ["boulders"]);
    await call(`/api/notes/${createdNote.id}`, { method: "DELETE", user: "alice" });
    assert.equal((await call(notesPath)).notes.some((note) => note.id === createdNote.id), false);
    await call(`/api/media/${mediaId}`, {}, 404);
  });
  await test("finish and reset race cannot preserve stale completion or increment twice", async () => {
    for (const cp of yosemite.discoveryStops) await call("/api/journeys/yosemite/check-in", { method: "POST", user: "racer", body: location(cp.id, cp.coordinate) });
    let journey = await call("/api/journeys/yosemite", { user: "racer" });
    journey = await call("/api/journeys/yosemite", { method: "PUT", user: "racer", body: { version: journey.version, state: { ...journey.state, collectedFragments: yosemite.discoveryStops.map((cp) => cp.id) } } });
    let resetVersion = null;
    const racingDB = {
      prepare: db.prepare,
      async batch(statements) {
        if (statements.some((statement) => statement.sql.includes("INSERT INTO visits") && statement.bindings[2] === "finish")) {
          const reset = await call("/api/journeys/yosemite", { method: "DELETE", user: "racer" });
          resetVersion = reset.version;
        }
        return db.batch(statements);
      },
    };
    const rejected = await handleApi(request("/api/journeys/yosemite/check-in", { method: "POST", user: "racer", body: location("finish", yosemite.startCoordinate) }), { ...env, DB: racingDB });
    assert.equal(rejected.status, 409);
    const current = (await rejected.json()).current;
    assert.equal(current.version, resetVersion);
    assert.equal(current.state.routeFinished, false);
    assert.deepEqual(current.state.unlockedDiscoveries, []);
    assert.equal((await db.prepare("SELECT COUNT(*) AS count FROM visits WHERE user_id = 'racer'").first()).count, 0);
  });
  await test("media quota remains atomic when two uploads race for the final slot", async () => {
    await call("/api/profile", { method: "PATCH", user: "photographer", body: { displayName: "Photographer" } });
    const now = new Date().toISOString();
    for (let index = 0; index < 49; index += 1) {
      await db.prepare("INSERT INTO media (id, owner_id, object_key, content_type, byte_size, status, created_at) VALUES (?, 'photographer', ?, 'image/png', 100, 'ready', ?)")
        .bind(`quota-photo-${index}`, `quota-key-${index}`, now).run();
    }
    const png = Uint8Array.from(Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/lX0AAAAASUVORK5CYII=", "base64"));
    const results = await Promise.all([1, 2].map(() => handleApi(request("/api/media", { method: "POST", user: "photographer", body: png, contentType: "image/png" }), env)));
    assert.deepEqual(results.map((response) => response.status).sort(), [201, 429]);
    assert.equal((await db.prepare("SELECT COUNT(*) AS count FROM media WHERE owner_id = 'photographer'").first()).count, 50);
  });
  await test("saved custom routes retain combined requirements and unlock stories only at their own stops", async () => {
    const owner = {user: "tailored-hiker"};
    const id = "yosemite~river~";
    const path = "/api/journeys/" + id;
    const notes = "/api/trails/" + id + "/checkpoints/river/notes";
    const originalNotes = "/api/trails/yosemite/checkpoints/river/notes";
    const initial = await call(path, owner);
    const prefs = {...initial.state.preferences, tailored: true, maxMinutes: 60, maxMiles: 1,
      mustSee: ["river"], theme: "Waterfalls", interests: ["Waterfalls", "Birdsong", "Plants & Trees"],
      routeShape: "out-and-back", stopStyle: "linger"};
    const write = (state, version) => ({...owner, method: "PUT", body: {state, version}});
    let saved = await call(path, write({...initial.state, preferences: prefs, routeSaved: true}, initial.version));
    assert.deepEqual((await call(path, owner)).state.preferences, prefs);
    for (const invalid of [{maxMiles: -1}, {mustSee: ["mirror-lake"]}, {routeShape:"unmapped"}, {stopStyle:"unsupported"}]) {
      await call(path, write({...saved.state, preferences: {...prefs, ...invalid}}, saved.version), 400);
    }
    assert.deepEqual((await call(notes)).notes, (await call(originalNotes)).notes);
    const body = {type: "I noticed…", text: "A view of the creek from the footbridge.", idempotencyKey: "tailored-river-unique-key"};
    await call(notes, {...owner, method: "POST", body}, 403);
    await call(path, write({...saved.state, collectedFragments: ["river"]}, saved.version), 403);
    await call(path + "/check-in", {...owner, method: "POST", body: location("river", [0, 0])}, 403);
    const pin = yosemite.discoveryStops.find(stop => stop.id === "river");
    saved = await call(path + "/check-in", {...owner, method: "POST", body: location(pin.id, pin.coordinate)});
    assert.deepEqual(saved.state.unlockedDiscoveries, ["river"]);
    saved = await call(path, write({...saved.state, collectedFragments: ["river"]}, saved.version));
    assert.deepEqual(saved.state.collectedFragments, ["river"]);
    assert.deepEqual((await call("/api/journeys/yosemite", owner)).state.unlockedDiscoveries, []);
    const note = (await call(notes, {...owner, method: "POST", body}, 201)).note;
    assert.ok((await call(originalNotes)).notes.some(item => item.id === note.id));
    const reopened = (await call("/api/journeys", owner)).journeys.find(entry => entry.trailId === id);
    assert.deepEqual(reopened.state.preferences, prefs);
    assert.deepEqual(reopened.state.collectedFragments, ["river"]);
  });
  await test("SQL/schema failures remain structured JSON errors", async () => {
    const failingEnv = { DB: { prepare() { throw new Error("database unavailable"); } }, BUCKET: bucket };
    const failed = await handleApi(request(notesPath), failingEnv);
    assert.equal(failed.status, 503);
    assert.equal((await failed.json()).error.code, "storage_error");
    await call("/api/trails/constructor/checkpoints/meadow/notes", {}, 404);
  });
  console.log(`\n${cases} backend integration cases passed against real SQLite.`);
} finally {
  fixture.close();
}
