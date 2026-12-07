#!/usr/bin/env python3
"""Build small, attributed illustrated-map snapshots from actual OSM geometry.

No Python packages are required. Two bounded map extracts are cached outside the
source tree. Missing members of relevant multipolygons are fetched once, then all
geometry is clipped to the local route-surroundings bbox before publication.
The selected hiking routes remain the separate NPS source data.
"""
import argparse
from collections import Counter
from datetime import datetime, timezone
import hashlib
import json
import math
from pathlib import Path
import subprocess
import xml.etree.ElementTree as ET

ROOT = Path(__file__).resolve().parents[1]
AREAS = {
    "yosemite": [-119.615, 37.736, -119.577, 37.760],
    "joshua": [-116.160, 34.007, -116.130, 34.034],
}
OSM_API = "https://www.openstreetmap.org/api/0.6"
LICENSE = "https://www.openstreetmap.org/copyright"
ROADS = {"primary", "secondary", "tertiary", "unclassified", "residential", "service", "track"}
USER_AGENT = "TrailScapeMap/1.0 (bounded student field-map data preparation)"


def fetch(url, path, refresh=False):
    if not path.exists() or refresh:
        subprocess.run(["curl", "-fsSL", "--max-time", "60", "--max-filesize", "20000000",
                        "-A", USER_AGENT, url, "-o", str(path)], check=True)
    return ET.parse(path).getroot()


def tags(element):
    return {tag.attrib["k"]: tag.attrib["v"] for tag in element.findall("tag")}


def area_kind(t):
    natural = t.get("natural")
    if natural == "wood" or t.get("landuse") == "forest": return "forest"
    if natural == "grassland" or t.get("landuse") in {"meadow", "grass"}: return "meadow"
    if natural in {"scrub", "heath", "wetland"}: return "scrub"
    if natural in {"bare_rock", "scree", "shingle"}: return "rock"
    if natural == "water" or t.get("waterway") == "riverbank": return "water"
    if "building" in t and t["building"] != "no": return "building"
    if t.get("amenity") == "parking": return "parking"
    return None


def amenity_type(t):
    if t.get("access") in {"no", "private", "customers"}: return None
    if t.get("amenity") == "toilets": return "toilets"
    if t.get("amenity") == "parking": return "parking"
    if t.get("highway") == "bus_stop": return "bus_stop"
    if t.get("tourism") == "information" and t.get("information") in {"office", "visitor_centre"}: return "visitor_centre"
    if t.get("tourism") == "picnic_site": return "picnic_site"
    if t.get("tourism") == "viewpoint": return "viewpoint"
    if t.get("highway") == "trailhead": return "trailhead"
    return None


def in_bbox(p, b):
    return b[0] <= p[0] <= b[2] and b[1] <= p[1] <= b[3]


def unique(points):
    result = []
    for point in points:
        p = [round(point[0], 7), round(point[1], 7)]
        if not result or result[-1] != p: result.append(p)
    return result


def clip_segment(a, b, bbox):
    # Liang–Barsky rectangular clipping retains the source path shape inside.
    dx, dy = b[0] - a[0], b[1] - a[1]
    lo, hi = 0.0, 1.0
    for p, q in [(-dx, a[0]-bbox[0]), (dx, bbox[2]-a[0]),
                 (-dy, a[1]-bbox[1]), (dy, bbox[3]-a[1])]:
        if abs(p) < 1e-15:
            if q < 0: return None
        elif p < 0: lo = max(lo, q/p)
        else: hi = min(hi, q/p)
        if lo > hi: return None
    return [[a[0]+lo*dx, a[1]+lo*dy], [a[0]+hi*dx, a[1]+hi*dy]]


def clip_line(points, bbox):
    parts, active = [], []
    for a, b in zip(points, points[1:]):
        segment = clip_segment(a, b, bbox)
        if segment:
            clipped = unique(segment)
            if len(clipped) < 2: continue
            start, end = clipped
            if active and active[-1] != start:
                if len(active) > 1: parts.append(active)
                active = []
            if not active: active = [start]
            if active[-1] != end: active.append(end)
        elif active:
            if len(active) > 1: parts.append(active)
            active = []
    if len(active) > 1: parts.append(active)
    return parts


