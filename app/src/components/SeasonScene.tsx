import type { TerrainKind } from "../data";
import type { SeasonMotif } from "../planning/landscapeAlmanac";

export type Season = "spring" | "summer" | "fall" | "winter";

type SceneProps = { park: TerrainKind; season: Season; motif: SeasonMotif };
type LandProps = Pick<SceneProps, "season" | "motif">;

const colors = {
  spring: { sky: "#cce3d9", distant: "#97b4b0", grass: "#93ad72", wood: "#577f65", water: "#64a5ad" },
  summer: { sky: "#b9d9dd", distant: "#8da7ab", grass: "#c4b56f", wood: "#547656", water: "#67999c" },
  fall:   { sky: "#efdab8", distant: "#acaaa4", grass: "#cd9d62", wood: "#b8673d", water: "#719799" },
  winter: { sky: "#d6e1e5", distant: "#a4b4bf", grass: "#d5ded6", wood: "#6e8174", water: "#6b949f" },
};

function Spruce({ x, y, size = 1 }: { x: number; y: number; size?: number }) {
  return <g transform={`translate(${x} ${y}) scale(${size})`} fill="currentColor">
    <path d="M0-18-4-9h2.1L-6-4h3.1L-8 2H8L3-4h3L2-9h2Z"/>
    <path d="M-1 1h2v5h-2z"/>
  </g>;
}

function Grove({ x, y, size = 1, color }: { x: number; y: number; size?: number; color: string }) {
  return <g transform={`translate(${x} ${y}) scale(${size})`}>
    <path d="M1 6V-1m6 6v-9M-4 6V0" stroke="#584f43" strokeWidth="1.5"/>
    <path d="M-8-2c-1-3 1-6 4-6-1-6 6-9 9-5 3-6 10-1 8 4 6 5 1 12-5 10C4 5 1 3 0 2c-4 2-8 0-8-4Z" fill={color}/>
    <path d="m-4-5 2-2m4-4 3-1m2 7 3-2" fill="none" stroke="#fff5d7" opacity=".48" strokeWidth="1.2"/>
  </g>;
}

function Joshua({ x, y, size = 1 }: { x: number; y: number; size?: number }) {
  return <g transform={`translate(${x} ${y}) scale(${size})`}>
    <path d="M-2 1-1-19-9-24-12-32l3-1 3 7 6 3 2-11 3 1-1 14 8-6 1-8h3l-1 10-11 9L3 1Z" fill="#655a40"/>
    {[[-11,-32],[4,-34],[15,-34]].map(([a,b]) =>
      <path key={a} transform={`translate(${a} ${b})`} d="m0 1-7-5 5 1-3-7 5 5 1-8 2 7 4-5-1 7 5-2-6 7Z" fill="#4f6750"/>)}
  </g>;
}

type BloomKind = "poppy" | "lupine" | "laurel" | "lily";

function Flowers({ x, y, kind }: { x: number; y: number; kind: BloomKind }) {
  return <g transform={`translate(${x} ${y})`}>
    {kind === "laurel" ? <>
      <path d="M-3 3Q6-13 15-2q7-13 20-9-3 10-19 12L0 5Z" fill="#4e7562"/>
      <g fill="#f1c7c0" stroke="#fff0dc" strokeWidth=".7">
        {[[2,-4],[7,-7],[12,-4],[21,-8],[27,-10],[30,-6]].map(([a,b]) => <path key={a} transform={`translate(${a} ${b})`} d="m0-2 2-.2 1.2 1.8L2 1.9l-2 1-2.3-1.2-.2-2.2Z"/>)}
      </g>
    </> : <>
      <path d="M0 2v-9m0 5 3-2m10 7 1-11m-1 8-4-3m14 5v-6m9 6 1-11" stroke="#4c694e" strokeWidth="1.5" fill="none"/>
      {kind === "lupine" ? <g fill="#9589bd">
        <path d="m-2-5 1-3-1-1 2-3 1-3 2 4-1 2 2 2-1 3Zm13-3 2-4 1-3 2 4-1 2 2 2-1 2-5-1Zm19-2 1-3 2-3 2 4-1 2 2 2-1 2-6-1Z"/>
      </g> : kind === "lily" ? <g fill="#fff6d9">
        {[[0,-5],[14,-7],[23,-4],[33,-8]].map(([a,b]) => <path key={a} transform={`translate(${a} ${b})`} d="M-4-3-2-1 0-4l1 3 3-2-1 3 2 1H2l-2 3-1-3-4-1 3-1Z"/>)}
      </g> : <g fill="#efa63e">
        <path d="m-4-8 3 1 2-2 3 2-2 3h-4Zm14-1 2 .7 3-2 2 1-2 4-3 .7Zm19 .4 2 .5 3-2.4 2 1-1 4-3 1Z"/>
        <circle cx="23" cy="-5" r="2.2"/>
      </g>}
    </>}
  </g>;
}

