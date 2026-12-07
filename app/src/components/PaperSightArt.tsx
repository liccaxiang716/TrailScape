const cream = "#fafbf6";

function Waterfall() {
  const ridge = "M3 36l4-10 4-3 4-10 8-6 8 1 4 4 8-6 6 2 3 9 5 4 4 15-9 4-19-1-19 2z";
  return (
    <g strokeLinejoin="round" strokeLinecap="round">
      <path d={ridge} fill="#a7b8a8" stroke={cream} strokeWidth="4" />
      <path d={ridge} fill="none" stroke="#4a605b" strokeWidth="1.15" />
      <path d="m4 35 6-8 3-2 5-12 6-4-2 9-5 12-2 7z" fill="#748b7e" />
      <path d="m16 34 4-12 4-5 3-8 4 1 4 5-4 16z" fill="#d7cfb2" />
      <path d="m36 15 8-7 4 1 3 9 6 5 3 11-9-5-5-12z" fill="#dcd5ba" />
      <path d="m40 15 4-2 3 9 6 7 4 7-14-2-5-4z" fill="#798f81" />
      <path d="M29 12q4 1 10-1c-3 4-3 9-2 14 .9 6 1 9 3 13l-15 1c3-5 5-11 5-18q.2-6-1-9z" fill="#39828b" />
      <path d="M31.1 13.2q2.3.3 5.2-.5c-2.5 5-1.8 9.4-1.5 14.4.2 4.2 0 6.4 1.8 10.3l-8.3.2c3.3-5.2 4.1-15.8 3.5-20.2z" fill="#f8f7df" />
      <path d="m31.4 33.6 1.7-7.8m3 1 .1 3.5" fill="none" stroke="#80b5b5" strokeWidth="1.25" />
      <path d="M12 39.3c5.5-1.7 9-2 12.3-1.9-1-2 1-3.3 3.3-2.2.1-2.4 3-3.1 4.8-.6 1.3-2.9 4.5-2.8 5.6.1 2.8-1.9 4.9 0 4.4 2.1 4.7-.4 8.6.3 13.6 1.9-3.9 2.2-12.8 3.4-21.2 3.9-6.7.4-14.6-.1-22.8-1.5z" fill="#8cbfba" stroke={cream} strokeWidth="1.8" />
      <path d="m24 40.1 8.3-.2m4.5-1 6.4-.4m-18-7.3-1.2-1.4m17.1 1.2 1.4-1.7" stroke="#3f7778" strokeWidth="1.3" fill="none" />
      <path d="m13.3 23.8 3.5-8m31.5 6.9 3.5 4.2" stroke="#f2ebd1" strokeWidth="1.3" />
    </g>
  );
}

