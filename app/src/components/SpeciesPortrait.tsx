import type { ReactNode } from "react";
import type { FieldSpecies } from "../planning/fieldSpecies";

// Original two-scale specimen art. The principal field mark stays visible at pin size.
function Habitat({ sky, ridge, ground }: { sky: string; ridge: string; ground: string }) {
  return <>
    <rect x="1" y="1" width="78" height="66" rx="10" fill={sky} />
    <path d="M1 45c12 1 17-8 28-9s22 6 32 0l18-9v29c0 6-4 11-11 11H12C5 67 1 63 1 56Z" fill={ridge} />
    <path d="M1 55c15-4 27 1 42-2 13-2 25-3 36-1v5c0 6-4 10-10 10H11C4 67 1 63 1 56Z" fill={ground} />
  </>;
}

function Jay() {
  return <>
    <Habitat sky="#e1edf1" ridge="#b1ccc6" ground="#88ac9c" />
    <path d="M5 59q33-9 67-3m-42-2-9-6" fill="none" stroke="#705145" strokeWidth="3" strokeLinecap="round"/>
    <path d="m40 43-2 10-6 2m15-10-1 8 6 1" fill="none" stroke="#363e40" strokeWidth="2.3"/>
    <path d="M37 33 9 45l-5 7 33-8Z" fill="#264b80"/>
    <path d="m7 47 31-12-7 7-26 8z" fill="#3278a3"/>
    <path d="M52 13c5 0 10 4 10 9 0 4-3 6-5 9-2 8-3 17-13 17-8 0-14-4-17-9l9-11c3-5 5-10 11-12L42 3l9 8-2-5Z" fill="#26373f"/>
    <path d="M26 36c6-4 14-7 17-11 3 5 7 9 14 8-2 9-5 16-14 16-9-1-14-5-17-13Z" fill="#3889c2"/>
    <path d="M22 39c6-10 15-15 26-15-1 8-6 14-16 17l-12 2Z" fill="#28669d"/>
    <path d="m29 37 6-2m-2 4 5-2m-9 1-3 1" fill="none" stroke="#78bbd1" strokeWidth="1.5" strokeLinecap="round"/>
    <path d="m60 20 12 3-12 3Z" fill="#263536"/><path d="m49 15 5 2" stroke="#5ba5cc" strokeWidth="2.2" strokeLinecap="round"/>
    <circle cx="56.4" cy="19.5" r="1.7" fill="#131f26"/><circle cx="56.9" cy="19" r=".7" fill="#e2eff0"/>
  </>;
}

function Woodpecker() {
  return <>
    <Habitat sky="#dce8de" ridge="#c1d4bf" ground="#96b496"/>
    <path d="M57 1h12c6 0 10 4 10 10v45c0 7-4 11-10 11H57c3-12 4-21 3-34Z" fill="#9c6954"/>
    <path d="m63 3 3 17-2 10m6 6-1 12 2 6m4-39-2 6" stroke="#785341" strokeWidth="2" fill="none" strokeLinecap="round"/>
    <circle cx="66" cy="35" r="1.8" fill="#674c39"/><circle cx="73" cy="40" r="2.2" fill="#674c39"/>
    <path d="M29 43 17 61l13-7 8-11Z" fill="#273635"/>
    <path d="M50 12c7 3 8 13 3 18-2 2-2 9-5 14-4 8-12 10-20 7-5-3-5-10-2-17l6-13c2-7 9-13 18-9Z" fill="#202d30"/>
    <path d="M47 32c2 4 3 8 2 12-3 8-12 11-19 7 7-2 11-9 12-16Z" fill="#f5eedc"/>
    <path d="M40 11c5-3 12-1 14 3l-1 3-13 1-6 4 1-6Z" fill="#c44735"/>
    <path d="M42 16c5-2 10-1 13 2l-1 4-6-1-2 2 4 4-4 4c-7 0-11-4-11-8 2-4 4-6 7-7Z" fill="#f8efce"/>
    <path d="M35 28c3 1 5 3 6 6-1 6-6 15-14 17l-1-6Z" fill="#354750"/>
    <path d="m28 44 5-8 3-1-3 8Z" fill="#e7e9db"/>
    <path d="M54 19 66 17l-12 7Z" fill="#323e40"/>
    <circle cx="48.7" cy="19.9" r="2.2" fill="#303736"/><circle cx="48.7" cy="19.9" r=".95" fill="#e6e0cd"/>
    <path d="m47 40 6 1 6-4 3 .4m-15 7 6 2 5-3.5 3 1" fill="none" stroke="#6b6559" strokeWidth="2" strokeLinecap="round"/>
  </>;
}

