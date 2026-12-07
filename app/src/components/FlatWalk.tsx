import { mapInk } from "../maps/mapInk";
import { assetUrl } from "../siteLocation";
import { Fragment, useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import { BookOpen, Flag, MessageSquare } from "lucide-react";
import { useTrail } from "../TrailContext";
import { sourceWalkKey } from "../trailCatalog";
import { makeWalkSurface, surfaceGrid, type SurfacePoint } from "../maps/walkSurface";
import { terrainMesh, terrainProjection, drawTerrain } from "../maps/rasterTerrain";
import { pointAt, routeMeasure } from "../maps/routeFrame";
import { TerrainMomentIcon, momentType } from "./TrailMoments";
import InterestMapPin, { interestPinTitle } from "./InterestMapPin";
import type { TerrainWalkProps } from "./TerrainWalk";
import "./terrain-raster.css";

const initialAngle = {yaw: -.36, tilt: .78};
const clamp = (value: number, min: number, max: number) => Math.max(min, Math.min(max, value));

function useRasterProgress(progress: number | undefined, walking: boolean) {
  const [position, setPosition] = useState(progress);
  const current = useRef(progress);
  useLayoutEffect(() => {
    const from = current.current;
    if (!walking || progress === undefined || from === undefined || progress < from ||
        window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) {
      current.current = progress;
      setPosition(progress);
      return;
    }
    if (from === progress) return;
    // Interpolate successive simulation samples without repainting the terrain texture.
    const started = performance.now();
    const interval = window.setInterval(() => {
      const fraction = clamp((performance.now() - started) / 80, 0, 1);
      current.current = from + (progress - from) * fraction;
      setPosition(current.current);
      if (fraction === 1) window.clearInterval(interval);
    }, 24);
    return () => window.clearInterval(interval);
  }, [progress, walking]);
  return walking ? position : progress;
}

// An independent renderer for devices without WebGL. Both modes use the same
// geographic extent. Markers follow the camera using the projected DEM points.
export default function FlatWalk({plan, landscapeOnly, showTrace = !landscapeOnly, labels, community, selected, onPlace, onEncounter, progress, simulation, topographic = false, zoom = 1, resetKey}: TerrainWalkProps) {
  const trail = useTrail(), geo = trail.geography, key = sourceWalkKey(trail);
  const root = useRef<HTMLDivElement>(null), canvas = useRef<HTMLCanvasElement>(null);
  const pointer = useRef<{id: number; x: number; y: number} | null>(null);
  const [angle, setAngle] = useState(initialAngle);
  const lastFocus = useRef<SurfacePoint | null>(null);
  const [pan, setPan] = useState({x: 0, y: 0});
  const [size, setSize] = useState({width: 780, height: 575});
  const [raster, setRaster] = useState<{src: string; pixels: ImageData} | null>(null);
  const surface = useMemo(() => makeWalkSurface(surfaceGrid(key)), [key]);
  const mesh = useMemo(() => terrainMesh(surface), [surface]);
  const inPractice = Boolean(simulation);
  const miniAerial = assetUrl(`/aerial/${key}-mini.webp`);
  const aerial = inPractice ? assetUrl(`/aerial/${key}.webp`) : miniAerial;
  const relief = assetUrl(`/relief/${key}.webp`);
  const photoReady = raster?.src === aerial;
  const overhead = topographic || !photoReady;
  useEffect(() => {
    const [x,,z] = surface.point(geo.geographicRoute[0]);
    // Look into the landscape from the trailhead so a narrow screen shows the terrain ahead.
    setAngle(inPractice ? {yaw:Math.atan2(x,z), tilt:.9} : initialAngle);
    setPan({x:0,y:0});
  }, [surface, geo, resetKey, topographic, inPractice]);
  useEffect(() => {
    const element = root.current;
    if (!element) return;
    function resize() {
      const w = element!.clientWidth, h = element!.clientHeight;
      if (!w || !h) return;
      const ratio = inPractice
        ? Math.min((window.devicePixelRatio || 1) * 1.8, 2.4, 1440 / Math.max(w,h))
        : Math.min(window.devicePixelRatio || 1, 1.4, 1050 / Math.max(w,h));
      setSize({width: Math.round(w * ratio), height: Math.round(h * ratio)});
    }
    resize();
    const observer = new ResizeObserver(resize);
    observer.observe(element);
    return () => observer.disconnect();
  }, [inPractice]);
  useEffect(() => {
    let active = true;
    const photo = new Image();
    photo.crossOrigin = "anonymous";
    photo.onload = () => {
      const source = document.createElement("canvas");
      source.width = photo.naturalWidth; source.height = photo.naturalHeight;
      const ctx = source.getContext("2d", {willReadFrequently:true});
      if (!ctx || !active) return;
      ctx.drawImage(photo,0,0);
      setRaster({src:aerial,pixels:ctx.getImageData(0,0,source.width,source.height)});
    };
    if (aerial !== miniAerial) photo.onerror = () => {
      photo.onerror = null;
      if (active) photo.src = miniAerial;
    };
    photo.src = aerial;
    return () => {active = false;};
  }, [aerial,miniAerial]);
  const projection = useMemo(() => terrainProjection(mesh, size.width, size.height, overhead ? 0 : angle.yaw, overhead ? Math.PI / 2 : angle.tilt, zoom), [mesh,size,angle,zoom,overhead]);
  useEffect(() => {
    if (overhead || !photoReady) return;
    const context = canvas.current?.getContext("2d");
    if (context) drawTerrain(context, mesh, projection, raster.pixels, trail.id === "joshua");
  }, [overhead,photoReady,raster,mesh,projection,trail.id]);
  const corners = [mesh.vertices[0],mesh.vertices.at(-1)!].map(projection.project);
  const route = useMemo(() => showTrace ? surface.drape(geo.geographicRoute,.013) : [],[showTrace,surface,geo]);
  const routeLine = useMemo(() => route.map(p => projection.project(p).slice(0,2).join(",")).join(" "),[projection,route]);
  const trailhead = route[0] && projection.project(route[0]);
  const measured = useMemo(() => routeMeasure(geo.geographicRoute),[geo]);
  const renderedProgress = useRasterProgress(progress, Boolean(simulation?.playing));
  const walkerPoint = renderedProgress === undefined ? null : surface.point(pointAt(geo.geographicRoute, measured.cumulative, measured.total, renderedProgress), .02);
  const cursor = walkerPoint && projection.project(walkerPoint);

  // Move the composited image, route and pins together. Walking never rerenders the DEM texture.
  const following = Boolean(simulation?.follow);
  useLayoutEffect(() => {
    if (!simulation) lastFocus.current = null;
    else if (following && walkerPoint) lastFocus.current = walkerPoint;
  }, [simulation, following, walkerPoint]);
  useEffect(() => { if (following) setPan({x:0,y:0}); }, [following]);
  const focus = simulation && (following ? walkerPoint : lastFocus.current);
  const anchor = focus && projection.project(focus);
  const portrait = size.height > size.width;
  const magnification = anchor ? clamp(surface.width / surface.scale / (portrait ? 475 : 600), portrait ? 2.8 : 2, 5) : 1;
  const translateX = anchor ? 50 - anchor[0] / size.width * 100 * magnification : 0;
  const translateY = anchor ? (portrait ? 59 : 54) - anchor[1] / size.height * 100 * magnification : 0;
  const panX = overhead && !following ? pan.x : 0;
  const panY = overhead && !following ? pan.y : 0;
  const frameStyle = {
    transform: `translate(calc(${translateX}% + ${panX}px),calc(${translateY}% + ${panY}px)) scale(${magnification})`,
    "--raster-mark-scale": 1 / magnification,
  } as CSSProperties;
  function move(dx: number, dy: number) {
    if (!dx && !dy) return;
    if (following) simulation?.onOrbit();
    if (overhead) {
      setPan(p => ({x:clamp(p.x + dx,-size.width * .36,size.width * .36),y:clamp(p.y + dy,-size.height * .36,size.height * .36)}));
    } else {
      setAngle(p => ({yaw:p.yaw - dx * .009, tilt:clamp(p.tilt + dy * .006,.38,1.32)}));
    }
  }
  return <div ref={root} className="terrain-raster" data-practice={simulation ? "" : undefined} data-following={following || undefined} role="group" tabIndex={0}
    aria-label={`${topographic ? "Topographic map" : "Aerial terrain"} of ${geo.mappedRouteInfo.name}. Use arrow keys to explore.`}
    onKeyDown={e => {
      if (e.target !== e.currentTarget) return;
      const steps: Record<string,[number,number]> = {ArrowLeft:[-15,0],ArrowRight:[15,0],ArrowUp:[0,-12],ArrowDown:[0,12]};
      if (steps[e.key]) {e.preventDefault();move(...steps[e.key]);}
    }}
    onPointerDown={e => {
      if (e.button !== 0 || (e.target as Element).closest("button") || pointer.current) return;
      pointer.current = {id:e.pointerId,x:e.clientX,y:e.clientY}; e.currentTarget.setPointerCapture(e.pointerId);
    }}
    onPointerMove={e => {
      const last = pointer.current;
      if (last?.id !== e.pointerId) return;
      move(e.clientX-last.x,e.clientY-last.y);
      pointer.current = {id:e.pointerId,x:e.clientX,y:e.clientY};
    }}
    onLostPointerCapture={() => {pointer.current = null;}}>
    <div className="terrain-raster-frame" style={frameStyle}>
      <canvas ref={canvas} width={size.width} height={size.height} hidden={overhead} aria-hidden="true"/>
      <svg viewBox={`0 0 ${size.width} ${size.height}`} preserveAspectRatio="none" aria-hidden="true">
        {overhead && <image href={topographic ? relief : aerial} x={corners[0][0]} y={corners[0][1]}
          width={corners[1][0]-corners[0][0]} height={corners[1][1]-corners[0][1]} preserveAspectRatio="none"
          onError={e => {if (e.currentTarget.getAttribute("href") !== relief) e.currentTarget.setAttribute("href",relief);}}/>}
        {!!route.length && <g fill="none" strokeLinejoin="round" strokeLinecap="round">
          <polyline points={routeLine} stroke={mapInk.casing} strokeWidth="4.6" vectorEffect="non-scaling-stroke"/>
          <polyline points={routeLine} stroke={mapInk.route} strokeWidth="2.35" vectorEffect="non-scaling-stroke"/>
        </g>}
        {cursor && !simulation && <circle cx={cursor[0]} cy={cursor[1]} r="6" fill={mapInk.route} stroke={mapInk.casing} strokeWidth="2"/>}
      </svg>
      {simulation && cursor && <span role="img" aria-label="Simulated hiker" className="raster-walker" data-playing={simulation.playing}
        style={{left:`${100*cursor[0]/size.width}%`,top:`${100*cursor[1]/size.height}%`}}>
        <svg viewBox="0 0 30 44" aria-hidden="true">
          <ellipse cx="15" cy="40.5" rx="9" ry="2" fill="#263b3c" opacity=".38"/>
          <g fill="none" strokeLinecap="round" strokeLinejoin="round">
            <path className="raster-walker-leg" d="m14 24-2 7-5 8" stroke="#243e40" strokeWidth="5"/>
            <path className="raster-walker-leg" d="m14 24 5 5 1 10" stroke="#325452" strokeWidth="5"/>
            <path d="m15 13-4 11 6 1 3-9z" fill="#6b979c" stroke="#28444c" strokeWidth="1.1"/>
            <path d="m11.8 13-4 1-2 8 4 2 3-10z" fill="#375b53" stroke="#243e40" strokeWidth="1"/>
            <path d="m16.5 16 3 5 5-1" stroke="#6e4631" strokeWidth="3.3"/>
            <path d="m25 18-2 21" stroke="#554032" strokeWidth="1.6"/>
          </g>
          <circle cx="17.5" cy="9" r="4.2" fill="#966648"/>
          <path d="M12.5 9c0-7 8.9-8 9.1-1.5l3 1.1-12.1 1z" fill="#dce5dd" stroke="#42575a" strokeWidth=".9"/>
        </svg>
      </span>}
      {trailhead && <span className="terrain-trailhead terrain-raster-trailhead" title={geo.mappedRouteInfo.trailhead}
        style={{left:`${100*trailhead[0]/size.width}%`, top:`${100*trailhead[1]/size.height}%`}}>
        <Flag size={12} aria-hidden="true" /><span>{labels ? "Trailhead" : ""}</span>
      </span>}
      {plan.moments.map(m => {
        const at: SurfacePoint = surface.point(geo.geographicCheckpoints[m.index].coordinates,.012);
        const [x,y] = projection.project(at);
        const personal = !landscapeOnly && !community && m.observations.length > 0;
        const arrived = simulation?.arrived === m.index;
        const position = {left:`${100*x/size.width}%`, top:`${100*y/size.height}%`};
        return <Fragment key={m.id}><button type="button" data-arrived={arrived || undefined} data-community={community || undefined} data-place={momentType(m.kind)} className={`terrain-raster-pin${personal ? " has-interest-pin" : ""}`} aria-pressed={selected === m.index}
          data-stop-id={personal ? m.id : undefined} title={personal ? interestPinTitle(m) : community ? m.place : m.name}
          aria-description={personal ? interestPinTitle(m) : undefined}
          aria-label={arrived ? `Open story at ${m.place}` : community ? `Community notes at ${m.place}` : `Along the Way: ${m.name}`}
          style={position} onClick={() => arrived ? simulation.onStory(m.index) : onPlace(m.index)}>
          {community ? <MessageSquare size={15}/> : personal ? <InterestMapPin moment={m} onSpecies={onEncounter ? id => onEncounter(trail.id, m.id, id) : undefined}/> : <TerrainMomentIcon moment={m} />}
          {labels && !arrived && (selected === m.index || (selected === null && m.index === 1)) && <span className="terrain-raster-label">{m.place}</span>}
        </button>
        {arrived && <button type="button" className="raster-walk-story" style={position}
          onClick={() => simulation.onStory(m.index)}><BookOpen size={14} aria-hidden="true"/>Open story</button>}
        </Fragment>;
      })}
    </div>
  </div>;
}