function Boulders() {
  const outcrop = "M3 38q.7-7 7.5-10.3c-.5-5.2 2.1-9.1 6.7-11 2.2-5.4 7.2-8.3 13.1-8.1 5.8.1 10.4 3.7 11.7 9.7 7.4-1 12.3 4 12.4 10.3 4.2 1.3 6.9 4.4 7.2 9-8.5 4.3-17 4.6-29.1 3.7-11.2 1.6-23.4.4-29.5-3.3z";
  return (
    <g strokeLinejoin="round" strokeLinecap="round">
      <path d={outcrop} fill="#c0b3a4" stroke={cream} strokeWidth="4" />
      <path d={outcrop} fill="none" stroke="#665f5a" strokeWidth="1.3" />
      <path d="M18.8 16.6c2.6-5.5 10-8.8 16.4-5-4.4.1-8.5 3.1-10.4 7.3z" fill="#ded5c6" />
      <path d="M33.9 10.2q5.5 3.1 7.7 9.5l-5.8 8.5-9.8 1.6 1.1-5.3 7.8-6.9z" fill="#998980" />
      <path d="M11.6 27.5c-.5-6.8 3.4-10.5 8.1-10.1 4.8.6 8.2 4.2 8.3 9.9l-3.6 6.5-11.1-2.7z" fill="#cbbeaf" stroke="#827870" strokeWidth="1.1" />
      <path d="M4 37.5c.3-4.4 3.8-8.6 8-9.8 5.6-1.1 10 2.1 11.5 7.7-5.2-.4-9.1.7-12.6 3.9z" fill="#d5c9b9" />
      <path d="M11 39.6c3.7-4 7.2-5.1 12.1-5.1l3.9-6.9c4.4-2.9 9.9-1.7 13 2.5l-2.1 4.3-9.4 5.7-8.2.5z" fill="#8d8077" />
      <path d="M35.6 26.6c.1-3.9 3.3-8 7.3-8 4.7-.5 9.1 2.7 10.7 8.3l-4.9 2.3-8.8-.5z" fill="#d4cabc" stroke="#7e766e" strokeWidth="1" />
      <path d="M31.6 39.8c2.6-2.6 4.5-3.5 7.7-4.1.3-4.8 4.4-8.6 9-8.6 5.7-.1 10.8 4.2 12.4 9.8l-7-.1-8.3 3.5z" fill="#b1a296" />
      <path d="m7.1 36.4 3.3-4m10.8-7.9 2.3 2.7m19.3 7.6c1.1-2.1 3.2-3.6 5.6-3.9" stroke="#e1d8cb" fill="none" strokeWidth="1.45" />
      <path d="m15.7 40.1 6.2-.6m24-.2 5.7-2M5 41.9l4.1.7" stroke="#716b65" fill="none" strokeWidth="1.15" />
    </g>
  );
}

function SkullRock() {
  const dome = "M6.8 35.2C7.7 25.5 12 14 22.2 9.9c4.7-5.2 12.2-7.3 19.2-4.4 8 1.8 13 7.7 13.5 14.9.4 5.1-1.7 9.1-3.5 11.9l3.1 3.9-6.1 3.8-12.2 1.8-17.3-1.6z";
  return (
    <g strokeLinejoin="round" strokeLinecap="round">
      <path d={dome} fill="#bfb2a5" stroke={cream} strokeWidth="4" />
      <path d={dome} fill="none" stroke="#635b57" strokeWidth="1.3" />
      <path d="M9 33.6c1.9-11 6.2-17.7 14.3-22.6 5-4.6 12.3-6.9 18.9-4.3-8.3-.2-13.4 4-17 10.6-5.7 1.5-10.6 8.1-11.5 16.2z" fill="#dad1c3" />
      <path d="M43.8 7.4c7.5 2.8 10 8.9 9.9 14.2-.3 5.7-3.2 10.8-7 13.2l-9.5 1.9 1.4-6.6 7.3-4.7c3.9-6 3-13.2-2.1-18z" fill="#9e9087" />
      <path d="M18.9 22.8c2.4-5.2 8.7-8.2 12.2-5.8 1.8 1.4.8 5.7-2.2 8.3-2.5 2.2-7.1 3.8-9.7 2.4-1.4-.8-1.4-3 .1-5z" fill="#625a57" />
      <path d="M37.7 17.5c2.3-2.8 6.8-3.9 8.2-1.7 1.8 2.5-.3 6.7-3.5 8.1-2.4 1.2-5 .2-5.5-2.2-.4-1.5-.1-2.9.8-4.2z" fill="#635b58" />
      <path d="M30 30.4c1.4-1.2 3.1-4.6 4.1-5.5 1-.7 2.7 2.8 3.1 5.4l-3.7 1.5z" fill="#766c65" />
      <path d="M17.7 26.6c.4 3.7 5 4.3 9.1 1.7m14.2-3c3.2.2 5.2-2 6.7-4.8" fill="none" stroke="#dfd6c8" strokeWidth="1.55" />
      <path d="M2.8 38.3c.2-4.3 4.7-7.9 8.6-7.4 4 .3 6.8 3.1 8 7l-5.7 2.4zm38.7.7c2-3.9 6.5-6.1 10-5.5 3.7.6 5.4 3.2 6.3 5.3l3 .8c-4.9 2.4-13.3 2.9-19.3-.6z" fill="#a89b90" stroke={cream} strokeWidth="1.3" />
      <path d="m8 39.3 4 .4m8.7-3 5.3.8m20.3 2.2 5.5-.8" stroke="#7a726c" strokeWidth="1.25" fill="none" />
    </g>
  );
}

