import geoData from "./geoRoute.json";
export type LonLat = [number, number];
export const geographicRoute = geoData.coordinates as LonLat[];
export const routeSource = {
  title: "National Park Service — Public Trails",
  geometry:
    "https://mapservices.nps.gov/arcgis/rest/services/NationalDatasets/NPS_Public_Trails/FeatureServer/0",
  guide: "https://www.nps.gov/yose/planyourvisit/lowerfalltrail.htm",
  conditions: "https://www.nps.gov/yose/planyourvisit/conditions.htm",
};
export const mappedRouteInfo = {
  id: "lower-yosemite-fall-loop",
  name: "Lower Yosemite Fall Loop",
  officialDistanceMiles: 1,
  walkingMinutes: 30,
  elevationGainFeet: 50,
  difficulty: "Easy",
  direction: "Clockwise",
  surface: "Paved loop",
  trailhead: "Western loop entrance",
  shuttle: "Valley shuttle stop 6",
  gpx: "/geodata/lower-yosemite-fall.gpx",
};
export function distanceMeters(a: LonLat, b: LonLat) {
  const r = Math.PI / 180,
    dlat = (b[1] - a[1]) * r,
    dlon = (b[0] - a[0]) * r,
    q =
      Math.sin(dlat / 2) ** 2 +
      Math.cos(a[1] * r) * Math.cos(b[1] * r) * Math.sin(dlon / 2) ** 2;
  return 6371000 * 2 * Math.atan2(Math.sqrt(q), Math.sqrt(1 - q));
}
export const cumulativeMeters = geographicRoute.reduce<number[]>((a, p, i) => {
  a.push(i ? a[i - 1] + distanceMeters(geographicRoute[i - 1], p) : 0);
  return a;
}, []);
export const mappedLengthMeters = cumulativeMeters.at(-1) || 0;
export function pointAlongRoute(progress: number): LonLat {
  const target = Math.max(0, Math.min(1, progress)) * mappedLengthMeters;
  const end = cumulativeMeters.findIndex((m) => m >= target);
  if (end <= 0) return geographicRoute[0];
  const a = geographicRoute[end - 1],
    b = geographicRoute[end],
    fraction =
      (target - cumulativeMeters[end - 1]) /
      (cumulativeMeters[end] - cumulativeMeters[end - 1] || 1);
  return [a[0] + (b[0] - a[0]) * fraction, a[1] + (b[1] - a[1]) * fraction];
}
export const checkpointFractions = [
  0.103128, 0.336318, 0.541817, 0.700352, 0.899748,
];
export const stopNames = [
  "Western Approach",
  "Lower Fall Footbridge",
  "Valley Loop Junction",
  "Eastern Woodland",
  "Creekside Return",
];
export const geographicCheckpoints = [
  {
    id: "meadow",
    title: "Western Approach",
    coordinates: [-119.59636047840448, 37.74723017519127],
    progress: 0.103128,
  },
  {
    id: "river",
    title: "Lower Fall Footbridge",
    coordinates: [-119.5955490315926, 37.75004688151321],
    progress: 0.336318,
  },
  {
    id: "pine",
    title: "Valley Loop Junction",
    coordinates: [-119.59314917522299, 37.75024431070396],
    progress: 0.541817,
  },
  {
    id: "wildlife",
    title: "Eastern Woodland",
    coordinates: [-119.59270410592178, 37.74823699354798],
    progress: 0.700352,
  },
  {
    id: "granite",
    title: "Creekside Return",
    coordinates: [-119.59403311090593, 37.74619014426094],
    progress: 0.899748,
  },
] as { id: string; title: string; coordinates: LonLat; progress: number }[];
export const routeSections = [
  { startProgress: 0, endProgress: 0.103128 },
  { startProgress: 0.103128, endProgress: 0.336318 },
  { startProgress: 0.336318, endProgress: 0.541817 },
  { startProgress: 0.541817, endProgress: 0.700352 },
  { startProgress: 0.700352, endProgress: 0.899748 },
  { startProgress: 0.899748, endProgress: 1 },
];
export const itinerary = [
  {
    title: "Western entrance \u2192 Approach",
    instruction:
      "Begin at the western loop entrance and follow the mapped Lower Yosemite Fall Trail north through the woodland.",
    terrain: "Asphalt \u00b7 western approach",
    feature: "Forest and granite views",
    start: 0,
    end: 0.103128,
  },
  {
    title: "Approach \u2192 Lower Fall Footbridge",
    instruction:
      "Continue toward Lower Yosemite Fall and its viewing area. The western approach includes a short steep section near the footbridge.",
    terrain: "Asphalt \u00b7 short steeper section",
    feature: "Lower Fall viewing area",
    start: 0.103128,
    end: 0.336318,
  },
  {
    title: "Footbridge \u2192 Valley Loop junction",
    instruction:
      "Cross the footbridge and continue east on Lower Yosemite Fall Trail to its junction with the Valley Loop Trail.",
    terrain: "Asphalt path \u00b7 eastern connection",
    feature: "Actual Valley Loop trail junction",
    start: 0.336318,
    end: 0.541817,
  },
  {
    title: "Junction \u2192 Eastern woodland",
    instruction:
      "Remain on the Lower Yosemite Fall loop for the southbound eastern return. This leg includes a mapped wooden boardwalk.",
    terrain: "Asphalt + wooden boardwalk",
    feature: "Eastern forest",
    start: 0.541817,
    end: 0.700352,
  },
  {
    title: "Woodland \u2192 Creekside return",
    instruction:
      "Continue south through the mapped eastern return, including short wooden sections along the southern loop.",
    terrain: "Asphalt + wooden sections",
    feature: "Creekside return",
    start: 0.700352,
    end: 0.899748,
  },
  {
    title: "Creekside return \u2192 Start",
    instruction:
      "Follow the southern connecting path back to the western entrance to finish the closed loop.",
    terrain: "Asphalt + short wooden sections",
    feature: "Return to the starting point",
    start: 0.899748,
    end: 1,
  },
];
export function nextLeg(progress: number) {
  return itinerary.findIndex((l) => progress < l.end) === -1
    ? itinerary.length - 1
    : itinerary.findIndex((l) => progress < l.end);
}
