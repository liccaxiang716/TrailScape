import { assetUrl } from "../siteLocation";
import { useState } from "react";
import { useTrail } from "../TrailContext";
import { sourceWalkKey } from "../trailCatalog";
import { getPlacePhoto, type PlacePhoto } from "../placePhotos";
import { surfaceGrid } from "../maps/walkSurface";

export default function PlacePortrait({ index, nearby }: { index: number; nearby?: PlacePhoto }) {
  const trail = useTrail();
  const walk = sourceWalkKey(trail);
  const stop = trail.geography.geographicCheckpoints[index];
  const photo = nearby ?? getPlacePhoto(walk, stop.id);
  const [failedPhoto, setFailedPhoto] = useState<string>();
  if (photo && failedPhoto !== photo.src) {
    return <figure className="place-portrait" data-view="ground">
      <img src={assetUrl(photo.src)} alt={photo.alt} onError={() => setFailedPhoto(photo.src)} />
      <figcaption><span>{nearby && "Elsewhere on this trail · "}{photo.caption}</span><span className="photo-credit">
        <a href={photo.sourceUrl} target="_blank" rel="noreferrer">{photo.credit}</a>
        {photo.licenseUrl && <a href={photo.licenseUrl} target="_blank" rel="noreferrer">{photo.license}</a>}
      </span></figcaption>
    </figure>;
  }

  // Locate the stop in the same north-up orthophoto used by the 3D terrain.
  const [west, south, east, north] = surfaceGrid(walk).bounds;
  const [lon, lat] = stop.coordinates;
  const width = 1536, height = 1306;
  const x = ((lon - west) / (east - west)) * width;
  const y = ((north - lat) / (north - south)) * height;
  const cropWidth = 400, cropHeight = 180;
  const left = Math.max(0, Math.min(width - cropWidth, x - cropWidth / 2));
  const top = Math.max(0, Math.min(height - cropHeight, y - cropHeight / 2));
  return <figure className="place-portrait" data-view="aerial">
    <svg role="img" aria-label={`Aerial photograph showing ${stop.title} at the marked point`}
      viewBox={`${left} ${top} ${cropWidth} ${cropHeight}`} preserveAspectRatio="xMidYMid meet">
      <image href={assetUrl(`/aerial/${walk}.webp`)} width={width} height={height} />
      <circle cx={x} cy={y} r="9" fill="none" stroke="#28362a" strokeWidth="4" />
      <circle cx={x} cy={y} r="8.5" fill="none" stroke="#fff9ea" strokeWidth="2.5" />
      <circle cx={x} cy={y} r="2" fill="#fff9ea" />
    </svg>
    <figcaption><span>Aerial view · 2022</span><a href="https://imagery.nationalmap.gov/arcgis/rest/services/USGSNAIPImagery/ImageServer" target="_blank" rel="noreferrer">USDA NAIP</a></figcaption>
  </figure>;
}