function SeasonalLake() {
  const valley = "m2 32 7-11 5-7 5-1 4 5 9 6 7-4 4-6 7 2 6 8 5 8-5 4-21 3-22-2z";
  return (
    <g strokeLinejoin="round" strokeLinecap="round">
      <path d={valley} fill="#b6c2b3" stroke={cream} strokeWidth="3.6" />
      <path d={valley} fill="none" stroke="#5c7367" strokeWidth="1.2" />
      <path d="m4 30 7-9 4-6 3-1-2 8-6 9zm35-8 5-6 5 1-2 4-6 4z" fill="#e5d9bc" />
      <path d="m18 15 6 11 8 5-13-3-6 1 4-7zm32 3 6 7 3 6-9-3-6 1 7-4z" fill="#8e9d8d" />
      <path d="M3 32c7.6-5.2 13.4-5.9 20.5-3.4 7.8 2.4 11.4 1.2 17.8-.7 7.1-2 13.7.1 19.5 4.4l-9.6 4.5-28.5 3.6-14-4.1z" fill="#9eae81" />
      <path d="M6.6 34.4c7.2-1.5 19.6-2.4 30.8-1.5 9.4.7 12.7-.3 19.1-2.1l4.5 2.5-8.1 4.3-14.4 1.2-17 2.6z" fill="#e6cca2" />
      <path d="M12 32.8q9.3-1.9 18.1-.7c4.6.5 11.5-.7 17.6-.6l5.4.5c-6.1 1.7-8.5 1.6-14.8 2-8.2.2-8 1.1-15.4.8z" fill="#579697" />
      <path d="m23 32.6 6 .1m6.5.2 5.5-.4" stroke="#e4f4e6" fill="none" strokeWidth="1.2" />
      <path d="m6.8 37.6 2.6.1m1.6 2.8 4.5-.3m26.7.1 7.8-.9" stroke="#918562" fill="none" strokeWidth="1.2" />
      <path d="m4.8 33.7 1.5-4.4.9 3.3 2.4-2.9-1.4 4.4zm47.4 2.9 1.6-5 1.1 3.3 2.8-2.5-1.8 4.1z" fill="#5e7257" />
    </g>
  );
}

function RidgeView() {
  const ranges = "m2.4 28 6-4.5 3.1.8 7.8-7.7 5.4 1.2 4.1-2.7 6.9 5 4.1-.7 3.6-4.1 3.7 3.2 5.6.7 8.8 7.8-2.1 4.3-9.4 3.1-14 3.5-17.3 1.1-11.5-4z";
  return (
    <g strokeLinejoin="round" strokeLinecap="round">
      <circle cx="40" cy="10" r="5.4" fill="#e6e9d3" stroke={cream} strokeWidth="2" />
      <path d={ranges} fill="#bcacaa" stroke={cream} strokeWidth="3.6" />
      <path d={ranges} fill="none" stroke="#746969" strokeWidth="1.05" />
      <path d="m3.9 28 8.3-3.6 4.3.7 5.4-3.4 8.4 3 5.3-2.1 8 2.2 7.1-3.2 5.5 1.5 5.3 4.3-4.5 3.6-14.6 2.7-12.3 4.2-15.8-2.5z" fill="#a28d83" />
      <path d="M4 29.3q11-3 20.5-1.4c8.4 1.4 11.7-.4 19.2-1.5q6.2-.8 15.8 1.8l-9.6 5.3-17.3 4.9-17.8-2.7z" fill="#e5c497" />
      <path d="M4.5 30.8c9.4.6 13.5.2 20 .7 7.6.5 13.7-2.9 22.4-3.2-6.9 1.9-10.2 4.2-14.3 5.7l-11.5 2.3-9.7-2.4z" fill="#b69a72" />
      <path d="m3.1 35.2 6.5-3.9 7.6 1.1 4.8 2.4 5.8.7 5 2.5 5.3.5 2.7 2.1-16.7 1.7-13.5-2.1z" fill="#93775b" stroke={cream} strokeWidth="1.6" />
      <path d="m9.4 34.3 5.7.1 4.9 2.5m23-5.4 4.9-1m-32.3-5.7 4.5-3.5" fill="none" stroke="#eed2a8" strokeWidth="1.2" />
    </g>
  );
}

