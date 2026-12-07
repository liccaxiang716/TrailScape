import assert from "node:assert/strict";
import { afterEach, test } from "node:test";
import { JSDOM } from "jsdom";
import { act, StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { renderToStaticMarkup } from "react-dom/server";
import type { Root } from "react-dom/client";
import { PlatformProvider, usePlatform } from "../src/platform/PlatformProvider";
import { useJourney } from "../src/platform/useJourney";
import { useCommunity } from "../src/platform/useCommunity";
import { AccountPanel } from "../src/platform/AccountPanel";
import { PlatformStatus } from "../src/platform/PlatformStatus";
import { initialState } from "../src/data";
import type { SavedState } from "../src/data";
import { trailConfigs } from "../src/trailCatalog";
import type { ActiveTrailId } from "../src/trailCatalog";
import type { JourneyRecord, PlatformUser } from "../src/platform/api";

const dom = new JSDOM("<!doctype html><html><body></body></html>", { url: "https://trailscape.example/" });
Object.assign(globalThis, { window: dom.window, document: dom.window.document, localStorage: dom.window.localStorage, IS_REACT_ACT_ENVIRONMENT: true });
Object.defineProperty(globalThis, "navigator", { value: dom.window.navigator, configurable: true });

type Call = { path: string; method: string; body: any; options: RequestInit };
type Handler = (call: Call) => Response | Promise<Response>;
const userA: PlatformUser = { id: "account-A", displayName: "River walker", isModerator: false };
const userB: PlatformUser = { id: "account-B", displayName: "Desert walker", isModerator: false };
const calls: Call[] = [];
let handler: Handler;
let root: Root | null = null;
let container: HTMLElement;
let current: { journey: ReturnType<typeof useJourney>; community: ReturnType<typeof useCommunity>; session: ReturnType<typeof usePlatform> };

function state(patch: Partial<SavedState> = {}): SavedState {
  return { ...structuredClone(initialState), ...patch };
}
function record(patch: Partial<SavedState> = {}, version = 0): JourneyRecord {
  return { state: state(patch), version, updatedAt: version ? "2026-11-11T12:00:00.000Z" : null };
}
function json(value: unknown, status = 200) { return new Response(JSON.stringify(value), { status, headers: { "Content-Type": "application/json" } }); }
function deferred<T>() {
  let resolve!: (value: T) => void;
  let reject!: (cause: unknown) => void;
  const promise = new Promise<T>((a, b) => { resolve = a; reject = b; });
  return { promise, resolve, reject };
}
globalThis.fetch = ((input: string | URL | Request, options: RequestInit = {}) => {
  const call: Call = { path: String(input), method: options.method || "GET", body: typeof options.body === "string" ? JSON.parse(options.body) : options.body, options };
  calls.push(call);
  const response = Promise.resolve().then(() => handler(call));
  if (!options.signal) return response;
  return new Promise<Response>((resolve, reject) => {
    const abort = () => reject(new DOMException("The request was aborted", "AbortError"));
    if (options.signal!.aborted) { abort(); return; }
    options.signal!.addEventListener("abort", abort, { once: true });
    response.then((result) => { options.signal!.removeEventListener("abort", abort); resolve(result); }, (error) => { options.signal!.removeEventListener("abort", abort); reject(error); });
  });
}) as typeof fetch;

function Harness({ trail, practice, checkpoint, account }: { trail: ActiveTrailId; practice: boolean; checkpoint: string | null; account?: boolean }) {
  current = { session: usePlatform(), journey: useJourney(trailConfigs[trail], practice), community: useCommunity(trail, checkpoint) };
  return account ? <AccountPanel /> : null;
}
async function render({ trail = "yosemite", practice = false, checkpoint = null, strict = false, account = false }: { trail?: ActiveTrailId; practice?: boolean; checkpoint?: string | null; strict?: boolean; account?: boolean } = {}) {
  if (!root) {
    container = document.createElement("div");
    document.body.append(container);
    root = createRoot(container);
  }
  const child = <PlatformProvider><Harness trail={trail} practice={practice} checkpoint={checkpoint} account={account} /></PlatformProvider>;
  await act(async () => { root!.render(strict ? <StrictMode>{child}</StrictMode> : child); });
}
async function run<T>(operation: () => T | Promise<T>): Promise<T> {
  let result!: T;
  await act(async () => { result = await operation(); });
  return result;
}
async function settle() { await act(async () => { await new Promise((resolve) => setTimeout(resolve, 0)); }); }
function writes() { return calls.filter((call) => call.method !== "GET"); }
function setup(next: Handler) { calls.length = 0; localStorage.clear(); handler = next; }
afterEach(async () => {
  if (root) await act(async () => root!.unmount());
  root = null;
  document.body.innerHTML = "";
});

test("session service failures are visible errors, while signed-out planning is an editable guest journey", async () => {
  setup(() => new Response("<!doctype html>preview only", { headers: { "Content-Type": "text/html" } }));
  await render({ account: true });
  assert.equal(current.session.status, "error");
  assert.equal(current.journey.status, "error");
  assert.equal(current.journey.canEdit, false);
  assert.match(current.journey.error!, /account service/i);
  assert.equal(await run(() => current.journey.flush()), true, "unavailable service must still allow switching into practice");
  handler = () => json({ user: null });
  await run(() => current.session.retry());
  assert.equal(current.journey.status, "guest");
  await run(() => current.journey.setSaved((saved) => ({ ...saved, routeSaved: true, reflection: "Guest plan" })));
  assert.equal(current.journey.saved.reflection, "Guest plan");
  assert.equal(current.journey.status, "guest");
  assert.equal(await run(() => current.journey.flush()), true);
  assert.equal(writes().length, 0);
  const signup = container.querySelector<HTMLAnchorElement>('a[href="/signin-with-chatgpt?return_to=/"]');
  assert.equal(signup?.target, "_top");
  assert.ok(calls.every((call) => call.path.startsWith("/api/")), "auth endpoints are navigation anchors only");
});

test("fresh account readiness does not claim a journey has already been saved", () => {
  const fresh = renderToStaticMarkup(<PlatformStatus status="saved" error={null} updatedAt={null} />);
  assert.match(fresh, /No saved journey yet/);
  assert.doesNotMatch(fresh, /Journey saved to your account/);
  const saved = renderToStaticMarkup(<PlatformStatus status="saved" error={null} updatedAt="2026-11-11T12:00:00Z" />);
  assert.match(saved, /Journey saved to your account/);
});

test("server load, concurrent personal edits, explicit flush, and check-in all share one revision queue", async () => {
  let cloud = record({}, 4);
  const firstWrite = deferred<Response>();
  let putCount = 0;
  setup((call) => {
    if (call.path === "/api/session") return json({ user: userA });
    if (call.method === "GET") return json(cloud);
    if (call.method === "PUT") {
      putCount += 1;
      assert.equal(call.body.version, cloud.version);
      cloud = { state: call.body.state, version: cloud.version + 1, updatedAt: "2026-11-11T12:00:00Z" };
      return putCount === 1 ? firstWrite.promise : json(cloud);
    }
    if (call.path.endsWith("/check-in")) {
      cloud = { ...cloud, state: { ...cloud.state, unlockedDiscoveries: ["meadow"] }, version: cloud.version + 1 };
      return json(cloud);
    }
    throw new Error(`Unexpected ${call.method} ${call.path}`);
  });
  await render({ strict: true });
  assert.equal(current.journey.status, "saved");
  await run(() => current.journey.setSaved((saved) => ({ ...saved, reflection: "first" })));
  let flushing!: Promise<boolean>;
  await run(() => { flushing = current.journey.flush(); });
  await settle();
  assert.equal(putCount, 1);
  await run(() => current.journey.setSaved((saved) => ({ ...saved, reflection: "second", unlockedDiscoveries: ["granite"], routeFinished: true })));
  assert.deepEqual(current.journey.saved.unlockedDiscoveries, [], "setSaved cannot fabricate account arrivals");
  assert.equal(current.journey.saved.routeFinished, false);
  let checking!: Promise<boolean>;
  await run(() => { checking = current.journey.checkIn("meadow", { latitude: 37.7, longitude: -119.5, accuracy: 8, timestamp: Date.now() }); });
  assert.equal(calls.filter((call) => call.path.endsWith("/check-in")).length, 0, "check-in waits behind the pending PUT");
  await run(async () => { firstWrite.resolve(json(cloud)); assert.equal(await flushing, true); assert.equal(await checking, true); });
  assert.equal(putCount, 2);
  assert.equal(current.journey.saved.reflection, "second");
  assert.deepEqual(current.journey.saved.unlockedDiscoveries, ["meadow"]);
  assert.equal(current.journey.status, "saved");
  assert.deepEqual(writes().map((call) => call.method), ["PUT", "PUT", "POST"]);
  assert.deepEqual(writes().filter((call) => call.method === "PUT").map((call) => call.body.version), [4, 5]);
  await run(() => current.journey.setSaved((saved) => ({ ...saved, routeSaved: true })));
  assert.equal(await run(() => current.journey.flush()), true, "explicit navigation flush saves without waiting 400ms");
  await render({ trail: "joshua", strict: true });
  assert.equal(putCount, 3);
  assert.ok(calls.some((call) => call.path === "/api/journeys/joshua"));
  assert.ok(calls.every((call) => call.options.credentials === "same-origin"));
  assert.ok(calls.every((call) => !new Headers(call.options.headers).has("X-User-Id")));
});

test("a slower earlier session request cannot replace a newer account or its private journey scope", async () => {
  let sessions = 0;
  const slowSession = deferred<Response>();
  setup((call) => {
    if (call.path === "/api/session") {
      sessions += 1;
      return sessions === 2 ? slowSession.promise : json({ user: sessions === 1 ? userA : userB });
    }
    return json(record({ reflection: sessions < 3 ? "A’s reflection" : "B’s reflection" }));
  });
  await render();
  assert.equal(current.session.user?.id, userA.id);
  let older!: Promise<void>;
  await run(() => { older = current.session.retry(); });
  await settle();
  await run(() => current.session.retry());
  assert.equal(current.session.user?.id, userB.id);
  assert.equal(current.journey.saved.reflection, "B’s reflection");
  await run(async () => { slowSession.resolve(json({ user: userA })); await older; });
  assert.equal(current.session.user?.id, userB.id);
  assert.equal(current.journey.saved.reflection, "B’s reflection");
});

test("409 conflict keeps device text visible and resolves with server-authoritative check-ins", async () => {
  let cloud = record({ unlockedDiscoveries: ["meadow"] }, 1);
  let conflicting = true;
  setup((call) => {
    if (call.path === "/api/session") return json({ user: userA });
    if (call.method === "GET") return json(cloud);
    if (conflicting) {
      cloud = record({ reflection: "other device", unlockedDiscoveries: ["meadow", "river"] }, 2);
      return json({ error: { code: "version_conflict", message: "Changed" }, current: cloud }, 409);
    }
    assert.equal(call.body.version, 2);
    cloud = { ...cloud, state: call.body.state, version: 3 };
    return json(cloud);
  });
  await render();
  await run(() => current.journey.setSaved((saved) => ({ ...saved, reflection: "my unsaved reflection", collectedFragments: ["meadow"] })));
  assert.equal(await run(() => current.journey.flush()), false);
  assert.equal(current.journey.status, "conflict");
  assert.equal(current.journey.saved.reflection, "my unsaved reflection");
  assert.equal(await run(() => current.journey.flush()), false, "navigation must not hide an unresolved conflict");
  conflicting = false;
  await run(() => current.journey.resolveConflict("device"));
  assert.equal(current.journey.status, "saved");
  assert.equal(current.journey.saved.reflection, "my unsaved reflection");
  assert.deepEqual(current.journey.saved.unlockedDiscoveries, ["meadow", "river"]);
  assert.deepEqual(current.journey.saved.collectedFragments, ["meadow"]);
});

test("debounced edits coalesce once and do not restart an autosave loop after success under StrictMode", async () => {
  let cloud = record();
  setup((call) => {
    if (call.path === "/api/session") return json({ user: userA });
    if (call.method === "GET") return json(cloud);
    cloud = { state: call.body.state, version: call.body.version + 1, updatedAt: "2026-11-11T12:00:00Z" };
    return json(cloud);
  });
  await render({ strict: true });
  await run(() => {
    current.journey.setSaved((saved) => ({ ...saved, reflection: "a" }));
    current.journey.setSaved((saved) => ({ ...saved, reflection: "ab" }));
    current.journey.setSaved((saved) => ({ ...saved, reflection: "abc" }));
  });
  assert.equal(writes().length, 0);
  await run(() => new Promise((resolve) => setTimeout(resolve, 450)));
  assert.equal(writes().length, 1);
  assert.equal(writes()[0].body.state.reflection, "abc");
  assert.equal(current.journey.status, "saved");
  await run(() => new Promise((resolve) => setTimeout(resolve, 450)));
  assert.equal(writes().length, 1);
});

test("an older device draft triggers a visible conflict and choosing cloud discards the draft without a write", async () => {
  setup((call) => call.path === "/api/session" ? json({ user: userA }) : json(record({ reflection: "Account version", unlockedDiscoveries: ["meadow", "river"] }, 2)));
  localStorage.setItem("trailscape-account-v1:account-A:yosemite", JSON.stringify({ state: state({ reflection: "Old device draft", unlockedDiscoveries: ["granite"] }), version: 1, dirty: true }));
  await render();
  assert.equal(current.journey.status, "conflict");
  assert.equal(current.journey.saved.reflection, "Old device draft");
  assert.deepEqual(current.journey.saved.unlockedDiscoveries, ["meadow", "river"]);
  await run(() => current.journey.resolveConflict("cloud"));
  assert.equal(current.journey.status, "saved");
  assert.equal(current.journey.saved.reflection, "Account version");
  assert.equal(writes().length, 0);
  assert.equal(JSON.parse(localStorage.getItem("trailscape-account-v1:account-A:yosemite")!).dirty, false);
});

test("failed writes never show saved, retry uses the current revision, and account caches cannot leak between users", async () => {
  let owner = userA;
  const clouds: Record<string, JourneyRecord> = { [userA.id]: record(), [userB.id]: record() };
  let offline = false;
  setup((call) => {
    if (call.path === "/api/session") return json({ user: owner });
    if (call.method === "GET") return json(clouds[owner.id]);
    if (offline) throw new TypeError("Offline");
    clouds[owner.id] = { state: call.body.state, version: call.body.version + 1, updatedAt: "2026-11-11T12:00:00Z" };
    return json(clouds[owner.id]);
  });
  await render();
  offline = true;
  await run(() => current.journey.setSaved((saved) => ({ ...saved, reflection: "A’s private draft" })));
  assert.equal(await run(() => current.journey.flush()), false);
  assert.equal(current.journey.status, "error");
  assert.match(current.journey.error!, /haven’t been saved/);
  const keyA = "trailscape-account-v1:account-A:yosemite";
  assert.equal(JSON.parse(localStorage.getItem(keyA)!).dirty, true);
  owner = userB;
  offline = false;
  await run(() => current.session.retry());
  assert.equal(current.journey.saved.reflection, "");
  assert.equal(current.journey.status, "saved");
  await run(() => current.journey.setSaved((saved) => ({ ...saved, reflection: "B’s private reflection" })));
  assert.equal(await run(() => current.journey.flush()), true);
  assert.equal(JSON.parse(localStorage.getItem(keyA)!).state.reflection, "A’s private draft");
  assert.equal(JSON.parse(localStorage.getItem("trailscape-account-v1:account-B:yosemite")!).state.reflection, "B’s private reflection");
  owner = userA;
  await run(() => current.session.retry());
  assert.equal(current.journey.saved.reflection, "A’s private draft");
  await run(() => current.journey.retry());
  assert.equal(current.journey.status, "saved");
  assert.equal(clouds[userA.id].state.reflection, "A’s private draft");
});

test("practice is device-only, real accounts never inherit simulated arrivals, and import is preferences/reflection only", async () => {
  let cloud = record();
  setup((call) => {
    if (call.path === "/api/session") return json({ user: userA });
    if (call.method === "GET") return json(cloud);
    cloud = { state: call.body.state, version: call.body.version + 1, updatedAt: "2026-11-11T12:00:00Z" };
    return json(cloud);
  });
  const practiceState = state({ routeSaved: true, unlockedDiscoveries: ["meadow"], collectedFragments: ["meadow"], routeFinished: true, reflection: "Practice reflection", preferences: { ...initialState.preferences, theme: "Geology" } });
  localStorage.setItem(trailConfigs.yosemite.storageKey, JSON.stringify(practiceState));
  await render({ practice: true });
  assert.equal(current.journey.status, "practice");
  assert.deepEqual(current.journey.saved.unlockedDiscoveries, ["meadow"]);
  await run(() => current.journey.setSaved((saved) => ({ ...saved, unlockedDiscoveries: ["meadow", "river"] })));
  assert.equal(await run(() => current.journey.checkIn("meadow", { latitude: 0, longitude: 0, accuracy: 1 })), false);
  assert.equal(await run(() => current.journey.flush()), true);
  assert.equal(writes().length, 0);
  assert.equal(calls.filter((call) => call.path.startsWith("/api/journeys")).length, 0);
  await render({ practice: false });
  assert.deepEqual(current.journey.saved.unlockedDiscoveries, []);
  assert.equal(current.journey.saved.reflection, "");
  assert.equal(current.journey.saved.routeSaved, false);
  await run(() => current.journey.importLocalPreferences());
  assert.equal(current.journey.saved.reflection, "Practice reflection");
  assert.equal(current.journey.saved.preferences.theme, "Geology");
  assert.deepEqual(current.journey.saved.unlockedDiscoveries, []);
  assert.deepEqual(current.journey.saved.collectedFragments, []);
  assert.equal(current.journey.saved.routeFinished, false);
  assert.equal(current.journey.saved.routeSaved, false);
  assert.deepEqual(JSON.parse(localStorage.getItem(trailConfigs.yosemite.storageKey)!).unlockedDiscoveries, ["meadow", "river"], "cloud reads never overwrite practice storage");
});

test("check-in can be retried after a location error without clearing personal progress", async () => {
  let attempts = 0;
  setup((call) => {
    if (call.path === "/api/session") return json({ user: userA });
    if (call.method === "GET") return json(record({ reflection: "Keep me" }));
    attempts += 1;
    return attempts === 1 ? json({ error: { code: "outside_checkpoint", message: "Move closer" } }, 403) : json(record({ reflection: "Keep me", unlockedDiscoveries: ["meadow"] }, 1));
  });
  await render();
  assert.equal(await run(() => current.journey.checkIn("meadow", { latitude: 37, longitude: -119, accuracy: 5 })), false);
  assert.equal(current.journey.status, "error");
  assert.equal(await run(() => current.journey.checkIn("meadow", { latitude: 37, longitude: -119, accuracy: 5 })), true);
  assert.equal(attempts, 2);
  assert.equal(current.journey.saved.reflection, "Keep me");
  assert.equal(current.journey.status, "saved");
});

test("public community feed skips closed panels, shows service errors, and never substitutes seeded notes", async () => {
  let fail = true;
  setup((call) => {
    if (call.path === "/api/session") return json({ user: null });
    return fail ? json({ error: { code: "unavailable", message: "Notes are temporarily unavailable" } }, 503) : json({ notes: [], nextCursor: null });
  });
  await render();
  assert.equal(calls.filter((call) => call.path.includes("/notes")).length, 0);
  assert.deepEqual(current.community.notes, []);
  await render({ checkpoint: "meadow" });
  assert.equal(current.community.status, "error");
  assert.match(current.community.error!, /temporarily unavailable/);
  assert.deepEqual(current.community.notes, []);
  fail = false;
  await run(() => current.community.refresh());
  assert.equal(current.community.status, "ready");
  assert.deepEqual(current.community.notes, []);
  await assert.rejects(() => run(() => current.community.submit({ type: "I noticed…", text: "Hello" })), /Sign in/);
  assert.equal(writes().length, 0);
});

test("published notes use server identity/time, upload once, retry idempotently, paginate, report, and delete", async () => {
  const note = { id: "note-server", checkpointId: "meadow", type: "I noticed…", username: "Server author", date: "2026-11-11T12:00:00Z", text: "A clear observation", verifiedLocation: true, isMine: true };
  let submitAttempts = 0;
  setup((call) => {
    if (call.path === "/api/session") return json({ user: userA });
    if (call.path.startsWith("/api/journeys")) return json(record());
    if (call.path === "/api/media") return json({ mediaId: "media-server" }, 201);
    if (call.method === "GET") return json(call.path.includes("cursor=") ? { notes: [{ ...note, id: "older-note" }], nextCursor: null } : { notes: [], nextCursor: "page-two" });
    if (call.path.endsWith("/notes") && call.method === "POST") {
      submitAttempts += 1;
      if (submitAttempts === 1) throw new TypeError("Response was lost");
      return json({ note }, 201);
    }
    return json({ ok: true });
  });
  await render({ checkpoint: "meadow" });
  const submission = { type: "I noticed…" as const, text: "A clear observation", photoDataUrl: "data:image/png;base64,aGVsbG8=" };
  await assert.rejects(() => run(() => current.community.submit(submission)), /haven’t been saved/);
  const published = await run(() => current.community.submit(submission));
  assert.equal(published.username, "Server author");
  assert.equal(current.community.notes.length, 1);
  const attempts = calls.filter((call) => call.path.endsWith("/notes") && call.method === "POST");
  assert.equal(attempts.length, 2);
  assert.equal(attempts[0].body.idempotencyKey, attempts[1].body.idempotencyKey);
  assert.equal(attempts[1].body.mediaId, "media-server");
  assert.equal("username" in attempts[1].body, false);
  assert.equal("date" in attempts[1].body, false);
  assert.equal(calls.filter((call) => call.path === "/api/media").length, 1);
  assert.equal(current.community.hasMore, true);
  await run(() => current.community.loadMore());
  assert.deepEqual(current.community.notes.map((entry) => entry.id), ["note-server", "older-note"]);
  assert.equal(current.community.hasMore, false);
  assert.equal(await run(() => current.community.report(note.id, "Inaccurate information")), true);
  assert.equal(await run(() => current.community.remove(note.id)), true);
  assert.deepEqual(current.community.notes.map((entry) => entry.id), ["older-note"]);
});

test("reset is a server mutation of private journey data and does not delete shared notes", async () => {
  setup((call) => {
    if (call.path === "/api/session") return json({ user: userA });
    if (call.method === "GET") return json(record({ routeSaved: true, unlockedDiscoveries: ["meadow"], reflection: "Before reset" }, 5));
    assert.equal(call.method, "DELETE");
    assert.equal(call.path, "/api/journeys/yosemite");
    return json(record({}, 6));
  });
  await render();
  assert.equal(await run(() => current.journey.reset()), true);
  assert.deepEqual(current.journey.saved, state());
  assert.equal(current.journey.status, "saved");
  assert.deepEqual(writes().map((call) => call.path), ["/api/journeys/yosemite"]);
});

test("account profile constraints match server and moderators can page through all reports", async () => {
  const report = (id: string) => ({ id: `report-${id}`, noteId: `note-${id}`, reason: `Report reason ${id}`, note: { id: `note-${id}`, text: `Observation ${id}`, hidden: false, deleted: false } });
  setup((call) => {
    if (call.path === "/api/session") return json({ user: { ...userA, isModerator: true } });
    if (call.path === "/api/journeys") return json({ journeys: [] });
    if (call.path.startsWith("/api/moderation/reports")) return json(call.path.includes("cursor=") ? { reports: [report("2")], nextCursor: null } : { reports: [report("1")], nextCursor: "report-page-two" });
    return json(record());
  });
  await render({ account: true });
  const name = container.querySelector<HTMLInputElement>('[name="displayName"]')!;
  assert.equal(name.minLength, 3);
  assert.equal(name.maxLength, 32);
  const signout = container.querySelector<HTMLAnchorElement>('a[href="/signout-with-chatgpt?return_to=/"]');
  assert.equal(signout?.target, "_top");
  const loadMore = [...container.querySelectorAll("button")].find((button) => button.textContent === "Load more reports")!;
  assert.ok(loadMore);
  await run(() => loadMore.click());
  assert.match(container.textContent!, /Observation 1/);
  assert.match(container.textContent!, /Observation 2/);
  assert.equal([...container.querySelectorAll("button")].some((button) => button.textContent === "Load more reports"), false);
});