def clip_ring(ring, bbox):
    # Sutherland–Hodgman clips real cover outlines to the local rectangle.
    points = ring[:-1] if ring and ring[0] == ring[-1] else ring[:]
    for axis, edge, sign in [(0,bbox[0],1),(0,bbox[2],-1),(1,bbox[1],1),(1,bbox[3],-1)]:
        output = []
        if not points: return []
        previous = points[-1]
        prev_in = sign*(previous[axis]-edge) >= 0
        for current in points:
            cur_in = sign*(current[axis]-edge) >= 0
            if cur_in != prev_in:
                span = current[axis]-previous[axis]
                ratio = (edge-previous[axis])/span if span else 0
                crossing = [previous[i]+ratio*(current[i]-previous[i]) for i in (0,1)]
                crossing[axis] = edge
                output.append(crossing)
            if cur_in: output.append(current)
            previous, prev_in = current, cur_in
        points = output
    points = unique(points)
    if points and points[0] != points[-1]: points.append(points[0])
    return points if len(points) >= 4 else []


def area(ring):
    return abs(sum(a[0]*b[1]-b[0]*a[1] for a,b in zip(ring,ring[1:]))) / 2


def point_inside(point, ring):
    inside = False
    x, y = point
    for a, b in zip(ring, ring[1:]):
        if (a[1] > y) != (b[1] > y) and x < (b[0]-a[0])*(y-a[1])/(b[1]-a[1])+a[0]:
            inside = not inside
    return inside


def simplify(points, metres=1.0):
    if len(points) < 4: return unique(points)
    factor_x = math.cos(math.radians(sum(p[1] for p in points)/len(points))) * 111320
    factor_y = 111320
    def dist(p, a, b):
        px,py=(p[0]-a[0])*factor_x,(p[1]-a[1])*factor_y
        dx,dy=(b[0]-a[0])*factor_x,(b[1]-a[1])*factor_y
        frac = max(0,min(1,(px*dx+py*dy)/(dx*dx+dy*dy))) if dx*dx+dy*dy else 0
        return math.hypot(px-frac*dx,py-frac*dy)
    keep = {0,len(points)-1}
    pending = [(0,len(points)-1)]
    while pending:
        first,last = pending.pop()
        if last-first < 2: continue
        far,index = max((dist(points[i],points[first],points[last]),i) for i in range(first+1,last))
        if far > metres:
            keep.add(index);pending.extend([(first,index),(index,last)])
    result = unique([points[i] for i in sorted(keep)])
    if points[0] == points[-1] and len(result) < 4: return unique(points)
    return result


def stitch(parts):
    pending = [p[:] for p in parts if len(p) >= 2]
    rings, incomplete = [], 0
    while pending:
        chain = pending.pop()
        while chain[0] != chain[-1]:
            found = False
            for i, part in enumerate(pending):
                if chain[-1] == part[0]: chain += part[1:]
                elif chain[-1] == part[-1]: chain += list(reversed(part[:-1]))
                elif chain[0] == part[-1]: chain = part[:-1] + chain
                elif chain[0] == part[0]: chain = list(reversed(part[1:])) + chain
                else: continue
                pending.pop(i);found = True;break
            if not found: incomplete += 1;break
        if chain[0] == chain[-1] and len(chain) >= 4: rings.append(chain)
    return rings, incomplete


def properties(kind, element, t):
    result = {"kind":kind,"osmId":element.tag+"/"+element.attrib["id"]}
    if t.get("name"): result["name"] = t["name"]
    for key in ["intermittent", "seasonal", "access", "surface"]:
        if key in t: result[key] = t[key]
    if t.get("waterway"): result["waterway"] = t["waterway"]
    if t.get("highway"): result["roadClass"] = t["highway"]
    if t.get("natural"): result["natural"] = t["natural"]
    if amenity_type(t): result["amenityType"] = amenity_type(t)
    return result


