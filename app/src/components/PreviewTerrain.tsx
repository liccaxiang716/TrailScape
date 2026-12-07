import { useState } from "react";
import { Move } from "lucide-react";
import type { Trail } from "../data";
import LandscapeModel, { defaultTerrainView, TerrainViewControls } from "./LandscapeModel";

export default function PreviewTerrain({ trail }: { trail: Trail }) {
  const [view, setView] = useState(defaultTerrainView);
  return (
    <section className="preview-terrain-workspace" aria-label={`${trail.name} 3D terrain`}>
      <div className="preview-model-stage">
        <LandscapeModel kind={trail.terrainStyle} name={trail.name} view={view} onViewChange={setView}/>
      </div>
      <div className="preview-model-toolbar">
        <span>{!view.overhead && <><Move size={16} aria-hidden="true"/>Drag to rotate</>}</span>
        <TerrainViewControls view={view} onChange={setView}/>
      </div>
    </section>
  );
}
