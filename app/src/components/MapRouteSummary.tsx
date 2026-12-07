import { assetUrl } from "../siteLocation";
import { displayWalkMiles, sourceWalkKey, walkDirection } from "../trailCatalog";
import { useId, useMemo, useState } from "react";
import {
  ArrowDownToLine,
  ArrowRight,
  ChevronDown,
  ChevronUp,
  Clock,
  Mountain,
  Play,
  Map as MapIcon,
  Route,
} from "lucide-react";
import { useTrail } from "../TrailContext";
import { mapInk } from "../maps/mapInk";
import { routeElevationProfile } from "../maps/routeOrientation";
import "./map-route-summary.css";

type Props = {
  selectedSegment: number | null;
  onSegment: (index: number) => void;
  onPrimary: () => void;
  primaryLabel: string;
  onSimulate?: () => void;
  onPaper?: () => void;
};

function ElevationProfile({ section }: { section?: { start: number; end: number } }) {
  const trail = useTrail();
  const clip = useId();
  const profile = useMemo(() => routeElevationProfile(sourceWalkKey(trail), trail.geography.geographicRoute), [trail]);
  const low = Math.floor(profile.minFeet / 10) * 10;
  const high = Math.max(low + 30, Math.ceil(profile.maxFeet / 10) * 10);
  const width = 400, height = 48;
  const ridge = profile.samples.map((sample, index) => {
    const x = sample.progress * width;
    const y = 3 + (high - sample.feet) / (high - low) * (height - 6);
    return (index ? "L" : "M") + x.toFixed(1) + "," + y.toFixed(1);
  }).join(" ");
  const fill = ridge + ` L${width},${height} L0,${height} Z`;
  const feet = (value: number) => value.toLocaleString("en-US");
  return <figure className="route-elevation">
    <figcaption><strong>Elevation profile</strong><span>USGS terrain</span></figcaption>
    <div className="route-elevation__plot">
      <svg viewBox={`0 0 ${width} ${height}`} preserveAspectRatio="none" role="img"
        aria-label={`Estimated ground elevation from ${feet(Math.round(profile.minFeet))} to ${feet(Math.round(profile.maxFeet))} feet over ${profile.totalMiles.toFixed(2)} mapped miles`}>
        <path d={fill} fill="#dee6e6" />
        <path d={ridge} fill="none" stroke="#6d8188" strokeWidth="1.5" vectorEffect="non-scaling-stroke" />
        {section && <>
          <defs><clipPath id={clip}><rect x={section.start * width} width={(section.end - section.start) * width} height={height}/></clipPath></defs>
          <g clipPath={`url(#${clip})`} data-profile-section=""><path d={fill} fill="#cad4e4"/><path d={ridge} fill="none" stroke={mapInk.route} strokeWidth="2" vectorEffect="non-scaling-stroke"/></g>
        </>}
      </svg>
      <div aria-hidden="true" className="route-elevation__axis"><span>{feet(high)} ft</span><span>{feet(low)} ft</span></div>
    </div>
    <div className="route-elevation__distance" aria-hidden="true"><span>0 mi</span><span>{profile.totalMiles.toFixed(2)} mi</span></div>
  </figure>;
}