def build(name, bbox, cache, refresh=False):
    map_url = OSM_API + "/map?bbox=" + ",".join(str(n) for n in bbox)
    base_path = cache/(name+"-osm.xml")
    raw = fetch(map_url, base_path, refresh)
    elements = {(e.tag,e.attrib["id"]):e for e in raw if e.tag in {"node","way","relation"}}
    originals = list(elements.values())
    selected_relations = [e for e in originals if e.tag == "relation" and tags(e).get("type") == "multipolygon" and area_kind(tags(e))]
    supplement = []
    for relation in selected_relations:
        if not any(m.attrib["type"] == "way" and ("way",m.attrib["ref"]) not in elements for m in relation.findall("member")): continue
        url = OSM_API+"/relation/"+relation.attrib["id"]+"/full"
        path = cache/(name+"-relation-"+relation.attrib["id"]+".xml")
        full = fetch(url,path,refresh)
        for element in full:
            if element.tag in {"node","way","relation"}: elements[(element.tag,element.attrib["id"])] = element
        supplement.append({"url":url,"sha256":hashlib.sha256(path.read_bytes()).hexdigest()})
    nodes = {id:[float(e.attrib["lon"]),float(e.attrib["lat"])] for (kind,id),e in elements.items() if kind == "node"}
    ways = {id:e for (kind,id),e in elements.items() if kind == "way"}
    def coordinates(way):
        refs = [n.attrib["ref"] for n in way.findall("nd")]
        return [nodes[ref] for ref in refs] if all(ref in nodes for ref in refs) else []
    features, represented, skipped_relations = [], set(), []
    def add(element,t,kind,geometry,**extra):
        features.append({"type":"Feature","properties":{**properties(kind,element,t),**extra},"geometry":geometry})
    # Multipolygon rings are assembled from true member ways before clipping.
    for relation in selected_relations:
        relation = elements[("relation",relation.attrib["id"])]; t = tags(relation)
        parts = {"outer":[],"inner":[]}
        ids = []
        for member in relation.findall("member"):
            if member.attrib["type"] != "way": continue
            role = member.attrib.get("role") or "outer"
            if role not in parts: continue
            way = ways.get(member.attrib["ref"])
            if way is not None:
                path = coordinates(way)
                if path: parts[role].append(path);ids.append(member.attrib["ref"])
        outer, incomplete = stitch(parts["outer"])
        inner, missing_holes = stitch(parts["inner"])
        if incomplete or missing_holes:
            skipped_relations.append(relation.attrib["id"])
            continue
        polygons = []
        for ring in outer:
            clipped = clip_ring(ring,bbox)
            if not clipped or area(clipped) < 1e-12: continue
            holes = []
            for hole in inner:
                clipped_hole = clip_ring(hole,bbox)
                if clipped_hole and point_inside(hole[0],ring): holes.append(simplify(clipped_hole))
            polygons.append([simplify(clipped),*holes])
        if polygons:
            geometry = {"type":"Polygon","coordinates":polygons[0]} if len(polygons)==1 else {"type":"MultiPolygon","coordinates":polygons}
            add(relation,t,area_kind(t),geometry)
            represented.update(ids)
    for element in originals:
        t = tags(element)
        if element.tag == "node":
            point = nodes[element.attrib["id"]]
            if not in_bbox(point,bbox): continue
            at = amenity_type(t)
            if at: add(element,t,"amenity",{"type":"Point","coordinates":point})
            elif t.get("waterway") == "waterfall": add(element,t,"water",{"type":"Point","coordinates":point},featureType="waterfall")
            elif t.get("natural") == "peak" and t.get("name"): add(element,t,"rock",{"type":"Point","coordinates":point},featureType="peak")
        elif element.tag == "way":
            if element.attrib["id"] in represented: continue
            path = coordinates(element)
            if len(path)<2: continue
            kind = area_kind(t)
            if kind and path[0]==path[-1]:
                clipped = clip_ring(path,bbox)
                if clipped and area(clipped)>1e-12:
                    add(element,t,kind,{"type":"Polygon","coordinates":[simplify(clipped,0 if kind=="building" else 1)]})
            elif t.get("waterway") in {"river","stream","drain","ditch"} or t.get("highway") in ROADS or t.get("natural")=="cliff":
                kind = "stream" if t.get("waterway") else "road" if t.get("highway") else "rock"
                lines = [simplify(part) for part in clip_line(path,bbox)]
                if lines:
                    geometry = {"type":"LineString","coordinates":lines[0]} if len(lines)==1 else {"type":"MultiLineString","coordinates":lines}
                    add(element,t,kind,geometry,**({"featureType":"cliff"} if t.get("natural")=="cliff" else {}))
    now = datetime.fromtimestamp(base_path.stat().st_mtime,timezone.utc).isoformat(timespec="seconds").replace("+00:00","Z")
    metadata = {
        "source":"OpenStreetMap", "attribution":"© OpenStreetMap contributors", "license":"ODbL-1.0", "licenseURL":LICENSE,
        "retrievedAt":now, "sourceURL":map_url, "boundsOrder":"west,south,east,north",
        "notes":["A bounded mapped snapshot, not a statement of current access, water, facilities or conditions.",
                 "NPS supplies the selected hiking route separately; OSM supplies surrounding physical context.",
                 "Geometry clipped to the local bbox and simplified at approximately 1 metre; original OSM IDs retained.",
                 "Tree and rock illustration motifs are symbolic; these features are actual mapped cover/landmark geometry.",
                 "Water marked intermittent or seasonal is not guaranteed to be present."]}
    collection = {"type":"FeatureCollection","bbox":bbox,"metadata":metadata,"features":features}
    source = {**metadata,"bbox":bbox,"featureCount":len(features),"counts":dict(sorted(Counter(f["properties"]["kind"] for f in features).items())),
              "queryEndpoint":OSM_API+"/map", "method":"GET bounded OSM map extract; full geometry of relevant incomplete multipolygons",
              "rawExtractSHA256":hashlib.sha256(base_path.read_bytes()).hexdigest(),"relationSupplements":supplement,"skippedIncompleteRelationIDs":skipped_relations,
              "overpassFallbackReason":"Primary Overpass endpoint returned HTTP 406 / TLS failure during preparation; direct primary OSM read API used for these two bounded cached extracts."}
    return collection,source