function Dipper() {
  return <>
    <Habitat sky="#e0eced" ridge="#b8ced0" ground="#84b9bd"/>
    <path d="m5 53 8-8 17-1 13 8-2 3H6Zm30 5 5-8 15-5 12 4 7 9Z" fill="#8b9289"/>
    <path d="M3 58q9-3 20 0t20 1m11 3q8-3 19-1" stroke="#f7fbef" strokeWidth="1.9" fill="none" strokeLinecap="round"/>
    <path d="m38 39-2 10-5 1m15-9-1 7 5 2" fill="none" stroke="#936b62" strokeWidth="2"/>
    <path d="M24 29c3-6 7-8 12-10 2-8 9-13 18-10 6 2 8 7 7 13-1 8-7 11-10 17-2 5-9 8-16 6-7-2-11-7-14-11l-11-7 2-6Z" fill="#596870"/>
    <path d="M36 19c3-8 9-13 18-10 6 2 8 7 7 13-1 5-4 8-7 10-5-4-10-9-18-13Z" fill="#575a58"/>
    <path d="M18 31q10-11 27-9-5 13-18 16Z" fill="#465963"/>
    <path d="m23 32 10-5m-6 7 8-4" fill="none" stroke="#859195" strokeWidth="1.3" strokeLinecap="round"/>
    <path d="m59 17 10 5-10 1z" fill="#2b373e"/><circle cx="54" cy="17.2" r="1.9" fill="#202b31"/><circle cx="54.5" cy="16.7" r=".65" fill="#e6eee8"/>
  </>;
}

function Quail() {
  return <>
    <Habitat sky="#f6ead7" ridge="#e3c3a0" ground="#c79f7a"/>
    <path d="M12 55q24-3 50-1" fill="none" stroke="#ab8a6d" strokeWidth="2.5" strokeLinecap="round"/>
    <path d="m37 45 1 8-6 2m15-11-1 9 5 1" fill="none" stroke="#7b6d59" strokeWidth="2"/>
    <path d="M27 29 9 27l-4 5 20 6Z" fill="#5b6870"/>
    <path d="M18 37c2-8 11-13 22-15 6-1 6-8 11-11 8-4 14 1 14 10 1 4-1 7-5 11-1 12-12 19-25 18-10 0-17-4-17-13Z" fill="#829194"/>
    <path d="M46 32c6-1 9-3 15-7 1 8-2 14-7 20-6 4-12 6-19 5 4-8 8-13 11-18Z" fill="#e8d6ab"/>
    <path d="M48 36q6 4 4 11l-8 3-5-1c1-6 4-11 9-13Z" fill="#313c3b"/>
    <path d="M18 38q9-8 25-8l2 9-11 10Q22 50 18 38Z" fill="#a66446"/>
    <path d="m24 41 7-6m0 9 6-7m2 5 4-5" fill="none" stroke="#f0e2c7" strokeWidth="1.6" strokeLinecap="round"/>
    <path d="M19 35q7-11 24-11l4 5c-5 5-15 8-27 9Z" fill="#697b81"/>
    <path d="M47 19c1-6 4-10 10-11 5-1 7 3 8 6l-2 9-11 5Z" fill="#9b533a"/>
    <path d="M48 19q6 2 10-5l7 3c1 5-1 9-7 13l-6-1Z" fill="#fff1d6"/>
    <path d="M52 20q4 0 7-5l6 2c1 4-3 10-8 12l-4-3Z" fill="#273438"/>
    <path d="M54 13C51 4 57 2 62 3c4 0 6 3 4 5-3 3-5-1-7-2-2-1-3 2-3 5Z" fill="#263335"/>
    <path d="m64 17 7 3-7 2Z" fill="#3a3c38"/><circle cx="61" cy="17" r="1" fill="#fff4db"/>
  </>;
}

