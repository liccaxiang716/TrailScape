import type { JourneyStatus } from "./useJourney";

type PlatformStatusProps = {
  status: JourneyStatus;
  error: string | null;
  updatedAt?: string | null;
  onRetry?: () => void | Promise<void>;
  onResolveConflict?: (choice: "cloud" | "device") => void | Promise<void>;
};

export function PlatformStatus({ status, error, updatedAt, onRetry, onResolveConflict }: PlatformStatusProps) {
  const labels: Record<JourneyStatus, string> = {
    loading: "Loading your journey…",
    saving: "Saving journey…",
    saved: updatedAt ? "Journey saved to your account" : "No saved journey yet",
    error: "Journey update failed",
    conflict: "Choose which changes to keep",
    practice: "Saved on this device",
    guest: "Explore as a guest",
  };
  return <div className={`platform-status platform-status--${status}`} role={status === "error" || status === "conflict" ? "alert" : "status"}>
    <span className="platform-status__dot" aria-hidden="true" />
    <div className="platform-status__body">
      <strong>{labels[status]}</strong>
      {error && <p>{error}</p>}
      {status === "conflict" && <p>Choose a plan, fragments and reflection. Your check-ins stay in your account.</p>}
      {status === "error" && onRetry && <button type="button" className="platform-link" onClick={() => void onRetry()}>Try again</button>}
      {status === "conflict" && onResolveConflict && <div className="platform-actions">
        <button type="button" className="platform-button" onClick={() => void onResolveConflict("cloud")}>Use account version</button>
        <button type="button" className="platform-button platform-button--quiet" onClick={() => void onResolveConflict("device")}>Keep this device’s changes</button>
      </div>}
    </div>
  </div>;
}