function Yosemite({ season, motif }: LandProps) {
  const c = colors[season];
  const winter = season === "winter";
  return <>
    <path d="M0 57 40 37 65 48 87 30 110 46 143 27 160 46v38H0Z" fill={c.distant}/>
    <path d="M0 18 16 17 24 11 39 13 50 24 52 39 60 51 75 62H0Z" fill={winter ? "#acb4bc" : "#a8aaa2"}/>
    <path d="m24 11 15 2 11 11 2 15 8 12-17-7-6-18Z" fill="#81888a"/>
    <path d="m0 28 16-6 12-2m6 7 8 11m-19-6 5 11" stroke="#e6e5d4" strokeWidth="1.1" fill="none"/>
    <path d="M69 61q13-6 19-21 7-22 25-25 13-1 15 7l2 17 9 5 21 7v16Z" fill={winter ? "#bcc7ca" : "#c0c3b8"}/>
    <path d="m116 15q13 0 12 9l2 15 15 9-17-4-10-8-2-13Z" fill="#818e8f"/>
    <path d="M89 48q8-22 22-26m-14 23 10-12" fill="none" stroke="#ebe6d5" strokeWidth="1.1"/>
    {winter && <path d="m0 20 16-3 8-7 15 2 8 9-12-3-7 2-6-4-10 5ZM96 27q13-16 23-13l8 5-11-2-5 3-7-1Z" fill="#f5f5eb"/>}
    <path d="M0 53q26-8 57 3l22 3 28-7q19-9 53 0v32H0Z" fill={c.wood}/>
    <path d="M0 64q33-8 75-2l31-4 54 1v25H0Z" fill={motif === "meadow" ? "#91aa71" : c.grass}/>
    <path d="M76 60q22 2 3 6-25 5-10 7 24 4 5 11H42q39-8 15-10-13-5 12-9 15-3 7-5Z" fill={c.water}/>
    {motif === "waterfall" && <><path d="m31 14 1 14-3 7 4 7-1 12" stroke="#78a3ad" strokeWidth="4" fill="none"/><path d="m30 14 1 14-3 8 4 6-1 11" stroke="#f6fbef" strokeWidth="2.6" fill="none"/><path d="m24 55 7-2 7 2" stroke="#e8f6e9" strokeWidth="1.7" fill="none"/></>}
    <g color="#365d53"><Spruce x={7} y={68} size={.9}/><Spruce x={15} y={64} size={.65}/><Spruce x={151} y={61} size={.54}/></g>
    {motif === "leaf" && <Grove x={115} y={65} size={1.05} color="#c87640"/>}
    {motif === "meadow" && <g fill="none" stroke="#688559" strokeWidth="1.5"><path d="M88 71q21-6 58-5M92 76q20-6 45-6m-35 9q12-4 23-5"/></g>}
  </>;
}

