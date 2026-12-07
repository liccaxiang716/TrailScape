import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { mkdirSync } from "node:fs";
import { gzipSync } from "node:zlib";
import { build } from "esbuild";
import { createBackendFixture } from "./backend-fixture.mjs";

mkdirSync(".qa", { recursive: true });
await build({
  entryPoints: ["server/api.ts"],
  outfile: ".qa/worlds-api.mjs",
  bundle: true,
  platform: "neutral",
  format: "esm",
  target: "es2022",
});
const { handleApi } = await import("../.qa/worlds-api.mjs");
const site = "https://trailscape.example";
const atlasHost = "api.atlas.worldlabs.ai";
const signedFile =
  "https://storage.googleapis.com/trailscape-test/export.spz?signature=fixture";
const apiKey = "fixture-no-live-credentials";
const route = "/api/trails/yosemite/worlds";
const route2 = "/api/trails/joshua/worlds";
const imageSamples = [
  Buffer.from(
    "iVBORw0KGgoAAAANSUhEUgAAAAIAAAACCAIAAAD91JpzAAAAEElEQVR4nGMQMeIAIgYIBQAIxgE5QvirIwAAAABJRU5ErkJggg==",
    "base64",
  ),
  Buffer.from(
    "iVBORw0KGgoAAAANSUhEUgAAAAIAAAACCAIAAAD91JpzAAAAEElEQVR4nGMQaeIAIgYIBQARhgJ5ePUAVwAAAABJRU5ErkJggg==",
    "base64",
  ),
];
const packed = Buffer.alloc(35);
packed.write("NGSP");
packed.writeUInt32LE(2, 4);
packed.writeUInt32LE(1, 8);
packed[13] = 12;
const splat = gzipSync(packed);
const originalFetch = globalThis.fetch;

function frame(id, index) {
  return {
    imageAsset: { assetId: id },
    depth: { depthAsset: { assetId: id + "_depth" } },
    camera: {
      intrinsics: {
        fx: 760,
        fy: 760,
        cx: 480,
        cy: 360,
        width: 960,
        height: 720,
      },
      extrinsics: {
        position: [index / 4, 0, 0],
        quaternion: [0, 0, 0, 1],
        coordinateSystem: "rub",
      },
    },
  };
}

// All provider traffic terminates in this function, including signed file reads.
function mockAtlas() {
  const tasks = [],
    uploads = [],
    operations = new Map();
  let delay = false;
  const fetch = async (input, init) => {
    const req = new Request(input, init);
    const url = new URL(req.url);
    if (req.url === signedFile) {
      assert.equal(
        req.headers.has("WLT-Api-Key"),
        false,
        "signed reads must not forward the private key",
      );
      return new Response(splat, {
        headers: { "content-type": "application/octet-stream", "content-length": String(splat.length) },
      });
    }
    assert.equal(url.hostname, atlasHost, "unexpected external request");
    assert.equal(req.headers.get("WLT-Api-Key"), apiKey);
    const path = url.pathname;
    if (path === "/api/v2/assets" && req.method === "POST") {
      uploads.push(await req.json());
      const id = "asset_photo_" + uploads.length;
      return Response.json({ id, state: "READY" });
    }
    if (path.includes("/tasks:") && req.method === "POST") {
      const name = path.split("/tasks:")[1],
        body = await req.json();
      const id = "op_fixture_" + (tasks.length + 1);
      tasks.push({ name, body });
      let output;
      if (name === "images2PosedRGBD") {
        // Count the actual input references the job sent, not the number of requests.
        const photos = [
          ...new Set(JSON.stringify(body).match(/asset_photo_\d+/g) || []),
        ];
        assert.ok(
          photos.length,
          "posing received no uploaded photo references",
        );
        output = { frames: photos.map(frame) };
      } else if (name === "atlasGenerate") {
        assert.equal(
          body.returnDepth,
          true,
          "single-photo view generation must retain depth for splat reconstruction",
        );
        const targets = body.targetCameras;
        assert.ok(targets.length >= 1);
        output = {
          frames: targets.map((camera, i) => ({
            ...frame("asset_generated_" + i, i + 1),
            camera,
          })),
        };
      } else if (name === "posedImages2Splats") {
        assert.equal(typeof body.refine, "boolean");
        assert.ok(body.posedFrames.length >= 2);
        for (const f of body.posedFrames) {
          assert.ok(f.imageAsset.assetId && f.depth.depthAsset.assetId);
          assert.equal(f.camera.intrinsics.width, 960);
        }
        output = body.refine
          ? { refinedSplats: { "2000000": { assetId: "asset_large" }, "500000": { assetId: "asset_finished" } } }
          : { draftSplat: { assetId: "asset_finished" } };
      } else {
        throw new Error("Unexpected provider task " + name);
      }
      operations.set(id, { id, done: true, response: output });
      return Response.json({ id, done: false });
    }
    if (path.startsWith("/api/v2/operations/") && req.method === "GET") {
      const op = operations.get(path.split("/").at(-1));
      assert.ok(op, "unknown provider operation");
      return Response.json(delay ? { id: op.id, done: false } : op);
    }
    if (
      path === "/api/v2/assets/asset_finished:createReadUrl" &&
      req.method === "POST"
    ) {
      return Response.json({ readUrl: signedFile });
    }
    throw new Error("Unmocked provider route " + req.method + " " + path);
  };
  return {
    tasks,
    uploads,
    fetch,
    pending: (value) => {
      delay = value;
    },
  };
}