function GraniteCrag() {
  const crag = "m3.4 38 5.8-6.2 1.2-5.6 6.8-5.7 1.9-6.6 5.5-2.5 1.2-5.1 5.3-.8 3.3 7 5.5-4.6 3.6 2.4 1.5 9.3 4-.7 4.9 7.2-.8 3.9 4.2 1.6 3.5 7-12.1 1-10 2.4-18.8-1.2-10-.6z";
  return (
    <g strokeLinejoin="round" strokeLinecap="round">
      <path d={crag} fill="#b6a99d" stroke={cream} strokeWidth="4" />
      <path d={crag} fill="none" stroke="#69615b" strokeWidth="1.3" />
      <path d="m10.6 31.2 2-4.9 6.6-5.2L21 15l4.6-2.6 1.6-5.1 3.1-1.1-2 12.7-4.6 2.6-2.5 8.6-6.6 3.4z" fill="#dbd2c3" />
      <path d="m30.7 7.7 3.5 6.2-.7 5.2-2.2 2.9-.8 8.4-5.7 4.7-9.6 2.1 6-5.2 4.3-10.1 3.5-3.1z" fill="#8c7e76" />
      <path d="m35.4 15.4 4.8-5.6 1.7 1.6.9 8.9-3.2 4.9-3.7.6 2.6-6.1z" fill="#d6cab9" />
      <path d="m43.8 17.6 1.7 4.4 3.2-1.9 4 6.2-1.1 4.4-6.4 2.1-7 6.3-7.8.2 6.5-7.3 3.1-6z" fill="#8b7f78" />
      <path d="m5.8 37.9 6.1-4.6 4.5 1-2.7 3-5.2 1.8zm38.4-.8 6.4-5.2 5.1.4 3 5.3-6.6-.9-4.8 3.3-7.2.2z" fill="#c6baab" />
      <path d="m27.6 23.9 3.9-1.8m1 8.2 4-3.9 2.6-.4m5.7 11.6 3.3-3.2" fill="none" stroke="#726963" strokeWidth="1.2" />
    </g>
  );
}

function Woodland() {
  return (
    <g strokeLinejoin="round" strokeLinecap="round">
      <path d="M3 39c7-6.3 13.4-9.1 23.3-5.8 7-1.8 12.2-2.5 17.3-.6 6.3-.3 11.7 1.6 16.8 5.3-9.1 3.7-18.4 4.3-29.4 4.1C19.2 43 10 42.5 3 39z" fill="#c3c39a" stroke={cream} strokeWidth="3" />
      <path d="M36.7 36.9v-3.4l-5.3.6 3.4-5.1-2.2.2 3-5.1-1.7.3 3.8-10.6 3.4 8.7-1.2-.3 3.5 5.9-2-.3 3.2 5-5.7 1v3.8z" fill="#829884" />
      <path d="M17.2 38.8v-5.3l-7.4 1.3 5.2-7.3-3.2 1 4.7-7.8-2.8.9L19.8 6l5 14.1-1.9-.5 4.7 7.6-2.9-.5 4.4 7.1-8.4-.6v5.7z" fill="#547a68" stroke={cream} strokeWidth="2" />
      <path d="m19.7 8.9-.7 11.9-3.5 4.7 3.4-1.5-.5 4.3-4.4 3.3 5.3-1.2-.5 7" fill="#355c50" />
      <path d="M44.4 39.5v-3.8l-6 .8 4.1-6.1-2.4.5 3.6-5.6-1.9.4 4.6-12.2L50.5 25l-1.6-.6 3.9 6.1-2.4-.3 4 6.1-7-.7.1 4z" fill="#527968" stroke={cream} strokeWidth="1.65" />
      <path d="m46.5 16.4-.7 10.8-2.4 3.1 2.3-.5-.3 4.1-3.1 1.5 4-.5-.2 3.7" fill="#335b50" />
      <path d="m8.2 40.1 4.8.1m11.4-.6 5.4.2m20.8.4 4.5-.6" stroke="#849378" strokeWidth="1.2" fill="none" />
    </g>
  );
}

