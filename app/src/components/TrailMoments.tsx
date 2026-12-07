import { useEffect, useMemo, useRef } from "react";
import {
  Bird,
  BookOpen,
  LockKeyhole,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  Volume2,
  ZoomIn,
  Compass,
  Leaf,
  MapPin,
  MessageSquare,
  Mountain,
  Trees,
  Waves,
  X,
} from "lucide-react";
import { useTrail } from "../TrailContext";
import PlacePortrait from "./PlacePortrait";
import PlannerIcon from "./PlannerIcon";
import SpeciesPortrait from "./SpeciesPortrait";
import { useOpenEncounter } from "./FieldEncounter";
import { encounterUrl } from "../planning/encounterLink";
import { speciesMedia } from "../planning/speciesMedia";
import PaperSightArt from "./PaperSightArt";
import { paperSights } from "../maps/paperSights";
import { placeNarrative } from "../placeNarrative";
import { sourceWalkKey } from "../trailCatalog";
import { makeWalkSurface, surfaceGrid } from "../maps/walkSurface";
import type { PlannedMoment, TrailPlan } from "../planning/trailPlan";

export function momentType(kind: string) {
  if (/water|fall|river|creek|lake|bridge|oasis|basin/i.test(kind)) return "water";
  if (/forest|wood|plant|wildlife|scrub|meadow/i.test(kind)) return "forest";
  if (/junction|historic|mine|interpretive|cultural/i.test(kind)) return "place";
  return "rock";
}

export function MomentIcon({ id, kind, size = 18 }: { id: string; kind?:string; size?: number }) {
  const icons = {
    meadow: Trees,
    river: Waves,
    pine: Compass,
    wildlife: Bird,
    granite: Waves,
    boulders: Mountain,
    dam: Waves,
    desert: Leaf,
    wash: Mountain,
    return: Compass,
  };
  const types = {water:Waves, forest:Trees, place:Compass, rock:Mountain};
  const Icon = icons[id as keyof typeof icons] ?? (kind ? types[momentType(kind)] : MapPin);
  return <Icon size={size} strokeWidth={1.65} aria-hidden="true" />;
}

export function PlanSummary({ plan }: { plan: TrailPlan }) {
  return (
    <section className="personal-plan" aria-label="Your personalized plan">
      <h3>{plan.interests.join(" + ")}</h3>
      <p>
        <strong>About {plan.totalMinutes} min</strong>
        {plan.pauseBudget > 0
          ? ` · ${plan.walkingMinutes} min walking + ${plan.pauseBudget} min at stops`
          : " walking"}
      </p>
      {plan.fitNotes.map((note) => (
        <p className="plan-fit-note" key={note}>
          {note}
        </p>
      ))}
    </section>
  );
}

export function TerrainMomentIcon({ moment, size = 24 }: { moment: PlannedMoment; size?: number }) {
  const trail = useTrail();
  const art = paperSights[sourceWalkKey(trail)]?.find(sight => sight.stop === moment.id);
  return art
    ? <svg viewBox="0 0 64 48" width={size} height={size} aria-hidden="true"><PaperSightArt kind={art.kind} /></svg>
    : <MomentIcon id={moment.id} kind={moment.kind} size={Math.round(size * .72)} />;
}

export function PlaceEmblem({ moment }: { moment: PlannedMoment }) {
  return <span aria-hidden="true" className="place-emblem" data-place={momentType(moment.kind)}>
    <TerrainMomentIcon moment={moment} size={32} />
  </span>;
}

export function AlongList({
  plan, onSelect, onTerrain,
}: {
  plan: TrailPlan;
  onSelect: (index: number) => void;
  onTerrain?: () => void;
}) {
  const sequence = plan.stops.length ? plan.stops : plan.moments;
  return (
    <section className="along-list place-sequence" aria-label="Along the Way">
      <header>
        <h3>Along the Way</h3>
        {onTerrain && <button className="along-terrain" onClick={onTerrain}><Mountain size={14} /> 3D terrain</button>}
      </header>
      <ol>
        {sequence.map((moment) => {
          const beat = placeNarrative(moment);
          return <li key={moment.id}>
            <button onClick={() => onSelect(moment.index)}>
              <PlaceEmblem moment={moment} />
              <span className="chapter-copy">
                <small>{moment.pauseMinutes ? "Stop" : "Place"} {moment.index + 1} · {moment.miles.toFixed(2)} mi</small>
                <strong>{moment.name}</strong>
                <span>{beat.preview}</span>
                {moment.observations.length > 0 && <span className="chapter-interests">
                  {moment.observations.map(({ interest, species }) => <span key={interest} title={interest}>
                    {species ? <SpeciesPortrait species={species}/> : <PlannerIcon choice={interest} />}
                    {species?.name ?? interest}
                  </span>)}
                </span>}
              </span>
            </button>
          </li>;
        })}
      </ol>
    </section>
  );
}

