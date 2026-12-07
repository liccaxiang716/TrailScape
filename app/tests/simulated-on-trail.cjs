const assert = require('node:assert/strict');
const { mkdirSync, readFileSync } = require('node:fs');
const { JSDOM } = require('jsdom');
const esbuild = require('esbuild');

const dom = new JSDOM('<!doctype html><div id="root"></div>', {
  url: 'https://trailscape.example', pretendToBeVisual: true,
});
for (const key of ['window', 'document', 'navigator', 'Element', 'HTMLElement', 'HTMLInputElement', 'MutationObserver', 'localStorage', 'File', 'FileReader', 'Image', 'Event', 'MouseEvent', 'getComputedStyle']) {
  Object.defineProperty(globalThis, key, { value: dom.window[key], configurable: true, writable: true });
}
global.requestAnimationFrame = fn => setTimeout(() => fn(performance.now()), 5);
global.cancelAnimationFrame = clearTimeout;
window.scrollTo = () => {};
const playedClips = [];
const sounding = new WeakSet();
Object.defineProperty(dom.window.HTMLMediaElement.prototype, 'paused', {get() {return !sounding.has(this);}});
dom.window.HTMLMediaElement.prototype.pause = function () {
  if (sounding.delete(this)) this.dispatchEvent(new Event('pause'));
};
dom.window.HTMLMediaElement.prototype.play = function () {
  playedClips.push(this.getAttribute('src'));
  sounding.add(this);
  this.dispatchEvent(new Event('play'));
  return Promise.resolve();
};
Object.defineProperty(window, 'isSecureContext', { value: true });
let gpsRequests = 0;
Object.defineProperty(navigator, 'geolocation', {
  value: {
    watchPosition() { gpsRequests++; throw new Error('Simulation must never request device location'); },
    clearWatch() {},
  },
});

const React = require('react');
const { render, screen, fireEvent, cleanup, waitFor, act, within } = require('@testing-library/react');
const clone = value => JSON.parse(JSON.stringify(value));
let account = null;
let cloud = {};
const writes = [];
global.fetch = async (path, options = {}) => {
  const method = options.method || 'GET';
  if (method !== 'GET') {
    writes.push({ path, method });
    return new Response(JSON.stringify({ error: { code: 'unexpected_write', message: 'Simulation must stay on this device.' } }), {
      status: 503, headers: { 'Content-Type': 'application/json' },
    });
  }
  let body;
  if (path === '/api/session') body = { user: account };
  else if (path.startsWith('/api/journeys/')) {
    const id = path.split('/').at(-1);
    body = { state: clone(cloud[id]), version: 4, updatedAt: '2026-11-11T00:00:00.000Z' };
  } else if (path === '/api/journeys') body = { journeys: [] };
  else body = { notes: [], nextCursor: null };
  return new Response(JSON.stringify(body), { headers: { 'Content-Type': 'application/json' } });
};

async function click(name, root = screen) {
  await act(async () => {
    fireEvent.click(root.getByRole('button', { name, exact: true }));
    await new Promise(resolve => setTimeout(resolve, 15));
  });
}

