import type { ReactNode } from "react";
import { mapInk } from "../maps/mapInk";

// Small field-guide illustrations paired with text labels in the walk planner.
const ink = "#314b43", pine = "#52745a", moss = "#94aa68";
const clay = "#b85d44", ochre = "#dfaa55", sky = "#70a2ae", cream = "#ffedc6";

function Birds() {
  return <>
    <path d="M4 31q13-5 30-4m-7 1 4 3" stroke={pine} fill="none"/>
    <path d="m10 21-5-5 9 1c2-2 4-3 7-4 0-4 4-6 7-4 3 2 3 5 1 8-2 6-7 9-13 8z" fill={ochre}/>
    <path d="m28 12 6 2-5 2" fill={clay}/><circle cx="26" cy="12" r="1.1" fill={ink} stroke="none"/>
    <path d="M12 18q5 6 11-2-5-1-11 2z" fill={pine}/><path d="m18 25-1 4m6-5-1 4" fill="none"/>
    <path d="M6 8c3-.1 4 1.1 4 3m0-1c1-3 3-4 5-4" stroke={sky} fill="none"/>
  </>;
}

function Binoculars() {
  return <>
    <path d="m7 20 5-12 5 1 1 14m7-14 5-1 5 13-11 3z" fill={pine}/>
    <path d="M16 16q4-3 9 0l1 5q-5-4-10 0z" fill={ochre}/>
    <ellipse cx="11.8" cy="23.7" rx="7.4" ry="6.5" fill={moss}/><ellipse cx="29.7" cy="23.7" rx="7.4" ry="6.5" fill={moss}/>
    <ellipse cx="11.8" cy="24" rx="4.8" ry="4" fill={sky}/><ellipse cx="29.7" cy="24" rx="4.8" ry="4" fill={sky}/>
    <path d="m9.3 23 2.8-1.4m15.2 1.4 2.8-1.4" stroke={cream} fill="none"/>
  </>;
}

function Peaks({ profile = 2 }: { profile?: number }) {
  const tops = [23, 16, 7];
  const y = tops[profile];
  return <>
    <circle cx="31" cy="8" r="4" fill={ochre} stroke="none"/>
    <path d={`M2 30 12 ${y + 4}l5 3L25 ${y}l12 ${30-y}z`} fill={moss}/>
    <path d={`M19 30 25 ${y}l12 ${30-y}z`} fill={pine}/>
    {profile === 2 && <path d="m21 14 4-7 5 9-5-3-2 2z" fill={cream}/>}
    <path d="M6 31q7-5 13-4" fill="none" stroke={clay}/>
  </>;
}

function Rocks() {
  return <>
    <path d="m3 28 2-10 7-5 6 3 2 13z" fill={ochre}/>
    <path d="m13 29 3-15 8-8 7 4 5 16-6 5z" fill="#d89679"/>
    <path d="m16 14 8 2 7-6m-7 6 2 14M5 18l7 4 1 7m9-17 3-3" fill="none"/>
    <path d="m21 24 6-4 6 2-1 5-7 3z" fill="#d5c9aa"/>
  </>;
}

function FieldBook() {
  return <>
    <path d="M5 8q7-3 14 1 7-4 16-2l-1 22q-8-2-15 2-7-4-15-2z" fill={clay}/>
    <path d="M5 6q6-2 14 2 8-4 15-2l-1 19q-7-1-14 3-6-3-14-3z" fill={cream}/>
    <path d="M19 9v18m-10-9 5 1m9-2 6-2m-6 6 5-1" fill="none"/>
    <path d="m10 14 2-4 4 6z" fill={moss}/><path d="m26 6 1 7 3-3 1 1V6" fill={clay}/>
  </>;
}

function Waterfall() {
  return <>
    <path d="m3 24 4-13 6-5 12 3 6-3 5 19-10 3z" fill="#abb5a2"/>
    <path d="m5 20 7-11 3 2-2 8m16-7 4 9" fill="none"/>
    <path d="M17 9q3 1 8 0c-2 7 1 13 3 16l-15 2c5-5 7-11 4-18Z" fill={sky}/>
    <path d="M19 10c2 6 0 10-2 14m5-13c-1 4 0 7 1 10" fill="none" stroke={cream} strokeWidth="1.8"/>
    <path d="M5 28q4-3 9-2 2-4 5-2 2-2 5 0 3-2 6 1 4 0 6 2-10 6-31 1Z" fill="#a7c9bf"/>
  </>;
}

function Camera() {
  return <>
    <path d="m5 12 6-1 3-5 9 1 3 4 7 1 1 16-29 1z" fill={ochre}/>
    <path d="m6 15 27-1v10L6 26z" fill={pine}/>
    <circle cx="20" cy="20" r="7" fill={cream}/><circle cx="20" cy="20" r="4.4" fill={sky}/>
    <path d="m18 19 2-1" stroke={cream}/><path d="M8 10v-2h4v3" fill={clay}/>
  </>;
}

