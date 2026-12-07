const assert = require('node:assert/strict');
const fs = require('node:fs');
const { JSDOM } = require('jsdom');
const esbuild = require('esbuild');
require.extensions['.css'] = () => {};

const dom = new JSDOM('<!doctype html><div id="root"></div>', { url: 'https://trailscape.test', pretendToBeVisual: true });
for (const name of ['window', 'document', 'navigator', 'HTMLElement', 'Element', 'Node', 'SVGElement', 'SVGSVGElement', 'MutationObserver', 'Event', 'MouseEvent', 'KeyboardEvent', 'getComputedStyle', 'localStorage']) {
  Object.defineProperty(globalThis, name, { value: dom.window[name], configurable: true, writable: true });
}
SVGSVGElement.prototype.createSVGRect = () => ({});
Object.defineProperty(HTMLElement.prototype, 'clientWidth', { get() { return 850; } });
Object.defineProperty(HTMLElement.prototype, 'clientHeight', { get() { return 650; } });
globalThis.requestAnimationFrame = (callback) => setTimeout(() => callback(performance.now()), 5);
globalThis.cancelAnimationFrame = clearTimeout;
window.scrollTo = () => {};
const playedClips = [];
dom.window.HTMLMediaElement.prototype.play = function () { playedClips.push(this.getAttribute('src')); return Promise.resolve(); };
dom.window.HTMLMediaElement.prototype.pause = () => {};
const browserErrors = [];
window.addEventListener('error', (event) => { browserErrors.push(event.error || event.message); event.preventDefault(); });

// Real Leaflet and map/summary components run under jsdom. Only the unrelated
// WebGL opening atlas is replaced; API reads are public, empty test data.
const calls = [];
globalThis.fetch = async (path, options = {}) => {
  calls.push({ path: String(path), method: options.method || 'GET' });
  const body = String(path) === '/api/session' ? { user: null } : String(path).includes('/notes') ? { notes: [], nextCursor: null } : { type: 'FeatureCollection', features: [] };
  return new Response(JSON.stringify(body), { headers: { 'content-type': 'application/json' } });
};
for (const file of ['src/components/geographic-map.css', 'src/components/map-route-summary.css', 'src/maps/map-experience.css']) {
  const style = document.createElement('style');
  style.textContent = fs.readFileSync(file, 'utf8');
  document.head.append(style);
}

const React = require('react');
const { render, screen, within, fireEvent, cleanup, waitFor, act } = require('@testing-library/react');
const click = async (element) => act(async () => { fireEvent.click(element); await new Promise(resolve => setTimeout(resolve, 10)); });
const button = (name, root = screen) => root.getByRole('button', { name, exact: true });
const selectFullWalk = async (value) => act(async () => {
  fireEvent.change(screen.getByLabelText('Walking route'), { target: { value } });
});

