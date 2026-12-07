import { useEffect, useRef } from "react";
import type { PointerEvent as ReactPointerEvent } from "react";
import { StepBack, Footprints } from "lucide-react";

type Direction = -1 | 1;
export default function TrailSteps({ move, blocked, atStart, atEnd }: {
  move: (metres: number) => boolean; blocked: boolean; atStart: boolean; atEnd: boolean;
}) {
  const root = useRef<HTMLDivElement>(null);
  const timer = useRef<number | undefined>(undefined);
  const how = useRef(move);
  how.current = move;
  function release() {
    window.clearInterval(timer.current);
    timer.current = undefined;
  }
  function begin(direction: Direction) {
    release();
    if (blocked || !how.current(direction * 4)) return;
    let last = performance.now();
    timer.current = window.setInterval(() => {
      const now = performance.now();
      const seconds = Math.min((now - last) / 1000, .16);
      last = now;
      if (!how.current(direction * 10 * seconds)) release();
    }, 60);
  }
  const start = useRef(begin);
  start.current = begin;
  useEffect(() => {
    if (blocked) release();
  }, [blocked]);
  useEffect(() => {
    const stage = root.current?.closest<HTMLElement>(".landscape-stage");
    if (!stage) return;
    const direction = (key: string) => ["w","arrowup"].includes(key.toLowerCase()) ? 1 :
      ["s","arrowdown"].includes(key.toLowerCase()) ? -1 : 0;
    const press = (event: KeyboardEvent) => {
      if (event.altKey || event.ctrlKey || event.metaKey || event.defaultPrevented) return;
      const target = event.target;
      if (!(target instanceof Element) || !target.closest(".registered-terrain-view") ||
        target.closest("button,a,input,textarea,select,[contenteditable=true]")) return;
      const dir = direction(event.key);
      if (!dir) return;
      event.preventDefault();
      if (!event.repeat) start.current(dir);
    };
    const lift = (event: KeyboardEvent) => { if (direction(event.key)) release(); };
    const hide = () => { if (document.hidden) release(); };
    stage.addEventListener("keydown", press);
    window.addEventListener("keyup", lift);
    window.addEventListener("pointerup", release);
    window.addEventListener("pointercancel", release);
    window.addEventListener("blur", release);
    stage.addEventListener("focusout", release);
    document.addEventListener("visibilitychange", hide);
    return () => {
      release();
      stage.removeEventListener("keydown", press);
      window.removeEventListener("keyup", lift);
      window.removeEventListener("pointerup", release);
      window.removeEventListener("pointercancel", release);
      window.removeEventListener("blur", release);
      stage.removeEventListener("focusout", release);
      document.removeEventListener("visibilitychange", hide);
    };
  }, []);
  function pointer(event: ReactPointerEvent<HTMLButtonElement>, direction: Direction) {
    if (event.button !== 0 || event.isPrimary === false) return;
    event.currentTarget.focus({preventScroll:true});
    event.currentTarget.setPointerCapture?.(event.pointerId);
    begin(direction);
  }
  return <div className="trail-step-actions" ref={root} role="group" aria-label="Move on the trail">
    <button type="button" className="practice-walk-play" disabled={blocked || atEnd}
      onPointerDown={e => pointer(e, 1)} onLostPointerCapture={release}
      onClick={e => { if (!e.detail) how.current(4); }}><Footprints size={16}/>Walk forward</button>
    <button type="button" disabled={blocked || atStart}
      onPointerDown={e => pointer(e, -1)} onLostPointerCapture={release}
      onClick={e => { if (!e.detail) how.current(-4); }}><StepBack size={15}/>Step back</button>
  </div>;
}