function Wren() {
  return <>
    <Habitat sky="#f2e5d7" ridge="#dfc2a4" ground="#c2ae87"/>
    <path d="M6 56q22-3 39-8 11-3 24-2m-19 2 10 5" fill="none" stroke="#8b6a50" strokeWidth="2.9" strokeLinecap="round"/>
    <path d="m37 39-1 10-4 3m15-11-2 7 5 1" fill="none" stroke="#836650" strokeWidth="2"/>
    <path d="m30 31-18-9L3 9l3 16 20 16Z" fill="#785540"/>
    <path d="m7 18 5 1m-2 5 6 1m-1 4 6 .5" stroke="#d8b990" strokeWidth="2"/>
    <path d="M24 31q7-8 18-11c4-7 10-10 16-8 6 1 7 9 4 15-3 2-5 4-7 7-5 10-16 15-24 10-6-3-9-8-13-12Z" fill="#9d7655"/>
    <path d="M62 22c-1 6-3 8-7 13-6 9-13 13-23 9l4-10q5-8 15-10Z" fill="#f0dcaf"/>
    <path d="M24 30q10-7 23-6-2 11-17 15l-10-3Z" fill="#805e4b"/>
    <path d="m27 32 2-1m5-2 2-1m1 4 2-2m4-5 1-.5" stroke="#e6cfa6" strokeWidth="2.5" strokeLinecap="round"/>
    <path d="M45 20q8-6 18-4l-.1 2.8q-8-1-15 4Z" fill="#fff5e0"/>
    <path d="M62 19q7-.2 13 4.5l-13-1Z" fill="#424540"/>
    <path d="m52 28 1 2.4m3-4 1 1.8m-9 3 1.5 2.1m2-1.5 1 1.5m-7 2 1.3 2" stroke="#534b42" strokeWidth="1.8" strokeLinecap="round"/>
    <circle cx="57.8" cy="19.9" r="1.8" fill="#292c2b"/><circle cx="58.2" cy="19.5" r=".65" fill="#f1ead8"/>
  </>;
}

function BlackOak() {
  return <>
    <Habitat sky="#e8eedc" ridge="#d7dfc8" ground="#c7d3b5"/>
    <path d="M12 59c7-5 14-11 19-18m15 4 10-7" fill="none" stroke="#785d42" strokeWidth="2.8" strokeLinecap="round"/>
    <path d="M25 46c-2-5-10-6-13-12l11 1c-1-6-8-8-8-15 7 1 11 4 15 6 2-5-5-11-3-17l12 11c3-3 1-9 3-15l7 8L58 4l-2 11 8-1-7 9-9 4c2 2 7 1 12 1-3 6-9 9-17 10l3 3 7-1c-6 8-18 10-28 6Z" fill="#39734d"/>
    <path d="m25 46 28-33-6 15-7 10-10 8Z" fill="#518351"/>
    <path d="M23 49 52 16m-12 15-9-12m1 22L22 30m17 4 12-4" fill="none" stroke="#ccd98d" strokeWidth="1.7" strokeLinecap="round"/>
    <path d="M55 41c5-2 10-1 12 4 3 7-1 14-7 18-6-4-10-11-8-17Z" fill="#bd7440"/>
    <path d="M50 45c2-7 8-10 15-7 3 1 5 4 5 6-6 4-13 4-20 1Z" fill="#73523a"/>
    <path d="m60 39 1-4m-7 8 2-1m4 1 2-1m3-1 1 1" stroke="#a47c4e" strokeWidth="1.4" fill="none" strokeLinecap="round"/>
  </>;
}

function Ponderosa() {
  return <>
    <Habitat sky="#e1e9dd" ridge="#c2d1b8" ground="#a9be9f"/>
    <path d="M3 12 19 1h5c-1 9-3 20-2 29 1 10 4 22 7 37H12C5 67 1 63 1 56V17Z" fill="#a76542"/>
    <path d="m15 5-3 9 1 9-5 3-2 15m13-17-3 5 2 10-3 4 2 10m6-10-1 11 3 6M8 53l-3 8" stroke="#704b37" strokeWidth="2.7" strokeLinecap="round" fill="none"/>
    <path d="M17 55c10-5 22-16 31-27l8-9m-17 19 10 4" fill="none" stroke="#73543f" strokeWidth="3.4" strokeLinecap="round"/>
    <g stroke="#28604c" fill="none" strokeWidth="1.7" strokeLinecap="round">
      <path d="M35 41q-7-12-6-27M35 41q-1-18 4-30M35 41q5-16 12-26"/>
      <path d="M45 31q-3-12 1-24M45 31q2-15 10-26M45 31q7-14 18-21"/>
      <path d="M53 23q4-9 12-15M53 23q10-10 21-11M53 23q11-5 22-6"/>
    </g>
    <g fill="none" stroke="#729148" strokeWidth="1.75" strokeLinecap="round">
      <path d="M29 46q-3-11-2-20m2 20 4-18m-4 18 9-14M45 31q4-14 11-21m-5 16q11-5 17-5"/>
    </g>
    <path d="M51 39c7-1 12 4 13 10 1 7-3 13-9 15-7-3-11-11-10-17 0-4 3-7 6-8Z" fill="#80553d"/>
    <path d="m48 44 5 2 4-3m-9 7 6 2 6-4m-10 8 5 2 5-4" fill="none" stroke="#c89965" strokeWidth="2.1" strokeLinecap="round"/>
  </>;
}

