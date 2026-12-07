import { useId } from "react";
import type { Preferences, RouteShape, StopStyle } from "../preferences";
import PlannerIcon from "./PlannerIcon";

const shapes = [
  { value: "any-shape", label: "Any shape", hint: "Compare circuits and return walks." },
  { value: "loop", label: "Loop", hint: "Follow a circuit back to the trailhead." },
  { value: "out-and-back", label: "Out and back", hint: "Return along the path you came on." },
] as const;

const styles = [
  { value: "quick-pauses", label: "Quick pauses", hint: "Plan about two minutes per stop." },
  { value: "balanced", label: "Balanced", hint: "Share your time between walking and stops." },
  { value: "linger", label: "Linger longer", hint: "Spend more of your time at a few places." },
] as const;

type Props = {
  preferences: Preferences;
  disabled: boolean;
  onChange: (change: (previous: Preferences) => Preferences) => void;
};

function ChoiceRow<T extends RouteShape | StopStyle>({ title, options, value, onSelect, disabled }: {
  title: string;
  options: readonly { value: T; label: string; hint: string }[];
  value: T;
  onSelect: (value: T) => void;
  disabled: boolean;
}) {
  const hintId = useId();
  return <fieldset className="planning-question" disabled={disabled} aria-describedby={hintId}>
    <legend>{title}</legend>
    <div className="planner-style-row">{options.map(option => (
      <button type="button" key={option.value} data-choice-icon={option.value}
        aria-pressed={value === option.value} onClick={() => onSelect(option.value)}>
        <PlannerIcon choice={option.label} /><span>{option.label}</span>
      </button>
    ))}</div>
    <p className="planner-style-hint" id={hintId}>{options.find(option => option.value === value)?.hint}</p>
  </fieldset>;
}

export default function PlannerStyleChoices({preferences, onChange, disabled}: Props) {
  return <div className="planner-style-choices">
    <ChoiceRow title="Route shape" options={shapes} value={preferences.routeShape ?? "any-shape"} disabled={disabled}
      onSelect={routeShape => onChange(previous => ({...previous, routeShape}))}/>
    <ChoiceRow title="Stop style" options={styles} value={preferences.stopStyle ?? "balanced"} disabled={disabled}
      onSelect={stopStyle => onChange(previous => ({...previous, stopStyle}))}/>
  </div>;
}
