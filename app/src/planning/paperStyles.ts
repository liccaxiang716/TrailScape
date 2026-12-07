import { mapInk } from "../maps/mapInk";

export type PaperSize = "letter" | "a4";

/** The selected stock travels with the offline copy as well as the print dialog. */
export function pageFormat(size: PaperSize) {
  return size === "a4"
    ? "@page{size:A4 landscape;margin:0}"
    : "@page{size:letter landscape;margin:0}";
}

export const paperStyles = `
.paper-sheets {
  --ink:${mapInk.finish};--sub:#485B62;--line:#BCCBCD;--spot:${mapInk.start};--wash:#E6EFEB;
  --stock:#FFFFFF;--route:${mapInk.route};--discovery:${mapInk.discovery};--casing:${mapInk.casing};--ratio:11 / 8.5;
  width:100%;margin:auto;color:var(--ink);font:16px/1.35 Arial,sans-serif;
}
.paper-sheets[data-paper-size="a4"] {--ratio:297 / 210}
.paper-desert {--wash:#ECEEEA}
.paper-sheet,.paper-sheet * {box-sizing:border-box}
.paper-sheet {position:relative;isolation:isolate;aspect-ratio:var(--ratio);width:100%;background:var(--stock);box-shadow:0 3px 16px #18343b12;outline:1px solid #c1cdd0;margin:0 0 16px}
.paper-sheet h2,.paper-sheet h3,.paper-sheet h4,.paper-sheet p,.paper-sheet dl,.paper-sheet dd,.paper-sheet ol,.paper-sheet blockquote {margin:0}
.paper-columns {position:absolute;inset:0;display:grid;grid-template-columns:repeat(3,minmax(0,1fr));grid-template-rows:minmax(0,1fr)}
.paper-column,.paper-cover {min-width:0;min-height:0;display:grid;grid-template-rows:repeat(2,minmax(0,1fr))}
.paper-cell,.paper-map-panel {padding:clamp(16px,1.85vw,26px);min-height:0;min-width:0;overflow-wrap:break-word}
.paper-sheet::after {
  content:"";position:absolute;inset:0;pointer-events:none;
  background:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 300 200' preserveAspectRatio='none'%3E%3Cpath d='M100 5v3m100-3v3M100 195v-3m100 3v-3M5 100h3m284 0h3' stroke='%23647772' stroke-width='.48' fill='none'/%3E%3C/svg%3E") center/100% 100% no-repeat;
}
.paper-sheet h3,.paper-map-heading {font:600 clamp(22px,2.45vw,31px)/1.08 Arial,sans-serif;letter-spacing:-.045em;color:var(--ink)}
.paper-sheet small,.paper-caption {font-size:.88em;color:var(--sub);line-height:1.35}
.paper-map-panel {grid-column:span 2;display:flex;flex-direction:column;justify-content:center}
.paper-map-top {display:flex;justify-content:space-between;align-items:baseline;gap:10px;margin-bottom:12px}
.paper-map-top small {text-align:right;font-weight:bold}
.paper-route-map {display:block;min-height:0;max-height:84%;width:100%;height:auto;background:#edf3f1;border:1px solid var(--line);border-radius:5px}
.paper-relief > svg > rect:first-of-type {fill:#F1F2EA}
.paper-relief image {filter:saturate(.15);opacity:.67}
.paper-relief > svg > g[fill-rule="evenodd"] {filter:saturate(.45)}
.paper-relief [data-terrain="contours"] path,.paper-relief > svg > g[fill="none"] > path {stroke:#81938F}
.paper-map-key {display:flex;gap:5px 13px;flex-wrap:wrap;align-items:center;margin:8px 0 4px;font-size:.86em}
.paper-map-key span {display:inline-flex;align-items:center;gap:5px;white-space:nowrap}
.paper-map-key i {display:inline-block;flex:none}
.paper-line-key {width:24px;height:3px;border-radius:2px;background:var(--route);outline:1px solid var(--casing)}
.paper-dot-key,.paper-hollow-key,.paper-landmark-key {width:12px;height:12px;border-radius:50%;border:2px solid var(--route);background:var(--route)}
.paper-hollow-key {border-color:var(--discovery);background:var(--casing)}
.paper-landmark-key {border-color:var(--ink);background:var(--casing)}
.paper-flag-key {width:12px;height:12px;border:1.5px solid var(--ink);background:conic-gradient(var(--ink) 25%,#fff 0 50%,var(--ink) 0 75%,#fff 0)}
.paper-interest-key {display:flex;flex-wrap:wrap;align-items:center;gap:3px 13px;font-size:.85em;color:var(--ink)}
.paper-interest-key b {font-weight:600}.paper-interest-key span {display:inline-flex;align-items:center;gap:4px}
.paper-interest-key .planner-stamp {width:23px;height:21px;flex:none}
.paper-turn-order {margin:2px 0 5px!important;font-size:.88em;color:var(--ink)}
.paper-elevation {display:grid;grid-template-columns:minmax(112px,.75fr) minmax(0,2fr);align-items:center;gap:12px;margin:5px 0 8px;padding:7px 0;border-block:1px solid var(--line)}
.paper-elevation figcaption {line-height:1.25}.paper-elevation figcaption strong,.paper-elevation figcaption span {display:block}
.paper-elevation figcaption strong {font-size:.9em;font-weight:600}.paper-elevation figcaption span,.paper-profile-axis {font-size:.76em;color:var(--sub)}
.paper-profile-plot {min-width:0}.paper-profile-plot svg {display:block;width:100%;height:28px;border-bottom:1px solid var(--line)}
.paper-profile-axis {position:relative;display:flex;justify-content:space-between;align-items:baseline;margin-top:2px;font-variant-numeric:tabular-nums}
.paper-profile-axis span:nth-child(2) {position:absolute;left:50%;transform:translateX(-50%)}
.paper-map-credits {font-size:.74em;color:var(--sub);line-height:1.3}.paper-map-credits a {color:inherit}
.paper-cover {background:var(--wash)}
.paper-cover-species {display:grid;gap:5px;margin:12px 0 0}
.paper-cover-species figure {margin:0;padding-top:4px;border-top:1px solid var(--line);display:grid;grid-template-columns:clamp(42px,6vw,80px) minmax(0,1fr) 62px;align-items:center;gap:7px;min-width:0}
.paper-cover-species .species-portrait {display:block;width:100%;height:auto}
.paper-cover-species figcaption {font-size:.94em;line-height:1.2;font-weight:600}
.paper-cover-species figcaption span {display:block;color:var(--spot);font-size:.87em;font-weight:500;margin-bottom:3px}
.paper-study-link,.paper-encounter-code,.paper-encounter-code svg {display:block}
.paper-encounter-code {background:#fff;align-self:start;border-radius:2px}
.paper-encounter-code svg {width:100%;height:auto;aspect-ratio:1}
.paper-media-label {display:block;color:var(--spot);font-size:.83em;font-weight:600;margin-top:3px}
.paper-stop-list .paper-species-cue {display:grid;grid-template-columns:32px minmax(0,1fr) 62px;gap:5px;align-items:start}
.paper-species-cue .species-portrait {display:block;width:100%;height:auto}
.paper-species-name {font-weight:600;color:var(--ink);text-decoration:underline;text-decoration-color:#95abb3;text-underline-offset:2px}
.paper-stop-list .paper-species-cue p {margin:1px 0 0}
.paper-stop-list .paper-species-cue+.paper-species-cue {margin-top:2px}
.paper-cover-face {display:flex;flex-direction:column;justify-content:center;align-items:stretch}
.paper-masthead {display:flex;align-items:baseline;justify-content:space-between;gap:6px;padding-bottom:6px;border-bottom:1px solid var(--spot);color:var(--ink)}
.paper-masthead b {font:650 1.26em/1 Arial,sans-serif;letter-spacing:-.06em}
.paper-masthead span,.paper-park {font-size:.76em;font-weight:600}.paper-park {color:var(--spot);margin-bottom:4px!important}
.paper-landscape {display:block;width:100%;height:clamp(50px,7.6vw,92px);margin:8px 0}
.paper-cover h2 {font:600 clamp(25px,3vw,38px)/1.02 Arial,sans-serif;letter-spacing:-.055em;color:var(--ink)}
.paper-cover-summary {margin-top:9px}.paper-cover-summary strong,.paper-cover-summary span {display:block}
.paper-cover-summary strong {font-size:1.04em}.paper-cover-summary i {font-style:normal;color:var(--spot)}
.paper-cover-summary span {font-size:.88em;margin-top:2px}
.paper-trailhead {background:var(--stock);border-left:1px solid var(--line);border-top:1px dashed var(--line)}
.paper-orient {margin:12px 0 4px}.paper-orient strong,.paper-orient small {display:block}.paper-orient small {margin-top:2px}
.paper-access {border-left:2px solid var(--discovery);padding-left:7px;margin:5px 0!important;font-size:.91em;line-height:1.25}.paper-access a {font-weight:600;color:var(--discovery)}
.paper-facts {display:grid;grid-template-columns:1fr 1.15fr;gap:6px 10px;border-block:1px solid var(--line);padding:9px 0;margin:10px 0!important}
.paper-facts dt,.paper-interests {font-size:.83em;color:var(--sub)}.paper-facts dd {font-weight:bold;font-size:.96em}.paper-interests b {color:var(--ink);display:block}
.paper-back .paper-column+.paper-column {border-left:1px dashed var(--line)}
.paper-back .paper-cell {display:flex;flex-direction:column}
.paper-back .paper-caption {margin-top:5px}
.paper-stop-list,.paper-register {padding:0;list-style:none}
.paper-stop-list li {display:flex;gap:8px;align-items:flex-start;border-top:1px solid var(--line);padding-top:9px;margin-top:9px;line-height:1.27}
.paper-stop-list strong,.paper-register strong,.paper-note strong {font-weight:600}
.paper-stop-list small,.paper-register small,.paper-note small {display:block;font-size:.83em;margin-top:2px}
.paper-stop-list p,.paper-note p {margin-top:4px;line-height:1.3}
.paper-story-title {display:block;color:var(--discovery);font-size:.92em;font-weight:600;margin-top:3px}
.paper-stop-body {min-width:0;flex:1}.paper-stop-list .paper-leg {color:var(--route)}
.paper-site-name {display:block;font-size:.87em;color:var(--sub);font-style:normal}
.paper-interest-log {display:flex;flex:1;flex-direction:column;min-height:0;gap:10px;margin-top:9px}
.paper-interest-log>div {display:grid;grid-template-columns:1fr auto;grid-template-rows:auto 1fr;align-items:baseline;flex:1;min-height:0}
.paper-interest-log span {display:flex;align-items:center;gap:5px;font-weight:600}
.paper-interest-log .planner-stamp {width:24px;height:22px;flex:none}
.paper-interest-log .paper-writing-lines {width:100%;height:100%;grid-column:1/-1;margin:2px 0 0;min-height:21px}
.paper-cue-list {display:grid;gap:3px;margin-top:5px}
.paper-stop-list .paper-cue {display:grid;grid-template-columns:21px 1fr;align-items:start;gap:4px;margin:0}
.paper-cue .planner-stamp {display:block;width:21px;height:19px}
.paper-finish-leg {display:flex;align-items:center;gap:6px;border-top:1px solid var(--line);padding-top:5px;margin-top:8px!important;font-size:.85em}
.paper-finish-leg i {display:inline-block;flex:none}
.paper-compact-entry {margin-top:8px;border-top:1px solid var(--line);padding-top:8px;font-size:.9em}
.paper-compact-entry span {display:block;height:19px;border-bottom:1px solid var(--line)}
.paper-back .paper-discoveries .paper-journal-area {margin-top:11px}
.paper-stop-number {display:inline-flex;align-items:center;justify-content:center;flex:none;width:1.55em;height:1.55em;background:var(--route);color:white;border-radius:50%;font:bold .94em Arial,sans-serif}
.paper-continued .paper-stop-list li:first-child {margin-top:0}
.paper-discoveries {--spot:var(--discovery);background:#F3EFF4}.paper-observations {background:#F1F5F2}
.paper-register {margin-top:6px!important}
.paper-register li {display:flex;gap:8px;align-items:flex-start;border-bottom:1px solid var(--line);padding:5px 0;line-height:1.2}
.paper-register small {display:inline;white-space:nowrap;margin:0}
.paper-register p {font:normal .94em/1.28 Arial,sans-serif;color:var(--sub);margin-top:3px}
.paper-register .paper-check {display:grid;place-items:center}
.paper-sketch .paper-register {margin:0 0 12px!important}
.paper-check {width:1em;height:1em;border:1.5px solid var(--spot);border-radius:3px;background:white;margin-top:1px;flex:none}
.paper-journal-area {display:flex;flex-direction:column;flex:1;min-height:0}
.paper-journal-area h4 {font:550 1.25em/1.15 Arial,sans-serif;display:flex;align-items:center;gap:6px}
.paper-journal-area h4 svg {color:var(--spot);flex:none}
.paper-sketch-pad,.paper-writing-lines {flex:1;min-height:32px;margin-top:10px}
.paper-sketch-pad {border:1px solid #b6c7c9;border-radius:3px;background:radial-gradient(circle,#bdcace .8px,transparent 1px) 4px 4px / 12px 12px,white}
.paper-writing-lines {background: white url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 300 26' preserveAspectRatio='none'%3E%3Crect width='300' height='26' fill='%23ffffff'/%3E%3Cpath d='M0 25.4h300' stroke='%23bbcace' stroke-width='1'/%3E%3C/svg%3E") top left / 100% 26px repeat-y}
.paper-fold-cue {display:flex;align-items:center;gap:6px;border-top:1px solid var(--line);padding-top:6px;margin-top:8px;font-size:.82em;color:var(--sub)}.paper-fold-cue svg {flex:none;color:var(--spot)}
.paper-note {border-left:3px solid var(--spot);padding-left:9px;margin:12px 0!important}
.paper-note p {overflow-wrap:anywhere}.paper-observations .paper-journal-area {margin-top:15px}
.paper-log .paper-note {margin:0 0 12px!important}
.paper-date {display:flex;align-items:baseline;font-size:.9em;gap:6px;margin-top:8px!important}.paper-date span {flex:1;border-bottom:1px solid #9ba89b}
@media screen {
  .paper-offline-studies article {display:none;max-width:42rem;margin:1rem auto;padding:1.25rem;background:#fff;border:1px solid #bdcbd0;border-radius:1rem;color:#172e37}
  .paper-offline-studies article:target,.paper-offline-studies article:has(.paper-local-place:target) {display:block}
  .paper-local-place {display:none;scroll-margin:1rem;border-bottom:1px solid #bdcbd0;margin-bottom:1rem;color:#36545c}
  .paper-local-place:target {display:block}.paper-local-place p {margin:.4rem 0 .85rem}
  .paper-offline-studies h2 {font-size:1.65rem;margin:.8rem 0}.paper-offline-studies img {display:block;max-width:100%;height:auto;border-radius:.4rem}
  .paper-offline-studies audio {display:block;width:100%;margin:.8rem 0}.paper-offline-studies a {color:#126072}
  .paper-offline-studies small {display:block;line-height:1.5;color:#465862}

  .paper-proof[data-face="front"] .paper-back,.paper-proof[data-face="back"] .paper-front {display:none}
}
@media screen and (max-width:850px) {
  .paper-sheet {aspect-ratio:auto}.paper-columns {position:static;display:flex;flex-direction:column}.paper-column,.paper-cover {display:block}
  body:has(.paper-workspace) {min-width:0}
  .paper-front .paper-cover {display:contents}.paper-cover-face {order:0;background:var(--wash)}.paper-map-panel {order:1}.paper-trailhead {order:2}
  .paper-cover-face {display:grid;grid-template-columns:minmax(0,1fr) minmax(82px,29%);column-gap:14px}
  .paper-cover-face:has(.paper-cover-species) {display:flex;align-items:stretch}
  .paper-cover-face .paper-masthead {grid-column:1/-1;margin-bottom:14px}.paper-cover-face .paper-landscape {grid-column:2;grid-row:2/5;align-self:center;width:100%;height:auto;margin:0}
  .paper-cover-face .paper-park,.paper-cover-face h2,.paper-cover-summary {grid-column:1}
  .paper-trailhead,.paper-back .paper-column+.paper-column {border:0}.paper-sheet::after {display:none}
  .paper-elevation {grid-template-columns:1fr;gap:3px}.paper-elevation figcaption {display:flex;align-items:baseline;justify-content:space-between;gap:6px;flex-wrap:wrap}
  .paper-map-top {align-items:center}.paper-route-map {max-height:none}.paper-back .paper-cell:not(:first-child) {padding-top:0}
  .paper-back .paper-cell {min-height:auto}.paper-sketch-pad,.paper-writing-lines {min-height:90px}
  .paper-register li {padding:8px 0}.paper-continued:empty {display:none}
}
@media screen and (min-width:851px) and (max-width:1000px) {
  .paper-sheets {font-size:14px}.paper-cell,.paper-map-panel {padding:16px}
}
@media print {
  html,body,#root,.app-shell,.paper-workspace,.paper-proof {background:white!important;margin:0!important;padding:0!important;min-width:0!important;max-width:none!important;height:auto!important;overflow:visible!important;display:block!important}
  .app-shell:has(.paper-workspace)>:not(.paper-workspace),.paper-screen-only {display:none!important}
  .paper-sheets {width:100%;max-width:none;font:10.3pt/1.25 Arial,sans-serif;-webkit-print-color-adjust:exact;print-color-adjust:exact}
  .paper-sheet {display:block!important;width:100%;min-height:0;aspect-ratio:var(--ratio);margin:0!important;box-shadow:none;outline:0;break-inside:avoid;page-break-inside:avoid}
  /* Leave a little headroom for print drivers that round the printable height. */
  .paper-sheet {aspect-ratio:279.4 / 208.9}
  .paper-sheets[data-paper-size="a4"] .paper-sheet {aspect-ratio:297 / 203}
  .paper-sheet+.paper-sheet {break-before:page;page-break-before:always}
  .paper-columns {display:grid!important}.paper-cell,.paper-map-panel {padding:7mm 6mm}
  .paper-sheet h3,.paper-map-heading {font-size:18pt}.paper-cover h2 {font-size:23pt}
  .paper-landscape {height:23mm;margin:2mm 0}.paper-masthead {padding-bottom:1.6mm}
  .paper-map-top {margin-bottom:3mm}.paper-map-key {margin:2.4mm 0 1mm;font-size:8.8pt}
  .paper-elevation {margin:1.2mm 0 1.7mm;padding:1.4mm 0;gap:3mm}
  .paper-elevation figcaption strong {font-size:9pt}.paper-elevation figcaption span,.paper-profile-axis {font-size:8pt}.paper-profile-plot svg {height:6mm}
  .paper-map-credits {font-size:8.5pt}.paper-cover-summary {margin-top:2.5mm}
  .paper-register li {padding:1.2mm 0}.paper-stop-list li {padding-top:1.5mm;margin-top:1.5mm}
  .paper-cell.paper-itinerary {padding-block:5mm}.paper-stop-list p {font-size:9.6pt;line-height:1.24}
  .paper-interest-key {font-size:8.8pt}.paper-interest-key .planner-stamp {width:5mm;height:4.6mm}
  .paper-stop-list .paper-leg {font-size:8.5pt}.paper-stop-list .paper-cue {grid-template-columns:4.7mm 1fr;gap:1mm}
  .paper-cue .planner-stamp {width:4.7mm;height:4.25mm}
  .paper-stop-list .paper-species-cue {grid-template-columns:8.5mm minmax(0,1fr) 19mm;gap:1.5mm}
  .paper-cover-species figure {grid-template-columns:21mm minmax(0,1fr) 19mm;gap:2mm;padding-top:1mm}
  .paper-media-label {font-size:8.2pt;margin-top:.5mm}
  .paper-species-name {font-size:9.8pt;text-decoration:none}.paper-stop-list .paper-species-cue p {font-size:9.3pt;line-height:1.22}
  .paper-cover-species {margin:2mm 0 0;gap:1mm}
  .paper-cover-species figcaption {font-size:9pt}.paper-cover-species figcaption span {font-size:8.3pt}
  .paper-note {margin:2mm 0!important}.paper-finish-leg {font-size:8.7pt}
  .paper-back .paper-caption,.paper-cover-summary span,.paper-orient small {font-size:9pt}
  .paper-stop-list small,.paper-register small,.paper-note small {font-size:9pt}
  .paper-writing-lines {background-size:100% 7mm}.paper-fold-cue {font-size:8.5pt}
}
`;
