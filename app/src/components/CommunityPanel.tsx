import { assetUrl } from "../siteLocation";
import { useEffect, useRef, useState } from "react";
import {
  MessageSquare,
  MapPin,
  Lock,
  BookOpen,
  ArrowRight,
  Plus,
  X,
  Check,
  Flag,
  Trash2,
  RefreshCw,
} from "lucide-react";
import PlacePortrait from "./PlacePortrait";
import { useTrail } from "../TrailContext";
import type { PeerNote } from "../data";
export function PlaceTabs({
  layer,
  unlocked,
  onLayer,
}: {
  layer: "community" | "guide";
  unlocked: boolean;
  onLayer: (layer: "community" | "guide") => void;
}) {
  return (
    <div className="place-layer-tabs">
      <button
        aria-pressed={layer === "community"}
        onClick={() => onLayer("community")}
      >
        <MessageSquare size={12} />
        Community notes
      </button>
      <button aria-pressed={layer === "guide"} onClick={() => onLayer("guide")}>
        {unlocked ? <BookOpen size={12} /> : <Lock size={11} />}TrailScape guide
      </button>
    </div>
  );
}
function relativeDate(value: string) {
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return value;
  const days = Math.floor((Date.now() - d.getTime()) / 86400000);
  return days === 0 ? "today" : days === 1 ? "yesterday" : `${days} days ago`;
}
export default function CommunityPanel({
  index,
  notes,
  practiceNotes = [],
  unlocked,
  onClose,
  onPlace,
  onGuide,
  onContribute,
  onContinue,
  continueLabel,
  practice = false,
  startWithPublicNotes = false,
  status = "ready",
  error,
  hasMore = false,
  onRefresh,
  onLoadMore,
  onRemove,
  onReport,
  signedIn = false,
}: {
  index: number;
  notes: (PeerNote & { isMine?: boolean })[];
  practiceNotes?: PeerNote[];
  unlocked: boolean;
  onClose: () => void;
  onPlace: (i: number) => void;
  onGuide: () => void;
  onContribute: () => void;
  onContinue: () => void;
  continueLabel: string;
  practice?: boolean;
  startWithPublicNotes?: boolean;
  status?: string;
  error?: string | null;
  hasMore?: boolean;
  onRefresh?: () => void;
  onLoadMore?: () => void;
  onRemove?: (id: string) => Promise<boolean>;
  onReport?: (id: string, reason: string) => Promise<boolean>;
  signedIn?: boolean;
}) {
  const { checkpoints } = useTrail();
  const place = checkpoints[index];
  const [notebook, setNotebook] = useState(practice && !startWithPublicNotes);
  const local = practice && notebook;
  const panel = useRef<HTMLElement>(null);
  useEffect(() => {
    if (!startWithPublicNotes) return;
    const previous = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const target = panel.current;
    target?.focus({ preventScroll: true });
    target?.scrollIntoView?.({ block: "nearest" });
    return () => {
      const focus = document.activeElement;
      if (previous?.isConnected && (!focus || focus === document.body || target?.contains(focus))) {
        previous.focus({ preventScroll: true });
      }
    };
  }, [startWithPublicNotes]);
  const displayed: (PeerNote & {isMine?: boolean})[] = local ? practiceNotes : notes;
  const [reportId, setReportId] = useState<string | null>(null);
  const [reason, setReason] = useState("");
  const [busyId, setBusyId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState("");
  return (
    <section
      className="floating-card discovery-card community-panel"
      ref={panel}
      tabIndex={-1}
      aria-label={`Community notes at ${place.title}`}
      onKeyDown={event => {
        if (event.key !== "Escape" || event.defaultPrevented) return;
        event.preventDefault();
        if (reportId) setReportId(null);
        else onClose();
      }}
    >
      <button
        className="card-close"
        aria-label="Close discovery"
        onClick={onClose}
      >
        <X size={16} />
      </button>
      {startWithPublicNotes ? <p className="eyebrow">{local ? "Practice notebook" : "Hiker notes"}</p> : <PlaceTabs
        layer="community"
        unlocked={unlocked}
        onLayer={(l) => {
          if (l === "guide") onGuide();
        }}
      />}
      <h3>{place.title}</h3>
      <details key={place.id} className="community-place-view">
        <summary><MapPin size={14} aria-hidden="true" /> See this place</summary>
        <PlacePortrait index={index} />
      </details>
      <div className="place-switcher" aria-label="Browse community locations">
        {checkpoints.map((c, i) => (
          <button
            key={c.id}
            aria-label={`Notes at ${c.title}`}
            aria-pressed={i === index}
            onClick={() => onPlace(i)}
          >
            {String(i + 1).padStart(2, "0")}
          </button>
        ))}
      </div>
      {practice && <div className="notebook-tabs" role="group" aria-label="Observation source">
        <button aria-pressed={!local} onClick={()=>setNotebook(false)}>Public hiker notes</button>
        <button aria-pressed={local} onClick={()=>setNotebook(true)}>Practice notebook</button>
      </div>}
      <p className="community-intro">
        {local ? "Your practice notes stay on this device." : "Notes are public. Trail conditions can change."}
      </p>
      {!local && <button className="community-refresh" onClick={onRefresh} disabled={status === "loading"}><RefreshCw size={13} /> Refresh notes</button>}
      {!local && status === "loading" && notes.length === 0 && <p className="community-state" role="status">Loading notes…</p>}
      {!local && error && <p className="input-error" role="alert">{error}</p>}
      {(local || (status !== "loading" && !error)) && displayed.length === 0 && <div className="community-empty"><MessageSquare size={22} /><strong>No notes here yet.</strong></div>}
      {feedback && <p className="community-state" role="status">{feedback}</p>}
      <div className="community-notes always-open-notes">
        {displayed.map((n) => (
          <article className="community-note" key={n.id}>
            <div>
              <strong>
                <span className="note-avatar">
                  {n.username.slice(0, 1).toUpperCase()}
                </span>
                {n.username}
              </strong>
              <span>{Number.isFinite(Date.parse(n.date)) ? <time dateTime={n.date}>{new Date(n.date).toLocaleDateString(undefined,{year:"numeric",month:"short",day:"numeric"})}</time> : relativeDate(n.date)}</span>
            </div>
            <span className="note-type">{n.type.toUpperCase()}</span>
            <p>{n.text}</p>
            {n.optionalImage && (
              <img src={assetUrl(n.optionalImage)} alt="Hiker observation" />
            )}
            <small>
              <MapPin size={10} />
              {local ? n.username.includes("you") ? "Private note" : "Example note" : n.verifiedLocation ? "Checked in here" : "Hiker note"}
            </small>
            {!local && signedIn && <div className="note-actions">
              {n.isMine && <button disabled={busyId === n.id} onClick={async () => {
                setBusyId(n.id); setFeedback("");
                try { if (await onRemove?.(n.id)) setFeedback("Note deleted."); }
                catch { setFeedback("Couldn’t delete the note. Try again."); }
                finally { setBusyId(null); }
              }}><Trash2 size={12} /> Delete my note</button>}
              <button onClick={() => { setReportId(n.id); setReason(""); setFeedback(""); }}><Flag size={12} /> Report</button>
            </div>}
            {!local && reportId === n.id && <form className="note-report" onSubmit={async (event) => {
              event.preventDefault(); setBusyId(n.id);
              try { if (await onReport?.(n.id,reason.trim())) { setReportId(null); setFeedback("Report sent for review."); } }
              catch { setFeedback("Couldn’t send the report. Try again."); }
              finally { setBusyId(null); }
            }}>
              <label htmlFor={`report-${n.id}`}>What should we review?</label>
              <textarea id={`report-${n.id}`} maxLength={400} required value={reason} onChange={e => setReason(e.target.value)} />
              <button type="submit" disabled={busyId === n.id || reason.trim().length < 3}>Send report</button>
              <button type="button" onClick={() => setReportId(null)}>Cancel</button>
            </form>}
          </article>
        ))}
      </div>
      {!local && hasMore && <button className="button-secondary" onClick={onLoadMore} disabled={status === "loading"}>Load more notes</button>}
      {unlocked ? (
        <button className="button-secondary" onClick={onContribute}>
          {practice ? "Leave a practice note" : "Leave a community note"} <Plus size={15} />
        </button>
      ) : (
        <div className="contribution-arrival">
          <Check size={14} />
          <p>
            {practice ? "Simulate arrival to add a private note." : "Check in here to add a note."}
          </p>
        </div>
      )}
      <button className="text-link centered" onClick={onContinue}>
        {continueLabel}
        <ArrowRight size={14} />
      </button>
    </section>
  );
}
