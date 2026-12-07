import { assetUrl } from "../siteLocation";
import { useEffect, useMemo, useRef, useState, useId } from "react";
import { createPortal } from "react-dom";
import * as L from "leaflet";
import {
  Crosshair,
  Layers,
  Maximize2,
  Minus,
  Plus,
  Route,
  Satellite,
  Map as MapIcon,
  ChevronDown,
  Check,
  Info,
  Expand,
  Shrink,
  X,
  Trees,
} from "lucide-react";
import { sourceWalkKey } from "../trailCatalog";
import { useTrail } from "../TrailContext";
import { distanceMeters as distance } from "../geography";
import { mapInk } from "../maps/mapInk";
import { pointAt, routeMeasure } from "../maps/routeFrame";
import { routeMileposts } from "../maps/routeOrientation";
import { addMileageLayer } from "../maps/mileageLayer";
import { surfaceGrid } from "../maps/walkSurface";
import { walkRelief } from "../maps/walkRelief";
import { addFieldMap } from "../maps/fieldLayer";
import type { PlannedMoment } from "../planning/trailPlan";
import type { DevicePosition } from "../location/useDeviceLocation";
import InterestMapPin, { interestPinTitle } from "./InterestMapPin";
import PlannerIcon from "./PlannerIcon";
import "leaflet/dist/leaflet.css";
import "./geographic-map.css";
import "../location/location.css";

type Coordinate = [number, number];
type GeoCheckpoint = {
  id: string;
  title: string;
  coordinates: Coordinate;
  progress: number;
};
type Props = {
  route: Coordinate[];
  checkpoints: GeoCheckpoint[];
  progress?: number;
  playing?: boolean;
  unlocked: string[];
  selectedCheckpoint: number | null;
  selectedSegment: number | null;
  sections?: { startProgress: number; endProgress: number }[];
  onCheckpoint: (index: number) => void;
  moments?: PlannedMoment[];
  onMoment?: (index: number) => void;
  onStory?: (index: number) => void;
  onSegment?: (index: number) => void;
  mode?: "route" | "simulation" | "trail" | "complete";
  devicePosition?: DevicePosition | null;
  locationMode?: "device" | "practice";
  expanded?: boolean;
  onExpand?: () => void;
};
type Basemap = "field" | "terrain" | "satellite" | "street";
type InterestTarget = {button: HTMLButtonElement; moment: PlannedMoment};
const toLatLng = ([longitude, latitude]: Coordinate): L.LatLngTuple => [
  latitude,
  longitude,
];
const clamp = (value: number) => Math.max(0, Math.min(1, value));
function sliceRoute(
  route: Coordinate[],
  cumulative: number[],
  total: number,
  start: number,
  end: number,
) {
  return [
    pointAt(route, cumulative, total, start),
    ...route.filter(
      (_, index) =>
        cumulative[index] > start * total && cumulative[index] < end * total,
    ),
    pointAt(route, cumulative, total, end),
  ];
}
function bearing(a: Coordinate, b: Coordinate) {
  const r = Math.PI / 180,
    aLat = a[1] * r,
    bLat = b[1] * r,
    lon = (b[0] - a[0]) * r;
  return (
    (Math.atan2(
      Math.sin(lon) * Math.cos(bLat),
      Math.cos(aLat) * Math.sin(bLat) -
        Math.sin(aLat) * Math.cos(bLat) * Math.cos(lon),
    ) /
      r +
      360) %
    360
  );
}
const check =
  '<svg viewBox="0 0 20 20" fill="none" aria-hidden="true"><path d="m5 10 3 3 7-7" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>';

