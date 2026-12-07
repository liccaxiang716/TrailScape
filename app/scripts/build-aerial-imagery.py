#!/usr/bin/env python3
"""Acquire registered USDA NAIP imagery for all eight terrain areas.

The fetcher needs only the Python standard library. Product encoding needs Node
and the optional sharp package. It is not a runtime dependency of TrailScape.

    python3 scripts/build-aerial-imagery.py --node node --sharp-module sharp

Use --fetch-only to download/cache source exports without writing product assets.
The source export is 2048px by default; encoded textures are 1536px and miniatures
640px. Uniform downsampling preserves the complete, verified geographic extent.
"""
import argparse
import concurrent.futures
import datetime
import hashlib
import json
import math
import pathlib
import subprocess
import time
import urllib.parse
import urllib.request

ROOT = pathlib.Path(__file__).resolve().parents[1]
SERVICE = (
    "https://imagery.nationalmap.gov/arcgis/rest/services/"
    "USGSNAIPImagery/ImageServer"
)
USER_AGENT = "TrailScape registered public-domain NAIP imagery acquisition"


def get(url, binary=False):
    """Retrieve one public source response, with bounded retries."""
    last_error = None
    for attempt in range(3):
        try:
            request = urllib.request.Request(
                url, headers={"User-Agent": USER_AGENT}
            )
            with urllib.request.urlopen(request, timeout=150) as response:
                body = response.read()
            return body if binary else json.loads(body)
        except Exception as error:
            last_error = error
            if attempt < 2:
                time.sleep(2 + attempt * 3)
    raise last_error


def distance(a, b):
    """Haversine distance in metres; coordinates are longitude, latitude."""
    radians = math.pi / 180
    dlat = (b[1] - a[1]) * radians
    dlon = (b[0] - a[0]) * radians
    value = (
        math.sin(dlat / 2) ** 2
        + math.cos(a[1] * radians)
        * math.cos(b[1] * radians)
        * math.sin(dlon / 2) ** 2
    )
    return 12742000 * math.atan2(
        math.sqrt(value), math.sqrt(max(0, 1 - value))
    )


def write_json(path, value):
    path.write_text(json.dumps(value, indent=2) + "\n")


def validate_export(key, exported, bounds, width, height):
    """Reject ArcGIS defaults that silently expand the requested footprint."""
    if exported.get("error"):
        raise RuntimeError(key + ": " + json.dumps(exported["error"]))
    extent = exported.get("extent", {})
    actual = [extent.get(name) for name in ("xmin", "ymin", "xmax", "ymax")]
    if any(
        value is None or abs(value - expected) > 1e-9
        for value, expected in zip(actual, bounds)
    ):
        raise RuntimeError(
            f"{key}: server changed registered footprint: {actual} != {bounds}"
        )
    reference = extent.get("spatialReference", {})
    wkid = reference.get("latestWkid", reference.get("wkid"))
    if wkid != 4326:
        raise RuntimeError(f"{key}: expected WGS84 export, received {reference}")
    if exported.get("width") != width or exported.get("height") != height:
        raise RuntimeError(key + ": server changed image dimensions")
    return extent


