import { canCreateWorlds } from "./identity";
import { ApiError, fail, json, readBytes } from "./http";
import type { D1Binding, Identity, PlatformEnv, R2Binding } from "./types";

const atlas = "https://api.atlas.worldlabs.ai/api/v2";
const megabyte = 1024 * 1024;
const imageBudget = 8 * megabyte;
const day = 86_400_000;
const maxAge = 2 * day;
type Stage = "uploading" | "pose" | "views" | "splats" | "copy" | "ready" | "failed";
type Quality = "draft" | "refined";
type Camera = {
  intrinsics: { width: number; height: number; fx: number; fy: number; cx: number; cy: number };
  extrinsics: { position: number[]; quaternion: number[]; coordinateSystem?: string };
};
type Frame = { imageAsset: { assetId: string }; camera: Camera; depth: { depthAsset: { assetId: string } } };
type SplatAsset = { assetId?: string };
type Operation = {
  id?: string; done?: boolean; error?: unknown;
  response?: { frames?: Frame[]; draftSplat?: SplatAsset; refinedSplats?: Record<string, SplatAsset> };
};
type Payload = { images?: string[]; frames?: Frame[]; splat?: string };
type World = {
  id:string; owner_id:string; trail_id:string; submission_key:string; fingerprint:string; created_at:number;
  stage:Stage; quality:Quality; operation_id:string|null; payload:string; error:string|null; published:number;
};
const active = "stage NOT IN ('ready','failed')";
const splatKey = (id:string) => `worlds/${id}/scene.spz`;
const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function present(row:World, user:Identity|null) {
  const status = row.stage === "ready" || row.stage === "failed" ? row.stage : "processing";
  return {id:row.id,trailId:row.trail_id,status,quality:row.quality,createdAt:new Date(row.created_at).toISOString(),
    published:!!row.published,isMine:user?.id===row.owner_id,format:status==="ready"?"spz":null,
    splatUrl:status==="ready"?`/api/trails/${encodeURIComponent(row.trail_id)}/worlds/${row.id}/splat`:null,
    previewUrl:null,panoUrl:null,worldUrl:null,error:row.error};
}
function keyFor(env:PlatformEnv) {
  const key=env.WORLDLABS_API_KEY?.trim();
  if (!key || !env.BUCKET) fail(503,"world_service_unavailable","Photo worlds are waiting for server setup.");
  return key;
}
async function lookup(db:D1Binding, trail:string, id:string) {
  const row=await db.prepare("SELECT * FROM photo_worlds WHERE trail_id=? AND id=?").bind(trail,id).first<World>();
  if(!row) fail(404,"world_not_found","World unavailable.");
  return row;
}