function placeArt(icon: string, desert: boolean) {
  const ink = "#354a45",
    green = desert ? "#838f73" : "#72947f",
    pale = desert ? "#d6d3ca" : "#ced8d8";
  const shapes: Record<string, string> = {
    leaf: `<path d="M8 23C3 9 13 4 24 5c1 10-4 20-16 18Z" fill="${green}"/><path d="m8 24 12-14m-7 8-1-6m4 3 6-1" stroke="${ink}" stroke-width="1.5" fill="none" stroke-linecap="round"/>`,
    water: `<path d="M4 23q4-4 8 0t8 0 8 0M4 27q4-3 8 0t8 0 8 0" fill="none" stroke="#4f827d" stroke-width="2" stroke-linecap="round"/><path d="M17 4c0 0-6 7-6 11a6 6 0 0 0 12 0c0-4-6-11-6-11Z" fill="#8eb9b0" stroke="#426d67" stroke-width="1.1"/>`,
    tree: desert
      ? `<path d="M15 28V10m0 9-8-7V7m8 10 9-7V5" fill="none" stroke="#626d61" stroke-width="3" stroke-linecap="round"/><path d="m6 8-5-5 6 2 2-5 1 5 5-2-4 6m9-3-4-5 6 2 3-3-1 5 5-1-4 5m-13 4-2-6 5 3 4-4-1 6 4 1-7 2" fill="${green}"/>`
      : `<path d="M9 3 1 17h5L0 25h19l-6-8h4L9 3Zm15 6-6 11h4l-5 7h15l-5-7h4L24 9Z" fill="${green}"/><path d="M9 16v14m15-10v10" stroke="${ink}" stroke-width="1.5"/>`,
    bird: `<path d="M3 12q6-6 12 2 7-9 14-3M10 22q4-4 9 1 4-6 9-3" fill="none" stroke="${ink}" stroke-width="2" stroke-linecap="round"/><path d="M4 28h24" stroke="${green}" stroke-width="2" stroke-linecap="round"/>`,
    mountain: `<path d="m1 27 10-20 7 11 5-9 8 18H1Z" fill="${pale}" stroke="#616e73" stroke-width="1.3" stroke-linejoin="round"/><path d="m7 15 4-8 4 7-4-2-4 3Zm12 3 4-9 4 9-4-3-4 3Z" fill="#fafbf6"/><path d="m12 16 4 10m8-6 3 7" stroke="#8b9999" stroke-width="1"/>`,
  };
  return `<svg viewBox="0 0 32 32" fill="none" aria-hidden="true">${shapes[icon] || shapes.leaf}</svg>`;
}

