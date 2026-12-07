import { useId, useState } from "react";
import type { ReactNode } from "react";
import { BookOpen, Check, MapPin } from "lucide-react";
import type { TerrainKind } from "../data";
import { landscapeAlmanac } from "../planning/landscapeAlmanac";
import { landscapePhotos } from "../planning/landscapePhotos";
import { assetUrl } from "../siteLocation";
import SeasonScene from "./SeasonScene";
import LandscapeSignatures from "./LandscapeSignatures";
import "./landscape-intro.css";

const seasons = ["spring", "summer", "fall", "winter"] as const;
const seasonNames = ["Spring", "Summer", "Fall", "Winter"];
function currentSeasonIndex() {
  return Math.floor(((new Date().getMonth() + 10) % 12) / 3);
}

export function LandscapeOpening({ park, title, location }: { park: TerrainKind; title: ReactNode; location?: string }) {
  const guideId = `landscape-guide-${park}`;
  return (
    <>
      <div>
        {title}
        {location && <p>{location}</p>}
        <a className="guide-jump" href={`#${guideId}`} onClick={event => {
          const guide = document.getElementById(guideId);
          if (guide) {
            event.preventDefault();
            guide.focus({ preventScroll: true });
            guide.scrollIntoView({ block: "start" });
          }
        }}><BookOpen size={15} aria-hidden="true"/>Field guide &amp; seasons</a>
      </div>
      <div className="landscape-opening-signatures" data-park={park}><LandscapeSignatures park={park} compact/></div>
    </>
  );
}

export default function LandscapeIntro({ park }: { park: TerrainKind }) {
  const [selected, setSelected] = useState(currentSeasonIndex);
  const heading = useId();
  const reading = useId();
  const guide = landscapeAlmanac[park];
  const photo = landscapePhotos[park];
  return (
    <section id={`landscape-guide-${park}`} tabIndex={-1} className="landscape-intro" data-park={park} aria-labelledby={heading}>
      <figure className="intro-photo">
        <img src={assetUrl(photo.path)} alt={photo.alt}/>
        <figcaption>
          <h2 id={heading}>{guide.feature}</h2>
          <span><MapPin size={14} aria-hidden="true"/>{photo.place}</span>
        </figcaption>
      </figure>
      <div className="intro-guide">
        <p className="intro-character">{guide.intro}</p>
        <h3 className="intro-season-heading">Through the seasons</h3>
        <div className="intro-seasons" role="group" aria-label="Choose a season">
          {seasons.map((season, i) => (
            <button key={season} type="button" aria-pressed={i === selected}
              aria-controls={reading} onClick={() => setSelected(i)}>
              <SeasonScene park={park} season={season} motif={guide.seasons[i].motif}/>
              <span className="intro-season-name">{seasonNames[i]}{i === selected && <Check size={13} aria-hidden="true"/>}</span>
              <span className="intro-cue">{guide.seasons[i].title}</span>
            </button>
          ))}
        </div>
        <p className="intro-reading" id={reading} aria-live="polite" aria-atomic="true">
          <strong>{seasonNames[selected]}</strong> {guide.seasons[selected].detail}
        </p>
        <details className="intro-sources">
          <summary>Field sources &amp; photo credit</summary>
          <ul>
            {guide.sources.map(source => <li key={source.url}><a href={source.url}
              target="_blank" rel="noreferrer">{source.label}</a></li>)}
            <li>Photo by <a href={photo.url} target="_blank" rel="noreferrer">{photo.credit}</a>
              {photo.license && <> · <a href={photo.license.url} target="_blank" rel="noreferrer">{photo.license.label}</a></>}</li>
          </ul>
        </details>
      </div>
    </section>
  );
}