export default function MapRouteSummary({
  selectedSegment,
  onSegment,
  onPrimary,
  primaryLabel,
  onSimulate,
  onPaper,
}: Props) {
  const trail = useTrail();
  const { mappedRouteInfo: route, mappedLengthMeters, itinerary } = trail.geography;
  const [expanded, setExpanded] = useState(false);
  const id = useId();
  const miles = displayWalkMiles(trail);
  const mappedMiles = mappedLengthMeters / 1609.344;

  return (
    <section className="map-route-summary" aria-labelledby={`${id}-title`}>
      <div className="map-route-summary__heading">
        <div>
          <h3 id={`${id}-title`} title={route.name}>{route.name}</h3>
          <p>{route.difficulty} · {walkDirection(trail)}</p>
        </div>
        <button
          type="button"
          className="map-route-summary__toggle"
          aria-expanded={expanded}
          aria-controls={`${id}-sections`}
          onClick={() => setExpanded((value) => !value)}
        >
          Sections {expanded ? <ChevronDown size={16} /> : <ChevronUp size={16} />}
        </button>
      </div>

      <div className="map-route-summary__facts" aria-label={trail.sourceWalkId ? "Personalized route estimates" : "NPS-listed route facts"}>
        <span aria-label={`${trail.sourceWalkId ? "Mapped" : "NPS-listed"} distance: ${miles} miles`}>
          <Route size={15} aria-hidden="true" />
          <strong>{miles} mi</strong>
          <small>{trail.sourceWalkId ? "mapped" : "NPS"}</small>
        </span>
        <span aria-label={`Walking time: ${route.durationLabel}`}>
          <Clock size={15} aria-hidden="true" />
          <strong>{route.durationLabel}</strong><small>walking</small>
        </span>
        <span aria-label={`${trail.sourceWalkId ? "Estimated" : "NPS-listed"} elevation gain: ${route.elevationGainFeet} feet`}>
          <Mountain size={15} aria-hidden="true" />
          <strong>{route.elevationGainFeet} ft gain</strong>
        </span>
      </div>

      <div className={`map-route-summary__actions${onPaper ? " has-paper" : ""}${onSimulate ? " map-route-summary__actions--three" : ""}`}>
        <a href={assetUrl(route.gpx)} download={trail.sourceWalkId ? "TrailScape-personal-route.gpx" : true} aria-label="Download GPX">
          <ArrowDownToLine size={16} aria-hidden="true" />
          <span className="map-route-summary__full-label" aria-hidden="true">Download GPX</span>
          {onSimulate && <span className="map-route-summary__compact-label" aria-hidden="true">GPX</span>}
        </a>
        {onSimulate && <button type="button" className="map-route-summary__simulate" onClick={onSimulate} aria-label="Simulate on trail" title="Simulate on trail">
          <Play size={16} aria-hidden="true" />
          <span className="map-route-summary__full-label" aria-hidden="true">Simulate on trail</span>
          <span className="map-route-summary__compact-label" aria-hidden="true">Simulate</span>
        </button>}
        {onPaper && <button type="button" className="take-map-button" aria-label="Take This Map With You" title="Take This Map With You" onClick={onPaper}><MapIcon size={15}/><span className="wide-take-label">Take This Map With You</span><span className="short-take-label">Field guide</span></button>}
        <button type="button" onClick={onPrimary}>
          <span>{primaryLabel}</span><ArrowRight size={16} aria-hidden="true" />
        </button>
      </div>

      {expanded && (
        <div className="map-route-summary__sections" id={`${id}-sections`}>
          <div className="map-route-summary__sections-heading">
            <div>
              <h4>{itinerary.length} sections</h4>
              <p>{mappedMiles.toFixed(2)} mi mapped{!trail.sourceWalkId && <> · NPS lists {miles} mi</>}</p>
            </div>
            <button type="button" onClick={() => setExpanded(false)} aria-label="Close route sections">
              <ChevronDown size={18} aria-hidden="true" />
            </button>
          </div>
          <ElevationProfile section={selectedSegment !== null ? itinerary[selectedSegment] : undefined} />
          <div className="map-route-summary__strip" role="group" aria-label="Route sections by mapped distance">
            {itinerary.map((leg, index) => (
              <button
                key={leg.title}
                type="button"
                style={{ flexGrow: leg.end - leg.start }}
                aria-label={`Highlight section ${index + 1}: ${leg.title}`}
                aria-pressed={selectedSegment === index}
                onClick={() => onSegment(index)}
                title={leg.title}
              >
                {String(index + 1).padStart(2, "0")}
              </button>
            ))}
          </div>
          <ol className="map-route-summary__leg-list">
            {itinerary.map((leg, index) => (
              <li key={leg.title}>
                <button
                  type="button"
                  aria-pressed={selectedSegment === index}
                  onClick={() => onSegment(index)}
                >
                  <span className="map-route-summary__leg-number">{String(index + 1).padStart(2, "0")}</span>
                  <span><strong>{leg.title}</strong><small>{((leg.end - leg.start) * mappedMiles).toFixed(2)} mi · {leg.terrain}</small></span>
                </button>
              </li>
            ))}
          </ol>
        </div>
      )}
    </section>
  );
}