class AtlasError extends Error {
  constructor(public retryable:boolean, message:string) { super(message); }
}
async function atlasRequest<T>(key:string, path:string, body?:unknown, jobKey?:string):Promise<T> {
  let response:Response;
  try {
    response=await fetch(atlas+path,{method:body===undefined?"GET":"POST",headers:{
      "WLT-Api-Key":key,...(body===undefined?{}:{"Content-Type":"application/json"}),...(jobKey?{"Idempotency-Key":jobKey}:{})},
      ...(body===undefined?{}:{body:JSON.stringify(body)}),redirect:"error",signal:AbortSignal.timeout(25_000)});
  } catch { throw new AtlasError(true,"World Labs is unavailable. Try again shortly."); }
  if(!response.ok) {
    const retryable=response.status===408||response.status===429||response.status>=500;
    throw new AtlasError(retryable, response.status===401||response.status===403||response.status===402 ?
      "World Labs rejected the project credentials, permissions or credit balance." :
      retryable?"World Labs is busy. Try again shortly.":"World Labs couldn’t process this scene.");
  }
  try { return await response.json() as T; }
  catch { throw new AtlasError(true,"World Labs returned an unreadable response. Try again."); }
}
function resourceId(id:unknown): string {
  if(typeof id!=="string" || !/^[a-zA-Z0-9_-]{1,160}$/.test(id)) throw new AtlasError(false,"World Labs returned an incomplete scene.");
  return id;
}
function toBase64(bytes:Uint8Array) {
  let binary="";
  for(let i=0;i<bytes.length;i+=16384) binary+=String.fromCharCode(...bytes.subarray(i,i+16384));
  return btoa(binary);
}
type ImageInput={bytes:Uint8Array;type:string};
async function readImages(req:Request) {
  const type=req.headers.get("content-type")??"";
  if(!/^multipart\/form-data\s*;/i.test(type)) fail(415,"photos_required","Upload JPEG or PNG photos.");
  const raw=await readBytes(req,imageBudget+65536);
  let form:FormData;
  try { form=await new Response(raw.buffer as ArrayBuffer,{headers:{"Content-Type":type}}).formData(); }
  catch { fail(400,"invalid_photos","Couldn’t read these photos."); }
  const photos=form.getAll("photos");
  if(photos.length<1||photos.length>4||[...form.keys()].some(k=>k!=="photos" && k!=="quality")) fail(400,"invalid_photos","Choose one to four photos.");
  const quality = form.get("quality") ?? "draft";
  if (form.getAll("quality").length > 1 || (quality !== "draft" && quality !== "refined")) {
    fail(400, "invalid_quality", "Choose Quick or Detailed scene quality.");
  }
  const images:ImageInput[]=[];
  let total=0;
  for(const photo of photos) {
    if(typeof photo==="string" || !photo.size) fail(400,"invalid_photos","Choose a JPEG or PNG photo.");
    total+=photo.size;
    if(total>imageBudget) fail(413,"photos_too_large","Choose photos under 8 MiB in total.");
    const bytes=new Uint8Array(await photo.arrayBuffer());
    const jpeg=bytes[0]===255 && bytes[1]===216 && bytes[2]===255;
    const png=[137,80,78,71,13,10,26,10].every((v,i)=>bytes[i]===v);
    if (!(jpeg && photo.type==="image/jpeg" || png && photo.type==="image/png")) fail(415,"unsupported_photo","Choose JPEG or PNG photos.");
    images.push({bytes,type:photo.type});
  }
  return { images, quality: quality as Quality };
}
async function fingerprint(images:ImageInput[]) {
  const hashes=await Promise.all(images.map(async i=>Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256",i.bytes.buffer as ArrayBuffer)),v=>v.toString(16).padStart(2,"0")).join("")));
  return hashes.join(".");
}
async function saveStage(db:D1Binding,id:string,stage:Stage,payload:Payload,operation:string|null=null) {
  await db.prepare("UPDATE photo_worlds SET stage=?,payload=?,operation_id=? WHERE id=?").bind(stage,JSON.stringify(payload),operation,id).run();
}
async function markFailed(db:D1Binding,id:string,message:string) {
  await db.prepare("UPDATE photo_worlds SET stage='failed',error=?,payload='{}',operation_id=NULL WHERE id=? AND "+active).bind(message,id).run();
}
async function expire(db:D1Binding) {
  const now=Date.now();
  await db.prepare("UPDATE photo_worlds SET stage='failed', error='This scene timed out. Create a new scene.', payload='{}',operation_id=NULL WHERE "+active+
    " AND (created_at<? OR (stage='uploading' AND created_at<?)) AND lease_until<?").bind(now-maxAge,now-15*60_000,now).run();
}
async function createWorld(req:Request, env:PlatformEnv, db:D1Binding,user:Identity,trail:string) {
  const key=keyFor(env);
  if(!canCreateWorlds(env,user)) fail(403,"world_creation_restricted","This account can explore published worlds.");
  const submission=req.headers.get("idempotency-key")??"";
  if(!uuid.test(submission)) fail(400,"submission_key_required","A new scene needs a unique submission key.");
  const { images, quality } = await readImages(req);
  const digest = await fingerprint(images);
  const id=crypto.randomUUID(),now=Date.now();
  await expire(db);
  const result=await db.prepare(`INSERT INTO photo_worlds(id,owner_id,trail_id,submission_key,fingerprint,quality,created_at,stage)
    SELECT ?,?,?,?,?,?,?,'uploading'
    WHERE NOT EXISTS (SELECT 1 FROM photo_worlds WHERE owner_id=? AND trail_id=? AND fingerprint=? AND quality=? AND stage<>'failed')
    AND (SELECT count(*) FROM photo_worlds WHERE created_at>?)<12
    AND (SELECT count(*) FROM photo_worlds WHERE owner_id=? AND created_at>?)<3
    AND (SELECT count(*) FROM photo_worlds WHERE ${active})<3
    AND NOT EXISTS(SELECT 1 FROM photo_worlds WHERE owner_id=? AND ${active})
    ON CONFLICT(owner_id,trail_id,submission_key) DO NOTHING`).bind(id,user.id,trail,submission,digest,quality,now,user.id,trail,digest,quality,now-day,user.id,now-day,user.id).run();
  if(!result.meta.changes) {
    const prior=await db.prepare("SELECT * FROM photo_worlds WHERE owner_id=? AND trail_id=? AND (submission_key=? OR (fingerprint=? AND quality=? AND stage<>'failed')) ORDER BY (submission_key=?) DESC, created_at DESC LIMIT 1")
      .bind(user.id,trail,submission,digest,quality,submission).first<World>();
    if(!prior) fail(429,"world_limit_reached","Generation is at capacity. Try again later.");
    if(prior.fingerprint!==digest || prior.quality!==quality) fail(409,"idempotency_conflict","This submission key belongs to a different scene request.");
    return json({world:present(prior,user)},prior.stage==="ready"||prior.stage==="failed"?200:202);
  }
  try {
    const assets:string[]=[];
    for(const [i,image] of images.entries()) {
      // Atlas supports private inline asset uploads below 10 MiB. Never use a public input URL.
      const asset=await atlasRequest<{id:string}>(key,"/assets",{asset:{displayName:`view-${i+1}.${image.type==="image/png"?"png":"jpg"}`,base64:toBase64(image.bytes)}});
      assets.push(resourceId(asset.id));
    }
    await saveStage(db,id,"pose",{images:assets});
  } catch(error) {
    await markFailed(db,id,error instanceof AtlasError?error.message:"The photos could not be uploaded.");
    throw new ApiError(502,"world_upload_failed","World Labs couldn’t accept these photos. Try again.");
  }
  const world=await advance(db,env,await lookup(db,trail,id));
  return json({world:present(world,user)},202);
}

function returnedFrames(value:Frame[]|undefined) {
  if(!Array.isArray(value)||!value.length||value.length>32) throw new AtlasError(false,"World Labs returned no usable camera views.");
  return value.map(frame=>{
    const camera=frame?.camera;
    if(!camera?.intrinsics || camera.extrinsics?.position?.length!==3 || camera.extrinsics?.quaternion?.length!==4)
      throw new AtlasError(false,"World Labs couldn’t place the camera views.");
    // Keep durable private asset IDs, never store expiring provider URLs in client-visible records.
    return {camera, imageAsset:{assetId:resourceId(frame.imageAsset?.assetId)},depth:{depthAsset:{assetId:resourceId(frame.depth?.depthAsset?.assetId)}}};
  });
}
function neighboringCameras(camera:Camera):Camera[] {
  // The pose step canonicalizes to the first camera. Translate along its local x-axis for parallax.
  const [x,y,z,w]=camera.extrinsics.quaternion;
  const right=[1-2*(y*y+z*z),2*(x*y+w*z),2*(x*z-w*y)];
  return [-0.12,0.12].map(offset=>({...camera,extrinsics:{...camera.extrinsics,position:camera.extrinsics.position.map((p,i)=>p+offset*right[i])}}));
}
function task(stage:Stage,payload:Payload,quality:Quality) {
  if(stage==="pose") return {name:"images2PosedRGBD",body:{frames:payload.images!.map(assetId=>({imageAsset:{assetId}})),targetResolution:[960,720],canonicalizeToFirstFrame:true}};
  if(stage==="views") return {name:"atlasGenerate",body:{contextFrames:payload.frames!,targetCameras:neighboringCameras(payload.frames![0].camera),returnDepth:true}};
  if(stage==="splats") return {name:"posedImages2Splats",body:{posedFrames:payload.frames,refine:quality==="refined"}};
  throw new Error("Unexpected Atlas task stage");
}
function finishedSplat(response: Operation["response"], quality: Quality) {
  if (quality === "draft") return resourceId(response?.draftSplat?.assetId);
  // Atlas keys refined outputs by splat count. Use the lightest published model for in-browser playback.
  const outputs = Object.entries(response?.refinedSplats ?? {})
    .filter(([count, asset]) => /^\d+$/.test(count) && asset?.assetId)
    .sort(([a], [b]) => Number(a) - Number(b));
  return resourceId(outputs[0]?.[1].assetId);
}
async function copySplat(bucket:R2Binding,key:string,row:World,assetId:string) {
  const signed=await atlasRequest<{readUrl:string}>(key,`/assets/${encodeURIComponent(resourceId(assetId))}:createReadUrl`,{});
  let url:URL;
  try { url=new URL(signed.readUrl); } catch { throw new AtlasError(false,"World Labs returned an invalid scene download."); }
  const allowedHost=["worldlabs.ai","storage.googleapis.com","googleusercontent.com","amazonaws.com","r2.cloudflarestorage.com"].some(domain=>url.hostname===domain || url.hostname.endsWith("."+domain));
  if(url.protocol!=="https:" || url.port || url.username || url.password || !allowedHost)
    throw new AtlasError(false,"World Labs returned an unsupported storage location.");
  // No authorization headers are forwarded to storage. R2 is the only playback origin.
  const file=await fetch(url,{redirect:"error",signal:AbortSignal.timeout(60_000)});
  if(!file.ok || !file.body) throw new AtlasError(true,"The generated scene is still downloading. Try again.");
  const length=Number(file.headers.get("content-length"));
  if(!Number.isSafeInteger(length)||length<=0) throw new AtlasError(true,"The scene download is incomplete. Try again.");
  if(length>128*megabyte) throw new AtlasError(false,"This world exceeds the storage limit.");
  await bucket.put(splatKey(row.id),file.body,{httpMetadata:{contentType:"application/octet-stream"}});
}
async function advance(db:D1Binding,env:PlatformEnv,row:World) {
  if(row.stage==="ready"||row.stage==="failed"||row.stage==="uploading") return row;
  const key=keyFor(env), token=crypto.randomUUID(), now=Date.now();
  const lock=await db.prepare("UPDATE photo_worlds SET lease_token=?,lease_until=? WHERE id=? AND stage=? AND lease_until<?")
    .bind(token,now+120_000,row.id,row.stage,now).run();
  if(!lock.meta.changes) return lookup(db,row.trail_id,row.id);
  try {
    // Re-read after taking the lease. A previous request may already have submitted this stage.
    row=await lookup(db,row.trail_id,row.id);
    let payload:Payload=JSON.parse(row.payload);
    if(row.stage==="copy") {
      await copySplat(env.BUCKET!,key,row,payload.splat!);
      await saveStage(db,row.id,"ready",{});
    } else {
      let stage=row.stage;
      if(row.operation_id) {
        const op=await atlasRequest<Operation>(key,"/operations/"+encodeURIComponent(row.operation_id));
        if(op.error) throw new AtlasError(false,"World Labs couldn’t reconstruct this scene. Try overlapping views of the same place.");
        if(!op.done) return row;
        if(stage==="splats") {
          const assetId=finishedSplat(op.response,row.quality);
          await saveStage(db,row.id,"copy",{splat:assetId});
          await copySplat(env.BUCKET!,key,row,assetId);
          await saveStage(db,row.id,"ready",{});
          return lookup(db,row.trail_id,row.id);
        }
        const frames=returnedFrames(op.response?.frames);
        payload={frames:stage==="views"?[...payload.frames!,...frames]:frames};
        stage=payload.frames!.length===1?"views":"splats";
        await saveStage(db,row.id,stage,payload);
      }
      const next=task(stage,payload,row.quality);
      const submitted=await atlasRequest<Operation>(key,"/tasks:"+next.name,next.body,row.id+"-"+stage);
      await saveStage(db,row.id,stage,payload,resourceId(submitted.id));
    }
  } catch(error) {
    if (error instanceof AtlasError && !error.retryable) await markFailed(db,row.id,error.message);
    else throw new ApiError(503,"world_processing_unavailable","Can’t check the scene right now. Try again.");
  } finally {
    await db.prepare("UPDATE photo_worlds SET lease_until=0,lease_token=NULL WHERE id=? AND lease_token=?").bind(row.id,token).run();
  }
  return lookup(db,row.trail_id,row.id);
}

export async function handleWorlds(req:Request,env:PlatformEnv,db:D1Binding,user:Identity|null,trail:string,tail:string[]) {
  if(!tail.length && req.method==="GET") {
    const enabled=Boolean(env.WORLDLABS_API_KEY?.trim() && env.BUCKET);
    const rows=await db.prepare("SELECT * FROM photo_worlds WHERE trail_id=? AND (owner_id=? OR (published=1 AND stage='ready')) ORDER BY created_at DESC LIMIT 100").bind(trail,user?.id??null).all<World>();
    return json({enabled,canGenerate:enabled&&canCreateWorlds(env,user),worlds:rows.results.map(row=>present(row,user))});
  }
  if(!tail.length && req.method==="POST" && user) return createWorld(req,env,db,user,trail);
  if(tail.length<1||tail.length>2||!uuid.test(tail[0])) fail(404,"world_not_found","World unavailable.");
  let row=await lookup(db,trail,tail[0]);
  const mine=row.owner_id===user?.id;
  if(!mine && !(row.published && row.stage==="ready")) fail(404,"world_not_found","World unavailable.");
  if(tail.length===2 && tail[1]==="splat" && req.method==="GET" && row.stage==="ready") {
    if(!env.BUCKET) fail(503,"storage_unavailable","World storage unavailable.");
    const file=await env.BUCKET.get(splatKey(row.id));
    if(!file) fail(404,"world_asset_missing","Scene file unavailable.");
    return new Response(file.body,{headers:{"Content-Type":"application/octet-stream","Content-Length":String(file.size),"Cache-Control":"private, no-store","X-Content-Type-Options":"nosniff","Content-Disposition":'inline; filename="trail-world.spz"'}});
  }
  if(tail.length===1 && req.method==="PATCH") {
    if(!mine) fail(403,"world_owner_required","Only the creator can share this scene.");
    if(row.stage!=="ready") fail(409,"world_not_ready","Wait for the scene to finish.");
    const bytes=await readBytes(req,256);
    let body;
    try { body=JSON.parse(new TextDecoder().decode(bytes)); } catch { fail(400,"invalid_visibility","Choose public or private."); }
    if(typeof body?.published!=="boolean") fail(400,"invalid_visibility","Choose public or private.");
    await db.prepare("UPDATE photo_worlds SET published=? WHERE id=? AND owner_id=? AND stage='ready'").bind(+body.published,row.id,user!.id).run();
    return json({world:present({...row,published:+body.published},user)});
  }
  if(tail.length===1 && req.method==="GET") {
    if(mine && row.stage!=="ready" && row.stage!=="failed") {
      if(row.stage==="uploading" || row.created_at<Date.now()-maxAge) { await expire(db); row=await lookup(db,trail,row.id); }
      row=await advance(db,env,row);
    }
    return json({world:present(row,user)});
  }
  fail(404,"world_not_found","World unavailable.");
}
