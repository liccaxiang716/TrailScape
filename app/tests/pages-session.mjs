import assert from "node:assert/strict";
import {createHash, webcrypto} from "node:crypto";
import {createRequire} from "node:module";
import {build} from "esbuild";
import {JSDOM} from "jsdom";

await build({entryPoints:["src/platform/pagesAuth.ts"],outfile:".qa/pages-session.cjs",bundle:true,format:"cjs",platform:"node"});
const require = createRequire(import.meta.url);
const auth = require("../.qa/pages-session.cjs");
const pages = "https://liccaxiang716.github.io/TrailScape/";
const hosted = "https://trailscape-living-atlas-licca.patientgoose2.chatgpt.site";
const document = new JSDOM("", {url:pages + "?walk=joshua&view=landscape&stop=boulders&unrelated=123"});
const storage = document.window.sessionStorage;
let location = new URL(document.window.location.href);
let assigned;
const tab = new EventTarget();
Object.assign(tab,{
  sessionStorage:storage,
  history:{state:null,replaceState(_,__,relative) { location = new URL(relative, location); }},
});
Object.defineProperty(tab,"location",{get:() => ({origin:location.origin, pathname:location.pathname,
  search:location.search, hash:location.hash, assign:url => {assigned = url;}})});
globalThis.window = tab;
Object.defineProperty(globalThis,"crypto",{value:webcrypto,configurable:true});
const calls=[];
let responder=() => new Response(null,{status:200});
globalThis.fetch=async (url, options={}) => {calls.push({url,options}); return responder(url, options);};

const journey={walk:"joshua",view:"customize",practice:false,terrain:false,
  preferences:{difficulty:"Easy",duration:"Under 1 hour",theme:"Birdsong"},reflectionDraft:"Dusk at the boulders"};
auth.recordPagesJourney(journey);
await auth.beginPagesSignIn();
const page=new URL(assigned);
assert.equal(page.origin,hosted);
assert.equal(page.pathname,"/pages-account/connect");
assert.deepEqual([...page.searchParams.keys()].sort(),["challenge","state"]);
let pkce=JSON.parse(storage.getItem("trailscape-pages-pkce-v1"));
assert.equal(page.searchParams.get("challenge"),createHash("sha256").update(pkce.verifier).digest("base64url"));
assert.equal(page.searchParams.get("state"),pkce.state);
assert.ok(!assigned.includes(pkce.verifier));

const code="a".repeat(43), token="b".repeat(43);
location=new URL(pages+"#code="+code+"&state=incorrect");
assert.match(await auth.finishPagesSignIn(),/expired/);
assert.equal(location.href,pages);
assert.equal(calls.length,0);
assert.ok(storage.getItem("trailscape-pages-pkce-v1"));
location=new URL(pages+"#code="+code+"&state="+pkce.state);
const expiresAt=new Date(Date.now()+3600000).toISOString();
responder=(url,o)=>{
  assert.equal(location.hash,"");
  assert.equal(url,hosted+"/api/pages-account/exchange");
  assert.deepEqual(JSON.parse(o.body),{code,verifier:pkce.verifier});
  assert.equal(o.credentials,"omit"); assert.equal(o.redirect,"error");
  return Response.json({token,expiresAt});
};
const finish=auth.finishPagesSignIn();
assert.equal(location.hash,"");
assert.equal(location.search,"?walk=joshua&view=landscape&stop=boulders");
assert.equal(await finish,null);assert.deepEqual(auth.pagesJourneyAfterSignIn(),journey);
assert.equal(storage.getItem("trailscape-pages-pkce-v1"),null);
assert.deepEqual(auth.pagesSession(),{token,expiresAt});

responder=()=>new Response(null,{status:200});
await auth.apiFetch("/api/session");
let call=calls.at(-1);
assert.equal(call.url,hosted+"/api/session");assert.equal(call.options.credentials,"omit");
assert.equal(call.options.headers.get("Authorization"),"Bearer "+token);
for (const path of ["https://another.example/api/session","//another.example/api/session","/other","/api/../signout","/api/\\evil"]) {
 await assert.rejects(auth.apiFetch(path),/Invalid TrailScape API address/);
}
let ended=0;tab.addEventListener(auth.pagesSessionEvent,()=>ended++);
responder=()=>new Response(null,{status:503});
await assert.rejects(auth.endPagesSession(),/try again/);
assert.equal(auth.pagesSession().token,token);
responder=()=>new Response(null,{status:204});await auth.endPagesSession();
assert.equal(calls.at(-1).url,hosted+"/api/pages-account/logout");assert.equal(auth.pagesSession(),null);assert.equal(ended,1);
responder=()=>new Response(null,{status:200});await auth.apiFetch("/api/session",{headers:{Authorization:"Bearer unsafe"}});
assert.equal(calls.at(-1).options.headers.get("Authorization"),null);
storage.setItem("trailscape-pages-session-v1",JSON.stringify({token,expiresAt}));
responder=()=>new Response(null,{status:401});await auth.apiFetch("/api/journeys");
assert.equal(auth.pagesSession(),null);assert.equal(ended,2);
storage.setItem("trailscape-pages-session-v1",JSON.stringify({token,expiresAt:"2000-01-01T00:00:00Z"}));
assert.equal(auth.pagesSession(),null);assert.equal(ended,3);

await auth.beginPagesSignIn();
pkce=JSON.parse(storage.getItem("trailscape-pages-pkce-v1"));
location=new URL(pages+"#error=access_denied&state="+pkce.state);
assert.match(await auth.finishPagesSignIn(),/canceled/);
assert.equal(location.hash,"");assert.equal(storage.getItem("trailscape-pages-pkce-v1"),null);
location=new URL(hosted+"/");responder=()=>new Response();
await auth.apiFetch("/api/session");call=calls.at(-1);assert.equal(call.url,"/api/session");assert.equal(call.options.credentials,"same-origin");
console.log("PASS GitHub Pages account handoff, route restoration, scoped API authorization, cancellation, revocation, expiry and native Sites sessions.");
