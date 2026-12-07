const assert=require('node:assert/strict');
const {JSDOM}=require('jsdom');
const dom=new JSDOM('<!doctype html><div id="root"></div>',{url:'http://localhost:5173',pretendToBeVisual:true});
for(const key of ['window','document','navigator','HTMLElement','HTMLInputElement','MutationObserver','localStorage','File','FileReader','Image','Event','MouseEvent','getComputedStyle'])global[key]=dom.window[key];
global.requestAnimationFrame=fn=>setTimeout(()=>fn(performance.now()),5);global.cancelAnimationFrame=clearTimeout;window.scrollTo=()=>{};
const React=require('react');const {render,screen,fireEvent,cleanup,waitFor}=require('@testing-library/react');
const esbuild=require('esbuild');
(async()=>{
await esbuild.build({entryPoints:['tests/platform-app-entry.tsx'],bundle:true,platform:'node',format:'cjs',outfile:'.qa/app.cjs',jsx:'automatic',external:['react','react/jsx-runtime','react-dom'],plugins:[{name:'mock-scene',setup(b){b.onResolve({filter:/\/(TerrainScene|GeographicMap)$/},args=>({path:args.path.includes('GeographicMap')?'geographic':'scene',namespace:'mock'}));b.onLoad({filter:/.*/,namespace:'mock'},args=>({contents:args.path==='geographic'?'import React from "react";export default function Scene(p){return React.createElement("div",{"data-testid":"geographic","data-route-points":p.route.length,"data-progress":p.progress},p.checkpoints.map((c,i)=>React.createElement("button",{key:i,onClick:()=>p.onCheckpoint(i)},"Open map notes for "+c.title)));}':'import React from "react";export default function Scene(p){return React.createElement("div",{"data-testid":"scene","data-kind":p.kind});}'}));}}]});
global.fetch = async () => new Response(JSON.stringify({user:null,notes:[],nextCursor:null}),{headers:{'Content-Type':'application/json'}});
const App=require('../.qa/app.cjs').default;
const click=async(name)=>{fireEvent.click(screen.getByRole('button',{name,exact:true}));await new Promise(r=>setTimeout(r,15));};
const state=()=>(JSON.parse(localStorage.getItem('trailscape-lower-yosemite-fall-v1')) || {unlockedDiscoveries:[],collectedFragments:[],userContributions:[],reflection:''});
render(React.createElement(App));await waitFor(()=>assert.ok(screen.getByText('Explore as a guest')));await click('Practice mode');assert.equal(screen.getAllByTestId('scene').length,7);
const libraryFeatures = new Map();
function readFeatureLabels(container) {
  const items = Array.from(container.querySelectorAll('.landscape-signatures [role="listitem"]'));
  assert.equal(items.length, 3);
  assert.ok(items.every(item => item.querySelector('svg.landscape-glyph') && item.textContent.trim()));
  return items.map(item => item.textContent.trim());
}
for (const tile of document.querySelectorAll('.atlas-tile[data-trail]')) {
  libraryFeatures.set(tile.dataset.trail, readFeatureLabels(tile));
}
assert.equal(libraryFeatures.size, 7);
assert.equal(new Set([...libraryFeatures.values()].map(labels => labels.join('|'))).size, 7);
function checkLandscapeIntro(park) {
  const intro = document.querySelector(`.landscape-intro[data-park="${park}"]`);
  assert.ok(intro, `Missing landscape introduction for ${park}`);
  const signatures = document.querySelector(`.landscape-opening-signatures[data-park="${park}"]`);
  assert.deepEqual(readFeatureLabels(signatures), libraryFeatures.get(park));
  const shell = intro.closest('main, [role="dialog"]');
  const model = shell.querySelector('.preview-terrain-workspace, .terrain-stage');
  assert.ok(model && (signatures.compareDocumentPosition(model) & 4) && (model.compareDocumentPosition(intro) & 4), 'Open with the park features and 3D terrain before the seasonal guide');
  assert.equal(shell.querySelector('.guide-jump').hash, '#' + intro.id);
  assert.ok(intro.querySelector('figcaption h2')?.textContent.trim());
  assert.ok(require('node:fs').existsSync('public' + intro.querySelector('img').getAttribute('src')));
  const choices = Array.from(intro.querySelectorAll('.intro-seasons button'));
  assert.equal(choices.length, 4);
  const observations = new Set();
  for (const choice of choices) {
    assert.ok(choice.querySelector('.season-scene'));
    fireEvent.click(choice);
    assert.equal(choice.getAttribute('aria-pressed'), 'true');
    observations.add(intro.querySelector('.intro-reading').textContent);
  }
  assert.equal(observations.size, 4);
}
for (const [park, name] of [['zion', 'Zion Canyon'], ['acadia', 'Acadia'], ['rainier', 'Mount Rainier'], ['minnewaska', 'Minnewaska'], ['grand', 'Grand Canyon']]) {
  await click(`Explore ${name}`);
  checkLandscapeIntro(park);
  await click('Close dialog');
}
await click('Desert & canyon');assert.equal(screen.getAllByTestId('scene').length,3);await click('All landscapes');
await click('California');assert.equal(screen.getAllByTestId('scene').length,2);assert.ok(screen.getByRole('button',{name:'Explore landscape: Joshua Tree',exact:true}));await click('All landscapes');await click('Explore landscape: Yosemite Valley');
checkLandscapeIntro('yosemite');
assert.ok(screen.getByRole('heading',{name:'Explore the terrain'}));
const terrainStage = document.querySelector('.terrain-stage');
await click('Expand terrain');assert.equal(terrainStage.getAttribute('role'),'dialog');
await click('Exit expanded map');assert.equal(terrainStage.getAttribute('role'),null);
const layerOptions = terrainStage.querySelector('details');
fireEvent.click(layerOptions.querySelector('summary'));
const traceLayer = screen.getByRole('checkbox', {name: 'Mapped trail'});
const savedBeforeTrace = state().routeSaved;
assert.equal(traceLayer.checked, false);
fireEvent.click(traceLayer);
assert.match(document.querySelector('.terrain-trail-key').textContent, /Western loop entrance/);
assert.equal(state().routeSaved, savedBeforeTrace);
fireEvent.click(traceLayer);
assert.equal(document.querySelector('.terrain-trail-key'), null);
const communityLayer=screen.getByRole('checkbox',{name:'Community notes'});
fireEvent.click(communityLayer);assert.equal(communityLayer.checked,true);
fireEvent.click(communityLayer);fireEvent.click(layerOptions.querySelector('summary'));
await click('Topographic');assert.equal(screen.getByRole('button',{name:'Topographic',exact:true}).getAttribute('aria-pressed'),'true');await click('Aerial 3D');
await click('Read trail notes');assert.ok(screen.getByText('Two deer were beside the woodland path this morning.'));assert.equal(state().unlockedDiscoveries.length,0);assert.equal(screen.queryByText('Leave a practice note'),null);assert.equal(screen.queryByText('Reveal the story'),null);
await click('Notes at Lower Fall Footbridge');assert.ok(screen.getByText('The falls sound much stronger than on my last visit.'));assert.equal(state().unlockedDiscoveries.length,0);
await click('TrailScape guide');assert.ok(screen.getByText('Story locked',{exact:false}));assert.equal(screen.queryByText('Reveal the story'),null);fireEvent.click(screen.getAllByRole('button',{name:'Community notes',exact:true}).at(-1));assert.ok(screen.getByText('The falls sound much stronger than on my last visit.'));await click('Close discovery');
await click('Plan a walk');
fireEvent.click(screen.getByRole('radio', {name:'Some hills'}));await click('2–4 hours');await click('Geology');fireEvent.change(screen.getByLabelText('Top interest'),{target:{value:'Geology'}});fireEvent.change(screen.getByLabelText('Walking route'),{target:{value:'yosemite'}});await click('Use this route');assert.ok(screen.getByRole('dialog',{name:'Check your trail match'}));await click('Use this walk');
const openPrepare = (title) => {
  const summary = screen.getByText(title, {exact:true}).closest('summary');
  assert.equal(summary.parentElement.open, false);
  fireEvent.click(summary);
  assert.equal(summary.parentElement.open, true);
};
openPrepare('Directions & trail details');
openPrepare('Stops along the way');
assert.ok(screen.getByText('You chose some hills.',{exact:false}));assert.equal(state().preferences.difficulty,'Moderate');assert.equal(state().preferences.theme,'Geology');assert.equal(state().routeSaved,true);
await click('Community notes: Western Approach');assert.ok(screen.getByText('Two deer were beside the woodland path this morning.'));await click('Close discovery');assert.equal(screen.queryByText('WHAT LIES AHEAD'),null);assert.equal(document.querySelector('.route-section-bar'),null);assert.equal(screen.queryByTestId('scene'),null);assert.ok(Number(screen.getByTestId('geographic').getAttribute('data-route-points'))>500);assert.ok(screen.getByRole('heading',{name:'Route sections'}));assert.equal(document.querySelectorAll('.itinerary-list>li').length,6);assert.ok(screen.getAllByRole('link',{name:/Download GPX/})[0]);
await click('Preview walk');openPrepare('Stops along the way');assert.ok(screen.getByText('DISCOVERY AHEAD · 01'));assert.equal(state().unlockedDiscoveries.length,0);
await new Promise(r=>setTimeout(r,180));await click('Pause simulation');assert.ok(screen.getByText('Paused'));await click('Resume simulation');await click('Finish preview');assert.equal(state().unlockedDiscoveries.length,0);assert.equal(state().collectedFragments.length,0);
await click('Start this walk');assert.equal(state().onTrailMode,true);assert.equal(screen.queryByRole('textbox'),null);
await click('Simulate arrival');assert.equal(state().unlockedDiscoveries[0],'meadow');assert.ok(screen.getByText('DISCOVERY UNLOCKED · 01'));assert.equal(document.querySelector('.story-copy'),null);
await click('Reveal the story');assert.equal(screen.getByRole('button',{name:'TrailScape guide'}).getAttribute('aria-pressed'),'true');assert.match(document.querySelector('.story-copy').textContent, /a gap high above you/i);
await click('Collect the forest edge fragment');assert.equal(state().collectedFragments.length,1);fireEvent.click(document.querySelector('.open-community-link'));assert.ok(screen.getByText('Two deer were beside the woodland path this morning.'));
await click('Leave a practice note');await click('Trail update…');fireEvent.change(screen.getByRole('textbox',{name:'Your observation'}),{target:{value:'Soft rain on the grasses, and small birds at the river edge.'}});await click('Keep practice note');assert.equal(state().userContributions.length,1);assert.ok(screen.getByText('Soft rain on the grasses, and small birds at the river edge.'));
await click('Continue walk');
for(const name of ['waterfall','trail connections','woodland','creekside']){await click('Simulate arrival');await click('Reveal the story');await click(`Collect the ${name} fragment`);await click('Continue walk');}
assert.equal(state().collectedFragments.length,5);assert.equal(state().unlockedDiscoveries.length,5);assert.equal(state().routeFinished,false);assert.ok(Number(screen.getByTestId('geographic').getAttribute('data-progress'))<1);await click('Simulate return');assert.equal(state().routeFinished,true);assert.equal(screen.getByTestId('geographic').getAttribute('data-progress'),'1');assert.ok(screen.getByRole('heading',{level:1,name:/Your Yosemite field journal/}));
await click('Western Approach');assert.match(document.querySelector('.story-copy').textContent, /a gap high above you/i);
await click('Done reading');assert.equal(state().collectedFragments.length,5);
await click('Reflect on this trail');fireEvent.change(screen.getByRole('textbox',{name:'Your trail reflection'}),{target:{value:'I noticed how the forest changed the sound of the river.'}});await click('Save reflection');assert.equal(state().reflection,'I noticed how the forest changed the sound of the river.');
cleanup();render(React.createElement(App));await waitFor(()=>assert.ok(screen.getByText('Explore as a guest')));await click('Practice mode');fireEvent.click(screen.getByRole('button',{name:/Open field journal/}));assert.ok(screen.getByText('Creekside Return'));assert.equal(state().userContributions.length,1);

const yoseBefore=localStorage.getItem('trailscape-lower-yosemite-fall-v1');
await click('Joshua Tree');checkLandscapeIntro('joshua');assert.ok(screen.getByRole('heading',{level:1,name:/Joshua Tree/}));assert.ok(screen.getByTestId('scene').getAttribute('data-kind')==='joshua');assert.ok(screen.getByRole('region',{name:'Joshua Tree landscape field study'}));
const barker=()=>(JSON.parse(localStorage.getItem('trailscape-barker-dam-v1')) || {unlockedDiscoveries:[],collectedFragments:[],userContributions:[],reflection:''});
assert.equal(barker().collectedFragments.length,0);await click('Read trail notes');assert.ok(screen.getByText('Look at the different textures on the boulders beside the path.'));assert.equal(screen.queryByText('Reveal the story'),null);await click('Close discovery');await click('Plan a walk');fireEvent.change(screen.getByLabelText('Walking route'),{target:{value:'joshua'}});await click('Use this route');
openPrepare('Directions & trail details');assert.ok(screen.getByText('Counterclockwise loop',{selector:'.route-facts-line span'}));assert.ok(screen.getByText('1.27 mi mapped'));assert.ok(screen.getAllByRole('link',{name:/Download GPX/})[0].getAttribute('href').includes('barker-dam.gpx'));assert.ok(screen.getByText('NPS lists 1.1 mi.',{exact:false}));assert.ok(screen.getByText('Not wheelchair accessible',{exact:false}));assert.match(document.querySelector('.prepare-walking-time').textContent,/~30–45 min/);
await click('Preview walk');await click('Finish preview');assert.equal(barker().unlockedDiscoveries.length,0);await click('Start this walk');
for(const name of ['granite','seasonal water','desert plants','wash','desert memory']){await click('Simulate arrival');await click('Reveal the story');await click(`Collect the ${name} fragment`);if(name==='granite'){await click('Leave a practice note');fireEvent.change(screen.getByRole('textbox',{name:'Your observation'}),{target:{value:'Different grains in the rock beside the desert path.'}});await click('Keep practice note');assert.ok(screen.getByText('Different grains in the rock beside the desert path.'));}await click('Continue walk');}
assert.equal(barker().collectedFragments.length,5);assert.equal(barker().routeFinished,false);await click('Simulate return');assert.ok(screen.getByRole('heading',{level:1,name:/Your Joshua Tree field journal/}));assert.equal(barker().userContributions.length,1);assert.equal(localStorage.getItem('trailscape-lower-yosemite-fall-v1'),yoseBefore);
await click('Reset practice journey');fireEvent.click(screen.getByRole('dialog').querySelector('.button-primary'));await new Promise(r=>setTimeout(r,15));assert.equal(barker().collectedFragments.length,0);assert.equal(localStorage.getItem('trailscape-lower-yosemite-fall-v1'),yoseBefore);await click('Explore landscape: Yosemite Valley');fireEvent.click(screen.getByRole('button',{name:/Open field journal/}));assert.ok(screen.getByRole('heading',{level:1,name:/Your Yosemite field journal/}));assert.equal(state().userContributions.length,1);
await click('Reset practice journey');fireEvent.click(screen.getByRole('dialog').querySelector('.button-primary'));await new Promise(r=>setTimeout(r,15));assert.equal(state().collectedFragments.length,0);assert.equal(state().reflection,'');assert.equal(screen.getAllByTestId('scene').length,7);
console.log('PASS: both California trails, Barker complete journey, correct desert metadata, independent notes/progress and reset, seven-model atlas, filters, trail selection, customization, community notes before arrival, independently locked guide, real geographic route after early 3D, six-leg itinerary, GPX link, map-view controls, simulation pause, no preview unlocking, all five arrivals plus separate final trailhead return, notice/learn/collect, contributions, persistence, reflection, and reset.');
cleanup();
})().catch(e=>{console.error(e);process.exitCode=1;});
