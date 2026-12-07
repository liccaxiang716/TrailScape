import { useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { Group, MathUtils, type PerspectiveCamera, type OrthographicCamera } from "three";
import type { SurfacePoint } from "../maps/walkSurface";

export type WalkingPose = { point: SurfacePoint; heading: number };

function Leg({ left }: {left: boolean}) {
  return <group position={[left ? -.115 : .115, 0, 0]}>
    <mesh position={[0, -.17, 0]} castShadow>
      <capsuleGeometry args={[.076, .19, 2, 7]}/><meshStandardMaterial color="#243a40"/>
    </mesh>
    <mesh position={[0, -.33, .035]}>
      <boxGeometry args={[.14,.09,.21]}/><meshStandardMaterial color="#533c2f"/>
    </mesh>
  </group>;
}

function Arm({left}: {left: boolean}) {
  return <group position={[left ? -.156 : .156, 0, 0]}>
    <mesh position={[0,-.084,.016]} rotation={[-.18,0,0]} castShadow>
      <capsuleGeometry args={[.054,.12,2,7]}/><meshStandardMaterial color="#527e86"/>
    </mesh>
    <mesh position={[0,-.194,.037]}>
      <sphereGeometry args={[.049,7,6]}/><meshStandardMaterial color="#9c6648"/>
    </mesh>
  </group>;
}

export default function WalkingHiker({progress, playing, sample, reducedMotion}: {
  progress: number; playing: boolean; reducedMotion: boolean; sample: (fraction: number) => WalkingPose;
}) {
  const figure = useRef<Group>(null);
  const stride = useRef<Group>(null);
  const shoulders = useRef<Group>(null);
  const elapsed = useRef(0);
  const fraction = useRef(progress);
  useFrame(({ camera, size, invalidate }, dt) => {
    const model = figure.current;
    if (!model || !stride.current || !shoulders.current) return;
    const delta = Math.min(dt, .12);
    const moving = playing && !reducedMotion;
    fraction.current = moving ? MathUtils.damp(fraction.current, progress, 24, delta) : progress;
    const {point, heading} = sample(fraction.current);
    model.position.set(...point);
    const turn = heading - model.rotation.y;
    const shortestTurn = Math.atan2(Math.sin(turn), Math.cos(turn));
    model.rotation.y += shortestTurn * (moving ? 1 - Math.exp(-11 * delta) : 1);
    // The model is a route symbol: keep its silhouette legible at every orbit distance.
    const heightInView = "isPerspectiveCamera" in camera
      ? 2 * camera.position.distanceTo(model.position) * Math.tan(MathUtils.degToRad((camera as PerspectiveCamera).fov / 2))
      : ((camera as OrthographicCamera).top - (camera as OrthographicCamera).bottom) / camera.zoom;
    model.scale.setScalar(MathUtils.clamp(heightInView * 33 / Math.max(1, size.height), .045, .28));
    if (moving) elapsed.current += delta;
    const swing = moving ? Math.sin(elapsed.current * 9.5) * .49 : 0;
    stride.current.children[0].rotation.x = swing;
    stride.current.children[1].rotation.x = -swing;
    shoulders.current.children[0].rotation.x = -swing * .7;
    shoulders.current.children[1].rotation.x = swing * .7;
    if (moving) invalidate();
  }, -2);
  return <group ref={figure} name="Practice hiker">
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0,.024,0]}>
      <ringGeometry args={[.32,.39,32]}/><meshBasicMaterial color="#fafbf6" depthWrite={false}/>
    </mesh>
    <group ref={stride} position={[0,.39,0]}>
      <Leg left/><Leg left={false}/>
    </group>
    <group ref={shoulders} position={[0,.67,0]}>
      <Arm left/><Arm left={false}/>
    </group>
    <mesh position={[0,.56,0]} castShadow>
      <capsuleGeometry args={[.175,.17,3,10]}/><meshStandardMaterial color="#759fa6" roughness={.85}/>
    </mesh>
    <mesh position={[0,.59,-.14]} castShadow>
      <capsuleGeometry args={[.124,.13,2,8]}/><meshStandardMaterial color="#334c60"/>
    </mesh>
    <mesh position={[0,.845,0]} castShadow>
      <sphereGeometry args={[.111,10,8]}/><meshStandardMaterial color="#9c6648"/>
    </mesh>
    <mesh position={[0,.915,.015]} castShadow>
      <cylinderGeometry args={[.14,.18,.038,12]}/><meshStandardMaterial color="#e4e9dd"/>
    </mesh>
    <mesh position={[0,.949,0]} castShadow>
      <cylinderGeometry args={[.085,.11,.064,12]}/><meshStandardMaterial color="#d4dfd5"/>
    </mesh>
  </group>;
}