export function MomentCard({
  moment,
  onClose,
  onNotes,
  onStory,
  onPlanAround,
  sequence,
  onSelect,
  unlocked,
}: {
  moment: PlannedMoment;
  onClose: () => void;
  onNotes: () => void;
  onStory: () => void;
  onPlanAround?: () => void;
  sequence: PlannedMoment[];
  onSelect: (index: number) => void;
  unlocked: boolean;
}) {
  const trail = useTrail();
  const openEncounter = useOpenEncounter();
  const terrainKey = sourceWalkKey(trail);
  const location = trail.geography.geographicCheckpoints[moment.index].coordinates;
  const beat = placeNarrative(moment);
  const showObservations = !onPlanAround && moment.observations.length > 0;
  const step = sequence.findIndex(stop => stop.id === moment.id);
  const previous = sequence[step - 1], next = sequence[step + 1];
  const terrainElevationFeet = useMemo(() => {
    const metres = makeWalkSurface(surfaceGrid(terrainKey)).elevationMeters(location);
    return Math.round(metres / .3048 / 10) * 10;
  }, [terrainKey, location]);
  const panel = useRef<HTMLElement>(null);
  const close = useRef(onClose);
  close.current = onClose;
  useEffect(() => {
    const before = document.activeElement as HTMLElement | null;
    panel.current?.focus({ preventScroll: true });
    const esc = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !event.defaultPrevented) {
        event.preventDefault();
        close.current();
      }
    };
    document.addEventListener("keydown", esc);
    return () => {
      document.removeEventListener("keydown", esc);
      if (before?.isConnected) before.focus({ preventScroll: true });
    };
  }, []);
  useEffect(() => {
    if (panel.current) panel.current.scrollTop = 0;
  }, [moment.id]);
  return (
    <section
      className="floating-card moment-card place-postcard"
      ref={panel}
      tabIndex={-1}
      aria-label={`Along the Way at ${moment.place}`}
    >
      <button
        className="card-close"
        aria-label="Close trail moment"
        onClick={onClose}
      >
        <X size={17} />
      </button>
      <PlacePortrait index={moment.index} />
      <div className="postcard-body">
        <div className="postcard-kind">{!onPlanAround && <span>{moment.pauseMinutes ? "Stop" : "Place"} {moment.index + 1} · </span>}
          {showObservations && moment.place !== moment.name ? moment.place : moment.kind}
        </div>
        <h3>{moment.name}</h3>
        <div className="moment-distance">{onPlanAround
          ? `Elevation · ${terrainElevationFeet.toLocaleString("en-US")} ft`
          : `${moment.miles.toFixed(2)} mi · ~${moment.arrivalMinutes} min from start`}</div>
        {!showObservations && <p className="postcard-preview">{beat.preview}</p>}
        {showObservations ? <section className="postcard-observations" aria-label="Your field prompts">
          <p className="postcard-pause">{moment.pauseMinutes} min at this stop</p>
          <ul>{moment.observations.map(({ interest, prompt, species }) =>
            <li key={interest} data-interest={interest} className={species ? "has-species" : undefined}>
              {species ? <>
                <button className="specimen-open" type="button" aria-label={speciesMedia[species.id].label + " · " + species.name}
                  onClick={() => openEncounter?.(trail.id, moment.id, species.id)}>
                  <SpeciesPortrait species={species}/>
                  <span className="specimen-action">{interest === "Birdsong" ? <Volume2 size={12}/> : <ZoomIn size={12}/>}</span>
                </button>
                <div className="stop-field-caption">
                  <small>{interest === "Birdsong" ? "You might hear" : "Look for"}</small>
                  <strong>{species.name}</strong>
                  <p>{species.cue}</p>
                  <a className="specimen-link" href={encounterUrl(trail.id, moment.id, species.id)}
                    onClick={event => {
                      if (!openEncounter || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
                      event.preventDefault(); openEncounter(trail.id, moment.id, species.id);
                    }}>{speciesMedia[species.id].label}</a>
                </div>
              </> : <>
                <PlannerIcon choice={interest} />
                <div><strong>{interest}</strong><p>{prompt}</p></div>
              </>}
            </li>)}</ul>
        </section> : <div className="postcard-prompt">
          <span>{beat.verb}{!onPlanAround && moment.pauseMinutes > 0 && ` · ${moment.pauseMinutes} min stop`}</span>
          <p>{beat.prompt}</p>
        </div>}
        {onPlanAround && <button type="button" className="moment-plan" onClick={onPlanAround}>Add to my walk</button>}
        <div className="postcard-links">
          <button className="moment-story" onClick={onStory}>
            {unlocked ? <BookOpen size={15} /> : <LockKeyhole size={15} />}
            {unlocked ? "Read unlocked story" : "Preview story clue"}
          </button>
          <button className="moment-notes" onClick={onNotes}><MessageSquare size={15} /> Read local notes</button>
        </div>
        <a className="place-map-link" target="_blank" rel="noreferrer"
          href={`https://www.google.com/maps/search/?api=1&query=${location[1]},${location[0]}`}>
          Open location in Maps <ExternalLink size={13} aria-hidden="true" />
        </a>
      </div>
      {sequence.length > 1 && step >= 0 && <nav className="postcard-pager" aria-label="Places along this walk">
        <button type="button" disabled={!previous} onClick={() => previous && onSelect(previous.index)} aria-label={previous ? `Previous place: ${previous.name}` : "First place"}><ChevronLeft size={17}/></button>
        <span aria-live="polite">Place {step + 1} of {sequence.length}</span>
        <button type="button" disabled={!next} onClick={() => next && onSelect(next.index)} aria-label={next ? `Next place: ${next.name}` : "Last place"}><ChevronRight size={17}/></button>
      </nav>}
    </section>
  );
}
