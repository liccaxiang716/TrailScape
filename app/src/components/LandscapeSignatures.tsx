import type { TerrainKind } from "../data";
import { landscapeAlmanac } from "../planning/landscapeAlmanac";
import LandscapeGlyph from "./LandscapeGlyph";
import "./landscape-signatures.css";

const positions = [0, 1, 2] as const;

export default function LandscapeSignatures({ park, compact = false }: {
  park: TerrainKind;
  compact?: boolean;
}) {
  const { signatures } = landscapeAlmanac[park];
  return (
    <span className={`landscape-signatures${compact ? " landscape-signatures--compact" : ""}`}
      role="list" aria-label="Defining features">
      {positions.map(i => (
        <span className="signature-item" key={signatures[i]} role="listitem">
          <LandscapeGlyph park={park} index={i}/>
          <span className="signature-label">{signatures[i]}</span>
        </span>
      ))}
    </span>
  );
}
