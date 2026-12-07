import * as L from "leaflet";
import type { LonLat } from "../geography";
import type { routeMileposts } from "./routeOrientation";

/** Labels follow the measured trace. Keep the clickable stop pins in front at every zoom. */
export function addMileageLayer(map: L.Map, posts: ReturnType<typeof routeMileposts>, stops: LonLat[], ends: LonLat[]) {
  const group = L.layerGroup().addTo(map);
  const project = ([lon, lat]: LonLat) => map.latLngToContainerPoint([lat, lon]);
  const box = (center: L.Point, width: number, height: number) =>
    L.bounds(center.subtract([width / 2, height / 2]), center.add([width / 2, height / 2]));
  function draw() {
    group.clearLayers();
    const frame = L.bounds([2, 2], map.getSize().subtract([2, 2]));
    const occupied = stops.map(point => box(project(point), 46, 46));
    for (const end of ends) occupied.push(box(project(end), 112, 36));
    for (const post of posts) {
      const at = project(post.coordinate);
      if (!frame.contains(at)) continue;
      const label = post.miles + " mi";
      const width = label.length * 7 + 12;
      const diagonal = width / 2 + 12;
      const options = [[0, -17], [0, 17], [diagonal, -14], [-diagonal, 14], [diagonal, 14], [-diagonal, -14], [0, -41], [0, 41]];
      for (const [dx, dy] of options) {
        const center = at.add([dx, dy]);
        const area = box(center, width + 4, 24);
        if (!frame.contains(area) || occupied.some(bounds => bounds.intersects(area))) continue;
        occupied.push(area);
        const anchor = map.containerPointToLatLng(at);
        const tip = map.containerPointToLatLng(center);
        L.polyline([anchor, tip], { color: "#596a70", weight: 1, interactive: false }).addTo(group);
        L.circleMarker(anchor, { radius: 2.5, color: "#576971", fillColor: "#FAFBF6", fillOpacity: 1, weight: 1, interactive: false }).addTo(group);
        L.marker(tip, {
          interactive: false, keyboard: false, zIndexOffset: -500,
          icon: L.divIcon({ className: "geo-milepost", html: label, iconSize: [width, 19], iconAnchor: [width / 2, 9.5] }),
        }).addTo(group);
        break;
      }
    }
  }
  draw();
  map.on("zoomend moveend resize", draw);
  return () => { map.off("zoomend moveend resize", draw); group.remove(); };
}
