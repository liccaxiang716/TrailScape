import { useCallback, useLayoutEffect, useMemo, useRef } from "react";
import { OrbitControls, OrthographicCamera } from "@react-three/drei";
import { useFrame, useThree } from "@react-three/fiber";
import { MathUtils, MOUSE, TOUCH } from "three";
import { clearFollowSightline, followView, terrainFrame } from "../maps/terrainCamera";
import type { OrbitControls as Orbit } from "three-stdlib";
import type { WalkingPose } from "./WalkingHiker";
import type { WalkSurface } from "./WalkGround";

export default function WalkCamera({ surface, relief = surface, topographic, zoom, resetKey, pose, onOrbit, reducedMotion }: {
  surface: WalkSurface; topographic: boolean; zoom: number; resetKey?: number;
  relief?: WalkSurface; pose?: WalkingPose; onOrbit?: () => void; reducedMotion?: boolean;
}) {
  const controls = useRef<Orbit>(null);
  const { camera, size, invalidate } = useThree();
  const fov = "fov" in camera ? camera.fov : 35;
  const home = useMemo(() => terrainFrame(surface, topographic, Math.max(.1, size.width / Math.max(1, size.height)), fov),
    [surface, topographic, size.width, size.height, fov]);
  const fittedZoom = size.height / home.viewHeight;
  const currentZoom = useRef(zoom);
  const appliedZoom = useRef(zoom);
  currentZoom.current = zoom;
  const tracking = useRef(false);
  const released = useRef(false);
  const bearing = useRef(0);
  const followActive = Boolean(pose);
  const practicing = Boolean(onOrbit);
  useLayoutEffect(() => {
    tracking.current = false;
    released.current = false;
    invalidate();
  }, [followActive, camera, resetKey, invalidate]);

  useLayoutEffect(() => {
    const orbit = controls.current;
    if (followActive || !orbit || Boolean("isOrthographicCamera" in camera) !== topographic) return;
    orbit.enableDamping = false;
    orbit.update();
    orbit.target.copy(home.target);
    if ("isOrthographicCamera" in camera) {
      camera.zoom = fittedZoom * currentZoom.current;
      camera.updateProjectionMatrix();
      camera.position.copy(home.target).addScaledVector(home.direction, home.distance);
    } else {
      camera.position.copy(home.target).addScaledVector(home.direction, home.distance / currentZoom.current);
    }
    camera.lookAt(orbit.target);
    orbit.update();
    orbit.enableDamping = true;
    appliedZoom.current = currentZoom.current;
    invalidate();
  }, [camera, home, resetKey, topographic, fittedZoom, practicing, invalidate]);

  useLayoutEffect(() => {
    const orbit = controls.current;
    if (!orbit || zoom === appliedZoom.current) return;
    if (pose) {
      appliedZoom.current = zoom;
      invalidate();
      return;
    }
    if ("isOrthographicCamera" in camera) {
      camera.zoom = MathUtils.clamp(camera.zoom * zoom / appliedZoom.current, orbit.minZoom, orbit.maxZoom);
      camera.updateProjectionMatrix();
    } else {
      const offset = camera.position.clone().sub(orbit.target);
      const next = MathUtils.clamp(offset.length() * appliedZoom.current / zoom, orbit.minDistance, orbit.maxDistance);
      camera.position.copy(orbit.target).add(offset.setLength(next));
    }
    appliedZoom.current = zoom;
    orbit.update();
    invalidate();
  }, [zoom, camera, invalidate]);

  useFrame((_, dt) => {
    const orbit = controls.current;
    if (!pose || !orbit || released.current || Boolean("isOrthographicCamera" in camera) !== topographic) return;
    const delta = Math.min(dt, .1);
    const entering = !tracking.current;
    const destination = reducedMotion ? Math.atan2(-home.direction.x, -home.direction.z) : pose.heading;
    const turn = destination - bearing.current;
    const turnLeft = Math.atan2(Math.sin(turn), Math.cos(turn));
    bearing.current = entering || reducedMotion ? destination : bearing.current + turnLeft * (1 - Math.exp(-3.6 * delta));
    const frame = followView(relief, pose.point, bearing.current, size.width / Math.max(1, size.height), zoom);
    const blend = entering || reducedMotion ? 1 : 1 - Math.exp(-10 * delta);
    orbit.target.lerp(frame.target, blend);
    if ("isOrthographicCamera" in camera) {
      camera.zoom = size.height / frame.height;
      camera.updateProjectionMatrix();
      camera.position.set(orbit.target.x, orbit.target.y + home.distance, orbit.target.z);
    } else {
      camera.position.lerp(frame.eye, blend);
      clearFollowSightline(relief, orbit.target, camera.position);
    }
    orbit.update();
    tracking.current = true;
    if (Math.abs(turnLeft) > .001 || orbit.target.distanceToSquared(frame.target) > .000001 ||
      (!topographic && camera.position.distanceToSquared(frame.eye) > .000001)) invalidate();
  });

  const limitPan = useCallback(() => {
    const orbit = controls.current;
    if (!orbit) return;
    const x = MathUtils.clamp(orbit.target.x, -surface.width / 2, surface.width / 2);
    const z = MathUtils.clamp(orbit.target.z, -surface.depth / 2, surface.depth / 2);
    camera.position.x += x - orbit.target.x;
    camera.position.z += z - orbit.target.z;
    orbit.target.x = x;
    orbit.target.z = z;
    const u = camera.position.x / surface.width + .5;
    const v = camera.position.z / surface.depth + .5;
    if (u >= 0 && u <= 1 && v >= 0 && v <= 1) {
      const clearance = relief.heightAtUV(u, v) + .12;
      if (camera.position.y < clearance) {
        camera.position.y = clearance;
        camera.lookAt(orbit.target);
      }
    }
  }, [camera, surface, relief]);
  return <>
    {topographic && <OrthographicCamera makeDefault position={[0, 12, 0]} up={[0, 0, -1]} near={.1} far={100} />}
    <OrbitControls ref={controls} makeDefault enableDamping dampingFactor={.12} enablePan
    minDistance={1.25} maxDistance={Math.max(18, home.distance * 2)} minZoom={fittedZoom * .4} maxZoom={fittedZoom * 5} maxPolarAngle={topographic ? Math.PI : 1.31}
    minPolarAngle={topographic ? 0 : .12} rotateSpeed={.72} panSpeed={.85}
    enableRotate={!topographic} screenSpacePanning={topographic} onChange={limitPan}
    onStart={pose && onOrbit ? () => { released.current = true; onOrbit(); } : undefined}
    mouseButtons={{ LEFT: topographic ? MOUSE.PAN : MOUSE.ROTATE, MIDDLE: MOUSE.DOLLY, RIGHT: MOUSE.PAN }}
    touches={{ ONE: topographic ? TOUCH.PAN : TOUCH.ROTATE, TWO: TOUCH.DOLLY_PAN }}
    />
  </>;
}
