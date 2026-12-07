import { FALL_IDENTITY, BASIN_IDENTITY } from "./landmarkArt";
import * as L from "leaflet";
import type { Feature, FeatureCollection, Geometry, Position } from "geojson";
import yosemite from "./data/yosemite-field.json";
import joshua from "./data/joshua-field.json";
import "./field-art.css";

type TrailId = "yosemite" | "joshua";
type FieldProperties = {
  kind: string;
  name?: string;
  osmId?: string;
  amenityType?: string;
  featureType?: string;
  roadClass?: string;
  intermittent?: string | boolean;
  seasonal?: string | boolean;
};
type FieldFeature = Feature<Geometry, FieldProperties>;
type FieldCollection = Omit<FeatureCollection<Geometry, FieldProperties>, "bbox"> & {
  bbox: [number, number, number, number];
};
export type FieldMapOptions = {
  showIllustrations: boolean;
  showLandmarks: boolean;
};

const data = {
  yosemite: yosemite as unknown as FieldCollection,
  joshua: joshua as unknown as FieldCollection,
};
const NS = "http://www.w3.org/2000/svg";
const ATTRIBUTION = 'Field map &copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">OpenStreetMap contributors</a>';
let sequence = 0;

function svgElement<K extends keyof SVGElementTagNameMap>(name: K, attrs: Record<string, string | number> = {}) {
  const element = document.createElementNS(NS, name);
  for (const [key, value] of Object.entries(attrs)) element.setAttribute(key, String(value));
  return element;
}
function mercator(latitude: number) {
  return Math.log(Math.tan(Math.PI / 4 + latitude * Math.PI / 360));
}
function projection(bbox: [number, number, number, number]) {
  const [west, south, east, north] = bbox;
  const width = 1000;
  const top = mercator(north), bottom = mercator(south);
  const height = width * (top - bottom) / ((east - west) * Math.PI / 180);
  return {
    width, height,
    point: ([longitude, latitude]: Position) => [
      (longitude - west) / (east - west) * width,
      (top - mercator(latitude)) / (top - bottom) * height,
    ] as [number, number],
  };
}
function pathFor(geometry: Geometry, point: (position: Position) => [number, number]): string {
  const line = (positions: Position[], close = false) => positions.map((position, index) => {
    const [x, y] = point(position);
    return `${index ? "L" : "M"}${x.toFixed(3)} ${y.toFixed(3)}`;
  }).join("") + (close ? "Z" : "");
  switch (geometry.type) {
    case "Polygon": return geometry.coordinates.map((ring) => line(ring, true)).join("");
    case "MultiPolygon": return geometry.coordinates.flatMap((polygon) => polygon.map((ring) => line(ring, true))).join("");
    case "LineString": return line(geometry.coordinates);
    case "MultiLineString": return geometry.coordinates.map((positions) => line(positions)).join("");
    case "GeometryCollection": return geometry.geometries.map((item) => pathFor(item, point)).join("");
    default: return "";
  }
}
function path(d: string, attributes: Record<string, string | number>) {
  return svgElement("path", { d, "vector-effect": "non-scaling-stroke", "stroke-linejoin": "round", "stroke-linecap": "round", "fill-rule": "evenodd", ...attributes });
}
function seasonal(properties: FieldProperties) {
  const enabled = (value: unknown) => value === true || (typeof value === "string" && !["no", "false", "0", ""].includes(value.toLowerCase()));
  return enabled(properties.intermittent) || enabled(properties.seasonal);
}

