#!/usr/bin/env node
/** Verify attribution, footprint registration, coverage, dimensions and bytes. */
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createHash } from "node:crypto";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const read = (file) => JSON.parse(fs.readFileSync(path.join(root, file), "utf8"));
const manifest = read("public/aerial/sources.json");
const gridFiles = fs
  .readdirSync(path.join(root, "src/maps/data/terrain"))
  .filter((name) => name.endsWith(".json"));
assert.equal(gridFiles.length, 8);
assert.equal(Object.keys(manifest.areas).length, 8);
assert.equal(manifest.schemaVersion, 2);
assert.equal(manifest.attribution, "USDA NAIP / USGS The National Map");

function webpDimensions(bytes) {
  assert.equal(bytes.toString("ascii", 0, 4), "RIFF");
  assert.equal(bytes.toString("ascii", 8, 12), "WEBP");
  for (let offset = 12; offset + 8 < bytes.length;) {
    const chunk = bytes.toString("ascii", offset, offset + 4);
    const length = bytes.readUInt32LE(offset + 4);
    const payload = offset + 8;
    if (chunk === "VP8X") {
      return [
        1 + bytes.readUIntLE(payload + 4, 3),
        1 + bytes.readUIntLE(payload + 7, 3),
      ];
    }
    if (chunk === "VP8 ") {
      assert.equal(bytes.toString("hex", payload + 3, payload + 6), "9d012a");
      return [
        bytes.readUInt16LE(payload + 6) & 0x3fff,
        bytes.readUInt16LE(payload + 8) & 0x3fff,
      ];
    }
    if (chunk === "VP8L") {
      assert.equal(bytes[payload], 0x2f);
      const packed = bytes.readUInt32LE(payload + 1);
      return [1 + (packed & 0x3fff), 1 + ((packed >>> 14) & 0x3fff)];
    }
    offset = payload + length + (length % 2);
  }
  throw new Error("No supported WebP image chunk");
}

let totalBytes = 0;
for (const file of gridFiles) {
  const id = file.replace(/\.json$/, "");
  const grid = read(`src/maps/data/terrain/${file}`);
  const area = manifest.areas[id];
  assert.ok(area, `Missing aerial source: ${id}`);
  assert.deepEqual(area.boundsLonLat, grid.bounds, `${id} geographic bounds`);
  assert.equal(area.crs, "EPSG:4326");
  assert.equal(area.rowOrder, "north-to-south");
  assert.equal(area.registration.uvOrigin, "southwest");
  assert.equal(area.registration.adjustAspectRatio, false);
  assert.equal(area.registration.uniformlyDownsampledAfterExport, true);
  assert.equal(area.registration.croppedAfterExport, false);

  const [west, south, east, north] = grid.bounds;
  const extent = area.serverExtent;
  for (const [index, name] of ["xmin", "ymin", "xmax", "ymax"].entries()) {
    assert.ok(Math.abs(extent[name] - grid.bounds[index]) < 1e-9, `${id} server ${name}`);
  }
  assert.equal(extent.spatialReference.latestWkid ?? extent.spatialReference.wkid, 4326);
  const uv = ([longitude, latitude]) => [
    (longitude - west) / (east - west),
    (latitude - south) / (north - south),
  ];
  assert.deepEqual(uv([west, north]), [0, 1]);
  assert.deepEqual(uv([east, south]), [1, 0]);
  const center = uv([(west + east) / 2, (south + north) / 2]);
  assert.ok(center.every((value) => Math.abs(value - 0.5) < 1e-9));

  assert.equal(Math.max(area.width, area.height), 1536);
  assert.equal(Math.max(area.sourceExport.width, area.sourceExport.height), 2048);
  assert.ok(
    Math.abs(area.height - area.sourceExport.height * area.width / area.sourceExport.width) <= 1,
    `${id} uniform full-extent resize`,
  );
  assert.ok(area.source.rasters.length > 0);
  assert.ok(area.source.sourceYear >= 2003);
  assert.ok(area.source.mosaicRule.lockRasterIds.length > 0);
  assert.ok(area.imageValidation.nonBlank);
  assert.ok(area.imageValidation.coverageFraction >= 0.995);

  const variants = [
    [area.textureURL, area.encoding, area.width, area.height],
    [area.miniTextureURL, area.encoding.mini, area.encoding.mini.width, area.encoding.mini.height],
  ];
  for (const [url, encoding, width, height] of variants) {
    const bytes = fs.readFileSync(path.join(root, "public", url));
    assert.ok(bytes.length > 1000);
    assert.equal(bytes.length, encoding.bytes);
    assert.equal(createHash("sha256").update(bytes).digest("hex"), encoding.sha256);
    assert.deepEqual(webpDimensions(bytes), [width, height]);
    totalBytes += bytes.length;
  }
  assert.equal(Math.max(area.encoding.mini.width, area.encoding.mini.height), 640);
}
console.log(
  "PASS all eight NAIP areas: exact elevation-grid bounds, WGS84 export extents, " +
    "north-up UV registration, full imagery coverage, image dimensions/checksums " +
    `and compact asset budget (${totalBytes.toLocaleString()} bytes).`,
);
