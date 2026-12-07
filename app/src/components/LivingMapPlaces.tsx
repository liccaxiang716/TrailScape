import { BookOpen, MessageSquare } from "lucide-react";
import type { TrailPlan } from "../planning/trailPlan";
import "./living-map-places.css";

type Props = {
  plan: TrailPlan;
  selectedIndex: number | null;
  practice: boolean;
  onPlace: (index: number) => void;
  onCollection?: () => void;
};

export default function LivingMapPlaces({plan, selectedIndex, practice, onPlace, onCollection}: Props) {
  return (
    <section className="living-map-places" aria-label="Living map places">
      <h2>Hiker notes</h2>
      <p>Tap a place to read what hikers noticed there.</p>
      <ol aria-label="Places on this walk">
        {plan.moments.map(moment => (
          <li key={moment.id}>
            <button
              type="button"
              aria-label={`Read observations at ${moment.place}`}
              aria-pressed={selectedIndex === moment.index}
              onClick={() => onPlace(moment.index)}
            >
              <span className="living-map-number" aria-hidden="true">{String(moment.index + 1).padStart(2, "0")}</span>
              <span className="living-map-label">
                <strong>{moment.place}</strong>
                <small>{moment.kind}</small>
              </span>
              <MessageSquare size={17} aria-hidden="true" />
            </button>
          </li>
        ))}
      </ol>
      <p className="living-map-contribution">
        {practice ? "Practice notes stay on this device." : "To share a note, sign in and check in there."}
      </p>
      {onCollection && (
        <button type="button" className="living-map-collection" onClick={onCollection}>
          <BookOpen size={17} aria-hidden="true" />
          {practice ? "My practice journal" : "My field journal"}
        </button>
      )}
    </section>
  );
}