def fetch_area(grid_path, args, cache):
    key = grid_path.stem
    grid = json.loads(grid_path.read_text())
    bounds = grid["bounds"]
    west, south, east, north = bounds
    directory = cache / key
    directory.mkdir(parents=True, exist_ok=True)
    record_file = directory / "record.json"
    png_file = directory / "source.png"
    if not args.refresh and record_file.exists() and png_file.exists():
        record = json.loads(record_file.read_text())
        if (
            record["boundsLonLat"] == bounds
            and record.get("requestedLongestSide") == args.size
        ):
            print(key, "cached", flush=True)
            return record

    middle_latitude = (south + north) / 2
    width_metres = distance([west, middle_latitude], [east, middle_latitude])
    height_metres = distance([west, south], [west, north])
    image_scale = args.size / max(width_metres, height_metres)
    width = max(2, round(width_metres * image_scale))
    height = max(2, round(height_metres * image_scale))
    catalog_parameters = {
        "f": "json",
        "where": "Category=1",
        "geometry": ",".join(map(str, bounds)),
        "geometryType": "esriGeometryEnvelope",
        "inSR": 4326,
        "spatialRel": "esriSpatialRelIntersects",
        "returnGeometry": "false",
        "outFields": (
            "OBJECTID,Name,Year,acquisition_date,resolution_value,"
            "resolution_units,agency,vendor,download_url"
        ),
    }
    catalog_url = SERVICE + "/query?" + urllib.parse.urlencode(catalog_parameters)
    catalog = get(catalog_url)
    if catalog.get("error"):
        raise RuntimeError(key + ": " + json.dumps(catalog["error"]))
    write_json(directory / "catalog.json", catalog)
    footprints = [feature["attributes"] for feature in catalog.get("features", [])]
    if not footprints:
        raise RuntimeError(key + ": no NAIP primary footprint intersects terrain")
    latest_year = max(int(item.get("Year") or 0) for item in footprints)
    selected = [
        item for item in footprints if int(item.get("Year") or 0) == latest_year
    ]
    raster_ids = [item["OBJECTID"] for item in selected]
    mosaic = {
        "mosaicMethod": "esriMosaicLockRaster",
        "lockRasterIds": raster_ids,
        "mosaicOperation": "MT_FIRST",
    }
    export_parameters = {
        "f": "json",
        "bbox": ",".join(map(str, bounds)),
        "bboxSR": 4326,
        "imageSR": 4326,
        "size": f"{width},{height}",
        "adjustAspectRatio": "false",
        "returnSquarePixels": "false",
        "format": "png32",
        "interpolation": "RSP_BilinearInterpolation",
        "renderingRule": json.dumps(
            {"rasterFunction": "NaturalColor"}, separators=(",", ":")
        ),
        "mosaicRule": json.dumps(mosaic, separators=(",", ":")),
    }
    export_url = SERVICE + "/exportImage?" + urllib.parse.urlencode(
        export_parameters
    )
    exported = get(export_url)
    extent = validate_export(key, exported, bounds, width, height)
    image_url = exported["href"]
    if urllib.parse.urlparse(image_url).hostname != "imagery.nationalmap.gov":
        raise RuntimeError("Unexpected exported-image host")
    pixels = get(image_url, binary=True)
    if not pixels.startswith(b"\x89PNG\r\n\x1a\n"):
        raise RuntimeError(key + ": exported image is not PNG")
    png_file.write_bytes(pixels)
    write_json(directory / "export.json", exported)
    record = {
        "id": key,
        "boundsLonLat": bounds,
        "crs": "EPSG:4326",
        "width": width,
        "height": height,
        "requestedLongestSide": args.size,
        "groundWidthMeters": round(width_metres, 3),
        "groundHeightMeters": round(height_metres, 3),
        "approxGroundSampleDistanceMeters": {
            "x": round(width_metres / width, 4),
            "y": round(height_metres / height, 4),
        },
        "rowOrder": "north-to-south",
        "source": {
            "name": "USDA NAIP via USGS The National Map",
            "serviceURL": SERVICE,
            "catalogQueryURL": catalog_url,
            "exportRequestURL": export_url,
            "mosaicRule": mosaic,
            "sourceYear": latest_year,
            "rasters": selected,
            "retrievedAt": datetime.datetime.now(datetime.timezone.utc).isoformat(),
            "rawImageSHA256": hashlib.sha256(pixels).hexdigest(),
        },
        "serverExtent": extent,
        "pngPath": str(png_file),
        "registration": {
            "boundsOrder": "west,south,east,north",
            "imageColumnDirection": "west-to-east",
            "imageRowDirection": "north-to-south",
            "uvOrigin": "southwest",
            "u": "(longitude-west)/(east-west)",
            "v": "(latitude-south)/(north-south)",
            "pixelCenterLongitude": "west+(column+0.5)*(east-west)/width",
            "pixelCenterLatitude": "north-(row+0.5)*(north-south)/height",
            "adjustAspectRatio": False,
            "resampledOrCroppedAfterExport": False,
        },
        "license": {
            "status": "Public domain, United States",
            "attribution": "USDA NAIP / USGS The National Map",
            "verificationURL": SERVICE,
            "description": (
                "The official service describes its NAIP orthoimagery as public "
                "domain. NAIP aerial photographs are not live imagery."
            ),
        },
    }
    write_json(record_file, record)
    print(
        key, f"{width}x{height}", f"NAIP {latest_year}",
        f"{len(pixels):,} source bytes", flush=True,
    )
    return record


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--cache", type=pathlib.Path, default=ROOT.parent / "naip-imagery")
    parser.add_argument("--output", type=pathlib.Path, default=ROOT / "public/aerial")
    parser.add_argument("--size", type=int, default=2048, help="Source-export longest side")
    parser.add_argument("--texture-size", type=int, default=1536)
    parser.add_argument("--mini-size", type=int, default=640)
    parser.add_argument("--quality", type=int, default=84)
    parser.add_argument("--mini-quality", type=int, default=80)
    parser.add_argument("--refresh", action="store_true")
    parser.add_argument("--fetch-only", action="store_true")
    parser.add_argument("--node", default="node")
    parser.add_argument("--sharp-module", default="sharp")
    args = parser.parse_args()
    if not 256 <= args.size <= 4000:
        parser.error("Source image longest side must be 256–4000 (service limit).")
    cache = args.cache.resolve()
    cache.mkdir(parents=True, exist_ok=True)
    metadata = get(SERVICE + "?f=pjson")
    write_json(cache / "service-metadata.json", metadata)
    grid_paths = sorted((ROOT / "src/maps/data/terrain").glob("*.json"))
    with concurrent.futures.ThreadPoolExecutor(max_workers=2) as pool:
        records = list(pool.map(lambda item: fetch_area(item, args, cache), grid_paths))
    records_path = cache / "records.json"
    write_json(records_path, records)
    if not args.fetch_only:
        subprocess.run(
            [
                args.node, str(ROOT / "scripts/encode-aerial-imagery.mjs"),
                "--records", str(records_path),
                "--output", str(args.output.resolve()),
                "--sharp-module", args.sharp_module,
                "--texture-size", str(args.texture_size),
                "--mini-size", str(args.mini_size),
                "--quality", str(args.quality),
                "--mini-quality", str(args.mini_quality),
            ],
            check=True,
        )
    print("Ready:", records_path, flush=True)


if __name__ == "__main__":
    main()
