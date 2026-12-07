import { useRef } from "react";
import { Box, Layers2, Minus, Plus, RotateCcw, RotateCw, Scan } from "lucide-react";
import type { TerrainKind } from "../data";
import TerrainScene from "./TerrainScene";
import { defaultTerrainView, rotateView, zoomView, type TerrainView } from "./landscapeView";
import "./landscape-model.css";

export { defaultTerrainView, type TerrainView } from "./landscapeView";

export default function LandscapeModel({ kind, name, view, onViewChange }: {
  kind: TerrainKind;
  name: string;
  view: TerrainView;
  onViewChange: (view: TerrainView) => void;
}) {
  const drag = useRef<{ id: number; x: number; start: TerrainView } | null>(null);
  return <div className="landscape-model" data-park={kind} data-bearing={view.bearing}
    data-perspective={view.overhead ? "overhead" : "oblique"} data-zoom={view.zoom}
    role="group" tabIndex={0} aria-label={name + " 3D terrain"}
    aria-description="Drag horizontally or use the left and right arrow keys to rotate. Plus and minus zoom. Home resets."
    onPointerDown={event => {
      if (!event.isPrimary || event.button !== 0 || view.overhead) return;
      drag.current = { id: event.pointerId, x: event.clientX, start: view };
      event.currentTarget.setPointerCapture(event.pointerId);
    }}
    onPointerMove={event => {
      const active = drag.current;
      if (!active || active.id !== event.pointerId) return;
      const distance = event.clientX - active.x;
      if (Math.abs(distance) > 2) {
        onViewChange(rotateView(active.start, -distance * 240 / Math.max(150, event.currentTarget.clientWidth)));
      }
    }}
    onLostPointerCapture={() => { drag.current = null; }}
    onPointerCancel={() => { drag.current = null; }}
    onPointerUp={() => { drag.current = null; }}
    onKeyDown={event => {
      if (event.altKey || event.ctrlKey || event.metaKey) return;
      let next: TerrainView;
      switch (event.key) {
        case "ArrowLeft": next = rotateView(view, -45); break;
        case "ArrowRight": next = rotateView(view, 45); break;
        case "+":
        case "=": next = zoomView(view, .25); break;
        case "-": next = zoomView(view, -.25); break;
        case "Home": next = defaultTerrainView; break;
        default: return;
      }
      event.preventDefault();
      onViewChange(next);
    }}>
    <TerrainScene kind={kind} mini modelView={view}/>
  </div>;
}

export function TerrainViewControls({ view, onChange }: {
  view: TerrainView;
  onChange: (view: TerrainView) => void;
}) {
  return <div className="terrain-view-controls" role="group" aria-label="3D model controls">
    <button type="button" aria-label="Rotate left" title="Rotate left" disabled={view.overhead}
      onClick={() => onChange(rotateView(view, -45))}><RotateCcw size={17}/></button>
    <button type="button" aria-label="Rotate right" title="Rotate right" disabled={view.overhead}
      onClick={() => onChange(rotateView(view, 45))}><RotateCw size={17}/></button>
    <button className="terrain-view-angle" type="button" aria-label="View from above" aria-pressed={view.overhead}
      onClick={() => onChange({...view, overhead: !view.overhead})}>
      {view.overhead ? <Box size={16}/> : <Layers2 size={16}/>} From above
    </button>
    <button type="button" aria-label="Zoom out" title="Zoom out" disabled={view.zoom <= .75}
      onClick={() => onChange(zoomView(view, -.25))}><Minus size={17}/></button>
    <button type="button" aria-label="Zoom in" title="Zoom in" disabled={view.zoom >= 1.75}
      onClick={() => onChange(zoomView(view, .25))}><Plus size={17}/></button>
    <button type="button" aria-label="Reset view" title="Reset view"
      onClick={() => onChange(defaultTerrainView)}><Scan size={17}/></button>
  </div>;
}
