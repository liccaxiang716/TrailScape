import { useMemo, useRef, useEffect } from "react";
import { Line } from "@react-three/drei";
import * as THREE from "three";
import type { TerrainKind } from "../data";
import { heightAt, rand, fbm, riverZ, riverWidth, W, D } from "./terrain";
function projectPath(points: [number, number][], lift = 0.023) {
  const c = new THREE.CatmullRomCurve3(
    points.map(([x, z]) => new THREE.Vector3(x, 0, z)),
  );
  return c
    .getPoints(160)
    .map(
      (p) => new THREE.Vector3(p.x, heightAt("yosemite", p.x, p.z) + lift, p.z),
    );
}
export function ValleyPaths() {
  const paths = useMemo(
    () =>
      [
        [
          [-3, 0.66],
          [-2, 0.75],
          [-1.1, 0.35],
          [0, -0.5],
          [1, 0.05],
          [2.2, 0.7],
          [3, 0.85],
        ],
        [
          [-2.8, -0.42],
          [-1.7, -0.5],
          [-0.9, -0.43],
          [0, -0.64],
          [1.1, -0.5],
          [2.6, -0.2],
        ],
        [
          [-0.9, -0.43],
          [-0.9, 0.05],
          [-0.85, 0.52],
          [-0.4, 0.85],
          [0.3, 0.87],
          [1.1, 0.67],
          [1, 0.05],
        ],
      ].map((p) => projectPath(p as [number, number][])),
    [],
  );
  return (
    <>
      {paths.map((p, i) => (
        <Line
          key={i}
          points={p}
          color="#b89968"
          lineWidth={i === 0 ? 2.2 : 1.4}
          transparent
          opacity={0.8}
        />
      ))}
    </>
  );
}
export function RiverDetails({ mini = false }: { mini?: boolean }) {
  const currents = useMemo(
    () =>
      Array.from({ length: mini ? 9 : 25 }, (_, i) => {
        const x = -2.9 + i * (5.8 / (mini ? 9 : 25)),
          offset = (rand(i * 12) - 0.5) * 0.08;
        return Array.from({ length: 8 }, (_, j) => {
          const xx = x + j * 0.02,
            z = riverZ(xx) + offset;
          return [xx, heightAt("yosemite", xx, riverZ(xx)) + 0.081, z] as [
            number,
            number,
            number,
          ];
        });
      }),
    [mini],
  );
  const x = -0.86,
    z = riverZ(x),
    y = heightAt("yosemite", x, z) + 0.14;
  const waterfall = useMemo(
    () =>
      projectPath(
        [
          [-1.88, -1.48],
          [-1.84, -1.17],
          [-1.83, -1.0],
          [-1.8, -0.77],
          [-1.75, -0.61],
        ],
        0.03,
      ),
    [],
  );
  return (
    <>
      {currents.map((p, i) => (
        <Line
          key={i}
          points={p}
          lineWidth={mini ? 0.55 : 0.8}
          color="#cce8e2"
          transparent
          opacity={0.38}
        />
      ))}
      <Line points={waterfall} color="#7baeba" lineWidth={mini ? 1.2 : 2.6} />
      <Line
        points={waterfall.map((p) =>
          p.clone().add(new THREE.Vector3(0.014, 0.008, 0)),
        )}
        color="#e3efdf"
        lineWidth={mini ? 0.45 : 1}
      />
      <group position={[x, y, z]} rotation={[0, 0.12, 0]}>
        {Array.from({ length: 12 }, (_, i) => (
          <mesh key={i} position={[0, 0, (i - 5.5) * 0.033]} castShadow>
            <boxGeometry args={[0.11, 0.018, 0.028]} />
            <meshStandardMaterial
              color={i % 2 ? "#958970" : "#ac9b7b"}
              roughness={1}
            />
          </mesh>
        ))}
        {[-0.067, 0.067].map((a) => (
          <mesh key={a} position={[a, 0.047, 0]}>
            <boxGeometry args={[0.011, 0.012, 0.43]} />
            <meshStandardMaterial color="#7a7562" roughness={1} />
          </mesh>
        ))}
      </group>
    </>
  );
}
export function GroundDetails({
  kind,
  mini = false,
}: {
  kind: TerrainKind;
  mini?: boolean;
}) {
  const rocks = useRef<THREE.InstancedMesh>(null),
    grass = useRef<THREE.InstancedMesh>(null);
  const points = useMemo(() => {
    const a: { x: number; z: number; s: number }[] = [],
      b: { x: number; z: number; s: number }[] = [];
    for (let i = 0; i < (mini ? 600 : 2400); i++) {
      const x = (rand(i * 7.1 + 33) - 0.5) * (W - 0.12),
        z = (rand(i * 5.7 + 89) - 0.5) * (D - 0.12),
        h = heightAt(kind, x, z);
      if (h > 0.31 && h < 1.6 && rand(i * 6) > 0.62)
        a.push({ x, z, s: 0.024 + rand(i * 19) * 0.06 });
      if (
        kind === "yosemite" &&
        h < 0.31 &&
        Math.abs(z - riverZ(x)) > riverWidth(x) + 0.07 &&
        fbm(x * 3, z * 3) > 0.4
      )
        b.push({ x, z, s: 0.015 + rand(i * 3) * 0.028 });
    }
    return { a, b };
  }, [kind, mini]);
  useEffect(() => {
    const m = new THREE.Object3D(),
      c = new THREE.Color();
    for (const [items, ref] of [
      [points.a, rocks],
      [points.b, grass],
    ] as const) {
      items.forEach(({ x, z, s }, i) => {
        m.position.set(x, heightAt(kind, x, z) + s * 0.3, z);
        m.rotation.set(rand(i * 6), rand(i * 12) * 6, rand(i * 8));
        m.scale.set(s * 1.4, s * 0.8, s);
        m.updateMatrix();
        ref.current?.setMatrixAt(i, m.matrix);
        c.set(
          ref === grass
            ? ["#90aa59", "#aabd71", "#748f43"][i % 3]
            : ["#c1b696", "#a79e7f", "#d3c7aa"][i % 3],
        );
        ref.current?.setColorAt(i, c);
      });
      if (ref.current) {
        ref.current.instanceMatrix.needsUpdate = true;
        if (ref.current.instanceColor)
          ref.current.instanceColor.needsUpdate = true;
      }
    }
  }, [points, kind]);
  return (
    <>
      <instancedMesh
        ref={rocks}
        args={[undefined, undefined, points.a.length]}
        castShadow
        receiveShadow
      >
        <dodecahedronGeometry args={[1, 1]} />
        <meshStandardMaterial roughness={1} />
      </instancedMesh>
      <instancedMesh ref={grass} args={[undefined, undefined, points.b.length]}>
        <icosahedronGeometry args={[1, 0]} />
        <meshStandardMaterial roughness={1} />
      </instancedMesh>
    </>
  );
}