def validate(collection):
    bbox = collection["bbox"]
    identifiers = set()
    allowed = {"forest","meadow","scrub","rock","water","stream","road","building","parking","amenity"}
    def points(geometry):
        value = geometry["coordinates"]
        if geometry["type"] == "Point": yield value
        elif geometry["type"] == "LineString": yield from value
        elif geometry["type"] in {"Polygon","MultiLineString"}:
            for part in value: yield from part
        elif geometry["type"] == "MultiPolygon":
            for polygon in value:
                for ring in polygon: yield from ring
        else: raise ValueError("Unexpected field-map geometry type")
    for feature in collection["features"]:
        props, geometry = feature["properties"],feature["geometry"]
        assert props["kind"] in allowed
        assert props["osmId"].startswith(("node/","way/","relation/"))
        assert props["osmId"] not in identifiers, "Duplicate OSM source feature"
        identifiers.add(props["osmId"])
        for point in points(geometry):
            assert len(point)==2 and all(math.isfinite(n) for n in point)
            assert bbox[0]-1e-8 <= point[0] <= bbox[2]+1e-8 and bbox[1]-1e-8 <= point[1] <= bbox[3]+1e-8, "Feature escaped local bounds"
        polygons = [geometry["coordinates"]] if geometry["type"]=="Polygon" else geometry["coordinates"] if geometry["type"]=="MultiPolygon" else []
        for polygon in polygons:
            for ring in polygon: assert len(ring)>=4 and ring[0]==ring[-1], "Unclosed cover ring"
    assert collection["metadata"]["licenseURL"] == LICENSE
    assert collection["metadata"]["attribution"] == "© OpenStreetMap contributors"
    assert identifiers, "The field-map snapshot is empty"


def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--cache",type=Path,default=ROOT.parent/"field-map-research")
    parser.add_argument("--refresh",action="store_true",help="Fetch a new OSM snapshot instead of reusing cached XML")
    parser.add_argument("--check",action="store_true",help="Validate committed snapshots without accessing the network")
    args=parser.parse_args()
    source={"license":"ODbL-1.0","attribution":"© OpenStreetMap contributors","licenseURL":LICENSE,"trails":{}}
    destination=ROOT/"src/maps/data"
    public=ROOT/"public/geodata"
    if args.check:
        for name,bbox in AREAS.items():
            data=destination/(name+"-field.json")
            collection=json.loads(data.read_text());validate(collection)
            assert collection["bbox"]==bbox
            assert data.read_bytes()==(public/(name+"-field.geojson")).read_bytes()
            route=json.loads((ROOT/"src"/("geoRoute.json" if name=="yosemite" else "joshuaRoute.json")).read_text())["coordinates"]
            assert all(in_bbox(point,bbox) for point in route), "Field coverage must contain the full NPS route"
            print("PASS",name,len(collection["features"]),"bounded, attributed field-map features; entire NPS route covered")
        assert (destination/"field-source.json").read_bytes()==(public/"field-source.json").read_bytes()
        return
    args.cache.mkdir(parents=True,exist_ok=True)
    destination.mkdir(parents=True,exist_ok=True)
    public.mkdir(parents=True,exist_ok=True)
    for name,bbox in AREAS.items():
        collection,provenance=build(name,bbox,args.cache,args.refresh)
        validate(collection)
        encoded=json.dumps(collection,ensure_ascii=False,separators=(",",":"))+"\n"
        (destination/(name+"-field.json")).write_text(encoded)
        (public/(name+"-field.geojson")).write_text(encoded)
        source["trails"][name]=provenance
        print(name,len(encoded.encode()),"bytes",provenance["counts"])
    manifest=json.dumps(source,ensure_ascii=False,indent=2)+"\n"
    (destination/"field-source.json").write_text(manifest)
    (public/"field-source.json").write_text(manifest)


if __name__ == "__main__": main()
