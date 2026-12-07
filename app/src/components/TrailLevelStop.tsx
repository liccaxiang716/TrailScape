import { assetUrl } from "../siteLocation";
import { useEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { BookOpen, Camera, Headphones, Map, Minimize2, Pause, Play, View, X, ZoomIn } from "lucide-react";
import { useTrail } from "../TrailContext";
import { sourceWalkKey, type ActiveTrailId } from "../trailCatalog";
import { fieldSpeciesAt } from "../planning/fieldSpecies";
import { speciesMedia } from "../planning/speciesMedia";
import type { PlannedMoment } from "../planning/trailPlan";
import { getPlacePhoto, getTrailReferencePhoto } from "../placePhotos";
import PlacePortrait from "./PlacePortrait";
import ImmersiveStop, {type StopPanorama} from "./ImmersiveStop";
import "./trail-level-stop.css";

const vernal = {
  name: "Vernal Fall", src: "/place-audio/vernal-fall.mp3",
  detail: "Vernal Fall, September 2010", credit: "deror_avi · audio excerpt",
  sourceUrl: "https://commons.wikimedia.org/wiki/File:A_view_of_the_Vernal_Fall_4323.ogv",
  license: "CC BY-SA 3.0", licenseUrl: "https://creativecommons.org/licenses/by-sa/3.0/",
};
const yosemiteFalls = {
  name: "Yosemite Falls", src: "/place-audio/yosemite-falls.mp3",
  detail: "Yosemite Falls, June 2010", credit: "Matt Montagne · audio excerpt",
  sourceUrl: "https://commons.wikimedia.org/wiki/File:Yosemite_Falls_-_Upper_and_Lower.ogv",
  license: "CC BY 3.0", licenseUrl: "https://creativecommons.org/licenses/by/3.0/",
};

const desertDusk = {
  name: "Desert dusk", src: "/place-audio/joshua-dusk-insects.mp3",
  detail: "Park recording · Joshua Tree, September 2012", credit: "snotch / Freesound · edited excerpt",
  sourceUrl: "https://freesound.org/people/snotch/sounds/175894/",
  license: "CC BY 4.0", licenseUrl: "https://creativecommons.org/licenses/by/4.0/",
};

function soundsAt(park: ActiveTrailId, walk: string, moment: PlannedMoment) {
  const tracks = [];
  if (walk === "yosemite" && moment.id === "river") tracks.push(yosemiteFalls);
  if ((walk === "yosemite-vernal-fall" || walk === "yosemite-vernal-footbridge") &&
      ["footbridge", "granite-stairs", "upper-view"].includes(moment.id)) tracks.push(vernal);
  if (park === "joshua" && ["boulders", "dam", "skull-rock-view"].includes(moment.id)) tracks.push(desertDusk);
  const bird = moment.observations.find(cue => cue.interest === "Birdsong")?.species
    ?? fieldSpeciesAt(park, moment.id, "Birdsong");
  if (bird) tracks.push({ ...speciesMedia[bird.id], name: bird.name, detail: "Species reference recording" });
  return tracks;
}

function StopSounds({sounds}: {sounds:ReturnType<typeof soundsAt>}) {
  const [trackIndex, setTrackIndex] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [failed, setFailed] = useState(false);
  const audio = useRef<HTMLAudioElement>(null);
  const track = sounds[trackIndex];
  useEffect(() => {
    const player = audio.current;
    const stopOnHide = () => { if (document.hidden) player?.pause(); };
    document.addEventListener("visibilitychange", stopOnHide);
    return () => { player?.pause(); document.removeEventListener("visibilitychange", stopOnHide); };
  }, []);
  async function toggleSound(index: number) {
    const player = audio.current;
    if (!player) return;
    if (index === trackIndex && !player.paused) { player.pause(); return; }
    setFailed(false);
    if (index !== trackIndex) {
      player.pause();
      // Load the selected track while the tap still grants audio playback.
      flushSync(() => setTrackIndex(index));
    }
    try { await player.play(); } catch (error) {
      if (!(error instanceof DOMException && error.name === "AbortError")) setFailed(true);
    }
  }
  return <>{sounds.length > 0 && <div className="level-stop-sounds" role="group" aria-label="Field recordings">
        <Headphones size={17} aria-hidden="true"/>
        {sounds.map((sound, index) => <button type="button" key={sound.src} aria-pressed={playing && index === trackIndex}
          onClick={() => void toggleSound(index)}>
          {playing && index === trackIndex ? <Pause size={14} aria-hidden="true"/> : <Play size={14} aria-hidden="true"/>}
          {playing && index === trackIndex ? "Pause" : "Hear"} {sound.name}
        </button>)}
      </div>}
      {track && <><audio ref={audio} src={assetUrl(track.src)} preload="none" onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)} onEnded={() => setPlaying(false)} onError={() => setFailed(true)}/>
        <details className="level-stop-credit"><summary>{track.detail}</summary>
          <a href={track.sourceUrl} target="_blank" rel="noreferrer">{track.credit}</a>{" · "}
          <a href={track.licenseUrl} target="_blank" rel="noreferrer">{track.license}</a>
        </details>
        {failed && <p role="status" className="level-stop-error">Recording unavailable. <a href={track.sourceUrl} target="_blank" rel="noreferrer">Listen at the source</a></p>}
      </>}
    </>;
}

