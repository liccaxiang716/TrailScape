import { ApiError, fail, json, readBytes } from "./http";
import { sitesIdentity } from "./identity";
import { pagesOrigin, pagesCors, pagesRouteMethods, pagesExchange, pagesLogout, pagesIdentity } from "./pagesAccount";
import { handleWorlds } from "./worlds";
import { fieldChapter } from "./fieldChapters";
import { distanceMeters, serverTrails } from "./catalog";
import type { ServerTrail } from "./catalog";
import type { D1Binding, Identity, JourneySnapshot, JourneyState, PlatformEnv } from "./types";
import { defaultPreferences, routeShapes, stopStyles, themes as THEMES, walkingEfforts } from "../src/preferences";

const MAX_JSON_BYTES = 16_384;
const MAX_MEDIA_BYTES = 350 * 1024;
const NOTE_TYPES = ["I noticed…", "Trail update…", "Don’t miss…", "My reflection…"];
const DIFFICULTIES = walkingEfforts.map((effort) => effort.rating);
const DURATIONS = ["Under 1 hour", "1–2 hours", "2–4 hours"];
const ISO_DATE = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/;
const ID = /^[a-zA-Z0-9_-]{1,128}$/;

function initialState(): JourneyState {
  return {
    preferences: { ...defaultPreferences },
    routeSaved: false,
    onTrailMode: false,
    unlockedDiscoveries: [],
    collectedFragments: [],
    userContributions: [],
    reflection: "",
    routeFinished: false,
  };
}

function database(env: PlatformEnv): D1Binding {
  if (!env.DB) fail(503, "storage_unavailable", "TrailScape storage is temporarily unavailable. Please try again shortly.");
  return env.DB;
}

function requireModerator(user: Identity): void {
  if (!user.isModerator) fail(403, "moderator_required", "This action is available to TrailScape moderators.");
}

function requireSameOrigin(request: Request): void {
  const origin = request.headers.get("origin");
  if (origin !== new URL(request.url).origin || request.headers.get("sec-fetch-site") === "cross-site") {
    fail(403, "same_origin_required", "Open TrailScape directly to make this change.");
  }
}

function object(value: unknown): Record<string, unknown> {
  if (!value || typeof value !== "object" || Array.isArray(value)) fail(400, "invalid_input", "Please provide a JSON object.");
  return value as Record<string, unknown>;
}

async function readJson(request: Request): Promise<Record<string, unknown>> {
  if (request.headers.get("content-type")?.split(";")[0].trim().toLowerCase() !== "application/json") {
    fail(415, "json_required", "Send this request as application/json.");
  }
  const bytes = await readBytes(request, MAX_JSON_BYTES);
  try { return object(JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(bytes))); }
  catch (error) {
    if (error instanceof ApiError) throw error;
    fail(400, "invalid_json", "The request could not be read. Please try again.");
  }
}

