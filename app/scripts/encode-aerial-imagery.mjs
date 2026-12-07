#!/usr/bin/env node
/** Encode registered NAIP exports, preserving their complete geographic extent. */
import fs from "node:fs/promises";
import path from "node:path";
import { createRequire } from "node:module";
import { createHash } from "node:crypto";

const args = process.argv.slice(2);
function argument(name, fallback) {
  const index = args.indexOf(name);
  return index >= 0 ? args[index + 1] : fallback;
}
function integerArgument(name, fallback, minimum, maximum) {
  const value = Number(argument(name, fallback));
  if (!Number.isInteger(value) || value < minimum || value > maximum) {
    throw new Error(`${name} must be an integer from ${minimum} to ${maximum}`);
  }
  return value;
}

const recordsPath = argument("--records");
const outputDirectory = argument("--output");
if (!recordsPath || !outputDirectory) {
  throw new Error(
    "Usage: node encode-aerial-imagery.mjs --records <records.json> " +
      "--output <public/aerial> [--sharp-module <sharp>] " +
      "[--texture-size 1536] [--mini-size 640] [--quality 84] [--mini-quality 80]",
  );
}
const textureSize = integerArgument("--texture-size", 1536, 256, 4000);
const miniatureSize = integerArgument("--mini-size", 640, 128, textureSize);
const quality = integerArgument("--quality", 84, 1, 100);
const miniatureQuality = integerArgument("--mini-quality", 80, 1, 100);
const require = createRequire(path.join(process.cwd(), "package.json"));
const sharp = require(argument("--sharp-module", "sharp"));
const records = JSON.parse(await fs.readFile(recordsPath, "utf8"));
await fs.mkdir(outputDirectory, { recursive: true });

function hash(buffer) {
  return createHash("sha256").update(buffer).digest("hex");
}
function encode(image, longestSide, outputQuality) {
  return image
    .clone()
    .resize({
      width: longestSide,
      height: longestSide,
      fit: "inside",
      withoutEnlargement: true,
    })
    .toColourspace("srgb")
    .webp({ quality: outputQuality, effort: 6, smartSubsample: true })
    .toBuffer({ resolveWithObject: true });
}

const areas = {};
for (const record of records) {
  const source = await fs.readFile(record.pngPath);
  const image = sharp(source);
  const metadata = await image.metadata();
  const statistics = await image.stats();
  if (metadata.width !== record.width || metadata.height !== record.height) {
    throw new Error(`Export dimensions mismatch: ${record.id}`);
  }
  if (statistics.channels.slice(0, 3).every((channel) => channel.stdev < 1)) {
    throw new Error(`Blank aerial export: ${record.id}`);
  }
  const coverage = statistics.channels.length === 4
    ? statistics.channels[3].mean / 255
    : 1;
  if (coverage < 0.995) {
    throw new Error(
      `Incomplete NAIP coverage: ${record.id} (${(coverage * 100).toFixed(2)}%)`,
    );
  }

  const full = await encode(image, textureSize, quality);
  const miniature = await encode(image, miniatureSize, miniatureQuality);
  await fs.writeFile(path.join(outputDirectory, `${record.id}.webp`), full.data);
  await fs.writeFile(
    path.join(outputDirectory, `${record.id}-mini.webp`),
    miniature.data,
  );

  const { pngPath, ...entry } = record;
  areas[record.id] = {
    ...entry,
    sourceExport: { width: record.width, height: record.height },
    width: full.info.width,
    height: full.info.height,
    approxGroundSampleDistanceMeters: {
      x: +(record.groundWidthMeters / full.info.width).toFixed(4),
      y: +(record.groundHeightMeters / full.info.height).toFixed(4),
    },
    registration: {
      ...record.registration,
      resampledOrCroppedAfterExport: true,
      uniformlyDownsampledAfterExport: true,
      croppedAfterExport: false,
      postExportProcessing: "Uniform full-extent downsampling only; no crop, rotation, geographic shift, or reprojection.",
    },
    textureURL: `/aerial/${record.id}.webp`,
    miniTextureURL: `/aerial/${record.id}-mini.webp`,
    encoding: {
      format: "WebP",
      longestSide: textureSize,
      quality,
      sha256: hash(full.data),
      bytes: full.data.length,
      mini: {
        width: miniature.info.width,
        height: miniature.info.height,
        longestSide: miniatureSize,
        quality: miniatureQuality,
        bytes: miniature.data.length,
        sha256: hash(miniature.data),
      },
    },
    imageValidation: {
      nonBlank: true,
      opaque: statistics.isOpaque,
      coverageFraction: +coverage.toFixed(6),
      channelStandardDeviation: statistics.channels
        .slice(0, 3)
        .map((channel) => +channel.stdev.toFixed(3)),
    },
  };
  console.log(
    `${record.id}: ${full.info.width}×${full.info.height}, ` +
      `${full.data.length.toLocaleString()} + ${miniature.data.length.toLocaleString()} bytes`,
  );
}

const manifest = {
  schemaVersion: 2,
  title: "Registered USDA NAIP aerial imagery",
  attribution: "USDA NAIP / USGS The National Map",
  license: "Public domain, United States",
  serviceURL: "https://imagery.nationalmap.gov/arcgis/rest/services/USGSNAIPImagery/ImageServer",
  licenseVerificationURL: "https://imagery.nationalmap.gov/arcgis/rest/services/USGSNAIPImagery/ImageServer",
  documentationURL: "https://www.usgs.gov/tools/download-data-maps-national-map",
  generatedAt: new Date().toISOString(),
  notes: [
    "Aerial orthophotos are geographic source imagery, not generated illustrations and not live conditions.",
    "Each texture uses exactly the existing USGS elevation-grid WGS84 outer-edge bounds. No terrain footprint was changed.",
    "Images were exported in EPSG:4326 with aspect-ratio adjustment disabled and server extents verified against all four requested edges.",
    "Columns run west to east; rows run north to south. Existing mesh UVs use u=(longitude-west)/(east-west),v=(latitude-south)/(north-south).",
    "Original image exports are cached outside the source checkout. Product WebP textures are uniformly downsampled over that same entire extent; they are never cropped or shifted.",
  ],
  areas,
};
await fs.writeFile(
  path.join(outputDirectory, "sources.json"),
  JSON.stringify(manifest, null, 2) + "\n",
);
