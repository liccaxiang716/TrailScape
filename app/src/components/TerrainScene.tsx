import { mapInk } from "../maps/mapInk";
import { assetUrl } from "../siteLocation";
import { memo, Suspense, useMemo, useRef, useEffect, Component } from "react";
import type { ReactNode } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { OrbitControls, Html, RoundedBox, Line } from "@react-three/drei";
import * as THREE from "three";
import FlatWalk from "./FlatWalk";
import LandscapeModelPoster from "./LandscapeModelPoster";
import type { TerrainView } from "./landscapeView";
import TrailLevelView from "./TrailLevelView";
import TerrainWalk, { type TerrainWalkProps } from "./TerrainWalk";
import { Check, Leaf, MessageSquare } from "lucide-react";
import {
  ValleyPaths,
  RiverDetails,
  GroundDetails,
  JoshuaDetails,
} from "./LandscapeDetails";
import type { TerrainKind } from "../data";
import { checkpoints, routePoints, segments } from "../data";
import {
  heightAt,
  terrainGeometry,
  sideGeometry,
  waterGeometry,
  rand,
  canGrow,
  W,
  D,
  riverZ,
  contourGeometry,
  createTerrainMaterial,
} from "./terrain";
type Props = {
  kind: TerrainKind;
  mini?: boolean;
  modelView?: TerrainView;
  posterOnly?: boolean;
  featured?: boolean;
  hovered?: boolean;
  showRoute?: boolean;
  walk?: TerrainWalkProps;
  draw?: number;
  unlocked?: string[];
  progress?: number;
  playing?: boolean;
  mode?: string;
  selectedSegment?: number | null;
  onSegment?: (i: number) => void;
  onCheckpoint?: (i: number) => void;
  resetKey?: number;
  zoom?: number;
  labels?: boolean;
  topographic?: boolean;
  selectedCheckpoint?: number | null;
  showCheckpoints?: boolean;
};
export const routeCurve = new THREE.CatmullRomCurve3(
  routePoints.map(
    ([x, z]) => new THREE.Vector3(x, heightAt("yosemite", x, z) + 0.075, z),
  ),
);
function Trees({
  kind,
  mini = false,
  rich = 0,
}: {
  kind: TerrainKind;
  mini?: boolean;
  rich?: number;
}) {
  const ref = useRef<THREE.InstancedMesh>(null),
    trunk = useRef<THREE.InstancedMesh>(null),
    crown = useRef<THREE.InstancedMesh>(null);
  const points = useMemo(() => {
    const a: { x: number; z: number; s: number }[] = [];
    for (let i = 0; i < (mini ? 720 : 2600) + rich * 60; i++) {
      const x = (rand(i * 6 + 3) - 0.5) * (W - 0.15),
        z = (rand(i * 8 + 19) - 0.5) * (D - 0.15);
      if (canGrow(kind, x, z)) a.push({ x, z, s: 0.075 + rand(i + 62) * 0.11 });
    }
    return a;
  }, [kind, mini, rich]);
  useEffect(() => {
    const m = new THREE.Object3D(),
      c = new THREE.Color();
    points.forEach(({ x, z, s }, i) => {
      const h = heightAt(kind, x, z);
      m.position.set(x, h + s * 0.85, z);
      m.scale.set(s * 0.76, s * 2.3, s * 0.76);
      m.rotation.y = rand(i) * 6;
      m.updateMatrix();
      ref.current?.setMatrixAt(i, m.matrix);
      c.set(["#2e5b3c", "#3b7044", "#4f7d45", "#66874a"][i % 4]);
      ref.current?.setColorAt(i, c);
      m.position.y = h + s * 0.56;
      m.scale.set(s * 0.84, s * 1.38, s * 0.84);
      m.updateMatrix();
      crown.current?.setMatrixAt(i, m.matrix);
      crown.current?.setColorAt(i, c);
      m.position.y = h + s * 0.15;
      m.scale.set(s * 0.1, s * 0.6, s * 0.1);
      m.updateMatrix();
      trunk.current?.setMatrixAt(i, m.matrix);
    });
    if (ref.current) {
      ref.current.instanceMatrix.needsUpdate = true;
      if (ref.current.instanceColor)
        ref.current.instanceColor.needsUpdate = true;
    }
    if (trunk.current) trunk.current.instanceMatrix.needsUpdate = true;
    if (crown.current) {
      crown.current.instanceMatrix.needsUpdate = true;
      if (crown.current.instanceColor)
        crown.current.instanceColor.needsUpdate = true;
    }
  }, [points]);
  return (
    <>
      <instancedMesh
        ref={ref}
        args={[undefined, undefined, points.length]}
        castShadow
      >
        <coneGeometry args={[1, 1, mini ? 8 : 12, 2]} />
        <meshStandardMaterial roughness={1} />
      </instancedMesh>
      <instancedMesh
        ref={crown}
        args={[undefined, undefined, points.length]}
        castShadow
      >
        <coneGeometry args={[1, 1, mini ? 8 : 12, 2]} />
        <meshStandardMaterial roughness={1} />
      </instancedMesh>
      <instancedMesh ref={trunk} args={[undefined, undefined, points.length]}>
        <cylinderGeometry args={[0.8, 1, 1, 5]} />
        <meshStandardMaterial color="#765e40" />
      </instancedMesh>
    </>
  );
}
function Details({
  kind,
  mini = false,
}: {
  kind: TerrainKind;
  mini?: boolean;
}) {
  const rocks = useMemo(
    () =>
      Array.from(
        { length: kind === "joshua" ? 36 : kind === "acadia" ? 20 : 8 },
        (_, i) => {
          const x = (rand(i * 9 + 3) - 0.5) * 5.6,
            z = (rand(i * 5 + 48) - 0.5) * 3.8;
          return { x, z, s: 0.1 + rand(i * 12) * 0.27 };
        },
      ),
    [kind],
  );
  return (
    <>
      {kind === "acadia" &&
        rocks.map(({ x, z, s }, i) => (
          <mesh
            key={i}
            position={[x, heightAt(kind, x, z) + s * 0.4, z]}
            scale={[s * 1.2, s, s]}
            rotation={[i * 0.5, i, 0]}
            castShadow
          >
            <dodecahedronGeometry args={[1, 0]} />
            <meshStandardMaterial color="#a8aca4" flatShading roughness={1} />
          </mesh>
        ))}
      {kind === "minnewaska" && (
        <mesh
          rotation={[-Math.PI / 2, 0, -0.3]}
          position={[-0.7, 0.53, -0.35]}
          scale={[0.72, 0.42, 1]}
        >
          <circleGeometry args={[1, 40]} />
          <meshStandardMaterial color="#7d9b9a" roughness={0.6} />
        </mesh>
      )}
      {kind === "joshua" && <JoshuaDetails mini={mini} />}
    </>
  );
}
function Terrain({
  kind,
  mini,
  unlocked = [],
  topographic = false,
}: {
  kind: TerrainKind;
  mini?: boolean;
  unlocked?: string[];
  topographic?: boolean;
}) {
  const geo = useMemo(
    () => terrainGeometry(kind, mini ? 94 : 260, unlocked.length),
    [kind, mini, unlocked.length],
  );
  const sides = useMemo(() => sideGeometry(kind), [kind]);
  const water = useMemo(() => waterGeometry(kind), [kind]);
  const banks = useMemo(() => waterGeometry(kind, true), [kind]);
  const contours = useMemo(
    () => (topographic ? contourGeometry(kind) : null),
    [kind, topographic],
  );
  const surface = useMemo(() => createTerrainMaterial(kind), [kind]);
  const section = useMemo(() => createTerrainMaterial(kind, true), [kind]);
  useEffect(() => () => section.dispose(), [section]);
  useEffect(
    () => () => {
      surface.dispose();
    },
    [surface],
  );
  useEffect(
    () => () => {
      contours?.dispose();
    },
    [contours],
  );
  useEffect(
    () => () => {
      geo.dispose();
    },
    [geo],
  );
  useEffect(
    () => () => {
      sides.dispose();
      water.dispose();
      banks.dispose();
    },
    [sides, water, banks],
  );
  return (
    <group>
      <RoundedBox
        args={[W, 0.18, D]}
        radius={0.08}
        smoothness={3}
        position={[0, -0.59, 0]}
      >
        <meshStandardMaterial color="#e4ddc8" roughness={1} />
      </RoundedBox>
      <mesh geometry={sides} material={section} castShadow receiveShadow />
      <mesh geometry={geo} material={surface} castShadow receiveShadow />
      {contours && (
        <lineSegments geometry={contours}>
          <lineBasicMaterial
            color="#526c43"
            transparent
            opacity={0.3}
            depthWrite={false}
          />
        </lineSegments>
      )}
      {["yosemite", "zion", "grand"].includes(kind) && (
        <mesh geometry={banks}>
          <meshStandardMaterial
            color="#c5b383"
            roughness={1}
            side={THREE.DoubleSide}
          />
        </mesh>
      )}
      {["yosemite", "zion", "grand"].includes(kind) && (
        <mesh geometry={water}>
          <meshStandardMaterial
            color={unlocked.includes("river") ? "#357e8c" : "#4b96a5"}
            roughness={0.9}
            side={THREE.DoubleSide}
          />
        </mesh>
      )}
      {kind === "acadia" && (
        <mesh position={[0, 0.21, 1.17]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[W, 2.21]} />
          <meshStandardMaterial color="#5b95a6" roughness={0.6} />
        </mesh>
      )}
      <Trees kind={kind} mini={mini} rich={unlocked.includes("pine") ? 4 : 0} />
      <Details kind={kind} mini={mini} />
      <GroundDetails kind={kind} mini={mini} />
      {kind === "yosemite" && <RiverDetails mini={mini} />}
      {kind === "yosemite" && !mini && <ValleyPaths />}
      {unlocked.includes("meadow") &&
        Array.from({ length: 28 }, (_, i) => {
          const x = -2.5 + rand(i * 8) * 1.4,
            z = 0.4 + rand(i * 13) * 0.5;
          return (
            <mesh key={i} position={[x, heightAt(kind, x, z) + 0.06, z]}>
              <sphereGeometry args={[0.026, 4, 3]} />
              <meshStandardMaterial color={i % 2 ? "#e3cd8e" : "#e3dcca"} />
            </mesh>
          );
        })}
      {unlocked.includes("wildlife") && (
        <Html position={[1.1, 0.9, 0.04]} center>
          <span className="wildlife-sign">⌁</span>
        </Html>
      )}
      {unlocked.includes("granite") && (
        <Line
          points={Array.from({ length: 25 }, (_, i) => {
            const x = 1.1 + i * 0.05,
              z = -1.4;
            return [x, heightAt(kind, x, z) + 0.02, z] as [
              number,
              number,
              number,
            ];
          })}
          color="#e6dfcb"
          lineWidth={1}
        />
      )}
    </group>
  );
}
const cuts = [0, 2, 5, 7, 10, 14];
function Route({
  draw = 1,
  selectedSegment,
  onSegment,
}: {
  draw?: number;
  selectedSegment?: number | null;
  onSegment?: (i: number) => void;
}) {
  return (
    <>
      {segments.map((s, i) => {
        const points = routePoints
          .slice(cuts[i], cuts[i + 1] + 1)
          .map(
            ([x, z]) =>
              new THREE.Vector3(x, heightAt("yosemite", x, z) + 0.065, z),
          );
        const curve = new THREE.CatmullRomCurve3(points);
        const local = Math.max(0, Math.min(1, draw * 5 - i));
        if (local === 0) return null;
        const v = curve
          .getPoints(65)
          .slice(0, Math.max(2, Math.ceil(local * 66)))
          .map(
            (p) =>
              new THREE.Vector3(
                p.x,
                heightAt("yosemite", p.x, p.z) + 0.065,
                p.z,
              ),
          );
        return (
          <group key={i}>
            <Line
              points={v}
              color={mapInk.casing} toneMapped={false}
              lineWidth={selectedSegment === i ? 5.8 : 4.6}
            />
            <Line
              points={v}
              color={selectedSegment === i ? mapInk.route : s.color} toneMapped={false}
              lineWidth={selectedSegment === i ? 3.25 : 2.35}
            />
            <mesh
              onClick={(e) => {
                e.stopPropagation();
                onSegment?.(i);
              }}
              onPointerOver={(e) => {
                e.stopPropagation();
                document.body.style.cursor = "pointer";
              }}
              onPointerOut={() => {
                document.body.style.cursor = "auto";
              }}
            >
              <tubeGeometry
                args={[new THREE.CatmullRomCurve3(v), 64, 0.085, 5, false]}
              />
              <meshBasicMaterial transparent opacity={0} depthWrite={false} />
            </mesh>
          </group>
        );
      })}
      {draw > 0.98 && (
        <>
          <Html position={[-2.6, 0.3, 0.6]} center>
            <span className="trail-endpoint">S</span>
          </Html>
          <Html position={[2.45, 0.4, 0.8]} center>
            <span className="trail-endpoint finish">F</span>
          </Html>
        </>
      )}
    </>
  );
}
function CameraRig({
  progress = 0,
  playing,
  mode,
  resetKey,
  zoom = 1,
  topographic = false,
}: {
  progress?: number;
  playing?: boolean;
  mode?: string;
  resetKey?: number;
  zoom?: number;
  topographic?: boolean;
}) {
  const { camera, controls } = useThree();
  const prev = useRef(0);
  useEffect(() => {
    camera.position.set(
      topographic ? 0.08 : mode === "trail" ? 5.4 : 6.8,
      topographic ? 13 : mode === "trail" ? 10.5 : 7.6,
      topographic ? 0.25 : mode === "trail" ? 8 : 9.4,
    );
    if (controls) {
      const c = controls as unknown as {
        target: THREE.Vector3;
        update: () => void;
      };
      c.target.set(0, 0.45, 0);
      c.update();
    }
    camera.lookAt(0, 0.45, 0);
  }, [resetKey, mode, topographic, camera, controls]);
  useEffect(() => {
    if (prev.current === zoom) return;
    const factor = prev.current === 0 ? 1 : prev.current / zoom;
    camera.position.multiplyScalar(factor);
    prev.current = zoom;
  }, [zoom, camera]);
  useFrame((_, delta) => {
    if (!playing) return;
    const p = routeCurve.getPointAt(progress);
    const desired = p
      .clone()
      .add(
        new THREE.Vector3(
          topographic ? 0.03 : 4.5,
          topographic ? 9 : 6.5,
          topographic ? 0.15 : 7.5,
        ),
      );
    camera.position.lerp(desired, Math.min(1, delta * 1.2));
    if (controls) {
      const c = controls as unknown as {
        target: THREE.Vector3;
        update: () => void;
      };
      c.target.lerp(p, delta * 1.3);
      c.update();
    }
  });
  return null;
}
function MiniCamera({ kind, modelView }: { kind: TerrainKind; modelView?: TerrainView }) {
  const { camera, size, invalidate } = useThree();
  const points = useMemo(() => {
    const samples: THREE.Vector3[] = [];
    for (let i = 0; i <= 30; i++) {
      for (let j = 0; j <= 22; j++) {
        const x = (i / 30 - .5) * W, z = (j / 22 - .5) * D;
        samples.push(new THREE.Vector3(x, heightAt(kind, x, z) + .3, z));
        if (i === 0 || i === 30 || j === 0 || j === 22) samples.push(new THREE.Vector3(x, -.7, z));
      }
    }
    return samples;
  }, [kind]);
  useEffect(() => {
    const c = camera as THREE.OrthographicCamera;
    const bearing = THREE.MathUtils.degToRad(modelView?.bearing ?? 0);
    if (modelView?.overhead) {
      c.position.set(0, 17, .001);
    } else {
      c.position.set(7.5 * Math.cos(bearing) + 11 * Math.sin(bearing), 8.5,
        11 * Math.cos(bearing) - 7.5 * Math.sin(bearing));
    }
    const target = new THREE.Vector3(0, 0.3, 0);
    c.lookAt(target);
    c.updateMatrixWorld();
    const box = new THREE.Box3();
    const projected = new THREE.Vector3();
    for (const point of points) box.expandByPoint(projected.copy(point).applyMatrix4(c.matrixWorldInverse));
    const extent = box.getSize(new THREE.Vector3()),
      center = box.getCenter(new THREE.Vector3()),
      right = new THREE.Vector3().setFromMatrixColumn(c.matrixWorld, 0),
      up = new THREE.Vector3().setFromMatrixColumn(c.matrixWorld, 1),
      shift = right.multiplyScalar(center.x).add(up.multiplyScalar(center.y));
    c.position.add(shift);
    c.lookAt(target.add(shift));
    c.zoom = (modelView?.zoom ?? 1) * Math.min(
      (size.width * 0.9) / extent.x,
      (size.height * 0.92) / extent.y,
    );
    c.updateProjectionMatrix();
    invalidate();
  }, [camera, size.width, size.height, points, modelView, invalidate]);
  return null;
}
function Model(props: Props & { fixed?: boolean }) {
  const ref = useRef<THREE.Group>(null);
  const { invalidate } = useThree();
  useEffect(() => invalidate(), [props.hovered, invalidate]);
  useFrame((_, delta) => {
    if (ref.current && props.mini && !props.fixed) {
      const target = props.hovered ? 0.1 : -0.14;
      ref.current.rotation.y = THREE.MathUtils.damp(
        ref.current.rotation.y,
        target,
        5,
        delta,
      );
      if (Math.abs(ref.current.rotation.y - target) > 0.001) invalidate();
    }
  });
  const p = routeCurve.getPointAt(props.progress || 0);
  return (
    <>
      <ambientLight intensity={0.52} />
      <hemisphereLight args={["#fff7e7", "#69805c", 0.85]} />
      <directionalLight
        position={[-4, 9, 4]}
        intensity={2.25}
        castShadow
        shadow-mapSize-width={props.mini ? 512 : 2048}
        shadow-mapSize-height={props.mini ? 512 : 2048}
        shadow-camera-left={-6}
        shadow-camera-right={6}
        shadow-camera-top={6}
        shadow-camera-bottom={-6}
        shadow-normalBias={0.012}
        shadow-bias={-0.0002}
        shadow-radius={3}
      />
      <directionalLight
        position={[5, 4, -5]}
        intensity={0.42}
        color="#d7e3dc"
      />
      <group ref={ref} rotation={props.fixed ? [0, -0.14, 0] : undefined}>
        <Terrain
          kind={props.kind}
          mini={props.mini}
          unlocked={props.unlocked}
          topographic={props.topographic}
        />
        {props.showRoute && (
          <Route
            draw={props.draw}
            selectedSegment={props.selectedSegment}
            onSegment={props.onSegment}
          />
        )}
        {!props.mini &&
          props.showCheckpoints !== false &&
          checkpoints.map((c, i) => (
            <Html
              key={c.id}
              position={[
                c.position[0],
                heightAt("yosemite", ...c.position) + 0.35,
                c.position[1],
              ]}
              center
              zIndexRange={[12, 5]}
            >
              <button
                className={`checkpoint-pin community-pin ${props.unlocked?.includes(c.id) ? "unlocked" : ""} ${props.selectedCheckpoint === i ? "pin-selected" : ""}`}
                aria-label={`Community notes at ${c.title}`}
                title={`${c.title} · Community notes`}
                onClick={() => props.onCheckpoint?.(i)}
              >
                {props.unlocked?.includes(c.id) ? (
                  <Check size={12} />
                ) : (
                  <MessageSquare size={12} />
                )}
                <span>{String(i + 1).padStart(2, "0")}</span>
              </button>
            </Html>
          ))}
        {props.progress !== undefined && props.showRoute && (
          <group position={p}>
            <mesh position={[0, 0.14, 0]}>
              <sphereGeometry args={[0.085, 16, 12]} />
              <meshStandardMaterial
                color={mapInk.casing}
                emissive={mapInk.route}
                emissiveIntensity={0.2}
              />
            </mesh>
            <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.02, 0]}>
              <ringGeometry args={[0.12, 0.18, 24]} />
              <meshBasicMaterial color={mapInk.route} side={THREE.DoubleSide} />
            </mesh>
          </group>
        )}
        {!props.mini && props.labels && props.kind === "yosemite" && (
          <>
            <Html
              position={[
                -1.55,
                heightAt("yosemite", -1.55, -1.48) + 0.18,
                -1.48,
              ]}
              center
            >
              <span className="landmark-label">EL CAPITAN</span>
            </Html>
            <Html
              position={[1.58, heightAt("yosemite", 1.58, -1.58) + 0.16, -1.58]}
              center
            >
              <span className="landmark-label">HALF DOME</span>
            </Html>
            <Html
              position={[-2.05, heightAt("yosemite", -2.05, -1.0) + 0.2, -1.0]}
              center
            >
              <span className="landmark-label secondary-landmark">
                YOSEMITE FALLS
              </span>
            </Html>
            <Html position={[0.6, 0.24, 0.82]} center>
              <span className="landmark-label secondary-landmark">
                SENTINEL MEADOW
              </span>
            </Html>
            <Html position={[-0.6, 0.25, riverZ(-0.6)]} center>
              <span className="river-label">Merced River</span>
            </Html>
          </>
        )}
        {!props.mini && props.labels && props.kind === "joshua" && (
          <>
            <Html
              position={[-1.65, heightAt("joshua", -1.65, -1.15) + 0.27, -1.15]}
              center
            >
              <span className="landmark-label">GRANITE OUTCROPS</span>
            </Html>
            <Html position={[-0.12, 0.36, -0.16]} center>
              <span className="river-label">Seasonal basin</span>
            </Html>
            <Html position={[1.45, 0.67, 0.48]} center>
              <span className="landmark-label secondary-landmark">
                JOSHUA TREE WOODLAND
              </span>
            </Html>
          </>
        )}
      </group>
      <mesh
        rotation={[-Math.PI / 2, 0, 0]}
        position={[0, -0.7, 0]}
        receiveShadow
      >
        <planeGeometry args={[200, 200]} />
        <shadowMaterial transparent opacity={0.13} />
      </mesh>
      {!props.mini && (
        <>
          <OrbitControls
            makeDefault
            enablePan={false}
            minDistance={4.8}
            maxDistance={22}
            minPolarAngle={0.03}
            maxPolarAngle={1.35}
            enableRotate={!props.topographic}
            enableDamping
            dampingFactor={0.08}
            enabled={!props.playing}
          />
          <CameraRig {...props} />
        </>
      )}
    </>
  );
}
// Dragging changes the camera. The geometry and lighting stay mounted between angles.
const OrbitModel = memo(function OrbitModel({kind}: {kind: TerrainKind}) {
  return <Model kind={kind} mini fixed/>;
});

