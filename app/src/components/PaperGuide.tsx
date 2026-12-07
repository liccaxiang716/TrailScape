import { sourceWalkKey, walkDirection } from "../trailCatalog";
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import {
  ArrowLeft,
  Check,
  Download,
  BookOpen,
  FoldVertical,
  Map as MapIcon,
  Pencil,
  Printer,
} from "lucide-react";
import { useTrail } from "../TrailContext";
import { routeElevationProfile } from "../maps/routeOrientation";
import { stopStoryLead } from "../discovery/storyLeads";
import { discoveryClue } from "../planning/storyClues";
import { getInterestStops, type TrailPlan } from "../planning/trailPlan";
import { usePaperNotes } from "../planning/paperNotes";
import { pageFormat, paperStyles, type PaperSize } from "../planning/paperStyles";
import { constructionSource, paperAccess } from "../planning/paperAccess";
import PocketLandscape from "./PocketLandscape";
import PlannerIcon from "./PlannerIcon";
import SpeciesPortrait from "./SpeciesPortrait";
import PocketEncounterCode from "./PocketEncounterCode";
import { addOfflineStudies, downloadStudies, type OfflineStudies } from "../planning/offlineEncounters";
import { encounterUrl } from "../planning/encounterLink";
import type { FieldSpecies } from "../planning/fieldSpecies";
import type { CommunityNote } from "../platform/api";
import PaperRouteMap, { TurnBadge } from "./PaperRouteMap";

const options = {
  interests: "Interest stops",
  landmarks: "Landmarks",
  discoveries: "Discoveries",
  notes: "Community Notes",
  details: "Trail Details",
} as const;
type Layers = Record<Exclude<keyof typeof options, "interests">, boolean> & { interests?: boolean };
const dateFormat = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
  year: "numeric",
  timeZone: "UTC",
});
const printDirections = "Print double-sided in landscape. Flip on the short edge.";

function SpeciesEntry({ species, interest, href }: { species: FieldSpecies; interest: string; href: string }) {
  const action = interest === "Birdsong" ? "Hear recording" : "See close-up";
  const label = `${action} · ${species.name}`;
  return <div data-observation={interest} className="paper-species-cue">
    <a className="paper-study-link" href={href} aria-label={label}><SpeciesPortrait species={species} /></a>
    <div>
      <a className="paper-species-name" href={href}>{species.name}</a>
      <p>{species.cue}</p>
      <span className="paper-media-label">{action}</span>
    </div>
    <PocketEncounterCode href={href} label={label} />
  </div>;
}

function Journal({ title, sketch = false }: { title: string; sketch?: boolean }) {
  return (
    <div className="paper-journal-area">
      <h4><Pencil size={15} aria-hidden="true" />{title}</h4>
      <div className={sketch ? "paper-sketch-pad" : "paper-writing-lines"} aria-hidden="true" />
    </div>
  );
}

function ElevationRibbon() {
  const trail = useTrail();
  const walk = sourceWalkKey(trail);
  const route = trail.geography.geographicRoute;
  const profile = useMemo(() => routeElevationProfile(walk, route), [walk, route]);
  const { samples, minFeet, maxFeet, totalMiles } = profile;
  // Keep a nearly level woodland walk visually level, while leaving room for the peak.
  const range = Math.max(120, maxFeet - minFeet);
  const middle = (maxFeet + minFeet) / 2;
  const points = samples.map(({ progress, feet }) =>
    `${(progress * 400).toFixed(1)},${(19 - 14 * (feet - middle) / (range / 2)).toFixed(2)}`).join(" ");
  const formatFeet = (feet: number) => (Math.round(feet / 5) * 5).toLocaleString("en-US");
  return <figure className="paper-elevation">
    <figcaption><strong>Elevation along the walk</strong><span>Approx. {formatFeet(minFeet)}–{formatFeet(maxFeet)} ft</span></figcaption>
    <div className="paper-profile-plot">
      <svg viewBox="0 0 400 38" preserveAspectRatio="none" role="img"
        aria-label={`Terrain profile of the mapped ${totalMiles.toFixed(2)} mile walk, from start through the return to the trailhead`}>
        <line x1="200" x2="200" y1="0" y2="38" stroke="#B9C5C5" strokeDasharray="2 3" vectorEffect="non-scaling-stroke" />
        <polygon points={`0,38 ${points} 400,38`} fill="var(--route)" fillOpacity=".13" />
        <polyline points={points} fill="none" stroke="var(--route)" strokeWidth="1.6" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
      </svg>
      <div className="paper-profile-axis"><span>Start · 0 mi</span><span>{(totalMiles / 2).toFixed(2)} mi</span><span>Finish · {totalMiles.toFixed(2)} mi</span></div>
    </div>
  </figure>;
}