function JoshuaTree({ season, motif }: LandProps) {
  const winter = season === "winter";
  const sand = { spring: "#ccb986", summer: "#dcb87d", fall: "#ccac82", winter: "#c8bdac" }[season];
  return <>
    <path d="m0 47 16-6 15 2 26-18 8 4 9-5 16 9 14-5 25 13 19-7 12 4v27H0Z" fill={winter ? "#aba6ad" : "#b89d96"}/>
    <path d="m0 50 23-6 19 6 29-14 16 7 19-4 18 8 36-2v39H0Z" fill={sand}/>
    <path d="M0 61q32-11 73-5t87-2m-96 9q34-4 58-2" stroke="#f2dbae" fill="none"/>
    <path d="m91 66 3-13 12-6 1-15 10-9 12 2 7 12 9 1 7 7 8 1v25Z" fill="#bd8d68"/>
    <path d="m94 53 12-6 13 2-6 6-20 2zm14-20 9-10 12 2 6 9-14-4-6 10Zm25 7 12-2 7 7-13-1Z" fill="#e9c9a1"/>
    <path d="m106 47 9-7 5 9m8-23-1 12 7 2 4 6-5 7m-19 2 10-1 7 11" fill="none" stroke="#866b60" strokeWidth="1.5"/>
    {motif === "snow" && <path d="m108 33 9-10 12 2 4 6-9-3-6 1-4 5Zm25 8 12-3 6 6-9-2ZM93 55l6-4 8-3 4 2-11 3Z" fill="#f2eee5"/>}
    <path d="M0 74q34-11 78-4t82-1v15H0Z" fill={winter ? "#b4a992" : "#b49c71"}/>
    <Joshua x={36} y={74} size={1.12}/>
    <Joshua x={81} y={53} size={.36}/>
    {motif === "bloom" && <Flowers x={48} y={79} kind="poppy"/>}
  </>;
}

function Zion({ season }: LandProps) {
  const c = colors[season];
  return <>
    <path d="m0 23 20-7 14 2 13 12 8-5 15 6 11 15 11 4 18-16 28-12 22-3v52H0Z" fill={season === "winter" ? "#bc9d92" : "#cd9c82"}/>
    <path d="m0 10 20 3 4 9 9 2 4 11 9 3 2 10 24 12H0Z" fill="#b7775e"/>
    <path d="m0 17 21 1m-21 5 21 2 8 4M0 33l28 3m-28 5 34 4" stroke="#e5b48c" strokeWidth="1.7" fill="none"/>
    <path d="m84 61 12-8 11-16 6-3 4-16 9-7 8 1 4-5 18 1 4 3v56Z" fill="#bf805f"/>
    <path d="m117 18 9-7 8 1 4-5 18 1 4 3v5l-19-3-4 5-9-2-6 18-7 5Zm-7 28 29-9 21 2v3l-21-2Zm24-20 26-3v2Z" fill="#e5b596"/>
    <path d="m138 16-5 15 1 7m16-25-4 13" fill="none" stroke="#945f53" strokeWidth="1.4"/>
    {season === "winter" && <path d="M0 10l20 3 3 6-9-3-8 1-6-2Zm116 11 10-11 8 1 4-5 18 1 4 4-19-1-6 6-8-2Z" fill="#efede4"/>}
    <path d="M0 58q29-9 50-2 16 5 39 1 31-7 71-2v29H0Z" fill={c.grass}/>
    <path d="M80 54q18 4 4 9-19 7-4 10 18 4 1 11H49q38-9 21-12-13-6 6-11 13-3 4-7Z" fill={c.water}/>
    <path d="M5 74q14-11 32-8t24 3M123 65l28-3" stroke="#f2debc" strokeWidth="1.3" fill="none"/>
    <Grove x={19} y={67} color={c.wood}/><Grove x={32} y={68} size={.69} color={season === "fall" ? "#d89549" : c.wood}/>
    <Grove x={113} y={61} size={.49} color={c.wood}/>
  </>;
}