export default function TrailLevelStop({moment, scene, immersive, reading, onEnter, onStory, onDismiss, onExitExpanded}: {
  moment: PlannedMoment; scene?:StopPanorama; immersive:boolean; reading:boolean;
  onEnter:()=>void; onStory:()=>void; onDismiss:()=>void; onExitExpanded?:()=>void;
}) {
  const trail = useTrail();
  const walk = sourceWalkKey(trail);
  const sounds = soundsAt(trail.id, walk, moment);
  const photo = getPlacePhoto(walk, moment.id);
  const nearby = photo ? undefined : getTrailReferencePhoto(walk);
  const [showNearby, setShowNearby] = useState(false);
  const [expandedPhoto, setExpandedPhoto] = useState(false);
  const article = useRef<HTMLElement>(null);
  useEffect(() => { if (!immersive) article.current?.focus({preventScroll:true}); }, [immersive]);
  if (scene && immersive) return <ImmersiveStop scene={scene} stopName={moment.place} onBack={onDismiss}
    onStory={onStory} onExitExpanded={onExitExpanded} inactive={reading} sound={reading ? undefined : <StopSounds sounds={sounds}/>}/>;
  return <article className="trail-level-stop" data-expanded-photo={expandedPhoto || undefined} aria-label={`At ${moment.place}`} ref={article} tabIndex={-1}
    onKeyDown={event => { if (event.key === "Escape") {event.preventDefault(); event.stopPropagation(); onDismiss();} }}>
    <div className="level-stop-picture"><PlacePortrait index={moment.index} nearby={showNearby ? nearby : undefined}/>
      {nearby && <button type="button" className="level-picture-switch" aria-pressed={showNearby} onClick={() => setShowNearby(!showNearby)}>
        {showNearby ? <Map size={15}/> : <Camera size={15}/>} {showNearby ? "Aerial at this stop" : "Nearby trail photo"}
      </button>}
      {photo && <button type="button" className="level-picture-switch" aria-pressed={expandedPhoto} onClick={() => setExpandedPhoto(!expandedPhoto)}>
        {expandedPhoto ? <Minimize2 size={15}/> : <ZoomIn size={15}/>} {expandedPhoto ? "Fit photo" : "Enlarge photo"}
      </button>}
      <button type="button" className="level-stop-close" onClick={onDismiss} aria-label="Back to trail view"><X size={18}/></button>
    </div>
    <div className="level-stop-info"><div className="level-stop-heading"><p>At your stop <span>· {moment.miles.toFixed(2)} mi</span></p><h3>{moment.place}</h3></div>
      {scene && <button type="button" className="level-stop-look" onClick={onEnter}><View size={18}/>Look around in 360°</button>}
      <StopSounds sounds={sounds}/>
      <button type="button" className="level-stop-story" onClick={onStory}><BookOpen size={16} aria-hidden="true"/>Explore story</button>
    </div>
  </article>;
}
