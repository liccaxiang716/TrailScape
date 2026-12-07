"""Pack registered USGS GeoTIFFs as decimetre vertices for on-demand 3D rendering.

Pass the original GeoTIFF files as arguments. Their hashes, acquisition URLs and
bounds are recorded in the existing paper-map source metadata.
"""
import hashlib
import json
from pathlib import Path
import struct
import sys

from PIL import Image

ROOT = Path(__file__).resolve().parent.parent


def pack(path, name, bounds):
    image = Image.open(path)
    width, height = image.size
    dx, dy, _ = image.tag_v2[33550]
    _, _, _, west, north, _ = image.tag_v2[33922]
    extent = [west, north - height * dy, west + width * dx, north]
    if any(abs(a - b) > 1e-8 for a, b in zip(extent, bounds)):
        raise ValueError(f"Mismatched DEM bounds for {name}")
    pixels = image.load()
    # GeoTIFF values represent pixel centres. Interpolate onto vertices at
    # the cell edges so the four outer vertices land on the imagery bounds.
    out = bytearray(struct.pack('<HH', width + 1, height + 1))
    for row in range(height + 1):
        a, b = max(0, row - 1), min(height - 1, row)
        for col in range(width + 1):
            l, r = max(0, col - 1), min(width - 1, col)
            metres = (pixels[l, a] + pixels[r, a] + pixels[l, b] + pixels[r, b]) / 4
            out.extend(struct.pack('<H', round(metres * 10)))
    destination = ROOT / 'public' / 'terrain' / (name + '.bin')
    destination.parent.mkdir(exist_ok=True)
    destination.write_bytes(out)


if __name__ == '__main__':
    supplied = {hashlib.sha256(Path(p).read_bytes()).hexdigest(): p for p in sys.argv[1:]}
    if not supplied:
        sys.exit('Pass the source GeoTIFFs for the terrain areas to rebuild.')
    data = ROOT / 'src/maps/data'
    for item in [*data.glob('paper-*.json'), *data.glob('walk-relief/*.json')]:
        page = json.loads(item.read_text())
        dem = next(source for source in page['sources'] if '3D Elevation' in source['source'])
        path = supplied.pop(dem['sha256'], None)
        if path:
            pack(path, item.stem.removeprefix('paper-'), page['boundsLonLat'])
    if supplied:
        sys.exit('Unrecognized source GeoTIFF: ' + ', '.join(supplied.values()))
