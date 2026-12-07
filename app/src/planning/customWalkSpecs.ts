/** Both the map and the server use these same directed paths through known checkpoints. */
export type CustomWalkSpec = {
  id: string;
  source: string;
  forward?: string;
  reverse?: string;
  stops: string[];
};

const loops = new Set([
  "yosemite",
  "joshua",
  "joshua-skull-rock",
  "joshua-mastodon-peak",
]);

export function customWalkSpecs(
  source: string,
  stops: string[],
): CustomWalkSpec[] {
  const result: CustomWalkSpec[] = [];
  function add(forwardCount: number, reverseCount: number) {
    const forward = forwardCount ? stops[forwardCount - 1] : undefined;
    const reverse = reverseCount
      ? stops[stops.length - reverseCount]
      : undefined;
    const ordered = [...stops.slice(0, forwardCount)];
    if (reverseCount) ordered.push(...stops.slice(-reverseCount).reverse());
    const id = [source, forward ?? "", reverse ?? ""].join("~");
    result.push({ id, source, forward, reverse, stops: ordered });
  }
  const loop = loops.has(source);
  for (let forward = 0; forward <= stops.length; forward++) {
    // A full out-and-back already exists in the main catalog.
    if (!loop && forward === stops.length && source !== "yosemite-vernal-fall")
      continue;
    if (forward > 0) add(forward, 0);
    if (!loop) continue;
    for (let reverse = 1; forward + reverse <= stops.length; reverse++) {
      add(forward, reverse);
    }
  }
  return result;
}