function Alder() {
  return <>
    <Habitat sky="#dfefea" ridge="#bedad1" ground="#a1c4bb"/>
    <path d="M13 60c14-9 26-23 36-41m-20 25-8-13m18 1 12 9m-2-3 9-1" fill="none" stroke="#735943" strokeWidth="2.6" strokeLinecap="round"/>
    <path d="m35 35-2-4 1-3-.8-4 2-2v-3l3-1 1-4 3 .1 2-4 3 .1 3-3 3 .3 5-3-.1 6-2 3 .4 3-3.2 2 .2 3-3 2-.6 3-3 .8-1.5 3-3 .1-2.5 2.5Z" fill="#307255"/>
    <path d="M27 43c-6 2-13-3-17-8l1-1-4-4 2-.9-3-5 2-1-2-5 3 .4 4 1 3 .2 2.5 2.5 3 .6.7 2.5 3 1.1.4 3.8 1.8 2.1-.5 3.2Z" fill="#72964c"/>
    <path d="M35 36 55 11m-13 16 1-7m-3 11 7-2M27 42 12 25" fill="none" stroke="#c7db96" strokeWidth="1.5"/>
    <path d="M45 42q1-7 7-6c5 1 7 6 5 12-1 4-5 6-8 4-4-1-5-6-4-10Zm12-4q1-6 6-5c5 1 6 6 4 11-1 4-4 5-7 4-4-2-5-6-3-10Z" fill="#6a513d"/>
    <path d="m48 40 3 2 3-1m-7 4 4 2 4-2m5-8 3 2 2-1m-6 5 3 1 3-1" fill="none" stroke="#bd986b" strokeWidth="1.5" strokeLinecap="round"/>
  </>;
}

function JoshuaTree() {
  return <>
    <Habitat sky="#f2e7da" ridge="#ddbea7" ground="#ccaa89"/>
    <circle cx="65" cy="14" r="6" fill="#eeb673"/>
    <path d="M34 60c4-9 4-18 2-24l-11-6-7-12 4-3 7 10 10 5 4-7-2-13 5-.6 3 15-4 11 6-1 8-7 2-11 5 1-2 14-10 10-9 3c0 7 1 12 3 17Z" fill="#785a43"/>
    <path d="m40 56 1-13-2-6m11-1 9-6" stroke="#a87f54" strokeWidth="2.2" fill="none"/>
    <g fill="#3d664f">
      <path d="m18 22-10-4 8-.6-8-8 10 4-2-9 5 9 3-10 1 10 7-6-4 9 6-1-9 9Z"/>
      <path d="m39 15-7-6 7 2-4-8 7 6 1-8 3 8 5-7-2 9 8-5-6 9-5 4Z"/>
      <path d="m58 19-6-6 7 2-2-8 5 6 3-10 1 11 7-7-3 10 7-3-9 8Z"/>
    </g>
    <g fill="#88a468">
      <path d="m12 13 8 3-1-6 4 9 5-6-3 8-7-2Z"/><path d="m36 8 7 4 1-5 2 7 5-4-3 7-7-2Z"/>
      <path d="m56 12 6 5 2-6 2 7 5-3-5 6-6-2Z"/>
    </g>
    <path d="m16 59 4-5 4 6m31 0 3-3 4 3" fill="#aa886b"/>
  </>;
}

