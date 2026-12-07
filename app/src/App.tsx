import LandscapeIntro, { LandscapeOpening } from "./components/LandscapeIntro";
import PreviewTerrain from "./components/PreviewTerrain";
import { mapInkStyle } from "./maps/mapInk";
import { lazy, Suspense, useMemo, useState, useEffect, useRef } from "react";
import type { KeyboardEvent as ReactKeyboardEvent, ReactNode } from "react";
import {
  ArrowUpRight,
  ArrowRight,
  ArrowLeft,
  Map,
  Leaf,
  Mountain,
  Compass,
  Clock,
  Route,
  Lock,
  Check,
  ChevronRight,
  X,
  Play,
  Pause,
  Plus,
  Minus,
  RotateCcw,
  Move,
  TreePine,
  Waves,
  Bird,
  Bookmark,
  BookOpen,
  MapPin,
  MessageSquare,
  Camera,
  Footprints,
  Navigation,
  Maximize2,
  Minimize2,
  CheckCircle2,
  SlidersHorizontal,
  Columns3,
  Printer,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import TerrainScene from "./components/TerrainScene";
import AtlasCover from "./components/AtlasCover";
import LandscapeSignatures from "./components/LandscapeSignatures";
import TerrainToolbar from "./components/TerrainToolbar";
import { paperAccess, constructionSource } from "./planning/paperAccess";
import { discoveryClue } from "./planning/storyClues";
import { RecallPrompt, StopReading, WalkStoryReading } from "./discovery/StoryReading";
import { stopStoryLead } from "./discovery/storyLeads";
import "./discovery/story-stop.css";
import LandscapeStudy from "./components/LandscapeStudy";
import { TrailContext, useTrail } from "./TrailContext";
import {
  isActiveTrail,
  displayWalkMiles,
  sourceWalkKey,
  walkKey,
  walkDirection,
} from "./trailCatalog";
import type { ActiveTrailId } from "./trailCatalog";
import GeographicMap from "./components/GeographicMap";
import RoutePlan from "./components/RoutePlan";
import PrepareFold from "./components/PrepareFold";
import MapRouteSummary from "./components/MapRouteSummary";
import PracticeWalk, { usePracticeWalk } from "./components/PracticeWalk";
import TrailLevelStop from "./components/TrailLevelStop";
import { panoramaAt } from "./stopPanoramas";
import { useJourney, useCommunity, usePlatform, AccountPanel, PlatformStatus } from "./platform";
import AccountLink from "./platform/AccountLink";
import { pagesJourneyAfterSignIn, recordPagesJourney } from "./platform/pagesAuth";
import { useDeviceLocation, LocationPanel } from "./location";

import CommunityPanel, { PlaceTabs } from "./components/CommunityPanel";
import CompareTrails, { ProfileDetails } from "./components/CompareTrails";
import PlacePortrait from "./components/PlacePortrait";
import { EncounterHost, useOpenEncounter } from "./components/FieldEncounter";
import { placeNarrative } from "./placeNarrative";
import { AlongList, MomentCard, PlaceEmblem, PlanSummary } from "./components/TrailMoments";
import WalkingEffortPicker from "./components/WalkingEffortPicker";
import PlannerPreferences from "./components/PlannerPreferences";
import WalkComparison from "./components/WalkComparison";
import LivingMapPlaces from "./components/LivingMapPlaces";
import { buildPersonalWalk, listParkPlaces } from "./planning/customWalkPlanner";
import { initialWalk, walkById, walksInPark, recommendWalk } from "./planning/walkCatalog";
import { makeTrailPlan } from "./planning/trailPlan";
import { chosenInterests, hasRouteConstraints } from "./preferences";
import type { Preferences } from "./preferences";
import { parkAlternative } from "./planning/parkAlternatives";
import { profiles } from "./planning/comparison";
import { trails, initialState } from "./data";
import type { PeerNote, NoteType, Trail } from "./data";
const PhotoWorlds = lazy(() => import("./components/PhotoWorlds"));
const PaperGuide = lazy(() => import("./components/PaperGuide"));
const practiceCameras = [
  { mode:"follow", label:"Follow hiker", icon:Navigation },
  { mode:"foot", label:"Trail level", icon:Footprints },
  { mode:"free", label:"Free camera", icon:Move },
] as const;
type View =
  | "photos"
  | "paper"
  | "compare"
  | "library"
  | "resume"
  | "overview"
  | "customize"
  | "route"
  | "simulation"
  | "ready"
  | "trail"
  | "living"
  | "complete";
const journeyStages = [
  ["overview", "Explore", "3D terrain"],
  ["customize", "Plan", "Your route"],
  ["route", "Prepare", "Walk guide"],
  ["trail", "Discover", "Unlock stories"],
  ["living", "Living map", "Hiker notes"],
] as const;

// Each area opens its registered terrain and markers without saving a walking route.
const terrainAreas: Record<string, string> = {
  yosemite: "Lower Yosemite Fall",
  "yosemite-mirror-lake": "Mirror Lake",
  "yosemite-vernal-footbridge": "Merced River canyon",
  "yosemite-vernal-fall": "Vernal Fall",
  joshua: "Barker Dam",
  "joshua-skull-rock": "Skull Rock",
  "joshua-mastodon-peak": "Cottonwood Spring",
  "joshua-ryan-mountain": "Ryan Mountain",
};
const iconMap: Record<string, LucideIcon> = {
  leaf: Leaf,
  water: Waves,
  tree: TreePine,
  bird: Bird,
  mountain: Mountain,
};
const disclaimer =
  "Check park conditions before you go.";
function Mark() {
  return (
    <svg viewBox="0 0 42 42" fill="none" aria-hidden="true">
      <path
        d="M4 29 15 10 24 26 30 16 39 31M9 30l6-11 9 14M5 36h32"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="m16 10 2.5 9-4-2.5-3 3"
        stroke="currentColor"
        strokeWidth="1.3"
      />
    </svg>
  );
}
function Button({
  children,
  onClick,
  secondary = false,
  disabled = false,
  className = "",
}: {
  children: ReactNode;
  onClick: () => void;
  secondary?: boolean;
  disabled?: boolean;
  className?: string;
}) {
  return (
    <button
      disabled={disabled}
      onClick={onClick}
      className={`${secondary ? "button-secondary" : "button-primary"} ${className}`}
    >
      {children}
    </button>
  );
}
function TrailTile({
  trail,
  index,
  onSelect,
  comparing, selected, disabled, previewOpen,
}: {
  comparing: boolean; selected: boolean; disabled: boolean; previewOpen: boolean;
  trail: Trail;
  index: number;
  onSelect: () => void;
}) {
  const [hover, setHover] = useState(false);
  const available = isActiveTrail(trail.id);
  return (
    <button
      className={`atlas-tile ${index === 0 ? "featured" : ""} ${available ? "active-trail" : ""}`}
      data-trail={trail.id}
      onPointerEnter={() => setHover(true)}
      onPointerLeave={() => setHover(false)}
      onFocus={() => setHover(true)}
      onBlur={() => setHover(false)}
      onClick={onSelect}
      disabled={disabled}
      aria-describedby={`tile-location-${trail.id} tile-signatures-${trail.id}`}
      aria-pressed={comparing ? selected : undefined}
      aria-label={comparing ? `${selected ? "Remove" : "Add"} ${trail.name} ${selected ? "from" : "to"} comparison` :
        available
          ? `Explore landscape: ${trail.name}`
          : `Explore ${trail.name}`
      }
    >
      <div className="tile-top">
        {comparing ? <span className="compare-pick-mark">{selected ? <Check size={16}/> : <Plus size={16}/>} {selected ? "Selected" : "Compare"}</span> : available ? (
          <span className="available-dot">Guided walks</span>
        ) : (
          <span className="available-dot">Preview</span>
        )}
      </div>
      <div className="tile-model">
        <TerrainScene
          kind={trail.terrainStyle}
          mini
          featured={index === 0}
          hovered={hover}
          posterOnly={previewOpen}
        />
      </div>
      <div className="tile-caption">
        <div className="tile-title">
          <h3>{trail.name}</h3>
          <p id={`tile-location-${trail.id}`}>{trail.location}</p>
        </div>
        {!comparing && <span className="explore-tile">View in 3D</span>}
        <div className="tile-signatures" id={`tile-signatures-${trail.id}`}>
          <LandscapeSignatures park={trail.terrainStyle} compact/>
        </div>
      </div>
    </button>
  );
}
function Modal({
  children,
  onClose,
  title,
  className = "",
}: {
  className?: string;
  children: ReactNode;
  onClose: () => void;
  title: string;
}) {
  const panel = useRef<HTMLDivElement>(null);
  const closeRef = useRef(onClose);
  closeRef.current = onClose;
  useEffect(() => {
    const before = document.activeElement as HTMLElement;
    const old = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    panel.current?.focus();
    const key = (e: KeyboardEvent) => {
      if (e.key === "Escape") closeRef.current();
      if (e.key === "Tab") {
        const elements = Array.from(
          panel.current?.querySelectorAll<HTMLElement>(
            'button,a[href],input,textarea,select,[tabindex="0"]',
          ) || [],
        );
        if (!elements.length) return;
        const first = elements[0],
          last = elements[elements.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };
    document.addEventListener("keydown", key);
    return () => {
      document.body.style.overflow = old;
      document.removeEventListener("keydown", key);
      before?.focus();
    };
  }, []);
  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div
        ref={panel}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className={`modal ${className}`.trim()}
        onClick={(e) => e.stopPropagation()}
      >
        <button
          className="icon-button modal-close"
          aria-label="Close dialog"
          onClick={onClose}
        >
          <X size={20} />
        </button>
        {children}
      </div>
    </div>
  );
}
export default function App({ entryPlace }: { entryPlace?: { walkId: string; stopId: string } } = {}) {
  const resumed = pagesJourneyAfterSignIn();
  const [trailId, setTrailId] = useState(() => resumed && walkById(resumed.walk) ? resumed.walk : entryPlace?.walkId ?? walkKey(initialWalk()));
  const [initialView, setInitialView] = useState<View>(() =>
    resumed ? resumed.view as View : entryPlace ? "overview" : new URLSearchParams(window.location.search).get("view") === "photo-walk" ? "photos" : "library",
  );
  const [practice, setPractice] = useState(resumed?.practice ?? false);
  const [terrainPractice, setTerrainPractice] = useState(resumed?.terrain ?? false);
  const [selection, setSelection] = useState(0);
  const [carryPreferences, setCarryPreferences] = useState<Preferences | undefined>(resumed?.preferences);
  const [carryChoice, setCarryChoice] = useState<string | undefined>(resumed?.choice);

  function select(id: string, resume = false, preferences?: Preferences, destination?: View, practiceMode?: boolean) {
    const url = new URL(window.location.href);
    if (url.searchParams.get("view") === "photo-walk") {
      url.searchParams.delete("view");
      url.searchParams.delete("walk");
      window.history.replaceState(window.history.state, "", url);
    }
    setCarryPreferences(preferences);
    setCarryChoice(undefined);
    try {
      localStorage.setItem("trailscape-selected-trail", id);
    } catch {}
    setInitialView(destination ?? (resume ? "resume" : preferences ? "customize" : "overview"));
    if (practiceMode !== undefined) setPractice(practiceMode);
    if (resume) setPractice(false);
    setSelection((value) => value + 1);
    setTrailId(id);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }
  return (
    <EncounterHost><TrailContext.Provider value={walkById(trailId)!}>
      <TrailExperience
        key={`${trailId}:${practice}:${selection}`}
        practice={practice}
        terrainPractice={terrainPractice} onTerrainPractice={setTerrainPractice}
        initialPlaceId={selection === 0 && !practice ? entryPlace?.stopId : undefined}
        returnReflection={selection === 0 ? resumed?.reflectionDraft : undefined}
        carryPreferences={carryPreferences}
        carryChoice={carryChoice}
        onModeChange={(next, current, destination, preferences, choice) => { setCarryPreferences(preferences); setCarryChoice(choice); setInitialView(destination || (current === "library" ? "library" : "overview")); setPractice(next); }}
        initialView={initialView}
        onTrailSelect={select}
      />
    </TrailContext.Provider></EncounterHost>
  );
}
function TrailExperience({
  initialView, initialPlaceId, returnReflection,
  carryPreferences,
  carryChoice,
  onTrailSelect,
  practice,
  onModeChange, terrainPractice, onTerrainPractice,
}: {
  practice: boolean;
  terrainPractice: boolean;
  onTerrainPractice: (terrain: boolean) => void;
  onModeChange: (practice: boolean, view: View, destination?: View, preferences?: Preferences, choice?: string) => void;
  carryPreferences?: Preferences;
  carryChoice?: string;
  initialView: View;
  initialPlaceId?: string;
  returnReflection?: string;
  onTrailSelect: (id: string, resume?: boolean, preferences?: Preferences, destination?: View, practiceMode?: boolean) => void;
}) {
  const committed = useTrail();
  const openEncounter = useOpenEncounter();
  const session = usePlatform();
  const journey = useJourney(committed, practice);
  const { saved, setSaved } = journey;
  const [view, setView] = useState<View>(initialView);
  const [draft, setDraft] = useState<Preferences | null>(carryPreferences ?? null);
  const fromPlanner = initialView === "living" && !!carryPreferences;
  const priorChoice = fromPlanner ? walkKey(committed) : carryChoice ?? null;
  const [manualWalk, setManualWalk] = useState<string | null>(carryPreferences?.tailored === false ? priorChoice : null);
  const [comparedWalk, setComparedWalk] = useState<string | null>(carryPreferences?.tailored ? priorChoice : null);
  const [browsingFromPlan, setBrowsingFromPlan] = useState(fromPlanner);
  const preferences = view === "customize" ? draft ?? saved.preferences : saved.preferences;
  const planning = view === "customize";
  const hasCustomCriteria = Boolean(preferences.tailored || hasRouteConstraints(preferences));
  const personalMatch = useMemo(() => {
    if (!planning) return {walk: committed, issues: [], options: []};
    if (manualWalk && !hasCustomCriteria) return {walk: walkById(manualWalk) ?? committed, issues: [], options: []};
    if (hasCustomCriteria) return buildPersonalWalk(committed.id, preferences);
    return {walk: recommendWalk(committed.id, preferences), issues: [], options: []};
  }, [planning, committed, preferences, manualWalk, hasCustomCriteria]);
  const noMatch = planning && !personalMatch.walk;
  const active = personalMatch.options.find(walk => walkKey(walk) === comparedWalk) ?? personalMatch.walk ?? committed;
  const isJourneyWalk = walkKey(active) === walkKey(committed);
  const { checkpoints } = active;
  const {
    geographicRoute,
    geographicCheckpoints,
    checkpointFractions,
    mappedRouteInfo,
    mappedLengthMeters,
    itinerary,
    routeSections,
    routeSource,
  } = active.geography;
  const plan = useMemo(() => makeTrailPlan(active, preferences), [active, preferences]);
  const alternative = parkAlternative(active.id, preferences);
  const [comparisonMode, setComparisonMode] = useState(false);
  const [compared, setCompared] = useState<Trail["id"][]>([]);
  const [selectedMoment, setSelectedMoment] = useState<number | null>(() => {
    const index = initialPlaceId ? checkpoints.findIndex(stop => stop.id === initialPlaceId) : -1;
    return index < 0 ? null : index;
  });
  const [overviewTrace, setOverviewTrace] = useState(false);
  const [browsingPlannedStops, setBrowsingPlannedStops] = useState(false);
  const [modelPreview, setModelPreview] = useState(false);
  const [followHiker, setFollowHiker] = useState(true);
  const [trailLevel, setTrailLevel] = useState(false);
  const [placeDismissed, setPlaceDismissed] = useState(false);
  const [panoramaStop, setPanoramaStop] = useState<string | null>(null);
  const [pausedStop, setPausedStop] = useState<number | null>(null);
  const [communityPins, setCommunityPins] = useState(false);
  const [photoReturn, setPhotoReturn] = useState<View>("library");
  const [photoWalk, setPhotoWalk] = useState(() => {
    const linked = new URLSearchParams(window.location.search).get("walk");
    const source = linked ? walkById(linked) : committed;
    return sourceWalkKey(source ?? committed);
  });
  const [paperReturn, setPaperReturn] = useState<View>("route");
  const appliedPreferences = useRef(false);
  const editedPreferences = useRef(false);
  const pendingFitAction = useRef<((prefs: Preferences) => void) | null>(null);
  useEffect(() => {
    if (!carryPreferences || initialView === "customize" || initialView === "living" || !journey.canEdit || appliedPreferences.current) return;
    appliedPreferences.current = true;
    setSaved(state => ({...state, preferences: carryPreferences, routeSaved: state.routeSaved || ["route","simulation","trail","paper"].includes(initialView), onTrailMode: state.onTrailMode || initialView === "trail"}));
  }, [carryPreferences, initialView, journey.canEdit, setSaved]);
  const location = useDeviceLocation(view === "trail" && !practice);
  const [checkingIn, setCheckingIn] = useState(false);
  const [posting, setPosting] = useState(false);
  const [keepingReflection, setKeepingReflection] = useState(false);
  const [postError, setPostError] = useState("");
  const [modal, setModal] = useState<
      "about" | "coming" | "reflection" | "reset" | "account" | "start" | "fit" | null
    >(returnReflection === undefined ? null : "reflection"),
    [comingTrail, setComingTrail] = useState<Trail>(trails[1]);
  const [toast, setToast] = useState(""),
    [selectedSegment, setSelectedSegment] = useState<number | null>(null),
    [selectedDiscovery, setSelectedDiscovery] = useState<number | null>(null),
    [discoveryStage, setDiscoveryStage] = useState<
      "notice" | "learn" | "collected" | "contribute"
    >("notice");
  const [noteType, setNoteType] = useState<NoteType>("I noticed…"),
    [noteText, setNoteText] = useState(""),
    [notePhoto, setNotePhoto] = useState<string | undefined>(),
    [photoName, setPhotoName] = useState(""),
    [photoError, setPhotoError] = useState("");
  const [simulationProgress, setSimulationProgress] = useState(0),
    [playing, setPlaying] = useState(false),
    [speed, setSpeed] = useState(1),
    [routeDraw, setRouteDraw] = useState(1),
    [zoom, setZoom] = useState(1),
    [resetKey, setResetKey] = useState(0),
    [showLabels, setShowLabels] = useState(true),
    [reflection, setReflection] = useState(returnReflection ?? saved.reflection);
  const keepReturnedReflection = useRef(returnReflection !== undefined);
  useEffect(() => {
    recordPagesJourney({
      walk: view === "photos" ? photoWalk : walkKey(committed), view, practice, terrain: terrainPractice,
      preferences: planning || (!practice && !session.user && saved.routeSaved) ? preferences : undefined,
      choice: comparedWalk ?? manualWalk ?? undefined, reflectionDraft: modal === "reflection" ? reflection : undefined,
    });
  }, [committed, view, photoWalk, practice, terrainPractice, planning, preferences, comparedWalk, manualWalk, session.user, saved.routeSaved, modal, reflection]);
  const [placeLayer, setPlaceLayer] = useState<"community" | "guide">(
    "community",
  );
  const [topographic, setTopographic] = useState(false);
  const [mapExpanded, setMapExpanded] = useState(false);
  const mapStage = useRef<HTMLElement>(null);
  useEffect(() => {
    if (!mapExpanded) return;
    const root = document.documentElement;
    const previous = root.style.overflow;
    root.style.overflow = "hidden";
    const before = document.activeElement as HTMLElement | null;
    mapStage.current?.querySelector<HTMLButtonElement>('button[aria-label="Exit expanded map"]')?.focus();
    const close = (event: KeyboardEvent) => {
      const stage = mapStage.current;
      const activeDialog = document.activeElement?.closest('[role="dialog"]');
      if (!stage || event.defaultPrevented || (activeDialog && activeDialog !== stage)) return;
      if (event.key === "Escape") setMapExpanded(false);
      if (event.key === "Tab") {
        const scope = stage.querySelector<HTMLElement>('.floating-card[tabindex="-1"],.stop-panorama:not([inert])') ?? stage;
        const focusable = Array.from(scope.querySelectorAll<HTMLElement>('button:not(:disabled),summary,a[href],input:not(:disabled),textarea:not(:disabled),select:not(:disabled),iframe,[tabindex="0"]'))
          .filter(element => !element.closest('[inert],[hidden],[aria-hidden="true"],details:not([open]) > :not(summary)') &&
            getComputedStyle(element).visibility !== "hidden" && getComputedStyle(element).display !== "none");
        const first = focusable[0], last = focusable.at(-1);
        if (event.shiftKey && (document.activeElement === first || scope === document.activeElement || !scope.contains(document.activeElement))) {event.preventDefault();last?.focus();}
        else if (!event.shiftKey && (document.activeElement === last || !scope.contains(document.activeElement))) {event.preventDefault();first?.focus();}
      }
    };
    window.addEventListener("keydown", close);
    return () => {
      root.style.overflow = previous;
      window.removeEventListener("keydown", close);
      if (before?.isConnected && !before.closest("[inert]")) before.focus();
      else mapStage.current?.querySelector<HTMLElement>('.stop-panorama:not([inert])')?.focus({preventScroll:true});
    };
  }, [mapExpanded]);
  const [filter, setFilter] = useState("All landscapes");
  const feed = useCommunity(walkKey(active), selectedDiscovery === null ? null : checkpoints[selectedDiscovery]?.id ?? null);
  useEffect(() => { if (modal !== "reflection") keepReturnedReflection.current = false; }, [modal]);
  useEffect(() => { if (!keepReturnedReflection.current) setReflection(saved.reflection); }, [saved.reflection]);
  useEffect(() => {
    if (practice && initialView === "trail") {
      setSaved(state => state.onTrailMode && state.routeSaved ? state : {...state, onTrailMode:true, routeSaved:true});
    }
  }, [practice, initialView, setSaved]);
  useEffect(() => {
    if (view !== "resume" || !journey.canEdit) return;
    setView(saved.routeFinished && saved.collectedFragments.length === checkpoints.length ? "complete" : saved.onTrailMode ? "trail" : saved.routeSaved ? "route" : "overview");
  }, [view, journey.canEdit, saved.routeFinished, saved.collectedFragments.length, saved.onTrailMode, saved.routeSaved, checkpoints.length]);
  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(""), 4300);
    return () => clearTimeout(t);
  }, [toast]);
  useEffect(() => {
    if (view !== "simulation" || !playing) return;
    let last = performance.now();
    const id = setInterval(() => {
      const now = performance.now(),
        elapsed = now - last;
      last = now;
      setSimulationProgress((p) => Math.min(1, p + (elapsed / 36000) * speed));
    }, 50);
    return () => clearInterval(id);
  }, [view, playing, speed]);
  useEffect(() => {
    if (view === "simulation" && simulationProgress >= 1) {
      setPlaying(false);
      setView("ready");
    }
  }, [simulationProgress, view]);
  const allCollected = saved.collectedFragments.length === checkpoints.length;
  const complete = allCollected && saved.routeFinished;
  // A finished journal can be revisited without clearing the original discoveries.
  const [replayIndex, setReplayIndex] = useState<number | null>(() =>
    practice && terrainPractice && initialView === "trail" && complete ? 0 : null);
  const nextCheckpoint = replayIndex === null
    ? checkpoints.findIndex(c => !saved.unlockedDiscoveries.includes(c.id))
    : replayIndex < checkpoints.length ? replayIndex : -1;
  function setPhotoRoute(id: string) {
    setPhotoWalk(id);
    const url = new URL(window.location.href);
    url.searchParams.set("view", "photo-walk");
    url.searchParams.set("walk", id);
    window.history.replaceState(window.history.state, "", url);
  }
  function openPhotoWalk() {
    if (view === "photos") return;
    setPhotoReturn(view);
    setPhotoRoute(sourceWalkKey(active));
    go("photos");
  }
  function go(v: View) {
    if (view === "photos" && v !== "photos") {
      const url = new URL(window.location.href);
      url.searchParams.delete("view");
      url.searchParams.delete("walk");
      window.history.replaceState(window.history.state, "", url);
    }
    if (v === "living" && view !== "living") setBrowsingFromPlan(planning);
    if (v === "customize" && view !== "customize" && !(view === "living" && browsingFromPlan)) {
      const preserve = saved.routeSaved && !saved.preferences.tailored && !committed.sourceWalkId &&
        (saved.preferences.tailored === false || walkKey(recommendWalk(committed.id, saved.preferences)) !== walkKey(committed));
      setDraft({...saved.preferences, tailored: !preserve});
      setManualWalk(preserve ? walkKey(committed) : null);
      setComparedWalk(saved.routeSaved && saved.preferences.tailored ? walkKey(committed) : null);
    }
    setSelectedMoment(null);
    setModelPreview(false);
    setCommunityPins(false);
    setMapExpanded(false);
    setPlaying(false);
    setSelectedDiscovery(null);
    setSelectedSegment(null);
    setView(v);
    setPausedStop(null);
    setPanoramaStop(null);
    if (v !== "trail") setTrailLevel(false);
    if (v !== "trail") setReplayIndex(null);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }
  async function openTrail(id: ActiveTrailId) {
    if (id !== walkKey(committed)) {
      if (!(await journey.flush())) return;
      onTrailSelect(id);
      return;
    }
    setTopographic(false);
    setZoom(1);
    go("overview");
    setResetKey((k) => k + 1);
  }
  async function changeMode(next: boolean) {
    if (next === practice || !(await journey.flush())) return;
    location.stop();
    onModeChange(next, view, planning ? "customize" : undefined, planning ? preferences : undefined,
      planning ? comparedWalk ?? manualWalk ?? undefined : undefined);
  }
  function choosePreferences(change: (previous: Preferences) => Preferences) {
    editedPreferences.current = true;
    setDraft(previous => ({ ...change(previous ?? saved.preferences), tailored: true, acceptedSubstitution: undefined }));
    setManualWalk(null);
    setComparedWalk(null);
    setSelectedSegment(null); setSelectedDiscovery(null); setSelectedMoment(null);
  }
  function planAroundPlace(index: number) {
    const place = checkpoints[index];
    if (!place) return;
    go("customize");
    editedPreferences.current = true;
    setDraft({...saved.preferences, tailored: true, acceptedSubstitution: undefined,
      mustSee: [...new Set([...(saved.preferences.mustSee ?? []), place.id])]});
    setManualWalk(null);
    setComparedWalk(null);
  }
  function chooseComparedWalk(id: string) {
    if (!personalMatch.options.some(walk => walkKey(walk) === id)) return;
    setComparedWalk(id);
    setDraft({...preferences, acceptedSubstitution: undefined});
    setSelectedMoment(null); setSelectedDiscovery(null); setSelectedSegment(null);
  }
  function withSelectedPlan(action: (chosen: Preferences) => void, destination?: View, simulate = false) {
    if (noMatch) return;
    const apply = async (chosen: Preferences) => {
      if (view === "customize" && destination) {
        if (destination === "trail" && !practice && !simulate && !session.user) { setModal("start"); return; }
        if (walkKey(active) !== walkKey(committed) || (simulate && !practice)) {
          if (!(await journey.flush())) return;
          onTrailSelect(walkKey(active), false, chosen, destination, simulate ? true : practice);
          return;
        }
        setSaved(state => ({...state, preferences:chosen}));
      }
      action(chosen);
    };
    if (plan.fitNotes.length && !preferences.acceptedSubstitution) {
      pendingFitAction.current = apply;
      setModal("fit");
    } else void apply(preferences);
  }
  function acceptSubstitution() {
    const chosen = { ...preferences, acceptedSubstitution: true };
    if (view === "customize") setDraft(chosen);
    else setSaved(state => ({ ...state, preferences:chosen }));
    setModal(null);
    pendingFitAction.current?.(chosen);
    pendingFitAction.current = null;
  }
  function simulateTrail(inTerrain = false) {
    onTerrainPractice(inTerrain);
    setTrailLevel(false);
    setFollowHiker(true);
    withSelectedPlan(async preferences => {
      if (practice) {
        if (inTerrain && complete) {
          setReplayIndex(0);
          walker.restart();
          go("trail");
        } else beginTrail();
        return;
      }
      if (!(await journey.flush())) return;
      location.stop(); setPlaying(false); setMapExpanded(false);
      const defaults = initialState.preferences;
      const hasSelections = editedPreferences.current || appliedPreferences.current ||
        hasCustomCriteria || preferences.interests !== undefined || preferences.acceptedSubstitution ||
        preferences.difficulty !== defaults.difficulty || preferences.duration !== defaults.duration ||
        preferences.theme !== defaults.theme;
      onModeChange(true, view, "trail", hasSelections ? preferences : undefined);
    }, "trail", true);
  }
  function restartSimulation() {
    if (!practice) return;
    setReplayIndex(null);
    setSaved(state => ({...state, onTrailMode:true, routeSaved:true, unlockedDiscoveries:[], collectedFragments:[], routeFinished:false}));
    walker.restart();
    setPausedStop(null);
    setFollowHiker(true);
    go("trail");
    setToast("Simulation restarted. Notes and reflection saved.");
  }
  async function openCommunityMap() {
    if (planning && !noMatch && walkKey(active) !== walkKey(committed)) {
      if (await journey.flush()) onTrailSelect(walkKey(active), false, preferences, "living");
    } else go("living");
  }
  function createRoute() { withSelectedPlan(prepareRoute, "route"); }
  function prepareRoute() {
    setModal(null);
    setModelPreview(false);
    setSelectedMoment(null);
    setSelectedDiscovery(null);
    setSaved((s) => ({ ...s, routeSaved: true }));
    setView("route");
    setRouteDraw(0);
    setSelectedSegment(0);
    const start = performance.now();
    function draw(now: number) {
      const p = Math.min(1, (now - start) / 1600);
      setRouteDraw(p);
      if (p < 1) requestAnimationFrame(draw);
    }
    requestAnimationFrame(draw);
  }
  function showPaper() {
    withSelectedPlan(() => {setPaperReturn(view); go("paper");});
  }
  function openMoment(i: number, plannedStops = false) {
    setBrowsingPlannedStops(plannedStops);
    setSelectedDiscovery(null); setSelectedSegment(null); setSelectedMoment(i); setPlaying(false);
  }
  function showMomentOnMap(index: number, plannedStops = false) {
    setCommunityPins(false);
    openMoment(index, plannedStops);
    mapStage.current?.scrollIntoView?.({ block: "nearest" });
  }
  function chooseTile(trail: Trail) {
    if (isActiveTrail(trail.id)) void openTrail(trail.id);
    else { setComingTrail(trail); setModal("coming"); }
  }
  function toggleCompare(trail: Trail) {
    setCompared(ids => ids.includes(trail.id) ? ids.filter(id => id !== trail.id) : ids.length < 3 ? [...ids,trail.id] : ids);
  }
  function viewTerrain() {
    setSelectedMoment(null); setSelectedDiscovery(null); setMapExpanded(false);
    setModelPreview(value=>!value); setCommunityPins(false); setPlaying(false);
  }
  function preview() { withSelectedPlan(beginPreview, "simulation"); }
  function beginPreview() {
    setSelectedMoment(null); setModelPreview(false);
    setSimulationProgress(0);
    setView("simulation");
    setSelectedDiscovery(null);
    setPlaying(true);
  }
  function startTrail() { withSelectedPlan(beginTrail, "trail"); }
  function beginTrail() {
    setMapExpanded(false);
    if (!practice && !session.user) { setModal("start"); return; }
    if (!journey.canEdit) return;
    setSaved((s) => ({ ...s, onTrailMode: true, routeSaved: true }));
    go(complete ? "complete" : "trail");
    setResetKey((k) => k + 1);
  }
  function selectCheckpoint(i: number) {
    setSelectedMoment(null);
    setPostError("");
    setPlaceLayer("community");
    setSelectedSegment(null);
    setSelectedDiscovery(i);
    setNoteText("");
    setNotePhoto(undefined);
    setPhotoName("");
    setPhotoError("");
    setDiscoveryStage(
      saved.collectedFragments.includes(checkpoints[i].id)
        ? "collected"
        : "notice",
    );
  }
  function openStory(index: number) {
    selectCheckpoint(index);
    setPlaceLayer("guide");
    if (isJourneyWalk && saved.unlockedDiscoveries.includes(checkpoints[index].id)) {
      setDiscoveryStage("learn");
    }
  }
  function arrive() {
    if (!practice || view !== "trail" || nextCheckpoint < 0) return;
    walker.pause();
    const c = checkpoints[nextCheckpoint];
    if (replayIndex !== null) setReplayIndex(nextCheckpoint + 1);
    else setSaved((s) => ({
      ...s,
      unlockedDiscoveries: [...new Set([...s.unlockedDiscoveries, c.id])],
    }));
    setPausedStop(nextCheckpoint);
    setPanoramaStop(null);
    setPlaceDismissed(false);
    if (terrainPractice) return;
    selectCheckpoint(nextCheckpoint);
    setPlaceLayer("guide");
    setDiscoveryStage("notice");
  }
  function explorePracticeStop(index: number) {
    walker.pause();
    openStory(index);
    if (index === pausedStop && !saved.collectedFragments.includes(checkpoints[index].id)) {
      setDiscoveryStage("notice");
    }
  }
  function finishPracticeWalk() {
    if (!practice || view !== "trail" || nextCheckpoint >= 0 || !allCollected) return;
    walker.pause();
    if (!saved.routeFinished) setSaved(s => ({...s, routeFinished:true}));
    go("complete");
  }
  function collect() {
    if (selectedDiscovery === null) return;
    const c = checkpoints[selectedDiscovery];
    setSaved((s) => ({
      ...s,
      collectedFragments: [...new Set([...s.collectedFragments, c.id])],
    }));
    setDiscoveryStage("collected");
    setToast(`${c.collectible} added to your field journal`);
  }
  function closeStoryWithEscape(event: ReactKeyboardEvent) {
    if (event.key !== "Escape" || event.defaultPrevented) return;
    event.preventDefault();
    event.stopPropagation();
    closeDiscovery();
  }
  function closeDiscovery() {
    if (view === "trail" && placeLayer === "guide" && !immersive) {
      const target = practice ? mapStage.current?.querySelector<HTMLElement>(".practice-walk-controls") : storyAction.current;
      target?.focus({preventScroll:true});
    }
    setSelectedDiscovery(null);
    if (complete && replayIndex === null) go("complete");
  }
  async function submitNote() {
    if (selectedDiscovery === null || !noteText.trim() || posting) return;
    const c = checkpoints[selectedDiscovery];
    if (!saved.unlockedDiscoveries.includes(c.id)) return;
    setPosting(true);
    setPostError("");
    try {
      if (practice) {
        const note: PeerNote = {
          id: crypto.randomUUID(), checkpointId: c.id, type: noteType,
          username: "you · practice", date: new Date().toISOString(),
          text: noteText.trim().slice(0, 240), verifiedLocation: false, optionalImage: notePhoto,
        };
        setSaved((s) => ({ ...s, userContributions: [note, ...s.userContributions] }));
      } else {
        await feed.submit({type:noteType, text:noteText.trim(), photoDataUrl:notePhoto});
      }
      setNoteText(""); setNotePhoto(undefined); setPhotoName("");
      setDiscoveryStage("collected"); setPlaceLayer("community");
      setToast(practice ? "Practice note saved on this device." : "Note published.");
    } catch (cause) { setPostError(cause instanceof Error ? cause.message : "Your note couldn’t be published. Please retry."); }
    finally { setPosting(false); }
  }
  async function reset() {
    if (!(await journey.reset())) return;
    setReflection(""); setSimulationProgress(0); setModal(null);
    go("library");
    setToast(practice ? "This practice journey has been cleared." : "Your personal journey has been reset. Published notes remain shared.");
  }
  async function deviceCheckIn() {
    const target = selectedDiscovery !== null && !saved.unlockedDiscoveries.includes(checkpoints[selectedDiscovery].id)
      ? selectedDiscovery : nextCheckpoint;
    const id = target < 0 ? "finish" : checkpoints[target].id;
    if (!location.position || checkingIn) return;
    setCheckingIn(true);
    const accepted = await journey.checkIn(id, location.position);
    setCheckingIn(false);
    if (!accepted) return;
    if (id === "finish") { location.stop(); go("complete"); }
    else { selectCheckpoint(target); setPlaceLayer("guide"); setDiscoveryStage("notice"); setToast("Device-location check-in saved to your journey."); }
  }
  const currentDiscovery =
    selectedDiscovery === null ? null : checkpoints[selectedDiscovery];
  const isUnlocked = isJourneyWalk && currentDiscovery
    ? saved.unlockedDiscoveries.includes(currentDiscovery.id)
    : false;
  const storyTarget = !practice && selectedDiscovery !== null && !isUnlocked ? selectedDiscovery : nextCheckpoint;
  const nextStory = checkpoints[storyTarget];
  const firstUncollected = checkpoints.findIndex(stop => saved.unlockedDiscoveries.includes(stop.id) && !saved.collectedFragments.includes(stop.id));
  const needsStory = nextCheckpoint < 0 && firstUncollected >= 0;
  const storyAction = useRef<HTMLElement>(null);
  const storyCard = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (view !== "trail" || placeLayer !== "guide" || selectedDiscovery === null || !storyCard.current) return;
    storyCard.current.focus({preventScroll:true});
    const bounds = storyCard.current.getBoundingClientRect();
    if (bounds.top < 0 || bounds.bottom > window.innerHeight) storyCard.current.scrollIntoView?.({block:"nearest"});
  }, [view, placeLayer, selectedDiscovery]);
  const actualProgress = complete
    ? 1
    : checkpoints.reduce((furthest, stop, i) => saved.unlockedDiscoveries.includes(stop.id)
      ? Math.max(furthest, checkpointFractions[i]) : furthest, 0);
  const practiceOnTrail = view === "trail" && practice;
  const showTerrainWalk = practiceOnTrail && terrainPractice;
  const onFoot = showTerrainWalk && trailLevel;
  const arrivedMoment = showTerrainWalk && pausedStop !== null ? plan.moments[pausedStop] : undefined;
  const scene = arrivedMoment && onFoot ? panoramaAt(sourceWalkKey(active), arrivedMoment.id) : undefined;
  const immersive = Boolean(scene && arrivedMoment && panoramaStop === arrivedMoment.id && !placeDismissed);
  const showStopPlace = onFoot && arrivedMoment && !placeDismissed && selectedMoment === null && selectedDiscovery === null && !modal;
  function focusTrail() {
    const stage = mapStage.current;
    const viewport = stage?.querySelector<HTMLElement>(".trail-eye") ?? stage?.querySelector<HTMLElement>(".registered-terrain-view");
    viewport?.focus({preventScroll:true});
  }
  useEffect(() => { if (onFoot && !showStopPlace && selectedMoment === null && selectedDiscovery === null && !modal) focusTrail(); },
    [onFoot, Boolean(showStopPlace), selectedMoment, selectedDiscovery, modal]);
  useEffect(() => {
    if (!practiceOnTrail || selectedDiscovery !== null || selectedMoment !== null ||
      !(terrainPractice || window.matchMedia?.("(max-width: 900px)").matches)) return;
    mapStage.current?.scrollIntoView?.({block:"start", behavior:"instant"});
  }, [practiceOnTrail, terrainPractice, selectedDiscovery, selectedMoment]);
  const firstLeg = nextCheckpoint === 0;
  const previousStop = nextCheckpoint < 0 ? checkpointFractions.length - 1 : nextCheckpoint - 1;
  const legStart = firstLeg ? 0 : checkpointFractions[previousStop] ?? 0;
  const legEnd = nextCheckpoint < 0 ? 1 : checkpointFractions[nextCheckpoint];
  const practiceBlocked = selectedDiscovery !== null || selectedMoment !== null || modal !== null || (needsStory && !onFoot);
  const walker = usePracticeWalk({
    active: practiceOnTrail, blocked: practiceBlocked || Boolean(showStopPlace), start: legStart, end: legEnd,
    onArrival: nextCheckpoint < 0 ? finishPracticeWalk : arrive,
    manual: onFoot ? {
      meters: mappedLengthMeters, visited: checkpointFractions.slice(0, nextCheckpoint < 0 ? checkpoints.length : nextCheckpoint),
      onDepart: () => { if (pausedStop !== null) {setPausedStop(null); setPanoramaStop(null);} },
      onRevisit: index => { setPausedStop(index); setPlaceDismissed(false); setPanoramaStop(null); },
    } : undefined,
  });
  const overviewAccess = view === "overview" && overviewTrace ? paperAccess(sourceWalkKey(active)) : undefined;
  const isGeographic = !["library", "overview", "customize"].includes(view);
  const planningMap = planning && hasCustomCriteria && !noMatch;
  const useGeographicStage = (isGeographic || planningMap) && !modelPreview && !showTerrainWalk;
  function changeCamera(mode: "follow" | "free" | "foot") {
    if (mode === "foot") {
      if (onFoot) {setResetKey(value => value + 1); focusTrail(); return;}
      walker.pause();
      setTrailLevel(true);
      setPlaceDismissed(false);
    } else {
      setPanoramaStop(null);
      setTrailLevel(false);
      setFollowHiker(mode === "follow");
    }
  }
  const storyClueStop = arrivedMoment ? checkpoints[arrivedMoment.index] : nextStory;
  const nextDistance = Math.max(0, legEnd - (practiceOnTrail ? walker.position : actualProgress)) * mappedLengthMeters / 1609.344;
  const nextPreviewStop = checkpointFractions.findIndex(
    (f) => f > simulationProgress,
  );
  const simulationCheckpoint = nextPreviewStop < 0 ? checkpoints.length - 1 : nextPreviewStop;
  const displayedTrails =
    filter === "California"
      ? trails.filter((t) => isActiveTrail(t.id))
      : filter === "All landscapes"
        ? trails
        : filter === "Forests & valleys"
          ? trails.filter((t) =>
              ["yosemite", "minnewaska", "rainier"].includes(t.id),
            )
          : filter === "Desert & canyon"
            ? trails.filter((t) => ["joshua", "zion", "grand"].includes(t.id))
            : trails.filter((t) => t.id === "acadia");

  const resumeView = complete ? "complete" : saved.onTrailMode ? "trail" : saved.routeSaved ? "route" : null;
  const stageNavigation = (
    <nav className="journey-steps" aria-label="Journey stages">
            {journeyStages.map(([stage,label,description],i) => (
              <button key={stage} title={description} aria-label={label} aria-description={description} disabled={noMatch && (stage === "route" || stage === "trail")}
                aria-current={view === stage || (stage === "route" && (view === "ready" || view === "simulation")) || (stage === "trail" && view === "complete") ? "step" : undefined}
                onClick={() => {
                  if (stage === view) return;
                  if (stage === "trail") startTrail();
                  else if (stage === "living") void openCommunityMap();
                  else if (stage === "route" && planning) createRoute();
                  else go(stage);
                }}>
                <span aria-hidden="true">{String(i + 1).padStart(2, "0")}</span><b className="journey-step-label">{label}<small>{description}</small></b>
              </button>
            ))}
          </nav>
  );
  return (
    <TrailContext.Provider value={active}><div className="app-shell" style={mapInkStyle} data-active-trail={active.id} data-walk={walkKey(active)}>
      <header className="site-header">
        <button
          className="wordmark"
          onClick={() => go("library")}
          aria-label="TrailScape home"
        >
          <Mark />
          <span>
            TrailScape<span className="wordmark-dot">.</span>
          </span>
        </button>
        <nav aria-label="Main navigation">
          <button
            className={view === "library" ? "nav-active" : ""}
            onClick={() => go("library")}
          >
            Landscapes
          </button>
          <button className={view === "living" ? "nav-active" : ""} aria-current={view === "living" ? "page" : undefined}
            onClick={() => void openCommunityMap()}>Hiker notes</button>
          <button onClick={() => setModal("account")}>Journeys</button>
          <button className={view === "photos" ? "nav-active" : ""} onClick={openPhotoWalk}>Photo walks</button>
          <button onClick={() => setModal("about")}>About</button>
        </nav>
        <button className="account-button" onClick={() => setModal("account")}>
          {session.status === "loading" ? "Connecting…" : session.user ? session.user.displayName : "Sign in"}
          <ArrowUpRight size={14} />
        </button>
      </header>
      {view !== "photos" && <div className="platform-workspace-bar">
        <div className="journey-mode-switch" role="group" aria-label="Journey mode">
          <button aria-pressed={!practice} onClick={() => void changeMode(false)}>Field journey</button>
          <button aria-pressed={practice} onClick={() => void changeMode(true)}>Practice mode</button>
        </div>
        {resumeView && (view === "library" || view === "overview") &&
          <button className="resume-existing-walk" onClick={() => go(resumeView)}>
            {complete ? <BookOpen size={15}/> : <Route size={15}/>}
            {complete ? "Open field journal" : saved.onTrailMode ? "Resume walk" : "Open prepared walk"}
          </button>}
        <PlatformStatus status={journey.status} error={journey.error} onRetry={journey.retry} onResolveConflict={journey.resolveConflict} updatedAt={journey.updatedAt} />
      </div>}
      {view === "photos" ? (
        <div className="photo-atlas">
          <div className="photo-route-picker">
            <label htmlFor="photo-walk-choice">Trail</label>
            <select id="photo-walk-choice" value={photoWalk} onChange={e=>setPhotoRoute(e.target.value)}>
              {(["yosemite","joshua"] as const).map(park=>(
                <optgroup key={park} label={park === "yosemite" ? "Yosemite" : "Joshua Tree"}>
                  {walksInPark(park).map(walk=><option key={walkKey(walk)} value={walkKey(walk)}>{walk.geography.mappedRouteInfo.name}</option>)}
                </optgroup>
              ))}
            </select>
          </div>
          <Suspense fallback={<p role="status">Opening photo walks…</p>}>
            <PhotoWorlds key={photoWalk} trailId={photoWalk} onBack={() => go(photoReturn)}/>
          </Suspense>
        </div>
      ) : view === "paper" ? (
        <Suspense fallback={<main className="paper-workspace" role="status">Opening your field guide…</main>}>
          <PaperGuide plan={plan} onBack={() => go(paperReturn)} unlockedStoryIds={practice ? [] : saved.unlockedDiscoveries}/>
        </Suspense>
      ) : view === "compare" ? (
        <CompareTrails choices={compared.map(id => trails.find(t=>t.id===id)!)} onBack={() => {setComparisonMode(true);go("library");}} onExplore={chooseTile}/>
      ) : view === "library" ? (
        <main className="library">
          <AtlasCover onExplore={id => void openTrail(id)} />
          <section className="atlas-section" id="landscapes">
            <div className="section-toolbar">
              <div className="section-heading">

                <h2>Landscape library</h2>
                <span className="count-badge" aria-live="polite">{displayedTrails.length}</span>
              </div>
              <div className="comparison-tools">
                {comparisonMode ? <>
                  <div aria-live="polite"><strong>Choose 2–3 landscapes</strong><span>{compared.length ? compared.map(id=>trails.find(t=>t.id===id)!.name).join(" · ") : ""}</span></div>
                  <button className="button-secondary" onClick={()=>{setComparisonMode(false);setCompared([]);}}>Cancel</button>
                  <button className="button-primary" disabled={compared.length<2} onClick={()=>go("compare")}>Compare {compared.length} {compared.length === 1 ? "landscape" : "landscapes"}</button>
                </> : <button className="button-secondary" onClick={()=>setComparisonMode(true)}><Columns3 size={17}/> Compare landscapes in 3D</button>}
              </div>
              <div
                className="collection-filters"
                aria-label="Filter landscapes"
              >
                {[
                  "All landscapes",
                  "California",
                  "Forests & valleys",
                  "Desert & canyon",
                  "Coastlines",
                ].map((f) => (
                  <button
                    key={f}
                    className={filter === f ? "selected" : ""}
                    aria-pressed={filter === f}
                    onClick={() => setFilter(f)}
                  >
                    {f}
                  </button>
                ))}
              </div>
            </div>
            <div className="atlas-grid">
              {displayedTrails.map((t) => (
                <TrailTile
                  key={t.id}
                  trail={t}
                  index={trails.indexOf(t)}
                  previewOpen={modal === "coming"}
                  comparing={comparisonMode} selected={compared.includes(t.id)}
                  disabled={comparisonMode && compared.length===3 && !compared.includes(t.id)}
                  onSelect={() => comparisonMode ? toggleCompare(t) : chooseTile(t)}
                />
              ))}
            </div>
          </section>
        </main>
      ) : (
        <main data-view={view} className={`explore-page ${view === "trail" ? "on-trail" : ""}`}>
          <div className="explore-context">
          <div className="explore-topbar">
            <button className="back-link" onClick={() => go("library")}>
              <ArrowLeft size={15} /> All landscapes
            </button>
          </div>
          <div
            className="active-trail-switcher"
            role="group"
            aria-label="California trails"
          >
            <span>California</span>
            {(["yosemite", "joshua"] as ActiveTrailId[]).map((id) => (
              <button
                key={id}
                aria-pressed={active.id === id}
                onClick={() => openTrail(id)}
              >
                {id === "yosemite"
                  ? "Yosemite Valley"
                  : "Joshua Tree"}
                {active.id === id && <Check size={11} />}
              </button>
            ))}
          </div>
          </div>
          {view !== "overview" && stageNavigation}
          {view === "overview" ? (
            <header className="explore-heading landscape-opening">
              <LandscapeOpening park={active.id} title={<h1>{active.name}</h1>}/>
            </header>
          ) : <div className="explore-heading">
            <div>
              <h1>
                {view === "complete"
                  ? `Your ${active.shortName} field journal`
                  : view === "living" ? `${active.shortName} living map` : isGeographic
                    ? mappedRouteInfo.name
                    : active.name}
              </h1>
            </div>
          </div>}
          {view === "trail" && selectedDiscovery === null && <button type="button" className="text-link discover-action-jump" onClick={() => {
            const target = practice && !needsStory
              ? mapStage.current?.querySelector<HTMLElement>(".practice-walk-controls") ?? storyAction.current
              : storyAction.current;
            target?.focus({preventScroll:true});
            target?.scrollIntoView?.({block:"nearest"});
          }}>
            <BookOpen size={16}/>{needsStory ? "Read your unlocked stories" : practice ? "Practice walk controls" : nextStory ? `Unlock a story at ${nextStory.title}` : "Finish your walk"}<ChevronRight size={15}/>
          </button>}
          {view === "route" && <a className="prepare-jump" href="#prepare-actions" onClick={event => {
            const actions = document.getElementById("prepare-actions");
            if (actions) {
              event.preventDefault();
              actions.scrollIntoView({block:"start"});
              actions.querySelector("button")?.focus({preventScroll:true});
            }
          }}><MapPin size={15} aria-hidden="true"/><span>Start at {mappedRouteInfo.trailhead}</span><strong>Walk options</strong><ChevronRight size={15} aria-hidden="true"/></a>}
          <div className="exploration-workspace">
            {view !== "overview" && <aside className="trail-panel" key={view}>
              {view === "resume" && <p role="status">Loading your saved field journey…</p>}
              {view === "customize" && (
                <>
                  <h2>Plan your walk</h2>
                  <PlannerPreferences
                    preferences={preferences}
                    places={listParkPlaces(active.id)}
                    disabled={!journey.canEdit}
                    onChange={choosePreferences}
                  />
                  <WalkingEffortPicker
                    value={preferences.difficulty}
                    disabled={!journey.canEdit}
                    showTrailFacts={Boolean(!hasCustomCriteria || personalMatch.walk || manualWalk)}
                    onChange={difficulty => choosePreferences(previous => ({ ...previous, difficulty }))}
                  />
                  <section className="personal-preview walk-match" aria-label="Your matched walk">
                    {!hasRouteConstraints(preferences) && <>
                      <label htmlFor="walk-choice">Walking route</label>
                      <select id="walk-choice" value={manualWalk ?? ""} onChange={e => {
                        setManualWalk(e.target.value || null);
                        setComparedWalk(null);
                        setDraft({...preferences, tailored: !e.target.value, acceptedSubstitution:undefined});
                        setSelectedMoment(null); setSelectedDiscovery(null); setSelectedSegment(null);
                      }}>
                        <option value="">Build from my preferences</option>
                        <optgroup label="Choose a full trail">
                          {walksInPark(active.id).map(walk=><option key={walkKey(walk)} value={walkKey(walk)}>{walk.geography.mappedRouteInfo.name}</option>)}
                        </optgroup>
                      </select>
                    </>}
                    {hasCustomCriteria && !personalMatch.walk && !manualWalk ? (
                      <div className="planner-conflict" role="status">
                        <h3>No walk fits these choices</h3>
                        {personalMatch.issues.map(issue => <p key={issue}>{issue}</p>)}
                      </div>
                    ) : <div aria-live="polite" aria-atomic="true" className="walk-match-facts">
                      <strong>{mappedRouteInfo.name}</strong>
                      <span><Route size={16}/> {(mappedLengthMeters / 1609.344).toFixed(2)} mi round trip</span>
                      <span><Clock size={16}/> About {plan.totalMinutes} min including stops</span>
                      <small>{plan.walkingMinutes} min walking · {plan.pauseBudget} min at stops</small>
                      {(preferences.routeShape && preferences.routeShape !== "any-shape" || preferences.stopStyle && preferences.stopStyle !== "balanced") &&
                        <small>{walkDirection(active)} · {plan.stops.length} planned {plan.stops.length === 1 ? "stop" : "stops"}</small>}
                      <span>{mappedRouteInfo.difficulty} · {mappedRouteInfo.elevationGainFeet} ft climb</span>
                      {Boolean(preferences.mustSee?.length) && <p className="planner-includes">
                        <b>Includes </b>{active.checkpoints.filter(stop => preferences.mustSee?.includes(stop.id)).map(stop => stop.title).join(" · ")}
                      </p>}
                      {plan.fitNotes.map(note=><small key={note}>{note}</small>)}
                      {hasCustomCriteria && !manualWalk && <button type="button" className="planner-map-shortcut" onClick={() => mapStage.current?.scrollIntoView({block: "start"})}>
                        <Map size={15} aria-hidden="true"/> Show on map
                      </button>}
                    </div>}
                  </section>
                  {hasCustomCriteria && personalMatch.walk && !manualWalk && <WalkComparison
                    walks={personalMatch.options} selected={active} preferences={preferences}
                    onSelect={chooseComparedWalk} disabled={!journey.canEdit}/>}
                  <Button onClick={() => createRoute()} disabled={!journey.canEdit || (hasCustomCriteria && !personalMatch.walk && !manualWalk)}>
                    Use this route <ArrowRight size={16} />
                  </Button>
                </>
              )}
              {view === "route" && (
                <>
                  <h2 className="walk-name">Your walk</h2>
                  <p className="prepare-trailhead"><MapPin size={17} aria-hidden="true"/><span>Start at <strong>{mappedRouteInfo.trailhead}</strong></span></p>
                  <div className="route-stats">
                    <div><span>DISTANCE</span><strong>{displayWalkMiles(active)} <small>mi</small></strong></div>
                    <div><span>WITH STOPS</span><strong>~{plan.totalMinutes} <small>min</small></strong></div>
                    <div><span>EFFORT</span><strong>{mappedRouteInfo.parkRating ?? plan.difficulty}</strong></div>
                  </div>
                  <div className="route-primary-actions" id="prepare-actions">
                    <Button onClick={startTrail}>Start this walk <Navigation size={15}/></Button>
                    <Button secondary onClick={showPaper}>Take This Map With You <Printer size={15}/></Button>
                    {!practice && <Button secondary onClick={() => void simulateTrail()}>Simulate on trail <Play size={15}/></Button>}
                    <button type="button" className="text-link practice-3d-entry" onClick={() => simulateTrail(true)}><Mountain size={16}/> Simulate in 3D</button>
                    <div className="prepare-tools">
                      <button className="text-link" onClick={preview}><Play size={14}/> Preview walk</button>
                      <button className="text-link" onClick={() => go("customize")}><SlidersHorizontal size={14}/> Edit preferences</button>
                    </div>
                  </div>
                  <PrepareFold title="Stops along the way" hint={plan.interests.join(" · ")}
                    icon={<PlaceEmblem moment={plan.stops[0] ?? plan.moments[0]}/>}>
                    <AlongList plan={plan} onSelect={index => showMomentOnMap(index, true)} onTerrain={modelPreview ? undefined : viewTerrain}/>
                    <div className="route-discoveries">
                      <div className="discovery-dots">
                        {checkpoints.map((c, i) => (
                          <button
                            key={c.id}
                            onClick={() => selectCheckpoint(i)}
                            aria-label={`Community notes: ${c.title}`}
                            className={
                              saved.unlockedDiscoveries.includes(c.id)
                                ? "found"
                                : ""
                            }
                          >
                            {saved.unlockedDiscoveries.includes(c.id) ? (
                              <Check size={10} />
                            ) : (
                              <MessageSquare size={10} />
                            )}
                          </button>
                        ))}
                      </div>
                      <p>
                        <strong>Notes at {checkpoints.length} stops</strong>
                        <br />
                        Read hikers’ observations.
                      </p>
                    </div>
                  </PrepareFold>
                  <WalkStoryReading walk={sourceWalkKey(active)} stops={checkpoints}
                    onSelect={index => { openStory(index); mapStage.current?.scrollIntoView?.({block:"nearest"}); }}/>
                  <PrepareFold title="Directions & trail details" hint={walkDirection(active)} icon={<Route size={21}/>}>
                    <p className="panel-description compact">{active.routeDescription}</p>
                    <p className="route-footing">{active.footing ?? profiles[active.id].footing}</p>
                    <PlanSummary plan={plan}/>
                    <p className="prepare-walking-time">Walking time · {mappedRouteInfo.durationLabel}</p>
                    <RoutePlan selected={selectedSegment} onSelect={i => {
                      setSelectedDiscovery(null); setSelectedMoment(null);
                      setSelectedSegment(i === selectedSegment ? null : i);
                    }}/>
                  </PrepareFold>
                  {!saved.routeSaved && <Button secondary disabled={!journey.canEdit} onClick={() => { if (!practice && !session.user) setModal("account"); else setSaved((state) => ({...state, routeSaved:true})); }}>Save this route <Bookmark size={14} /></Button>}

                </>
              )}
              {view === "simulation" && (
                <>
                  <h2>Route preview</h2>
                  <div className="simulation-time">
                    <strong>
                      {Math.round(simulationProgress * 100)}
                      <span>%</span>
                    </strong>
                    <span>
                      ~
                      {Math.round(
                        simulationProgress * mappedRouteInfo.walkingMinutes,
                      )}{" "}
                      min
                      <br />
                      of {mappedRouteInfo.durationLabel}
                    </span>
                  </div>
                  <div className="progress-track">
                    <span style={{ width: `${simulationProgress * 100}%` }} />
                  </div>
                  <input
                    aria-label="Journey preview progress"
                    className="simulation-slider"
                    type="range"
                    min="0"
                    max="100"
                    step=".5"
                    value={simulationProgress * 100}
                    onChange={(e) => {
                      setPlaying(false);
                      setSimulationProgress(Number(e.target.value) / 100);
                    }}
                  />
                  <div className="simulation-controls">
                    <button
                      className="round-play"
                      onClick={() => setPlaying((p) => !p)}
                      aria-label={
                        playing ? "Pause simulation" : "Resume simulation"
                      }
                    >
                      {playing ? <Pause size={17} /> : <Play size={17} />}
                    </button>
                    <span>
                      {playing
                        ? "Playing"
                        : "Paused"}
                    </span>
                    <button
                      className="speed"
                      aria-label="Change preview speed"
                      onClick={() => setSpeed((s) => (s === 1 ? 2 : 1))}
                    >
                      {speed}×
                    </button>
                  </div>
                  <button
                    className="text-link"
                    onClick={() => {
                      setSimulationProgress(1);
                      setPlaying(false);
                      setView("ready");
                    }}
                  >
                    Finish preview <ArrowRight size={14} />
                  </button>
                  {!practice && <Button secondary onClick={() => void simulateTrail()}>Simulate on trail <Play size={15} /></Button>}
                  <PrepareFold title="Stops along the way" hint={`Next · ${checkpoints[simulationCheckpoint].title}`}
                    icon={<PlaceEmblem moment={plan.moments[simulationCheckpoint]}/>}>
                    <div className="discovery-ahead">
                      <Lock size={19} aria-hidden="true"/>
                      <div><p className="eyebrow">DISCOVERY AHEAD · 0{simulationCheckpoint + 1}</p>
                        <p>{discoveryClue(checkpoints[simulationCheckpoint])}</p>
                        <small>Check in to open this story.</small>
                      </div>
                    </div>
                    <AlongList plan={plan} onSelect={index => showMomentOnMap(index, true)} onTerrain={modelPreview ? undefined : viewTerrain}/>
                  </PrepareFold>
                  <button
                    className="text-link muted"
                    onClick={() => go("route")}
                  >
                    Back to route
                  </button>
                </>
              )}
              {view === "ready" && (
                <>
                  <span className="ready-icon">
                    <Compass size={32} strokeWidth={1.1} />
                  </span>
                  <h2>Ready to walk?</h2>
                  <p className="panel-description">{checkpoints.length} discovery stops</p>
                  <Button onClick={startTrail}>
                    Start this walk <ArrowRight size={16} />
                  </Button>
                  <Button secondary onClick={showPaper}><Printer size={15}/> Take This Map With You</Button>
                  {!practice && <Button secondary onClick={() => void simulateTrail()}>Simulate on trail <Play size={15} /></Button>}
                  <Button secondary onClick={() => go("route")}>
                    Review route <Route size={15} />
                  </Button>
                  <p className="panel-footnote">
                    {practice ? "Practice check-ins stay on this device." : "Use your location to check in at stops."}
                  </p>
                </>
              )}
              {view === "trail" && (
                <>
                  <div className="trail-progress">
                    <strong>{saved.unlockedDiscoveries.length}<span>/{checkpoints.length}</span></strong>
                    <p>PLACE STORIES<br/>UNLOCKED</p>
                  </div>
                  <div className="progress-track">
                    <span style={{width:`${saved.unlockedDiscoveries.length / checkpoints.length * 100}%`}}/>
                  </div>
                  <section ref={storyAction} className="discover-action" tabIndex={-1} aria-labelledby="current-story-stop">
                    <p className="eyebrow next-up">{arrivedMoment ? "Paused at your stop" : needsStory ? "Unlocked story" : nextStory ? "Next story stop" : "Finish your walk"}</p>
                    <h2 id="current-story-stop">{arrivedMoment?.place ?? (needsStory ? checkpoints[firstUncollected].title : nextStory?.title ?? "Return to the trailhead")}</h2>
                    {needsStory && !arrivedMoment && <Button onClick={() => openStory(firstUncollected)}>Read and collect this story <BookOpen size={16}/></Button>}
                    {practice ? (
                      <div className="prototype-control">
                        {arrivedMoment ? <Button onClick={() => explorePracticeStop(arrivedMoment.index)}>Read this stop’s story <BookOpen size={16}/></Button> : <Button onClick={() => {
                          const controls = mapStage.current?.querySelector<HTMLElement>(".practice-walk-controls");
                          controls?.focus({preventScroll:true});
                          controls?.scrollIntoView?.({block:"nearest"});
                        }}>See walker on map <Navigation size={15}/></Button>}
                        {nextCheckpoint >= 0 && <button type="button" className="text-link" onClick={arrive}>{arrivedMoment ? "Skip to next stop" : "Simulate arrival"} <MapPin size={15}/></button>}
                        {saved.unlockedDiscoveries.length > 0 && <Button secondary onClick={restartSimulation}>Restart simulation <RotateCcw size={15} /></Button>}
                      </div>
                    ) : !needsStory && (
                      <LocationPanel trail={active} checkpointId={nextStory?.id ?? "finish"}
                        location={location} onCheckIn={() => void deviceCheckIn()} busy={checkingIn}
                        disabled={!session.user || !journey.canEdit} error={journey.error || undefined}/>
                    )}
                    {practice && nextCheckpoint < 0 && (
                      <Button
                        onClick={finishPracticeWalk}
                        disabled={!allCollected}
                      >
                        Simulate return <ArrowRight size={14} />
                      </Button>
                    )}
                  </section>
                  {storyClueStop && <details key={storyClueStop.id} className="on-trail-itinerary story-stop-detail">
                    <summary>Story clue <ChevronRight size={15}/></summary>
                    <p>{stopStoryLead(storyClueStop.id)?.question ?? discoveryClue(storyClueStop)}</p>
                  </details>}
                  <details className="on-trail-itinerary story-stop-detail">
                    <summary>Directions &amp; planned stops <ChevronRight size={15}/></summary>
                    <p>{(itinerary[storyTarget] ?? itinerary[itinerary.length - 1]).instruction}</p>
                    {practice && <p>{nextDistance.toFixed(2)} mi from the last check-in.</p>}
                    <AlongList plan={plan} onSelect={index => showMomentOnMap(index, true)}/>
                    <RoutePlan compact selected={selectedSegment} onSelect={setSelectedSegment}/>
                  </details>
                  {saved.unlockedDiscoveries.length > 0 && <details className="on-trail-itinerary story-stop-detail">
                    <summary>Unlocked stories · {saved.unlockedDiscoveries.length} <ChevronRight size={15}/></summary>
                    <ul className="discover-story-list">
                      {checkpoints.map((stop,index) => saved.unlockedDiscoveries.includes(stop.id) && <li key={stop.id}>
                        <button type="button" className="text-link" onClick={() => openStory(index)}>
                          {stop.title}{saved.collectedFragments.includes(stop.id) ? <Check size={15} aria-label="Collected"/> : <BookOpen size={15}/>}
                        </button>
                      </li>)}
                    </ul>
                  </details>}
                  {!practice && <button type="button" className="text-link discover-practice-link" onClick={() => void simulateTrail()}>
                    Simulate on trail <Play size={15}/>
                  </button>}
                </>
              )}
              {view === "living" && <LivingMapPlaces plan={plan} selectedIndex={selectedDiscovery} practice={practice}
                onPlace={selectCheckpoint} onCollection={saved.unlockedDiscoveries.length || saved.reflection ? () => go("complete") : undefined}/>}
              {view === "complete" && (
                <>
                  <h2>{complete ? "Walk complete" : "Your discoveries"}</h2>
                  <div className="completion-count">
                    <strong>
                      {saved.collectedFragments.length}
                      <span>/{checkpoints.length}</span>
                    </strong>
                    <span>
                      FRAGMENTS COLLECTED
                    </span>
                  </div>
                  {saved.unlockedDiscoveries.length > 0 && <WalkStoryReading walk={sourceWalkKey(active)} after/>}
                  <div className="fragment-list">
                    {checkpoints.map((c, i) => {
                      const Icon = iconMap[c.icon],
                        collected = saved.collectedFragments.includes(c.id),
                        unlocked = saved.unlockedDiscoveries.includes(c.id);
                      return (
                        <button key={c.id} onClick={() => openStory(i)}
                          aria-label={unlocked ? c.title : `Discovery 0${i + 1}`}
                          aria-description={collected ? "Collected" : unlocked ? "Story unlocked" : "Story locked"}>
                          <Icon size={16} />
                          <span>
                            {unlocked ? c.title : `Discovery 0${i + 1}`}
                            {unlocked && !practice && <small className="fragment-headline">{stopStoryLead(c.id)?.title}</small>}
                          </span>
                          {collected ? <Check size={14} aria-hidden="true" /> : unlocked ? <BookOpen size={14} aria-hidden="true" /> : <Lock size={12} aria-hidden="true" />}
                        </button>
                      );
                    })}
                  </div>
                  <p className="notes-count">
                    <MessageSquare size={13} />
                    {practice ? `${saved.userContributions.length} private practice observations` : "Your journal is private."}
                  </p>
                  <Button onClick={() => setModal("reflection")}>
                    Reflect on this trail <BookOpen size={15} />
                  </Button>
                  <Button secondary onClick={() => go("living")}><MessageSquare size={15}/> Read hiker notes</Button>
                  {practice && <Button secondary onClick={restartSimulation}>Restart simulation <RotateCcw size={15} /></Button>}
                  <button
                    className="text-link centered"
                    onClick={() => go("library")}
                  >
                    Explore another landscape
                  </button>
                  {saved.reflection && (
                    <blockquote className="saved-reflection">
                      “{saved.reflection}”
                    </blockquote>
                  )}
                </>
              )}
            </aside>}
            <section
              ref={mapStage}
              role={mapExpanded ? "dialog" : undefined}
              aria-modal={mapExpanded ? true : undefined}
              data-practice-terrain={showTerrainWalk || undefined}
              data-trail-level={onFoot || undefined}
              className={`landscape-stage ${useGeographicStage ? "geographic-stage" : "terrain-stage"} ${mapExpanded ? "is-map-expanded" : ""}`}
              aria-label={
                noMatch ? "Route preview awaiting compatible preferences" : useGeographicStage
                  ? `Actual ${mappedRouteInfo.name} geographic trail map`
                  : `Interactive 3D ${active.name}`
              }
            >
              {noMatch ? <div className="planner-map-empty">
                <Map size={36} aria-hidden="true" /><h3>Your route preview</h3>
                <p>Change a limit or remove a must-see stop.</p>
              </div> : useGeographicStage ? (
                <>
                <GeographicMap
                  key={walkKey(active)}
                  expanded={mapExpanded}
                  onExpand={() => setMapExpanded(value => !value)}
                  route={geographicRoute}
                  checkpoints={geographicCheckpoints}
                  progress={
                    view === "simulation" || view === "ready"
                      ? simulationProgress
                      : view === "trail" || view === "complete"
                        ? practice ? (practiceOnTrail ? walker.position : actualProgress) : undefined
                        : undefined
                  }
                  devicePosition={!practice && view === "trail" ? location.position : null}
                  locationMode={!practice && view === "trail" ? "device" : "practice"}
                  playing={practiceOnTrail ? walker.playing : view === "simulation" && playing}
                  unlocked={isJourneyWalk ? saved.unlockedDiscoveries : []}
                  selectedCheckpoint={selectedDiscovery ?? selectedMoment}
                  moments={planning || view === "route" || view === "simulation" || view === "ready" || view === "trail" ? plan.moments : undefined}
                  onMoment={openMoment}
                  onStory={view === "trail" || view === "complete" ? openStory : undefined}
                  selectedSegment={selectedSegment}
                  sections={routeSections}
                  onCheckpoint={selectCheckpoint}
                  onSegment={(i) => {
                    setSelectedDiscovery(null); setSelectedMoment(null);
                    setSelectedSegment(i);
                  }}
                  mode={
                    view === "simulation"
                      ? "simulation"
                      : view === "trail"
                        ? "trail"
                        : view === "complete"
                          ? "complete"
                          : "route"
                  }
                />
                {view !== "living" && !practiceOnTrail && <MapRouteSummary selectedSegment={selectedSegment} onSegment={(index) => { setSelectedDiscovery(null); setSelectedMoment(null); setSelectedSegment(index); }}
                  onPaper={["route","simulation","ready"].includes(view) ? showPaper : undefined}
                  onPrimary={planning ? createRoute : view === "trail" || view === "complete" ? () => openStory(Math.max(0,nextCheckpoint)) : startTrail}
                  onSimulate={!planning && !practice && view !== "trail" && view !== "complete" ? () => void simulateTrail() : undefined}
                  primaryLabel={planning ? "Use this walk" : view === "trail" || view === "complete" ? "View place story" : practice ? "Try this trail" : "Start trail"} />}
                </>
              ) : (
                <>
                  {showTerrainWalk ? <div className="terrain-toolbar practice-camera-toolbar" inert={immersive} aria-hidden={immersive || undefined}>
                    <div className="terrain-mode-tabs" role="group" aria-label="Practice camera">
                      {practiceCameras.map(({mode,label,icon:Icon}) => {
                        const selected = mode === (onFoot ? "foot" : followHiker ? "follow" : "free");
                        return <button key={mode} type="button" aria-pressed={selected}
                          onClick={() => changeCamera(mode)}><Icon size={15}/>{label}</button>;
                      })}
                    </div>
                    <button type="button" className="terrain-expand" onClick={() => setMapExpanded(value => !value)}
                      aria-label={mapExpanded ? "Exit expanded map" : "Expand terrain"}>{mapExpanded ? <Minimize2 size={17}/> : <Maximize2 size={17}/>}</button>
                  </div> : <TerrainToolbar topographic={topographic} labels={showLabels} community={communityPins} expanded={mapExpanded}
                    trace={overviewTrace} onTrace={view === "overview" ? setOverviewTrace : undefined}
                    onMode={setTopographic} onLabels={() => setShowLabels(value => !value)}
                    onCommunity={show => {setCommunityPins(show); setSelectedMoment(null); setSelectedDiscovery(null);}}
                    onExpand={() => setMapExpanded(value => !value)} />}
                  {!showTerrainWalk && view !== "overview" && <div className="terrain-lens">
                    <button onClick={() => {setCommunityPins(false); openMoment(plan.stops[0]?.index ?? 0);}}>Along the Way</button>
                    {modelPreview && view !== "route" && <button onClick={() => simulateTrail(true)}><Mountain size={14}/> Simulate in 3D</button>}
                    {modelPreview && <button onClick={viewTerrain}><Map size={14}/> Geographic map</button>}
                  </div>}
                  <div className="registered-terrain-view" inert={immersive} aria-hidden={immersive || undefined} tabIndex={onFoot && !immersive ? -1 : undefined}><TerrainScene
                    kind={active.id}
                    walk={{ plan, simulation:showTerrainWalk ? {
                      playing:walker.playing, follow:followHiker, arrived:pausedStop,
                      trailLevel:onFoot, lookResetKey:resetKey,
                      onOrbit:() => setFollowHiker(false), onStory:explorePracticeStop,
                    } : undefined,
                      onEncounter:openEncounter ? (park, stop, species) => {if (practiceOnTrail) walker.pause(); openEncounter(park, stop, species);} : undefined, landscapeOnly:view === "overview", showTrace:view !== "overview" || overviewTrace, community:showTerrainWalk ? false : communityPins, selected:selectedDiscovery ?? selectedMoment,
                      onPlace:communityPins ? selectCheckpoint : openMoment }}
                    showCheckpoints={false}
                    showRoute={false}
                    draw={routeDraw}
                    unlocked={saved.unlockedDiscoveries}
                    progress={
                      view === "simulation" || view === "ready"
                        ? simulationProgress
                        : view === "trail"
                          ? practiceOnTrail ? walker.position : actualProgress
                          : undefined
                    }
                    playing={false}
                    mode={view === "trail" ? "trail" : "overview"}
                    selectedSegment={selectedSegment}
                    onSegment={(i) => {
                      setSelectedDiscovery(null); setSelectedMoment(null);
                      setSelectedSegment(i);
                    }}
                    onCheckpoint={selectCheckpoint}
                    resetKey={resetKey}
                    zoom={zoom}
                    labels={showLabels}
                    topographic={showTerrainWalk ? false : topographic}
                    selectedCheckpoint={selectedDiscovery}
                  /></div>
                  {(showStopPlace || immersive) && arrivedMoment && <TrailLevelStop key={arrivedMoment.id} moment={arrivedMoment}
                    scene={scene} immersive={immersive} reading={!showStopPlace}
                    onExitExpanded={mapExpanded ? () => setMapExpanded(false) : undefined}
                    onEnter={() => setPanoramaStop(arrivedMoment.id)}
                    onDismiss={() => {setPanoramaStop(null); setPlaceDismissed(true);}}
                    onStory={() => {if (!immersive) setPlaceDismissed(true); explorePracticeStop(arrivedMoment.index);}}/>}
                  {onFoot ? !showStopPlace && selectedDiscovery === null && selectedMoment === null &&
                    <button className="trail-face-forward" type="button" onClick={() => {setResetKey(value => value + 1); focusTrail();}}><Compass size={16}/>Face trail</button> : <div className="map-controls">
                    <button
                      className="icon-button"
                      onClick={() => setZoom((z) => Math.min(1.65, z + 0.15))}
                      aria-label="Zoom in"
                    >
                      <Plus size={17} />
                    </button>
                    <button
                      className="icon-button"
                      onClick={() => setZoom((z) => Math.max(0.7, z - 0.15))}
                      aria-label="Zoom out"
                    >
                      <Minus size={17} />
                    </button>
                    <span />
                    <button
                      className="icon-button"
                      onClick={() => {
                        setZoom(1);
                        setResetKey((k) => k + 1);
                      }}
                      aria-label="Reset map view"
                    >
                      <RotateCcw size={16} />
                    </button>
                  </div>}
                  <div className="terrain-credits" inert={immersive} aria-hidden={immersive || undefined}>
                    <span className="terrain-gesture"><Move size={13}/>{topographic ? "North up" : "Drag to rotate"}</span>
                    <div className="walk-map-sources">
                      {!topographic && <a href="https://imagery.nationalmap.gov/arcgis/rest/services/USGSNAIPImagery/ImageServer" target="_blank" rel="noreferrer">USDA NAIP</a>}
                      <a href="https://www.usgs.gov/3d-elevation-program" target="_blank" rel="noreferrer">USGS 3DEP</a>
                      {!active.walkId && view !== "overview" && <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">© OSM</a>}
                    </div>
                  </div>
                </>
              )}
              {practiceOnTrail && <PracticeWalk walker={walker} terrain={terrainPractice} trailLevel={onFoot}
                showPlace={onFoot && arrivedMoment && placeDismissed ? () => setPlaceDismissed(false) : undefined}
                onChangeView={() => {onTerrainPractice(!terrainPractice); setTrailLevel(false); setPanoramaStop(null); setFollowHiker(true); setModelPreview(false);}}
                onWalk={() => {if (!walker.playing) setPausedStop(null); walker.toggle();}}
                destination={nextStory?.title ?? "Trailhead"} totalMeters={mappedLengthMeters} blocked={practiceBlocked || Boolean(showStopPlace)}
                arrival={arrivedMoment ? {
                  name:arrivedMoment.place, collected:saved.collectedFragments.includes(arrivedMoment.id), interest:arrivedMoment.observations.map(cue => cue.interest).join(" · ") || arrivedMoment.kind,
                  explore:() => explorePracticeStop(arrivedMoment.index),
                } : undefined}
                onReadRemaining={needsStory && (!onFoot || (walker.position === 1 && !showStopPlace)) ? () => openStory(firstUncollected) : undefined}/>}
              {selectedMoment !== null && <MomentCard
                onPlanAround={view === "overview" ? () => planAroundPlace(selectedMoment) : undefined}
                moment={plan.moments[selectedMoment]}
                sequence={browsingPlannedStops && plan.stops.length ? plan.stops : plan.moments}
                onSelect={index => openMoment(index, browsingPlannedStops)}
                unlocked={isJourneyWalk && saved.unlockedDiscoveries.includes(plan.moments[selectedMoment].id)}
                onClose={() => setSelectedMoment(null)}
                onNotes={() => selectCheckpoint(selectedMoment)}
                onStory={() => openStory(selectedMoment)}
              />}
              {currentDiscovery && placeLayer === "community" && (
                <CommunityPanel
                  startWithPublicNotes={view === "living"}
                  key={currentDiscovery.id}
                  index={selectedDiscovery!}
                  notes={feed.notes}
                  practiceNotes={practice ? [
                    ...saved.userContributions.filter((n) => isJourneyWalk && n.checkpointId === currentDiscovery.id),
                    ...currentDiscovery.peerNotes.map((n) => ({...n, verifiedLocation:false})),
                  ] : []}
                  practice={practice}
                  status={feed.status}
                  error={feed.error}
                  hasMore={feed.hasMore}
                  onRefresh={() => void feed.refresh()}
                  onLoadMore={() => void feed.loadMore()}
                  onRemove={feed.remove}
                  onReport={feed.report}
                  signedIn={!!session.user}
                  unlocked={isUnlocked}
                  onClose={closeDiscovery}
                  onPlace={selectCheckpoint}
                  onGuide={() => setPlaceLayer("guide")}
                  onContribute={() => {
                    setPlaceLayer("guide");
                    setDiscoveryStage("contribute");
                  }}
                  onContinue={closeDiscovery}
                  continueLabel={
                    complete && replayIndex === null
                      ? "View my journal"
                      : immersive ? "Back to 360° view" : onFoot ? "Back to trail view" : showTerrainWalk ? "Back to hiker"
                      : view === "trail"
                        ? "Continue walk"
                        : "Back to map"
                  }
                />
              )}
              {currentDiscovery && !isUnlocked && placeLayer === "guide" && (
                <div className="floating-card locked-card" ref={storyCard} onKeyDown={closeStoryWithEscape} tabIndex={-1} role="region" aria-label={`Story clue at ${currentDiscovery.title}`}>
                  <button
                    className="card-close"
                    aria-label="Close discovery"
                    onClick={closeDiscovery}
                  >
                    <X size={16} />
                  </button>
                  <PlaceTabs
                    layer="guide"
                    unlocked={false}
                    onLayer={setPlaceLayer}
                  />
                  <span className="locked-circle">
                    <Lock size={23} strokeWidth={1.2} />
                  </span>
                  <p className="eyebrow">DISCOVERY 0{selectedDiscovery! + 1}</p>
                  <h3>Story locked</h3>
                  <p className="field-story-title">{stopStoryLead(currentDiscovery.id)?.title}</p>
                  <p>{stopStoryLead(currentDiscovery.id)?.question ?? discoveryClue(currentDiscovery)}</p>
                  <div className="locked-message">
                    <MapPin size={13} /> {practice ? "Simulate arrival to read it." : "Check in here to read it."}
                  </div>
                </div>
              )}
              {currentDiscovery && isUnlocked && placeLayer === "guide" && (
                <div className="floating-card discovery-card" ref={storyCard} onKeyDown={closeStoryWithEscape} tabIndex={-1} role="region" aria-label={`Unlocked story at ${currentDiscovery.title}`}>
                  <button
                    className="card-close"
                    aria-label="Close discovery"
                    onClick={closeDiscovery}
                  >
                    <X size={16} />
                  </button>
                  <PlaceTabs
                    layer={discoveryStage === "contribute" ? "community" : "guide"}
                    unlocked={true}
                    onLayer={layer=>{setPlaceLayer(layer); if (layer === "guide" && discoveryStage === "contribute") setDiscoveryStage("notice");}}
                  />
                  {discoveryStage !== "contribute" && <div className="discovery-steps">
                    <span
                      className={discoveryStage === "notice" ? "active" : ""}
                    >
                      NOTICE
                    </span>
                    <i />
                    <span
                      className={discoveryStage === "learn" ? "active" : ""}
                    >
                      LEARN
                    </span>
                    <i />
                    <span
                      className={discoveryStage === "collected" ? "active" : ""}
                    >
                      COLLECT
                    </span>
                  </div>}
                  <p className="eyebrow green">
                    {discoveryStage === "notice"
                      ? "DISCOVERY UNLOCKED"
                      : discoveryStage === "contribute" ? (practice ? "PRIVATE PRACTICE NOTE" : "COMMUNITY NOTE") : currentDiscovery.category.toUpperCase()}{" "}
                    · 0{selectedDiscovery! + 1}
                  </p>
                  <h3>{currentDiscovery.title}</h3>
                  {discoveryStage === "notice" ? (
                    <>
                      <PlacePortrait index={selectedDiscovery!} />
                      <p className="notice-prompt">
                        {currentDiscovery.noticePrompt}
                      </p>
                      {showTerrainWalk && openEncounter && plan.moments[selectedDiscovery!]?.observations.map(({species, interest}) =>
                        species && <button type="button" key={interest} className="text-link practice-encounter" onClick={() => openEncounter(active.id, currentDiscovery.id, species.id)}>
                          {interest === "Birdsong" ? <Bird size={16}/> : <Leaf size={16}/>}
                          {interest === "Birdsong" ? "Hear" : "Look closer at"} {species.name}
                        </button>)}
                      <Button onClick={() => setDiscoveryStage("learn")}>
                        Reveal the story <BookOpen size={15} />
                      </Button>
                    </>
                  ) : discoveryStage === "learn" ? (
                    <>
                      <PlacePortrait index={selectedDiscovery!} />
                      <StopReading walkId={walkKey(active)} stopId={currentDiscovery.id}
                        practice={practice} sample={currentDiscovery.story}>
                      {saved.collectedFragments.includes(currentDiscovery.id) ? (
                        <Button secondary onClick={closeDiscovery}>Done reading <Check size={15} /></Button>
                      ) : (
                        <Button onClick={collect} disabled={!journey.canEdit}>
                          Collect the{" "}
                          {currentDiscovery.collectible.replace(" Fragment", "").toLowerCase()}{" "}
                          fragment <Leaf size={15} />
                        </Button>
                      )}
                      </StopReading>
                    </>
                  ) : discoveryStage === "contribute" ? (
                    <>
                      <div className="note-type-choices">
                        {(
                          [
                            "I noticed…",
                            "Trail update…",
                            "Don’t miss…",
                            "My reflection…",
                          ] as NoteType[]
                        ).map((t) => (
                          <button
                            key={t}
                            className={noteType === t ? "active" : ""}
                            onClick={() => setNoteType(t)}
                          >
                            {t}
                          </button>
                        ))}
                      </div>
                      <label className="sr-only" htmlFor="observation">
                        Your observation
                      </label>
                      <textarea
                        id="observation"
                        autoFocus
                        maxLength={240}
                        placeholder={practice ? "Try a private observation…" : "Leave something for the next hiker…"}
                        value={noteText}
                        onChange={(e) => setNoteText(e.target.value)}
                      />
                      <div className="note-input-meta">
                        <label className="photo-input">
                          <Camera size={14} />
                          {photoName ? "Photo added" : "Add a photo"}
                          <input
                            type="file"
                            accept="image/jpeg,image/png,image/webp"
                            onChange={(e) => {
                              const f = e.target.files?.[0];
                              setPhotoError("");
                              if (!f) return;
                              if (!["image/jpeg", "image/png", "image/webp"].includes(f.type)) { setPhotoError("Choose a JPEG, PNG, or WebP photo."); return; }
                              if (f.size > 3 * 1024 * 1024) {
                                setPhotoError("Choose a photo under 3 MB.");
                                return;
                              }
                              const reader = new FileReader();
                              reader.onload = () => {
                                const img = new Image();
                                img.onload = () => {
                                  const canvas =
                                    document.createElement("canvas");
                                  const factor = Math.min(
                                    1,
                                    600 / img.width,
                                    600 / img.height,
                                  );
                                  canvas.width = Math.round(img.width * factor);
                                  canvas.height = Math.round(
                                    img.height * factor,
                                  );
                                  canvas
                                    .getContext("2d")
                                    ?.drawImage(
                                      img,
                                      0,
                                      0,
                                      canvas.width,
                                      canvas.height,
                                    );
                                  setNotePhoto(
                                    canvas.toDataURL("image/jpeg", 0.65),
                                  );
                                  setPhotoName(f.name);
                                };
                                img.onerror = () => setPhotoError("This photo could not be read. Try another image.");
                                img.src = String(reader.result);
                              };
                              reader.onerror = () => setPhotoError("This photo could not be opened. Try again.");
                              reader.readAsDataURL(f);
                            }}
                          />
                        </label>
                        <span>{noteText.length}/240</span>
                      </div>
                      {notePhoto && (
                        <div className="photo-preview">
                          <img
                            src={notePhoto}
                            alt="Your attached observation"
                          />
                          <button
                            aria-label="Remove attached photo"
                            onClick={() => {
                              setNotePhoto(undefined);
                              setPhotoName("");
                            }}
                          >
                            <X size={13} />
                          </button>
                        </div>
                      )}
                      {photoError && (
                        <p className="input-error">{photoError}</p>
                      )}
                      {postError && <p className="input-error" role="alert">{postError}</p>}
                      <Button onClick={() => void submitNote()} disabled={!noteText.trim() || posting}>
                        {posting ? "Publishing…" : practice ? "Keep practice note" : "Publish community note"} <ArrowRight size={15} />
                      </Button>
                      <button
                        className="text-link centered"
                        onClick={() => {setDiscoveryStage("collected");setPlaceLayer("community");}}
                      >
                        Back to this place
                      </button>
                      <p className="panel-footnote">
                        {practice ? "Private to this device." : `Public under ${session.user?.displayName || "your profile name"}. Keep wildlife and sensitive locations private.`}
                      </p>
                    </>
                  ) : (
                    <>
                      <div className="fragment-collected">
                        {(() => {
                          const Icon = iconMap[currentDiscovery.icon];
                          return <Icon size={27} strokeWidth={1.2} />;
                        })()}
                        <div>
                          <span>COLLECTED</span>
                          <p>{currentDiscovery.collectible}</p>
                        </div>
                        <Check size={16} />
                      </div>
                      <button
                        className="open-community-link"
                        onClick={() => setPlaceLayer("community")}
                      >
                        <MessageSquare size={16} />
                        <span>
                          Community notes
                        </span>
                        <ArrowRight size={14} />
                      </button>
                      <Button
                        secondary
                        onClick={() => setDiscoveryStage("contribute")}
                      >
                        {practice ? "Leave a practice note" : "Leave a community note"} <Plus size={15} />
                      </Button>
                      <button
                        className="text-link centered"
                        onClick={closeDiscovery}
                      >
                        {complete && replayIndex === null
                          ? "View my journal"
                          : immersive ? "Back to 360° view" : onFoot ? "Back to trail view" : showTerrainWalk ? "Back to hiker"
                          : "Continue walk"}{" "}
                        <ArrowRight size={14} />
                      </button>
                      <button
                        className="read-guide"
                        onClick={() => setDiscoveryStage("learn")}
                      >
                        Read story again
                      </button>
                    </>
                  )}
                </div>
              )}
            </section>
            {view === "overview" && <aside className="trail-panel overview-panel">
                  <h2>Explore the terrain</h2>
                  <label className="terrain-area-field">Map area
                    <select value={sourceWalkKey(active)} disabled={!journey.canEdit}
                      onChange={async e => {
                        const id = e.target.value;
                        if (id !== sourceWalkKey(active) && await journey.flush()) onTrailSelect(id);
                      }}>
                      {walksInPark(active.id).map(walk => <option key={walkKey(walk)} value={walkKey(walk)}>{terrainAreas[walkKey(walk)]}</option>)}
                    </select>
                  </label>
                  {overviewTrace && <div className="terrain-trail-key">
                    <span>{mappedRouteInfo.name}</span>
                    <small>Trailhead · {mappedRouteInfo.trailhead}</small>
                    {overviewAccess && <p>{overviewAccess} <a href={constructionSource} target="_blank" rel="noreferrer">Park notice</a></p>}
                  </div>}
                  <div className="overview-places" role="group" aria-label="Places to explore">
                    {plan.moments.filter(moment => !/junction|trailhead approach/i.test(moment.kind)).slice(0, 3).map(moment => <button type="button" key={moment.id}
                      aria-label={moment.name} aria-pressed={selectedMoment === moment.index}
                      onClick={() => showMomentOnMap(moment.index)}>
                      <PlaceEmblem moment={moment} /><span><small>{placeNarrative(moment).verb}</small>{moment.name}</span>
                    </button>)}
                  </div>
                  <Button onClick={() => go("customize")}>
                    Plan a walk <ArrowRight size={16} />
                  </Button>
                  <Button secondary onClick={() => simulateTrail(true)}><Mountain size={15}/> Simulate in 3D</Button>
                  <Button secondary onClick={openPhotoWalk}><Camera size={15}/> 3D photo walks</Button>
                  <WalkStoryReading walk={sourceWalkKey(active)}/>
                  <button
                    className="text-link centered"
                    onClick={() => selectCheckpoint(0)}
                  >
                    Read trail notes <MessageSquare size={13} />
                  </button>
            </aside>}
          </div>
          {view === "overview" && <LandscapeIntro park={active.id}/>}
          {view === "overview" && stageNavigation}
          {!isGeographic && <LandscapeStudy kind={active.id} />}
          {isGeographic && (
            <div className="mapped-route-source">
              <a
                href={routeSource.conditions}
                target="_blank"
                rel="noopener noreferrer"
              >
                Check NPS conditions <ArrowUpRight size={12} />
              </a>
            </div>
          )}
        </main>
      )}
      <footer className="site-footer">
        <div>
          <Mark />
          <span>TrailScape</span>
        </div>
        <p>{disclaimer}</p>
        {view !== "photos" && <button onClick={() => setModal("reset")}>
          <RotateCcw size={11} /> {practice ? "Reset practice journey" : "Reset personal journey"}
        </button>}
      </footer>
      {toast && <div className="toast" role="status"><Check size={16} /><span>{toast}</span></div>}
      {modal === "fit" && (
        <Modal title="Check your trail match" onClose={()=>setModal(null)}>
          <h2>Check your trail match</h2>
          {plan.fitNotes.map(note=><p key={note}>{note}</p>)}
          {plan.effortMismatch && alternative && alternative.walk.name !== mappedRouteInfo.name && <div className="personal-preview"><strong>{alternative.fitsTime ? "More climbing within your time" : "A steeper option"}</strong>
            <p>{alternative.walk.name} · {alternative.walk.distance} · {alternative.walk.time}.</p>
            {!alternative.fitsTime && <small>Allow more walking time.</small>}
            <a className="profile-source" href={alternative.walk.source} target="_blank" rel="noreferrer">Explore {alternative.walk.name} with NPS</a>
          </div>}
          <p>{mappedRouteInfo.name} · {plan.stops.length} stops · about {plan.totalMinutes} min total.</p>
          {active.id==="joshua" && !preferences.mustSee?.length && plan.interests.includes("Waterfalls") &&
            <Button onClick={async()=>{if(await journey.flush()) onTrailSelect("yosemite",false,{...preferences,tailored:true,acceptedSubstitution:undefined});}}>Plan the Yosemite waterfall walk</Button>}
          <Button onClick={acceptSubstitution}>Use this walk</Button>
          <button className="text-link" onClick={()=>{setModal(null);go("customize");}}>Edit preferences</button>
        </Modal>
      )}
      {(modal === "account" || modal === "start") && (
        <Modal title="Your TrailScape account" onClose={() => setModal(null)}>
          <AccountPanel onPractice={modal === "start" ? () => {setModal(null);simulateTrail();} : undefined} onTrailSelect={async (id) => { if (!(await journey.flush())) return; setModal(null); onTrailSelect(id, true); }} />
        </Modal>
      )}
      {modal === "about" && (
        <Modal title="About TrailScape" onClose={() => setModal(null)}>
          <h2>A living atlas <em>of trails.</em></h2>
          <p>Prepare for the journey digitally. Experience the landscape physically. Enrich it collectively.</p>
        </Modal>
      )}
      {modal === "coming" && (
        <Modal title={comingTrail.name} className="landscape-preview-modal" onClose={() => setModal(null)}>
          <header className="landscape-opening">
            <LandscapeOpening park={comingTrail.terrainStyle} title={<h2>{comingTrail.name}</h2>} location={comingTrail.location}/>
          </header>
          <PreviewTerrain key={comingTrail.id} trail={comingTrail}/>
          <LandscapeIntro park={comingTrail.terrainStyle}/>
          <div className="preview-walk-overview">
            <h3>{profiles[comingTrail.id].walk}</h3>
            <ProfileDetails trail={comingTrail}/>
          </div>
          <p className="panel-footnote">Guided walks are available in Yosemite and Joshua Tree.</p>
          <Button secondary onClick={() => setModal(null)}>{view === "compare" ? "Back to comparison" : "Back to the collection"}</Button>
        </Modal>
      )}
      {modal === "reflection" && (
        <Modal title="Reflect on this trail" onClose={() => setModal(null)}>
          <h2>What stayed with you?</h2>
          <RecallPrompt stops={checkpoints.filter(stop => saved.unlockedDiscoveries.includes(stop.id))}/>
          <label className="sr-only" htmlFor="reflection">
            Your trail reflection
          </label>
          <textarea
            id="reflection"
            maxLength={600}
            value={reflection}
            onChange={(e) => setReflection(e.target.value)}
            placeholder="I’ll remember…"
          />
          <span className="reflection-count">{reflection.length}/600</span>
          {journey.error && <p className="input-error" role="alert">{journey.error}</p>}
          {!practice && !session.user && <p><AccountLink className="text-link">Sign in to keep a private reflection.</AccountLink></p>}
          <Button
            disabled={!journey.canEdit || (!practice && !session.user) || keepingReflection}
            onClick={async () => {
              setKeepingReflection(true);
              setSaved((s) => ({ ...s, reflection: reflection.trim() }));
              const stored = await journey.flush();
              setKeepingReflection(false);
              if (!stored) return;
              setModal(null);
              setToast(practice ? "Reflection saved on this device." : "Private reflection saved.");
            }}
          >
            {keepingReflection ? "Saving…" : "Save reflection"} <Bookmark size={15} />
          </Button>
        </Modal>
      )}
      {modal === "reset" && (
        <Modal title={practice ? "Reset practice journey" : "Reset personal journey"} onClose={() => setModal(null)}>
          <h2>Reset this walk?</h2>
          <p>{practice ? "This deletes this walk’s practice notes, reflection and progress from this device." : "This deletes this walk’s visits, fragments and private reflection. Published notes stay public until removed."}</p>
          <Button onClick={reset}>
            {practice ? "Reset practice journey" : "Reset personal journey"} <RotateCcw size={15} />
          </Button>
          <Button secondary onClick={() => setModal(null)}>
            Keep my living map
          </Button>
        </Modal>
      )}
    </div></TrailContext.Provider>
  );
}
