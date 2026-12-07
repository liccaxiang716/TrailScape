import { mapInk } from "../maps/mapInk";
import { assetUrl } from "../siteLocation";
import { Suspense, useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import { Canvas, useThree } from "@react-three/fiber";
import { BookOpen, Compass } from "lucide-react";
import { BufferGeometry, Color, DoubleSide, Float32BufferAttribute, NoToneMapping, type PerspectiveCamera } from "three";
import { useTrail } from "../TrailContext";
import { sourceWalkKey } from "../trailCatalog";
import { routeMeasure } from "../maps/routeFrame";
import { makeWalkSurface, surfaceGrid } from "../maps/walkSurface";
import { eyeProjection, maxLookPitch, ribbonRange, trailEyes, trailRibbon, visibleFromTrail, type EyeSurface, type TrailEyes, type TrailRibbon } from "../maps/trailEye";
import { drawEyeTerrain } from "../maps/trailEyeRaster";
import { WalkGround } from "./WalkGround";
import { TerrainMomentIcon } from "./TrailMoments";
import type { TerrainWalkProps } from "./TerrainWalk";
import "./trail-eye.css";

type FrameProps = {surface:EyeSurface; view:TrailEyes; ribbon:TrailRibbon; progress:number; routeId:string};

function TrailLevelWorld({surface, view, ribbon, progress, routeId}: FrameProps) {
  const {camera, invalidate} = useThree();
  useLayoutEffect(() => {
    const perspective = camera as PerspectiveCamera;
    perspective.near = view.near;
    perspective.far = Math.hypot(surface.width, surface.depth) * 1.5;
    perspective.fov = view.fov;
    perspective.updateProjectionMatrix();
    perspective.position.set(...view.eye);
    const [x, y, z] = view.eye;
    perspective.lookAt(x + Math.sin(view.yaw) * Math.cos(view.pitch), y + Math.sin(view.pitch), z + Math.cos(view.yaw) * Math.cos(view.pitch));
    perspective.updateMatrixWorld();
    invalidate();
  }, [view, surface, camera, invalidate]);
  const strip = useMemo(() => {
    const count = ribbon.rows.length - 1;
    const vertices = new Float32Array(count * 54);
    const colors = new Float32Array(vertices.length);
    const casing = new Color(mapInk.casing);
    const inks = [casing, new Color(mapInk.route), casing];
    let offset = 0;
    for (let row = 0; row < count; row++) {
      const a = ribbon.rows[row].edges, b = ribbon.rows[row + 1].edges;
      for (let band = 0; band < inks.length; band++) {
        const next = band + 1;
        for (const point of [a[band], b[band], b[next], b[next], a[next], a[band]]) {
          vertices.set(point, offset);
          inks[band].toArray(colors, offset);
          offset += 3;
        }
      }
    }
    const geometry = new BufferGeometry();
    geometry.setAttribute("position", new Float32BufferAttribute(vertices, 3));
    geometry.setAttribute("color", new Float32BufferAttribute(colors, 3));
    return geometry;
  }, [ribbon]);
  useLayoutEffect(() => {
    const range = ribbonRange(ribbon, progress);
    strip.setDrawRange(range.start * 18, (range.end - range.start) * 18);
    invalidate();
  }, [strip, ribbon, progress, invalidate]);
  useEffect(() => () => strip.dispose(), [strip]);
  const distance = Math.hypot(surface.width, surface.depth);
  return <>
    <fog attach="fog" args={[routeId.startsWith("joshua") ? "#deceb8" : "#c8d7d3", distance * .17, distance * 1.45]}/>
    <hemisphereLight args={["#fffcef", "#abb1a3", 1.7]}/>
    <directionalLight color="#fff4df" intensity={1.05} position={[-4, 7, 3]}/>
    <WalkGround surface={surface} routeId={routeId} topographic={false} groundLevel/>
    <mesh geometry={strip} name="Personalized trail guide"><meshBasicMaterial transparent opacity={.9} vertexColors toneMapped={false} side={DoubleSide} polygonOffset polygonOffsetFactor={-1} polygonOffsetUnits={-1}/></mesh>
  </>;
}

function TrailLevelRaster({surface, view, ribbon, progress, routeId, width, height}: FrameProps & {width:number; height:number}) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [aerial, setAerial] = useState<{id:string; pixels:ImageData} | null>(null);
  useEffect(() => {
    let active = true;
    const photo = new Image();
    photo.crossOrigin = "anonymous";
    photo.onload = () => {
      if (!active) return;
      const img = document.createElement("canvas");
      img.width = photo.naturalWidth; img.height = photo.naturalHeight;
      const ctx = img.getContext("2d", {willReadFrequently:true});
      if (!ctx) return;
      ctx.drawImage(photo, 0, 0);
      setAerial({id:routeId, pixels:ctx.getImageData(0, 0, img.width, img.height)});
    };
    photo.onerror = () => {photo.onerror = null; if (active) photo.src = assetUrl(`/relief/${routeId}.webp`);};
    photo.src = assetUrl(`/aerial/${routeId}.webp`);
    return () => {active = false;};
  }, [routeId]);
  // The software view samples real relief and aerials at a bounded resolution on mobile.
  const ratio = Math.min(window.devicePixelRatio || 1, 720 / width, 520 / height);
  useLayoutEffect(() => {
    const ctx = canvas.current?.getContext("2d");
    if (ctx) drawEyeTerrain(ctx, surface, view, aerial?.id === routeId ? aerial.pixels : null, ribbon, progress, routeId.startsWith("joshua"));
  }, [surface, view, aerial, ribbon, progress, routeId, width, height, ratio]);
  return <canvas aria-hidden="true" className="trail-eye-raster" ref={canvas} width={Math.max(1, Math.round(width * ratio))} height={Math.max(1, Math.round(height * ratio))}/>;
}

