type Relief = {
  svg: string;
  boundsLonLat: number[];
  sources: { contourIntervalMeters?: number }[];
};
const loaders: Record<string, () => Promise<{ default: Relief }>> = {
  "joshua-mastodon-peak": () =>
    import("./data/walk-relief/joshua-mastodon-peak.json"),
  "joshua-ryan-mountain": () =>
    import("./data/walk-relief/joshua-ryan-mountain.json"),
  "joshua-skull-rock": () =>
    import("./data/walk-relief/joshua-skull-rock.json"),
  "yosemite-mirror-lake": () =>
    import("./data/walk-relief/yosemite-mirror-lake.json"),
  "yosemite-vernal-fall": () =>
    import("./data/walk-relief/yosemite-vernal-fall.json"),
  "yosemite-vernal-footbridge": () =>
    import("./data/walk-relief/yosemite-vernal-footbridge.json"),
};
const pending = new Map<string, Promise<Relief>>();
export function walkRelief(id: string) {
  let data = pending.get(id);
  if (!data) {
    data = loaders[id]().then((module) => module.default);
    pending.set(id, data);
    data.catch(() => pending.delete(id));
  }
  return data;
}