// The motifs are a cartographic texture, clipped to the mapped landcover. They
// represent vegetation types, never surveyed individual tree or boulder sites.
const PINE = '<ellipse cx="13" cy="25" rx="9" ry="2" fill="#294f3820"/><path d="M13 1 5 13h4L3 22h20l-6-9h4L13 1Z" fill="#688873"/><path d="M13 5 8 14h5v9h8L13 5Z" fill="#4d7163"/><path d="M13 18v9" stroke="#536047" stroke-width="1.8" stroke-linecap="round"/>';
const CANOPY = '<ellipse cx="13" cy="25" rx="9" ry="2" fill="#294f381a"/><path d="M13 12v14m0-7-5-4m5 2 5-5" stroke="#5e6a45" stroke-width="1.5" stroke-linecap="round"/><path d="M4 13C0 5 7 1 12 4c7-7 15 2 11 8 4 7-5 11-10 7-6 4-12 0-9-6Z" fill="#8ba78c"/><path d="M13 5c6-4 12 2 10 7 3 6-5 10-10 7Z" fill="#739680"/>';
const JOSHUA = '<ellipse cx="14" cy="26" rx="10" ry="2" fill="#76643b1b"/><path d="M14 26V10m0 9L6 13V8m8 8 9-6V5" fill="none" stroke="#747269" stroke-width="2.6" stroke-linecap="round"/><path d="m4 9-4-5 5 2 1-6 3 5 5-3-3 6-7 1Zm16-3-4-5 6 2 3-3-1 5 5-1-4 5-5-3Zm-9 6-3-5 5 2 4-5v6l6-1-5 5-7-2Z" fill="#7c8970"/>';
const GRASS = '<path d="m4 13-1-5m3 6 2-4m16 18-1-6m3 6 2-4m20-15-1-4m4 4 1-6" fill="none" stroke="#82976a" stroke-width="1.2" stroke-linecap="round" opacity=".65"/>';
const ROCKS = '<path d="m2 10 4-7 8 1 5 8-12 3Z" fill="#b8b5aa" opacity=".65"/><path d="m6 3 3 8 10 1M9 11l-2 4" fill="none" stroke="#969a91" stroke-width=".7" opacity=".6"/><path d="m37 33 2-4 6 1 3 5-8 2Z" fill="#c7c8ba" opacity=".8"/>';


function addPatterns(defs: SVGDefsElement, prefix: string, unitsPerPixel: number, desert: boolean) {
  defs.replaceChildren();
  const create = (id: string, width: number, height: number, markup: string) => {
    const pattern = svgElement("pattern", { id: `${prefix}-${id}`, patternUnits: "userSpaceOnUse", width: width * unitsPerPixel, height: height * unitsPerPixel });
    const group = svgElement("g", { transform: `scale(${unitsPerPixel})` });
    // Only constant artwork is inserted as markup. All source names use textContent.
    group.innerHTML = markup;
    pattern.append(group);
    defs.append(pattern);
  };
  create("forest", 160, 130, `<g transform="translate(17 17) scale(.72)">${PINE}</g><g transform="translate(96 76) scale(.67)">${CANOPY}</g><g transform="translate(140 24) scale(.57)">${PINE}</g>`);
  create("scrub", 176, 136, desert
    ? `<g transform="translate(25 24) scale(.82)">${JOSHUA}</g><g transform="translate(130 92) scale(.62)">${JOSHUA}</g><g transform="translate(77 73) scale(.45)">${ROCKS}</g>`
    : `<g transform="translate(20 24) scale(.5)">${CANOPY}</g><g transform="translate(120 90) scale(.4)">${CANOPY}</g>`);
  create("meadow", 84, 68, GRASS);
  create("rock", 112, 86, `<g transform="translate(18 14) scale(.8)">${ROCKS}</g>`);
  create("water", 96, 70, '<path d="M11 16h15m-6 4h17m22 28h17m-8 4h13" stroke="#377f833a" stroke-width="1" stroke-linecap="round"/>');
}

