const assert = require("node:assert/strict");
const fs = require("node:fs");
const { build } = require("esbuild");
const React = require("react");
const THREE = require("three");
const { Canvas, createRoot, extend } = require("@react-three/fiber");

function findCanvas(element) {
  if (!React.isValidElement(element)) return undefined;
  if (element.type === Canvas) return element;
  return React.Children.toArray(element.props.children).map(findCanvas).find(Boolean);
}

async function checkMiniatures() {
  await build({
    entryPoints: ["src/components/TerrainScene.tsx"],
    outfile: ".qa/library-miniatures.cjs",
    format: "cjs", bundle: true, platform: "node", packages: "external",
    loader: { ".css": "empty" },
  });
  const TerrainScene = require("../.qa/library-miniatures.cjs").default;
  global.IS_REACT_ACT_ENVIRONMENT = true;
  extend(THREE);

  const parkShapes = {
    yosemite: ["ConeGeometry", "LineGeometry"],
    joshua: ["DodecahedronGeometry", "CylinderGeometry", "CircleGeometry"],
    zion: ["BufferGeometry"],
    acadia: ["DodecahedronGeometry", "PlaneGeometry"],
    rainier: ["BufferGeometry", "ConeGeometry"],
    minnewaska: ["CircleGeometry", "ConeGeometry"],
    grand: ["BufferGeometry"],
  };
  const defaultView = { bearing: 0, overhead: false, zoom: 1 };
  for (const [kind, expected] of Object.entries(parkShapes)) {
    const canvas = findCanvas(TerrainScene({ kind, mini: true }));
    assert.ok(canvas, "Library miniature must mount a Three.js canvas");
    const poster = canvas.props.fallback;
    const image = poster.type(poster.props);
    assert.equal(image.props.src, "/relief/" + kind + "-mini.webp");
    const asset = fs.readFileSync("public" + image.props.src);
    assert.equal(asset.toString("ascii", 8, 12), "WEBP", "Invalid fallback image for " + kind);

    // A keyboard rotation or overhead view remains meaningful without a WebGL context.
    const fallbackFor = view => {
      const fallback = TerrainScene({ kind, mini: true, modelView: view });
      return fallback.type(fallback.props);
    };
    assert.equal(fallbackFor(defaultView).props.src, image.props.src);
    const quarterTurn = fallbackFor({ ...defaultView, bearing: 90 });
    assert.equal(quarterTurn.props["data-frame"], 2);
    const overheadView = fallbackFor({ ...defaultView, overhead: true });
    assert.equal(overheadView.props["data-frame"], 8);
    assert.equal(overheadView.props.children.props.children.props.href, "/relief/" + kind + "-views.webp");
    assert.equal(fs.readFileSync("public/relief/" + kind + "-views.webp").toString("ascii", 8, 12), "WEBP");

    // Mount the actual scene into Fiber with a no-op renderer so CI can inspect meshes without a GPU.
    const scene = new THREE.Scene();
    const camera = new THREE.OrthographicCamera(-320, 320, 200, -200, .1, 100);
    const root = createRoot({});
    await root.configure({
      gl: { render() {}, setSize() {}, setPixelRatio() {}, shadowMap: {}, domElement: {} },
      scene, camera, orthographic: true, frameloop: "never",
      size: { width: 640, height: 400, top: 0, left: 0 },
    });
    try {
      await React.act(async () => { root.render(canvas.props.children); });
      const shapes = new Set();
      scene.traverse(object => {
        if (object.isMesh && (!object.isInstancedMesh || object.count > 0)) {
          shapes.add(object.geometry.type);
        }
      });
      for (const shape of expected) assert.ok(shapes.has(shape), kind + " lacks " + shape);
      if (kind === "yosemite") {
        const renderView = async view => {
          global.WebGL2RenderingContext = class {};
          try {
            const model = findCanvas(TerrainScene({kind, mini:true, modelView:view}));
            await React.act(async () => { root.render(model.props.children); });
          } finally {
            delete global.WebGL2RenderingContext;
          }
        };
        await renderView(defaultView);
        const position = camera.position.clone();
        const zoom = camera.zoom;
        await renderView({...defaultView, bearing:90});
        assert.ok(camera.position.distanceTo(position) > 5);
        await renderView({...defaultView, overhead:true});
        const direction = camera.getWorldDirection(new THREE.Vector3());
        assert.ok(direction.y < -.995);
        await renderView({...defaultView, zoom:1.5});
        assert.ok(Math.abs(camera.zoom - zoom * 1.5) < .001);
      }
    } finally {
      await React.act(async () => { root.unmount(); });
    }
  }
  console.log("PASS all seven park miniatures render their sculpted terrain and have matching fallback images.");
}

checkMiniatures().catch(error => { console.error(error); process.exitCode = 1; });
