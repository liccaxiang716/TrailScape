import { useRef } from "react";
import { Layers3, Maximize2, Minimize2, Mountain, Map } from "lucide-react";

type Props = {
  topographic: boolean;
  labels: boolean;
  community: boolean;
  expanded: boolean;
  trace?: boolean;
  onTrace?: (show: boolean) => void;
  onMode: (topographic: boolean) => void;
  onLabels: () => void;
  onCommunity: (show: boolean) => void;
  onExpand: () => void;
};

export default function TerrainToolbar({topographic, labels, community, expanded, trace, onTrace, onMode, onLabels, onCommunity, onExpand}: Props) {
  const layers = useRef<HTMLDetailsElement>(null);
  return <div className="terrain-toolbar">
    <div className="terrain-mode-tabs" role="group" aria-label="Map view">
      <button type="button" aria-pressed={!topographic} onClick={() => onMode(false)}><Mountain size={16}/>Aerial 3D</button>
      <button type="button" aria-pressed={topographic} onClick={() => onMode(true)}><Map size={16}/>Topographic</button>
    </div>
    <details className="terrain-layer-menu" ref={layers}
      onBlur={e => {if (!e.currentTarget.contains(e.relatedTarget as Node | null)) e.currentTarget.open = false;}}
      onKeyDown={e => {if (e.key === "Escape" && layers.current?.open) {
        e.stopPropagation(); e.preventDefault();
        layers.current.open = false;
        layers.current.querySelector("summary")?.focus();
      }}}>
      <summary><Layers3 size={17}/><span>Layers</span></summary>
      <div>
        {onTrace && <label><input type="checkbox" checked={trace} onChange={e => onTrace(e.target.checked)}/>Mapped trail<span className="terrain-line-sample" aria-hidden="true"/></label>}
        <label><input type="checkbox" checked={labels} onChange={onLabels}/>Landmark labels</label>
        <label><input type="checkbox" checked={community} onChange={e => onCommunity(e.target.checked)}/>Community notes</label>
      </div>
    </details>
    <button type="button" className="terrain-expand" onClick={onExpand}
      aria-label={expanded ? "Exit expanded map" : "Expand terrain"} title={expanded ? "Exit expanded map" : "Expand terrain"}>
      {expanded ? <Minimize2 size={18}/> : <Maximize2 size={18}/>}
    </button>
  </div>;
}
