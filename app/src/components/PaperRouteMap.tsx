import { use, useMemo } from "react";
import { useTrail } from "../TrailContext";
import { sourceWalkKey } from "../trailCatalog";
import { paperSights, type PaperSight } from "../maps/paperSights";
import PaperSightArt from "./PaperSightArt";
import PlannerIcon from "./PlannerIcon";
import SpeciesPortrait from "./SpeciesPortrait";
import { encounterUrl } from "../planning/encounterLink";
import { walkRelief } from "../maps/walkRelief";
import { routeFrame } from "../maps/routeFrame";
import { mapInk } from "../maps/mapInk";
import { routeMileposts } from "../maps/routeOrientation";
import type { PlannedMoment, TrailPlan } from "../planning/trailPlan";
import { MomentIcon } from "./TrailMoments";
import yosemiteBackground from "../maps/data/paper-yosemite.json";
import joshuaBackground from "../maps/data/paper-joshua.json";

type Point = [number, number];
type Rect = { x: number; y: number; w: number; h: number };
const ink = mapInk.finish;
const paper = mapInk.casing;
const edgeInk = "#B6C4C4";
const radius = 19;
const around = ([x, y]: Point, r: number): Rect => ({ x: x - r, y: y - r, w: r * 2, h: r * 2 });

function intersects(a: Rect, b: Rect, gap = 4) {
  return a.x < b.x + b.w + gap && a.x + a.w + gap > b.x &&
    a.y < b.y + b.h + gap && a.y + a.h + gap > b.y;
}

function onSheet(b: Rect) {
  return b.x >= 6 && b.y >= 6 && b.x + b.w <= 594 && b.y + b.h <= 504;
}

// Clip each trail segment against the art footprint, including bends between source vertices.
function crossesBox(a: Point, b: Point, box: Rect, clearance = 7): boolean {
  let enter = 0;
  let exit = 1;
  const bounds = [[box.x, box.x + box.w], [box.y, box.y + box.h]];
  for (const [axis, [lo, hi]] of bounds.entries()) {
    const delta = b[axis] - a[axis];
    if (delta === 0) {
      if (a[axis] < lo - clearance || a[axis] > hi + clearance) return false;
    } else {
      const near = (lo - clearance - a[axis]) / delta;
      const far = (hi + clearance - a[axis]) / delta;
      enter = Math.max(enter, Math.min(near, far));
      exit = Math.min(exit, Math.max(near, far));
      if (enter > exit) return false;
    }
  }
  return true;
}

function nearestEdge([x, y]: Point, b: Rect): Point {
  return [Math.max(b.x, Math.min(b.x + b.w, x)), Math.max(b.y, Math.min(b.y + b.h, y))];
}

function placeSight(sight: PaperSight, anchor: Point, route: Point[], occupied: Rect[], secondary: boolean) {
  const artWidth = secondary ? 68 : 85;
  const artHeight = artWidth * 0.75;
  const w = Math.max(artWidth, sight.caption.length * 8.4 + 8);
  const h = artHeight + 21;
  let best: { box: Rect; edge: Point; score: number } | undefined;
  // A short leader can point in any direction while the caption stays horizontal.
  for (const gap of [26, 40, 60, 84, 108]) {
    for (let i = 0; i < 16; i++) {
      const angle = i * Math.PI / 8;
      const x = Math.max(7, Math.min(593 - w, anchor[0] + Math.cos(angle) * (w / 2 + gap) - w / 2));
      const y = Math.max(7, Math.min(503 - h, anchor[1] + Math.sin(angle) * (h / 2 + gap) - h / 2));
      const box = { x, y, w, h };
      if (!onSheet(box) || occupied.some(other => intersects(box, other, 4))) continue;
      if (route.some((point, j) => j > 0 && crossesBox(route[j - 1], point, box))) continue;
      // Carry the leader into the painted silhouette, past any blank beside its caption.
      const edge = nearestEdge(anchor, {
        x: x + (w - artWidth * 0.58) / 2, y: y + artHeight * 0.40,
        w: artWidth * 0.58, h: artHeight * 0.34,
      });
      if (occupied.some(other => !crossesBox(anchor, anchor, other, 0) && crossesBox(anchor, edge, other, 1))) continue;
      const crossesCrease = x < 304 && x + w > 296;
      const score = Math.hypot(edge[0] - anchor[0], edge[1] - anchor[1]) + (crossesCrease ? 38 : 0);
      if (!best || score < best.score) best = { box, edge, score };
    }
  }
  if (best) return { ...sight, ...best, anchor, artWidth, artHeight };
}