const crown = "m0 .5-4.4 2.1 1.8-3-4.9-.5 4.6-1-4.1-2.9 5.1 1.1-2.2-4.4 3.8 3.1.5-6.1 1.7 5.1 3.3-4.2-.7 5.5 4.2-2.3-2.7 4 5 .2-4.4 2 3.6 1.2-6.3.5z";

function JoshuaTree() {
  const trunk = "M23.3 41.6c2.3-3 3.2-6.4 3.1-10l-.3-5.9-8.6-4c-2.4-1.5-4.1-3.7-4.1-6.8l.1-3.4 3.7.1.5 3.4c.1 1.5 1.3 2.9 2.6 3.6l5.9 2.3 2.6-8.6.3-6.6 4.3-.2.1 8.8-2.2 9.5.7 3 7.4-3.3c1.8-.9 3.2-2.5 3.4-4.9l.4-6 3.9.2-.2 7.2c-.1 3.7-2.1 6.4-5 8.1l-9.1 4.4c-.1 3.5.4 6.6 1.8 9.2z";
  return (
    <g strokeLinejoin="round" strokeLinecap="round">
      <path d="M5 40.2c7.5-2.7 16.3-1.7 22.6-2.3 9.8-.8 16.5 1 31.5 2.5-9 1.9-13.7 2.1-25.1 2.4-12.5.9-22.9.4-29-2.6z" fill="#d1b88e" stroke={cream} strokeWidth="2" />
      <path d={trunk} fill="#8b674b" stroke={cream} strokeWidth="3" />
      <path d={trunk} fill="none" stroke="#6d5a42" strokeWidth="1.25" />
      <path d="m27.2 38.2 3.1-3.5m-2.5.4 2.2-2.4m-1.5-4.6 2.2-2m-11-6.2 2.1.8" stroke="#dbc38b" strokeWidth="1.3" fill="none" />
      <g fill="#496657" stroke={cream} strokeWidth="1.5" paintOrder="stroke">
        <path d={crown} transform="translate(15.4 13) scale(.88)" />
        <path d={crown} transform="translate(31.3 8.3) scale(1 .79)" />
        <path d={crown} transform="translate(44.9 14.6) scale(.89)" />
      </g>
      <path d="m11.6 9.8 3.4 2.2m13.5-7.4 2.8 2.9m13.7 5.7 3.4-3.7" stroke="#b6af79" strokeWidth="1.15" fill="none" />
      <path d="m8 41.3 4.3.4m28.7-.2 4.9-.4" stroke="#9c8664" strokeWidth="1.1" fill="none" />
    </g>
  );
}

const illustrations = {
  waterfall: Waterfall,
  woodland: Woodland,
  "joshua-tree": JoshuaTree,
  boulders: Boulders,
  "skull-rock": SkullRock,
  "seasonal-lake": SeasonalLake,
  "ridge-view": RidgeView,
  "granite-crag": GraniteCrag,
};

export type PaperSightKind = keyof typeof illustrations;

/** Map-space artwork in a 64 × 48 box. Its parent supplies the sight name and position. */
export default function PaperSightArt({ kind }: { kind: PaperSightKind }) {
  const Illustration = illustrations[kind];
  return <g aria-hidden="true"><Illustration /></g>;
}