class SceneBoundary extends Component<
  { children: ReactNode; fallback?: ReactNode },
  { error: boolean }
> {
  state = { error: false };
  static getDerivedStateFromError() {
    return { error: true };
  }
  render() {
    if (this.state.error && this.props.fallback) {
      return this.props.fallback;
    }
    return this.state.error ? (
      <div className="scene-fallback">
        <Leaf size={28} />
        <p>3D terrain requires WebGL.</p>
      </div>
    ) : (
      this.props.children
    );
  }
}
function MiniPoster({kind}:{kind: TerrainKind}) {
  return <img className="atlas-mini-poster" src={assetUrl(`/relief/${kind}-mini.webp`)} alt="" />;
}
export default function TerrainScene(props: Props) {
  if (props.walk?.simulation?.trailLevel) {
    const lens = {walk:props.walk, progress:props.progress ?? 0, zoom:props.zoom, resetKey:props.resetKey};
    if (typeof WebGL2RenderingContext === "undefined") return <TrailLevelView {...lens} software/>;
    return <SceneBoundary key="trail-level" fallback={<TrailLevelView {...lens} software/>}><TrailLevelView {...lens}/></SceneBoundary>;
  }
  const poster = props.modelView ? <LandscapeModelPoster kind={props.kind} view={props.modelView}/> :
    props.mini ? <MiniPoster kind={props.kind}/> : undefined;
  if (props.posterOnly || (props.modelView && typeof WebGL2RenderingContext === "undefined")) return poster;
  const fallback = props.walk ? <FlatWalk {...props.walk} labels={props.labels} progress={props.progress} topographic={props.topographic} zoom={props.zoom} resetKey={props.resetKey}/> : poster;
  return (
    <SceneBoundary fallback={fallback}>
      <Suspense
        fallback={poster ?? <div className="scene-loading">Shaping the landscape…</div>}
      >
        <Canvas
          style={props.mini ? undefined : { position: "absolute", inset: 0 }}
          frameloop={props.walk?.simulation?.playing || (!props.mini && !props.walk) ? "always" : "demand"}
          shadows
          dpr={[1, props.mini ? 1.5 : 2]}
          orthographic={props.mini}
          camera={
            props.mini
              ? { position: [7.5, 8.5, 11], zoom: 34, near: 0.1, far: 100 }
              : { position: [7.6, 8.2, 10.4], fov: 35, near: 0.1, far: 100 }
          }
          gl={{
            antialias: true,
            alpha: true,
            powerPreference: "high-performance",
          }}
          onCreated={({ gl }) => {
            gl.setClearColor("#f5f3eb", 0);
            gl.toneMapping = props.walk ? THREE.NoToneMapping : THREE.ACESFilmicToneMapping;
            gl.toneMappingExposure = 1.02;
          }}
          fallback={fallback ??
            <div className="scene-fallback">
              Interactive terrain needs a browser with WebGL.
            </div>
          }
        >
          {props.mini && <MiniCamera kind={props.kind} modelView={props.modelView}/>}
          {props.walk
            ? <TerrainWalk {...props.walk} labels={props.labels} progress={props.progress}
                topographic={props.topographic} zoom={props.zoom} resetKey={props.resetKey} />
            : props.modelView ? <OrbitModel kind={props.kind}/> : <Model {...props} />}
        </Canvas>
      </Suspense>
    </SceneBoundary>
  );
}
