import { Crosshair, Navigation, RefreshCw, Square } from "lucide-react";
import type { TrailConfig } from "../trailCatalog";
import { checkpointProximity } from "./proximity";
import type { useDeviceLocation } from "./useDeviceLocation";
import "./location.css";

export function LocationPanel({
  trail, checkpointId, location, onCheckIn, busy, error, disabled = false,
}: {
  trail: TrailConfig;
  checkpointId: string;
  location: ReturnType<typeof useDeviceLocation>;
  onCheckIn: () => void;
  busy: boolean;
  error?: string | null;
  disabled?: boolean;
}) {
  const finish = checkpointId === "finish";
  const proximity = checkpointProximity(trail, checkpointId, location.position);
  const eligible = proximity.eligible && !location.stale && location.online && !disabled && !busy;
  const distance = proximity.distance;
  const distanceLabel = distance === null ? "Waiting for location" :
    distance >= 1000 ? `${(distance / 1000).toFixed(1)} km away` :
    `${Math.round(distance)} m away`;
  const reason = !location.online ? "Reconnect to save a check-in." :
    !location.position ? location.watching ? "Finding your location…" : finish ? "Check in at the trailhead to finish your walk." : "Check in within 60 m to unlock the story." :
    !proximity.fresh || location.stale ? "Waiting for a fresh location." :
    !proximity.accurate ? "Wait for location accuracy within 60 m." :
    !proximity.nearby ? "Check in within 60 m." :
    disabled ? "Sign in and load your walk to check in." :
    "Ready to check in.";
  return (
    <section className="device-location-panel" aria-label="Device location and check-in">
      <div className="device-location-heading">
        <span className="device-location-icon"><Navigation size={19} /></span>
        <h3>{finish ? "Finish check-in" : "Unlock this story"}</h3>
      </div>
      {location.position && <div className="device-location-measurements" aria-live="polite">
        <strong>{distanceLabel}</strong>
      </div>}
      {reason && !location.error && <p className="device-location-reason" role="status">{reason}</p>}
      {(error || location.error) && <p className="device-location-error" role="alert">{error || location.error}</p>}
      {!location.watching ? (
        <button className="button-primary device-location-start" onClick={location.start} disabled={busy}>
          <Crosshair size={17} />{location.status === "idle" || location.status === "stopped" ? "Use my location" : "Try location again"}
        </button>
      ) : (
        <button className="button-primary device-location-check-in" onClick={onCheckIn} disabled={!eligible}>
          {busy ? "Saving check-in…" : finish ? "Check in at the finish" : "Check in at this place"}
        </button>
      )}
      {location.watching && (location.status !== "ready" || location.stale) && <div className="device-location-controls">
        <button onClick={location.start} disabled={busy}><RefreshCw size={15} />Retry location</button>
      </div>}
      <details className="device-location-details">
        <summary>Location details</summary>
        {location.position && <p>Accuracy ±{Math.ceil(location.position.accuracy)} m</p>}
        {location.watching && <div className="device-location-controls">
          <button onClick={location.stop} disabled={busy}><Square size={14} />Stop location</button>
        </div>}
        <p>Location runs while this trail is open. Check-ins send coordinates and save only the stop, time, distance and accuracy.</p>
        <p>Check-ins and public notes need internet. A downloaded GPX works offline.</p>
      </details>
    </section>
  );
}