/** Interpretive desert specimen: weathered granite, branching yuccas and a seasonal basin. */
export function JoshuaDetails({ mini = false }: { mini?: boolean }) {
  const stones = useRef<THREE.InstancedMesh>(null);
  const stems = useRef<THREE.InstancedMesh>(null);
  const crowns = useRef<THREE.InstancedMesh>(null);
  const plants = useMemo(() => {
    const positions: { x: number; z: number; s: number }[] = [];
    for (let i = 0; i < 190 && positions.length < (mini ? 15 : 34); i++) {
      const x = (rand(i * 17 + 93) - 0.5) * 5.7,
        z = (rand(i * 9 + 17) - 0.5) * 4.0;
      const basin = ((x + 0.12) / 0.94) ** 2 + ((z + 0.16) / 0.7) ** 2;
      if (heightAt("joshua", x, z) < 0.53 && basin > 1)
        positions.push({ x, z, s: 0.72 + rand(i * 7) * 0.5 });
    }
    return positions;
  }, [mini]);
  const boulders = useMemo(() => {
    const centers = [
      [-1.62, -1.08],
      [0.94, -1.37],
      [1.95, 0.91],
      [-1.47, 1.48],
    ];
    return Array.from({ length: mini ? 48 : 116 }, (_, i) => {
      const center = centers[i % centers.length],
        angle = rand(i * 23 + 41) * Math.PI * 2,
        radius = rand(i * 6 + 15) * 0.65;
      return {
        x: center[0] + Math.cos(angle) * radius,
        z: center[1] + Math.sin(angle) * radius,
        s: 0.12 + rand(i * 4 + 11) * 0.22,
      };
    });
  }, [mini]);
  const crownGeometry = useMemo(() => {
    const positions: number[] = [],
      indices: number[] = [];
    for (let i = 0; i < 11; i++) {
      const a = (i * Math.PI * 2) / 11;
      const vertices = [
        [0, 0.02, 0],
        [Math.cos(a - 0.19) * 0.61, 0.25, Math.sin(a - 0.19) * 0.61],
        [Math.cos(a + 0.19) * 0.61, 0.25, Math.sin(a + 0.19) * 0.61],
        [Math.cos(a) * 1.02, -0.05, Math.sin(a) * 1.02],
      ];
      const first = positions.length / 3;
      vertices.forEach((p) => positions.push(...p));
      indices.push(
        first,
        first + 1,
        first + 2,
        first + 1,
        first + 3,
        first + 2,
      );
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
    g.setIndex(indices);
    g.computeVertexNormals();
    return g;
  }, []);
  useEffect(() => () => crownGeometry.dispose(), [crownGeometry]);
  useEffect(() => {
    const obj = new THREE.Object3D(),
      color = new THREE.Color();
    boulders.forEach(({ x, z, s }, i) => {
      obj.position.set(x, heightAt("joshua", x, z) + s * 0.34, z);
      obj.rotation.set(rand(i * 2) * 0.7, rand(i * 4) * 6, rand(i * 8) * 0.6);
      obj.scale.set(s * 1.12, s * 0.87, s);
      obj.updateMatrix();
      stones.current?.setMatrixAt(i, obj.matrix);
      color.set(["#ba9c70", "#ceb68a", "#ad8c62", "#d1b586"][i % 4]);
      stones.current?.setColorAt(i, color);
    });
    const unitY = new THREE.Vector3(0, 1, 0);
    const segment = (
      index: number,
      a: THREE.Vector3,
      b: THREE.Vector3,
      width: number,
    ) => {
      const vector = b.clone().sub(a);
      obj.position.copy(a).add(b).multiplyScalar(0.5);
      obj.quaternion.setFromUnitVectors(unitY, vector.clone().normalize());
      obj.scale.set(width, vector.length(), width);
      obj.updateMatrix();
      stems.current?.setMatrixAt(index, obj.matrix);
    };
    plants.forEach(({ x, z, s }, i) => {
      const h = heightAt("joshua", x, z),
        fork = new THREE.Vector3(x, h + 0.3 * s, z);
      segment(i * 4, new THREE.Vector3(x, h, z), fork, 1.0);
      for (let arm = 0; arm < 3; arm++) {
        const angle = (arm * Math.PI * 2) / 3 + rand(i * 9) * 6,
          length = (0.13 + rand(i * 5 + arm) * 0.07) * s;
        const end = new THREE.Vector3(
          x + Math.cos(angle) * length,
          h + (0.4 + rand(i * 3 + arm) * 0.14) * s,
          z + Math.sin(angle) * length,
        );
        segment(i * 4 + arm + 1, fork, end, 0.62);
        obj.position.copy(end);
        obj.rotation.set(0, angle, 0);
        obj.scale.setScalar((0.105 + rand(i * 2 + arm) * 0.035) * s);
        obj.updateMatrix();
        crowns.current?.setMatrixAt(i * 3 + arm, obj.matrix);
        color.set(["#57743d", "#6a8248", "#7c8e52"][arm]);
        crowns.current?.setColorAt(i * 3 + arm, color);
      }
    });
    for (const ref of [stones, stems, crowns])
      if (ref.current) {
        ref.current.instanceMatrix.needsUpdate = true;
        if (ref.current.instanceColor)
          ref.current.instanceColor.needsUpdate = true;
      }
  }, [boulders, plants]);
  return (
    <>
      <instancedMesh
        ref={stones}
        args={[undefined, undefined, boulders.length]}
        castShadow
        receiveShadow
      >
        <dodecahedronGeometry args={[1, 1]} />
        <meshStandardMaterial roughness={1} />
      </instancedMesh>
      <instancedMesh
        ref={stems}
        args={[undefined, undefined, plants.length * 4]}
        castShadow
      >
        <cylinderGeometry args={[0.017, 0.024, 1, 7]} />
        <meshStandardMaterial color="#796143" roughness={1} />
      </instancedMesh>
      <instancedMesh
        ref={crowns}
        args={[crownGeometry, undefined, plants.length * 3]}
        castShadow
      >
        <meshStandardMaterial roughness={1} side={THREE.DoubleSide} />
      </instancedMesh>
      <mesh
        rotation={[-Math.PI / 2, 0, 0]}
        position={[-0.12, 0.132, -0.16]}
        scale={[0.58, 0.34, 1]}
      >
        <circleGeometry args={[1, 48]} />
        <meshStandardMaterial color="#b7a474" roughness={1} />
      </mesh>
      <mesh
        rotation={[-Math.PI / 2, 0, 0.12]}
        position={[-0.22, 0.137, -0.21]}
        scale={[0.31, 0.19, 1]}
      >
        <circleGeometry args={[1, 40]} />
        <meshStandardMaterial color="#648f97" roughness={0.8} />
      </mesh>
      {[-0.46, -0.28, -0.1, 0.08, 0.26].map((x, i) => (
        <mesh
          key={x}
          position={[x, 0.16, 0.16 + i * 0.012]}
          rotation={[0, 0.1, 0]}
          castShadow
        >
          <boxGeometry args={[0.18, 0.13, 0.055]} />
          <meshStandardMaterial
            color={i % 2 ? "#a88e67" : "#bba377"}
            roughness={1}
          />
        </mesh>
      ))}
    </>
  );
}
