import { assetUrl } from "../siteLocation";
import { walkDirection } from "../trailCatalog";
import {
  ArrowDownToLine,
  ChevronRight,
  MapPin,
  RotateCw,
  RotateCcw,
  Route,
  Mountain,
  Accessibility,
  ExternalLink,
} from "lucide-react";
import { useTrail } from "../TrailContext";
export default function RoutePlan({
  selected,
  onSelect,
  compact = false,
}: {
  selected: number | null;
  onSelect: (index: number) => void;
  compact?: boolean;
}) {
  const trail = useTrail();
  const { itinerary, mappedRouteInfo, mappedLengthMeters, routeSource } =
    trail.geography;
  const DirectionIcon = mappedRouteInfo.direction
    .toLowerCase()
    .startsWith("counter")
    ? RotateCcw
    : RotateCw;
  return (
    <div className={`real-route-plan ${compact ? "compact" : ""}`}>
      <div className="route-facts-line">
        <span>
          <DirectionIcon size={12} />
          {walkDirection(trail)}
        </span>
        <span>
          <Route size={12} />
          {trail.surfaceLabel}
        </span>
        <span>
          <Mountain size={12} />
          {mappedRouteInfo.elevationGainFeet} ft gain
        </span>
      </div>
      <div className="route-start">
        <span className="itinerary-start-dot" />
        <div>
          <p>Start &amp; finish</p>
          <strong>{mappedRouteInfo.trailhead}</strong>
          {trail.trailheadAccess !== mappedRouteInfo.trailhead && <small>{trail.trailheadAccess}</small>}
        </div>
      </div>
      <div className="itinerary-heading">
        <h3 className="eyebrow">Route sections</h3>
        <span>{(mappedLengthMeters / 1609.344).toFixed(2)} mi mapped</span>
      </div>
      {trail.distanceNote && (
        <details className="route-data-note">
          <summary>About the distance</summary>
          <p>{trail.distanceNote}</p>
        </details>
      )}
      <ol className="itinerary-list">
        {itinerary.map((leg, i) => (
          <li key={leg.title} className={selected === i ? "active" : ""}>
            <button onClick={() => onSelect(i)} aria-expanded={selected === i}>
              <span className="itinerary-number">
                {String(i + 1).padStart(2, "0")}
              </span>
              <span>
                <strong>{leg.title}</strong>
                <small>
                  {(
                    ((leg.end - leg.start) * mappedLengthMeters) /
                    1609.344
                  ).toFixed(2)}{" "}
                  mi{leg.terrain !== trail.surfaceLabel && <> · {leg.terrain}</>}
                </small>
              </span>
              <ChevronRight size={12} />
            </button>
            {selected === i && (
              <div className="itinerary-instruction">
                <p>{leg.instruction}</p>
                {leg.feature !== leg.title && <small>
                  <MapPin size={10} />
                  {leg.feature}
                </small>}
              </div>
            )}
          </li>
        ))}
      </ol>
      {!compact && (
        <>
          <div className="access-note">
            <Accessibility size={16} />
            <p>
              {trail.accessNote}
            </p>
          </div>
          <div className="route-source-links">
            <a href={assetUrl(mappedRouteInfo.gpx)} download={trail.sourceWalkId ? "TrailScape-personal-route.gpx" : true}>
              <ArrowDownToLine size={12} />
              Download GPX
            </a>
            <a
              href={routeSource.guide}
              target="_blank"
              rel="noopener noreferrer"
            >
              NPS trail guide
              <ExternalLink size={11} />
            </a>
          </div>
        </>
      )}
      <p className="route-data-note">
        Map data · <a href={routeSource.geometry} target="_blank" rel="noreferrer">{routeSource.title}</a>
      </p>
    </div>
  );
}
