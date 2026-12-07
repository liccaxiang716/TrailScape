import { useId } from "react";
import { Check, MapPin, X } from "lucide-react";
import PlannerIcon from "./PlannerIcon";
import {
  chosenInterests,
  themes,
  toggleInterest,
  type Preferences,
} from "../preferences";
import { trails } from "../data";
import PlannerStyleChoices from "./PlannerStyleChoices";
import "./planner-preferences.css";

type Place = { id: string; title: string };
type Props = {
  preferences: Preferences;
  places: Place[];
  disabled: boolean;
  onChange: (change: (previous: Preferences) => Preferences) => void;
};
const minuteOptions = Array.from({ length: 46 }, (_, i) => 15 + i * 5);
const mileOptions = Array.from({ length: 48 }, (_, i) => (i + 1) / 4);

export default function PlannerPreferences({
  preferences,
  places,
  disabled,
  onChange,
}: Props) {
  const id = useId();
  const interests = chosenInterests(preferences);
  const stops = preferences.mustSee ?? [];
  const available = places.filter((place) => !stops.includes(place.id));

  return (
    <div className="planner-preferences">
      <fieldset className="planning-question" disabled={disabled}>
        <legend>Time, including stops</legend>
        <div className="choice-row duration">
          {trails[0].durationOptions.map((duration) => {
            const selected =
              !preferences.maxMinutes && preferences.duration === duration;
            return (
              <button
                type="button"
                className={"choice" + (selected ? " active" : "")}
                key={duration}
                aria-pressed={selected}
                onClick={() =>
                  onChange((previous) => ({
                    ...previous,
                    duration,
                    maxMinutes: undefined,
                  }))
                }
              >
                <PlannerIcon choice={duration} /><span>{duration}</span>
              </button>
            );
          })}
        </div>
        <div className="planner-limits">
          <label htmlFor={id + "-minutes"}>
            Exact time limit
            <select
              id={id + "-minutes"}
              value={preferences.maxMinutes ?? ""}
              onChange={(event) => {
                const maxMinutes = Number(event.target.value) || undefined;
                onChange((previous) => ({
                  ...previous,
                  maxMinutes,
                  duration:
                    maxMinutes === undefined
                      ? previous.duration
                      : maxMinutes < 60
                        ? "Under 1 hour"
                        : maxMinutes <= 120
                          ? "1–2 hours"
                          : "2–4 hours",
                }));
              }}
            >
              <option value="">Use time window</option>
              {minuteOptions.map((n) => (
                <option key={n} value={n}>
                  {n} min
                </option>
              ))}
            </select>
          </label>
          <label htmlFor={id + "-miles"}>
            Distance limit
            <select
              id={id + "-miles"}
              value={preferences.maxMiles ?? ""}
              onChange={(event) => {
                const maxMiles = Number(event.target.value) || undefined;
                onChange((previous) => ({ ...previous, maxMiles }));
              }}
            >
              <option value="">Any distance</option>
              {mileOptions.map((n) => (
                <option key={n} value={n}>
                  {n} mi
                </option>
              ))}
            </select>
          </label>
        </div>
      </fieldset>
      <fieldset className="planning-question" disabled={disabled}>
        <legend>Interests (up to 3)</legend>
        <div className="theme-choices">
          {themes.map((theme) => {
            const selected = interests.includes(theme);
            return (
              <button
                type="button"
                key={theme}
                aria-pressed={selected}
                disabled={!selected && interests.length >= 3}
                className={selected ? "active" : ""}
                onClick={() =>
                  onChange((previous) => toggleInterest(previous, theme))
                }
              >
                <PlannerIcon choice={theme} />
                <span>{theme}</span>
                {selected ? (
                  <Check size={14} aria-hidden="true" />
                ) : (
                  <span className="radio-circle" />
                )}
              </button>
            );
          })}
        </div>
        {interests.length > 1 && (
          <label className="planner-select-label" htmlFor={id + "-priority"}>
            Top interest
            <select
              id={id + "-priority"}
              value={preferences.theme}
              onChange={(event) => {
                const theme = event.target.value;
                onChange((previous) => ({
                  ...previous,
                  theme,
                  interests: [
                    theme,
                    ...chosenInterests(previous).filter((t) => t !== theme),
                  ],
                }));
              }}
            >
              {interests.map((theme) => (
                <option key={theme}>{theme}</option>
              ))}
            </select>
          </label>
        )}
      </fieldset>
      <PlannerStyleChoices preferences={preferences} disabled={disabled} onChange={onChange} />
      <fieldset
        className="planning-question planner-required"
        disabled={disabled}
      >
        <legend>Must-see places</legend>
        <label className="planner-place-select">
          <MapPin size={16} aria-hidden="true" />
          <select
            aria-label="Add a must-see place"
            value=""
            disabled={!available.length}
            onChange={(event) => {
              const place = event.target.value;
              if (place)
                onChange((previous) => ({
                  ...previous,
                  mustSee: [...new Set([...(previous.mustSee ?? []), place])],
                }));
            }}
          >
            <option value="">
              {available.length ? "Add a place…" : "All places selected"}
            </option>
            {available.map((place) => (
              <option key={place.id} value={place.id}>
                {place.title}
              </option>
            ))}
          </select>
        </label>
        {stops.length > 0 && (
          <ul className="planner-places">
            {stops.map((id) => {
              const title =
                places.find((place) => place.id === id)?.title ?? id;
              return (
                <li key={id}>
                  <button
                    type="button"
                    aria-label={"Remove " + title}
                    onClick={() =>
                      onChange((previous) => ({
                        ...previous,
                        mustSee: previous.mustSee?.filter((p) => p !== id),
                      }))
                    }
                  >
                    {title}
                    <X size={14} aria-hidden="true" />
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </fieldset>
    </div>
  );
}