export function PaperSheets({
  plan,
  layers,
  notes,
  noteStatus,
  size = "letter",
  unlockedStoryIds = [],
}: {
  plan: TrailPlan;
  layers: Layers;
  notes: CommunityNote[];
  noteStatus: string;
  size?: PaperSize;
  unlockedStoryIds?: readonly string[];
}) {
  const trail = useTrail();
  const geo = trail.geography,
    route = geo.mappedRouteInfo,
    [lon, lat] = geo.geographicRoute[0];
  const coord = `${lat.toFixed(5)}° N · ${Math.abs(lon).toFixed(5)}° W`;
  const order = new Set(plan.stops.map((s) => s.id));
  const selectedNotes = notes
    .slice()
    .sort(
      (a, b) =>
        Number(order.has(b.checkpointId)) - Number(order.has(a.checkpointId)) ||
        b.date.localeCompare(a.date),
    )
    .slice(0, 2);
  const access = paperAccess(sourceWalkKey(trail));
  const turns = plan.moments.filter(moment => trail.turnaroundIds?.includes(moment.id));
  const distance = trail.sourceWalkId
    ? (geo.mappedLengthMeters / 1609.344).toFixed(2)
    : route.officialDistanceMiles.toFixed(1);
  const desert = trail.id === "joshua";
  const park = trail.parkLabel;
  const showInterests = layers.interests !== false;
  const walkMiles = geo.mappedLengthMeters / 1609.344;
  const lastStop = plan.stops.at(-1);
  const recall = layers.discoveries && lastStop ? stopStoryLead(lastStop.id)?.recall : undefined;
  const mappedInterests = new Set(getInterestStops(plan).flatMap(stop => stop.observations.map(cue => cue.interest)));
  const fieldInterests = plan.interests.filter(interest => mappedInterests.has(interest));
  const coverSpecies = showInterests ? fieldInterests.flatMap(interest => {
    for (const stop of plan.stops) {
      const species = stop.observations.find(cue => cue.interest === interest)?.species;
      if (species) return [{ species, number: stop.index + 1, stopId: stop.id, interest }];
    }
    return [];
  }) : [];
  const stopLegs = new Map(plan.stops.map((stop, i) => [stop.id, stop.miles - (plan.stops[i - 1]?.miles ?? 0)]));
  function stopList(stops: typeof plan.stops) {
    if (!stops.length) return null;
    return <ol className="paper-stop-list">
      {stops.map(stop => {
        const cues = showInterests ? stop.observations : [];
        const leg = stopLegs.get(stop.id)!;
        return <li key={stop.id} value={stop.index + 1} data-field-stop={stop.id}>
          <b className="paper-stop-number" aria-hidden="true">{stop.index + 1}</b>
          <div className="paper-stop-body"><strong>{layers.landmarks ? stop.name : "Trail pause"}</strong>
            {layers.landmarks && stop.name !== stop.place && <span className="paper-site-name">{stop.place}</span>}
            <small>{stop.miles.toFixed(2)} mi · ~{stop.arrivalMinutes} min from start</small>
            {layers.details && <small className="paper-leg" data-leg-miles={leg.toFixed(2)}>
              {leg.toFixed(2)} mi {stop === plan.stops[0] ? "from trailhead" : "since last pause"} · {stop.pauseMinutes} min here
            </small>}
            {cues.length ? <div className="paper-cue-list">{cues.map(cue => cue.species ?
              <SpeciesEntry key={cue.interest} interest={cue.interest} species={cue.species}
                href={encounterUrl(trail.id, stop.id, cue.species.id)} /> : <p key={cue.interest} data-observation={cue.interest} className="paper-cue">
                <span title={cue.interest} aria-label={cue.interest}><PlannerIcon choice={cue.interest}/></span>{cue.prompt}
              </p>)}</div> : <p>{showInterests ? stop.activity : stop.preview}</p>}
          </div>
        </li>;
      })}
    </ol>;
  }
  function storyRegister(moments: typeof plan.moments) {
    if (!moments.length) return null;
    return (
      <ol className="paper-register">
        {moments.map(moment => {
          const checkpoint = trail.checkpoints.find(place => place.id === moment.id);
          if (!checkpoint) return null;
          const unlocked = unlockedStoryIds.includes(checkpoint.id);
          const lead = stopStoryLead(checkpoint.id);
          return (
            <li key={checkpoint.id} value={moment.index + 1} data-story-stop={checkpoint.id}>
              <span className="paper-check" aria-hidden="true">{unlocked && <Check size={12} />}</span>
              <div>
                <strong>{moment.index + 1}. {moment.place}</strong>
                {" "}<small>{moment.miles.toFixed(2)} mi{unlocked && " · Story unlocked"}</small>
                {lead && <span className="paper-story-title">{lead.title}</span>}
                <p>{lead?.question ?? discoveryClue(checkpoint)}</p>
              </div>
            </li>
          );
        })}
      </ol>
    );
  }
  function communityNote(note: CommunityNote) {
    const moment = plan.moments.find(m => m.id === note.checkpointId);
    return <blockquote className="paper-note" key={note.id}>
      <strong>{moment?.place ?? "Along the route"}</strong>
      <p>{note.text.length > 155 ? note.text.slice(0, 152).trimEnd() + "…" : note.text}</p>
      <small>{note.username} · {dateFormat.format(new Date(note.date))}</small>
    </blockquote>;
  }
  // Each block stays on one face of the folded sheet. Long interest combinations
  // get another block, with the same stop numbers on every face.
  type Panel = { kind: string; content: ReactNode };
  const panels: Panel[] = [];
  const groups: typeof plan.stops[] = [];
  let used = 0;
  for (const stop of plan.stops) {
    const cues = showInterests ? stop.observations : [];
    // Allow space for a printed QR code and its quiet zone on every illustrated entry.
    const promptLines = cues.length ? cues.reduce((total, cue) => total + (cue.species
      ? Math.max(6, 2 + Math.ceil(cue.species.cue.length / 25))
      : Math.ceil(cue.prompt.length / 35) + .4), 0)
      : Math.ceil((showInterests ? stop.activity : stop.preview).length / 40) + .4;
    const lines = 3 + Number(layers.landmarks && stop.name !== stop.place) + Number(layers.details) + Math.ceil(stop.name.length / 26) +
      promptLines;
    if (!groups.length || used + lines > 24) { groups.push([]); used = 0; }
    groups[groups.length - 1].push(stop);
    used += lines;
  }
  if (!groups.length) groups.push([]);
  groups.forEach((group, i) => {
    const last = i === groups.length - 1;
    panels.push({kind: "paper-itinerary", content: <>
      <h3>{i === 0 ? "Along the Way" : "Next stops"}</h3>
      {i === 0 && coverSpecies.length > 0 && <p className="paper-caption">Scan or tap a code for sound or detail photos.</p>}
      {!plan.stops.length && <p className="paper-caption">This walk has no scheduled pauses.</p>}
      {stopList(group)}
      {last && layers.details && <p className="paper-finish-leg"><i className="paper-flag-key" aria-hidden="true"/>
        Finish at the trailhead · {Math.max(0, walkMiles - (lastStop?.miles ?? 0)).toFixed(2)} mi {lastStop ? "after the last pause" : "from the start"}
      </p>}
    </>});
  });
  if (groups.length === 1) panels.push({kind: "paper-itinerary", content: <Journal title="A moment to remember"/>});
  if (layers.discoveries) {
    for (let i = 0; i < plan.moments.length; i += 3) {
      const group = plan.moments.slice(i, i + 3);
      panels.push({kind: "paper-discoveries", content: <>
        <h3>{i === 0 ? "Discoveries" : "More discoveries"}</h3>
        {i === 0 && <p className="paper-caption">Read the clues before you go. Check in at each place for its story.</p>}
        {storyRegister(group)}
        {group.length < 3 && <Journal title={desert ? "Sketch a silhouette" : "Sketch the valley skyline"} sketch/>}
      </>});
    }
  }
  const fromHikers = layers.notes && (selectedNotes.length > 0 || noteStatus !== "ready");
  if (fromHikers) panels.push({kind: "paper-observations", content: <>
    <h3>From other hikers</h3>{selectedNotes.map(communityNote)}
    {noteStatus === "partial" && <p className="paper-caption">Some notes were unavailable.</p>}
    {noteStatus === "loading" && <p className="paper-caption">Loading notes…</p>}
  </>});
  const notebook: Panel = {kind:"paper-observations", content:<>
    <h3>My field notes</h3>
    {layers.notes && !fromHikers && <p className="paper-caption">No community notes here yet.</p>}
    <p className="paper-caption">{recall ?? "After your walk, sketch or describe one detail you want to remember."}</p>
    <p className="paper-date">Date <span aria-hidden="true"/></p><p className="paper-date">Stop <span aria-hidden="true"/></p>
    <div className="paper-writing-lines" aria-label="Space for handwritten observations"/>
  </>};
  if (panels.length % 6 === 0) {
    panels[panels.length - 1].content = <>{panels.at(-1)!.content}<div className="paper-compact-entry">My note at stop ____ <span/></div></>;
  } else panels.push(notebook);
  // An unusually full itinerary can use an extra foldable sheet at normal type size.
  let addedInterestLog = false;
  while (panels.length % 6) {
    if (showInterests && fieldInterests.length > 0 && !addedInterestLog) {
      panels.push({kind: "paper-observations", content: <>
        <h3>My observations</h3>
        <div className="paper-interest-log">{fieldInterests.map(interest =>
          <div key={interest}><span><PlannerIcon choice={interest}/>{interest}</span>
            <small>Stop ____</small><div className="paper-writing-lines" aria-hidden="true"/>
          </div>)}</div>
      </>});
      addedInterestLog = true;
    } else {
      panels.push({kind:"paper-observations", content: panels.length % 2 ? <Journal title="Field sketch" sketch/> : <Journal title="What I noticed"/>});
    }
  }
  const sheets = Array.from({length:panels.length / 6}, (_, i) => panels.slice(6 * i, 6 * i + 6));
  return (
    <div className={"paper-sheets " + (desert ? "paper-desert" : "paper-valley")} data-paper-size={size}>
      <section
        className="paper-sheet paper-front"
        aria-label="Outside of folded field guide"
      >
        <div className="paper-columns">
          <div className="paper-panel paper-map-panel">
            <div className="paper-map-top">
              <strong className="paper-map-heading">Route map</strong>
              <small>{walkDirection(trail)}</small>
            </div>
            <PaperRouteMap
              plan={plan}
              landmarks={layers.landmarks}
              discoveries={layers.discoveries}
              details={layers.details}
              interests={showInterests}
            />
            <div className="paper-map-key" role="group" aria-label="Map key">
              <span>
                <i className="paper-line-key" /> Walking route
              </span>
              <span>
                <i className="paper-dot-key" /> Planned pause
              </span>
              {layers.discoveries && (
                <span>
                  <i className="paper-hollow-key" /> Discovery
                </span>
              )}
              {layers.landmarks && !layers.discoveries && (
                <span>
                  <i className="paper-landmark-key" /> Landmark
                </span>
              )}
              <span><i className="paper-flag-key" /> Start / finish</span>
              {turns.length > 0 && <span><TurnBadge size={15} /> Turn back</span>}
            </div>
            {showInterests && fieldInterests.length > 0 && <div className="paper-interest-key">
              <b>Stop interests</b>{fieldInterests.map(interest =>
                <span key={interest}><PlannerIcon choice={interest}/>{interest}</span>)}
            </div>}
            {turns.length > 0 && <p className="paper-turn-order">
              Turn back at {turns.map(turn => `#${turn.index + 1} ${turn.place}`).join(", then ")}.
              {" "}{turns.length > 1 ? "Return to the trailhead after each leg." : "Retrace the trail to the start."}
            </p>}
            {layers.details && <ElevationRibbon />}
            <div className="paper-map-credits">
              Route · <a href={geo.routeSource.geometry}>{geo.routeSource.title}</a> · Relief · USGS 3DEP
              {(sourceWalkKey(trail) === trail.id || geo.routeSource.geometry.includes("openstreetmap")) && <> · <a href="https://www.openstreetmap.org/copyright">© OpenStreetMap contributors (ODbL)</a></>}
            </div>
            <div className="paper-fold-cue"><FoldVertical size={15} aria-hidden="true" />
              <span><b>Fold</b> · Notes side up. Fold the right third in, then the left. Tuck the bottom half behind the cover.</span>
            </div>
          </div>
          <div className="paper-cover">
            <div className="paper-cover-face paper-cell">
              <div className="paper-masthead"><b>TrailScape</b><span>Pocket field guide</span></div>
              {!coverSpecies.length && <PocketLandscape desert={desert} />}
              <p className="paper-park">{park} · California</p>
              <h2>{route.name}</h2>
              <div className="paper-cover-summary">
                {layers.details && <strong>{distance} mi <i>·</i> {trail.sourceWalkId ? `~${plan.walkingMinutes} min` : route.durationLabel} walking</strong>}
                <span>{plan.stops.length} planned stops · ~{plan.totalMinutes} min with pauses</span>
              </div>
              {coverSpecies.length > 0 && <div className="paper-cover-species">
                {coverSpecies.map(({ species, number, stopId, interest }) => {
                  const href = encounterUrl(trail.id, stopId, species.id);
                  const action = interest === "Birdsong" ? "Listen" : "Look closer";
                  const label = `${action} · ${species.name}`;
                  return <figure key={species.id}>
                    <a className="paper-study-link" href={href} aria-label={label}><SpeciesPortrait species={species}/></a>
                    <figcaption><span>Stop {number} · {action}</span>{species.name}</figcaption>
                    <PocketEncounterCode href={href} label={label} />
                  </figure>;
                })}
              </div>}
            </div>
            <div className="paper-trailhead paper-cell">
              <h3>At the trailhead</h3>
              <div className="paper-orient"><strong>{route.trailhead}</strong><small>{coord}</small></div>
              {access && <p className="paper-access"><a href={constructionSource}>NPS access notice</a> {access}</p>}
              {layers.details && <dl className="paper-facts">
                <div><dt>Difficulty</dt><dd>{route.parkRating ?? route.difficulty}</dd></div>
                <div><dt>{trail.sourceWalkId ? "Estimated climb" : "Elevation gain"}</dt><dd>{route.elevationGainFeet} ft</dd></div>
                {!trail.sourceWalkId && <div><dt>Mapped distance</dt><dd>{(geo.mappedLengthMeters / 1609.344).toFixed(2)} mi</dd></div>}
                <div><dt>Surface</dt><dd>{trail.surfaceLabel}</dd></div>
              </dl>}
              {showInterests && fieldInterests.length > 0 && <p className="paper-interests"><b>Your interests</b> {fieldInterests.join(" · ")}</p>}
              {plan.effortMismatch && <small>Preferred effort · {plan.preferredEffort}</small>}
            </div>
          </div>
        </div>
      </section>
      {sheets.map((sheet, pageIndex) => <section key={pageIndex} className="paper-sheet paper-back" aria-label={pageIndex ? "Field notes continued" : "Inside of folded field guide"}>
        <div className="paper-columns">
          {[0, 2, 4].map(column => <div className="paper-column" key={column}>
            {sheet.slice(column, column + 2).map((panel, i) =>
              <section key={i} className={"paper-cell " + panel.kind}>{panel.content}</section>)}
          </div>)}
        </div>
      </section>)}
    </div>
  );
}
export function offlineDocument(sheets: HTMLElement, studies: OfflineStudies = new Map()): string {
  const doc = document.implementation.createHTMLDocument(
    "TrailScape · " +
      (sheets.querySelector(".paper-cover h2")?.textContent ?? "Field guide"),
  );
  doc.documentElement.lang = "en";
  const charset = doc.createElement("meta");
  charset.setAttribute("charset", "utf-8");
  doc.head.prepend(charset);
  const viewport = doc.createElement("meta");
  viewport.name = "viewport";
  viewport.content = "width=device-width,initial-scale=1";
  doc.head.append(viewport);
  const style = doc.createElement("style");
  style.textContent =
    paperStyles + pageFormat(sheets.dataset.paperSize === "a4" ? "a4" : "letter") +
    "\n@media screen{body{margin:0;background:#edf2f3}.paper-offline{max-width:1100px;margin:0 auto;padding:12px}.paper-screen-only{font:16px/1.45 Arial,sans-serif;color:#18343b}}";
  doc.head.append(style);
  doc.body.className = "paper-offline";
  const help = doc.createElement("p");
  help.className = "paper-screen-only";
  const savedCount = [...studies.values()].filter(study => study.data).length;
  help.textContent = printDirections;
  if (sheets.querySelector(".paper-encounter-code")) {
    if (!savedCount) help.textContent += " Media links open online.";
    else if (savedCount === studies.size) help.textContent += " Tap a drawing for offline sound or photos. Scan a printed code to open it online.";
    else help.textContent += ` ${savedCount} of ${studies.size} species have offline media. Other links open online.`;
  }
  const copy = doc.importNode(sheets, true);
  doc.body.append(help, copy);
  addOfflineStudies(doc, copy, studies);
  return "<!doctype html>\n" + doc.documentElement.outerHTML;
}

