import { appPath, assetUrl } from "../siteLocation";
import { createContext, useContext, useEffect, useId, useLayoutEffect, useRef, useState, type ReactNode, type RefObject } from "react";
import { flushSync } from "react-dom";
import { AudioLines, BookOpen, ExternalLink, Focus, Headphones, MapPin, Minus, X, ZoomIn } from "lucide-react";
import SpeciesPortrait from "./SpeciesPortrait";
import { speciesMedia } from "../planning/speciesMedia";
import { encounterFromCode, fieldEncounter, type FieldEncounter } from "../planning/fieldEncounter";
import { stopStoryLead } from "../discovery/storyLeads";
import type { ActiveTrailId } from "../trailCatalog";
import "./field-encounter.css";

export type OpenEncounter = (park: ActiveTrailId, stop: string, species: string) => void;
const EncounterContext = createContext<OpenEncounter | null>(null);
export const useOpenEncounter = () => useContext(EncounterContext);

function FieldStudy({ entry, audioRef, scanned = false }: {
  entry: FieldEncounter; audioRef: RefObject<HTMLAudioElement | null>; scanned?: boolean;
}) {
  const { species, place, stopId, park } = entry;
  const media = speciesMedia[species.id];
  const audio = media.kind === "audio";
  const [zoom, setZoom] = useState(false);
  const [failed, setFailed] = useState(false);
  const lead = stopStoryLead(stopId);
  const parkName = park === "yosemite" ? "Yosemite" : "Joshua Tree";
  const id = useId();

  return <article className="field-study" data-region={park} data-kind={media.kind}>
    <header className="field-study-header">
      <SpeciesPortrait species={species}/>
      <div><p>{parkName} <span aria-hidden="true">/</span> {place}</p>
        <h1>{species.name}</h1>
        <span className="field-study-format">{audio ? <AudioLines size={15}/> : <Focus size={15}/>}
          {audio ? "Reference recording" : "Field photograph"}</span>
      </div>
    </header>
    <section className="field-study-media" aria-label={audio ? "Bird recording" : "Plant close-up"}>
      {audio ? <>
        <div className="field-study-media-heading"><Headphones size={19}/><strong>{media.label}</strong></div>
        <audio ref={audioRef} controls preload="metadata" src={assetUrl(media.src)} onError={() => setFailed(true)}
          aria-label={species.name + " field recording"} />
        <p className="field-study-sound-caption">{media.description}</p>
        <p className="field-study-tip">On the trail, listen with headphones.</p>
      </> : <>
        <div className="field-study-photoframe" id={id} data-zoom={zoom || undefined} tabIndex={zoom ? 0 : undefined} aria-label={zoom ? "Enlarged photograph, scroll to explore" : undefined}>
          <img src={assetUrl(media.src)} alt={media.description} onError={() => setFailed(true)}/>
        </div>
        <div className="field-study-photo-tools"><span>{media.label}</span>
          <button type="button" aria-controls={id} aria-pressed={zoom} onClick={() => setZoom(!zoom)}>
            {zoom ? <Minus size={16}/> : <ZoomIn size={16}/>}{zoom ? "Fit photo" : "Magnify"}</button>
        </div>
      </>}
      {failed && <p role="status">The {audio ? "recording" : "photo"} couldn’t load. <a href={media.sourceUrl} target="_blank" rel="noreferrer">Open the original</a></p>}
    </section>
    <section className="field-study-cue">
      <h2>{audio ? "What to listen for" : "What to look for"}</h2>
      <p>{species.cue}</p>
    </section>
    {lead && <section className="field-study-lead"><BookOpen size={18}/><div>
      <span>Story clue</span><h2>{lead.title}</h2><p>{lead.question}</p>
      <small>Read the full story in your journey after check-in.</small></div></section>}
    <details className="field-study-credits"><summary>Credits &amp; identification</summary>
      <p><a href={media.sourceUrl} target="_blank" rel="noreferrer">{media.credit}</a>
        {" · "}{media.licenseUrl ? <a href={media.licenseUrl} target="_blank" rel="noreferrer">{media.license}</a> : media.license}</p>
      <a href={species.sourceUrl} target="_blank" rel="noreferrer">{species.sourceTitle} <ExternalLink size={13}/></a>
    </details>
    {scanned && <a className="field-study-maplink" href={entry.mapUrl}><MapPin size={16}/>See {place} on the map</a>}
  </article>;
}

export function PocketEncounter({ code }: { code: string }) {
  const [entry] = useState(() => encounterFromCode(code));
  const player = useRef<HTMLAudioElement>(null);
  useEffect(() => { document.title = (entry?.species.name ?? "Field guide") + " · TrailScape"; }, [entry]);
  return <main className="encounter-page">
    <a className="encounter-wordmark" href={appPath()}>TrailScape<span>.</span></a>
    {entry ? <FieldStudy entry={entry} audioRef={player} scanned/> : <article className="field-study missing-encounter">
      <h1>Field stop unavailable</h1><p>This code doesn’t match a stop in the guide.</p><a href={appPath()}>Open the landscape library</a>
    </article>}
  </main>;
}

export function EncounterHost({ children }: { children: ReactNode }) {
  const [entry, setEntry] = useState<FieldEncounter>();
  const dialog = useRef<HTMLDialogElement>(null);
  const player = useRef<HTMLAudioElement>(null);
  const trigger = useRef<HTMLElement | null>(null);
  const open: OpenEncounter = (park, stop, species) => {
    const field = fieldEncounter(park, stop, species);
    if (!field) return;
    trigger.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    // Mount the real player during the tap so mobile browsers keep the gesture for playback.
    flushSync(() => setEntry(field));
    if (speciesMedia[field.species.id].kind === "audio") {
      void player.current?.play()?.catch(() => { /* Native controls allow replay when playback is blocked. */ });
    }
  };
  const close = () => {
    if (player.current && !player.current.paused) player.current.pause();
    dialog.current?.close?.();
    setEntry(undefined);
    if (trigger.current?.isConnected) trigger.current.focus({ preventScroll: true });
  };
  useLayoutEffect(() => {
    const el = dialog.current;
    if (!entry || !el || el.open) return;
    if (typeof el.showModal === "function") el.showModal();
    else el.setAttribute("open", "");
    el.querySelector<HTMLButtonElement>(".encounter-close")?.focus({ preventScroll: true });
  }, [entry]);
  return <EncounterContext.Provider value={open}>{children}
    {entry && <dialog ref={dialog} className="encounter-dialog" aria-label={entry.species.name + " field guide"}
      onCancel={e => { e.preventDefault(); close(); }} onKeyDown={e => { if (e.key === "Escape") {e.preventDefault(); e.stopPropagation(); close();} }}
      onClick={e => { if (e.target === dialog.current) close(); }}>
      <div className="encounter-sheet">
        <button type="button" aria-label="Close field guide" onClick={close} className="encounter-close"><X size={19}/></button>
        <FieldStudy key={entry.park + entry.stopId + entry.species.id} entry={entry} audioRef={player}/>
      </div>
    </dialog>}
  </EncounterContext.Provider>;
}
