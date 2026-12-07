import type { TerrainKind } from "../data";
import { assetUrl } from "../siteLocation";
import type { TerrainView } from "./landscapeView";

export default function LandscapeModelPoster({kind, view}: {kind: TerrainKind; view: TerrainView}) {
  // Each frame is a separate camera render of the same terrain mesh.
  const frame = view.overhead ? 8 : Math.round(view.bearing / 45) % 8;
  if (!frame) {
    return <img className="landscape-model-poster" src={assetUrl(`/relief/${kind}-mini.webp`)}
      alt="" draggable={false} style={{ transform: `scale(${view.zoom})` }}/>;
  }
  return <svg className="landscape-model-poster" viewBox="0 0 720 480" aria-hidden="true"
    style={{transform: `scale(${view.zoom})`}} data-frame={frame}>
    <svg width="720" height="480" overflow="hidden">
      <image href={assetUrl(`/relief/${kind}-views.webp`)} width={2160} height={1440}
        x={-(frame % 3) * 720} y={-Math.floor(frame / 3) * 480}/>
    </svg>
  </svg>;
}
