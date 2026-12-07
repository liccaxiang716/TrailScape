"""Compare TrailScape's two primary paths and GPX downloads to live NPS source vertices.

Run with Python 3, or supply a saved NPS query response as the first argument.
"""
import json
import math
from pathlib import Path
import sys
from urllib.parse import urlencode
from urllib.request import Request, urlopen
from xml.etree import ElementTree

root = Path(__file__).resolve().parents[1]
assets = root / "public/geodata"
read = lambda path: json.loads(path.read_text())
yosemite = read(assets / "yosemite-route-source.json")["route"]
barker = read(assets / "barker-dam-source.json")
feature_ids = yosemite["sourceFeatureIds"] + barker["sourceFeatureIds"]
query = urlencode(dict(objectIds=",".join(map(str, feature_ids)), returnGeometry="true",
                       outFields="OBJECTID,TRLNAME,UNITCODE", outSR=4326, f="json"))
if len(sys.argv) == 2:
    source = read(Path(sys.argv[1]))
else:
    request = Request(yosemite["sourceURL"] + "/query?" + query, headers={"User-Agent": "TrailScape route verification"})
    with urlopen(request, timeout=45) as response:
        source = json.load(response)
assert source["spatialReference"]["wkid"] == 4326
paths = {f["attributes"]["OBJECTID"]: [p[:2] for p in f["geometry"]["paths"][0]]
         for f in source["features"] if len(f["geometry"]["paths"]) == 1}
assert set(paths) == set(feature_ids)

def meters(a, b):
    radians = math.pi / 180
    h = math.sin((a[1] - b[1]) * radians / 2) ** 2
    h += math.cos(a[1] * radians) * math.cos(b[1] * radians) * math.sin((a[0]-b[0]) * radians / 2) ** 2
    return 12742000 * math.asin(math.sqrt(h))

def verify(expected, app_file, geo_file, track_file):
    app = read(root / "src" / app_file)["coordinates"]
    geojson = read(assets / geo_file)["geometry"]["coordinates"]
    gpx = [[float(p.attrib["lon"]), float(p.attrib["lat"])] for p in ElementTree.parse(assets / track_file).findall(".//{*}trkpt")]
    for output in [app, geojson, gpx]:
        assert len(output) == len(expected), (track_file, len(output), len(expected))
        assert max(meters(p,q) for p,q in zip(output,expected)) < .15, track_file
        assert meters(output[0], output[-1]) < .01, track_file + " must return to trailhead"
    length = sum(meters(a,b) for a,b in zip(expected,expected[1:]))
    print(f"{track_file}: {len(expected)} points, {length:.1f} m, matches NPS geometry and returns to start.")

loop = []
for feature_id in yosemite["sourceFeatureIds"]:
    line = paths[feature_id]
    if loop and meters(loop[-1],line[-1]) < .02:
        line = line[::-1]
    if loop:
        assert meters(loop[-1],line[0]) < .02
    loop.extend(line[1:] if loop else line)
verify(loop, "geoRoute.json", "yosemite-route.geojson", "lower-yosemite-fall.gpx")

# The NPS feature ends at the access-stem junction. Project that endpoint
# onto its recorded stem and follow the existing vertices back to the car park.
line = paths[barker["sourceFeatureIds"][0]]
i,j = barker["normalization"]["earlierSourceEdgeIndexes"]
a,b = line[i],line[j]
last = line[-1]
coslat = math.cos(math.radians(last[1]))
dx,dy = (b[0]-a[0])*coslat,b[1]-a[1]
t = ((last[0]-a[0])*coslat*dx+(last[1]-a[1])*dy) / (dx*dx+dy*dy)
junction = [a[0]+t*(b[0]-a[0]),a[1]+t*(b[1]-a[1])]
assert 0 <= t <= 1 and meters(junction,last) < 1
verify(line + [junction] + line[:i+1][::-1], "joshuaRoute.json", "barker-dam-route.geojson", "barker-dam.gpx")