function Sprig() {
  return <>
    <path d="M16 30q4-9 8-21m-5 14-7-5m10-1 7-6" fill="none"/>
    <path d="M18 24C9 25 5 20 5 14c8 0 13 2 13 10Z" fill={moss}/>
    <path d="M21 18c9 1 14-5 14-11-8-1-13 4-14 11Z" fill={pine}/>
    <path d="M21 13c-6-3-7-7-6-10 5 0 9 4 6 10Z" fill={ochre}/>
    <path d="m8 17 8 5m8-7 8-6" fill="none" stroke={cream}/>
  </>;
}

function RouteSketch({ kind }: { kind: "loop" | "return" | "any" }) {
  const line = kind === "loop" ? "M12 26C1 21 6 8 16 9s11-8 16 0 3 14-3 16-10-4-17 1Z"
    : kind === "return" ? "M8 27c-1-7 6-11 13-10s8-4 9-9"
    : "M7 27q7-2 8-9t12-11m-12 12c5-3 10-2 17-4";
  return <>
    <path d={line} fill="none" stroke={mapInk.route} strokeWidth="2.4"/>
    {kind === "return" && <path d="m23 7 7-1-1 7M14 25l-4 1 1-4" fill="none"/>}
    <circle cx={kind === "loop" ? 12 : 8} cy="27" r="3.3" fill={pine}/>
    {kind === "any" && <><circle cx="28" cy="7" r="2.4" fill={mapInk.discovery}/><circle cx="32" cy="15" r="2.4" fill={mapInk.discovery}/></>}
  </>;
}

function Thermos({ linger }: { linger?: boolean }) {
  return <>
    {linger && <><path d="M7 14c-3-4 4-4 2-8m4 6c-1-3 4-4 2-7" fill="none" stroke={sky}/><path d="M3 18h17l-2 8q-6 6-13-1z" fill={clay}/><path d="M20 18q8 0 2 6h-3" fill="none"/></>}
    <g transform={linger ? "translate(15,2) scale(.75)" : "rotate(12 20 18)"}>
      <path d="M15 5h10v5l2 3v16q-7 3-14 0V13l2-3z" fill={sky}/>
      <path d="M14 18h13v7H14z" fill={cream}/><path d="M15 5q5-2 10 0v5H15z" fill={pine}/>
    </g>
  </>;
}

function TrailWatch({ variant }: { variant: number }) {
  const hand = ["21 14", "26 20", "17 23"][variant];
  return <g>
    <path d="m15 5 1-3h9l1 4m-10 23 1 4h8l1-5" fill={clay}/>
    <circle cx="20" cy="18" r="12" fill={ochre}/><circle cx="20" cy="18" r="9" fill={cream}/>
    <path d="M20 10v1m8 7h-1m-7 8v-1m-8-7h1" stroke={pine}/>
    <path d={`M16 15l4 3L${hand}`} stroke={ink} strokeWidth="1.9" fill="none"/>
    <circle cx="20" cy="18" r="1.2" fill={ink} stroke="none"/>
  </g>;
}

function TrailSnack() {
  return <>
    <path d="m8 25 5-17q2-3 4 0l12 18-3 3-16-1z" fill={ochre}/>
    <path d="m11 22 4-11 10 13z" fill={cream}/>
    <path d="m9 26 19 1 2-8 3 5-3 7-20-1z" fill={pine}/>
    <circle cx="30" cy="14" r="5" fill={clay}/><path d="M30 9q0-4 4-5" stroke={pine} fill="none"/>
  </>;
}

function CompassBadge() {
  return <>
    <circle cx="20" cy="18" r="12" fill="#d9e6de"/><circle cx="20" cy="18" r="9" fill="none" stroke="#80978a"/>
    <path d="m26 10-4 10-8 6 4-11Z" fill={clay}/><path d="m20 18 2 2-8 6z" fill={cream}/>
  </>;
}

const pictures: Record<string, ReactNode> = {
  "Nature & Wildlife": <Binoculars />, "Scenic Views": <Peaks />, Geology: <Rocks />,
  "Local Stories": <FieldBook />, Waterfalls: <Waterfall />, Photography: <Camera />,
  "Plants & Trees": <Sprig />, Birdsong: <Birds />,
  "Under 1 hour": <TrailWatch variant={0}/>, "1–2 hours": <TrailWatch variant={1}/>, "2–4 hours": <TrailWatch variant={2}/>,
  Easy: <Peaks profile={0}/>, Moderate: <Peaks profile={1}/>, Challenging: <Peaks />, "No preference": <CompassBadge />,
  "Any shape": <RouteSketch kind="any"/>, Loop: <RouteSketch kind="loop"/>, "Out and back": <RouteSketch kind="return"/>,
  "Quick pauses": <Thermos />, Balanced: <TrailSnack />, "Linger longer": <Thermos linger/>,
};

export default function PlannerIcon({ choice }: { choice: string }) {
  const picture = pictures[choice];
  return picture ? <svg className="planner-stamp" viewBox="0 0 40 36" fill="none" stroke={ink}
    strokeWidth="1.25" strokeLinejoin="round" strokeLinecap="round" aria-hidden="true" focusable="false">{picture}</svg> : null;
}