(async () => {
  await esbuild.build({
    entryPoints: ['tests/platform-app-entry.tsx'], outfile: '.qa/map-experience-app.cjs', bundle: true,
    platform: 'node', format: 'cjs', jsx: 'automatic',
    external: ['react', 'react/jsx-runtime', 'react-dom', 'leaflet'], loader: { '.css': 'empty' },
    plugins: [{ name: 'opening-atlas-only', setup(build) {
      build.onResolve({ filter: /\/TerrainScene$/ }, () => ({ path: 'atlas', namespace: 'atlas-stub' }));
      build.onLoad({ filter: /.*/, namespace: 'atlas-stub' }, () => ({ contents: 'import React from "react"; export default function Terrain(){ return <div data-testid="opening-landscape"/>; }', loader: 'tsx' }));
    } }],
  });
  const App = require('../.qa/map-experience-app.cjs').default;
  try {
    render(React.createElement(React.StrictMode, null, React.createElement(App)));
    await waitFor(() => assert.ok(screen.getByText('Explore as a guest')));
    await click(button('Explore landscape: Yosemite Valley'));
    await click(button('Plan a walk'));
    const themes = ['Birdsong', 'Plants & Trees'];
    for (const theme of themes) await click(button(theme));
    await click(button('Nature & Wildlife'));
    await click(button('Under 1 hour'));
    await selectFullWalk('yosemite');
    await click(button('Use this route'));
    await waitFor(() => assert.ok(document.querySelector('.geo-map--field .field-map-land-art')));
    assert.equal(document.querySelectorAll('.geo-place-button').length, 5);
    assert.equal(document.querySelectorAll('.geo-place-tooltip').length, 0, 'discovery labels should not all be permanently open');
    const pin = document.querySelector('.geo-place-button.has-interest-pin[data-stop-id="wildlife"]');
    assert.ok(pin, 'the Eastern Woodland boardwalk is a scheduled stop on this walk');
    assert.equal(pin.querySelector('.interest-map-number').textContent, '4');
    const woodlandSpecies = ['stellers-jay', 'ponderosa-pine'];
    const mapSpecies = [...pin.querySelectorAll('.species-portrait')].map(art => art.dataset.species);
    assert.deepEqual(mapSpecies, woodlandSpecies);
    await click(pin);
    const cues = screen.getByRole('region', { name: 'Your field prompts' });
    const observed = [...cues.querySelectorAll('li')].map(item => ({
      interest: item.dataset.interest, prompt: item.querySelector('p').textContent,
      name: item.querySelector('strong').textContent, species: item.querySelector('.species-portrait').dataset.species,
    }));
    assert.deepEqual(observed.map(cue => cue.interest), themes);
    assert.deepEqual(observed.map(cue => cue.species), woodlandSpecies);
    assert.deepEqual(observed.map(cue => cue.name), ['Steller’s jay', 'Ponderosa pine']);
    assert.ok(observed.every(cue => cue.prompt.includes('boardwalk')));
    const entries = cues.querySelectorAll('li.has-species');
    await click(entries[0].querySelector('button.specimen-open'));
    const birdReader = screen.getByRole('dialog', {name:'Steller’s jay field guide'});
    assert.match(birdReader.querySelector('audio').getAttribute('src'), /encounters/);
    assert.equal(playedClips.at(-1), birdReader.querySelector('audio').getAttribute('src'));
    assert.match(birdReader.textContent,/headphones/);
    await click(button('Close field guide'));
    await click(entries[1].querySelector('.specimen-link'));
    const treeReader = screen.getByRole('dialog', {name:'Ponderosa pine field guide'});
    assert.ok(treeReader.querySelector('.field-study-photoframe img').getAttribute('src').startsWith('/encounters/'));
    await click(button('Magnify',within(treeReader)));
    assert.ok(treeReader.querySelector('.field-study-photoframe[data-zoom]'));
    await click(button('Close field guide'));
    await click(button('Close trail moment'));
    const birdGlyph = document.querySelector('.geo-place-button[data-stop-id="wildlife"] [data-species="stellers-jay"]');
    await click(birdGlyph);
    assert.ok(screen.getByRole('dialog', {name:'Steller’s jay field guide'}));
    assert.equal(playedClips.length, 2, 'an actual illustrated map glyph starts a recording immediately');
    await click(button('Close field guide'));
    const cardAfterGlyph = screen.queryByRole('button',{name:'Close trail moment'});
    if(cardAfterGlyph) await click(cardAfterGlyph);
    await click(button('Take This Map With You', within(document.querySelector('.map-route-summary'))));
    const paperPin = document.querySelector('[data-interest-stop="wildlife"][data-stop="4"]');
    const fieldStop = document.querySelector('[data-field-stop="wildlife"]');
    assert.ok(paperPin && fieldStop);
    for (const cue of observed) {
      assert.equal(paperPin.querySelector(`[data-interest="${cue.interest}"] .species-portrait`).dataset.species, cue.species);
      const row = fieldStop.querySelector(`[data-observation="${cue.interest}"]`);
      assert.equal(row.querySelector('p').textContent, cue.prompt);
      assert.equal(row.querySelector('.paper-species-name').textContent, cue.name);
    }
    await click(button('Back to my route'));
    await click(button('Along the Way: Lower Fall Footbridge'));
    assert.match(screen.getByRole('region',{name:'Along the Way at Lower Fall Footbridge'}).textContent,/\d\.\d{2} mi · ~\d+ min from start/);
    await click(button('Close trail moment'));
    const summary = document.querySelector('.map-route-summary');
    assert.ok(within(summary).getByRole('heading', { name: 'Lower Yosemite Fall Loop' }));
    assert.equal(within(summary).getByRole('link', { name: 'Download GPX' }).getAttribute('href'), '/geodata/lower-yosemite-fall.gpx');
    assert.equal(summary.querySelectorAll('.map-route-summary__strip button').length, 0);
    await click(button('Sections', within(summary)));
    const strip = summary.querySelector('.map-route-summary__strip');
    assert.equal(strip.querySelectorAll('button').length, 6);
    assert.equal(summary.querySelectorAll('.map-route-summary__leg-list > li').length, 6);
    const fractions = [...strip.querySelectorAll('button')].map(element => Number(element.style.flexGrow));
    assert.ok(Math.abs(fractions.reduce((a, b) => a + b, 0) - 1) < .00001, 'section proportions cover the full sourced route');
    await click(within(strip).getByRole('button', { name: /^Highlight section 3:/ }));
    assert.equal(strip.querySelectorAll('button')[2].getAttribute('aria-pressed'), 'true');
    const profile = summary.querySelector('.route-elevation');
    assert.match(profile.querySelector('svg').getAttribute('aria-label'), /ground elevation.*feet.*mapped miles/);
    const profileRange = profile.querySelector('clipPath rect');
    assert.ok(Math.abs(Number(profileRange.getAttribute('width')) / 400 - fractions[2]) < .00001, 'terrain highlight follows the selected section on the map');
    assert.ok(document.querySelector('.leaflet-overlay-pane path.geo-route-selected'), 'section selection highlights the actual route');
    await click(button('Close route sections'));

    await click(button('Layers Field map'));
    const layerPanel = screen.getByRole('region', { name: 'Map layers and details' });
    assert.equal(within(layerPanel).getByRole('checkbox', { name: 'Landscape illustrations' }).checked, true);
    const mileage = within(layerPanel).getByRole('checkbox', { name: 'Distance from start' });
    assert.ok(document.querySelector('.geo-milepost'), 'mileage signs are present at route fit');
    await click(mileage);
    assert.equal(document.querySelector('.geo-milepost'), null);
    await click(mileage);
    assert.ok(document.querySelector('.geo-milepost'));
    const illustrated = document.querySelector('.field-map-land-art');
    assert.ok(illustrated.querySelector('path[fill^="url("]'), 'default field map includes landcover illustration');
    await click(within(layerPanel).getByRole('checkbox', { name: 'Landscape illustrations' }));
    assert.equal(within(layerPanel).getByRole('checkbox', { name: 'Landscape illustrations' }).checked, false);
    assert.equal(document.querySelector('.field-map-land-art').querySelector('path[fill^="url("]'), null);
    await click(within(layerPanel).getByRole('checkbox', { name: 'Landscape illustrations' }));
    await click(within(layerPanel).getByRole('checkbox', { name: 'Mapped landmarks' }));
    assert.equal(within(layerPanel).getByRole('checkbox', { name: 'Mapped landmarks' }).checked, false);
    assert.equal(document.querySelector('.field-map-place-icon'), null);
    await click(within(layerPanel).getByRole('checkbox', { name: 'Mapped landmarks' }));
    await click(within(layerPanel).getByRole('checkbox', { name: 'Nearby NPS trails' }));
    assert.equal(within(layerPanel).getByRole('checkbox', { name: 'Nearby NPS trails' }).checked, false);
    for (const [label, className] of [['Satellite', 'satellite'], ['Topographic', 'terrain'], ['Street', 'street'], ['Field map', 'field']]) {
      await click(within(layerPanel).getByRole('button', { name: new RegExp('^' + label) }));
      assert.ok(document.querySelector('.geo-map--' + className));
      assert.equal(document.querySelector('.field-map-land-art') !== null, className === 'field');
    }
    await click(button('Close map layers'));
    await click(button('Map key'));
    assert.ok(screen.getByRole('region', { name: 'Map key' }));
    await act(async () => { fireEvent.keyDown(document, { key: 'Escape' }); });
    assert.equal(screen.queryByRole('region', { name: 'Map key' }), null);

    const expand = button('Expand map');
    expand.focus();
    const priorOverflow = document.documentElement.style.overflow;
    await click(expand);
    let dialog = screen.getByRole('dialog', { name: 'Actual Lower Yosemite Fall Loop geographic trail map' });
    assert.equal(dialog.getAttribute('aria-modal'), 'true');
    assert.equal(document.documentElement.style.overflow, 'hidden');
    assert.equal(document.activeElement, button('Exit expanded map', within(dialog)));
    const focusable = [...dialog.querySelectorAll('button:not(:disabled),a[href],input:not(:disabled),[tabindex="0"]')].filter(element => getComputedStyle(element).visibility !== 'hidden');
    const first = focusable[0], last = focusable.at(-1);
    last.focus(); await act(async () => { fireEvent.keyDown(last, { key: 'Tab' }); });
    assert.equal(document.activeElement, first, 'Tab wraps to first map control');
    first.focus(); await act(async () => { fireEvent.keyDown(first, { key: 'Tab', shiftKey: true }); });
    assert.equal(document.activeElement, last, 'Shift+Tab wraps to last map control');
    await click(button('Layers Field map', within(dialog)));
    await act(async () => { fireEvent.keyDown(document, { key: 'Escape' }); });
    assert.equal(screen.queryByRole('region', { name: 'Map layers and details' }), null);
    assert.ok(screen.getByRole('dialog', { name: 'Actual Lower Yosemite Fall Loop geographic trail map' }), 'first Escape closes layers without exiting map');
    await act(async () => { fireEvent.keyDown(document, { key: 'Escape' }); });
    assert.equal(screen.queryByRole('dialog', { name: 'Actual Lower Yosemite Fall Loop geographic trail map' }), null);
    assert.equal(document.documentElement.style.overflow, priorOverflow);
    assert.equal(document.activeElement, button('Expand map'), 'exit restores focus to the expand trigger');

    await click(button('Expand map'));
    dialog = screen.getByRole('dialog', { name: 'Actual Lower Yosemite Fall Loop geographic trail map' });
    await click(button('Start trail', within(dialog)));
    assert.equal(screen.queryByRole('dialog', { name: 'Actual Lower Yosemite Fall Loop geographic trail map' }), null);
    const account = screen.getByRole('dialog', { name: 'Your TrailScape account' });
    assert.ok(account.contains(document.activeElement), 'the account dialog receives focus after expanded-map cleanup');
    assert.equal(within(account).getByRole('link', { name: /Sign in or create an account/ }).target, '_top');
    await click(button('Close dialog', within(account)));
    await click(button('Joshua Tree'));
    await click(button('Plan a walk'));
    await click(button('Under 1 hour'));
    await selectFullWalk('joshua');
    await click(button('Use this route'));
    await waitFor(() => assert.ok(document.querySelector('.geo-map[data-landscape="joshua"] .field-map-land-art')));
    assert.equal(document.querySelectorAll('.geo-place-button').length, 5);
    assert.ok(within(document.querySelector('.map-route-summary')).getByRole('heading', { name: 'Barker Dam Loop' }));
    assert.ok(screen.getByRole('button', { name: 'Along the Way: Barker Dam Viewpoint' }));
    await click(button('Edit preferences'));
    await click(button('1–2 hours'));
    await selectFullWalk('joshua-skull-rock');
    assert.match(document.querySelector('.walk-match-facts').textContent, /Skull Rock.*mi round trip.*min walking/);
    await click(screen.getByRole('radio', {name:'A sustained climb'}));
    await click(button('2–4 hours'));
    await selectFullWalk('joshua-ryan-mountain');
    assert.match(document.querySelector('.walk-match-facts').textContent, /Ryan Mountain.*mi round trip.*min walking/);
    await click(button('Use this route'));
    const ryan = JSON.parse(fs.readFileSync('src/planning/walks.json','utf8')).find(w => w.id === 'joshua-ryan-mountain');
    const matched = document.querySelector('.map-route-summary');
    assert.ok(within(matched).getByRole('heading',{name:ryan.name}));
    assert.equal(document.querySelectorAll('.geo-place-button').length,ryan.stops.length);
    assert.equal(within(matched).getByRole('link',{name:'Download GPX'}).getAttribute('href'),'/geodata/'+ryan.id+'.gpx');
    const track = fs.readFileSync('public/geodata/'+ryan.id+'.gpx','utf8');
    assert.equal((track.match(/<trkpt /g) || []).length,ryan.coordinates.length);
    await waitFor(()=>assert.ok(document.querySelector('.leaflet-image-layer[src^="data:image/svg"]')));
    await click(button('Take This Map With You', within(matched)));
    await waitFor(()=>assert.ok(document.querySelector('.paper-route-map')));
    assert.match(document.querySelector('.paper-cover').textContent,/Ryan Mountain.*3.0 mi.*2–3 hr/s);
    assert.ok(document.querySelector('.paper-route-map image'), 'registered terrain is embedded for offline use');
    await click(button('Back to my route'));
    await click(button('Simulate on trail',within(document.querySelector('.map-route-summary'))));
    await waitFor(()=>assert.ok(screen.getByRole('button',{name:'Simulate arrival'})));
    assert.equal(document.querySelector('.app-shell').dataset.walk,ryan.id);
    await click(button('Simulate arrival'));
    assert.deepEqual(JSON.parse(localStorage.getItem('trailscape-'+ryan.id+'-v1')).unlockedDiscoveries, [ryan.stops[0].id]);
    assert.ok(calls.every(call => call.method === 'GET'), 'public map exploration cannot create account writes or check-ins');
    cleanup();
    const previousTrail = localStorage.getItem('trailscape-selected-trail');
    render(React.createElement(App, {entryPlace:{walkId:'joshua-mastodon-peak',stopId:'cottonwood-oasis'}}));
    await waitFor(() => assert.ok(document.querySelector('.place-postcard')));
    assert.match(document.querySelector('.place-postcard h3').textContent,/Cottonwood Spring/);
    assert.equal(document.querySelector('.app-shell').dataset.walk,'joshua-mastodon-peak');
    assert.equal(localStorage.getItem('trailscape-selected-trail'),previousTrail,'opening a public QR stop preserves the saved route selection');
    assert.deepEqual(browserErrors, []);
    console.log('PASS actual App + Leaflet: field map default, illustration/landmark/network toggles, all map layers, map key, sourced route summary and six proportional section selectors, route highlight, expanded dialog focus/Tab/Escape ordering/restoration, guest Start opens accessible account dialog, both California maps, no public writes and StrictMode cleanup.');
  } finally {
    cleanup();
    assert.equal(document.querySelector('.leaflet-container'), null);
    dom.window.close();
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