export default function PaperGuide({
  plan,
  onBack,
  unlockedStoryIds = [],
}: {
  plan: TrailPlan;
  onBack: () => void;
  unlockedStoryIds?: readonly string[];
}) {
  const trail = useTrail();
  const [layers, setLayers] = useState<Layers>({
    interests: true,
    landmarks: true,
    discoveries: true,
    notes: true,
    details: true,
  });
  const [face, setFace] = useState<"front" | "back">("front");
  const [size, setSize] = useState<PaperSize>("letter");
  const notes = usePaperNotes(trail, layers.notes);
  const proof = useRef<HTMLDivElement>(null),
    heading = useRef<HTMLHeadingElement>(null);
  const [status, setStatus] = useState("");
  const [saving, setSaving] = useState(false);
  const saveJob = useRef<AbortController | null>(null);
  useEffect(() => () => { saveJob.current?.abort(); saveJob.current = null; }, []);
  useEffect(() => {
    heading.current?.focus({ preventScroll: true });
  }, []);
  async function save() {
    const sheet = proof.current?.querySelector<HTMLElement>(".paper-sheets");
    if (!sheet || saveJob.current) return;
    const snapshot = sheet.cloneNode(true) as HTMLElement;
    const controller = new AbortController();
    saveJob.current = controller;
    setSaving(true);
    setStatus("");
    const timeout = window.setTimeout(() => controller.abort(), 12000);
    try {
      const studies = await downloadStudies(snapshot, controller.signal);
      if (saveJob.current !== controller) return;
      const file = new Blob([offlineDocument(snapshot, studies)], { type: "text/html;charset=utf-8" });
      const url = URL.createObjectURL(file);
      const link = document.createElement("a");
      link.href = url;
      link.download = `TrailScape-${trail.geography.mappedRouteInfo.id}-field-guide.html`;
      document.body.append(link);
      link.click();
      link.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 30000);
      const saved = [...studies.values()].filter(study => study.data).length;
      setStatus(saved === studies.size ? "Open the downloaded HTML guide offline." :
        `Map saved. ${saved} of ${studies.size} species have offline media.`);
    } catch {
      if (saveJob.current === controller) setStatus("Couldn’t save this guide. Try Save Offline again.");
    } finally {
      window.clearTimeout(timeout);
      if (saveJob.current === controller) {
        saveJob.current = null;
        setSaving(false);
      }
    }
  }
  const loading = layers.notes && notes.state === "loading";
  return (
    <main className="paper-workspace">
      <style>{paperStyles + pageFormat(size)}</style>
      <div className="paper-screen-only paper-toolbar">
        <button className="back-link" onClick={onBack}>
          <ArrowLeft size={16} /> Back to my route
        </button>
        <div className="paper-title-row">
          <div>
            <h1 ref={heading} tabIndex={-1}>
              Pocket field guide
            </h1>
          </div>
          <div className="paper-output">
            <button
              className="button-primary"
              disabled={loading}
              onClick={() => window.print()}
            >
              <Printer size={16} /> Print Map
            </button>
            <button
              className="button-secondary"
              disabled={loading || saving}
              onClick={save}
            >
              <Download size={16} /> {saving ? "Preparing guide…" : "Save Offline"}
            </button>
          </div>
        </div>
        <fieldset className="paper-toggles">
          <legend>Include on my map</legend>
          {(Object.keys(options) as (keyof Layers)[]).map((key) => (
            <label key={key}>
              <input
                type="checkbox"
                checked={layers[key]}
                onChange={(e) => {
                  setLayers({ ...layers, [key]: e.target.checked });
                  setStatus("");
                }}
              />
              {options[key]}
            </label>
          ))}
        </fieldset>
        {loading && <p role="status">Loading notes…</p>}
        {layers.notes && notes.state === "partial" && (
          <p role="status">
            Some notes are unavailable.{" "}
            <button className="text-link" onClick={notes.retry}>
              Retry notes
            </button>
          </p>
        )}
        {status && (
          <p role="status" className="offline-status">
            <Check size={15} />
            {status}
          </p>
        )}
      </div>
      <div className="paper-proof" ref={proof} data-face={face}>
        <div className="paper-screen-only paper-preview-controls">
          <div role="group" aria-label="Preview side" className="paper-side-switch">
            <button aria-pressed={face === "front"} onClick={() => setFace("front")}><MapIcon size={16} />Map &amp; cover</button>
            <button aria-pressed={face === "back"} onClick={() => setFace("back")}><BookOpen size={16} />Trail notes</button>
          </div>
          <label>Paper size <select value={size} onChange={e => {setSize(e.target.value as PaperSize); setStatus("");}}>
            <option value="letter">US Letter</option><option value="a4">A4</option>
          </select></label>
        </div>
        <PaperSheets
          plan={plan}
          layers={layers}
          size={size}
          unlockedStoryIds={unlockedStoryIds}
          notes={notes.notes}
          noteStatus={notes.state}
        />
        <div className="paper-screen-only paper-fold-help">
          <FoldVertical size={22} aria-hidden="true" />
          <p>{printDirections}</p>
        </div>
      </div>
    </main>
  );
}
