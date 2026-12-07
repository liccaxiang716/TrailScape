import { PAGES_ORIGIN, PAGES_URL } from "../src/siteLocation";
import { ApiError, fail, json, readBytes } from "./http";
import { sitesIdentity, canCreateWorlds } from "./identity";
import type { D1Binding, Identity, PlatformEnv } from "./types";

// The client and the return address are fixed; the browser never supplies a redirect URI.
export { PAGES_ORIGIN as pagesOrigin };
const connectPath = "/pages-account/connect";
const secretFormat = /^[A-Za-z0-9_-]{43}$/;
const stateFormat = /^[A-Za-z0-9_-]{22,128}$/;
const verifierFormat = /^[A-Za-z0-9._~-]{43,128}$/;
const tenMinutes = 10 * 60_000;
const eightHours = 8 * 3_600_000;
const protection = {
  "Cache-Control": "no-store", "Referrer-Policy": "no-referrer",
  "Content-Security-Policy": `default-src 'none'; style-src 'unsafe-inline'; form-action 'self' ${PAGES_ORIGIN}; frame-ancestors 'none'; base-uri 'none'`,
  "X-Frame-Options": "DENY", "X-Content-Type-Options": "nosniff",
};

function db(env: PlatformEnv): D1Binding {
  if (!env.DB) fail(503, "storage_unavailable", "Account access is temporarily unavailable.");
  return env.DB;
}

function base64url(bytes: Uint8Array): string {
  return btoa(String.fromCharCode(...bytes)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function secret(): string {
  return base64url(crypto.getRandomValues(new Uint8Array(32)));
}

async function hash(value: string): Promise<string> {
  return base64url(new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value))));
}

// Invalidate old grants if either role allowlist changes. A session contains
// its Sites user ID and current privileges, never the account email.
function policyVersion(env: PlatformEnv): Promise<string> {
  return hash(JSON.stringify([env.MODERATOR_EMAIL ?? "", env.WORLDLABS_CREATOR_EMAILS ?? ""]));
}

export function pagesCors(response: Response): Response {
  const headers = new Headers(response.headers);
  headers.set("Access-Control-Allow-Origin", PAGES_ORIGIN);
  headers.append("Vary", "Origin");
  return new Response(response.body, {status: response.status, headers});
}

const routes: [RegExp, string[]][] = [
  [/^\/api\/(?:health|session)$/, ["GET"]],
  [/^\/api\/pages-account\/(?:exchange|logout)$/, ["POST"]],
  [/^\/api\/journeys$/, ["GET"]],
  [/^\/api\/journeys\/[\w~-]+$/, ["GET", "PUT", "DELETE"]],
  [/^\/api\/journeys\/[\w~-]+\/check-in$/, ["POST"]],
  [/^\/api\/profile$/, ["PATCH"]],
  [/^\/api\/trails\/[\w~-]+\/checkpoints\/[\w~-]+\/notes$/, ["GET", "POST"]],
  [/^\/api\/trails\/[\w~-]+\/checkpoints\/[\w~-]+\/story$/, ["GET"]],
  [/^\/api\/trails\/[\w~-]+\/worlds$/, ["GET", "POST"]],
  [/^\/api\/trails\/[\w~-]+\/worlds\/[\w-]+$/, ["GET", "PATCH"]],
  [/^\/api\/trails\/[\w~-]+\/worlds\/[\w-]+\/splat$/, ["GET"]],
  [/^\/api\/media$/, ["POST"]],
  [/^\/api\/media\/[\w-]+$/, ["GET"]],
  [/^\/api\/notes\/[\w-]+$/, ["DELETE"]],
  [/^\/api\/notes\/[\w-]+\/report$/, ["POST"]],
  [/^\/api\/moderation\/reports$/, ["GET"]],
  [/^\/api\/moderation\/notes\/[\w-]+$/, ["POST"]],
];

export function pagesRouteMethods(path: string): string[] | undefined {
  return routes.find(([pattern]) => pattern.test(path))?.[1];
}

function redirect(url: string): Response {
  return new Response(null, {status: 303, headers: {...protection, Location: url}});
}

