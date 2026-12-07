import PlannerIcon from "./PlannerIcon";
import SpeciesPortrait from "./SpeciesPortrait";
import type { PlannedMoment } from "../planning/trailPlan";
import { useOpenEncounter } from "./FieldEncounter";
import { useTrail } from "../TrailContext";
import "./interest-map-pin.css";

export function interestPinTitle(moment: PlannedMoment) {
  return [`Stop ${moment.index + 1} · ${moment.name}`, ...moment.observations.map(cue =>
    cue.species ? `${cue.interest} · possible ${cue.species.name}` : cue.interest)].join(" · ");
}

export default function InterestMapPin({ moment, onSpecies }: { moment: PlannedMoment; onSpecies?: (speciesId: string) => void }) {
  const open = useOpenEncounter();
  const trail = useTrail();
  return <span className="interest-map-mark" aria-hidden="true">
    <span className="interest-map-portraits">
      {moment.observations.map(cue => <span key={cue.interest} data-interest={cue.interest}
        onClick={cue.species && (open || onSpecies) ? event => {
          event.stopPropagation();
          if (onSpecies) onSpecies(cue.species!.id);
          else open?.(trail.id, moment.id, cue.species!.id);
        } : undefined}>
        {cue.species ? <SpeciesPortrait species={cue.species} /> : <PlannerIcon choice={cue.interest} />}
      </span>)}
    </span>
    <span className="interest-map-number">{moment.index + 1}</span>
  </span>;
}