function setup() {
  const fixture = createBackendFixture();
  const provider = mockAtlas();
  globalThis.fetch = provider.fetch;
  const env = {
    DB: fixture.db,
    BUCKET: fixture.bucket,
    WORLDLABS_API_KEY: apiKey,
  };

  async function request(
    path,
    { user, method = "GET", body, key, origin = site } = {},
  ) {
    const headers = new Headers();
    if (user) {
      headers.set("oai-authenticated-user-id", user);
      headers.set("oai-authenticated-user-email", user + "@example.test");
    }
    if (key) headers.set("Idempotency-Key", key);
    if (method !== "GET") headers.set("origin", origin);
    if (body && !(body instanceof FormData)) {
      headers.set("content-type", "application/json");
      body = JSON.stringify(body);
    }
    return handleApi(
      new Request(new URL(path, site), { headers, method, body }),
      env,
    );
  }

  function submit(
    user,
    { path = route, photos = 1, key = randomUUID(), quality, origin } = {},
  ) {
    const form = new FormData();
    if (quality) form.append("quality",quality);
    for (let i = 0; i < photos; i++) {
      form.append(
        "photos",
        new Blob([imageSamples[i % imageSamples.length]], {
          type: "image/png",
        }),
        "trail-" + i + ".png",
      );
    }
    return request(path, { method: "POST", user, body: form, key, origin });
  }

  async function json(response, expected) {
    response = await response;
    const body = await response.json();
    assert.ok(
      [expected].flat().includes(response.status),
      "HTTP " + response.status + " " + JSON.stringify(body),
    );
    return body;
  }

  async function finish(path, user) {
    for (let i = 0; i < 16; i++) {
      const { world } = await json(request(path, { user }), 200);
      if (world.status === "ready") return world;
      assert.equal(world.status, "processing", JSON.stringify(world));
    }
    assert.fail("mocked scene did not finish");
  }
  return { ...fixture, provider, env, request, submit, json, finish };
}

async function test(name, fn) {
  const fixture = setup();
  try {
    await fn(fixture);
    console.log("PASS " + name);
  } finally {
    fixture.close();
    globalThis.fetch = originalFetch;
  }
}

await test("scene access and disabled configuration", async ({
  env,
  provider,
  request,
  submit,
  json,
}) => {
  delete env.WORLDLABS_API_KEY;
  const empty = await json(request(route), 200);
  assert.deepEqual(empty.worlds, []);
  assert.equal(empty.enabled, false);
  await json(submit("alice"), 503);
  env.WORLDLABS_API_KEY = apiKey;
  await json(submit(null), 401);
  await json(submit("alice", { origin: "https://other.example" }), 403);
  await json(submit("alice", { photos: 0 }), 400);
  await json(submit("alice", { photos: 5 }), 400);
  assert.deepEqual(provider.tasks, []);
  assert.deepEqual(provider.uploads, []);
});

await test("creator allowlist and shared generation limits", async ({
  provider,
  env,
  request,
  submit,
  json,
}) => {
  env.WORLDLABS_CREATOR_EMAILS = " ALICE@example.test, bob@example.test ";
  await json(submit("mallory"), 403);
  await json(submit("alice"), [201, 202]);
  assert.deepEqual(
    (await json(request(route, { user: "bob" }), 200)).worlds,
    [],
  );
  await json(submit("bob"), [201, 202]);
  delete env.WORLDLABS_CREATOR_EMAILS;
  await json(submit("carol"), [201, 202]);
  const before = provider.tasks.length;
  await json(submit("dave"), 429);
  assert.equal(provider.tasks.length, before);
});