export default function TrailLevelView({walk, progress, zoom = 1, resetKey, software = false}: {
  walk:TerrainWalkProps; progress:number; zoom?:number; resetKey?:number; software?:boolean;
}) {
  const trail = useTrail(), key = sourceWalkKey(trail), geo = trail.geography;
  const root = useRef<HTMLDivElement>(null);
  const drag = useRef<{id:number; x:number; y:number} | null>(null);
  const [look, setLook] = useState({yaw:0, pitch:0});
  const [size, setSize] = useState({width:600, height:400});
  const base = useMemo(() => makeWalkSurface(surfaceGrid(key)), [key]);
  const [detail, setDetail] = useState<{key:string; surface:EyeSurface} | null>(null);
  const surface = detail?.key === key ? detail.surface : base;
  useEffect(() => {
    const abort = new AbortController();
    (async () => {
      try {
        const response = await fetch(assetUrl(`/terrain/${key}.bin`), {signal:abort.signal});
        if (!response.ok) return;
        const precise = makeWalkSurface(surfaceGrid(key), await response.arrayBuffer());
        if (!abort.signal.aborted) setDetail({key, surface:precise});
      } catch { /* The registered base grid remains usable offline. */ }
    })();
    return () => abort.abort();
  }, [key]);
  useLayoutEffect(() => {
    const el = root.current;
    if (!el) return;
    const resize = () => {if (el.clientWidth && el.clientHeight) setSize({width:el.clientWidth, height:el.clientHeight});};
    resize();
    const observer = new ResizeObserver(resize); observer.observe(el);
    return () => observer.disconnect();
  }, []);
  useLayoutEffect(() => {
    // A blocked WebGL context can replace the focused surface after the parent
    // enters trail level. Transfer keyboard control if focus fell back to the page.
    const stage = root.current?.closest(".landscape-stage");
    if (!stage) return;
    const active = document.activeElement;
    const mayTakeFocus = active === document.body || active === root.current?.closest(".registered-terrain-view");
    const reading = stage.querySelector(".trail-level-stop,.floating-card,.moment-card") ||
      Array.from(document.querySelectorAll('[role="dialog"],dialog[open]')).some(dialog => dialog !== stage);
    if (mayTakeFocus && !reading) root.current?.focus({preventScroll:true});
  }, [software]);
  useEffect(() => {setLook({yaw:0, pitch:0});}, [key, resetKey, walk.simulation?.lookResetKey]);
  const measure = useMemo(() => routeMeasure(geo.geographicRoute), [geo]);
  const ribbon = useMemo(() => trailRibbon(surface, geo.geographicRoute, measure), [surface, geo, measure]);
  const view = useMemo(() => trailEyes(surface, geo.geographicRoute, measure, progress, look, zoom), [surface, geo, measure, progress, look, zoom]);
  const frame = {surface, view, ribbon, progress, routeId:key};
  const raster = <TrailLevelRaster {...frame} {...size}/>;
  const screen = eyeProjection(view, size.width, size.height, software);
  const stops = walk.plan.moments, active = walk.simulation?.arrived;
  const next = geo.checkpointFractions.findIndex(f => f > progress + .00001);
  const stop = active != null ? stops[active] : stops[next];
  const stopPoint = stop ? surface.point(geo.geographicCheckpoints[stop.index].coordinates, 2.1 * surface.scale) : null;
  const pin = stopPoint && screen.project(stopPoint);
  const inSight = pin && pin.x > 26 && pin.x < size.width - 26 && pin.y > 62 && pin.y < size.height - 47 && pin.depth < surface.scale * 120 && stopPoint && visibleFromTrail(surface, view.eye, stopPoint);
  const degrees = ((180 - view.yaw * 180 / Math.PI) % 360 + 360) % 360;
  const cardinal = ["N", "NE", "E", "SE", "S", "SW", "W", "NW"][Math.round(degrees / 45) % 8];
  const tilt = (yaw:number, pitch:number) => setLook(value => ({yaw:value.yaw + yaw, pitch:Math.max(-maxLookPitch, Math.min(maxLookPitch, value.pitch + pitch))}));
  const facingLabel = `${cardinal} · ${Math.round(degrees) % 360}°`;
  return <div ref={root} className="trail-eye" data-renderer={software ? "terrain" : "webgl"} style={{"--eye-horizon":Math.max(0, Math.min(100, screen.horizon / size.height * 100)) + "%"} as CSSProperties} role="group" tabIndex={0}
    aria-label="Trail-level landscape" aria-description="Drag to look. Left and right arrows turn. Page up and page down look up and down. Home faces the trail."
    onPointerDown={e => {
      if (!e.isPrimary || e.button !== 0 || (e.target as Element).closest("button")) return;
      e.currentTarget.focus({preventScroll:true}); e.currentTarget.setPointerCapture(e.pointerId); drag.current = {id:e.pointerId, x:e.clientX, y:e.clientY};
    }}
    onPointerMove={e => {
      const last = drag.current;
      if (last?.id !== e.pointerId) return;
      tilt((e.clientX - last.x) * .006, (e.clientY - last.y) * .0054);
      last.x = e.clientX; last.y = e.clientY;
    }}
    onPointerUp={() => {drag.current = null;}} onLostPointerCapture={() => {drag.current = null;}}
    onKeyDown={e => {
      if (e.target !== e.currentTarget || e.altKey || e.ctrlKey || e.metaKey) return;
      switch (e.key) {
        case "a": case "A": case "ArrowLeft": tilt(.14, 0); break;
        case "d": case "D": case "ArrowRight": tilt(-.14, 0); break;
        case "PageUp": tilt(0, .1); break;
        case "PageDown": tilt(0, -.1); break;
        case "Home": setLook({yaw:0, pitch:0}); break;
        default: return;
      }
      e.preventDefault(); e.stopPropagation();
    }}>
    {software ? raster : <Suspense fallback={raster}><Canvas frameloop="demand" dpr={[1,1.7]} camera={{fov:66, near:view.near, far:30}}
      gl={{antialias:true, alpha:true, powerPreference:"high-performance"}} fallback={raster}
      onCreated={({gl}) => {gl.setClearColor(0, 0); gl.toneMapping = NoToneMapping;}}><TrailLevelWorld {...frame}/></Canvas></Suspense>}
    <span className="trail-eye-bearing" title="Direction you are looking"><Compass size={15} aria-hidden="true"/>{facingLabel}</span>
    {stop && (active != null || inSight) && <button type="button" className="trail-eye-pin" data-arrived={active != null || undefined}
      style={active == null && pin ? {left:pin.x, top:pin.y} : undefined}
      aria-label={active != null ? `Open story at ${stop.place}` : `Along the Way: ${stop.place}`}
      onClick={() => active != null ? walk.simulation?.onStory(active) : walk.onPlace(stop.index)}>
      {active != null ? <BookOpen size={16} aria-hidden="true"/> : <TerrainMomentIcon moment={stop} size={19}/>} {active != null ? "Open story" : stop.place}
    </button>}
  </div>;
}
