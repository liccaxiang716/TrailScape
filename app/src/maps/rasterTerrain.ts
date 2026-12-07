import type { makeWalkSurface, SurfacePoint } from "./walkSurface";

type Surface = ReturnType<typeof makeWalkSurface>;

export function terrainMesh(surface: Surface) {
  const {cols, rows} = surface;
  const vertices: SurfacePoint[] = [];
  for (let row = 0; row < rows; row++) {
    for (let col = 0; col < cols; col++) {
      vertices.push([
        (col / (cols - 1) - .5) * surface.width,
        surface.height(col, row),
        (row / (rows - 1) - .5) * surface.depth,
      ]);
    }
  }
  const edges = [
    Array.from({length: cols}, (_, x) => x),
    Array.from({length: rows}, (_, y) => (y + 1) * cols - 1),
    Array.from({length: cols}, (_, x) => rows * cols - 1 - x),
    Array.from({length: rows}, (_, y) => (rows - 1 - y) * cols),
  ];
  return {cols, rows, vertices, edges};
}

type Mesh = ReturnType<typeof terrainMesh>;

// Orthographic projection shared by the raster, route and HTML landmark buttons.
// Screen depth is retained to resolve overlapping slopes in the software renderer.
export function terrainProjection(mesh: Mesh, width: number, height: number, yaw: number, tilt: number, zoom: number) {
  const c = Math.cos(yaw), s = Math.sin(yaw);
  const down = Math.sin(tilt), forward = Math.cos(tilt);
  function rotate([x, y, z]: SurfacePoint): SurfacePoint {
    const near = z * c + x * s;
    return [x * c - z * s, near * down - y * forward, near * forward + y * down];
  }
  const rotated = mesh.vertices.map(rotate);
  let left = Infinity, right = -Infinity, top = Infinity, bottom = -Infinity;
  for (const [x, y] of rotated) {
    left = Math.min(left, x); right = Math.max(right, x);
    top = Math.min(top, y); bottom = Math.max(bottom, y);
  }
  const scale = Math.min(width * .94 / (right - left), height * .8 / (bottom - top)) * zoom;
  function fit([x, y, depth]: SurfacePoint): SurfacePoint {
    return [(x - (left + right) / 2) * scale + width / 2, (y - (top + bottom) / 2) * scale + height * .51, depth];
  }
  return {vertices: rotated.map(fit), project: (p: SurfacePoint) => fit(rotate(p))};
}

type Projection = ReturnType<typeof terrainProjection>;

export function drawTerrain(context: CanvasRenderingContext2D, mesh: Mesh, projected: Projection, texture: ImageData, desert: boolean) {
  const {width, height} = context.canvas;
  const image = context.createImageData(width, height);
  const depth = new Float32Array(width * height).fill(-Infinity);
  const {cols, rows} = mesh;
  const texels = texture.data;

  function drawTriangle(a: number, b: number, c: number) {
    const [ax, ay, az] = projected.vertices[a];
    const [bx, by, bz] = projected.vertices[b];
    const [cx, cy, cz] = projected.vertices[c];
    const det = (bx - ax) * (cy - ay) - (by - ay) * (cx - ax);
    if (det <= 1e-6) return;
    const x0 = Math.max(0, Math.floor(Math.min(ax, bx, cx)));
    const x1 = Math.min(width - 1, Math.ceil(Math.max(ax, bx, cx)));
    const y0 = Math.max(0, Math.floor(Math.min(ay, by, cy)));
    const y1 = Math.min(height - 1, Math.ceil(Math.max(ay, by, cy)));
    const tx = (texture.width - 1) / (cols - 1), ty = (texture.height - 1) / (rows - 1);
    const ua = (a % cols) * tx, va = Math.floor(a / cols) * ty;
    const ub = (b % cols) * tx - ua, vb = Math.floor(b / cols) * ty - va;
    const uc = (c % cols) * tx - ua, vc = Math.floor(c / cols) * ty - va;
    const stepB = (cy - ay) / det, stepC = (ay - by) / det;
    for (let y = y0; y <= y1; y++) {
      let wb = ((x0 + .5 - ax) * (cy - ay) - (y + .5 - ay) * (cx - ax)) / det;
      let wc = ((bx - ax) * (y + .5 - ay) - (by - ay) * (x0 + .5 - ax)) / det;
      for (let x = x0; x <= x1; x++, wb += stepB, wc += stepC) {
        if (wb < 0 || wc < 0 || wb + wc > 1) continue;
        const z = az + wb * (bz - az) + wc * (cz - az), pixel = y * width + x;
        if (z < depth[pixel]) continue;
        depth[pixel] = z;
        const u = ua + wb * ub + wc * uc, v = va + wb * vb + wc * vc;
        const col = Math.floor(u), row = Math.floor(v);
        const sample = (row * texture.width + col) * 4, dest = pixel * 4;
        const east = col + 1 < texture.width ? sample + 4 : sample;
        const south = row + 1 < texture.height ? texture.width * 4 : 0;
        const dx = u - col, dy = v - row;
        for (let channel = 0; channel < 3; channel++) {
          const top = texels[sample + channel] * (1 - dx) + texels[east + channel] * dx;
          const bottom = texels[sample + south + channel] * (1 - dx) + texels[east + south + channel] * dx;
          image.data[dest + channel] = top * (1 - dy) + bottom * dy;
        }
        image.data[dest + 3] = 255;
      }
    }
  }
  for (let y = 0; y < rows - 1; y++) {
    for (let x = 0; x < cols - 1; x++) {
      const a = y * cols + x;
      drawTriangle(a, a + 1, a + cols);
      drawTriangle(a + 1, a + cols + 1, a + cols);
    }
  }
  context.putImageData(image, 0, 0);
  context.save();
  context.globalCompositeOperation = "destination-over";
  for (const indices of mesh.edges) {
    const a = indices[0], b = indices[indices.length - 1];
    if (projected.vertices[b][0] >= projected.vertices[a][0]) continue;
    const edgeA = mesh.vertices[a], edgeB = mesh.vertices[b];
    const lowP = projected.project([edgeA[0], -.065, edgeA[2]]);
    const lowQ = projected.project([edgeB[0], -.065, edgeB[2]]);
    context.fillStyle = desert
      ? (edgeA[0] === edgeB[0] ? "#775f45" : "#887054")
      : (edgeA[0] === edgeB[0] ? "#50584f" : "#647066");
    context.beginPath();
    context.moveTo(lowP[0],lowP[1]);
    for (const i of indices) context.lineTo(projected.vertices[i][0], projected.vertices[i][1]);
    context.lineTo(lowQ[0],lowQ[1]);
    context.fill();
  }
  context.restore();
}