function Acadia({ season, motif }: LandProps) {
  const c = colors[season];
  const winter = season === "winter";
  return <>
    <path d="M0 37q13-8 24-8 16-19 36-7 8 4 19 3 12-1 26 9l14 5H0Z" fill={c.distant}/>
    <path d="M0 34q31-6 52-1t55 5 53-2v48H0Z" fill={winter ? "#7896a7" : "#7098a1"}/>
    <path d="M0 32q21-7 39 1l28 4 21 4-14 3-28-4-46-4Z" fill="#577b6d"/>
    <path d="m112 46 15-1m-23 6h8m20-11 11-1m-41 18 14-1m12 9h16m-10-9 13 1" stroke="#c9dcd5" fill="none" strokeWidth="1.3"/>
    <path d="m0 49 18-6 16 4 11 8 21 4 9 7 23 6-6 5 9 7H0Z" fill={winter ? "#b5ada9" : "#ba9984"}/>
    <path d="m0 52 19-5 17 5 8 7 21 5-15 2-23-6-15 1-12-3Zm37 18 17 3 12 5-22-4Z" fill={winter ? "#d5d4cc" : "#d7bba1"}/>
    <path d="m30 53 6 8 9 1m21 3 10 4m2 9 10 4" fill="none" stroke="#897b73" strokeWidth="1.3"/>
    <path d="m0 48 18-5 14 3-3 4-12-1-17 7Z" fill={c.grass}/>
    <g color="#365f58"><Spruce x={9} y={47} size={.91}/><Spruce x={21} y={46} size={.65}/><Spruce x={28} y={46} size={.42}/></g>
    {motif === "birds" && <g transform="translate(53 58)">
      <path d="m-16 10 25-9m-18 7-4-4m9 2 4 3" stroke="#645c48" strokeWidth="1.5" fill="none"/>
      <path d="m-13-1 7 2q1-7 8-6 6-4 10 1l4 1-5 2q-2 6-10 7-6 0-9-3l-6-1Z" fill="#d9ac55"/>
      <path d="m-10 0 7 2q5-7 10-5l-4 5-8 2Z" fill="#687459"/><circle cx="9" cy="-3.3" r="1" fill="#343c38"/>
    </g>}
    {motif === "leaf" && <Grove x={10} y={63} size={1.05} color={c.wood}/>}
    {(motif === "ice" || motif === "tide") && <path d="m38 54 9 3 19 2 8 6 25 7-6 3m-8 6 15 3" fill="none" stroke="#f1f5ed" strokeWidth={motif === "ice" ? 3.4 : 1.8}/>}
  </>;
}

function Rainier({ season, motif }: LandProps) {
  const c = colors[season], winter = season === "winter";
  return <>
    <path d="m0 50 23-15 13 4 15-10 32 16 25-5 18-13 34 17v40H0Z" fill={c.distant}/>
    <path d="m15 59 25-16 12-11 9-3 12-15 10-3 6 2 8 0 9 12 10 6 7 9 20 11 10 8Z" fill={winter ? "#b5c3cc" : "#8f9da4"}/>
    <path d="m33 46 19-14 9-3 12-15 10-3 6 2 8 0 9 12 10 6 7 9 9 7-19-9-5-1 2 5-13-8-5-1-1 3-8-12-5 3-7 10 1-10-8 5-9 13 2-8-12 8 3-6Z" fill="#f3f4e9"/>
    <path d="m89 17 6 8 6 2 4 5m-31-9-6 9" stroke="#abbcc3" strokeWidth="1.5" fill="none"/>
    <path d="M0 44q14-4 31 5l23 7 20-2q19-7 48-6l38-10v46H0Z" fill={winter ? "#819994" : "#6e8977"}/>
    <path d="M0 63q26-7 50-3l27 6q28-13 55-13l28-3v34H0Z" fill={c.grass}/>
    <path d="M38 84q33-8 35-12 0-4 18-9" fill="none" stroke={winter ? "#b5c9c7" : "#e8d5aa"} strokeWidth="2.2"/>
    {season === "spring" && <path d="M0 62q18-6 31-4l-7 5 14 1-20 5-18 1Zm74 5q28-11 47-12l-3 4-20 5 3 2-28 6ZM8 77l18-4 6 1-15 5Z" fill="#f0f2e7"/>}
    {winter && <path d="M0 60q26-9 58 0l17 3q36-14 85-17v14q-45 2-75 11-39 5-85 1Z" fill="#ecf1eb"/>}
    <g color="#406657"><Spruce x={9} y={58} size={.72}/><Spruce x={18} y={56} size={.48}/><Spruce x={144} y={54} size={.66}/><Spruce x={153} y={54} size={.8}/></g>
    {motif === "bloom" && <><Flowers x={13} y={79} kind="lily"/><Flowers x={104} y={73} kind="lily"/></>}
    {motif === "leaf" && <><path d="M0 78q17-9 39-5l-8 5 12 3H0Z" fill="#af634c"/><path d="m104 67 11-5 10 1-3 4-12 3Z" fill="#b97749"/></>}
  </>;
}

