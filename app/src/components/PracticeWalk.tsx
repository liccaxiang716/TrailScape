import { useEffect, useRef, useState } from "react";
import { BookOpen, Camera, Footprints, Map, Mountain, Pause, Play } from "lucide-react";
import TrailSteps from "./TrailSteps";
import "./practice-walk.css";

type WalkLeg = {
  active: boolean;
  blocked: boolean;
  start: number;
  end: number;
  onArrival: () => void;
  manual?: {
    meters: number;
    visited: readonly number[];
    onDepart: () => void;
    onRevisit: (index: number) => void;
  };
};

export function usePracticeWalk({active, blocked, start, end, onArrival, manual}: WalkLeg) {
  const [position, setPosition] = useState(start);
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState(1);
  const current = useRef(start);
  const arrive = useRef(onArrival);
  arrive.current = onArrival;

  useEffect(() => {
    current.current = start;
    setPosition(start);
  }, [active, start, end]);
  useEffect(() => {
    const reducedMotion = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    setPlaying(active && !reducedMotion);
  }, [active]);
  useEffect(() => {
    if (blocked) setPlaying(false);
  }, [blocked]);

  useEffect(() => {
    if (!active || blocked || !playing || manual) return;
    const length = Math.max(0, end - start);
    const duration = Math.max(6500, Math.min(17000, length * 62000));
    let previous = performance.now();
    const timer = window.setInterval(() => {
      const now = performance.now();
      const elapsed = Math.min(250, Math.max(0, now - previous));
      previous = now;
      current.current = Math.min(end, current.current + length * elapsed * speed / duration);
      setPosition(current.current);
      if (current.current >= end) {
        window.clearInterval(timer);
        setPlaying(false);
        arrive.current();
      }
    }, 80);
    const pauseIfHidden = () => { if (document.hidden) setPlaying(false); };
    document.addEventListener("visibilitychange", pauseIfHidden);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", pauseIfHidden);
    };
  }, [active, blocked, playing, start, end, speed, Boolean(manual)]);

  // Follow the same measured polyline in either direction. Stop exactly at the
  // first crossed discovery even when a single input covers several metres.
  function walkBy(meters: number) {
    if (!active || !manual || blocked || manual.meters <= 0) return false;
    const from = current.current;
    const ahead = meters > 0;
    const to = Math.max(0, Math.min(end, from + meters * speed / manual.meters));
    if (from === to) {
      if (ahead && to === end) arrive.current();
      return false;
    }
    manual.onDepart();
    const crossed = ahead ? manual.visited.findIndex(f => from < f && f <= to)
      : manual.visited.reduce((index, f, i) => to <= f && f < from ? i : index, -1);
    current.current = crossed >= 0 ? manual.visited[crossed] : to;
    setPosition(current.current);
    if (crossed >= 0) { manual.onRevisit(crossed); return false; }
    if (ahead && to === end) { arrive.current(); return false; }
    return to > 0;
  }

  function restart() {
    current.current = 0;
    setPosition(0);
    setPlaying(!window.matchMedia?.("(prefers-reduced-motion: reduce)").matches);
  }
  return {
    position: Math.min(end, Math.max(0, position)), playing: active && playing && !blocked && !manual, speed, restart, walkBy,
    pause: () => setPlaying(false),
    toggle: () => { if (active && !blocked) setPlaying(value => !value); },
    toggleSpeed: () => setSpeed(value => value === 1 ? 2 : value === 2 ? 4 : 1),
  };
}

type Controls = {
  walker: ReturnType<typeof usePracticeWalk>;
  destination: string;
  totalMeters: number;
  blocked: boolean;
  terrain: boolean;
  trailLevel?: boolean;
  showPlace?: () => void;
  onChangeView: () => void;
  onWalk: () => void;
  arrival?: {name: string; interest: string; collected: boolean; explore: () => void};
  onReadRemaining?: () => void;
};

export default function PracticeWalk({walker, destination, totalMeters, blocked, terrain, trailLevel, showPlace, onChangeView, onWalk, arrival, onReadRemaining}: Controls) {
  return <section className="practice-walk-controls" aria-label="Practice walking controls" tabIndex={-1}>
    <div className="practice-walk-heading">
      <Footprints size={19} aria-hidden="true"/>
      <div aria-live="polite"><small>{arrival ? `At your stop · ${arrival.interest}` : trailLevel ? (walker.position === 1 ? "On foot · End of route" : "On foot · Next stop") : walker.playing ? "Walking to" : "Next on your practice walk"}</small><strong>{arrival?.name ?? destination}</strong></div>
      <span className="practice-walk-mileage">{(walker.position * totalMeters / 1609.344).toFixed(2)} mi</span>
    </div>
    <div className="practice-walk-track" role="progressbar" aria-label="Simulated route distance" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(walker.position * 100)}>
      <span style={{width:`${walker.position * 100}%`}} />
    </div>
    <div className="practice-walk-buttons">
      {arrival && !trailLevel && <button type="button" className={arrival.collected ? undefined : "practice-walk-play"} onClick={arrival.explore}><BookOpen size={15} aria-hidden="true"/>Explore stop</button>}
      {showPlace && <button type="button" onClick={showPlace}><Camera size={16}/>See this stop</button>}
      {onReadRemaining && <button type="button" className="practice-walk-play" onClick={onReadRemaining}>Open uncollected story</button>}
      {trailLevel ? <TrailSteps move={walker.walkBy} blocked={blocked} atStart={walker.position === 0} atEnd={walker.position === 1 && !!onReadRemaining}/> : !onReadRemaining &&
        <button type="button" className={arrival && !arrival.collected ? undefined : "practice-walk-play"} disabled={blocked} onClick={onWalk}>
          {walker.playing ? <Pause size={15} aria-hidden="true"/> : <Play size={15} aria-hidden="true"/>}
          {walker.playing ? "Pause walking" : "Walk on"}
        </button>}
      <button type="button" onClick={walker.toggleSpeed} aria-label={`Walking speed ${walker.speed}×, change speed`}>Speed {walker.speed}×</button>
      <button type="button" className="practice-view-switch" onClick={onChangeView}>{terrain ? <Map size={15} aria-hidden="true"/> : <Mountain size={15} aria-hidden="true"/>}{terrain ? "Trail map" : "3D landscape"}</button>
    </div>
    {trailLevel && !blocked && <p className="trail-level-hint">Tap to step or hold to walk. Drag to look around.<span> W/S to walk · ←/→ to look</span></p>}
  </section>;
}
