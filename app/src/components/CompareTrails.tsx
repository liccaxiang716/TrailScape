import { useEffect, useRef, useState, type CSSProperties } from "react";
import {
  ArrowLeft,
  Footprints,
  Mountain,
  Sun,
  Clock,
  Route,
  BookOpen,
} from "lucide-react";
import type { Trail } from "../data";
import { isActiveTrail } from "../trailCatalog";
import { profiles } from "../planning/comparison";
import LandscapeModel, { defaultTerrainView, TerrainViewControls } from "./LandscapeModel";
import "./compare-terrain.css";

export function ProfileDetails({ trail }: { trail: Trail }) {
  const p = profiles[trail.id];
  return (
    <>
      <ul className="profile-facts" aria-label="Trail facts">
        <li>
          <Footprints size={16} />
          {p.difficulty}
        </li>
        <li>
          <Clock size={16} />
          {p.duration}
        </li>
        <li>
          <Route size={16} />
          {p.distance}
        </li>
        <li>
          <Mountain size={16} />
          {p.elevation}
        </li>
      </ul>
      <div className="profile-detail">
        <h3>Terrain & shade</h3>
        <p>
          {p.footing} {p.light}
        </p>
      </div>
      <div className="profile-detail">
        <h3>
          <Sun size={16} /> Along the way
        </h3>
        <p>{p.landmarks}</p>
      </div>
      <div className="profile-detail">
        <h3>
          <BookOpen size={16} /> Look closer
        </h3>
        <p>{p.notice}</p>
      </div>
      <a
        className="profile-source"
        href={p.source}
        target="_blank"
        rel="noreferrer"
      >
        Official trail guide
      </a>
    </>
  );
}

export default function CompareTrails({
  choices,
  onBack,
  onExplore,
}: {
  choices: Trail[];
  onBack: () => void;
  onExplore: (trail: Trail) => void;
}) {
  const heading = useRef<HTMLHeadingElement>(null);
  const [view, setView] = useState(defaultTerrainView);
  useEffect(() => {
    heading.current?.focus({ preventScroll: true });
  }, []);
  return (
    <main className="comparison-page">
      <button className="back-link" onClick={onBack}>
        <ArrowLeft size={16} /> Change selection
      </button>
      <header className="comparison-heading">
        <div>
          <h1 ref={heading} tabIndex={-1}>Compare landscapes in 3D</h1>
          <p className="comparison-instruction">Rotate one landscape to turn them all.</p>
        </div>
        <TerrainViewControls view={view} onChange={setView} />
      </header>
      <div
        className="comparison-deck"
        data-count={choices.length}
        style={{ gridTemplateColumns: `repeat(${choices.length}, minmax(0,1fr))` }}
      >
        {choices.map((trail, index) => (
          <article
            key={trail.id}
            className="comparison-card"
            data-kind={trail.id}
            style={{ "--model-column": index + 1, "--profile-row": index + 2 } as CSSProperties}
          >
            <div className="comparison-visual">
              <header>
                <h2>{trail.name}</h2>
                <p>{trail.location}</p>
              </header>
              <div className="comparison-model">
                <LandscapeModel kind={trail.id} name={trail.name} view={view} onViewChange={setView} />
              </div>
            </div>
            <div className="comparison-body">
              <div className="comparison-profile-meta">
                <span className="comparison-profile-place">{trail.name}</span>
                <span>{isActiveTrail(trail.id) ? "Mapped walk" : "Walk preview"}</span>
              </div>
              <h3 className="comparison-walk-name">{profiles[trail.id].walk}</h3>
              <p className="profile-identity">{trail.landscapeType}</p>
              <ProfileDetails trail={trail} />
              <button
                className="button-secondary"
                onClick={() => onExplore(trail)}
              >
                Explore this landscape
              </button>
            </div>
          </article>
        ))}
      </div>
    </main>
  );
}
