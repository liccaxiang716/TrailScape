/** The public app can run on Sites or at the GitHub Pages project address. */
export const HOSTED_ORIGIN = "https://trailscape-living-atlas-licca.patientgoose2.chatgpt.site";
export const PAGES_ORIGIN = "https://liccaxiang716.github.io";
export const PAGES_PATH = "/TrailScape/";
export const PAGES_URL = PAGES_ORIGIN + PAGES_PATH;
const PAGES_ASSET_BASE = PAGES_URL.slice(0, -1);

export function isPagesClient(): boolean {
  const location = typeof window === "undefined" ? undefined : window.location;
  return location?.origin === PAGES_ORIGIN &&
    (location.pathname === PAGES_PATH.slice(0, -1) || location.pathname.startsWith(PAGES_PATH));
}

export function appPath(): string {
  return isPagesClient() ? PAGES_PATH : "/";
}

/** Map local data and media paths to the same published assets on either host. */
export function assetUrl(path: string): string {
  if (!isPagesClient() || !path.startsWith("/") || path.startsWith("//")) return path;
  return (path.startsWith("/api/") ? HOSTED_ORIGIN : PAGES_ASSET_BASE) + path;
}