function boundedString(value: unknown, label: string, minimum: number, maximum: number): string {
  if (typeof value !== "string") fail(400, "invalid_input", `${label} must be text.`);
  const text = value.trim();
  if (text.length < minimum || text.length > maximum || /[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/.test(text)) {
    fail(400, "invalid_input", `${label} must contain ${minimum}–${maximum} characters.`);
  }
  return text;
}

function enumValue<T extends string>(value: unknown, allowed: readonly T[], label: string): T {
  const selected = allowed.find(option => option === value);
  if (selected === undefined) fail(400, "invalid_input", `Choose a supported ${label}.`);
  return selected;
}

function booleanValue(value: unknown, label: string): boolean {
  if (typeof value !== "boolean") fail(400, "invalid_input", `${label} must be true or false.`);
  return value;
}

function trailFor(id: string): ServerTrail {
  const trail = Object.hasOwn(serverTrails, id) ? serverTrails[id] : undefined;
  if (!trail) fail(404, "trail_not_found", "This trail is not available on TrailScape.");
  return trail;
}

function checkpointFor(trail: ServerTrail, id: string): void {
  if (!trail.checkpoints.some((checkpoint) => checkpoint.id === id)) fail(404, "checkpoint_not_found", "This discovery stop does not exist on the selected trail.");
}

async function ensureProfile(db: D1Binding, user: Identity): Promise<void> {
  const now = new Date().toISOString();
  await db.prepare("INSERT INTO profiles (user_id, display_name, created_at, updated_at) VALUES (?, 'Hiker', ?, ?) ON CONFLICT(user_id) DO NOTHING")
    .bind(user.id, now, now).run();
}

async function publicUser(db: D1Binding, user: Identity): Promise<{ id: string; displayName: string; isModerator: boolean }> {
  const profile = await db.prepare("SELECT display_name FROM profiles WHERE user_id = ?").bind(user.id).first<{ display_name: string }>();
  return { id: user.id, displayName: profile?.display_name || "Hiker", isModerator: user.isModerator };
}

async function takeRateLimit(db: D1Binding, user: Identity, action: string, maximum: number): Promise<void> {
  const window = Math.floor(Date.now() / 60_000);
  const allowed = await db.prepare(`INSERT INTO rate_limits (user_id, action, window_start, count) VALUES (?, ?, ?, 1)
    ON CONFLICT(user_id, action) DO UPDATE SET
      count = CASE WHEN rate_limits.window_start = excluded.window_start THEN rate_limits.count + 1 ELSE 1 END,
      window_start = excluded.window_start
    WHERE rate_limits.window_start <> excluded.window_start OR rate_limits.count < ?
    RETURNING count`).bind(user.id, action, window, maximum).first<{ count: number }>();
  if (!allowed) throw new ApiError(429, "rate_limited", "You’re making changes quickly. Please wait a minute and try again.");
}

function ensureJourneyStatement(db: D1Binding, user: Identity, trail: ServerTrail, now: string) {
  return db.prepare("INSERT INTO journeys (user_id, trail_id, state_json, version, updated_at) VALUES (?, ?, ?, 0, ?) ON CONFLICT(user_id, trail_id) DO NOTHING")
    .bind(user.id, trail.id, JSON.stringify(initialState()), now);
}

type JourneyRow = { state_json: string; version: number; updated_at: string };
type VisitRow = { checkpoint_id: string };

async function readJourney(db: D1Binding, user: Identity, trail: ServerTrail): Promise<JourneySnapshot> {
  const [journeyResult, visitResult] = await db.batch([
    db.prepare("SELECT state_json, version, updated_at FROM journeys WHERE user_id = ? AND trail_id = ?").bind(user.id, trail.id),
    db.prepare("SELECT checkpoint_id FROM visits WHERE user_id = ? AND trail_id = ?").bind(user.id, trail.id),
  ]);
  const row = journeyResult.results[0] as JourneyRow | undefined;
  const visited = new Set((visitResult.results as VisitRow[]).map((visit) => visit.checkpoint_id));
  const saved = row ? JSON.parse(row.state_json) as JourneyState : initialState();
  const unlocked = trail.checkpoints.filter((checkpoint) => visited.has(checkpoint.id)).map((checkpoint) => checkpoint.id);
  const collected = saved.collectedFragments.filter((id) => unlocked.includes(id));
  return {
    state: {
      ...saved,
      unlockedDiscoveries: unlocked,
      collectedFragments: collected,
      userContributions: [],
      routeFinished: saved.routeFinished && collected.length === trail.checkpoints.length && visited.has("finish"),
    },
    version: row?.version || 0,
    updatedAt: row?.updated_at || null,
  };
}

async function validateJourney(db: D1Binding, user: Identity, trail: ServerTrail, value: unknown): Promise<JourneyState> {
  const raw = object(value);
  const preferences = object(raw.preferences);
  const state: JourneyState = {
    preferences: {
      difficulty: enumValue(preferences.difficulty, DIFFICULTIES, "difficulty"),
      duration: enumValue(preferences.duration, DURATIONS, "duration"),
      theme: enumValue(preferences.theme, THEMES, "theme"),
    },
    routeSaved: booleanValue(raw.routeSaved, "Saved route"),
    onTrailMode: booleanValue(raw.onTrailMode, "On-trail mode"),
    unlockedDiscoveries: [],
    collectedFragments: [],
    userContributions: [],
    reflection: boundedString(raw.reflection, "Reflection", 0, 600),
    routeFinished: booleanValue(raw.routeFinished, "Finished route"),
  };
  if (preferences.tailored !== undefined) {
    state.preferences.tailored = booleanValue(preferences.tailored, "Personalized walk");
  }
  if (preferences.routeShape !== undefined)
    state.preferences.routeShape = enumValue(preferences.routeShape, routeShapes, "route shape");
  if (preferences.stopStyle !== undefined)
    state.preferences.stopStyle = enumValue(preferences.stopStyle, stopStyles, "stop style");
  if (preferences.maxMinutes !== undefined) {
    const value = preferences.maxMinutes;
    if (typeof value !== "number" || !Number.isInteger(value) || value < 15 || value > 240)
      fail(400, "invalid_input", "Choose a time limit between 15 and 240 minutes.");
    state.preferences.maxMinutes = value;
  }
  if (preferences.maxMiles !== undefined) {
    const value = preferences.maxMiles;
    if (typeof value !== "number" || !Number.isFinite(value) || value < 0.25 || value > 12)
      fail(400, "invalid_input", "Choose a distance limit between 0.25 and 12 miles.");
    state.preferences.maxMiles = value;
  }
  if (preferences.mustSee !== undefined) {
    const places = preferences.mustSee;
    if (!Array.isArray(places) || places.length > trail.checkpoints.length ||
        new Set(places).size !== places.length ||
        places.some(id => typeof id !== "string" || !trail.checkpoints.some(stop => stop.id === id)))
      fail(400, "invalid_input", "Choose must-see places on this route.");
    state.preferences.mustSee = places;
  }
  if (preferences.acceptedSubstitution !== undefined) {
    state.preferences.acceptedSubstitution = booleanValue(preferences.acceptedSubstitution, "Trail choice");
  }
  if (preferences.interests !== undefined) {
    const interests = preferences.interests;
    if (!Array.isArray(interests) || interests.length < 1 || interests.length > 3 ||
        new Set(interests).size !== interests.length || !interests.includes(state.preferences.theme) ||
        interests.some(value => typeof value !== "string" || !THEMES.includes(value))) {
      fail(400, "invalid_input", "Choose one to three supported discovery interests.");
    }
    state.preferences.interests = interests as string[];
  }
  if (!Array.isArray(raw.collectedFragments) || raw.collectedFragments.length > trail.checkpoints.length
      || raw.collectedFragments.some((id) => typeof id !== "string" || !trail.checkpoints.some((checkpoint) => checkpoint.id === id))) {
    fail(400, "invalid_input", "Choose fragments from this trail’s discovery stops.");
  }
  state.collectedFragments = [...new Set(raw.collectedFragments as string[])];
  const visitResult = await db.prepare("SELECT checkpoint_id FROM visits WHERE user_id = ? AND trail_id = ?").bind(user.id, trail.id).all<VisitRow>();
  const visited = new Set(visitResult.results.map((visit) => visit.checkpoint_id));
  state.unlockedDiscoveries = trail.checkpoints.filter((checkpoint) => visited.has(checkpoint.id)).map((checkpoint) => checkpoint.id);
  if (state.collectedFragments.some((id) => !visited.has(id))) {
    fail(403, "visit_required", "Check in with your device location at a discovery stop before collecting its fragment.");
  }
  if (state.routeFinished && (state.collectedFragments.length !== trail.checkpoints.length || !visited.has("finish"))) {
    fail(403, "finish_check_in_required", "Collect all the fragments on this route, then check in at the trailhead to finish this journey.");
  }
  return state;
}

async function saveJourney(request: Request, db: D1Binding, user: Identity, trail: ServerTrail): Promise<Response> {
  const body = await readJson(request);
  if (!Number.isSafeInteger(body.version) || Number(body.version) < 0) fail(400, "invalid_version", "A valid journey version is required.");
  const state = await validateJourney(db, user, trail, body.state);
  const now = new Date().toISOString();
  const result = await db.batch([
    ensureJourneyStatement(db, user, trail, now),
    db.prepare("UPDATE journeys SET state_json = ?, version = version + 1, updated_at = ? WHERE user_id = ? AND trail_id = ? AND version = ?")
      .bind(JSON.stringify(state), now, user.id, trail.id, body.version),
  ]);
  const current = await readJourney(db, user, trail);
  if (!result[1].meta.changes) throw new ApiError(409, "version_conflict", "Your journey changed on another device. The latest version has been loaded.", { current });
  return json(current);
}

async function resetJourney(db: D1Binding, user: Identity, trail: ServerTrail): Promise<Response> {
  const now = new Date().toISOString();
  await db.batch([
    ensureJourneyStatement(db, user, trail, now),
    db.prepare("DELETE FROM visits WHERE user_id = ? AND trail_id = ?").bind(user.id, trail.id),
    db.prepare("UPDATE journeys SET state_json = ?, version = version + 1, updated_at = ? WHERE user_id = ? AND trail_id = ?")
      .bind(JSON.stringify(initialState()), now, user.id, trail.id),
  ]);
  return json(await readJourney(db, user, trail));
}

async function checkIn(request: Request, db: D1Binding, user: Identity, trail: ServerTrail): Promise<Response> {
  const body = await readJson(request);
  if (Object.keys(body).some((key) => !["checkpointId", "latitude", "longitude", "accuracy", "timestamp"].includes(key))) {
    fail(400, "invalid_location", "Check-ins require a fresh device location. Preview or manual arrivals cannot be used.");
  }
  const checkpointId = boundedString(body.checkpointId, "Discovery stop", 1, 40);
  const coordinates = checkpointId === "finish" ? trail.finish : trail.checkpoints.find((checkpoint) => checkpoint.id === checkpointId)?.coordinates;
  if (!coordinates) fail(404, "checkpoint_not_found", "This discovery stop does not exist on the selected trail.");
  if (typeof body.latitude !== "number" || !Number.isFinite(body.latitude) || Math.abs(body.latitude) > 90
      || typeof body.longitude !== "number" || !Number.isFinite(body.longitude) || Math.abs(body.longitude) > 180
      || typeof body.accuracy !== "number" || !Number.isFinite(body.accuracy) || body.accuracy < 0) {
    fail(400, "invalid_location", "Your device did not provide a valid location. Try locating yourself again.");
  }
  if (body.accuracy > 60) fail(403, "location_inaccurate", "Your location accuracy needs to be within 60 metres. Move into an open area and try again.");
  const observed = typeof body.timestamp === "number" ? body.timestamp : typeof body.timestamp === "string" ? Date.parse(body.timestamp) : NaN;
  const nowMillis = Date.now();
  if (!Number.isFinite(observed) || nowMillis - observed > 120_000 || observed - nowMillis > 30_000) {
    fail(403, "location_expired", "A fresh device location is needed. Locate yourself again and check in within two minutes.");
  }
  const distance = distanceMeters([body.longitude, body.latitude], coordinates);
  if (distance > 60) fail(403, "outside_checkpoint", "You need to be within 60 metres of this discovery stop. Follow the mapped route and try again when you arrive.");
  // A finish check-in must follow discovery check-ins; a trailhead check-in at
  // the beginning cannot be reused later as evidence of completing the loop.
  let finishVersion = -1;
  if (checkpointId === "finish") {
    const current = await readJourney(db, user, trail);
    if (current.state.collectedFragments.length !== trail.checkpoints.length) {
      fail(403, "fragments_required", "Collect all the fragments on this route before checking in at the finish.");
    }
    finishVersion = current.version;
  }
  const now = new Date(nowMillis).toISOString();
  const observedAt = new Date(observed).toISOString();
  const results = await db.batch([
    ensureJourneyStatement(db, user, trail, now),
    db.prepare(`INSERT INTO visits (user_id, trail_id, checkpoint_id, method, distance_meters, accuracy_meters, observed_at, checked_in_at)
      SELECT ?, ?, ?, 'device-location', ?, ?, ?, ? WHERE ? <> 'finish' OR EXISTS (
        SELECT 1 FROM journeys WHERE user_id = ? AND trail_id = ? AND version = ?
        AND json_array_length(json_extract(state_json, '$.collectedFragments')) = ?)
      ON CONFLICT(user_id, trail_id, checkpoint_id) DO UPDATE SET
        distance_meters = excluded.distance_meters, accuracy_meters = excluded.accuracy_meters,
        observed_at = excluded.observed_at, checked_in_at = excluded.checked_in_at`)
      .bind(user.id, trail.id, checkpointId, Math.round(distance * 10) / 10, Math.round(body.accuracy * 10) / 10, observedAt, now,
        checkpointId, user.id, trail.id, finishVersion, trail.checkpoints.length),
    db.prepare(`UPDATE journeys SET version = version + 1, updated_at = ?,
      state_json = CASE WHEN ? = 'finish' THEN json_set(state_json, '$.routeFinished', json('true')) ELSE state_json END
      WHERE user_id = ? AND trail_id = ? AND (? <> 'finish' OR version = ?)`)
      .bind(now, checkpointId, user.id, trail.id, checkpointId, finishVersion),
  ]);
  if (!results[1].meta.changes) {
    throw new ApiError(409, "version_conflict", "Your journey changed during check-in. Please try checking in again.", { current: await readJourney(db, user, trail) });
  }
  return json({
    ...await readJourney(db, user, trail),
    visit: { checkpointId, method: "device-location", distanceMeters: Math.round(distance * 10) / 10, accuracyMeters: Math.round(body.accuracy * 10) / 10, checkedInAt: now },
  });
}

type NoteRow = {
  id: string; user_id: string; trail_id: string; checkpoint_id: string; type: string; text: string;
  media_id: string | null; created_at: string; hidden_at: string | null; deleted_at: string | null;
  display_name: string; idempotency_key: string;
};

const NOTE_SELECT = `SELECT n.*, p.display_name FROM notes n JOIN profiles p ON p.user_id = n.user_id`;

function publicNote(row: NoteRow, user: Identity | null) {
  return {
    id: row.id,
    checkpointId: row.checkpoint_id,
    type: row.type,
    username: row.display_name,
    date: row.created_at,
    text: row.text,
    ...(row.media_id ? { optionalImage: `/api/media/${row.media_id}` } : {}),
    verifiedLocation: true,
    isMine: row.user_id === user?.id,
  };
}

function encodeCursor(createdAt: string, id: string): string {
  return btoa(JSON.stringify([createdAt, id])).replaceAll("+", "-").replaceAll("/", "_").replace(/=+$/, "");
}

function pagination(url: URL): { limit: number; date: string; id: string } {
  const limitInput = url.searchParams.get("limit");
  const limit = limitInput === null ? 20 : Number(limitInput);
  if (!Number.isInteger(limit) || limit < 1 || limit > 50) fail(400, "invalid_pagination", "Page size must be between 1 and 50.");
  const cursor = url.searchParams.get("cursor");
  if (!cursor) return { limit, date: "9999-12-31T23:59:59.999Z", id: "~" };
  if (cursor.length > 512 || !/^[a-zA-Z0-9_-]+$/.test(cursor)) fail(400, "invalid_cursor", "This page marker is invalid. Reload the latest observations.");
  try {
    const [date, id] = JSON.parse(atob(cursor.replaceAll("-", "+").replaceAll("_", "/")));
    if (typeof date !== "string" || !ISO_DATE.test(date) || typeof id !== "string" || !ID.test(id)) throw new Error("cursor");
    return { limit, date, id };
  } catch { fail(400, "invalid_cursor", "This page marker is invalid. Reload the latest observations."); }
}

async function listNotes(url: URL, db: D1Binding, user: Identity | null, trail: ServerTrail, checkpointId: string): Promise<Response> {
  const page = pagination(url);
  const result = await db.prepare(`${NOTE_SELECT} WHERE n.trail_id = ? AND n.checkpoint_id = ? AND n.hidden_at IS NULL AND n.deleted_at IS NULL
    AND (n.created_at < ? OR (n.created_at = ? AND n.id < ?)) ORDER BY n.created_at DESC, n.id DESC LIMIT ?`)
    .bind(trail.sharedNotes?.[checkpointId] ?? trail.id, checkpointId, page.date, page.date, page.id, page.limit + 1).all<NoteRow>();
  const rows = result.results.slice(0, page.limit);
  const last = rows.at(-1);
  return json({ notes: rows.map((row) => publicNote(row, user)), nextCursor: result.results.length > page.limit && last ? encodeCursor(last.created_at, last.id) : null });
}

async function createNote(request: Request, db: D1Binding, user: Identity, trail: ServerTrail, checkpointId: string): Promise<Response> {
  const body = await readJson(request);
  const idempotencyKey = boundedString(body.idempotencyKey, "Submission key", 8, 128);
  if (!ID.test(idempotencyKey)) fail(400, "invalid_input", "The submission key contains unsupported characters.");
  const type = enumValue(body.type, NOTE_TYPES, "observation type");
  const text = boundedString(body.text, "Observation", 1, 240);
  const mediaId = body.mediaId == null ? null : boundedString(body.mediaId, "Photo", 1, 128);
  if (mediaId && !ID.test(mediaId)) fail(400, "invalid_input", "The photo identifier is invalid.");
  const existing = await db.prepare(`${NOTE_SELECT} WHERE n.user_id = ? AND n.idempotency_key = ?`).bind(user.id, idempotencyKey).first<NoteRow>();
  if (existing) {
    if (existing.trail_id !== (trail.sharedNotes?.[checkpointId] ?? trail.id) || existing.checkpoint_id !== checkpointId || existing.type !== type || existing.text !== text || existing.media_id !== mediaId) {
      fail(409, "idempotency_conflict", "This submission key has already been used. Start a new observation to change its content.");
    }
    if (existing.deleted_at || existing.hidden_at) fail(409, "note_unavailable", "This observation has been removed and cannot be submitted again with the same key.");
    return json({ note: publicNote(existing, user) });
  }
  const visit = await db.prepare("SELECT 1 AS visited FROM visits WHERE user_id = ? AND trail_id = ? AND checkpoint_id = ?").bind(user.id, trail.id, checkpointId).first();
  if (!visit) fail(403, "visit_required", "Check in at this discovery stop using your device location before sharing an observation. You can read everyone’s observations at any time.");
  if (mediaId) {
    const photo = await db.prepare("SELECT id FROM media WHERE id = ? AND owner_id = ? AND status = 'ready'").bind(mediaId, user.id).first();
    if (!photo) fail(403, "photo_unavailable", "Choose a photo you have uploaded to this account.");
  }
  await takeRateLimit(db, user, "notes", 5);
  const id = crypto.randomUUID();
  const now = new Date().toISOString();
  const recentWindow = new Date(Date.now() - 60_000).toISOString();
  const result = await db.prepare(`INSERT INTO notes (id, user_id, trail_id, checkpoint_id, type, text, media_id, idempotency_key, created_at)
    SELECT ?, ?, ?, ?, ?, ?, ?, ?, ? WHERE EXISTS (
      SELECT 1 FROM visits WHERE user_id = ? AND trail_id = ? AND checkpoint_id = ?)
    AND (SELECT COUNT(*) FROM notes WHERE user_id = ? AND created_at > ?) < 5
    ON CONFLICT(user_id, idempotency_key) DO NOTHING`)
    .bind(id, user.id, trail.sharedNotes?.[checkpointId] ?? trail.id, checkpointId, type, text, mediaId, idempotencyKey, now, user.id, trail.id, checkpointId, user.id, recentWindow).run();
  const created = await db.prepare(`${NOTE_SELECT} WHERE n.user_id = ? AND n.idempotency_key = ?`).bind(user.id, idempotencyKey).first<NoteRow>();
  if (!created) {
    const currentVisit = await db.prepare("SELECT 1 AS visited FROM visits WHERE user_id = ? AND trail_id = ? AND checkpoint_id = ?").bind(user.id, trail.id, checkpointId).first();
    if (!currentVisit) fail(403, "visit_required", "Your journey was restarted. Check in at this discovery stop again before sharing.");
    fail(429, "rate_limited", "You can share up to five observations per minute. Please wait a moment before posting again.");
  }
  if (created.deleted_at || created.hidden_at) fail(409, "note_unavailable", "This observation has been removed and cannot be submitted again with the same key.");
  if (created.trail_id !== (trail.sharedNotes?.[checkpointId] ?? trail.id) || created.checkpoint_id !== checkpointId || created.type !== type || created.text !== text || created.media_id !== mediaId) {
    fail(409, "idempotency_conflict", "This submission key has already been used for another observation.");
  }
  return json({ note: publicNote(created, user) }, result.meta.changes ? 201 : 200);
}

async function deleteNote(db: D1Binding, user: Identity, id: string): Promise<Response> {
  const note = await db.prepare("SELECT user_id FROM notes WHERE id = ? AND deleted_at IS NULL").bind(id).first<{ user_id: string }>();
  if (!note) fail(404, "note_not_found", "This observation is no longer available.");
  if (note.user_id !== user.id && !user.isModerator) fail(403, "not_note_owner", "You can only remove your own observations.");
  await db.prepare("UPDATE notes SET deleted_at = ? WHERE id = ?").bind(new Date().toISOString(), id).run();
  return json({ ok: true });
}

async function reportNote(request: Request, db: D1Binding, user: Identity, id: string): Promise<Response> {
  const body = await readJson(request);
  const reason = boundedString(body.reason, "Report reason", 1, 400);
  const note = await db.prepare("SELECT id FROM notes WHERE id = ? AND deleted_at IS NULL AND hidden_at IS NULL").bind(id).first();
  if (!note) fail(404, "note_not_found", "This observation is no longer available.");
  await takeRateLimit(db, user, "reports", 10);
  await db.prepare("INSERT INTO reports (id, note_id, reporter_id, reason, created_at) VALUES (?, ?, ?, ?, ?) ON CONFLICT(note_id, reporter_id) DO NOTHING")
    .bind(crypto.randomUUID(), id, user.id, reason, new Date().toISOString()).run();
  return json({ ok: true });
}

async function listReports(url: URL, db: D1Binding): Promise<Response> {
  const page = pagination(url);
  const result = await db.prepare(`SELECT r.id, r.note_id, r.reason, r.created_at, n.trail_id, n.checkpoint_id, n.type, n.text,
      n.media_id, n.hidden_at, n.deleted_at, n.created_at AS note_created_at, p.display_name
    FROM reports r JOIN notes n ON n.id = r.note_id JOIN profiles p ON p.user_id = n.user_id
    WHERE (r.created_at < ? OR (r.created_at = ? AND r.id < ?)) ORDER BY r.created_at DESC, r.id DESC LIMIT ?`)
    .bind(page.date, page.date, page.id, page.limit + 1).all<Record<string, unknown>>();
  const rows = result.results.slice(0, page.limit);
  const last = rows.at(-1);
  return json({
    reports: rows.map((row) => ({
      id: row.id, noteId: row.note_id, reason: row.reason, createdAt: row.created_at,
      note: {
        id: row.note_id, trailId: row.trail_id, checkpointId: row.checkpoint_id, type: row.type,
        text: row.text, username: row.display_name, date: row.note_created_at,
        ...(row.media_id ? { optionalImage: `/api/media/${row.media_id}` } : {}),
        hidden: Boolean(row.hidden_at), deleted: Boolean(row.deleted_at),
      },
    })),
    nextCursor: result.results.length > page.limit && last ? encodeCursor(String(last.created_at), String(last.id)) : null,
  });
}

async function moderateNote(request: Request, db: D1Binding, id: string): Promise<Response> {
  const body = await readJson(request);
  const action = enumValue(body.action, ["hide", "restore"], "moderation action");
  const result = await db.prepare("UPDATE notes SET hidden_at = ? WHERE id = ? AND deleted_at IS NULL")
    .bind(action === "hide" ? new Date().toISOString() : null, id).run();
  if (!result.meta.changes) fail(404, "note_not_found", "This observation is no longer available.");
  return json({ ok: true, hidden: action === "hide" });
}

function imageContentType(bytes: Uint8Array): string | null {
  if (bytes.length >= 12 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return "image/jpeg";
  if (bytes.length >= 24 && [137, 80, 78, 71, 13, 10, 26, 10].every((value, index) => bytes[index] === value)) return "image/png";
  if (bytes.length >= 16 && String.fromCharCode(...bytes.slice(0, 4)) === "RIFF" && String.fromCharCode(...bytes.slice(8, 12)) === "WEBP") return "image/webp";
  return null;
}

async function uploadMedia(request: Request, env: PlatformEnv, db: D1Binding, user: Identity): Promise<Response> {
  if (!env.BUCKET) fail(503, "media_unavailable", "Photo storage is temporarily unavailable. Please try again shortly.");
  const contentType = request.headers.get("content-type")?.split(";")[0].trim().toLowerCase();
  if (!contentType || !["image/jpeg", "image/png", "image/webp"].includes(contentType)) fail(415, "unsupported_image", "Choose a JPEG, PNG or WebP photo.");
  const bytes = await readBytes(request, MAX_MEDIA_BYTES);
  if (imageContentType(bytes) !== contentType) fail(415, "invalid_image", "The photo data does not match its image type. Choose a JPEG, PNG or WebP photo.");
  await takeRateLimit(db, user, "media", 10);
  const id = crypto.randomUUID();
  const key = `photos/${id}`;
  const reserved = await db.prepare(`INSERT INTO media (id, owner_id, object_key, content_type, byte_size, status, created_at)
    SELECT ?, ?, ?, ?, ?, 'pending', ? WHERE (SELECT COUNT(*) FROM media WHERE owner_id = ?) < 50`)
    .bind(id, user.id, key, contentType, bytes.byteLength, new Date().toISOString(), user.id).run();
  if (!reserved.meta.changes) fail(429, "photo_quota", "This account has reached its 50-photo upload limit.");
  try {
    await env.BUCKET.put(key, bytes, { httpMetadata: { contentType } });
    await db.prepare("UPDATE media SET status = 'ready' WHERE id = ? AND owner_id = ?").bind(id, user.id).run();
  } catch {
    // A failed object write must not consume the account’s permanent quota.
    await env.BUCKET.delete(key).catch(() => undefined);
    await db.prepare("DELETE FROM media WHERE id = ? AND status = 'pending'").bind(id).run();
    fail(503, "media_unavailable", "Your photo could not be uploaded. Please try again.");
  }
  return json({ mediaId: id }, 201);
}

async function readMedia(env: PlatformEnv, db: D1Binding, user: Identity | null, id: string): Promise<Response> {
  const media = await db.prepare(`SELECT m.owner_id, m.object_key, m.content_type, m.byte_size,
    EXISTS (SELECT 1 FROM notes n WHERE n.media_id = m.id AND n.hidden_at IS NULL AND n.deleted_at IS NULL) AS is_public
    FROM media m WHERE m.id = ? AND m.status = 'ready'`).bind(id)
    .first<{ owner_id: string; object_key: string; content_type: string; byte_size: number; is_public: number }>();
  if (!media || (!media.is_public && media.owner_id !== user?.id)) fail(404, "photo_not_found", "This photo is not available.");
  if (!env.BUCKET) fail(503, "media_unavailable", "Photo storage is temporarily unavailable.");
  const file = await env.BUCKET.get(media.object_key);
  if (!file) fail(404, "photo_not_found", "This photo is not available.");
  return new Response(file.body, {
    headers: {
      "content-type": media.content_type,
      "content-length": String(file.size),
      // Visibility can be revoked by its author or a moderator at any moment.
      "cache-control": "no-store",
      "x-content-type-options": "nosniff",
      "content-security-policy": "default-src 'none'; sandbox",
      "content-disposition": "inline",
    },
  });
}

/** Sites sessions and the explicit Pages client share the same authorization logic. */
export async function handleApi(request: Request, env: PlatformEnv): Promise<Response> {
  const origin = request.headers.get("origin");
  const path = new URL(request.url).pathname;
  const methods = origin === pagesOrigin ? pagesRouteMethods(path) : undefined;
  if (request.method === "OPTIONS" && methods) {
    const wanted = request.headers.get("access-control-request-method") ?? "";
    const headers = (request.headers.get("access-control-request-headers") ?? "").split(",").map(h => h.trim().toLowerCase()).filter(Boolean);
    const allowed = ["accept", "authorization", "content-type"];
    if (wanted === "POST" && /^\/api\/trails\/[\w~-]+\/worlds$/.test(path)) allowed.push("idempotency-key");
    if (!methods.includes(wanted) || headers.some(h => !allowed.includes(h))) {
      return new Response(null, {status: 403});
    }
    return pagesCors(new Response(null, {status: 204, headers: {
      "Access-Control-Allow-Methods": methods.join(", "), "Access-Control-Allow-Headers": allowed.join(", "),
      "Access-Control-Max-Age": "600", "Vary": "Access-Control-Request-Method, Access-Control-Request-Headers",
    }}));
  }
  const response = await dispatchApi(request, env);
  return methods?.includes(request.method) ? pagesCors(response) : response;
}

async function dispatchApi(request: Request, env: PlatformEnv): Promise<Response> {
  try {
    const url = new URL(request.url);
    const method = request.method.toUpperCase();
    const parts = url.pathname.split("/").filter(Boolean).map((part) => {
      try { return decodeURIComponent(part); } catch { fail(400, "invalid_path", "This address is invalid."); }
    });
    if (parts[0] !== "api") fail(404, "not_found", "This endpoint does not exist.");
    const pages = request.headers.get("origin") === pagesOrigin;
    if (pages && !pagesRouteMethods(url.pathname)?.includes(method)) fail(403, "origin_denied", "This endpoint is unavailable here.");
    if (!pages && request.headers.has("authorization")) fail(403, "origin_denied", "Open TrailScape to use this session.");
    if (method !== "GET" && !pages) requireSameOrigin(request);
    if (parts[1] === "pages-account") {
      if (!pages || method !== "POST") fail(403, "origin_denied", "Open the GitHub Pages app to connect your account.");
      if (parts[2] === "exchange" && parts.length === 3) return await pagesExchange(request, env);
      if (parts[2] === "logout" && parts.length === 3) return await pagesLogout(request, env);
      fail(404, "not_found", "This account action does not exist.");
    }
    if (parts[1] === "health" && parts.length === 2 && method === "GET") {
      const db = database(env);
      if (!env.BUCKET) fail(503, "storage_unavailable", "TrailScape storage is temporarily unavailable.");
      await db.prepare("SELECT 1 AS ready").first();
      return json({ ok: true, storage: "ready" });
    }
    const user = pages ? await pagesIdentity(request, env) : sitesIdentity(request, env);
    function requireUser(): Identity {
      if (!user) fail(401, "sign_in_required", "Sign in to save your journey or contribute to TrailScape.");
      return user;
    }
    if (parts[1] === "session" && parts.length === 2 && method === "GET") {
      return json({ user: user ? await publicUser(database(env), user) : null });
    }
    const db = database(env);
    if (parts[1] === "media" && parts.length === 3 && method === "GET") return await readMedia(env, db, user, parts[2]);
    if (parts[1] === "trails" && parts.length === 6 && parts[3] === "checkpoints" && parts[5] === "story") {
      if (method !== "GET") fail(405, "method_not_allowed", "Read a discovery story with GET.");
      const reader = requireUser();
      const trail = trailFor(parts[2]);
      const stop = parts[4];
      checkpointFor(trail, stop);
      const visit = await db.prepare("SELECT 1 AS visited FROM visits WHERE user_id = ? AND trail_id = ? AND checkpoint_id = ?")
        .bind(reader.id, trail.id, stop).first();
      if (!visit) fail(403, "visit_required", "Check in at this stop to read its field story.");
      const chapter = fieldChapter(stop);
      if (!chapter) fail(404, "story_not_found", "There is no field story at this stop yet.");
      return json(chapter);
    }
    if (parts[1] === "trails" && parts.length === 6 && parts[3] === "checkpoints" && parts[5] === "notes") {
      const trail = trailFor(parts[2]);
      checkpointFor(trail, parts[4]);
      if (method === "GET") return await listNotes(url, db, user, trail, parts[4]);
      if (method === "POST") {
        const writer = requireUser();
        await ensureProfile(db, writer);
        return await createNote(request, db, writer, trail, parts[4]);
      }
      fail(405, "method_not_allowed", "This action is not supported here.");
    }
    if (parts[1] === "trails" && parts[3] === "worlds") {
      const trail = trailFor(parts[2]);
      if (method !== "GET") {
        const creator = requireUser();
        await ensureProfile(db, creator);
        await takeRateLimit(db, creator, "changes", 120);
      }
      return await handleWorlds(request, env, db, user, trail.id, parts.slice(4));
    }
    const account = requireUser();
    if (method !== "GET") {
      await ensureProfile(db, account);
      await takeRateLimit(db, account, "changes", 120);
    }
    if (parts[1] === "profile" && parts.length === 2 && method === "PATCH") {
      const body = await readJson(request);
      const displayName = boundedString(body.displayName, "Display name", 3, 32);
      if (/[\r\n\t]/.test(displayName)) fail(400, "invalid_input", "Use a single line for your display name.");
      await takeRateLimit(db, account, "profile", 10);
      await db.prepare("UPDATE profiles SET display_name = ?, updated_at = ? WHERE user_id = ?").bind(displayName, new Date().toISOString(), account.id).run();
      return json({ user: await publicUser(db, account) });
    }
    if (parts[1] === "journeys" && parts.length === 2 && method === "GET") {
      const rows = await db.prepare("SELECT trail_id FROM journeys WHERE user_id = ? ORDER BY updated_at DESC").bind(account.id).all<{ trail_id: string }>();
      const journeys = [];
      for (const row of rows.results) {
        if (Object.hasOwn(serverTrails, row.trail_id)) journeys.push({ trailId: row.trail_id, ...await readJourney(db, account, serverTrails[row.trail_id]) });
      }
      return json({ journeys });
    }
    if (parts[1] === "journeys" && (parts.length === 3 || parts.length === 4)) {
      const trail = trailFor(parts[2]);
      if (parts.length === 4 && parts[3] === "check-in" && method === "POST") return await checkIn(request, db, account, trail);
      if (parts.length === 3) {
        if (method === "GET") return json(await readJourney(db, account, trail));
        if (method === "PUT") return await saveJourney(request, db, account, trail);
        if (method === "DELETE") return await resetJourney(db, account, trail);
      }
      fail(405, "method_not_allowed", "This action is not supported here.");
    }
    if (parts[1] === "media" && parts.length === 2 && method === "POST") return await uploadMedia(request, env, db, account);
    if (parts[1] === "notes" && parts.length === 3 && method === "DELETE") return await deleteNote(db, account, parts[2]);
    if (parts[1] === "notes" && parts.length === 4 && parts[3] === "report" && method === "POST") return await reportNote(request, db, account, parts[2]);
    if (parts[1] === "moderation") {
      requireModerator(account);
      if (parts[2] === "reports" && parts.length === 3 && method === "GET") return await listReports(url, db);
      if (parts[2] === "notes" && parts.length === 4 && method === "POST") return await moderateNote(request, db, parts[3]);
    }
    fail(404, "not_found", "This endpoint does not exist.");
  } catch (error) {
    if (error instanceof ApiError) {
      return json({ error: { code: error.code, message: error.message }, ...error.extra }, error.status,
        error.status === 429 ? { "retry-after": "60" } : {});
    }
    // Do not log request bodies, identity headers, or device coordinates.
    console.error("TrailScape API request failed", error instanceof Error ? error.name : "UnknownError");
    return json({ error: { code: "storage_error", message: "This change could not be completed. Please try again shortly." } }, 503);
  }
}