function returnToPages(params: Record<string, string>): Response {
  return redirect(PAGES_URL + "#" + new URLSearchParams(params));
}

async function begin(request: Request, env: PlatformEnv): Promise<Response> {
  if (["frame","iframe","embed","object"].includes(request.headers.get("sec-fetch-dest") ?? "")) {
    fail(403, "top_level_required", "Open the account connection in a browser tab.");
  }
  const url = new URL(request.url);
  const challenge = url.searchParams.get("challenge") ?? "";
  const state = url.searchParams.get("state") ?? "";
  if (!secretFormat.test(challenge) || !stateFormat.test(state)) {
    fail(400, "invalid_connect", "Start the account connection from TrailScape on GitHub Pages.");
  }
  const user = sitesIdentity(request, env);
  if (!user) {
    const returnTo = connectPath + "?" + new URLSearchParams({challenge, state});
    return redirect(new URL("/signin-with-chatgpt?" + new URLSearchParams({return_to: returnTo}), url.origin).href);
  }
  const csrf = secret();
  const now = Date.now();
  const database = db(env);
  const rows = await database.batch([
    database.prepare("DELETE FROM pages_account_grants WHERE expires_at <= ?").bind(now),
    database.prepare(`INSERT INTO pages_account_grants
      (secret_hash, stage, user_id, challenge, state, expires_at, is_moderator, can_create_worlds, policy_version)
      SELECT ?, 'consent', ?, ?, ?, ?, ?, ?, ?
      WHERE (SELECT COUNT(*) FROM pages_account_grants WHERE user_id=? AND stage='consent') < 30`)
      .bind(await hash(csrf), user.id, challenge, state, now + tenMinutes, +user.isModerator, +canCreateWorlds(env,user), await policyVersion(env), user.id),
  ]);
  if (!rows[1].meta.changes) fail(429, "too_many_attempts", "Too many account connection attempts. Try again in a few minutes.");
  const html = `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
  <title>Connect to TrailScape</title><style>
  body{margin:0;background:#f6f5ee;color:#233a31;font:1rem/1.55 system-ui,sans-serif}
  main{max-width:29rem;margin:12vh auto;padding:1.5rem}h1{font-size:2rem;line-height:1.15;font-weight:550}
  button{font:inherit;padding:.65rem 1rem;margin:.3rem .5rem .3rem 0;border:1px solid #426352;border-radius:.5rem;color:inherit;background:transparent}
  button:first-of-type{color:white;background:#24483b}button:focus-visible{outline:3px solid #9d562c;outline-offset:3px}
  </style><main><p>TrailScape</p><h1>Connect your hiking account?</h1>
  <p>Allow TrailScape on <strong>${PAGES_URL.slice("https://".length)}</strong> to use your signed-in account for saved hikes, discoveries, and hiker notes.</p>
  <form method="post" action="/pages-account/connect"><input type="hidden" name="consent" value="${csrf}">
  <button type="submit" name="choice" value="allow">Connect and return</button><button type="submit" name="choice" value="cancel">Cancel</button></form></main></html>`;
  return new Response(html, {headers: {...protection, "Content-Type": "text/html; charset=utf-8"}});
}

async function confirm(request: Request, env: PlatformEnv): Promise<Response> {
  if (request.headers.get("origin") !== new URL(request.url).origin || request.headers.get("sec-fetch-site") === "cross-site") {
    fail(403, "same_origin_required", "Confirm the connection on TrailScape.");
  }
  if (request.headers.get("content-type")?.split(";")[0] !== "application/x-www-form-urlencoded") {
    fail(415, "invalid_consent", "Use the TrailScape account confirmation form.");
  }
  const user = sitesIdentity(request, env);
  if (!user) fail(401, "sign_in_required", "Sign in again to connect your account.");
  const form = new URLSearchParams(new TextDecoder().decode(await readBytes(request, 2048)));
  const csrf = form.get("consent") ?? "";
  const choice = form.get("choice");
  if (!secretFormat.test(csrf) || (choice !== "allow" && choice !== "cancel")) fail(400, "invalid_consent", "The confirmation form is invalid.");
  const database = db(env);
  const condition = "WHERE secret_hash = ? AND user_id = ? AND stage = 'consent' AND expires_at > ? RETURNING state";
  const args = [await hash(csrf), user.id, Date.now()];
  const code = secret();
  const statement = choice === "cancel"
    ? database.prepare("DELETE FROM pages_account_grants " + condition).bind(...args)
    : database.prepare("UPDATE pages_account_grants SET stage='code', secret_hash=?, expires_at=? " + condition)
        .bind(await hash(code), Date.now() + 2 * 60_000, ...args);
  const grant = await statement.first<{state:string}>();
  if (!grant) fail(400, "invalid_consent", "This connection request has expired. Start again from TrailScape.");
  return returnToPages(choice === "cancel" ? {error: "access_denied", state: grant.state} : {code, state: grant.state});
}