const FACILITY_ICONS: Record<string, string> = {
  parking: '<path d="M10 21V6h7a5 5 0 0 1 0 10h-7m0-7h6a2 2 0 0 1 0 4h-6" fill="currentColor"/>',
  toilets: '<circle cx="9" cy="6" r="2" fill="currentColor"/><circle cx="20" cy="6" r="2" fill="currentColor"/><path d="M6 10h6v7h-1v7H8v-7H6Zm11 0h6l2 10h-3v4h-3v-4h-4Z" fill="currentColor"/>',
  bus_stop: '<rect x="6" y="5" width="18" height="18" rx="3" fill="none" stroke="currentColor" stroke-width="2"/><path d="M7 14h16M10 4v3m10-3v3M9 23v3m12-3v3" stroke="currentColor" stroke-width="2"/><circle cx="11" cy="19" r="1.4" fill="currentColor"/><circle cx="19" cy="19" r="1.4" fill="currentColor"/>',
  visitor_centre: '<circle cx="15" cy="7" r="2" fill="currentColor"/><path d="M12 12h4v11m-5 1h10" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/>',
  picnic_site: '<path d="M5 13h20M9 10h12M11 13 7 25m12-12 4 12M5 20h20" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/>',
  viewpoint: '<path d="M3 16s5-8 12-8 12 8 12 8-5 8-12 8S3 16 3 16Z" fill="none" stroke="currentColor" stroke-width="1.8"/><circle cx="15" cy="16" r="3" fill="currentColor"/>',
  trailhead: '<path d="M15 25V5m0 2h10v7H15M15 13H5v7h10" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/>',
  waterfall: '<path d="M5 6h10v9c0 3 2 5 5 5h5M9 6v9c0 5 3 9 8 9m-12 2h20M14 6h6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>',
  peak: '<path d="m3 24 9-17 6 10 4-7 6 14H3Zm5-9 4-8 5 8-5-2-4 2Z" fill="currentColor"/>',
};
function facilityElement(properties: FieldProperties, showName: boolean, identity: boolean) {
  const type = properties.amenityType || properties.featureType || "viewpoint";
  const wrapper = document.createElement("span");
  wrapper.className = `field-map-place field-map-place--${type}`;
  wrapper.setAttribute("role", "img");
  wrapper.setAttribute("aria-label", `Mapped ${type.replaceAll("_", " ")}${properties.name ? `: ${properties.name}` : ""}`);
  const badge = document.createElement("span");
  badge.className = "field-map-place-symbol";
  if (identity) badge.className = "field-map-identity";
  const art = svgElement("svg", { viewBox: identity ? "0 0 48 48" : "0 0 30 30", "aria-hidden": "true" });
  art.innerHTML = identity ? type === "seasonal_pool" ? BASIN_IDENTITY : FALL_IDENTITY : FACILITY_ICONS[type] || FACILITY_ICONS.viewpoint;
  badge.append(art);
  wrapper.append(badge);
  if (showName && properties.name) {
    const label = document.createElement("span");
    label.className = "field-map-place-label";
    label.textContent = properties.name;
    wrapper.append(label);
  }
  return wrapper;
}

function polygonAnchor(feature: FieldFeature): Position | null {
  if (feature.geometry.type !== "Polygon") return null;
  const [ring, ...holes] = feature.geometry.coordinates;
  if (ring.length < 4) return null;
  const origin = ring[0];
  let area = 0, longitude = 0, latitude = 0;
  for (let index = 1; index < ring.length; index++) {
    const a = [ring[index - 1][0] - origin[0], ring[index - 1][1] - origin[1]];
    const b = [ring[index][0] - origin[0], ring[index][1] - origin[1]];
    const cross = a[0] * b[1] - b[0] * a[1];
    area += cross; longitude += (a[0] + b[0]) * cross; latitude += (a[1] + b[1]) * cross;
  }
  const inside = (point: Position, boundary: Position[]) => {
    let result = false;
    for (let i = 0, j = boundary.length - 1; i < boundary.length; j = i++) {
      const a = boundary[i], b = boundary[j];
      if ((a[1] > point[1]) !== (b[1] > point[1]) && point[0] < (b[0] - a[0]) * (point[1] - a[1]) / (b[1] - a[1]) + a[0]) result = !result;
    }
    return result;
  };
  const valid = (point: Position) => inside(point, ring) && !holes.some((hole) => inside(point, hole));
  const centroid = area ? [longitude / (3 * area) + origin[0], latitude / (3 * area) + origin[1]] : origin;
  if (valid(centroid)) return centroid;
  const west = Math.min(...ring.map((p) => p[0])), east = Math.max(...ring.map((p) => p[0]));
  const south = Math.min(...ring.map((p) => p[1])), north = Math.max(...ring.map((p) => p[1]));
  for (let y = 1; y < 10; y++) for (let x = 1; x < 10; x++) {
    const point = [west + (east - west) * x / 10, south + (north - south) * y / 10];
    if (valid(point)) return point;
  }
  return null;
}