export default function GeographicMap(props: Props) {
  const trail = useTrail();
  const deviceMode = props.locationMode === "device" || props.devicePosition != null;
  const element = useRef<HTMLDivElement>(null);
  const map = useRef<L.Map | null>(null);
  const tiles = useRef<L.LayerGroup | null>(null);
  const pathLayer = useRef<L.LayerGroup | null>(null);
  const checkpointsLayer = useRef<L.LayerGroup | null>(null);
  const walkerMarker = useRef<L.Marker | null>(null);
  const walkedLine = useRef<L.Polyline | null>(null);
  const deviceLayer = useRef<L.LayerGroup | null>(null);
  const networkLayer = useRef<L.GeoJSON | null>(null);
  const selectedLayer = useRef<L.LayerGroup | null>(null);
  const callbacks = useRef({
    onCheckpoint: props.onCheckpoint,
    onMoment: props.onMoment,
    onStory: props.onStory,
    onSegment: props.onSegment,
  });
  callbacks.current = {
    onCheckpoint: props.onCheckpoint,
    onMoment: props.onMoment,
    onStory: props.onStory,
    onSegment: props.onSegment,
  };
  const [basemap, setBasemap] = useState<Basemap>("field");
  const [layersOpen, setLayersOpen] = useState(false);
  const [showMileage, setShowMileage] = useState(true);
  const [alongLayer, setAlongLayer] = useState(true);
  const storyPins = Boolean(props.onStory) && (props.mode === "complete" || alongLayer);
  useEffect(() => { setAlongLayer(true); }, [props.mode]);
  const [interestTargets, setInterestTargets] = useState<InterestTarget[]>([]);
  const mappedInterests = useMemo(() => Array.from(new Set(
    props.moments?.flatMap(moment => moment.observations.map(cue => cue.interest)) ?? []
  )), [props.moments]);
  const [legendOpen, setLegendOpen] = useState(false);
  const [showIllustrations, setShowIllustrations] = useState(true);
  const [showLandmarks, setShowLandmarks] = useState(true);
  const layersId = useId();
  const controls = useRef<HTMLDivElement>(null);
  const fieldLayer = useRef<ReturnType<typeof addFieldMap> | null>(null);
  const [showNetwork, setShowNetwork] = useState(true);
  const [networkAvailable, setNetworkAvailable] = useState<boolean | null>(
    null,
  );
  const [tileProblem, setTileProblem] = useState(false);
  const [mapWidth, setMapWidth] = useState(0);
  const [follow, setFollow] = useState(true);
  const followRef = useRef(follow);
  followRef.current = follow;
  const networkVisibleRef = useRef(showNetwork);
  networkVisibleRef.current = showNetwork;
  const lastPan = useRef(0);
  const measured = useMemo(() => routeMeasure(props.route), [props.route]);
  const mileposts = useMemo(() => routeMileposts(props.route), [props.route]);
  const canSelectSection = Boolean(props.onSegment);
  const current = useMemo(
    () =>
      pointAt(
        props.route,
        measured.cumulative,
        measured.total,
        props.progress || 0,
      ),
    [props.route, measured, props.progress],
  );
  const currentRef = useRef(current);
  currentRef.current = current;
  const bounds = useMemo(
    () => L.latLngBounds(props.route.map(toLatLng)),
    [props.route],
  );
  const routeFitOptions = (instance: L.Map): L.FitBoundsOptions => {
    const compact = instance.getSize().x < 680;
    return {
      paddingTopLeft: L.point(compact ? 45 : 90, compact ? 90 : 90),
      paddingBottomRight: L.point(compact ? 45 : 90, compact ? 58 : 62),
      maxZoom: 17,
    };
  };
  const fitRoute = () => {
    if (!map.current || !bounds.isValid()) return;
    setFollow(false);
    map.current.fitBounds(bounds, {
      ...routeFitOptions(map.current),
      animate: true,
    });
  };

  useEffect(() => {
    if (!element.current) return;
    const instance = L.map(element.current, {
      zoomControl: false,
      attributionControl: true,
      scrollWheelZoom: true,
      minZoom: 11,
      maxZoom: 19,
      maxBounds: bounds.isValid() ? bounds.pad(0.75) : undefined,
      maxBoundsViscosity: 0.8,
    });
    map.current = instance;
    instance.attributionControl.addAttribution(
      `Trail geometry: <a href="${trail.geography.routeSource.geometry}" target="_blank" rel="noreferrer">${trail.geography.routeSource.title}</a>`,
    );
    instance.attributionControl.setPrefix(
      '<a href="https://leafletjs.com" target="_blank" rel="noreferrer">Leaflet</a>',
    );
    if (bounds.isValid())
      instance.fitBounds(bounds, {
        ...routeFitOptions(instance),
        animate: false,
      });
    else
      instance.setView(
        toLatLng(trail.geography.geographicRoute[0] ?? [0, 0]),
        16,
      );
    L.control
      .scale({
        imperial: true,
        metric: true,
        position: "bottomleft",
        maxWidth: 95,
      })
      .addTo(instance);
    instance.on("dragstart", () => setFollow(false));
    setMapWidth(instance.getSize().x);
    const observer =
      typeof ResizeObserver !== "undefined"
        ? new ResizeObserver(() => {
            instance.invalidateSize({ pan: false });
            setMapWidth(instance.getSize().x);
          })
        : null;
    observer?.observe(element.current);
    return () => {
      observer?.disconnect();
      instance.remove();
      map.current = null;
      tiles.current = null;
      pathLayer.current = null;
      checkpointsLayer.current = null;
      walkerMarker.current = null;
      walkedLine.current = null;
      deviceLayer.current = null;
      networkLayer.current = null;
      selectedLayer.current = null;
      fieldLayer.current = null;
    };
  }, []);

  useEffect(() => {
    const instance = map.current;
    if (!instance) return;
    // A real fix may be away from this route. Only a deliberate center action pans there.
    instance.setMaxBounds(deviceMode ? L.latLngBounds([]) : bounds.pad(0.75));
  }, [deviceMode, bounds]);

  useEffect(() => {
    const instance = map.current;
    if (!instance) return;
    tiles.current?.remove();
    setTileProblem(false);
    let loaded = 0,
      failures = 0;
    // Field relief ships with each walk. Other layers are online tile services.
    if (basemap === "field") {
      tiles.current = null;
      return;
    }
    const layer = basemap === "terrain"
        ? L.tileLayer(
            "https://server.arcgisonline.com/ArcGIS/rest/services/World_Topo_Map/MapServer/tile/{z}/{y}/{x}",
            {
              attribution:
                'Tiles &copy; <a href="https://www.esri.com/en-us/legal/overview" target="_blank" rel="noreferrer">Esri</a>, HERE, Garmin, USGS, NPS &amp; GIS community',
              maxNativeZoom: 19,
            },
          )
        : basemap === "satellite"
          ? L.tileLayer(
              "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}",
              {
                attribution:
                  'Imagery &copy; <a href="https://www.esri.com/en-us/legal/overview" target="_blank" rel="noreferrer">Esri</a>, Maxar, Earthstar Geographics &amp; GIS community',
                maxNativeZoom: 19,
              },
            )
          : L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
              attribution:
                '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">OpenStreetMap contributors</a>',
              maxNativeZoom: 19,
            });
    layer.on("tileerror", () => {
      failures++;
      if ((loaded === 0 && failures >= 3) || failures >= 8)
        setTileProblem(true);
    });
    layer.on("tileload", () => {
      loaded++;
      if (failures < 8) setTileProblem(false);
    });
    const group = L.layerGroup([layer]).addTo(instance);
    if (basemap === "satellite") {
      L.tileLayer(
        "https://services.arcgisonline.com/ArcGIS/rest/services/Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}",
        {
          attribution: "Labels &copy; Esri",
          maxNativeZoom: 19,
          opacity: 0.9,
        },
      ).addTo(group);
    }
    tiles.current = group;
    return () => {
      group.remove();
      layer.off();
    };
  }, [basemap]);

  useEffect(() => {
    const instance = map.current;
    if (!instance || basemap !== "field") return;
    if (sourceWalkKey(trail) !== trail.id) {
      let disposed = false;
      let overlay: L.ImageOverlay | undefined;
      walkRelief(sourceWalkKey(trail)).then(art => {
        if (disposed) return;
        const [west,south,east,north] = art.boundsLonLat;
        overlay = L.imageOverlay("data:image/svg+xml;charset=utf-8," + encodeURIComponent(art.svg),
          [[south,west],[north,east]], {pane:"tilePane", interactive:false, zIndex:3, className:"geo-local-relief", attribution:"Terrain · USGS 3DEP"}).addTo(instance);
      }).catch(() => { if (!disposed) setTileProblem(true); });
      return () => { disposed = true; overlay?.remove(); };
    }
    const [west,south,east,north] = surfaceGrid(trail.id).bounds;
    const relief = L.imageOverlay(assetUrl(`/relief/${trail.id}-contours.svg`),
      [[south,west],[north,east]], {pane:"tilePane", interactive:false, className:"geo-local-relief", attribution:"Terrain · USGS 3DEP"});
    relief.on("error", () => setTileProblem(true)).addTo(instance);
    const layer = addFieldMap(instance, trail.id, {showIllustrations, showLandmarks});
    fieldLayer.current = layer;
    return () => { relief.remove(); layer.remove(); if (fieldLayer.current === layer) fieldLayer.current = null; };
  }, [basemap, trail, showIllustrations, showLandmarks]);

  useEffect(() => {
    if (!layersOpen && !legendOpen) return;
    const close = (event: PointerEvent) => {
      if (controls.current?.contains(event.target as Node)) return;
      setLayersOpen(false); setLegendOpen(false);
    };
    const key = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      event.preventDefault();
      setLayersOpen(false);
      setLegendOpen(false);
      controls.current?.querySelector<HTMLButtonElement>(
        legendOpen ? ".geo-read-map-button" : ".geo-layers-button",
      )?.focus();
    };
    document.addEventListener("pointerdown", close);
    document.addEventListener("keydown", key);
    return () => { document.removeEventListener("pointerdown", close); document.removeEventListener("keydown", key); };
  }, [layersOpen, legendOpen]);

  useEffect(() => {
    const controller = new AbortController();
    const instance = map.current;
    if (!instance) return;
    setNetworkAvailable(null);
    networkLayer.current?.remove();
    networkLayer.current = null;
    if (!trail.contextURL) { setNetworkAvailable(false); return; }
    fetch(assetUrl(trail.contextURL), { signal: controller.signal })
      .then((response) => {
        if (!response.ok) throw new Error("Trail context unavailable");
        return response.json();
      })
      .then((data) => {
        if (controller.signal.aborted) return;
        const layer = L.geoJSON(data, {
          style: {
            className: "geo-trail-network",
            color: mapInk.trail,
            weight: 1.6,
            opacity: .75,
            dashArray: "3 6",
          },
          interactive: false,
        });
        networkLayer.current = layer;
        if (networkVisibleRef.current) {
          layer.addTo(instance);
          layer.bringToBack();
        }
        setNetworkAvailable(true);
      })
      .catch((error) => {
        if (error.name !== "AbortError") setNetworkAvailable(false);
      });
    return () => {
      controller.abort();
      networkLayer.current?.remove();
    };
  }, [trail.contextURL]);

  useEffect(() => {
    const layer = networkLayer.current,
      instance = map.current;
    if (!layer || !instance) return;
    if (showNetwork) {
      layer.addTo(instance);
      layer.bringToBack();
    } else layer.remove();
  }, [showNetwork]);

  useEffect(() => {
    const instance = map.current;
    if (!instance || props.route.length < 2) return;
    pathLayer.current?.remove();
    const group = L.layerGroup().addTo(instance);
    const coordinates = props.route.map(toLatLng);
    L.polyline(coordinates, {
      className: "geo-route-casing",
      color: mapInk.casing,
      weight: 6.75,
      opacity: 1,
      lineCap: "round",
      interactive: false,
    }).addTo(group);
    L.polyline(coordinates, {
      className: "geo-route-line",
      color: mapInk.route,
      weight: 3.25,
      opacity: 1,
      lineCap: "round",
      interactive: false,
    }).addTo(group);
    // Give the fine route line a wider touch area where section selection is available.
    const sections = props.sections;
    if (sections?.length && canSelectSection) {
      const sectionTarget = L.polyline(coordinates, {
        weight: 24,
        opacity: 0,
        lineCap: "round",
      }).addTo(group);
      sectionTarget.on("click", (event: L.LeafletMouseEvent) => {
        let closest = 0,
          minDistance = Infinity;
        props.route.forEach((point, index) => {
          const d = distance(point, [event.latlng.lng, event.latlng.lat]);
          if (d < minDistance) {
            closest = index;
            minDistance = d;
          }
        });
        const fraction = measured.cumulative[closest] / measured.total;
        const section = sections.findIndex(
          (s) => fraction >= s.startProgress && fraction <= s.endProgress,
        );
        if (section >= 0) callbacks.current.onSegment?.(section);
      });
    }
    for (const fraction of [0.14, 0.36, 0.6, 0.84]) {
      const at = pointAt(
        props.route,
        measured.cumulative,
        measured.total,
        fraction,
      );
      const next = pointAt(
        props.route,
        measured.cumulative,
        measured.total,
        fraction + 0.008,
      );
      const angle = bearing(at, next);
      L.marker(toLatLng(at), {
        interactive: false,
        keyboard: false,
        icon: L.divIcon({
          className: "geo-direction-icon",
          html: `<span style="transform:rotate(${angle}deg)"></span>`,
          iconSize: [18, 18],
          iconAnchor: [9, 9],
        }),
      }).addTo(group);
    }
    const closed = distance(props.route[0], props.route.at(-1)!) < 12;
    L.marker(toLatLng(props.route[0]), {
      interactive: false,
      keyboard: false,
      zIndexOffset: 110,
      icon: L.divIcon({
        className: "geo-terminal-icon",
        html: `<span>${closed ? "Start / finish" : "Start"}</span>`,
        iconSize: [0, 0],
        iconAnchor: [0, 0],
      }),
    }).addTo(group);
    if (!closed)
      L.marker(toLatLng(props.route.at(-1)!), {
        interactive: false,
        keyboard: false,
        icon: L.divIcon({
          className: "geo-terminal-icon geo-finish-icon",
          html: "<span>Finish</span>",
          iconSize: [0, 0],
          iconAnchor: [0, 0],
        }),
      }).addTo(group);
    pathLayer.current = group;
    return () => {
      group.remove();
    };
  }, [props.route, props.sections, canSelectSection, measured]);

  useEffect(() => {
    const instance = map.current;
    if (!instance || !showMileage || !mileposts.length) return;
    return addMileageLayer(instance, mileposts, props.checkpoints.map(stop => stop.coordinates), [props.route[0], props.route[props.route.length - 1]]);
  }, [showMileage, mileposts, props.checkpoints, props.route]);

  useEffect(() => {
    const instance = map.current;
    if (!instance) return;
    selectedLayer.current?.remove();
    const section =
      props.selectedSegment === null
        ? undefined
        : props.sections?.[props.selectedSegment];
    if (!section) return;
    const group = L.layerGroup().addTo(instance);
    const line = sliceRoute(props.route, measured.cumulative, measured.total,
      section.startProgress, section.endProgress).map(toLatLng);
    L.polyline(line, { color: mapInk.casing, weight: 9, opacity: 1,
      interactive: false }).addTo(group);
    L.polyline(line, { className: "geo-route-selected", color: mapInk.route,
      weight: 6, opacity: 1, interactive: false }).addTo(group);
    L.polyline(line, { color: mapInk.casing, weight: 1.9, opacity: 1,
      dashArray: "2 7", lineCap: "round", interactive: false }).addTo(group);
    selectedLayer.current = group;
    return () => {
      group.remove();
    };
  }, [props.selectedSegment, props.sections, props.route, measured]);

  useEffect(() => {
    const instance = map.current;
    if (!instance) return;
    checkpointsLayer.current?.remove();
    const group = L.layerGroup().addTo(instance);
    const targets: InterestTarget[] = [];
    props.checkpoints.forEach((place, index) => {
      const button = document.createElement("button");
      const discovered = props.unlocked.includes(place.id);
      button.type = "button";
      button.className = `geo-place-button${discovered ? " is-discovered" : ""}${props.selectedCheckpoint === index ? " is-selected" : ""}`;
      const waypoint = props.moments?.[index];
      const moment = alongLayer && (props.mode !== "trail" || waypoint?.observations.length) ? waypoint : undefined;
      const personal = Boolean(moment?.observations.length);
      button.dataset.pinKind = storyPins ? "story" : moment ? "discovery" : "note";
      button.setAttribute("aria-label", storyPins ? `Story at ${place.title}` : moment ? `Along the Way: ${moment.name}` : `Community notes at ${place.title}`);
      button.setAttribute("aria-pressed", String(props.selectedCheckpoint === index));
      button.title = personal && moment ? interestPinTitle(moment) : storyPins ? `${place.title} · ${discovered ? "Read story" : "Preview story clue"}` : moment ? moment.name : `${place.title} · Read community notes`;
      if (personal && moment) {
        button.classList.add("has-interest-pin");
        button.dataset.stopId = moment.id;
        button.setAttribute("aria-description", discovered ? `${button.title}. Story unlocked.` : button.title);
        if (discovered) button.innerHTML = `<i class="geo-stop-check" aria-hidden="true">${check}</i>`;
        targets.push({button, moment});
      } else if (moment) {
        button.classList.add("geo-moment-pin");
        button.dataset.place = trail.checkpoints[index].icon;
        if (moment.pauseMinutes) button.classList.add("is-planned");
        button.innerHTML = '<span>' + placeArt(trail.checkpoints[index].icon,trail.id === "joshua") + '</span>';
        const number = document.createElement("small");
        number.className = "geo-moment-number";
        number.setAttribute("aria-hidden","true");
        number.textContent = String(index+1);
        button.append(number);
      } else {
        button.innerHTML = `<span>${String(index + 1).padStart(2, "0")}</span>${discovered ? `<i class="geo-stop-check">${check}</i>` : ""}`;
      }
      button.addEventListener("click", (event) => {
        if (personal && event.target instanceof Element && event.target.closest("[data-species]")) return;
        if (storyPins && callbacks.current.onStory) callbacks.current.onStory(index);
        else if (moment && callbacks.current.onMoment) callbacks.current.onMoment(index);
        else callbacks.current.onCheckpoint(index);
      });
      L.DomEvent.disableClickPropagation(button);
      const marker = L.marker(toLatLng(place.coordinates), {
        keyboard: false,
        zIndexOffset: props.selectedCheckpoint === index ? 600 : personal ? 450 : 300,
        icon: L.divIcon({
          className: "geo-place-icon",
          html: button,
          iconSize: [44, 44],
          iconAnchor: [22, 22],
        }),
      });
      const tooltip = document.createElement("span");
      tooltip.className = "geo-callout";
      const art = document.createElement("span");
      art.className = "geo-callout-art";
      art.innerHTML = placeArt(
        trail.checkpoints[index]?.icon || "leaf",
        trail.id === "joshua",
      );
      const words = document.createElement("span");
      const title = document.createElement("strong");
      title.textContent = moment ? moment.name : place.title;
      words.append(title);
      if (personal && moment) {
        const interests = document.createElement("small");
        interests.textContent = moment.observations.map(cue => cue.species?.name ?? cue.interest).join(" · ");
        words.append(interests);
      } else {
        tooltip.append(art);
      }
      tooltip.append(words);
      const size = instance.getSize();
      const onRight =
        instance.latLngToContainerPoint(toLatLng(place.coordinates)).x >
        size.x / 2;
      const direction = onRight ? "left" : "right";
      marker
        .bindTooltip(tooltip, {
          direction,
          offset: [direction === "right" ? 21 : -21, personal ? 10 : 0],
          permanent: props.selectedCheckpoint === index,
          className: "geo-place-tooltip",
          opacity: 1,
        })
        .addTo(group);
    });
    setInterestTargets(targets);
    checkpointsLayer.current = group;
    return () => {
      group.remove();
    };
  }, [props.checkpoints, props.unlocked, props.selectedCheckpoint, props.moments, props.mode, alongLayer, storyPins, mapWidth, trail]);

  const showPracticePosition = !deviceMode && props.progress !== undefined && (props.mode === "trail" || props.mode === "simulation");
  useEffect(() => {
    const instance = map.current;
    if (!instance || !showPracticePosition) return;
    const walking = props.mode === "trail";
    if (walking) {
      setFollow(false);
      followRef.current = false;
    }
    const group = L.layerGroup().addTo(instance);
    walkedLine.current = L.polyline([], {className: "geo-route-walked", color: mapInk.casing, weight: 1.55, dashArray: "1 6", lineCap: "round", opacity: 1, interactive: false}).addTo(group);
    const hiker = '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round"><circle cx="13.5" cy="4.3" r="2" fill="currentColor" stroke="none"/><path d="m10.5 12.8 1.7-5.2 2.6 2.9 2.8.8m-5.4-3.7-3.4 1.9-1.7 3.3"/><path class="walking-leg" d="m10.5 12.8 3.4 2.7 1.8 5"/><path class="walking-leg" d="m10.5 12.8-.9 4.2-3.5 3.5"/></svg>';
    const size = walking ? 38 : 30;
    walkerMarker.current = L.marker(toLatLng(currentRef.current), {
      interactive: false, keyboard: false, zIndexOffset: 950,
      icon: L.divIcon({
        className: "geo-current-icon",
        html: '<span class="geo-current-halo"></span>' + (walking
          ? '<span class="geo-current-dot geo-walker-dot" role="img" aria-label="Simulated hiker">' + hiker + '</span>'
          : '<span class="geo-current-dot"></span>'),
        iconSize: [size, size], iconAnchor: [size / 2, size / 2],
      }),
    }).addTo(group);
    return () => {
      group.remove();
      walkerMarker.current = null;
      walkedLine.current = null;
    };
  }, [showPracticePosition, props.mode]);

  useEffect(() => {
    const instance = map.current;
    const marker = walkerMarker.current;
    if (!instance || !marker || !showPracticePosition || props.progress === undefined) return;
    marker.setLatLng(toLatLng(current));
    marker.getElement()?.querySelector(".geo-walker-dot")?.classList.toggle("is-walking", Boolean(props.playing));
    walkedLine.current?.setLatLngs(props.progress > 0
      ? sliceRoute(props.route, measured.cumulative, measured.total, 0, clamp(props.progress)).map(toLatLng)
      : []);
    if (props.playing && followRef.current && performance.now() - lastPan.current > 450) {
      instance.panTo(toLatLng(current), { animate: true, duration: 0.35 });
      lastPan.current = performance.now();
    }
  }, [showPracticePosition, props.progress, props.mode, props.playing, props.route, current, measured]);

  useEffect(() => {
    const instance = map.current;
    if (!instance) return;
    deviceLayer.current?.remove();
    const position = props.devicePosition;
    if (!deviceMode || !position) return;
    if (
      !Object.values(position).every(Number.isFinite) ||
      Math.abs(position.latitude) > 90 || Math.abs(position.longitude) > 180 ||
      position.accuracy < 0
    ) return;
    const group = L.layerGroup().addTo(instance);
    const point: L.LatLngTuple = [position.latitude, position.longitude];
    L.circle(point, {
      radius: position.accuracy,
      color: "#176994",
      weight: 1.5,
      fillColor: "#4d95b5",
      fillOpacity: 0.12,
      interactive: false,
    }).addTo(group);
    L.marker(point, {
      title: `Device-reported location, accuracy within ${Math.ceil(position.accuracy)} meters`,
      alt: "Your device-reported location",
      keyboard: true,
      zIndexOffset: 950,
      icon: L.divIcon({
        className: "geo-device-icon",
        html: '<span class="geo-device-dot"></span>',
        iconSize: [28, 28],
        iconAnchor: [14, 14],
      }),
    }).bindTooltip(`Device location · accuracy ±${Math.ceil(position.accuracy)} m`, {
      direction: "top", offset: [0, -10], className: "geo-device-tooltip",
    }).addTo(group);
    deviceLayer.current = group;
    return () => { group.remove(); };
  }, [deviceMode, props.devicePosition]);

  const layerName = {field:"Field map",terrain:"Topographic",satellite:"Satellite",street:"Street"}[basemap];
  return (
    <div className={`geo-map geo-map--${basemap}`} data-landscape={trail.id} aria-label={`Geographic ${trail.name} trail map`}>
      <div ref={element} className="geo-leaflet" role="region" aria-label="Real route map with zoom and pan controls" />
      {interestTargets.map(({button, moment}) => createPortal(<InterestMapPin moment={moment} />, button, moment.id))}
      <div className="geo-map-heading">
        <span className="geo-source-route" aria-hidden="true" /><span><strong>{trail.shortName}</strong></span>
      </div>
      <div className="geo-interface" ref={controls}>
        <div className="geo-layer-control">
          <button className="geo-layers-button" aria-expanded={layersOpen} aria-controls={layersId} onClick={() => {setLayersOpen(!layersOpen);setLegendOpen(false);}}>
            <Layers size={19}/><span>Layers<small>{layerName}</small></span><ChevronDown size={15}/>
          </button>
          {layersOpen && <section className="geo-layer-panel" id={layersId} aria-label="Map layers and details">
            <div className="geo-layer-panel-heading"><strong>Background</strong><button aria-label="Close map layers" onClick={() => setLayersOpen(false)}><X size={17}/></button></div>
            <div className="geo-layer-options" role="group" aria-label="Geographic map background">
              {([ ["field","Field map"], ["terrain","Topographic"], ["satellite","Satellite"], ["street","Street"] ] as [Basemap,string][]).map(([id,label]) => (
                <button key={id} aria-label={label} aria-pressed={basemap === id} onClick={() => setBasemap(id)}>
                  <span className={`geo-layer-swatch geo-layer-swatch--${id}`} aria-hidden="true">{id === "field" ? <Trees size={22}/> : id === "satellite" ? <Satellite size={22}/> : id === "terrain" ? <Layers size={22}/> : <MapIcon size={22}/>}</span>
                  <span><strong>{label}</strong>{id === "terrain" && <small>Elevation contours</small>}</span>{basemap === id && <Check size={17}/>}
                </button>
              ))}
            </div>
            <div className="geo-detail-toggles">
              <strong>Show on map</strong>
              {props.moments && (props.mode === "trail"
                ? <label><input type="checkbox" checked={!alongLayer} onChange={e=>setAlongLayer(!e.target.checked)}/><span>Community notes at every stop</span></label>
                : <label><input type="checkbox" checked={alongLayer} onChange={e=>setAlongLayer(e.target.checked)}/><span>Along the Way markers</span></label>)}
              <label><input type="checkbox" checked={showMileage} onChange={e=>setShowMileage(e.target.checked)}/><span>Distance from start</span></label>
              <label><input type="checkbox" checked={showNetwork} disabled={networkAvailable === false} onChange={e=>setShowNetwork(e.target.checked)}/><span>Nearby NPS trails</span><Route size={16}/></label>
              {basemap === "field" && sourceWalkKey(trail) === trail.id && <>
                <label><input type="checkbox" checked={showLandmarks} onChange={e=>setShowLandmarks(e.target.checked)}/><span>Mapped landmarks</span></label>
                <label><input type="checkbox" checked={showIllustrations} onChange={e=>setShowIllustrations(e.target.checked)}/><span>Landscape illustrations</span></label>
              </>}
            </div>
            {networkAvailable === false && <p role="status">Nearby trails unavailable.</p>}
          </section>}
        </div>
        <button className="geo-read-map-button" aria-expanded={legendOpen} onClick={() => {setLegendOpen(!legendOpen);setLayersOpen(false);}}><Info size={16}/>Map key</button>
        {legendOpen && <section className="geo-map-legend" aria-label="Map key">
          <span><i className="geo-route-key"/>Walking route</span>
          {props.selectedSegment != null && <span><i className="geo-selected-key" aria-hidden="true"/>Selected section</span>}
          {showPracticePosition && (props.progress ?? 0) > 0 && <span><i className="geo-selected-key geo-walked-key" aria-hidden="true"/>Walked in practice</span>}
          {showNetwork && networkAvailable && <span><i className="geo-network-key" aria-hidden="true"/>Nearby mapped trail</span>}
          {showMileage && mileposts.length > 0 && <span><i className="geo-milepost-key" aria-hidden="true">mi</i>Distance from start</span>}
          <span><i className="geo-stop-key" data-pin-kind={storyPins || (props.moments && alongLayer) ? "discovery" : "note"} aria-hidden="true">1</i>{storyPins ? "Place story" : props.moments && alongLayer ? "Discovery stop" : "Hiker notes"}</span>
          {basemap === "field" && sourceWalkKey(trail) === trail.id && <span><i className="geo-water-key" aria-hidden="true"/>Water or stream</span>}
          {deviceMode && props.devicePosition && <span><i className="geo-device-key" aria-hidden="true"/>Your location</span>}
          {alongLayer && mappedInterests.length > 0 && <div className="geo-interest-key">
            <strong>Your planned stops</strong>
            {mappedInterests.map(interest => <span key={interest}><PlannerIcon choice={interest}/>{interest}</span>)}
          </div>}
        </section>}
      </div>
      <div className="geo-actions" aria-label="Map controls">
        <button aria-label="Zoom in on geographic map" title="Zoom in" onClick={()=>map.current?.zoomIn()}><Plus size={18}/></button>
        <button aria-label="Zoom out on geographic map" title="Zoom out" onClick={()=>map.current?.zoomOut()}><Minus size={18}/></button>
        <span/>
        <button aria-label="Fit entire route" title="Fit the full route" onClick={fitRoute}><Maximize2 size={17}/></button>
        {props.onExpand && <button aria-label={props.expanded ? "Exit expanded map" : "Expand map"} title={props.expanded ? "Exit expanded map" : "Expand map"} onClick={props.onExpand}>{props.expanded ? <Shrink size={18}/> : <Expand size={18}/>}</button>}
        {!deviceMode && (props.mode === "simulation" || props.mode === "trail") && <button className={follow ? "is-following" : ""} aria-label="Center on simulated location" aria-pressed={follow} title="Center on preview location" onClick={()=>{setFollow(true);map.current?.panTo(toLatLng(currentRef.current),{animate:true});}}><Crosshair size={18}/></button>}
        {deviceMode && <button aria-label="Center on device location" title={props.devicePosition ? "Center on device location" : "Enable location to center on your device"} disabled={!props.devicePosition} onClick={()=>{const p=props.devicePosition;if(!p)return;setFollow(false);map.current?.setView([p.latitude,p.longitude],17,{animate:true});}}><Crosshair size={18}/></button>}
      </div>
      <div className="geo-orientation" aria-hidden="true"><span>N</span><i/></div>
      {tileProblem && <p className="geo-tile-notice" role="status">{basemap === "field" ? "Relief shading unavailable." : "Background unavailable. Try another layer."}</p>}
      {(props.mode === "trail" || props.mode === "simulation") && <span className="geo-location-caption">{deviceMode ? props.devicePosition ? "Device-reported location" : "Device location off" : "Practice location"}</span>}
    </div>
  );
}
