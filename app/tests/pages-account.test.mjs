import assert from "node:assert/strict";
import { createHash, randomBytes } from "node:crypto";
import { readFileSync } from "node:fs";
import { build } from "esbuild";
import { createBackendFixture } from "./backend-fixture.mjs";

await build({entryPoints:["server/api.ts", "server/pagesAccount.ts"], outdir:".qa/pages-account",
  bundle:true, platform:"neutral", format:"esm", outExtension:{".js":".mjs"}, target:"es2022"});
const {handleApi} = await import("../.qa/pages-account/api.mjs");
const {handlePagesConnect, pagesOrigin} = await import("../.qa/pages-account/pagesAccount.mjs");
const site = "https://trailscape.example";
const fixture = createBackendFixture();
const env = {DB:fixture.db, BUCKET:fixture.bucket, MODERATOR_EMAIL:"ranger@example.test",
  WORLDLABS_CREATOR_EMAILS:"ranger@example.test", WORLDLABS_API_KEY:"fixture-only"};
const user = {"oai-authenticated-user-id":"ranger-id","oai-authenticated-user-email":"ranger@example.test"};
const random = () => randomBytes(32).toString("base64url");
const hash = value => createHash("sha256").update(value).digest("base64url");
const verifier = random(), challenge = hash(verifier), state = random();
const path = "/pages-account/connect?"+new URLSearchParams({state,challenge});
const body = (data, headers = {}) => ({method:"POST",headers:{"content-type":"application/json",...headers},body:JSON.stringify(data)});
const api = (path, init = {}, apiEnv = env) => handleApi(new Request(site+path,{...init,headers:{origin:pagesOrigin,...init.headers}}),apiEnv);
const connect = (path, init={}) => handlePagesConnect(new Request(site+path,init),env);
async function consent() {
  const response = await connect(path,{headers:user});
  assert.equal(response.status,200);
  assert.match(response.headers.get("Content-Security-Policy"),/frame-ancestors 'none'/);
  assert.equal(response.headers.get("Referrer-Policy"),"no-referrer");
  assert.equal(response.headers.get("Cache-Control"),"no-store");
  const html = await response.text();
  assert.ok(!html.includes(user["oai-authenticated-user-email"]));
  const [,csrf] = html.match(/name="consent" value="([A-Za-z0-9_-]+)"/);
  return csrf;
}
const confirm = (csrf, choice="allow", headers={}) => connect("/pages-account/connect",{
  method:"POST",headers:{origin:site,"content-type":"application/x-www-form-urlencoded",...user,...headers},
  body:new URLSearchParams({consent:csrf,choice}),
});
function returned(response) {
  assert.equal(response.status,303);
  const url = new URL(response.headers.get("location"));
  assert.equal(url.origin+url.pathname,pagesOrigin+"/TrailScape/");
  assert.equal(url.search,"");
  const fragment = new URLSearchParams(url.hash.slice(1));
  assert.equal(fragment.get("state"),state);
  return fragment;
}
async function exchange(code) { return api("/api/pages-account/exchange",body({code,verifier})); }
const auth = token => ({authorization:"Bearer "+token});
try {
  const signIn = await connect(path);
  assert.equal(signIn.status,303);
  const destination = new URL(signIn.headers.get("location"));
  assert.equal(destination.origin,site);
  assert.equal(destination.pathname,"/signin-with-chatgpt");
  const returnTo = new URL(destination.searchParams.get("return_to"),site);
  assert.equal(returnTo.origin,site);
  assert.equal(returnTo.pathname,"/pages-account/connect");
  assert.equal(returnTo.searchParams.get("challenge"),challenge);
  assert.equal((await connect(path,{headers:{...user,"sec-fetch-dest":"iframe"}})).status,403);
  assert.equal((await connect("/pages-account/connect?state=anything&challenge=plain",{headers:user})).status,400);

  const csrf = await consent();
  assert.equal((await confirm(csrf,"allow",{origin:"https://unrelated.example"})).status,403);
  assert.equal((await confirm(csrf,"allow",{"oai-authenticated-user-id":"different-person"})).status,400);
  assert.equal((await confirm(random())).status,400);
  const fragment = returned(await confirm(csrf));
  const code = fragment.get("code");
  assert.ok(code && !fragment.has("token"));
  assert.equal((await confirm(csrf)).status,400);
  assert.equal(returned(await confirm(await consent(),"cancel")).get("error"),"access_denied");

  const atRest = JSON.stringify(await fixture.db.prepare("SELECT * FROM pages_account_grants").all());
  for (const value of [csrf,code,verifier,user["oai-authenticated-user-email"]]) assert.ok(!atRest.includes(value));
  const wrongOrigin = "https://other.github.io";
  const invalid = await api("/api/pages-account/exchange",body({code,verifier},{origin:wrongOrigin}));
  assert.equal(invalid.status,403); assert.equal(invalid.headers.get("Access-Control-Allow-Origin"),null);
  assert.equal((await api("/api/pages-account/exchange",body({code,verifier:random()}))).status,400);
  const contested = await Promise.all([exchange(code),exchange(code)]);
  assert.deepEqual(contested.map(r=>r.status).sort(),[200,400]);
  const {token,expiresAt} = await contested.find(r=>r.status===200).json();
  assert.ok(token && Date.parse(expiresAt) > Date.now());
  assert.equal((await exchange(code)).status,400);
  const sessionRow=await fixture.db.prepare("SELECT * FROM pages_account_grants WHERE stage='session'").first();
  assert.equal(sessionRow.secret_hash,hash(token));
  assert.equal(sessionRow.state,null);
  assert.equal(sessionRow.challenge,null);

  const preflight = (path, method, headers) => api(path,{method:"OPTIONS",headers:{"access-control-request-method":method,"access-control-request-headers":headers}});
  const pre = await preflight("/api/journeys/yosemite","PUT","content-type,authorization");
  assert.equal(pre.status,204); assert.equal(pre.headers.get("access-control-allow-origin"),pagesOrigin);
  assert.equal(pre.headers.get("access-control-allow-credentials"),null);
  assert.equal((await preflight("/api/journeys/yosemite","PUT","oai-authenticated-user-id")).status,403);
  assert.equal((await preflight("/api/session","PUT","authorization")).status,403);
  assert.equal((await preflight("/api/trails/yosemite/worlds","POST","authorization,idempotency-key")).status,204);
  assert.equal((await preflight("/api/profile","PATCH","idempotency-key")).status,403);

  const session = await api("/api/session",{headers:{...auth(token),...user,"oai-authenticated-user-id":"untrusted"}});
  assert.equal((await session.json()).user.id,"ranger-id");
  assert.ok((await (await api("/api/session",{headers:auth(token)})).json()).user.isModerator);
  assert.equal((await (await api("/api/session",{headers:user})).json()).user,null);
  assert.equal((await api("/api/session",{headers:auth(random())})).status,401);
  assert.equal((await api("/api/profile",{method:"PATCH",headers:{...user,"content-type":"application/json"},body:'{"displayName":"Imposter"}'})).status,401);
  assert.equal((await api("/api/session",{headers:{...auth(token),origin:wrongOrigin}})).status,403);

  const profile = await api("/api/profile",{method:"PATCH",headers:{...auth(token),"content-type":"application/json"},body:JSON.stringify({displayName:"Trail Reader"})});
  assert.equal(profile.status,200);
  const direct = await handleApi(new Request(site+"/api/session",{headers:user}),env);
  assert.equal((await direct.json()).user.displayName,"Trail Reader");
  assert.equal((await api("/api/trails/yosemite/checkpoints/meadow/story",{headers:auth(token)})).status,403);
  assert.equal((await api("/api/trails/yosemite/checkpoints/meadow/notes")).status,200);
  assert.equal((await api("/api/moderation/reports",{headers:auth(token)})).status,200);
  const worlds = await (await api("/api/trails/yosemite/worlds",{headers:auth(token)})).json();
  assert.equal(worlds.canGenerate,true);
  assert.equal((await api("/api/session",{headers:auth(token)},{...env,MODERATOR_EMAIL:"replacement@example.test"})).status,401);

  // A personalized route saved through GitHub Pages is the same native account
  // journey. Its visit unlocks a chapter and contributes to the shared place.
  const route = "yosemite~river~";
  const journeyPath = "/api/journeys/" + route;
  const stopPath = "/api/trails/" + route + "/checkpoints/river";
  const initial = await (await api(journeyPath, {headers:auth(token)})).json();
  const preferences = {...initial.state.preferences, tailored:true, maxMinutes:60, maxMiles:1,
    mustSee:["river"], theme:"Waterfalls", interests:["Waterfalls","Birdsong"],
    routeShape:"out-and-back", stopStyle:"linger"};
  const save = await api(journeyPath, {...body({version:initial.version,
    state:{...initial.state, preferences, routeSaved:true}},auth(token)),method:"PUT"});
  assert.equal(save.status,200);
  assert.equal(save.headers.get("access-control-allow-origin"),pagesOrigin);
  const nativeJourney = () => handleApi(new Request(site+journeyPath,{headers:user}),env).then(r => r.json());
  const saved = await nativeJourney();
  assert.deepEqual(saved.state.preferences,preferences);
  assert.equal(saved.state.routeSaved,true);

  const note = {idempotencyKey:"pages-lower-fall-fixture",type:"I noticed…",text:"Test observation beside the footbridge."};
  assert.equal((await api(stopPath+"/notes",body(note,auth(token)))).status,403);
  assert.equal((await api(stopPath+"/story",{headers:auth(token)})).status,403);
  const map = JSON.parse(readFileSync("public/geodata/yosemite-route-source.json","utf8"));
  const [longitude,latitude] = map.discoveryStops.find(stop => stop.id === "river").coordinate;
  const fix = {checkpointId:"river",latitude,longitude,accuracy:5,timestamp:Date.now()};
  assert.equal((await api(journeyPath+"/check-in",body({...fix,latitude:0,longitude:0},auth(token)))).status,403);
  const checkIn = await api(journeyPath+"/check-in",body(fix,auth(token)));
  assert.equal(checkIn.status,200);
  assert.equal((await checkIn.json()).visit.method,"device-location");
  assert.deepEqual((await nativeJourney()).state.unlockedDiscoveries,["river"]);
  assert.equal((await api(stopPath+"/story",{headers:auth(token)})).status,200);
  const contribution = await api(stopPath+"/notes",body(note,auth(token)));
  assert.equal(contribution.status,201);
  const created = (await contribution.json()).note;
  assert.equal(created.verifiedLocation,true);
  assert.equal(created.username,"Trail Reader");
  const sharedPlace = "/api/trails/yosemite/checkpoints/river/notes";
  const fromNative = await handleApi(new Request(site+sharedPlace,{headers:user}),env);
  assert.ok((await fromNative.json()).notes.some(n => n.id === created.id && n.isMine));
  const fromPublic = await api(sharedPlace);
  assert.ok((await fromPublic.json()).notes.some(n => n.id === created.id && !n.isMine));

  const logout = await api("/api/pages-account/logout",{method:"POST",headers:auth(token)});
  assert.equal(logout.status,204);
  assert.equal((await api("/api/session",{headers:auth(token)})).status,401);
  assert.equal((await handleApi(new Request(site+"/api/session",{headers:user}),env)).status,200);
  const expiredCode = returned(await confirm(await consent())).get("code");
  await fixture.db.prepare("UPDATE pages_account_grants SET expires_at=0 WHERE stage='code'").run();
  assert.equal((await exchange(expiredCode)).status,400);
  console.log("PASS Pages account consent, PKCE replay/concurrency, current role scopes, cross-origin permissions, private personalized route parity, mapped check-in, chapter unlock, public hiker note, expiry and logout.");
} finally { fixture.close(); }
