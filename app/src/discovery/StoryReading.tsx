import { useEffect, useState } from "react";
import type { ReactNode } from "react";
import { BookOpen, ChevronDown, ChevronRight, ExternalLink, NotebookPen } from "lucide-react";
import type { Checkpoint } from "../data";
import { api, ApiError } from "../platform/api";
import { afterReadings, stopStoryLead, walkReadings } from "./storyLeads";
import { parkSources } from "./sources";
import "./story-reading.css";

type Source = { title: string; url: string };
type FieldReading = { text: string; source: Source };

function SourceLink({ source }: { source: Source }) {
  return <a className="story-credit" href={source.url} target="_blank" rel="noreferrer">
    NPS · {source.title}<ExternalLink size={12} aria-hidden="true"/>
  </a>;
}

export function WalkStoryReading({ walk, after = false, stops, onSelect }: {
  walk: string;
  after?: boolean;
  stops?: Checkpoint[];
  onSelect?: (index: number) => void;
}) {
  const reading = (after ? afterReadings : walkReadings)[walk];
  if (!reading) return null;
  const Icon = after ? NotebookPen : BookOpen;
  return <details key={walk} className="walk-reading" data-stage={after ? "after" : "before"}>
    <summary>
      <span className="reading-icon"><Icon size={20} strokeWidth={1.5}/></span>
      <span><small>{after ? "After the walk" : "Before you go"}</small><strong>{reading.title}</strong></span>
      <ChevronDown className="reading-toggle" size={17} aria-hidden="true" />
    </summary>
    <div className="reading-body">
      <p>{reading.text}</p>
      <SourceLink source={parkSources[reading.source]} />
      {stops && onSelect && <div className="reading-clues">
        <h4>Stories along your walk</h4>
        <ul>{stops.map((stop, index) => {
          const lead = stopStoryLead(stop.id);
          return lead && <li key={stop.id}><button onClick={() => onSelect(index)} aria-label={`Preview ${lead.title} at ${stop.title}`}>
            <span><small>{stop.title}</small><strong>{lead.title}</strong></span><ChevronRight size={15} aria-hidden="true" />
          </button></li>;
        })}</ul>
      </div>}
    </div>
  </details>;
}

/** This component is mounted only for an earned stop in a real field journey. */
function EarnedStory({ walkId, stopId, children }: { walkId: string; stopId: string; children: ReactNode }) {
  const [reading, setReading] = useState<FieldReading | null>(null);
  const [error, setError] = useState("");
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    setReading(null);
    setError("");
    const path = `/api/trails/${encodeURIComponent(walkId)}/checkpoints/${encodeURIComponent(stopId)}/story`;
    api<FieldReading>(path, { signal: controller.signal }).then(result => {
      if (!controller.signal.aborted) setReading(result);
    }).catch(cause => {
      if (!controller.signal.aborted) setError(cause instanceof ApiError && cause.status === 403
        ? "This chapter opens after a check-in at this stop."
        : "Your field story couldn’t load. Connect and try again.");
    });
    return () => controller.abort();
  }, [walkId, stopId, attempt]);
  if (error) return <div className="field-reading-state" role="status"><p>{error}</p>
    <button className="text-link" onClick={() => setAttempt(value => value + 1)}>Try again</button>
  </div>;
  if (!reading) return <p role="status" className="field-reading-state">Opening your field story…</p>;
  return <><article className="field-reading" aria-label="On-site field story"><h4>{stopStoryLead(stopId)?.title}</h4>
    <p className="story-copy">{reading.text}</p><SourceLink source={reading.source}/>
  </article>{children}</>;
}

export function StopReading({ walkId, stopId, practice, sample, children }: {
  walkId: string; stopId: string; practice: boolean; sample: string; children: ReactNode;
}) {
  if (practice) return <><small className="practice-reading-label">Practice story</small>
    <p className="story-copy">{sample}</p>{children}</>;
  return <EarnedStory key={walkId + "/" + stopId} walkId={walkId} stopId={stopId}>{children}</EarnedStory>;
}

export function RecallPrompt({ stops }: { stops: Checkpoint[] }) {
  const [selected, setSelected] = useState("");
  const stop = stops.find(s => s.id === selected) ?? stops[0];
  if (!stop) return null;
  const lead = stopStoryLead(stop.id);
  if (!lead) return null;
  return <div className="recall-prompt">
    <label htmlFor="recall-stop">Revisit a moment</label>
    <select id="recall-stop" value={stop.id} onChange={event => setSelected(event.target.value)}>
      {stops.map(s => <option key={s.id} value={s.id}>{s.title}</option>)}
    </select>
    <p aria-live="polite">{lead.recall}</p>
  </div>;
}
