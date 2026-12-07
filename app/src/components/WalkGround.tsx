import { assetUrl } from "../siteLocation";
import { useEffect, useMemo, useState } from "react";
import { Html, useTexture } from "@react-three/drei";
import { useThree } from "@react-three/fiber";
import * as THREE from "three";
import type { makeWalkSurface } from "../maps/walkSurface";

export type WalkSurface = ReturnType<typeof makeWalkSurface>;

function buildTerrain(surface: WalkSurface, desert: boolean) {
  const { cols, rows, width, depth, height } = surface;
  const positions = new Float32Array(cols * rows * 3);
  const uvs = new Float32Array(cols * rows * 2);
  const faces = new Uint32Array((cols - 1) * (rows - 1) * 6);
  let triangle = 0;
  for (let j = 0; j < rows; j++) {
    for (let i = 0; i < cols; i++) {
      const u = i / (cols - 1), v = j / (rows - 1), a = j * cols + i;
      positions.set([(u - .5) * width, height(i, j), (v - .5) * depth], a * 3);
      uvs.set([u, 1 - v], a * 2);
      if (i + 1 < cols && j + 1 < rows) {
        faces.set([a, a + cols, a + 1, a + 1, a + cols, a + cols + 1], triangle);
        triangle += 6;
      }
    }
  }
  const top = new THREE.BufferGeometry();
  top.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  top.setAttribute("uv", new THREE.BufferAttribute(uvs, 2));
  top.setIndex(new THREE.BufferAttribute(faces, 1));
  top.computeVertexNormals();

  const rim: number[] = [];
  for (let i = 0; i < cols; i++) rim.push(i);
  for (let j = 1; j < rows; j++) rim.push(j * cols + cols - 1);
  for (let i = cols - 2; i >= 0; i--) rim.push((rows - 1) * cols + i);
  for (let j = rows - 2; j >= 0; j--) rim.push(j * cols);
  const sides: number[] = [], colors: number[] = [];
  const upper = new THREE.Color(desert ? "#a18b6d" : "#93968b");
  const lower = new THREE.Color(desert ? "#655843" : "#555c57");
  const bottom = -.065;
  function vertex(index: number, base = false) {
    sides.push(positions[index * 3], base ? bottom : positions[index * 3 + 1], positions[index * 3 + 2]);
    const color = base ? lower : upper;
    colors.push(color.r, color.g, color.b);
  }
  for (let i = 1; i < rim.length; i++) {
    const a = rim[i - 1], b = rim[i];
    vertex(a); vertex(b); vertex(a, true);
    vertex(b); vertex(b, true); vertex(a, true);
  }
  const side = new THREE.BufferGeometry();
  side.setAttribute("position", new THREE.Float32BufferAttribute(sides, 3));
  side.setAttribute("color", new THREE.Float32BufferAttribute(colors, 3));
  side.computeVertexNormals();
  return { top, side };
}

function useAerial(routeId: string, enabled: boolean) {
  const [loaded, setLoaded] = useState<{ id: string; texture: THREE.Texture } | null>(null);
  const { invalidate, gl } = useThree();
  useEffect(() => {
    if (!enabled) return;
    let active = true;
    const texture = new THREE.TextureLoader().load(assetUrl(`/aerial/${routeId}.webp`), () => {
      if (!active) return;
      texture.colorSpace = THREE.SRGBColorSpace;
      texture.anisotropy = Math.min(8, gl.capabilities.getMaxAnisotropy());
      setLoaded({ id: routeId, texture });
      invalidate();
    }, undefined, () => { /* The registered relief texture remains available. */ });
    return () => {
      active = false;
      setLoaded(null);
      texture.dispose();
    };
  }, [routeId, enabled, gl, invalidate]);
  return enabled && loaded?.id === routeId ? loaded.texture : null;
}

function contourMaterial(texture: THREE.Texture, surface: WalkSurface, metres: number) {
  const material = new THREE.MeshStandardMaterial({ map: texture, roughness: 1 });
  material.onBeforeCompile = (shader) => {
    shader.uniforms.terrainDatum = { value: surface.baseAltitude };
    shader.uniforms.metresPerUnit = { value: 1 / surface.scale };
    shader.uniforms.contourStep = { value: metres };
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", "#include <common>\nvarying float altitude; uniform float terrainDatum, metresPerUnit;")
      .replace("#include <begin_vertex>", "#include <begin_vertex>\naltitude = terrainDatum + position.y * metresPerUnit;");
    shader.fragmentShader = shader.fragmentShader.replace("#include <common>", `#include <common>
      varying float altitude;
      uniform float contourStep;
      float isoline(float period) {
        float value = altitude / period;
        float width = max(fwidth(value), 0.0001);
        float distance = abs(fract(value + 0.5) - 0.5);
        return (1.0 - smoothstep(width * 0.1, width, distance)) * (1.0 - smoothstep(0.32, 0.75, width));
      }`)
      .replace("#include <map_fragment>", `#include <map_fragment>
        float ink = max(isoline(contourStep) * 0.25, isoline(contourStep * 5.0) * 0.52);
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.08, 0.105, 0.075), ink);`);
  };
  return material;
}

export function WalkGround({ surface, routeId, topographic, groundLevel = false }: { surface: WalkSurface; routeId: string; topographic: boolean; groundLevel?: boolean }) {
  const desert = routeId.startsWith("joshua");
  const geometry = useMemo(() => buildTerrain(surface, desert), [surface, desert]);
  const relief = useTexture(assetUrl(`/relief/${routeId}.webp`));
  relief.colorSpace = THREE.SRGBColorSpace;
  const aerial = useAerial(routeId, !topographic);
  const contours = useMemo(() => contourMaterial(relief, surface, desert ? 5 : 20), [relief, surface, desert]);
  useEffect(() => () => { geometry.top.dispose(); geometry.side.dispose(); }, [geometry]);
  useEffect(() => () => contours.dispose(), [contours]);
  return (
    <group>
      <mesh geometry={geometry.top} receiveShadow={!topographic} castShadow={!topographic}>
        {topographic
          ? <primitive object={contours} attach="material" />
          : <meshStandardMaterial map={aerial ?? relief} roughness={1} />}
      </mesh>
      {!groundLevel && <>
        <mesh geometry={geometry.side}>
          <meshStandardMaterial vertexColors roughness={1} side={THREE.DoubleSide} />
        </mesh>
        <Html position={[0, surface.height(Math.floor(surface.cols / 2), 0) + .07, -surface.depth / 2]}
          center style={{ pointerEvents: "none" }}>
          <span className="walk-north">N</span>
        </Html>
      </>}
    </group>
  );
}
