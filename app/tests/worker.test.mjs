import assert from 'node:assert/strict';
import { gzipSync, gunzipSync } from 'node:zlib';
import { build } from 'esbuild';
import { createBackendFixture } from './backend-fixture.mjs';

const sound=Buffer.from([0,69,68,51,250,155,254,254]);
const publicFiles = {
  '/encounters/test.mp3': {data:sound.toString('base64'),type:'audio/mpeg',immutable:false,raw:true},
  '/index.html': {data:gzipSync('<!doctype html><title>TrailScape</title>').toString('base64'),type:'text/html; charset=utf-8',immutable:false},
  '/assets/app-abc.js': {data:gzipSync('export default "TrailScape"').toString('base64'),type:'text/javascript; charset=utf-8',immutable:true},
  '/geodata/test.gpx': {data:gzipSync('<gpx/>').toString('base64'),type:'application/gpx+xml',immutable:false},
};
await build({entryPoints:['worker/index.ts'],outfile:'.qa/test-worker.mjs',bundle:true,format:'esm',platform:'neutral',target:'es2022',plugins:[{name:'test-assets',setup(b){
  b.onResolve({filter:/\.platform-build\/assets$/},()=>({path:'public-assets',namespace:'fixtures'}));
  b.onLoad({filter:/.*/,namespace:'fixtures'},()=>({contents:'export default '+JSON.stringify(publicFiles),loader:'js'}));
}}]});
const {default:worker} = await import('../.qa/test-worker.mjs');
const f=createBackendFixture();const env={DB:f.db,BUCKET:f.bucket};
const request=(path,headers={},method='GET')=>worker.fetch(new Request('https://trailscape.example'+path,{method,headers}),env);
try {
  let r=await request('/',{accept:'text/html','accept-encoding':'gzip'});assert.equal(r.status,200);assert.equal(r.headers.get('content-encoding'),'gzip');assert.match(gunzipSync(new Uint8Array(await r.arrayBuffer())).toString(),/TrailScape/);assert.equal(r.headers.get('cache-control'),'no-cache');
  r=await request('/journeys',{accept:'text/html','accept-encoding':'gzip;q=0'});assert.equal(r.headers.get('content-encoding'),null);assert.match(await r.text(),/TrailScape/);
  r=await request('/assets/app-abc.js');assert.equal(r.status,200);assert.match(await r.text(),/export default/);assert.match(r.headers.get('cache-control'),/immutable/);assert.equal(r.headers.get('x-content-type-options'),'nosniff');
  r=await request('/assets/app-abc.js',{},'HEAD');assert.equal((await r.arrayBuffer()).byteLength,0);assert.match(r.headers.get('content-type'),/javascript/);
  const pagesOrigin = 'https://liccaxiang716.github.io';
  r=await request('/pages-static/assets/app-abc.js',{origin:pagesOrigin,'accept-encoding':'gzip'});
  assert.equal(r.headers.get('access-control-allow-origin'),pagesOrigin);
  assert.equal(r.headers.get('content-encoding'),null);
  assert.match(await r.text(),/export default/);
  assert.equal((await request('/pages-static/geodata/test.gpx')).headers.get('content-disposition'),'attachment');
  assert.equal((await request('/pages-static/api/session',{accept:'text/html'})).status,404);
  assert.equal((await request('/pages-static/missing',{accept:'text/html'})).status,404);
  assert.equal((await request('/pages-static/encounters/test.mp3',{origin:pagesOrigin},'OPTIONS')).status,204);
  assert.equal((await request('/pages-static/encounters/test.mp3',{origin:'https://unrelated.example'},'OPTIONS')).status,403);
  r=await request('/pages-static/encounters/test.mp3',{origin:pagesOrigin,range:'bytes=0-1'});
  assert.equal(r.status,206);assert.equal(r.headers.get('access-control-allow-origin'),pagesOrigin);
  assert.deepEqual(Buffer.from(await r.arrayBuffer()),sound.subarray(0,2));
  assert.equal((await request('/assets/missing.js',{accept:'text/html'})).status,404);assert.equal((await request('/missing.json')).status,404);assert.equal((await request('/',{},'POST')).status,405);
  r=await request('/encounters/test.mp3', {range:'bytes=0-1','accept-encoding':'gzip'});assert.equal(r.status,206);assert.equal(r.headers.get('content-type'),'audio/mpeg');assert.equal(r.headers.get('content-range'),'bytes 0-1/8');assert.equal(r.headers.get('content-encoding'),null);assert.deepEqual(Buffer.from(await r.arrayBuffer()),sound.subarray(0,2));
  r=await request('/encounters/test.mp3', {range:'bytes=-3'});assert.equal(r.status,206);assert.deepEqual(Buffer.from(await r.arrayBuffer()),sound.subarray(-3));
  r=await request('/encounters/test.mp3', {range:'bytes=8-'});assert.equal(r.status,416);
  r=await request('/encounters/test.mp3',{},'HEAD');assert.equal(r.headers.get('content-length'),'8');assert.equal(r.headers.get('accept-ranges'),'bytes');
  r=await request('/encounters/missing.mp3',{accept:'text/html'});assert.equal(r.status,404);
  r=await request('/api/health');assert.deepEqual(await r.json(),{ok:true,storage:'ready'});r=await request('/api/session');assert.deepEqual(await r.json(),{user:null});assert.equal((await request('/api/journeys')).status,401);
  console.log('PASS Worker HTTP: gzip/plain negotiation, SPA/static boundaries, immutable asset cache, HEAD/404/405, API dispatch, database/storage health and anonymous authorization.');
} finally {f.close();}