type PlacedSight = NonNullable<ReturnType<typeof placeSight>>;

function SightDrawing({ sight }: { sight: PlacedSight }) {
  const { box, anchor, edge, artWidth, artHeight } = sight;
  const center = box.x + box.w / 2;
  const leader = "M" + anchor.join(" ") + "L" + edge.join(" ");
  return <g data-sight={sight.kind} data-sight-stop={sight.stop} data-anchor={anchor.join(",")}
      data-footprint={[box.x, box.y, box.w, box.h].join(",")}>
    <title>{sight.caption}</title>
    <path d={leader} stroke={paper} strokeWidth="4" fill="none" />
    <path d={leader} stroke="#637575" strokeWidth="1.6" strokeDasharray="3 3" strokeLinecap="round" fill="none" />
    <svg x={center - artWidth / 2} y={box.y} width={artWidth} height={artHeight} viewBox="0 0 64 48" aria-hidden="true">
      <PaperSightArt kind={sight.kind} />
    </svg>
    <text x={center} y={box.y + artHeight + 15} textAnchor="middle"
      fontSize="16" fontWeight="500" fill={ink} stroke={paper} strokeWidth="3"
      strokeLinejoin="round" paintOrder="stroke">{sight.caption}</text>
  </g>;
}

// Keep nearby stops individually readable. A short leader retains the exact mapped position.
function badgeCenter(anchor: Point, occupied: Rect[], markerRadius = radius): Point {
  for (const offset of [0, 30, 45, 60, 80]) {
    for (let i = 0; i < 8; i++) {
      const angle = i * Math.PI / 4;
      const center: Point = [anchor[0] + offset * Math.cos(angle), anchor[1] + offset * Math.sin(angle)];
      const box = around(center, markerRadius);
      if (onSheet(box) && !occupied.some(other => intersects(box, other))) return center;
    }
  }
  return anchor;
}

// Set illustrated pins beside the trace. Their fine leaders terminate on the mapped stop.
function interestPin(anchor: Point, observations: PlannedMoment["observations"], route: Point[], occupied: Rect[]) {
  const hasSpecies = observations.some(cue => cue.species);
  const w = 30 + observations.length * (hasSpecies ? 43 : 30) + 4, h = hasSpecies ? 44 : 34;
  let best: { box: Rect; score: number } | undefined;
  for (const gap of [12, 24, 40, 60, 88, 124, 168, 220]) {
    for (let i = 0; i < 16; i++) {
      const angle = i * Math.PI / 8;
      const box = {
        x: Math.max(7, Math.min(593 - w, anchor[0] + Math.cos(angle) * (w / 2 + gap) - w / 2)),
        y: Math.max(7, Math.min(503 - h, anchor[1] + Math.sin(angle) * (h / 2 + gap) - h / 2)), w, h,
      };
      const edge = nearestEdge(anchor, box);
      const distance = Math.hypot(edge[0] - anchor[0], edge[1] - anchor[1]);
      const collisions = occupied.filter(other => intersects(box, other)).length;
      // Route casing and other badges have priority over a short leader.
      const score = distance + collisions * 3000 +
        (route.some((p, j) => j > 0 && crossesBox(route[j - 1], p, box, 3)) ? 2000 : 0) +
        (box.x < 304 && box.x + w > 296 ? 60 : 0) +
        (occupied.some(other => !crossesBox(anchor, anchor, other, 0) && crossesBox(anchor, edge, other, 0)) ? 22 : 0);
      if (!best || score < best.score) best = { box, score };
    }
    if (best && gap > best.score + 30) break;
  }
  return best!.box;
}

