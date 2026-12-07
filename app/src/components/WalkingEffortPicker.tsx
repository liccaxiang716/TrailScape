import { useId } from "react";
import PlannerIcon from "./PlannerIcon";
import { useTrail } from "../TrailContext";
import { undecidedEffort, walkingEfforts } from "../preferences";
import { profiles } from "../planning/comparison";

type Props = {
  value: string;
  disabled: boolean;
  showTrailFacts?: boolean;
  onChange: (rating: string) => void;
};

export default function WalkingEffortPicker({
  value,
  disabled,
  onChange,
  showTrailFacts = true,
}: Props) {
  const groupId = useId();
  const trail = useTrail();
  const route = trail.geography.mappedRouteInfo;
  const profile = profiles[trail.id];

  return (
    <>
      <fieldset className="walking-effort" disabled={disabled}>
        <legend>How much uphill walking feels comfortable?</legend>
        <div className="effort-options">
          {walkingEfforts.map(({ rating, label, example }, index) => {
            const id = `${groupId}-${index}`;
            const hasRating = rating !== undecidedEffort;
            return (
              <label className="effort-option" key={rating} htmlFor={id}>
                <input
                  id={id}
                  type="radio"
                  name={groupId}
                  value={rating}
                  checked={value === rating}
                  onChange={() => onChange(rating)}
                  aria-labelledby={`${id}-label`}
                  aria-describedby={
                    hasRating ? `${id}-example ${id}-rating` : `${id}-example`
                  }
                />
                <PlannerIcon choice={rating} />
                <span className="effort-copy">
                  <span className="effort-option-heading">
                    <strong id={`${id}-label`}>{label}</strong>
                    {hasRating && (
                      <span className="effort-rating" id={`${id}-rating`}>
                        {rating}
                      </span>
                    )}
                  </span>
                  <span className="effort-example" id={`${id}-example`}>
                    {example}
                  </span>
                </span>
              </label>
            );
          })}
        </div>
      </fieldset>
      {showTrailFacts && <aside
        className="effort-trail-facts"
        aria-label={`Walking on ${route.name}`}
      >
        <details>
          <summary>Footing &amp; shade</summary>
          <p>{trail.footing ?? profile.footing} {trail.light ?? profile.light}</p>
          <p className="effort-measurements">
            {route.durationLabel} walking · {route.elevationGainFeet} ft ({Math.round(route.elevationGainFeet * 0.3048)} m) uphill
          </p>
        </details>
      </aside>}
    </>
  );
}