/** A real-coordinate map with symbolic, landcover-clipped illustration. */
export function addFieldMap(map: L.Map, trailId: TrailId, options: FieldMapOptions): { remove: () => void; bounds: L.LatLngBounds } {
  const collection = data[trailId];
  const desert = trailId === "joshua";
  const [west, south, east, north] = collection.bbox;
  const bounds = L.latLngBounds([south, west], [north, east]);
  const projected = projection(collection.bbox);
  const prefix = `trailscape-field-${++sequence}`;
  const panes = [
    { name: `${prefix}-land`, index: 220 },
    { name: `${prefix}-transport`, index: 240 },
    { name: `${prefix}-places`, index: 350 },
  ].map(({ name, index }) => {
    const element = map.createPane(name);
    element.style.zIndex = String(index);
    element.style.pointerEvents = "none";
    return { name, element };
  });
  const [landPane, transportPane, placePane] = panes;
  const svg = svgElement("svg", { viewBox: `0 0 ${projected.width} ${projected.height}`, xmlns: NS, "aria-hidden": "true", class: "field-map-land-art" });
  const transport = svgElement("svg", { viewBox: `0 0 ${projected.width} ${projected.height}`, xmlns: NS, "aria-hidden": "true" });
  const defs = svgElement("defs");
  const paint = svgElement("g");
  const texture = svgElement("g", { opacity: ".62" });
  svg.append(defs, paint, texture);
  const fill: Record<string, string> = desert
    ? { forest: "#bdcbbd", meadow: "#e3e4d7", scrub: "#d4dccb", rock: "#d6d1c9", water: "#a1cecc", parking: "#e3e1dc" }
    : { forest: "#bfd4c2", meadow: "#e0e8d6", scrub: "#cddbcf", rock: "#d9ddd8", water: "#9acac8", parking: "#e0e3e0" };
  const cover = collection.features.filter(({ geometry, properties }) => geometry && properties && ["forest", "meadow", "scrub", "rock", "water", "parking"].includes(properties.kind) && ["Polygon", "MultiPolygon"].includes(geometry.type));
  const order = ["forest", "meadow", "scrub", "rock", "parking", "water"];
  cover.sort((a, b) => order.indexOf(a.properties.kind) - order.indexOf(b.properties.kind));
  for (const feature of cover) {
    const properties = feature.properties;
    const d = pathFor(feature.geometry, projected.point);
    const dry = properties.kind === "water" && seasonal(properties);
    paint.append(path(d, {
      "data-field-kind": properties.kind, "data-osm-id": properties.osmId || "",
      fill: fill[properties.kind], "fill-opacity": dry ? .22 : properties.kind === "water" ? .91 : .72,
      stroke: properties.kind === "water" ? "#638f92" : properties.kind === "parking" ? "#acaeaa" : "none",
      "stroke-width": properties.kind === "water" ? 1.2 : .8,
      ...(dry ? { "stroke-dasharray": "5 5", "stroke-opacity": .8 } : {}),
    }));
    if (options.showIllustrations && !dry && ["forest", "meadow", "scrub", "rock", "water"].includes(properties.kind)) {
      texture.append(path(d, { fill: `url(#${prefix}-${properties.kind})`, stroke: "none", opacity: properties.kind === "water" ? .7 : 1 }));
    }
  }
  for (const feature of collection.features) {
    const { properties, geometry } = feature;
    if (!properties || !geometry) continue;
    const d = pathFor(geometry, projected.point);
    if (!d) continue;
    if (properties.kind === "road" && !["footway", "path", "steps", "cycleway", "bridleway"].includes(properties.roadClass || "")) {
      transport.append(path(d, { fill: "none", stroke: "#acb3af", "stroke-width": 5.25, "stroke-opacity": .7 }));
      transport.append(path(d, { fill: "none", stroke: "#fafbf6", "stroke-width": 3.5, "stroke-opacity": .95 }));
    } else if (properties.kind === "stream" || (properties.kind === "water" && ["LineString", "MultiLineString"].includes(geometry.type))) {
      transport.append(path(d, { fill: "none", stroke: "#669c9d", "stroke-width": properties.kind === "stream" ? 2.4 : 4, "stroke-opacity": seasonal(properties) ? .62 : .95, ...(seasonal(properties) ? { "stroke-dasharray": "4 4" } : {}) }));
    } else if (properties.kind === "rock" && properties.featureType === "cliff") {
      transport.append(path(d, { fill: "none", stroke: "#858e8f", "stroke-width": 1.5, "stroke-opacity": .68, "stroke-dasharray": "2 4" }));
    } else if (properties.kind === "building") {
      transport.append(path(d, { fill: desert ? "#bfbeb7" : "#b8c0bc", "fill-opacity": .84, stroke: "#8d9897", "stroke-width": .8 }));
    }
  }
  const landLayer = L.svgOverlay(svg, bounds, { pane: landPane.name, interactive: false }).addTo(map);
  const transportLayer = L.svgOverlay(transport, bounds, { pane: transportPane.name, interactive: false }).addTo(map);
  const symbols = L.layerGroup().addTo(map);
  let removed = false;
  const updateTexture = () => {
    if (removed) return;
    const pixels = Math.abs(map.latLngToLayerPoint([north, east]).x - map.latLngToLayerPoint([north, west]).x);
    addPatterns(defs, prefix, projected.width / Math.max(1, pixels), desert);
  };
  const updatePlaces = () => {
    if (removed) return;
    symbols.clearLayers();
    if (!options.showLandmarks || map.getZoom() < 14) return;
    const candidates = collection.features.filter((feature): feature is FieldFeature & { geometry: { type: "Point"; coordinates: Position } } => feature.geometry?.type === "Point" && !!(feature.properties?.amenityType || feature.properties?.featureType));
    if (desert) {
      const pool = collection.features.find((feature) => feature.properties.name === "Barker Pool" && feature.geometry.type === "Polygon");
      const anchor = pool ? polygonAnchor(pool) : null;
      if (pool && anchor) candidates.push({ ...pool, geometry: { type: "Point", coordinates: anchor }, properties: { ...pool.properties, featureType: "seasonal_pool" } });
    }
    candidates.sort((a, b) => Number(!!b.properties.featureType) - Number(!!a.properties.featureType));
    const occupied: { x: number; y: number; width: number; height: number }[] = [];
    const seen = new Set<string>();
    let labels = 0;
    for (const feature of candidates) {
      const [longitude, latitude] = feature.geometry.coordinates;
      const coordinate: L.LatLngTuple = [latitude, longitude];
      if (!map.getBounds().pad(.05).contains(coordinate)) continue;
      const properties = feature.properties;
      const position = map.latLngToContainerPoint(coordinate);
      const key = `${properties.amenityType || properties.featureType}:${Math.round(position.x / 24)}:${Math.round(position.y / 24)}`;
      if (seen.has(key)) continue;
      seen.add(key);
      const width = Math.min(155, Math.max(85, (properties.name?.length || 0) * 6.7));
      const identity = options.showIllustrations && (properties.name === "Lower Yosemite Fall" && properties.featureType === "waterfall" || properties.featureType === "seasonal_pool");
      const rectangle = { x: position.x + (identity ? 28 : 17), y: position.y - (identity ? 29 : 15), width, height: 33 };
      const overlaps = occupied.some((other) => rectangle.x < other.x + other.width + 8 && rectangle.x + rectangle.width + 8 > other.x && rectangle.y < other.y + other.height + 8 && rectangle.y + rectangle.height + 8 > other.y);
      const showName = !!properties.featureType && !!properties.name && map.getZoom() >= 16 && labels < 5 && !overlaps;
      if (showName) { occupied.push(rectangle); labels++; }
      L.marker(coordinate, {
        pane: placePane.name, interactive: false, keyboard: false,
        icon: L.divIcon({ className: "field-map-place-icon", html: facilityElement(properties, showName, identity), iconSize: identity ? [48, 48] : [26, 26], iconAnchor: identity ? [24, 36] : [13, 13] }),
      }).addTo(symbols);
    }
  };
  map.on("zoomend", updateTexture);
  map.on("zoomend moveend", updatePlaces);
  map.attributionControl?.addAttribution(ATTRIBUTION);
  updateTexture();
  updatePlaces();
  return {
    bounds,
    remove() {
      if (removed) return;
      removed = true;
      map.off("zoomend", updateTexture);
      map.off("zoomend moveend", updatePlaces);
      symbols.remove();
      symbols.clearLayers();
      transportLayer.remove();
      landLayer.remove();
      map.attributionControl?.removeAttribution(ATTRIBUTION);
      for (const pane of panes) {
        pane.element.remove();
        const registered = map.getPanes();
        if (registered[pane.name] === pane.element) delete registered[pane.name];
      }
    },
  };
}