await test("per-person daily limit across different walks", async ({
  provider,
  submit,
  json,
  finish,
}) => {
  for (const path of [
    route,
    route2,
    "/api/trails/yosemite-mirror-lake/worlds",
  ]) {
    const { world } = await json(submit("alice", { path }), [201, 202]);
    await finish(path + "/" + world.id, "alice");
  }
  const before = provider.tasks.length;
  await json(
    submit("alice", { path: "/api/trails/joshua-skull-rock/worlds" }),
    429,
  );
  assert.equal(
    provider.tasks.length,
    before,
    "cap must apply before starting a provider task",
  );
});

for (const photoCount of [1, 2]) {
  await test(
    "private " +
      photoCount +
      "-photo scene, retries and reversible publication",
    async ({ provider, request, submit, json, finish }) => {
      const key = randomUUID();
      const [first, retry] = await Promise.all([
        json(submit("alice", { photos: photoCount, key }), [200, 201, 202]),
        json(submit("alice", { photos: photoCount, key }), [200, 201, 202]),
      ]);
      const created = first.world;
      assert.equal(retry.world.id, created.id);
      const path = route + "/" + created.id;
      assert.equal(created.published, false);
      provider.pending(true);
      const repeated = await json(
        submit("alice", { photos: photoCount, key }),
        [200, 201, 202],
      );
      assert.equal(repeated.world.id, created.id);
      assert.deepEqual((await json(request(route), 200)).worlds, []);
      assert.deepEqual(
        (await json(request(route, { user: "bob" }), 200)).worlds,
        [],
      );
      await json(request(path), 404);
      await json(request(path, { user: "bob" }), 404);
      assert.equal((await request(path + "/splat")).status, 404);
      await json(
        request(path, {
          method: "PATCH",
          user: "alice",
          body: { published: true },
        }),
        409,
      );
      await json(submit("alice", { path: route2 }), 429);
      provider.pending(false);
      const ready = await finish(path, "alice");
      const detail = await json(request(path, { user: "alice" }), 200);
      assert.equal(detail.world.status, "ready");
      assert.equal(ready.format, "spz");
      assert.equal(ready.quality,"draft");
      assert.equal(provider.tasks.at(-1).body.refine,false);
      assert.equal(
        provider.uploads.length,
        photoCount,
        "retry uploaded photos twice",
      );
      assert.deepEqual(
        provider.tasks.map((t) => t.name),
        photoCount === 1
          ? ["images2PosedRGBD", "atlasGenerate", "posedImages2Splats"]
          : ["images2PosedRGBD", "posedImages2Splats"],
      );
      assert.equal((await request(path + "/splat")).status, 404);
      await json(
        request(path, {
          user: "bob",
          method: "PATCH",
          body: { published: true },
        }),
        [403, 404],
      );
      await json(
        request(path, {
          user: "alice",
          method: "PATCH",
          body: { published: true },
        }),
        200,
      );
      const publicList = await json(request(route), 200);
      assert.deepEqual(
        publicList.worlds.map((w) => w.id),
        [created.id],
      );
      assert.deepEqual((await json(request(route2), 200)).worlds, []);
      const listing = JSON.stringify(publicList);
      for (const privateValue of [
        apiKey,
        signedFile,
        "asset_photo_",
        "asset_finished",
        "op_fixture_",
        "alice@example.test",
        imageSamples[0].toString("base64"),
      ]) {
        assert.equal(
          listing.includes(privateValue),
          false,
          "public view exposed private generation metadata",
        );
      }
      const asset = await request(new URL(ready.splatUrl, site).pathname);
      assert.equal(asset.status, 200);
      assert.deepEqual(Buffer.from(await asset.arrayBuffer()), splat);
      await json(
        request(path, {
          user: "alice",
          method: "PATCH",
          body: { published: false },
        }),
        200,
      );
      assert.deepEqual((await json(request(route), 200)).worlds, []);
      assert.equal((await request(path + "/splat")).status, 404);
      assert.equal(
        (await request(path + "/splat", { user: "alice" })).status,
        200,
      );
    },
  );
}

await test("refined scene retains quality and selects its lighter SPZ", async ({request,submit,json,finish,provider}) => {
  const first = await json(submit("alice",{photos:2,quality:"refined"}),[201,202]);
  const ready = await finish(route+"/"+first.world.id,"alice");
  assert.equal(ready.quality,"refined");
  assert.equal(provider.tasks.at(-1).body.refine,true);
  assert.equal((await request(ready.splatUrl,{user:"alice"})).status,200);
});
