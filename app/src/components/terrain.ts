import * as THREE from "three";
import type { TerrainKind } from "../data";
export const W = 6.2,
  D = 4.55;
export function rand(n: number) {
  return Math.abs(Math.sin(n * 127.1 + 311.7) * 43758.5453) % 1;
}
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const smooth = (a: number, b: number, v: number) => {
  const t = THREE.MathUtils.clamp((v - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
};
function hash(x: number, z: number) {
  return rand(x * 31.713 + z * 13.117);
}
export function noise(x: number, z: number) {
  const ix = Math.floor(x),
    iz = Math.floor(z),
    fx = x - ix,
    fz = z - iz,
    u = fx * fx * (3 - 2 * fx),
    v = fz * fz * (3 - 2 * fz);
  return mix(
    mix(hash(ix, iz), hash(ix + 1, iz), u),
    mix(hash(ix, iz + 1), hash(ix + 1, iz + 1), u),
    v,
  );
}
export function fbm(x: number, z: number) {
  return (
    noise(x, z) * 0.55 +
    noise(x * 2.03, z * 2.03) * 0.27 +
    noise(x * 4.09, z * 4.09) * 0.13 +
    noise(x * 8.13, z * 8.13) * 0.05
  );
}
function bump(
  x: number,
  z: number,
  cx: number,
  cz: number,
  sx: number,
  sz: number,
  h: number,
) {
  return h * Math.exp(-(((x - cx) / sx) ** 2) - ((z - cz) / sz) ** 2);
}
export function riverZ(x: number) {
  return 0.12 + Math.sin(x * 1.24) * 0.27 + Math.sin(x * 2.9) * 0.085;
}
export function riverWidth(x: number) {
  return (
    0.085 +
    0.035 * (0.5 + 0.5 * Math.sin(x * 1.7 + 1.1)) +
    0.025 * Math.exp(-Math.pow((x + 0.8) / 0.7, 2))
  );
}
export function heightAt(kind: TerrainKind, x: number, z: number) {
  const fine = (fbm(x * 8, z * 8) - 0.5) * 0.023;
  let h = 0.12;
  if (kind === "yosemite") {
    const center = Math.sin(x * 0.75) * 0.16,
      edge = Math.abs(z - center),
      wall = smooth(0.57, 1.32, edge);
    const ridge =
      0.62 + 0.21 * Math.sin(x * 1.3 + 0.5) + 0.21 * fbm(x * 2, z * 2);
    const cap =
      bump(x, z, -1.55, -1.48, 0.82, 0.72, 1.38) * smooth(0.61, 1.1, -z);
    const dome =
      Math.sqrt(
        Math.max(0, 1 - ((x - 1.58) / 0.91) ** 2 - ((z + 1.58) / 0.85) ** 2),
      ) *
      1.31 *
      smooth(0.72, 1.04, -z);
    const shoulder =
      bump(x, z, 2.58, 1.72, 0.92, 0.72, 0.72) +
      bump(x, z, -2.55, 1.75, 0.95, 0.8, 0.42);
    const erosion = (fbm(x * 4.2, z * 4.2) - 0.48) * 0.2 * wall;
    const fissures =
      Math.abs(Math.sin(x * 23 + noise(x * 5, z * 3) * 6)) * 0.022 * wall;
    h += wall * ridge + cap + dome + shoulder + erosion - fissures;
    h += smooth(0.2, 0.6, edge) * 0.06;
    const channel =
      1 -
      smooth(
        riverWidth(x) * 0.7,
        riverWidth(x) * 1.55,
        Math.abs(z - riverZ(x)),
      );
    h -= channel * 0.058;
  } else if (kind === "joshua") {
    // Rounded granite islands rising from a broad, dry wash. The miniature
    // is an interpretive relief, distinct from the geographic trail map.
    h +=
      0.07 * fbm(x * 1.5, z * 1.5) +
      bump(x, z, -1.65, -1.15, 0.74, 0.76, 1.15) +
      bump(x, z, -1.22, -0.82, 0.6, 0.65, 0.46) +
      bump(x, z, 0.92, -1.45, 0.94, 0.58, 0.96) +
      bump(x, z, 2.02, 0.94, 0.69, 0.76, 0.78) +
      bump(x, z, -1.55, 1.57, 0.82, 0.55, 0.54);
    const rock = smooth(0.31, 0.85, h);
    h += (fbm(x * 5.6, z * 5.6) - 0.5) * (0.035 + rock * 0.14);
    h -= Math.pow(Math.abs(Math.sin(x * 14.2 + z * 5.1)), 10) * rock * 0.035;
    const basin = Math.sqrt(
      ((x + 0.12) / 0.72) ** 2 + ((z + 0.16) / 0.48) ** 2,
    );
    h = mix(h, 0.11, 1 - smooth(0.7, 1.05, basin));
  } else if (kind === "zion") {
    const v = Math.abs(z - Math.sin(x * 0.9) * 0.4);
    h +=
      Math.pow(Math.max(0, v - 0.39), 0.42) * (1.12 + noise(x * 2, z) * 0.23);
    h += Math.sin(h * 36) * 0.025 + (fbm(x * 6, z * 6) - 0.5) * 0.085;
  } else if (kind === "acadia") {
    h =
      z > 0.12
        ? 0.055
        : 0.24 + Math.max(0, -z) * 0.27 + bump(x, z, -1, -1.5, 1.2, 0.8, 0.72);
    if (z < 0.2) h += (fbm(x * 5, z * 5) - 0.5) * 0.1;
  } else if (kind === "rainier") {
    const r = Math.sqrt((x * 0.89) ** 2 + ((z + 0.12) * 1.05) ** 2),
      angle = Math.atan2(z + 0.12, x);
    const ribs = Math.pow(0.5 + 0.5 * Math.sin(angle * 9 + r * 2), 2) * 0.14;
    h +=
      Math.max(0, 2.85 - r * 1.17) +
      ribs * Math.max(0, 1 - r / 3) +
      (fbm(x * 7, z * 7) - 0.5) * 0.08;
  } else if (kind === "minnewaska") {
    h +=
      0.3 +
      bump(x, z, -1, -0.8, 1.5, 1, 0.5) +
      (x > 1.1 && z > 0.05 ? -0.35 : 0) +
      (fbm(x * 5, z * 5) - 0.5) * 0.07;
    if (((x + 0.7) / 0.75) ** 2 + ((z + 0.35) / 0.45) ** 2 < 1) h = 0.48;
  } else {
    const r = Math.abs(z - 0.65 * Math.sin(x * 1.1));
    h += Math.min(1.55, Math.pow(r * 0.8, 0.65));
    h = Math.floor(h * 17) / 17 + (fbm(x * 8, z * 8) - 0.5) * 0.04;
  }
  return Math.max(0.035, h + fine);
}
export function terrainGeometry(
  kind: TerrainKind,
  detail: number,
  rich: number,
) {
  const vertices: number[] = [],
    colors: number[] = [],
    indices: number[] = [],
    nz = Math.round((detail * D) / W),
    c = new THREE.Color(),
    other = new THREE.Color();
  for (let j = 0; j <= nz; j++)
    for (let i = 0; i <= detail; i++) {
      const x = (i / detail - 0.5) * W,
        z = (j / nz - 0.5) * D,
        h = heightAt(kind, x, z),
        texture = fbm(x * 10, z * 10),
        macro = fbm(x * 1.9, z * 1.9);
      vertices.push(x, h, z);
      let color = "#9da876";
      if (kind === "yosemite") {
        const dx =
            (heightAt(kind, x + 0.025, z) - heightAt(kind, x - 0.025, z)) /
            0.05,
          dz =
            (heightAt(kind, x, z + 0.025) - heightAt(kind, x, z - 0.025)) /
            0.05,
          slope = Math.sqrt(dx * dx + dz * dz),
          water = Math.abs(z - riverZ(x));
        c.set("#789856").lerp(other.set("#a5b66f"), smooth(0.26, 0.6, macro));
        if (water < riverWidth(x) + 0.07) c.lerp(other.set("#c9b888"), 0.7);
        if (h > 0.27 && h < 0.8)
          c.lerp(other.set("#3e7047"), smooth(0.25, 0.65, macro) * 0.82);
        const rock =
          smooth(0.72, 1.2, h) * 0.88 + smooth(1.3, 3.5, slope) * 0.45;
        c.lerp(other.set(h > 1.55 ? "#d0c6aa" : "#b7ac8b"), Math.min(1, rock));
        c.offsetHSL(0, (0.015 * rich) / 5, (texture - 0.5) * 0.035);
      } else {
        if (kind === "joshua")
          color =
            h > 0.65
              ? "#d1b486"
              : h > 0.32
                ? "#b99a6d"
                : macro > 0.5
                  ? "#c8b582"
                  : "#bca575";
        if (kind === "zion")
          color = h > 1 ? "#b97951" : h > 0.35 ? "#ca9b66" : "#8e9d60";
        if (kind === "acadia")
          color =
            z > 0.1
              ? "#5c96a6"
              : h > 0.7
                ? "#64865c"
                : macro > 0.45
                  ? "#b9b89c"
                  : "#4c764e";
        if (kind === "rainier")
          color =
            h > 1.95 + Math.sin(x * 5) * 0.12
              ? "#f0eddf"
              : h > 1.36
                ? "#a6ab97"
                : h > 0.5
                  ? "#668751"
                  : "#a0b16c";
        if (kind === "minnewaska")
          color =
            x > 1.1 && z > 0.05 ? "#c6bb99" : h > 0.8 ? "#a7aa8a" : "#567d48";
        if (kind === "grand")
          color =
            h > 0.95
              ? "#c69a6b"
              : h > 0.65
                ? "#b77952"
                : h > 0.35
                  ? "#a36a4a"
                  : "#b99367";
        c.set(color).offsetHSL(0, 0, (texture - 0.5) * 0.05);
      }
      colors.push(c.r, c.g, c.b);
    }
  for (let j = 0; j < nz; j++)
    for (let i = 0; i < detail; i++) {
      const a = j * (detail + 1) + i,
        b = a + 1,
        d = a + detail + 1,
        e = d + 1;
      indices.push(a, d, b, b, d, e);
    }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(vertices, 3));
  g.setAttribute("color", new THREE.Float32BufferAttribute(colors, 3));
  g.setIndex(indices);
  g.computeVertexNormals();
  g.computeBoundingSphere();
  return g;
}
export function sideGeometry(kind: TerrainKind) {
  const v: number[] = [],
    c: number[] = [],
    idx: number[] = [],
    perimeter: [number, number][] = [];
  let n = 0;
  const color = new THREE.Color();
  for (let i = 0; i <= 128; i++)
    perimeter.push([-W / 2 + (i / 128) * W, -D / 2]);
  for (let i = 1; i <= 96; i++) perimeter.push([W / 2, -D / 2 + (i / 96) * D]);
  for (let i = 1; i <= 128; i++) perimeter.push([W / 2 - (i / 128) * W, D / 2]);
  for (let i = 1; i <= 96; i++) perimeter.push([-W / 2, D / 2 - (i / 96) * D]);
  for (let a = 0; a < perimeter.length - 1; a++) {
    const [x, z] = perimeter[a],
      [x1, z1] = perimeter[a + 1],
      h = heightAt(kind, x, z),
      h1 = heightAt(kind, x1, z1);
    for (let layer = 0; layer < 8; layer++) {
      const low = -0.56 + layer * 0.07,
        hi = layer === 7 ? null : low + 0.07;
      v.push(x, low, z, x1, low, z1, x1, hi ?? h1, z1, x, hi ?? h, z);
      color.set(
        [
          "#b4a58a",
          "#c5b89d",
          "#bcae92",
          "#d3c4a6",
          "#c3b69b",
          "#ddd2b9",
          "#d1c7ae",
          "#c6bca1",
        ][layer],
      );
      if (kind === "grand" || kind === "zion")
        color.set(
          [
            "#a8785a",
            "#bd8b68",
            "#b1815e",
            "#cca07b",
            "#b58965",
            "#d0a17a",
            "#b78965",
            "#b39270",
          ][layer],
        );
      color.offsetHSL(0, 0, (noise(x * 9, z * 9) - 0.5) * 0.035);
      for (let k = 0; k < 4; k++) c.push(color.r, color.g, color.b);
      idx.push(n, n + 1, n + 2, n, n + 2, n + 3);
      n += 4;
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(v, 3));
  g.setAttribute("color", new THREE.Float32BufferAttribute(c, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}
export function waterGeometry(kind: TerrainKind, bank = false) {
  const v: number[] = [],
    idx: number[] = [];
  for (let i = 0; i <= 220; i++) {
    const x = -W / 2 + (W * i) / 220,
      z =
        kind === "grand"
          ? 0.65 * Math.sin(x * 1.1)
          : kind === "zion"
            ? Math.sin(x * 0.9) * 0.4
            : riverZ(x),
      width =
        (kind === "grand" ? 0.06 : kind === "zion" ? 0.075 : riverWidth(x)) +
        (bank ? 0.055 : 0);
    for (const s of [-1, 1])
      v.push(
        x,
        bank
          ? heightAt(kind, x, z + s * width) + 0.014
          : heightAt(kind, x, z) + (kind === "yosemite" ? 0.074 : 0.03),
        z + s * width,
      );
    if (i < 220) {
      const a = i * 2;
      idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(v, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}
export function canGrow(kind: TerrainKind, x: number, z: number) {
  const h = heightAt(kind, x, z);
  if (kind === "yosemite")
    return (
      h < 1.04 &&
      Math.abs(z - riverZ(x)) > riverWidth(x) + 0.15 &&
      Math.abs(z) > 0.37 &&
      noise(x * 3, z * 3) > 0.24
    );
  if (kind === "rainier") return h < 1.2;
  if (kind === "acadia") return z < -0.2 && h < 1;
  if (kind === "minnewaska")
    return (
      !(x > 1 && z > 0) &&
      ((x + 0.7) / 0.88) ** 2 + ((z + 0.35) / 0.58) ** 2 > 1
    );
  return false;
}
export function contourGeometry(kind: TerrainKind) {
  const vertices: number[] = [],
    nx = 140,
    nz = 104;
  const heights = new Float32Array((nx + 1) * (nz + 1));
  for (let j = 0; j <= nz; j++)
    for (let i = 0; i <= nx; i++)
      heights[j * (nx + 1) + i] = heightAt(
        kind,
        (i / nx - 0.5) * W,
        (j / nz - 0.5) * D,
      );
  for (let level = 0.3; level < 2.65; level += 0.16)
    for (let j = 0; j < nz; j++)
      for (let i = 0; i < nx; i++) {
        const x = (i / nx - 0.5) * W,
          z = (j / nz - 0.5) * D,
          stepx = W / nx,
          stepz = D / nz;
        const points = [
            [x, z],
            [x + stepx, z],
            [x + stepx, z + stepz],
            [x, z + stepz],
          ],
          samples = [
            heights[j * (nx + 1) + i],
            heights[j * (nx + 1) + i + 1],
            heights[(j + 1) * (nx + 1) + i + 1],
            heights[(j + 1) * (nx + 1) + i],
          ],
          hits: THREE.Vector3[] = [];
        for (let e = 0; e < 4; e++) {
          const a = points[e],
            b = points[(e + 1) % 4],
            ha = samples[e],
            hb = samples[(e + 1) % 4];
          if ((ha <= level && hb > level) || (hb <= level && ha > level)) {
            const t = (level - ha) / (hb - ha);
            hits.push(
              new THREE.Vector3(
                mix(a[0], b[0], t),
                level + 0.012,
                mix(a[1], b[1], t),
              ),
            );
          }
        }
        for (let k = 0; k + 1 < hits.length; k += 2)
          vertices.push(...hits[k].toArray(), ...hits[k + 1].toArray());
      }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(vertices, 3));
  return g;
}
export function createTerrainMaterial(
  kind: TerrainKind = "yosemite",
  section = false,
) {
  const m = new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.96,
    metalness: 0,
    side: section ? THREE.DoubleSide : THREE.FrontSide,
  });
  m.onBeforeCompile = (shader) => {
    shader.vertexShader =
      "varying vec3 vTerrainPosition;\nvarying vec3 vTerrainNormal;\n" +
      shader.vertexShader;
    shader.vertexShader = shader.vertexShader.replace(
      "#include <begin_vertex>",
      "#include <begin_vertex>\nvTerrainPosition = position;\nvTerrainNormal = normal;",
    );
    shader.fragmentShader =
      `varying vec3 vTerrainPosition;
  varying vec3 vTerrainNormal;
  float terrainHash(vec3 p){return fract(sin(dot(p,vec3(127.1,311.7,74.7)))*43758.5453);}
  float terrainNoise(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.0-2.0*f);return mix(mix(mix(terrainHash(i),terrainHash(i+vec3(1,0,0)),f.x),mix(terrainHash(i+vec3(0,1,0)),terrainHash(i+vec3(1,1,0)),f.x),f.y),mix(mix(terrainHash(i+vec3(0,0,1)),terrainHash(i+vec3(1,0,1)),f.x),mix(terrainHash(i+vec3(0,1,1)),terrainHash(i+vec3(1,1,1)),f.x),f.y),f.z);}
  ` + shader.fragmentShader;
    shader.fragmentShader = shader.fragmentShader.replace(
      "#include <color_fragment>",
      `#include <color_fragment>
   vec3 tp=vTerrainPosition;float grain=terrainNoise(tp*155.0);float mid=terrainNoise(tp*32.0);float rock=smoothstep(0.62,1.25,tp.y);
   float vein=smoothstep(0.87,0.99,abs(sin(tp.y*55.0+tp.x*3.0+terrainNoise(tp*6.0)*7.0)));
   float crack=smoothstep(0.96,0.998,abs(sin(tp.x*37.0+tp.z*7.0+terrainNoise(tp*3.0)*9.0)));
   diffuseColor.rgb *= 0.965+grain*0.07+(mid-0.5)*0.045;
   diffuseColor.rgb *= 1.0-rock*(vein*0.035+crack*0.065);
   // Fine relief cut lines follow height, like stacked contour layers.
   float reliefLine=1.0-smoothstep(0.025,0.08,abs(fract((tp.y+0.015)*22.0)-0.5));
   float reliefMask=smoothstep(0.16,0.45,tp.y);
   diffuseColor.rgb *= 1.0-reliefLine*${section ? "0.12" : "0.045"}*reliefMask;
  `,
    );
  };
  m.customProgramCacheKey = () =>
    `trailscape-relief-${kind}-${section ? "section" : "surface"}-v4`;
  return m;
}
