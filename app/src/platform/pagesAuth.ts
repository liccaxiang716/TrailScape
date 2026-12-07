import type { Preferences } from "../preferences";
import { HOSTED_ORIGIN, PAGES_PATH, isPagesClient } from "../siteLocation";

const pendingKey = "trailscape-pages-pkce-v1";
const sessionKey = "trailscape-pages-session-v1";
export const pagesSessionEvent = "trailscape-pages-session";
const handoffLimit = 15 * 60 * 1000;
const opaqueSecret = /^[A-Za-z0-9_-]{43}$/;

export type PagesJourney = {
  walk: string;
  view: string;
  practice: boolean;
  terrain: boolean;
  preferences?: Preferences;
  reflectionDraft?: string;
  choice?: string;
};
type Pending = { state: string; verifier: string; created: number; query: string; journey?: PagesJourney };
type Session = { token: string; expiresAt: string };

let currentJourney: PagesJourney | undefined;
let returnedJourney: PagesJourney | undefined;

export function recordPagesJourney(journey: PagesJourney) {
  currentJourney = journey;
}
export function pagesJourneyAfterSignIn() {
  return returnedJourney;
}

function safeSearch(query: string) {
  const input = new URLSearchParams(query);
  const output = new URLSearchParams();
  for (const key of ["e", "walk", "view", "stop"]) {
    const value = input.get(key);
    if (value && value.length < 512) output.set(key, value);
  }
  const encoded = output.toString();
  return encoded ? "?" + encoded : "";
}

function base64url(bytes: Uint8Array) {
  return btoa(String.fromCharCode(...bytes)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

export async function beginPagesSignIn() {
  if (!isPagesClient()) throw new Error("Open TrailScape on GitHub Pages to use this sign-in link.");
  const verifier = base64url(crypto.getRandomValues(new Uint8Array(32)));
  const state = base64url(crypto.getRandomValues(new Uint8Array(24)));
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(verifier));
  const url = new URL("/pages-account/connect", HOSTED_ORIGIN);
  url.searchParams.set("challenge", base64url(new Uint8Array(digest)));
  url.searchParams.set("state", state);
  const pending: Pending = {state, verifier, created: Date.now(), query: safeSearch(window.location.search), journey: currentJourney};
  try { window.sessionStorage.setItem(pendingKey, JSON.stringify(pending)); }
  catch { throw new Error("Allow session storage in this tab to sign in."); }
  window.location.assign(url.href);
}

function clearSession(token?: string) {
  try {
    if (token) {
      const stored: Session | null = JSON.parse(window.sessionStorage.getItem(sessionKey) ?? "null");
      if (stored?.token !== token) return;
    }
    window.sessionStorage.removeItem(sessionKey);
  } catch { /* The tab has no readable session. */ }
  window.dispatchEvent(new Event(pagesSessionEvent));
}

export function pagesSession() {
  if (!isPagesClient()) return null;
  let session: Session | null;
  try { session = JSON.parse(window.sessionStorage.getItem(sessionKey) ?? "null"); }
  catch { return null; }
  if (!session) return null;
  if (typeof session.token !== "string" || !opaqueSecret.test(session.token) || !(Date.parse(session.expiresAt) > Date.now())) {
    clearSession(session.token);
    return null;
  }
  return session;
}

export function apiUrl(path: string) {
  const origin = isPagesClient() ? HOSTED_ORIGIN : window.location.origin;
  const url = new URL(path, origin);
  if (!path.startsWith("/api/") || path.includes("\\") || url.origin !== origin || !url.pathname.startsWith("/api/") || url.hash) {
    throw new Error("Invalid TrailScape API address.");
  }
  return isPagesClient() ? url.href : path;
}

export async function apiFetch(path: string, options: RequestInit = {}) {
  const url = apiUrl(path);
  if (!isPagesClient()) return fetch(url, {...options, credentials: "same-origin"});
  const session = pagesSession();
  const headers = new Headers(options.headers);
  headers.delete("Authorization");
  if (session) headers.set("Authorization", "Bearer " + session.token);
  const response = await fetch(url, {...options, headers, credentials: "omit", redirect: "error", referrerPolicy: "no-referrer"});
  if (response.status === 401 && session) clearSession(session.token);
  return response;
}

/** Consume the return fragment before the app or any map resources are mounted. */
export function finishPagesSignIn(): Promise<string | null> | undefined {
  if (!isPagesClient()) return;
  const params = new URLSearchParams(window.location.hash.slice(1));
  if (!params.has("code") && !params.has("error")) return;
  window.history.replaceState(window.history.state, "", PAGES_PATH);
  let pending: Pending | null;
  try { pending = JSON.parse(window.sessionStorage.getItem(pendingKey) ?? "null"); }
  catch { pending = null; }
  if (!pending || !params.get("state") || params.get("state") !== pending.state ||
      !/^[A-Za-z0-9_-]{43,128}$/.test(pending.verifier) ||
      !Number.isFinite(pending.created) || pending.created > Date.now() || Date.now() - pending.created > handoffLimit) {
    return Promise.resolve("This sign-in link expired. Start sign-in again in this tab.");
  }
  window.sessionStorage.removeItem(pendingKey);
  window.history.replaceState(window.history.state, "", PAGES_PATH + safeSearch(pending.query));
  returnedJourney = pending.journey;
  if (params.has("error")) return Promise.resolve("Sign-in was canceled. You can keep exploring.");
  const code = params.get("code");
  if (!code || !opaqueSecret.test(code)) return Promise.resolve("The sign-in link is incomplete. Please sign in again.");
  const verifier = pending.verifier;
  return (async () => {
    try {
      const response = await fetch(new URL("/api/pages-account/exchange", HOSTED_ORIGIN).href, {
        method: "POST", credentials: "omit", redirect: "error", referrerPolicy: "no-referrer", cache: "no-store",
        headers: {"Content-Type": "application/json"}, body: JSON.stringify({code, verifier}),
      });
      if (!response.ok) throw new Error();
      const session: Session = await response.json();
      if (typeof session.token !== "string" || !opaqueSecret.test(session.token) || !(Date.parse(session.expiresAt) > Date.now())) throw new Error();
      window.sessionStorage.setItem(sessionKey, JSON.stringify({token: session.token, expiresAt: session.expiresAt}));
      return null;
    } catch { return "Sign-in couldn’t finish. Check your connection and sign in again."; }
  })();
}

export async function endPagesSession() {
  const session = pagesSession();
  if (!session) return;
  const response = await apiFetch("/api/pages-account/logout", {method: "POST"});
  if (response.status === 401) return;
  if (!response.ok) throw new Error("Sign-out couldn’t finish. Please try again.");
  clearSession(session.token);
}