function Minnewaska({ season, motif }: LandProps) {
  const c = colors[season];
  return <>
    <path d="M0 40q12-2 21-8 14-9 29-5t25 0q23-13 41-7t44-2v43H0Z" fill={c.distant}/>
    <path d="M0 50q25-14 56-7l31-5 30-11 43 4v30H0Z" fill={season === "fall" ? "#ad8759" : "#76947d"}/>
    <path d="M0 55q41-8 75-5t85-3v37H0Z" fill={c.water}/>
    <path d="m68 58 17-1m10 5 20-1m-60 7 15-1m48 4 15-1" stroke="#d2e1d4" strokeWidth="1.3"/>
    <path d="m0 30 22-3 18 4 6-2 15 6-3 9-12 4-3 8-20 7-23 5Z" fill="#bdb9ab"/>
    <path d="m0 39 23-4 17 2 21-2-3 8-15 2-15-2-28 6Zm0 15 22-5 15 1 9-2-3 6-19 2-24 6Z" fill="#dfdfcf"/>
    <path d="m0 41 23-4 14 2 22-3m-34 8 1 6m17-13-2 7" stroke="#8c9188" strokeWidth="1.35" fill="none"/>
    <path d="M0 28q10-10 20-5 8-5 16 1l8 1 15 8-14 2-23-4-22 5Z" fill={c.wood}/>
    <Grove x={7} y={27} size={.82} color={c.wood}/><Grove x={24} y={27} size={.64} color={season === "fall" ? "#c7894d" : c.wood}/>
    <path d="M0 76q20-7 45-2l23 8q32-4 45-10 23-10 47-9v21H0Z" fill={c.grass}/>
    {motif === "waterfall" && <><path d="m39 34-1 9 3 3-4 12" stroke="#83adb6" strokeWidth="4.5" fill="none"/><path d="m38 34-1 9 3 3-4 12m-6 2 6-2 6 1" stroke="#f3f7ed" strokeWidth="2.6" fill="none"/></>}
    {motif === "bloom" && <Flowers x={119} y={80} kind="laurel"/>}
    {season === "winter" && <path d="m0 30 22-4 19 4 6-1 13 5-17-1-20-4-23 6Zm0 45q27-8 46-1l19 6-24-2-20 2-21 2Z" fill="#f4f5eb"/>}
  </>;
}

function GrandCanyon({ season, motif }: LandProps) {
  const winter = season === "winter";
  return <>
    <path d="M0 23h18l6-3 17 1 5 4h25l6-4 18 1 7-4h18l6 4h34v62H0Z" fill={winter ? "#c3a6a1" : "#d3aa92"}/>
    <path d="M0 28h15l4 8 13 1 2-5h16l3 7 17 2 5 6h13l3-11h9l3-7 22 1 3 7h10l4-8h18v55H0Z" fill="#c08b76"/>
    <path d="m0 40 21 4 4 8 18 1 4-8h11l6 13 17 6 10-4 14-2 6-10h12l6-7h31v43H0Z" fill="#b37560"/>
    <path d="m0 45 21 4 4 8 18 1m66-4 5-4h10l6-7h30M74 45l10 2m8-9 7-1" fill="none" stroke="#dbab85" strokeWidth="1.8"/>
    <path d="M63 69q12-7 20-4t19-4q-7 8-18 7-10-1-16 5Z" fill="#80a8a6"/>
    <path d="m0 53 19-1 7 5h16l8 8-9 3-2 5-12 5v6H0Zm88 31 15-10 2-5h10l4-8 21-2 4-5h16v30Z" fill="#9e6954"/>
    <path d="m0 52 19-1 7 5 17 1 6 7-13-4-17 1-10-4-9 1Zm114 20 5-11 21-3 4-5h16v5l-16 2-3 3-20 2Z" fill={winter ? "#eaeae1" : "#deb58d"}/>
    <path d="m0 68 16-3 10 2m-26 8 17-4m112 1 16-2 15 1" stroke="#d59c78" strokeWidth="1.6" fill="none"/>
    <path d="m0 78 14-4 11 2 9-1 12 9H0Zm112 6 12-6 11 1 12-7 13-1v13Z" fill={winter ? "#dce2d9" : "#aa956e"}/>
    {motif === "bloom" && <Flowers x={3} y={79} kind="lupine"/>}
    {winter && <path d="M0 23h18l6-4 17 1 4 4-18-2-6 3H0Zm75 0 3-3 18 1 6-4h17l5 4-20-2-5 4Z" fill="#eeeae0"/>}
  </>;
}

