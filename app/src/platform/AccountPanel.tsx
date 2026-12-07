import { useEffect, useRef, useState } from "react";
import type { FormEvent } from "react";
import { walkById } from "../planning/walkCatalog";
import { api, errorMessage } from "./api";
import type { JourneyRecord } from "./api";
import AccountLink from "./AccountLink";
import { usePlatform } from "./PlatformProvider";

export type TrailSelection = (trailId: string) => void | Promise<void>;
type JourneySummary = JourneyRecord & { trailId: string };

export function MyJourneys({ onTrailSelect }: { onTrailSelect?: TrailSelection }) {
  const { user } = usePlatform();
  const [journeys, setJourneys] = useState<JourneySummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    if (!user) { setJourneys([]); setLoading(false); return; }
    const abort = new AbortController();
    setLoading(true);
    setError(null);
    void api<{ journeys: JourneySummary[] }>("/api/journeys", { signal: abort.signal }).then((result) => {
      if (!abort.signal.aborted) setJourneys(result.journeys);
    }).catch((cause) => { if (!abort.signal.aborted) setError(errorMessage(cause)); })
      .finally(() => { if (!abort.signal.aborted) setLoading(false); });
    return () => abort.abort();
  }, [user?.id, attempt]);
  if (!user) return null;
  return <section className="platform-section" aria-labelledby="platform-journeys-title">
    <div className="platform-section__heading"><h3 id="platform-journeys-title">My journeys</h3><button type="button" className="platform-link" onClick={() => setAttempt((value) => value + 1)} disabled={loading}>Refresh</button></div>
    {loading ? <p role="status">Loading journeys…</p> : error ? <div role="alert"><p>{error}</p><button type="button" className="platform-link" onClick={() => setAttempt((value) => value + 1)}>Try again</button></div> : journeys.filter((journey) => walkById(journey.trailId)).length === 0 ? <p>No journeys yet.</p> : <ul className="platform-journeys">
      {journeys.filter((journey) => walkById(journey.trailId)).map((journey) => {
        const id = journey.trailId;
        const trail = walkById(id)!;
        return <li key={id}><button type="button" className="platform-journey" onClick={() => void onTrailSelect?.(id)} disabled={!onTrailSelect}>
          <span><strong>{trail.geography.mappedRouteInfo.name}</strong><span>{trail.parkLabel}</span></span>
          <span className="platform-journey__progress">{journey.state.routeFinished ? "Completed" : `${journey.state.unlockedDiscoveries.length} of ${trail.checkpoints.length} stops visited`}<span aria-hidden="true"> ↗</span></span>
        </button></li>;
      })}
    </ul>}
  </section>;
}

export function AccountPanel({ onTrailSelect, onClose, onPractice }: { onTrailSelect?: TrailSelection; onClose?: () => void; onPractice?: () => void }) {
  const { user, status, error, retry, updateProfile } = usePlatform();
  const [displayName, setDisplayName] = useState(user?.displayName || "");
  const [saving, setSaving] = useState(false);
  const [profileError, setProfileError] = useState<string | null>(null);
  const [confirmation, setConfirmation] = useState<string | null>(null);
  useEffect(() => { setDisplayName(user?.displayName || ""); }, [user?.id, user?.displayName]);
  async function submitProfile(event: FormEvent) {
    event.preventDefault();
    if (saving) return;
    setSaving(true);
    setProfileError(null);
    setConfirmation(null);
    try { await updateProfile(displayName); setConfirmation("Public name saved."); }
    catch (cause) { setProfileError(errorMessage(cause)); }
    finally { setSaving(false); }
  }
  return <div className="platform-account">
    <div className="platform-account__heading"><h2>{onPractice && !user ? "Unlock stories on this walk" : "Your account"}</h2>{onClose && <button type="button" className="platform-icon-button" aria-label="Close account" onClick={onClose}>×</button>}</div>
    {status === "loading" ? <p role="status">Checking your account…</p> : status === "error" ? <div className="platform-notice" role="alert"><h3>We couldn’t load your account</h3><p>{error}</p><button type="button" className="platform-button" onClick={() => void retry()}>Try again</button></div> : !user ? <>
      <p>{onPractice ? "Sign in, then check in at each story stop. You can also try the walk from home." : "Sign in with ChatGPT to save walks and share trail notes."}</p>
      <AccountLink className="platform-button platform-button--primary">Sign in or create an account <span aria-hidden="true">↗</span></AccountLink>
      {onPractice && <button type="button" className="platform-button platform-button--quiet" onClick={onPractice}>Try the walking simulation</button>}
    </> : <>
      <form className="platform-profile" onSubmit={submitProfile}>
        <label htmlFor="platform-display-name">Public display name</label>
        <p id="platform-display-name-help">3–32 characters. Appears on public notes.</p>
        <input id="platform-display-name" name="displayName" value={displayName} onChange={(event) => { setDisplayName(event.target.value); setConfirmation(null); }} minLength={3} maxLength={32} required autoComplete="nickname" aria-describedby="platform-display-name-help" />
        <button className="platform-button" type="submit" disabled={saving || displayName.trim().length < 3 || displayName.trim() === user.displayName}>{saving ? "Saving name…" : "Save display name"}</button>
        {profileError && <p className="platform-error" role="alert">{profileError}</p>}
        {confirmation && <p className="platform-success" role="status">{confirmation}</p>}
      </form>
      <MyJourneys onTrailSelect={onTrailSelect} />
      {user.isModerator && <ModeratorReports />}
      <AccountLink signOut className="platform-link">Sign out <span aria-hidden="true">↗</span></AccountLink>
    </>}
    <details className="platform-section platform-privacy">
      <summary>Privacy and check-ins</summary>
      <p>Plans and reflections are private. Public notes remain after a reset. You can delete each note.</p>
      <p>Only check-ins send coordinates. We save the stop, time, distance and accuracy, then discard the coordinates.</p>
    </details>
  </div>;
}