function scaleBar(pixelsPerMeter: number) {
  const target = 80 / pixelsPerMeter;
  const magnitude = 10 ** Math.floor(Math.log10(target));
  const meters = [1, 2, 5, 10].map(n => n * magnitude)
    .reduce((a, b) => Math.abs(a - target) <= Math.abs(b - target) ? a : b);
  return { width: meters * pixelsPerMeter, label: meters >= 1000 ? `${meters / 1000} km` : `${meters} m` };
}

function labelLines(name: string) {
  const lines = [""];
  for (const word of name.split(" ")) {
    const last = lines.length - 1;
    if (lines[last].length + word.length > 17 && lines[last]) lines.push(word);
    else lines[last] += (lines[last] ? " " : "") + word;
  }
  return lines;
}

function labelPlacement(anchor: Point, name: string, occupied: Rect[], route: Point[]) {
  const [x, y] = anchor;
  const lines = labelLines(name);
  const w = Math.max(...lines.map(line => line.length)) * 11.5 + 16;
  const h = lines.length * 22 + 10;
  const gap = radius + 7;
  const positions = [
    [x + gap, y - h / 2], [x - gap - w, y - h / 2],
    [x - w / 2, y - gap - h], [x - w / 2, y + gap],
    [x + gap, y - gap - h], [x - gap - w, y + gap],
    [x + gap, y + gap], [x - gap - w, y - gap - h],
  ];
  const candidates = positions.map(([left, top]) => ({
    x: Math.max(7, Math.min(593 - w, left)), y: Math.max(7, Math.min(503 - h, top)), w, h,
  })).filter(box => !occupied.some(other => intersects(box, other, 2)));
  // Prefer the side of the stop that leaves switchbacks and junctions visible.
  const countCoveredVertices = (box: Rect) => route.reduce((n, [px, py]) =>
    n + Number(px >= box.x && px <= box.x + w && py >= box.y && py <= box.y + h), 0);
  // The central crease of this two-panel map falls at x=300.
  const crossesFold = (box: Rect) => box.x < 306 && box.x + box.w > 294;
  const best = candidates.map(box => ({ box, penalty: countCoveredVertices(box) + (crossesFold(box) ? 1000 : 0) }))
    .sort((a, b) => a.penalty - b.penalty)[0];
  return best && { box: best.box, lines, anchor };
}

type Label = NonNullable<ReturnType<typeof labelPlacement>>;
function Callout({ label, start = false }: { label: Label; start?: boolean }) {
  const { box: b, lines, anchor } = label;
  const edge = nearestEdge(anchor, b);
  const leader = `M${anchor}L${edge}`;
  return (
    <g className="paper-map-label">
      <path d={leader} stroke={paper} strokeWidth="3.7" />
      <path d={leader} stroke={ink} strokeWidth="1.45" />
      <rect x={b.x} y={b.y} width={b.w} height={b.h} rx="6"
        fill={start ? ink : paper} stroke={start ? paper : edgeInk} strokeWidth={start ? 2.5 : 1.3} />
      <text x={b.x + b.w / 2} textAnchor="middle" fontSize="20" fontWeight={start ? "bold" : "normal"} fill={start ? paper : ink}>
        {lines.map((line, i) => <tspan key={i} x={b.x + b.w / 2} y={b.y + 23 + 22 * i}>{line}</tspan>)}
      </text>
    </g>
  );
}