const landforms = {
  yosemite: Yosemite, joshua: JoshuaTree, zion: Zion, acadia: Acadia,
  rainier: Rainier, minnewaska: Minnewaska, grand: GrandCanyon,
};

function SkyDetail({ park, motif }: Pick<SceneProps, "park" | "motif">) {
  if (motif === "storm" || motif === "rain") {
    return <g><path d="M0 3q10 4 18 1 8-5 20-1 10-4 23 1 14-5 27 1l6 5q-14-2-23 2-10 3-23-1-8 3-17 0-13 4-22 0L0 13Z" fill="#85939b"/>
      <path d="m34 15-5 8m16-9-5 8m18-6-4 7m15-10-4 8" fill="none" stroke="#758b98" strokeWidth="1.3"/></g>;
  }
  if (motif === "heat") return <><circle cx="94" cy="17" r="7.2" fill="#e8a555"/><path d="m111 17 14 .1m-47 3-10 .2m63-1 7 .2" fill="none" stroke="#e6bd83" strokeWidth="1.4"/></>;
  if (motif === "sky") return <g fill="#fff2c7">
    <path d="m86 8 19 3-4 14-19-3Z" stroke="#d9d4d0" strokeOpacity=".65" strokeWidth=".65" fill="none"/>
    {[[86,8],[105,11],[101,25],[82,22]].map(([x,y]) => <circle key={x} cx={x} cy={y} r="1.55"/>)}
    <circle cx="56" cy="12" r=".9"/><circle cx="133" cy="16" r="1.15"/><circle cx="34" cy="7" r="1"/>
  </g>;
  if (motif === "birds" && park === "grand") return <g stroke="#384e4a" fill="none" strokeLinecap="round">
    <path d="m36 12 6 1 7 5 9-4 6 1" strokeWidth="2.2"/><path d="m76 8 5 1 4 3 6-4 5 .3" strokeWidth="1.55"/>
  </g>;
  return null;
}

function ForegroundDetail({ park, motif }: Pick<SceneProps, "park" | "motif">) {
  if (motif === "fog") return <g fill="#e2e9e0" opacity=".78"><path d="M0 27q20-4 43-2l13 3 31 1q-11 3-47 2L0 33Zm66 10q18-3 36-2l27 2 31-2v5q-26 3-48 0Z"/><path d="M24 44q28-3 46-1l30 2q-32 2-48 0Z"/></g>;
  if (motif === "ice" && park === "yosemite") return <><path d="m29 15 4-.5 1 13-4 7 3 7-2 12-4-2 2-10-3-7 4-8Z" fill="#d7edec"/><path d="m27 52 4-4 4 5 3 3H24Z" fill="#f3f6ee"/></>;
  if (motif === "ice" && park === "zion") return <path d="m42 83 18-5 9-3 3 2-9 6Zm34-20 10-3 4 1-9 3Z" fill="#e8f1e8"/>;
  if (motif === "frost") return <path d="m8 77 5-3 4 1 7-3m89 0 7-3 5 1 8-4" fill="none" stroke="#f4f5ea" strokeWidth="2"/>;
  return null;
}

export default function SeasonScene({ park, season, motif }: SceneProps) {
  const Land = landforms[park];
  const sky = motif === "storm" ? "#bac3c2" : motif === "sky" ? "#8389a0" : colors[season].sky;
  return <svg className="season-scene" viewBox="0 0 160 84" aria-hidden="true" focusable="false" preserveAspectRatio="xMidYMid slice">
    <rect width="160" height="84" fill={sky}/>
    <SkyDetail park={park} motif={motif}/>
    <Land season={season} motif={motif}/>
    <ForegroundDetail park={park} motif={motif}/>
  </svg>;
}
