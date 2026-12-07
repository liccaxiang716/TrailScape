import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
import { build } from 'esbuild';
import { JSDOM } from 'jsdom';
import { createBackendFixture } from './backend-fixture.mjs';
const require=createRequire(import.meta.url);
const dom=new JSDOM('<!doctype html><div id="root"></div>',{url:'https://trailscape.example',pretendToBeVisual:true});
for(const key of ['window','document','navigator','HTMLElement','HTMLInputElement','MutationObserver','localStorage','File','FileReader','Image','Event','MouseEvent','getComputedStyle'])Object.defineProperty(globalThis,key,{value:dom.window[key],configurable:true,writable:true});
globalThis.requestAnimationFrame=fn=>setTimeout(()=>fn(performance.now()),5);globalThis.cancelAnimationFrame=clearTimeout;window.scrollTo=()=>{};
Object.defineProperty(window,'isSecureContext',{value:true});
let positionCallback,watchCount=0,cleared=[];
Object.defineProperty(navigator,'geolocation',{value:{watchPosition(ok){positionCallback=ok;return ++watchCount;},clearWatch(id){cleared.push(id);}}});
await build({entryPoints:['tests/platform-app-entry.tsx'],bundle:true,platform:'node',format:'cjs',outfile:'.qa/platform-app.cjs',jsx:'automatic',external:['react','react/jsx-runtime','react-dom'],loader:{'.css':'empty'},plugins:[{name:'mock-scenes',setup(b){b.onResolve({filter:/\/(TerrainScene|GeographicMap)$/},args=>({path:args.path.includes('GeographicMap')?'geographic':'scene',namespace:'mock'}));b.onLoad({filter:/.*/,namespace:'mock'},args=>({contents:args.path==='geographic'?'import React from "react";export default function Map(p){return <div data-testid="map" data-location={p.locationMode} data-latitude={p.devicePosition?.latitude}>{p.checkpoints.map((c,i)=><button key={c.id} onClick={()=>p.onCheckpoint(i)}>Map notes: {c.title}</button>)}</div>}':'import React from "react";export default function Scene(){return <div data-testid="landscape"/>}',loader:'tsx'}));}}]});
await build({entryPoints:['server/api.ts'],outfile:'.qa/platform-api.mjs',bundle:true,platform:'neutral',format:'esm',target:'es2022'});
const {handleApi}=await import('../.qa/platform-api.mjs');
const fixture=createBackendFixture();const env={DB:fixture.db,BUCKET:fixture.bucket,MODERATOR_EMAIL:'moderator@example.test'};
let account=null;
const writes=[];
globalThis.fetch=async(path,opts={})=>{
 const method=opts.method||'GET';const headers=new Headers(opts.headers);if(account){headers.set('oai-authenticated-user-id',account);headers.set('oai-authenticated-user-email',account+'@example.test');}if(method!=='GET')headers.set('origin',window.location.origin);
 if(method!=='GET')writes.push({path,account,method});
 return handleApi(new Request(new URL(path,window.location.origin),{...opts,headers}),env);
};
const React=require('react');const {render,screen,within,fireEvent,cleanup,waitFor,act}=require('@testing-library/react');const App=require('../.qa/platform-app.cjs').default;
const click=async(name)=>{await act(async()=>{fireEvent.click(screen.getByRole('button',{name,exact:true}));await new Promise(r=>setTimeout(r,10));});};
const waitSaved=()=>waitFor(()=>assert.ok(screen.getByText(/Journey saved to your account|No saved journey yet/)));
const readJourney=async(trail)=>{const r=await fetch('/api/journeys/'+trail);assert.equal(r.status,200);return r.json();};
const stops={yosemite:JSON.parse(readFileSync('public/geodata/yosemite-route-source.json','utf8')).discoveryStops,joshua:JSON.parse(readFileSync('src/joshuaStops.json','utf8'))};
const finishes={yosemite:JSON.parse(readFileSync('src/geoRoute.json','utf8')).coordinates?.[0],joshua:JSON.parse(readFileSync('src/joshuaRoute.json','utf8')).coordinates[0]};
if(!finishes.yosemite){const g=JSON.parse(readFileSync('src/geoRoute.json','utf8'));finishes.yosemite=Array.isArray(g)?g[0]:g.geometry.coordinates[0];}
async function sendFix(coord){await act(async()=>{positionCallback({coords:{latitude:coord[1],longitude:coord[0],accuracy:5},timestamp:Date.now()});});}
try {
 render(React.createElement(App));await waitFor(()=>assert.ok(screen.getByText('Explore as a guest')));
 await click('About');
 const about = screen.getByRole('dialog', {name:'About TrailScape'});
 assert.ok(within(about).getByRole('heading', {name:'A living atlas of trails.', level:2}));
 assert.ok(within(about).getByText('Prepare for the journey digitally. Experience the landscape physically. Enrich it collectively.'));
 assert.equal(about.querySelector('.about-principles'), null);
 assert.doesNotMatch(about.textContent, /senior design capstone|sign in|profile name/i);
 await click('Close dialog');
 assert.equal(screen.queryByRole('dialog', {name:'About TrailScape'}), null);
 assert.equal(watchCount,0);await click('Explore landscape: Yosemite Valley');
 const pretrip = document.querySelector('.walk-reading[data-stage="before"]');
 fireEvent.click(pretrip.querySelector('summary'));
 assert.ok(pretrip.open);
 assert.match(pretrip.textContent, /Tribal stewards/);
 assert.match(pretrip.querySelector('a').href, /nps\.gov/);
 assert.equal(document.querySelector('.field-reading'), null);
 await click('Read trail notes');await waitFor(()=>assert.ok(screen.getByText('No notes here yet.')));
 assert.equal(screen.queryByText('Two deer were beside the woodland path this morning.'),null);assert.equal(screen.queryByText('Leave a community note'),null);
 await click('TrailScape guide');assert.ok(screen.getByText('Story locked',{exact:false}));await click('Close discovery');
 await click('Plan a walk');fireEvent.change(screen.getByLabelText('Walking route'),{target:{value:document.querySelector('.app-shell').dataset.activeTrail}});await click('Use this route');await click('Start this walk');
 assert.ok(screen.getByRole('dialog',{name:'Your TrailScape account'}));assert.equal(screen.getByRole('dialog').querySelector('a[href^="/signin-with-chatgpt"]').target,'_top');assert.equal(writes.length,0);assert.equal(watchCount,0);cleanup();
 account='alice';render(React.createElement(App));await waitSaved();await click('Explore landscape: Yosemite Valley');await waitSaved();await click('Plan a walk');fireEvent.change(screen.getByLabelText('Walking route'),{target:{value:document.querySelector('.app-shell').dataset.activeTrail}});await click('Use this route');await waitSaved();await click('Start this walk');
 assert.equal(screen.queryByText('Simulate arrival'),null);assert.equal(watchCount,0);assert.equal(screen.getByTestId('map').dataset.location,'device');
 const nextAction = screen.getByRole('region',{name:'Western Approach'});
 assert.ok(within(nextAction).getByRole('button',{name:'Use my location'}));
 assert.equal(within(nextAction).queryByRole('button',{name:'Check in at this place'}),null);
 const clue = screen.getByText('Story clue',{selector:'summary'}).closest('details');
 const routeDetails = screen.getByText('Directions & planned stops',{selector:'summary'}).closest('details');
 assert.equal(clue.open,false); assert.equal(routeDetails.open,false);
 fireEvent.click(clue.querySelector('summary'));
 assert.ok(clue.open && clue.querySelector('p').textContent.includes('?'));
 assert.equal(document.querySelector('.field-reading'),null);
 fireEvent.click(clue.querySelector('summary'));
 await click('Use my location');assert.equal(watchCount,1);
 const fragmentNames={yosemite:['forest edge','waterfall','trail connections','woodland','creekside'],joshua:['granite','seasonal water','desert plants','wash','desert memory']};
 async function completeTrail(trail){
   for(let i=0;i<5;i++){
     await sendFix(stops[trail][i].coordinate);await click('Check in at this place');await waitFor(()=>assert.ok(screen.getByText(`DISCOVERY UNLOCKED · 0${i+1}`)));
     assert.equal((await readJourney(trail)).state.unlockedDiscoveries.length,i+1);
     await click('Reveal the story');
     await waitFor(()=>assert.match(document.querySelector('.field-reading .story-credit')?.href ?? '', /nps\.gov/));
     if(trail==='yosemite' && i===0) assert.match(document.querySelector('.field-reading').textContent, /A pantry in an oak/);
     await click(`Collect the ${fragmentNames[trail][i]} fragment`);
     if(trail==='yosemite'&&i===0){
       const message = 'A fresh observation shared from the real field journey.';
       await click('Leave a community note');
       fireEvent.change(screen.getByRole('textbox',{name:'Your observation'}),{target:{value:message}});
       await click('Publish community note');
       await waitFor(()=>{
         const panel = document.querySelector('.community-panel');
         assert.ok(panel);
         assert.ok(within(panel).getByRole('heading',{name:'Western Approach'}));
         assert.ok(within(panel).getByText(message));
         assert.ok(within(panel).getByText('Checked in here'));
       });
     }
     await click('Continue walk');
   }
   await sendFix(finishes[trail]);await click('Check in at the finish');await waitFor(()=>assert.ok(screen.getByRole('heading',{level:1,name:trail==='yosemite'?/Your Yosemite field journal/:/Your Joshua Tree field journal/})));
   const record=await readJourney(trail);assert.equal(record.state.routeFinished,true);assert.equal(record.state.collectedFragments.length,5);
 }
 await completeTrail('yosemite');assert.ok(cleared.length>0);
 assert.match(document.querySelector('.walk-reading[data-stage="after"]').textContent, /volume changes/);
 await click('Western Approach');
 await waitFor(()=>assert.match(document.querySelector('.field-reading')?.textContent ?? '', /A pantry in an oak/));
 await click('Done reading');
 await click('Reflect on this trail');fireEvent.change(screen.getByRole('textbox',{name:'Your trail reflection'}),{target:{value:'A private reflection in my account.'}});await click('Save reflection');await waitSaved();assert.equal((await readJourney('yosemite')).state.reflection,'A private reflection in my account.');
 await click('Joshua Tree');await waitSaved();await click('Plan a walk');fireEvent.change(screen.getByLabelText('Walking route'),{target:{value:document.querySelector('.app-shell').dataset.activeTrail}});await click('Use this route');await waitSaved();await click('Start this walk');await click('Use my location');await completeTrail('joshua');
 assert.equal((await readJourney('yosemite')).state.collectedFragments.length,5);
 await click('Journeys');await waitFor(()=>assert.ok(screen.getByRole('button',{name:/Lower Yosemite Fall Loop.*Completed/})));assert.ok(screen.getByRole('button',{name:/Joshua Tree.*Completed/}));await click('Close dialog');
 await click('Practice mode');assert.equal(screen.getByRole('button',{name:'Practice mode'}).getAttribute('aria-pressed'),'true');await click('Journeys');await waitFor(()=>assert.ok(screen.getByRole('button',{name:/Lower Yosemite Fall Loop.*Completed/})));await act(async()=>{fireEvent.click(screen.getByRole('button',{name:/Lower Yosemite Fall Loop.*Completed/}));});await waitFor(()=>assert.ok(screen.getByRole('heading',{level:1,name:/Your Yosemite field journal/})));assert.equal(screen.getByRole('button',{name:'Field journey'}).getAttribute('aria-pressed'),'true');assert.ok(screen.getByText('A private reflection in my account.',{exact:false}));await click('Journeys');await waitFor(()=>assert.ok(screen.getByRole('button',{name:/Joshua Tree.*Completed/})));await act(async()=>{fireEvent.click(screen.getByRole('button',{name:/Joshua Tree.*Completed/}));});await waitFor(()=>assert.ok(screen.getByRole('heading',{level:1,name:/Your Joshua Tree field journal/})));
 await click('Reset personal journey');await act(async()=>{fireEvent.click(screen.getByRole('dialog').querySelector('.button-primary'));});await waitFor(()=>assert.equal(screen.getAllByTestId('landscape').length,7));assert.equal((await readJourney('joshua')).state.collectedFragments.length,0);assert.equal((await readJourney('yosemite')).state.collectedFragments.length,5);cleanup();
 account='bob';render(React.createElement(App));await waitSaved();await click('Explore landscape: Yosemite Valley');await waitSaved();assert.equal((await readJourney('yosemite')).state.collectedFragments.length,0);await click('Read trail notes');await waitFor(()=>assert.ok(screen.getByText('A fresh observation shared from the real field journey.')));assert.equal(screen.queryByRole('button',{name:'Delete my note'}),null);assert.ok(screen.getByRole('button',{name:'Report'}));cleanup();
 account=null;render(React.createElement(App));await waitFor(()=>assert.ok(screen.getByText('Explore as a guest')));await click('Explore landscape: Yosemite Valley');await click('Read trail notes');await waitFor(()=>assert.ok(screen.getByText('A fresh observation shared from the real field journey.')));assert.equal(screen.queryByText('A private reflection in my account.'),null);assert.equal(screen.queryByRole('button',{name:'Report'}),null);await click('Close discovery');await click('Living map');
 assert.ok(screen.getByRole('region',{name:'Living map places'}));
 assert.equal(screen.queryByRole('button',{name:'My field journal'}),null);
 const stages=screen.getByRole('navigation',{name:'Journey stages'});
 assert.equal(within(stages).getByRole('button',{name:'Discover'}).getAttribute('aria-description'),'Unlock stories');
 assert.equal(within(stages).getByRole('button',{name:'Living map'}).getAttribute('aria-description'),'Hiker notes');
 assert.ok(screen.getByRole('heading',{name:'Hiker notes'}));
 await click('Read observations at Western Approach');
 await waitFor(()=>assert.ok(screen.getByText('A fresh observation shared from the real field journey.')));
 assert.equal(screen.queryByRole('button',{name:'Leave a community note'}),null);
 assert.equal(screen.queryByText('A private reflection in my account.'),null);
 console.log('PASS real app → API → transactional SQLite: guest public feed + locked guide + sign-in gate; explicit GPS only; five device check-ins, collection, real community publish and final finish for both California trails; private reflection, saved account journeys, trail isolation/reset, second-account isolation, public note persists without sample content or private-state leak.');
} finally {cleanup();fixture.close();dom.window.close();}