export async function handlePagesConnect(request: Request, env: PlatformEnv): Promise<Response> {
  try {
    if (request.method === "GET") return await begin(request, env);
    if (request.method === "POST") return await confirm(request, env);
    fail(405, "method_not_allowed", "This action is unavailable.");
  } catch (error) {
    const known = error instanceof ApiError;
    return new Response(known ? error.message : "Account access is temporarily unavailable.", {
      status: known ? error.status : 503, headers: {...protection, "Content-Type":"text/plain; charset=utf-8"},
    });
  }
}

export async function pagesExchange(request: Request, env: PlatformEnv): Promise<Response> {
  if (request.headers.get("content-type")?.split(";")[0] !== "application/json") fail(415, "json_required", "Send the account exchange as JSON.");
  const bytes = await readBytes(request, 2048);
  let data;
  try { data = JSON.parse(new TextDecoder().decode(bytes)); } catch { fail(400, "invalid_grant", "Invalid account connection."); }
  const {code, verifier} = data ?? {};
  if (typeof code !== "string" || !secretFormat.test(code) || typeof verifier !== "string" || !verifierFormat.test(verifier)) {
    fail(400, "invalid_grant", "Invalid account connection.");
  }
  const token = secret();
  const now = Date.now();
  const expiresAt = now + eightHours;
  // Consuming the code and issuing the session are one conditional SQL update.
  const saved = await db(env).prepare(`UPDATE pages_account_grants SET stage='session', secret_hash=?,
    challenge=NULL, state=NULL, expires_at=? WHERE secret_hash=? AND stage='code'
    AND challenge=? AND expires_at>? AND policy_version=?`)
    .bind(await hash(token), expiresAt, await hash(code), await hash(verifier), now, await policyVersion(env)).run();
  if (!saved.meta.changes) fail(400, "invalid_grant", "This account connection expired. Sign in again.");
  return json({token, expiresAt: new Date(expiresAt).toISOString()});
}

async function bearerHash(request: Request): Promise<string> {
  const token = /^Bearer ([A-Za-z0-9_-]{43})$/i.exec(request.headers.get("authorization") ?? "")?.[1];
  if (!token) fail(401, "session_expired", "Sign in to TrailScape again.");
  return hash(token);
}

export async function pagesIdentity(request: Request, env: PlatformEnv): Promise<Identity | null> {
  if (!request.headers.has("authorization")) return null;
  const row = await db(env).prepare(`SELECT user_id, is_moderator, can_create_worlds FROM pages_account_grants
    WHERE secret_hash=? AND stage='session' AND expires_at>? AND policy_version=?`)
    .bind(await bearerHash(request), Date.now(), await policyVersion(env))
    .first<{user_id:string; is_moderator:number; can_create_worlds:number}>();
  if (!row) fail(401, "session_expired", "Sign in to TrailScape again.");
  return {id:row.user_id, email:null, isModerator:Boolean(row.is_moderator), canCreateWorlds:Boolean(row.can_create_worlds)};
}

export async function pagesLogout(request: Request, env: PlatformEnv): Promise<Response> {
  const hash = await bearerHash(request);
  await db(env).prepare("DELETE FROM pages_account_grants WHERE secret_hash=? AND stage='session'").bind(hash).run();
  return new Response(null, {status:204, headers:{"Cache-Control":"no-store"}});
}