export function TurnBadge({ x = 0, y = 0, size = 18 }: { x?: number; y?: number; size?: number }) {
  return <svg x={x} y={y} width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
    <circle cx="12" cy="12" r="11" fill={mapInk.route} stroke={paper} strokeWidth="1.5" />
    <path d="M17 17v-4a4 4 0 0 0-4-4H7m3-3L7 9l3 3" fill="none"
      stroke="white" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
  </svg>;
}

// Mileage labels yield to the trace, stop badges and fold. A crowded area stays unlabeled.
function mileLabel(anchor: Point, label: string, occupied: Rect[], route: Point[]) {
  const [x, y] = anchor;
  if (occupied.some(box => intersects(box, around(anchor, 4), 2))) return;
  const w = label.length * 8.7 + 11, h = 21;
  const positions = [
    [x + 12, y - h - 8], [x - w - 12, y - h - 8],
    [x + 12, y + 8], [x - w - 12, y + 8],
    [x - w / 2, y - h - 18], [x - w / 2, y + 18],
  ];
  for (const [left, top] of positions) {
    const box = { x: left, y: top, w, h };
    if (!onSheet(box) || (left < 303 && left + w > 297)) continue;
    if (occupied.some(other => intersects(box, other))) continue;
    if (route.some((end, i) => i > 0 && crossesBox(route[i - 1], end, box, 2))) continue;
    return box;
  }
}

