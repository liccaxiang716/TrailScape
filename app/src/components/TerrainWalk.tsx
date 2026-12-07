import { mapInk } from "../maps/mapInk";
import { assetUrl } from "../siteLocation";
import { useCallback, useEffect, useMemo, useState } from "react";
import WalkCamera from "./WalkCamera";
import WalkingHiker from "./WalkingHiker";
import { getWalkingPose } from "../maps/terrainCamera";
import "./terrain-walking.css";
import { Html, Line } from "@react-three/drei";
import { BookOpen, Flag, MessageSquare } from "lucide-react";
import { useTrail } from "../TrailContext";
import { pointAt, routeMeasure } from "../maps/routeFrame";
import { WalkGround } from "./WalkGround";
import { makeWalkSurface, surfaceGrid } from "../maps/walkSurface";
import { sourceWalkKey } from "../trailCatalog";
import { TerrainMomentIcon, momentType } from "./TrailMoments";
import InterestMapPin, { interestPinTitle } from "./InterestMapPin";
import type { OpenEncounter } from "./FieldEncounter";
import type { TrailPlan } from "../planning/trailPlan";


export type TerrainWalkProps = {
  plan: TrailPlan;
  landscapeOnly?: boolean;
  showTrace?: boolean;
  community: boolean;
  labels?: boolean;
  topographic?: boolean;
  zoom?: number;
  resetKey?: number;
  progress?: number;
  selected: number | null;
  onPlace: (index: number) => void;
  onEncounter?: OpenEncounter;
  simulation?: {
    trailLevel?: boolean;
    lookResetKey?: number;
    playing: boolean;
    follow: boolean;
    arrived: number | null;
    onStory: (index: number) => void;
    onOrbit: () => void;
  };
};
export default function TerrainWalk({
  plan,
  landscapeOnly,
  showTrace = !landscapeOnly,
  community,
  labels,
  selected,
  onPlace, onEncounter, simulation,
  progress,
  topographic = false,
  zoom = 1,
  resetKey,
}: TerrainWalkProps) {
  const trail = useTrail();
  const key = sourceWalkKey(trail);
  const baseSurface = useMemo(() => makeWalkSurface(surfaceGrid(key)), [key]);
  const [detail, setDetail] = useState<{ key: string; grid: typeof baseSurface } | null>(null);
  useEffect(() => {
    const abort = new AbortController();
    async function loadDetail() {
      try {
        const response = await fetch(assetUrl(`/terrain/${key}.bin`), { signal: abort.signal });
        if (!response.ok) return;
        const grid = makeWalkSurface(surfaceGrid(key), await response.arrayBuffer());
        if (!abort.signal.aborted) setDetail({ key, grid });
      } catch { /* Keep the registered base DEM available offline. */ }
    }
    void loadDetail();
    return () => abort.abort();
  }, [key]);
  const surface = detail?.key === key ? detail.grid : baseSurface;
  const { route, pins, measured } = useMemo(() => ({
    route: surface.drape(trail.geography.geographicRoute, .022),
    pins: trail.geography.geographicCheckpoints.map(p => surface.point(p.coordinates, .085)),
    measured: routeMeasure(trail.geography.geographicRoute),
  }), [trail, surface]);
  const sample = useCallback((fraction: number) => getWalkingPose(surface, trail.geography.geographicRoute, measured, fraction), [surface, trail, measured]);
  const practicing = Boolean(simulation);
  const pose = useMemo(() => practicing && progress !== undefined ? sample(progress) : undefined, [practicing, progress, sample]);
  const [reducedMotion, setReducedMotion] = useState(() => typeof window !== "undefined" && Boolean(window.matchMedia?.("(prefers-reduced-motion: reduce)").matches));
  useEffect(() => {
    const query = window.matchMedia?.("(prefers-reduced-motion: reduce)");
    const update = () => setReducedMotion(Boolean(query?.matches));
    query?.addEventListener?.("change", update);
    return () => query?.removeEventListener?.("change", update);
  }, []);
  const cursor =
    practicing || progress === undefined
      ? null
      : surface.point(
          pointAt(
            trail.geography.geographicRoute,
            measured.cumulative,
            measured.total,
            progress,
          ),
          0.16,
        );
  return (
    <group>
      <hemisphereLight args={["#fff8ec", "#9fa99e", topographic ? 2.1 : 1.6]} />
      <directionalLight position={[-4, 7, 3.5]} color="#fff7e9" intensity={topographic ? .9 : 1.4}
        castShadow={!topographic} shadow-mapSize-width={1024} shadow-mapSize-height={1024}
        shadow-camera-left={-4.8} shadow-camera-right={4.8} shadow-camera-top={4.8} shadow-camera-bottom={-4.8}
        shadow-camera-near={.1} shadow-camera-far={22} shadow-normalBias={.014} shadow-bias={-.00035} />
      <WalkGround surface={surface} routeId={key} topographic={topographic} />
      <WalkCamera surface={baseSurface} relief={simulation ? surface : undefined} topographic={topographic} zoom={zoom} resetKey={resetKey}
        pose={simulation?.follow ? pose : undefined} reducedMotion={reducedMotion} onOrbit={simulation?.onOrbit} />
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -.075, 0]} receiveShadow>
        <planeGeometry args={[24, 24]} /><shadowMaterial transparent opacity={.16} />
      </mesh>
      {showTrace && <>
        <Line points={route} color={mapInk.casing} lineWidth={4.6} toneMapped={false} renderOrder={1} depthWrite={false} />
        <Line points={route} color={mapInk.route} lineWidth={2.35} toneMapped={false} renderOrder={2} depthWrite={false} />
      </>}
      {showTrace && <Html center position={route[0]} zIndexRange={[2, 1]} style={{pointerEvents: "none"}}>
        <span className="terrain-trailhead" title={trail.geography.mappedRouteInfo.trailhead}>
          <Flag aria-hidden="true" size={12} /><span>{labels ? "Trailhead" : ""}</span>
        </span>
      </Html>}
      {simulation && progress !== undefined && <WalkingHiker sample={sample} progress={progress} playing={simulation.playing} reducedMotion={reducedMotion}/>}
      {!simulation && cursor && (
        <mesh position={cursor}>
          <sphereGeometry args={[0.105, 16, 12]} />
          <meshStandardMaterial
            color="#a8c1dc"
            emissive={mapInk.route}
            emissiveIntensity={0.3}
          />
        </mesh>
      )}
      {plan.moments.map((m) => {
        const personal = !landscapeOnly && !community && m.observations.length > 0;
        const arrived = simulation?.arrived === m.index;
        return <Html key={m.id} position={pins[m.index]} center className={simulation ? "walk-scene-pin" : undefined} zIndexRange={arrived ? [12, 12] : selected === m.index ? [10, 10] : personal ? [9, 8] : [7, 3]}>
          <button
            type="button"
            data-place={momentType(m.kind)}
            data-arrived={arrived || undefined}
            className={`terrain-moment-pin ${community ? "is-note" : ""} ${!landscapeOnly && m.pauseMinutes ? "is-pick" : ""} ${personal ? "has-interest-pin" : ""}`}
            data-stop-id={personal ? m.id : undefined}
            aria-pressed={selected === m.index}
            title={personal ? interestPinTitle(m) : community ? m.place : m.name}
            aria-description={personal ? interestPinTitle(m) : undefined}
            aria-label={
              arrived ? `Open story at ${m.place}` : community
                ? `Community notes at ${m.place}`
                : `Along the Way: ${m.name}`
            }
            onPointerDown={(event) => event.stopPropagation()}
            onClick={() => arrived ? simulation.onStory(m.index) : onPlace(m.index)}
          >
            {community ? (
              <MessageSquare size={16} />
            ) : personal ? <InterestMapPin moment={m} onSpecies={onEncounter ? id => onEncounter(trail.id, m.id, id) : undefined} /> : (
              <TerrainMomentIcon moment={m} />
            )}
          </button>
          {arrived && <button type="button" className="walk-story-cta" onPointerDown={event => event.stopPropagation()} onClick={() => simulation.onStory(m.index)}>
            <BookOpen size={14} aria-hidden="true"/> Open story
          </button>}
          {labels && !arrived && (m.index === 1 || selected === m.index) && <span className="walk-place-label">{m.place}</span>}
        </Html>;
      })}
    </group>
  );
}
