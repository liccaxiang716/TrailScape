import { assetUrl } from "../siteLocation";
import { useEffect, useId, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { ArrowLeftRight, Check, X } from "lucide-react";
import type { Preferences } from "../preferences";
import {
  displayWalkMiles,
  sourceWalkKey,
  walkDirection,
  walkKey,
  type TrailConfig,
} from "../trailCatalog";
import { routeFrame } from "../maps/routeFrame";
import { surfaceGrid } from "../maps/walkSurface";
import { makeTrailPlan } from "../planning/trailPlan";
import "./walk-comparison.css";

function WalkTrace({ walk }: { walk: TrailConfig }) {
  const { geographicRoute, geographicCheckpoints, mappedRouteInfo } =
    walk.geography;
  const source = sourceWalkKey(walk);
  const [west, south, east, north] = surfaceGrid(source).bounds;
  const { point } = routeFrame(geographicRoute, 250, 136, 17);
  const [left, top] = point([west, north]);
  const [right, bottom] = point([east, south]);
  const [startX, startY] = point(geographicRoute[0]);
  const points = geographicRoute
    .map((p) =>
      point(p)
        .map((n) => n.toFixed(1))
        .join(","),
    )
    .join(" ");
  return (
    <svg
      viewBox="0 0 250 136"
      role="img"
      aria-label={"Mapped route for " + mappedRouteInfo.name}
    >
      <image
        href={assetUrl(`/relief/${source}.webp`)}
        x={left}
        y={top}
        width={right - left}
        height={bottom - top}
        preserveAspectRatio="none"
      />
      <g fill="none" strokeLinejoin="round" strokeLinecap="round">
        <polyline points={points} stroke="#fff9e9" strokeWidth="3.8" />
        <polyline points={points} stroke="#91442c" strokeWidth="1.9" />
      </g>
      {geographicCheckpoints.map((stop) => {
        const [cx, cy] = point(stop.coordinates);
        return (
          <circle
            key={stop.id}
            cx={cx}
            cy={cy}
            r="2.6"
            fill="#fffaf0"
            stroke="#623423"
            strokeWidth="1.1"
          />
        );
      })}
      <circle
        cx={startX}
        cy={startY}
        r="4"
        fill="#214a42"
        stroke="white"
        strokeWidth="1.5"
      />
    </svg>
  );
}

type Props = {
  walks: TrailConfig[];
  selected: TrailConfig;
  preferences: Preferences;
  disabled?: boolean;
  onSelect: (id: string) => void;
};

export default function WalkComparison({
  walks,
  selected,
  preferences,
  disabled,
  onSelect,
}: Props) {
  const titleId = useId();
  const dialog = useRef<HTMLDialogElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const [isOpen, setOpen] = useState(false);
  useEffect(() => {
    if (isOpen && dialog.current && !dialog.current.open)
      dialog.current.showModal();
  }, [isOpen]);
  if (!walks.length) return null;
  if (walks.length === 1)
    return (
      <p className="single-walk-match">
        One walk fits your choices.
      </p>
    );
  function show() {
    setOpen(true);
  }
  function close() {
    dialog.current?.close();
  }
  return (
    <>
      <button
        ref={trigger}
        type="button"
        className="compare-matched-walks"
        disabled={disabled}
        onClick={show}
      >
        <ArrowLeftRight size={16} aria-hidden="true" /> Compare walks in{" "}
        {selected.name}
      </button>
      {isOpen &&
        createPortal(
          <dialog
            ref={dialog}
            aria-labelledby={titleId}
            className="walk-comparison-dialog"
            onClose={() => {
              setOpen(false);
              trigger.current?.focus();
            }}
          >
            <header className="walk-comparison-header">
              <div>
                <p>{selected.name}</p>
                <h2 id={titleId}>Compare your walks</h2>
              </div>
              <button
                type="button"
                onClick={close}
                aria-label="Close walk comparison"
              >
                <X size={20} aria-hidden="true" />
              </button>
            </header>
            <div
              className="walk-comparison-cards"
              style={{
                gridTemplateColumns:
                  "repeat(" + walks.length + ", minmax(0,1fr))",
              }}
            >
              {walks.map((walk, i) => {
                const info = walk.geography.mappedRouteInfo;
                const plan = makeTrailPlan(walk, preferences);
                const current = walkKey(walk) === walkKey(selected);
                const pauses = [...plan.stops].sort(
                  (a, b) => b.pauseMinutes - a.pauseMinutes,
                );
                const places = (pauses.length ? pauses : plan.moments).slice(
                  0,
                  2,
                );
                return (
                  <article
                    className="walk-comparison-card"
                    key={walkKey(walk)}
                    data-current={current}
                  >
                    <div className="walk-trace">
                      <WalkTrace walk={walk} />
                    </div>
                    <div className="walk-comparison-title">
                      <p className="walk-match-rank">
                        {i === 0 ? "Recommended" : walkDirection(walk)}
                      </p>
                      <h3>{info.name}</h3>
                    </div>
                    <div className="walk-comparison-copy">
                      <p className="walk-compare-metrics">
                        <strong>{displayWalkMiles(walk)} mi</strong> · ~
                        {plan.totalMinutes} min with stops
                      </p>
                      <p>
                        {info.difficulty} · {info.elevationGainFeet} ft gain
                      </p>
                      <div className="walk-compare-discoveries">
                        <h4>Along the way</h4>
                        <ul>
                          {places.map((p) => (
                            <li key={p.id}>
                              {p.place}
                              {p.pauseMinutes > 0 && (
                                <span> · {p.pauseMinutes} min</span>
                              )}
                            </li>
                          ))}
                        </ul>
                      </div>
                      {plan.matchedInterests.length > 0 && (
                        <div className="walk-compare-interests">
                          <h4>Time for</h4>
                          <p>{plan.matchedInterests.join(" · ")}</p>
                        </div>
                      )}
                      {plan.fitNotes.map((note) => (
                        <small key={note} className="walk-compare-fit-note">
                          {note}
                        </small>
                      ))}
                      <button
                        type="button"
                        disabled={disabled}
                        className="choose-compared-walk"
                        aria-pressed={current}
                        aria-label={(current ? "Keep " : "Use ") + info.name}
                        onClick={() => {
                          onSelect(walkKey(walk));
                          close();
                        }}
                      >
                        {current && <Check size={16} aria-hidden="true" />}
                        {current ? "Keep this walk" : "Use this walk"}
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          </dialog>,
          document.body,
        )}
    </>
  );
}