export default function PaperRouteMap({ plan, landmarks, discoveries, details = true, interests = true }: {
  plan: TrailPlan; landmarks: boolean; discoveries: boolean; details?: boolean; interests?: boolean;
}) {
  const trail = useTrail();
  const geo = trail.geography;
  const source = sourceWalkKey(trail);
  const art = source === "yosemite" ? yosemiteBackground : source === "joshua" ? joshuaBackground : use(walkRelief(source));
  const frame = useMemo(() => routeFrame(geo.geographicRoute, 600, 510, 58), [geo]);
  const route = useMemo(() => geo.geographicRoute.map(frame.point), [geo, frame]);
  const path = useMemo(() => route.map(([x, y], i) => `${i ? "L" : "M"}${x.toFixed(2)} ${y.toFixed(2)}`).join(""), [route]);
  const [west, south, east, north] = art.boundsLonLat;
  const [left, top] = frame.point([west, north]);
  const [right, bottom] = frame.point([east, south]);
  const reliefTransform = trail.sourceWalkId
    ? `translate(${left},${top}) scale(${(right - left) / 600},${(bottom - top) / 510})`
    : undefined;
  const turnarounds = new Set(trail.turnaroundIds);
  const scale = scaleBar(frame.scale);
  const contourInterval = art.sources.find(s => s.contourIntervalMeters)?.contourIntervalMeters;
  const contourBox = { x: 436, y: 472, w: 153, h: 27 };
  const start = route[0];
  const occupied: Rect[] = [
    around(start, 12), { x: 543, y: 10, w: 45, h: 65 }, { x: 10, y: 457, w: Math.max(76, scale.width + 20), h: 42 },
  ];
  if (details && contourInterval) occupied.push(contourBox);
  const stops = plan.moments.filter(m => landmarks || discoveries || m.pauseMinutes || turnarounds.has(m.id)).map(moment => {
    const anchor = frame.point(geo.geographicCheckpoints[moment.index].coordinates);
    const markerRadius = turnarounds.has(moment.id) ? radius + 8 : radius;
    const center = badgeCenter(anchor, occupied, markerRadius);
    occupied.push(around(center, markerRadius));
    return { moment, anchor, center };
  });
  const originLabel = labelPlacement(start, "Start / Finish", occupied, route);
  if (originLabel) occupied.push(originLabel.box);
  const sights: PlacedSight[] = [];
  if (landmarks) {
    for (const sight of paperSights[source] ?? []) {
      const stop = stops.find(s => s.moment.id === sight.stop);
      if (!stop) continue;
      const placed = placeSight(sight, stop.anchor, route, occupied, sights.length > 0);
      if (placed) {
        occupied.push(placed.box);
        sights.push(placed);
      }
    }
  }
  const interestPins = new Map<string, Rect>();
  for (const { moment, anchor } of stops) {
    if (!interests || !moment.observations.length) continue;
    const box = interestPin(anchor, moment.observations, route, occupied);
    occupied.push(box);
    interestPins.set(moment.id, box);
  }
  const labels = new Map<PlannedMoment, Label>();
  if (landmarks) {
    // Label the namesake landmark first, then the hiker's longest pauses. Other places use the numbered key.
    const keywords = geo.mappedRouteInfo.name.toLowerCase().match(/[a-z]+/g)?.filter(
      word => !["and", "back", "loop", "of", "out", "the", "to", "trail", "via"].includes(word),
    ) ?? [];
    const matchCount = (moment: PlannedMoment) =>
      keywords.filter(word => moment.place.toLowerCase().split(/[^a-z]+/).includes(word)).length;
    const byPause = [...stops].sort((a, b) => b.moment.pauseMinutes - a.moment.pauseMinutes);
    const namesake = [...byPause].sort((a, b) => matchCount(b.moment) - matchCount(a.moment))[0];
    const priority = namesake ? [namesake, ...byPause.filter(stop => stop !== namesake)] : byPause;
    for (const { moment, center } of priority) {
      if (sights.some(sight => sight.stop === moment.id)) continue;
      const badge = interestPins.get(moment.id);
      const at: Point = badge ? [badge.x + badge.w / 2, badge.y + badge.h / 2] : center;
      const label = labelPlacement(at, moment.place, occupied, route);
      if (label) {
        labels.set(moment, label);
        occupied.push(label.box);
      }
      if (labels.size + sights.length >= 3) break;
    }
  }
  const mileage = [];
  for (const post of details ? routeMileposts(geo.geographicRoute) : []) {
    const anchor = frame.point(post.coordinate);
    const label = `${post.miles} mi`;
    const box = mileLabel(anchor, label, occupied, route);
    if (!box) continue;
    occupied.push(box, around(anchor, 5));
    mileage.push({ miles: post.miles, label, box, anchor });
  }
  const arrows = trail.sourceWalkId || geo.mappedRouteInfo.direction === "Out and back" ? [] :
    [0.25, 0.68].flatMap(fraction => {
      for (const shift of [0, 0.04, -0.04, 0.08, -0.08]) {
        const index = Math.floor((route.length - 3) * (fraction + shift));
        const [x, y] = route[index];
        const [nx, ny] = route[index + 2];
        if (Math.hypot(nx - x, ny - y) < 2 || occupied.some(box => intersects(box, around([x, y], 10)))) continue;
        return [`translate(${x} ${y}) rotate(${Math.atan2(ny - y, nx - x) * 180 / Math.PI})`];
      }
      return [];
    });
  return (
    <svg className="paper-route-map" viewBox="0 0 600 510" xmlns="http://www.w3.org/2000/svg" fontFamily="Arial, sans-serif" role={interests && stops.some(({ moment }) => moment.observations.some(cue => cue.species)) ? "group" : "img"}
      aria-label={`North-up map of ${geo.mappedRouteInfo.name}, from and back to ${geo.mappedRouteInfo.trailhead}`}>
      <title>{`${geo.mappedRouteInfo.name} · field guide map`}</title>
      <desc>{`The continuous blue line traces the walk. A checkered square marks the trailhead.${details && contourInterval ? ` Contours are ${contourInterval} metres apart vertically.` : ""}${stops.length ?
        " Stops in walking order: " + stops.map(({ moment }) => (landmarks || discoveries ? moment.place : `${moment.miles.toFixed(2)} mi`) + (moment.pauseMinutes ? " (planned pause)" : "")).join(", ") : ""}${sights.length ? ". Illustrated views: " + sights.map(sight => {
        const stop = stops.find(s => s.moment.id === sight.stop)!;
        return sight.caption + " from stop " + (stop.moment.index + 1) + ", " + stop.moment.place;
      }).join("; ") : ""}`}</desc>
      <g className="paper-relief" aria-hidden="true" transform={reliefTransform} dangerouslySetInnerHTML={{ __html: art.svg }} />
      {sights.map(sight => <SightDrawing key={sight.stop} sight={sight} />)}
      <g fill="none" strokeLinejoin="round" strokeLinecap="round">
        <path d={path} stroke={paper} strokeWidth="7.6" />
        <path d={path} stroke={mapInk.route} strokeWidth="3.8" />
      </g>
      {arrows.map(transform => (
        <g key={transform} transform={transform} fill="none" strokeLinecap="round" strokeLinejoin="round">
          <path d="m-4-6 7 6-7 6" stroke={paper} strokeWidth="4.4" />
          <path d="m-4-6 7 6-7 6" stroke={mapInk.route} strokeWidth="2.25" />
        </g>
      ))}
      {stops.map(({ moment, anchor, center }) => {
        const pin = interestPins.get(moment.id);
        const edge = pin ? nearestEdge(anchor, pin) : center;
        if (edge[0] === anchor[0] && edge[1] === anchor[1]) return null;
        const leader = `M${anchor}L${edge}`;
        return <g key={moment.id}>
          <path d={leader} stroke={paper} strokeWidth="4.1" />
          <path d={leader} stroke={ink} strokeWidth="1.5" />
          <circle cx={anchor[0]} cy={anchor[1]} r="4" fill={ink} stroke={paper} strokeWidth="1.5" />
        </g>;
      })}
      {mileage.map(({ miles, label, box, anchor }) => <g key={miles} className="paper-milepost" data-miles={miles}>
        <title>{`${label} from the trailhead along this walk`}</title>
        <path d={`M${anchor}L${nearestEdge(anchor, box)}`} stroke={ink} strokeWidth="1.2" />
        <circle cx={anchor[0]} cy={anchor[1]} r="3.6" fill={paper} stroke={ink} strokeWidth="1.5" />
        <rect x={box.x} y={box.y} width={box.w} height={box.h} rx="4" fill={paper} fillOpacity=".95" />
        <text x={box.x + box.w / 2} y={box.y + 15.2} textAnchor="middle" fill={ink} fontSize="15.5">{label}</text>
      </g>)}
      {Array.from(labels, ([moment, label]) => <Callout key={moment.id} label={label} />)}
      {originLabel && <Callout label={originLabel} start />}
      {stops.map(({ moment, center, anchor }) => {
        const turnaround = turnarounds.has(moment.id);
        const numbered = discoveries || moment.pauseMinutes > 0 || turnaround;
        const badgeInk = moment.pauseMinutes || turnaround ? mapInk.route : discoveries ? mapInk.discovery : ink;
        const badgeFill = moment.pauseMinutes || turnaround ? badgeInk : paper;
        const badgeText = moment.pauseMinutes || turnaround ? paper : badgeInk;
        const badge = interestPins.get(moment.id);
        if (badge) return <g key={moment.id} data-stop={moment.index + 1} data-interest-stop={moment.id}
          data-anchor={anchor.join(",")} data-footprint={[badge.x,badge.y,badge.w,badge.h].join(",")}
          transform={`translate(${badge.x} ${badge.y})`}>
          <title>{`Stop ${moment.index + 1} · ${moment.place} · ${moment.observations.map(cue => cue.species?.name ?? cue.interest).join(", ")}`}</title>
          <rect width={badge.w} height={badge.h} rx="8" fill={paper} stroke={edgeInk} strokeWidth="1.5" />
          <circle cx="15" cy={badge.h / 2} r="11.5" fill={badgeFill} stroke={badgeInk} strokeWidth="1.5"/>
          <text x="15" y={badge.h / 2 + 6} fontSize="18" fontWeight="600" textAnchor="middle" fill={badgeText}>{moment.index + 1}</text>
          {moment.observations.map((cue, i) => <svg key={cue.interest} x={30 + i * (badge.w - 34) / moment.observations.length}
            y="3" width={(badge.w - 34) / moment.observations.length} height={badge.h - 6} data-interest={cue.interest}>
            {cue.species ? <a href={encounterUrl(trail.id, moment.id, cue.species.id)}
              aria-label={`${cue.interest === "Birdsong" ? "Hear" : "See"} ${cue.species.name} · stop ${moment.index + 1}`}>
              <SpeciesPortrait species={cue.species}/>
            </a> : <PlannerIcon choice={cue.interest}/>}
          </svg>)}
          {turnaround && <g data-turnaround={moment.id}><TurnBadge x={4} y={22} size={17}/></g>}
        </g>;
        return (
          <g key={moment.id} transform={`translate(${center.join(" ")})`} data-stop={moment.index + 1}>
            <title>{turnaround ? "Turn back at " + moment.place : landmarks || discoveries ? moment.place : "Planned pause"}</title>
            <circle r={radius + 2} fill={paper} />
            <circle r={radius - 1} fill={badgeFill} stroke={badgeInk} strokeWidth="2.4" />
            {numbered ? (
              <text y="8.5" textAnchor="middle" fontWeight="600" fontSize="25" fill={badgeText}>{moment.index + 1}</text>
            ) : landmarks && <g transform="translate(-12 -12)" color={ink}><MomentIcon id={moment.id} kind={moment.kind} size={24} /></g>}
            {turnaround && <g data-turnaround={moment.id}><TurnBadge x={3} y={5} size={24} /></g>}
          </g>
        );
      })}
      <g transform={`translate(${start.join(" ")})`}>
        <rect x="-11" y="-11" width="22" height="22" rx="2" fill={paper} stroke={ink} strokeWidth="3" />
        <path d="M-8-8h8v8h-8zM0 0h8v8H0z" fill={ink} />
      </g>
      <g transform="translate(565 42)" fill={ink}>
        <circle cy="6" r="20" fill={paper} fillOpacity=".96" stroke={edgeInk} />
        <text y="-16" fontSize="17" fontWeight="600" textAnchor="middle"
          stroke={paper} strokeWidth="3" paintOrder="stroke">N</text>
        <path d="M0-9 7 8 0 21-7 8Z" fill={paper} stroke={ink} strokeWidth="1.4" />
        <path d="M0-9 7 8 0 5-7 8Z" fill={ink} />
      </g>
      {details && contourInterval && <g transform={`translate(${contourBox.x} ${contourBox.y})`} aria-hidden="true" className="paper-contour-key">
        <rect width={contourBox.w} height={contourBox.h} rx="5" fill={paper} stroke={edgeInk} />
        <g fill="none" stroke="#6F8383" strokeWidth="1.5" strokeLinecap="round">
          <path d="M7 20c10 0 7-13 22-13M9 23c11-1 11-13 20-13M7 15c5 0 7-10 15-10" />
        </g>
        <text x="36" y="18.5" fontSize="15.5" fill={ink}>Contours {contourInterval} m</text>
      </g>}
      <g transform="translate(20 480)" fill={ink}>
        <rect x="-9" y="-22" width={Math.max(76, scale.width + 20)} height="41" rx="6" fill={paper} stroke={edgeInk} />
        <text x="0" y="-3" fontSize="17" fontWeight="600">{scale.label}</text>
        <rect y="5" width={scale.width} height="5" fill={paper} stroke={ink} strokeWidth="1.3" />
        <rect y="5" width={scale.width / 2} height="5" fill={ink} />
      </g>
    </svg>
  );
}
