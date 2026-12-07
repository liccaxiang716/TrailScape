import { assetUrl } from "../siteLocation";
import { useState } from "react";
import { Box, Check, MapPin } from "lucide-react";
import type { ActiveTrailId } from "../trailCatalog";
import { landscapeAlmanac } from "../planning/landscapeAlmanac";
import { landscapePhotos } from "../planning/landscapePhotos";

const landscapes = {
  yosemite: {name: "Yosemite Valley", choice: "Yosemite"},
  joshua: {name: "Joshua Tree", choice: "Joshua Tree"},
};

export default function AtlasCover({ onExplore }: { onExplore: (park: ActiveTrailId) => void }) {
  const [park, setPark] = useState<ActiveTrailId>("yosemite");
  const landscape = landscapes[park];
  const photo = landscapePhotos[park];

  return <section className="atlas-cover" data-park={park} aria-label="California landscape atlas">
    <div className="atlas-panorama">
      <img className="atlas-cover-photo" src={assetUrl(photo.path)} alt={photo.alt} />
      <a href="#landscapes" className="atlas-browse">Browse library</a>
      <div className="atlas-cover-copy">
        <h1>{landscape.name}</h1>
        <a className="atlas-photo-source" href={photo.url} target="_blank" rel="noreferrer">
          <MapPin size={14} aria-hidden="true" />{photo.place} · {photo.credit}
        </a>
      </div>
    </div>
    <div className="atlas-cover-controls">
      <div className="atlas-park-picker" role="group" aria-label="Featured California park">
        {(Object.keys(landscapes) as ActiveTrailId[]).map(id =>
          <button key={id} type="button" aria-pressed={park === id} onClick={() => setPark(id)}>
            {park === id && <Check size={15} aria-hidden="true"/>}{landscapes[id].choice}
          </button>
        )}
      </div>
      <button className="atlas-landscape-card" type="button" onClick={() => onExplore(park)}
        aria-label={`Explore ${landscape.name} in 3D`} aria-describedby="atlas-feature">
        <span className="atlas-landscape-plate">
          <img src={assetUrl(`/relief/${park}-mini.webp`)} width="760" height="488" alt="" />
        </span>
        <span id="atlas-feature" className="atlas-card-caption">{landscapeAlmanac[park].feature}</span>
        <span className="atlas-enter"><Box size={16} aria-hidden="true" />Explore in 3D</span>
      </button>
    </div>
  </section>;
}