(async () => {
  mkdirSync('.qa', { recursive: true });
  await esbuild.build({
    stdin: {
      contents: 'import App from "./src/App"; import {PlatformProvider} from "./src/platform"; export {initialState} from "./src/data"; export {trailConfigs} from "./src/trailCatalog"; export {walkById} from "./src/planning/walkCatalog"; export default function TestApp(){return <PlatformProvider><App /></PlatformProvider>}',
      sourcefile: 'simulation-test-entry.tsx', resolveDir: process.cwd(), loader: 'tsx',
    },
    bundle: true, platform: 'node', format: 'cjs', outfile: '.qa/simulated-on-trail-app.cjs', jsx: 'automatic',
    external: ['react', 'react/jsx-runtime', 'react-dom'], loader: { '.css': 'empty' },
    plugins: [{ name: 'mock-only-map-rendering', setup(builder) {
      builder.onResolve({ filter: /\/(TerrainScene|GeographicMap)$/ }, args => ({
        path: args.path.includes('GeographicMap') ? 'map' : 'terrain', namespace: 'simulation-mock',
      }));
      builder.onLoad({ filter: /.*/, namespace: 'simulation-mock' }, args => ({
        loader: 'tsx', contents: args.path === 'map'
          ? 'import React from "react"; export default function Map(p){return <div data-testid="route-map" data-mode={p.mode} data-location={p.locationMode} data-progress={p.progress}>{p.checkpoints.map((stop,index)=><button key={stop.id} onClick={()=>p.onCheckpoint(index)}>Map notes: {stop.title}</button>)}</div>}'
          : `import React from "react";
            export default function Terrain({walk, progress}) {
              const simulation = walk?.simulation;
              const index = simulation?.arrived;
              const stop = index == null ? null : walk.plan.moments[index];
              return <div data-testid="terrain-model" data-progress={progress} data-follow={simulation?.follow}
                data-trail-level={simulation?.trailLevel ?? false} data-playing={simulation?.playing} data-arrived={stop?.id} data-stops={walk?.plan.moments.map(m => m.id).join(",")}>
                {simulation?.trailLevel && <div className="trail-eye" role="group" aria-label="Trail-level landscape" tabIndex={0}/>}
                {stop && <button onClick={() => simulation.onStory(index)}>Open story at {stop.place}</button>}
              </div>;
            }`,
      }));
    } }],
  });
  const { default: App, initialState, trailConfigs, walkById } = require('../.qa/simulated-on-trail-app.cjs');
  const empty = () => ({ ...clone(initialState), preferences: { ...initialState.preferences } });
  const saved = id => JSON.parse(localStorage.getItem(trailConfigs[id].storageKey));
  const trailButton = id => `Explore landscape: ${id === 'yosemite' ? 'Yosemite Valley' : 'Joshua Tree'}`;
  const firstFragment = id => id === 'yosemite' ? 'forest edge' : 'granite';
  const guestReady = () => waitFor(() => assert.ok(screen.getByText('Explore as a guest')));
  const accountReady = () => waitFor(() => assert.ok(screen.getByText('Journey saved to your account')));

  async function openRoute(id) {
    render(React.createElement(React.StrictMode, null, React.createElement(App)));
    await (account ? accountReady() : guestReady());
    await click(trailButton(id));
    await (account ? accountReady() : guestReady());
    await click('Plan a walk');
    fireEvent.change(screen.getByLabelText('Walking route'),{target:{value:id}});
    await click('Use this route');
    await waitFor(() => assert.equal(screen.getByTestId('route-map').dataset.mode, 'route'));
  }
  async function createPersonalWaterfallRoute() {
    render(React.createElement(App));
    await guestReady();
    await click(trailButton('yosemite'));
    await click('Plan a walk');
    await click('Waterfalls');
    await click('Birdsong');
    fireEvent.change(screen.getByLabelText('Add a must-see place'), {target:{value:'river'}});
    fireEvent.change(screen.getByLabelText('Exact time limit'), {target:{value:'55'}});
    fireEvent.change(screen.getByLabelText('Distance limit'), {target:{value:'0.75'}});
    await click('Use this route');
    return walkById(document.querySelector('.app-shell').dataset.walk);
  }
  async function assertSimulation(id) {
    await waitFor(() => assert.ok(screen.getByRole('button', { name: 'Simulate arrival', exact: true })));
    assert.equal(document.querySelector('.app-shell').dataset.activeTrail, id);
    assert.equal(screen.getByRole('button', { name: 'Practice mode', exact: true }).getAttribute('aria-pressed'), 'true');
    assert.equal(screen.getByTestId('route-map').dataset.mode, 'trail');
    assert.equal(screen.getByTestId('route-map').dataset.location, 'practice');
    assert.equal(screen.queryByRole('button', { name: 'Use my location', exact: true }), null);
    assert.equal(screen.queryByRole('dialog', { name: 'Your TrailScape account' }), null);
    assert.equal(saved(id).routeSaved, true);
    assert.equal(saved(id).onTrailMode, true);
    assert.equal(gpsRequests, 0);
  }

  try {
    // Each entry is tested from ordinary field mode without requiring sign-in.
    for (const id of ['yosemite', 'joshua']) {
      for (const entry of ['route', 'preview', 'ready']) {
        cleanup(); localStorage.clear(); account = null;
        await openRoute(id);
        if (entry !== 'route') await click('Preview walk');
        if (entry === 'ready') await click('Finish preview');
        const target = within(document.querySelector(entry === 'route' ? '.map-route-summary' : '.trail-panel'));
        await click('Simulate on trail', target);
        await assertSimulation(id);
        if (entry === 'route') {
          const map = screen.getByTestId('route-map');
          const controls = within(screen.getByRole('region', {name:'Practice walking controls'}));
          const firstStop = trailConfigs[id].geography.checkpointFractions[0];
          await waitFor(() => assert.ok(Number(map.dataset.progress) > 0));
          await click('Pause walking', controls);
          const pausedAt = Number(map.dataset.progress);
          assert.ok(pausedAt < firstStop);
          await act(async () => { await new Promise(resolve => setTimeout(resolve,180)); });
          assert.equal(Number(map.dataset.progress), pausedAt);
          assert.deepEqual(saved(id).unlockedDiscoveries, []);
          await click('Walking speed 1×, change speed', controls);
          await click('Walking speed 2×, change speed', controls);
          await click('Walk on', controls);
          await waitFor(() => assert.deepEqual(saved(id).unlockedDiscoveries,[trailConfigs[id].checkpoints[0].id]), {timeout:6000});
          assert.equal(Number(map.dataset.progress), firstStop, 'walking stops exactly at the geographic fraction');
        } else {
          await click('Simulate arrival');
        }
        assert.deepEqual(saved(id).unlockedDiscoveries, [trailConfigs[id].checkpoints[0].id]);
        await click('Reveal the story');
        await click(`Collect the ${firstFragment(id)} fragment`);
        assert.deepEqual(saved(id).collectedFragments, [trailConfigs[id].checkpoints[0].id]);
        await click('Continue walk');
        if (entry === 'route') {
          const walkOn = screen.getByRole('button',{name:'Walk on',exact:true});
          assert.ok(!walkOn.disabled);
          assert.equal(Number(screen.getByTestId('route-map').dataset.progress),trailConfigs[id].geography.checkpointFractions[0]);
          assert.equal(screen.queryByRole('button',{name:'Pause walking',exact:true}),null,'reading a story never restarts movement');
        }
        assert.equal(writes.length, 0);
      }
    }

    // The follow camera and both views share one cursor on the route built in the planner.
    cleanup(); localStorage.clear(); account = null;
    const custom = await createPersonalWaterfallRoute();
    assert.equal(custom?.sourceWalkId, 'yosemite', 'uses a route variant generated from the requested places and distance');
    assert.ok(custom.geography.mappedLengthMeters <= .75 * 1609.344);
    const stopIndex = custom.checkpoints.findIndex(stop => stop.id === 'river');
    assert.ok(stopIndex >= 0);
    await click('Simulate in 3D', within(document.querySelector('.trail-panel')));
    const model = () => screen.getByTestId('terrain-model');
    const player = () => within(screen.getByRole('region',{name:'Practice walking controls'}));
    await waitFor(() => assert.equal(model().dataset.follow,'true'));
    assert.equal(model().dataset.stops, custom.checkpoints.map(stop => stop.id).join(','));
    await waitFor(() => assert.ok(Number(model().dataset.progress) > 0));
    await click('Pause walking', player());
    const paused = Number(model().dataset.progress);
    const camera = within(screen.getByRole('group', {name:'Practice camera'}));
    await click('Free camera', camera);
    assert.equal(model().dataset.follow, 'false');
    await click('Follow hiker', camera);
    assert.equal(model().dataset.follow, 'true');
    assert.equal(Number(model().dataset.progress), paused);
    await click('Trail map', player());
    assert.equal(Number(screen.getByTestId('route-map').dataset.progress), paused);
    await click('3D landscape', player());
    assert.equal(Number(model().dataset.progress), paused);
    assert.equal(model().dataset.playing, 'false');
    await click('Walking speed 1×, change speed',player());
    await click('Walking speed 2×, change speed',player());
    for (let i = 0; i <= stopIndex; i++) {
      await click('Walk on', player());
      const stop = custom.checkpoints[i];
      await waitFor(() => assert.equal(model().dataset.arrived, stop.id), {timeout:7000});
      assert.equal(Number(model().dataset.progress),custom.geography.checkpointFractions[i]);
      assert.equal(model().dataset.playing,'false');
      assert.equal(screen.queryByRole('region',{name:`Unlocked story at ${stop.title}`}), null,
        'arriving invites a story tap before opening the reading');
      // The pin and the keyboard-friendly transport action both open this actual stop.
      if (i === stopIndex) await click(`Open story at ${stop.title}`, within(model()));
      else await click('Explore stop', player());
      const reading = await screen.findByRole('region',{name:`Unlocked story at ${stop.title}`});
      if (stop.id === 'meadow') {
        const bird = within(reading).getByRole('button', {name:/Hear Acorn woodpecker/i});
        await act(async () => { fireEvent.click(bird); });
        const guide = screen.getByRole('dialog', {name:/Acorn woodpecker field guide/i});
        assert.equal(guide.querySelector('audio').getAttribute('src'), '/encounters/acorn-woodpecker.mp3');
        assert.equal(playedClips.at(-1), '/encounters/acorn-woodpecker.mp3');
        await click('Close field guide', within(guide));
      }
      const reveal = within(reading).queryByRole('button',{name:'Reveal the story'});
      if (reveal) await click('Reveal the story', within(reading));
      const collect = within(reading).getByRole('button',{name:/^Collect/i});
      await act(async () => {fireEvent.click(collect);});
      await click('Back to hiker');
      assert.equal(Number(model().dataset.progress), custom.geography.checkpointFractions[i]);
    }
    const practiced = JSON.parse(localStorage.getItem(custom.storageKey));
    assert.ok(practiced.collectedFragments.includes('river'));
    assert.ok(playedClips.includes('/encounters/acorn-woodpecker.mp3'), 'the selected birdsong stop played its place-specific recording');
    const preciseStop = Number(model().dataset.progress);
    await click('Walk on', player());
    await waitFor(() => assert.ok(Number(model().dataset.progress) > preciseStop));
    assert.equal(gpsRequests, 0);
    assert.equal(writes.length, 0);

    // In trail-level mode the person advances the same custom route themselves.
    // A stop keeps its real photograph and sound even when the planner truncates the trail.
    cleanup(); localStorage.clear(); account = null;
    const manualRoute = await createPersonalWaterfallRoute();
    await click('Simulate in 3D', within(document.querySelector('.trail-panel')));
    await click('Trail level', within(screen.getByRole('group', {name:'Practice camera'})));
    await waitFor(() => assert.equal(model().dataset.trailLevel,'true'));
    const readPosition = () => Number(model().dataset.progress);
    const standing = readPosition();
    await act(async () => {await new Promise(resolve => setTimeout(resolve,220));});
    assert.equal(readPosition(), standing, 'the trail-level camera must wait for a walking input');
    const walkButton = () => player().getByRole('button', {name:'Walk forward'});
    const step = async () => act(async () => {fireEvent.click(walkButton());});
    await step();
    assert.ok(readPosition() > standing);
    const forward = readPosition();
    await click('Step back', player());
    assert.ok(readPosition() < forward, 'the hiker can retrace the current leg');
    await step();
    const viewport = screen.getByRole('group', {name:'Trail-level landscape'});
    viewport.focus();
    const beforeHold = readPosition();
    await act(async () => {fireEvent.keyDown(viewport,{key:'w',code:'KeyW'});});
    await waitFor(() => assert.ok(readPosition() > beforeHold));
    await act(async () => {fireEvent.keyUp(viewport,{key:'w',code:'KeyW'});});
    const released = readPosition();
    await act(async () => {await new Promise(resolve => setTimeout(resolve,220));});
    assert.equal(readPosition(), released, 'releasing the walking key stops the hiker');
    const touch = type => Object.assign(new MouseEvent(type,{bubbles:true,button:0}), {pointerId:3,pointerType:'touch',isPrimary:true});
    await act(async () => {fireEvent(walkButton(),touch('pointerdown'));});
    await waitFor(() => assert.ok(readPosition() > released));
    await act(async () => {fireEvent(window,touch('pointercancel'));});
    const lifted = readPosition();
    await act(async () => {await new Promise(resolve => setTimeout(resolve,150));});
    assert.equal(readPosition(), lifted, 'a cancelled touch releases held walking input');
    const beforeSwitch = readPosition();
    await click('Trail map', player());
    assert.equal(Number(screen.getByTestId('route-map').dataset.progress), beforeSwitch);
    await click('3D landscape',player());
    if (model().dataset.trailLevel !== 'true') await click('Trail level');
    assert.equal(readPosition(), beforeSwitch);
    for (const [i, data] of [
      ['meadow','western-approach.webp','Acorn woodpecker','/encounters/acorn-woodpecker.mp3'],
      ['river','lower-fall.webp','Yosemite Falls','/place-audio/yosemite-falls.mp3'],
    ].entries()) {
      const [id,photo,sound,recording] = data;
      const stop = manualRoute.checkpoints[i];
      assert.equal(stop.id,id);
      for(let steps=0; steps<450 && model().dataset.arrived !== id; steps++) await step();
      assert.equal(readPosition(), manualRoute.geography.checkpointFractions[i]);
      assert.equal(model().dataset.playing,'false');
      const atStop = () => screen.findByRole('article',{name:'At '+stop.title});
      let at = await atStop();
      if (i === 0 || i === manualRoute.checkpoints.length - 1) {
        await click('Back to trail view', within(at));
        assert.equal(screen.queryByRole('article',{name:'At '+stop.title}), null);
        if (i === manualRoute.checkpoints.length - 1) {
          assert.ok(!walkButton().disabled, 'an unread final story still allows the return walk');
          await click('Walking speed 1×, change speed',player());
          await click('Walking speed 2×, change speed',player());
          for (let n=0; n<150 && readPosition()<1; n++) await step();
          assert.equal(readPosition(),1);
          assert.ok(player().getByRole('button',{name:'Open uncollected story'}));
          assert.ok(walkButton().disabled);
          const back = () => player().getByRole('button',{name:'Step back'});
          for (let n=0; n<150 && model().dataset.arrived !== id; n++) {
            await act(async () => {fireEvent.click(back());});
          }
        } else await click('See this stop', player());
        at = await atStop();
        assert.equal(readPosition(), manualRoute.geography.checkpointFractions[i]);
      }
      const frame = within(at);
      assert.equal(at.querySelector('.place-portrait img').getAttribute('src'), '/place-photos/'+photo);
      assert.ok(at.querySelector('.photo-credit a').getAttribute('href').startsWith('https://'));
      assert.equal(at.querySelector('audio').getAttribute('src'),recording);
      assert.ok(readFileSync('public'+recording).length > 1000, 'the audio is bundled for playback');
      const arrivals = playedClips.length;
      await click('Hear '+sound,frame);
      assert.equal(playedClips.length,arrivals + 1);
      assert.equal(playedClips.at(-1),recording);
      let activeAudio = at.querySelector('audio');
      let storyEntry = frame;
      let photographedView;
      if (id === 'river') {
        const photoAudio = activeAudio;
        const terrain = at.closest('.landscape-stage');
        await click('Expand terrain', within(terrain));
        await click('Look around in 360°', frame);
        const view = screen.getByRole('region', {name:'360° view of '+stop.title});
        assert.equal(within(terrain).queryByRole('group', {name:'Practice camera'}), null);
        assert.ok(terrain.querySelector('.registered-terrain-view[inert]'));
        assert.ok(terrain.querySelector('.terrain-credits[inert]'));
        const leaveExpanded = within(view).getByRole('button', {name:'Exit expanded map'});
        const backToTrail = within(view).getByRole('button', {name:'Back to trail view'});
        const original = within(view).getByRole('link', {name:'Open original view'});
        original.focus();
        fireEvent.keyDown(original, {key:'Tab'});
        assert.equal(document.activeElement, backToTrail, 'Tab wraps through the visible panorama controls');
        fireEvent.keyDown(backToTrail, {key:'Tab', shiftKey:true});
        assert.equal(document.activeElement, original, 'reverse Tab stays inside the expanded view');
        await act(async () => {fireEvent.click(leaveExpanded);});
        assert.equal(terrain.getAttribute('role'), null);
        assert.equal(within(view).queryByRole('button', {name:'Exit expanded map'}), null);
        const photoFrame = view.querySelector('iframe');
        assert.ok(photoFrame?.title.includes('360°'));
        assert.equal(new URL(photoFrame.src).hostname, 'www.google.com');
        assert.ok(photoFrame.src.includes('AF1QipPEkHz3kLgC-j7tSY6nQYIdsXr9YUOunGs-7eKv'),
          'the personalized walk opens the published photo sphere at Lower Fall');
        Object.defineProperty(navigator, 'onLine', {configurable:true, value:false});
        await act(async () => { window.dispatchEvent(new Event('offline')); });
        assert.equal(view.querySelector('iframe'), null);
        assert.match(within(view).getByRole('status').textContent, /connect to the internet/i);
        assert.ok(within(view).getByRole('button', {name:'Explore story'}));
        delete navigator.onLine;
        await act(async () => { window.dispatchEvent(new Event('online')); });
        photographedView = view.querySelector('iframe');
        assert.ok(photographedView);
        assert.equal(photographedView.src, photoFrame.src);
        assert.ok(photoAudio.paused, 'entering the panorama releases the stop-card recording');
        assert.equal(readPosition(), manualRoute.geography.checkpointFractions[i]);
        storyEntry = within(view);
        await click('Hear '+sound, storyEntry);
        activeAudio = view.querySelector('audio');
        assert.equal(activeAudio.paused, false);
        assert.equal(playedClips.at(-1), recording);
      }
      await click('Explore story',storyEntry);
      assert.equal(activeAudio.paused, true, 'the stop recording is released as the story opens');
      const story = await screen.findByRole('region',{name:'Unlocked story at '+stop.title});
      assert.equal(readPosition(),manualRoute.geography.checkpointFractions[i]);
      await click('Reveal the story',within(story));
      const collect = within(story).getByRole('button',{name:/^Collect/i});
      await act(async () => {fireEvent.click(collect);});
      if (id === 'river') {
        assert.ok(JSON.parse(localStorage.getItem(manualRoute.storageKey)).collectedFragments.includes(id));
        await click('Back to 360° view', within(story));
        const returned = screen.getByRole('region', {name:'360° view of '+stop.title});
        assert.equal(returned.querySelector('iframe'), photographedView,
          'reading keeps the viewer mounted so the hiker returns facing the same direction');
        assert.equal(readPosition(), manualRoute.geography.checkpointFractions[i]);
        await click('Hear '+sound, within(returned));
        const returningAudio = returned.querySelector('audio');
        await click('Back to trail view', within(returned));
        assert.equal(returningAudio.paused, true);
        assert.equal(document.querySelector('.stop-panorama-frame'), null);
      } else {
        await click('Back to trail view', within(story));
      }
      assert.equal(readPosition(), manualRoute.geography.checkpointFractions[i]);
    }
    await step();
    assert.ok(readPosition() > manualRoute.geography.checkpointFractions[1]);
    for(let steps=0; steps<3 && model().dataset.arrived !== 'river'; steps++) await click('Step back',player());
    assert.ok(await screen.findByRole('article',{name:'At '+manualRoute.checkpoints[1].title}));
    assert.ok(JSON.parse(localStorage.getItem(manualRoute.storageKey)).collectedFragments.includes('river'));
    assert.equal(gpsRequests,0);
    assert.equal(writes.length,0);

    // Joshua Tree uses separate photographs at its boulder and reservoir stops.
    cleanup(); localStorage.clear(); account = null;
    await openRoute('joshua');
    await click('Simulate in 3D', within(document.querySelector('.trail-panel')));
    await click('Trail level', within(screen.getByRole('group', {name:'Practice camera'})));
    const desertStops = trailConfigs.joshua.checkpoints;
    let lastAudio;
    const desertViews = new Set();
    for (const [index, stop] of desertStops.slice(0,3).entries()) {
      await click(index === 0 ? 'Simulate arrival' : 'Skip to next stop');
      const card = await screen.findByRole('article', {name:'At '+stop.title});
      assert.equal(model().dataset.arrived, stop.id);
      assert.equal(document.querySelector('.stop-panorama'), null, 'changing stops dismisses the previous photo viewer');
      if (lastAudio) assert.ok(lastAudio.paused);
      if (stop.id === 'desert') {
        assert.equal(within(card).queryByRole('button', {name:'Look around in 360°'}), null);
        assert.ok(within(card).getByRole('button', {name:'Explore story'}));
        continue;
      }
      assert.ok(['boulders','dam'].includes(stop.id));
      await click('Look around in 360°', within(card));
      const view = screen.getByRole('region', {name:'360° view of '+stop.title});
      const desertFrame = view.querySelector('iframe');
      assert.ok(desertFrame?.src);
      desertViews.add(desertFrame.src);
      await click('Hear Desert dusk', within(view));
      lastAudio = view.querySelector('audio');
      assert.equal(lastAudio.paused, false);
      assert.equal(playedClips.at(-1), '/place-audio/joshua-dusk-insects.mp3');
    }
    assert.equal(gpsRequests,0);
    assert.equal(writes.length,0);

    assert.equal(desertViews.size, 2, 'Boulder Approach and Barker Dam Viewpoint each show their own local scene');

    // A returning walker starts on the last visited stop and follows the final mapped leg.
    cleanup(); localStorage.clear(); account = null;
    const visited = trailConfigs.joshua.checkpoints.map(stop => stop.id);
    localStorage.setItem(trailConfigs.joshua.storageKey, JSON.stringify({
      ...empty(), routeSaved:true, onTrailMode:true, unlockedDiscoveries:visited, collectedFragments:visited,
    }));
    await openRoute('joshua');
    await click('Simulate on trail', within(document.querySelector('.map-route-summary')));
    const finishPlayer = within(await screen.findByRole('region',{name:'Practice walking controls'}));
    assert.ok(Number(screen.getByTestId('route-map').dataset.progress) >= trailConfigs.joshua.geography.checkpointFractions.at(-1));
    await click('Walking speed 1×, change speed', finishPlayer);
    await click('Walking speed 2×, change speed', finishPlayer);
    await waitFor(()=>assert.equal(saved('joshua').routeFinished,true),{timeout:6500});
    assert.equal(screen.getByTestId('route-map').dataset.mode,'complete');
    assert.equal(writes.length,0);
    assert.equal(gpsRequests,0);

    // Replay starts a fresh walk through the scenery without erasing a finished journal.
    cleanup(); localStorage.clear(); account = null;
    const completedPractice = {
      ...empty(), routeSaved:true, onTrailMode:true, routeFinished:true,
      unlockedDiscoveries:visited, collectedFragments:visited,
      reflection:'I remember the dam in the afternoon light.',
      userContributions:[{
        id:'private-barker-dam-note', checkpointId:'dam', type:'I noticed…', username:'you · practice',
        date:'2026-11-11T00:00:00.000Z', text:'A quiet spot among the boulders.', verifiedLocation:false,
      }],
    };
    localStorage.setItem(trailConfigs.joshua.storageKey, JSON.stringify(completedPractice));
    await openRoute('joshua');
    await click('Simulate in 3D', within(document.querySelector('.trail-panel')));
    await waitFor(() => assert.ok(Number(model().dataset.progress) > 0));
    assert.ok(Number(model().dataset.progress) < trailConfigs.joshua.geography.checkpointFractions[0]);
    await click('Walking speed 1×, change speed', player());
    await click('Walking speed 2×, change speed', player());
    const first = trailConfigs.joshua.checkpoints[0];
    await waitFor(() => assert.equal(model().dataset.arrived,first.id), {timeout:7000});
    await click('Explore stop', player());
    const reread = await screen.findByRole('region', {name:`Unlocked story at ${first.title}`});
    await click('Done reading', within(reread));
    await click('Walk on', player());
    await waitFor(() => assert.ok(Number(model().dataset.progress) > trailConfigs.joshua.geography.checkpointFractions[0]));
    const journal = saved('joshua');
    for (const key of ['routeFinished','unlockedDiscoveries','collectedFragments','reflection','userContributions']) {
      assert.deepEqual(journal[key], completedPractice[key], `replaying must preserve ${key}`);
    }
    assert.equal(writes.length, 0);
    assert.equal(gpsRequests, 0);

    // Restart resets only virtual progress, keeping the person's private content.
    cleanup(); localStorage.clear(); account = null;
    const note = {
      id: 'private-practice-note', checkpointId: 'meadow', type: 'I noticed…', username: 'you · practice',
      date: '2026-11-11T00:00:00.000Z', text: 'Keep this private practice observation.', verifiedLocation: false,
    };
    const practice = {
      ...empty(), routeSaved: true, onTrailMode: true, unlockedDiscoveries: ['meadow'], collectedFragments: ['meadow'], routeFinished: true,
      preferences: { ...initialState.preferences, theme: 'Geology' }, userContributions: [note], reflection: 'Keep this private practice reflection.',
    };
    localStorage.setItem(trailConfigs.yosemite.storageKey, JSON.stringify(practice));
    await openRoute('yosemite');
    await click('Simulate on trail', within(document.querySelector('.map-route-summary')));
    await assertSimulation('yosemite');
    await click('Restart simulation');
    assert.deepEqual(saved('yosemite').unlockedDiscoveries, []);
    assert.deepEqual(saved('yosemite').collectedFragments, []);
    assert.equal(saved('yosemite').routeFinished, false);
    assert.deepEqual(saved('yosemite').preferences, practice.preferences);
    assert.deepEqual(saved('yosemite').userContributions, [note]);
    assert.equal(saved('yosemite').reflection, practice.reflection);
    await click('Field journey');
    await guestReady();
    await click('Discover', within(screen.getByRole('navigation', { name: 'Journey stages' })));
    const entry = screen.getByRole('dialog', { name: 'Your TrailScape account' });
    assert.ok(within(entry).getByRole('heading',{name:'Unlock stories on this walk'}));
    await click('Try the walking simulation', within(entry));
    await assertSimulation('yosemite');
    assert.equal(writes.length, 0);

    // Signed-in practice must never overwrite the account's cached/server state.
    cleanup(); localStorage.clear();
    account = { id: 'alice', displayName: 'Alice', isModerator: false };
    cloud = {
      yosemite: { ...empty(), routeSaved: true, onTrailMode: true, unlockedDiscoveries: ['river'], collectedFragments: ['river'], reflection: 'Real account reflection.' },
      joshua: empty(),
    };
    const expectedCloud = clone(cloud.yosemite);
    render(React.createElement(React.StrictMode, null, React.createElement(App)));
    await accountReady();
    await click('Resume walk');
    const accountKey = 'trailscape-account-v1:alice:yosemite';
    const before = localStorage.getItem(accountKey);
    assert.ok(before);
    assert.equal(screen.getByTestId('route-map').dataset.location, 'device');
    assert.equal(gpsRequests, 0);
    await click('Simulate on trail', within(document.querySelector('.trail-panel')));
    await assertSimulation('yosemite');
    await click('Simulate arrival');
    await click('Reveal the story');
    await click('Collect the forest edge fragment');
    cleanup(); // Exercise the practice store's disposal before a fresh cloud read.
    assert.equal(localStorage.getItem(accountKey), before, 'practice disposal must not overwrite the account cache');
    assert.deepEqual(cloud.yosemite, expectedCloud);
    assert.equal(writes.length, 0);
    assert.equal(gpsRequests, 0);

    console.log('PASS practice walking on both parks, including a generated 3D route, camera controls, shared map progress, both walking cameras, manual trail-level stepping, stop photographs and recordings, and returning from a collected story to the same 360° view. Joshua Tree covers distinct boulder and dam views and the standard experience at stops without panoramas. GPS and API writes stay unused. Restart and switching from a signed-in walk preserve private data.');
  } finally {
    cleanup(); dom.window.close();
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