type ModerationReport = {
  id: string;
  noteId: string;
  reason: string;
  createdAt?: string;
  note?: { id: string; text: string; username?: string; hidden?: boolean; deleted?: boolean };
  noteText?: string;
  noteHidden?: boolean;
};

function ModeratorReports() {
  const [reports, setReports] = useState<ModerationReport[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);
  const [busy, setBusy] = useState<string | null>(null);
  const [nextCursor, setNextCursor] = useState<string | null>(null);
  const [loadingMore, setLoadingMore] = useState(false);
  const generation = useRef(0);
  useEffect(() => {
    const abort = new AbortController();
    generation.current += 1;
    setLoading(true);
    setLoadingMore(false);
    setError(null);
    void api<{ reports: ModerationReport[]; nextCursor: string | null }>("/api/moderation/reports?limit=20", { signal: abort.signal })
      .then((result) => { if (!abort.signal.aborted) { setReports(result.reports); setNextCursor(result.nextCursor || null); } })
      .catch((cause) => { if (!abort.signal.aborted) setError(errorMessage(cause)); })
      .finally(() => { if (!abort.signal.aborted) setLoading(false); });
    return () => { abort.abort(); generation.current += 1; };
  }, [attempt]);
  async function loadMore() {
    if (!nextCursor || loadingMore || loading) return;
    const currentGeneration = generation.current;
    setLoadingMore(true);
    setError(null);
    try {
      const result = await api<{ reports: ModerationReport[]; nextCursor: string | null }>(`/api/moderation/reports?limit=20&cursor=${encodeURIComponent(nextCursor)}`);
      if (generation.current !== currentGeneration) return;
      setReports((current) => { const ids = new Set(current.map((report) => report.id)); return [...current, ...result.reports.filter((report) => !ids.has(report.id))]; });
      setNextCursor(result.nextCursor || null);
    } catch (cause) { if (generation.current === currentGeneration) setError(errorMessage(cause)); }
    finally { if (generation.current === currentGeneration) setLoadingMore(false); }
  }
  async function moderate(noteId: string, action: "hide" | "restore") {
    setBusy(noteId);
    setError(null);
    try { await api(`/api/moderation/notes/${encodeURIComponent(noteId)}`, { method: "POST", body: JSON.stringify({ action }) }); setAttempt((value) => value + 1); }
    catch (cause) { setError(errorMessage(cause)); }
    finally { setBusy(null); }
  }
  return <section className="platform-section" aria-labelledby="platform-moderation-title">
    <div className="platform-section__heading"><h3 id="platform-moderation-title">Community reports</h3><button type="button" className="platform-link" onClick={() => setAttempt((value) => value + 1)} disabled={loading}>Refresh</button></div>
    {error && <p className="platform-error" role="alert">{error}</p>}
    {loading ? <p role="status">Loading reports…</p> : reports.length === 0 ? <p>No reports to review.</p> : <ul className="platform-reports">{reports.map((report) => <li key={report.id}>
      <p><strong>Reported note</strong> · {report.note?.deleted ? "Deleted by author" : report.note?.hidden || report.noteHidden ? "Hidden" : "Visible"}</p><blockquote>{report.note?.text || report.noteText || "Note unavailable"}</blockquote><p><strong>Reason:</strong> {report.reason}</p>
      <div className="platform-actions"><button type="button" className="platform-button" onClick={() => void moderate(report.noteId, "hide")} disabled={busy === report.noteId || report.note?.deleted || report.note?.hidden || report.noteHidden}>Hide note</button><button type="button" className="platform-button platform-button--quiet" onClick={() => void moderate(report.noteId, "restore")} disabled={busy === report.noteId || report.note?.deleted || !(report.note?.hidden || report.noteHidden)}>Restore note</button></div>
    </li>)}</ul>}
    {!loading && nextCursor && <button type="button" className="platform-button platform-button--quiet" onClick={() => void loadMore()} disabled={loadingMore}>{loadingMore ? "Loading reports…" : "Load more reports"}</button>}
  </section>;
}