function Yucca() {
  return <>
    <Habitat sky="#f4e9d7" ridge="#ddc7a6" ground="#c7a98a"/>
    <path d="M35 56c-6-10-14-17-26-22 12 1 22 5 29 13C33 34 26 23 17 15c12 4 20 16 25 28-2-15-1-25 2-37 3 13 4 25 2 39 6-13 13-23 25-30-7 10-14 21-18 33 7-7 14-11 23-12-9 6-17 13-25 21Z" fill="#457260"/>
    <path d="M36 56c-6-9-15-16-27-22 14 4 23 9 29 16-3-12-7-25-14-36 11 12 14 19 18 35-1-17 1-28 7-39-3 14-3 26-2 40 3-8 11-17 18-23-5 9-10 17-13 25 4-3 10-4 16-4-5 4-12 7-16 11Z" fill="#719981"/>
    <path d="M31 54c-5-3-12-6-20-8 8 0 16 1 25 6-5-11-10-17-18-23 10 3 18 11 22 19-5-13-6-23-4-36 4 11 5 24 8 34 3-15 8-26 16-36-5 13-8 24-11 39 4-9 11-15 22-20-8 7-15 16-19 23l13-1-12 8h-15Z" fill="#365f50"/>
    <path d="M16 34q19 11 25 23M44 20q-2 18 0 32m5 3q5-11 14-18" fill="none" stroke="#b8c89a" strokeWidth="1.5" strokeLinecap="round"/>
  </>;
}

function FanPalm() {
  return <>
    <Habitat sky="#dceceb" ridge="#bad5ca" ground="#9fc0ac"/>
    <path d="M47 60 37 37l4-3 9 26Z" fill="#a3844c"/>
    <path d="m40 43-9 3-11-2 2-3-10-2 6-2-11-6 8-1-8-8 9 3-4-10 10 6-2-12 9 8V6l8 10 3-12 5 12 6-12 1 14 8-10-2 13 9-8-4 15 10-5-7 11 8-1-10 9-8 3-7 1Z" fill="#39765d"/>
    <path d="m39 40-20-18 13 19-18-9 13 11 11 1 9-1 16-9-16 5 13-19-17 17 5-24-9 23-7-23Z" fill="#709c71"/>
    <path d="M40 40 24 16m16 24-2-24m2 24 13-21m-13 21 20-9m-20 9-19-9" stroke="#c7d6a0" strokeWidth="1.5" fill="none" strokeLinecap="round"/>
  </>;
}

function AcaciaLeaf({ x, y, rotate }: { x: number; y: number; rotate: number }) {
  return <g transform={`translate(${x} ${y}) rotate(${rotate})`}>
    <path d="M0 0Q9-2 24 0" fill="none" stroke="#446954" strokeWidth="1.2"/>
    {[3,8,13,18].map(offset => <g key={offset} transform={`translate(${offset} 0)`} fill="#57805f">
      <path d="M0 0Q-1-7 4-7C5-4 3-1 0 0Z"/><path d="M0 0Q1 6 6 6C6 2 3 0 0 0Z"/>
    </g>)}
  </g>;
}

function Catclaw() {
  return <>
    <Habitat sky="#f0e9d9" ridge="#ddd0b2" ground="#c5b993"/>
    <path d="M13 60q20-13 35-31l11-16" fill="none" stroke="#895f48" strokeWidth="3" strokeLinecap="round"/>
    <path d="M28 48q-7-1-6-8 2 4 8 3Zm15-17q-5-3-3-9 1 5 6 5Z" fill="#83533f"/>
    <AcaciaLeaf x={29} y={46} rotate={-112}/><AcaciaLeaf x={35} y={39} rotate={6}/>
    <AcaciaLeaf x={43} y={32} rotate={-108}/><AcaciaLeaf x={51} y={24} rotate={-7}/>
    <AcaciaLeaf x={53} y={22} rotate={-48}/>
  </>;
}

const portraits: Record<FieldSpecies["id"], ReactNode> = {
  "stellers-jay": <Jay/>, "acorn-woodpecker": <Woodpecker/>, "american-dipper": <Dipper/>,
  "gambels-quail": <Quail/>, "cactus-wren": <Wren/>, "california-black-oak": <BlackOak/>,
  "ponderosa-pine": <Ponderosa/>, "white-alder": <Alder/>, "joshua-tree": <JoshuaTree/>,
  "mojave-yucca": <Yucca/>, "california-fan-palm": <FanPalm/>, "catclaw-acacia": <Catclaw/>,
};

export default function SpeciesPortrait({ species, width = "100%", height = "100%" }: {
  species: FieldSpecies; width?: number | string; height?: number | string;
}) {
  return <svg className="species-portrait" data-species={species.id} viewBox="0 0 80 68"
    width={width} height={height} fill="none" stroke="none" aria-hidden="true" focusable="false">
    {portraits[species.id]}
  </svg>;
}

