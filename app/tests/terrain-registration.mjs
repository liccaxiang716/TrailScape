import assert from "node:assert/strict";
import fs from "node:fs";
import { OrthographicCamera, PerspectiveCamera, Vector3 } from "three";
import {build} from "esbuild";
await build({entryPoints:["src/maps/walkSurface.ts"],outfile:".qa/walk-surface.mjs",bundle:true,platform:"node",format:"esm"});
const {makeWalkSurface,elevationGrids}=await import("../.qa/walk-surface.mjs");
await build({entryPoints:["src/maps/terrainCamera.ts"],outfile:".qa/terrain-camera.mjs",bundle:true,platform:"node",format:"esm",packages:"external"});
const {terrainFrame,getWalkingPose,followView} = await import("../.qa/terrain-camera.mjs");
await build({entryPoints:["src/maps/rasterTerrain.ts"],outfile:".qa/raster-terrain.mjs",bundle:true,platform:"node",format:"esm"});
const {terrainMesh, terrainProjection, drawTerrain} = await import("../.qa/raster-terrain.mjs");
await build({entryPoints:["src/maps/routeOrientation.ts"],outfile:".qa/route-orientation.mjs",bundle:true,platform:"node",format:"esm"});
await build({entryPoints:["src/maps/routeFrame.ts"],outfile:".qa/route-frame.mjs",bundle:true,platform:"node",format:"esm"});
const {routeMeasure,pointAt} = await import("../.qa/route-frame.mjs");
const {routeElevationProfile,routeMileposts}=await import("../.qa/route-orientation.mjs");
await build({entryPoints:["src/maps/trailEye.ts"],outfile:".qa/trail-eye.mjs",bundle:true,platform:"node",format:"esm"});
const {trailEyes, eyeProjection, eyeHeightMeters, trailRibbon} = await import("../.qa/trail-eye.mjs");
const data=path=>JSON.parse(fs.readFileSync(path));
const walks=[
  {id:"yosemite",coordinates:data("src/geoRoute.json").coordinates},
  {id:"joshua",coordinates:data("src/joshuaRoute.json").coordinates},
  ...data("src/planning/walks.json"),
];
for(const walk of walks){
  const grid=elevationGrids[walk.id],surface=makeWalkSurface(grid);
  const [west,south,east,north]=grid.bounds;
  const trace=walk.coordinates, line=surface.drape(trace,.025);
  const eyeMeasure = routeMeasure(trace);
  const eyeGuide = trailRibbon(surface,trace,eyeMeasure);
  assert.ok(eyeGuide.rows.length >= eyeMeasure.total / 1.6);
  for (const fraction of [0,.21,.49,.73,1]) {
    const view = trailEyes(surface,trace,eyeMeasure,fraction,{yaw:0,pitch:0},1);
    const standing = surface.point(pointAt(trace, eyeMeasure.cumulative,eyeMeasure.total,fraction));
    assert.ok(Math.abs((view.eye[1]-standing[1])/surface.scale-eyeHeightMeters)<1e-8 && view.eye[0]===standing[0] && view.eye[2]===standing[2]);
    assert.ok(view.near < surface.scale / 2);
    const offTrail = trailEyes(surface,trace,eyeMeasure,fraction,{yaw:Math.PI / 2,pitch:.24},1);
    assert.deepEqual(offTrail.eye,view.eye);
    for (const [w,h] of [[390,510],[960,570]]) {
      const aim = new Vector3(Math.sin(view.yaw)*Math.cos(view.pitch),Math.sin(view.pitch),Math.cos(view.yaw)*Math.cos(view.pitch));
      const center = aim.clone().multiplyScalar(9*surface.scale).add(new Vector3(...view.eye));
      const projected = eyeProjection(view,w,h).project(center.toArray());
      assert.ok(projected && Math.abs(projected.x-w/2)<1e-7 && Math.abs(projected.y-h/2)<1e-7);
      const camera = new PerspectiveCamera(view.fov,w/h,view.near,100);
      camera.position.set(...view.eye); camera.lookAt(center); camera.updateMatrixWorld();
      const nextPoint = eyeGuide.rows[Math.min(eyeGuide.rows.length-1,Math.round(fraction*(eyeGuide.rows.length-1)+3))].center;
      const nextScreen = eyeProjection(view,w,h).project(nextPoint);
      if (nextScreen) {
        const clip = new Vector3(...nextPoint).project(camera);
        assert.ok(Math.abs(nextScreen.x-(clip.x+1)*w/2)<1e-7 && Math.abs(nextScreen.y-(1-clip.y)*h/2)<1e-7);
      }
    }
  }
  const ground = routeElevationProfile(walk.id,trace);
  const reverse = routeElevationProfile(walk.id,[...trace].reverse());
  assert.equal(ground.samples[0].miles,0);
  assert.equal(ground.samples.at(-1).miles,ground.totalMiles);
  for (let i=0;i<ground.samples.length;i++) {
    assert.ok(Math.abs(ground.samples[i].feet - reverse.samples.at(-1-i).feet) < 1e-5);
  }
  for(const post of routeMileposts(trace)) {
    assert.ok(post.progress>0 && post.progress<1);
    assert.ok(Math.abs(post.miles/ground.totalMiles-post.progress)<1e-9);
    assert.ok(post.coordinate[0]>=west && post.coordinate[0]<=east && post.coordinate[1]>=south && post.coordinate[1]<=north);
  }
  const guide=data("src/maps/data/"+(["yosemite","joshua"].includes(walk.id)?"paper-"+walk.id:"walk-relief/"+walk.id)+".json");
  assert.ok(guide.boundsLonLat.every((v,i)=>Math.abs(v-grid.bounds[i])<1e-8));
  assert.deepEqual(surface.point([west,north]),[-surface.width/2,surface.height(0,0),-surface.depth/2]);
  assert.deepEqual(surface.point([east,south]),[surface.width/2,surface.height(surface.cols-1,surface.rows-1),surface.depth/2]);
  assert.ok(trace.every(([x,y])=>x>=west&&x<=east&&y>=south&&y<=north));
  assert.ok(line.length>=trace.length&&line.every(p=>p.every(Number.isFinite)));
  assert.deepEqual(line[0],surface.point(trace[0],.025));
  assert.deepEqual(line.at(-1),surface.point(trace.at(-1),.025));
  const bytes = fs.readFileSync("public/terrain/" + walk.id + ".bin");
  const detailed = makeWalkSurface(grid, bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength));
  assert.deepEqual([detailed.cols, detailed.rows], [301,256]);
  assert.ok(detailed.cols * detailed.rows > 8 * grid.cols * grid.rows);
  const profile = detailed.drape(trace, .025);
  assert.deepEqual(profile[0], detailed.point(trace[0], .025));
  assert.ok(profile.every(([x, y, z]) =>
    Math.abs(y - detailed.heightAtUV(x / detailed.width + .5, z / detailed.depth + .5) - .025) < 1e-6
  ));
  // The following camera must frame the person on both directions of a shorter walk.
  const outward = trace.slice(0, Math.ceil(trace.length / 3));
  const returnWalk = [...outward, ...outward.slice(0, -1).reverse()];
  const measured = routeMeasure(returnWalk);
  for (const fraction of [0, .18, .499, .5, .501, .82, 1]) {
    const pose = getWalkingPose(detailed,returnWalk,measured,fraction);
    const groundPoint = detailed.point(pointAt(returnWalk,measured.cumulative,measured.total,fraction));
    assert.equal(pose.point[0],groundPoint[0]);
    assert.equal(pose.point[2],groundPoint[2]);
    assert.ok(pose.point[1] > groundPoint[1] && pose.point[1] < groundPoint[1]+.12);
    assert.ok(Number.isFinite(pose.heading));
    for (const aspect of [.58, 1.7]) {
      const frame = followView(detailed,pose.point,pose.heading,aspect,1);
      const camera = new PerspectiveCamera(35,aspect,.1,100);
      camera.position.copy(frame.eye);
      camera.lookAt(frame.target);
      camera.updateMatrixWorld();
      const projected = new Vector3(...pose.point).project(camera);
      assert.ok(Math.abs(projected.x)<.85 && Math.abs(projected.y)<.85 && projected.z<1 && projected.z>-1,
        `${walk.id}: hiker must stay visible for the follow camera at ${fraction}`);
      for(let segment=1;segment<=20;segment++) {
        const ray = frame.target.clone().lerp(frame.eye,segment/20);
        const u=ray.x/detailed.width+.5, v=ray.z/detailed.depth+.5;
        if(u>=0 && u<=1 && v>=0 && v<=1) assert.ok(ray.y>detailed.heightAtUV(u,v)-.015,
          `${walk.id}: follow sightline crosses terrain at ${fraction}`);
      }
    }
  }
  for (const aspect of [.7, 1.7]) for (const overhead of [false, true]) {
    const home = terrainFrame(surface, overhead, aspect, 35);
    const half = home.viewHeight / 2;
    const camera = overhead
      ? new OrthographicCamera(-half * aspect, half * aspect, half, -half, .1, 100)
      : new PerspectiveCamera(35, aspect, .1, 100);
    if (overhead) camera.up.set(0, 0, -1);
    camera.position.copy(home.target).addScaledVector(home.direction, home.distance);
    camera.lookAt(home.target);
    camera.updateMatrixWorld();
    assert.ok(overhead ? home.direction.y > .99 : home.direction.y > .5 && home.direction.y < .7);
    for (const lon of [west, east]) for (const lat of [south, north]) {
      const projected = new Vector3(...detailed.point([lon, lat])).project(camera);
      if (overhead) {
        const plan = new Vector3(...detailed.point([lon, lat], 1)).project(camera);
        assert.ok(Math.abs(plan.x - projected.x) + Math.abs(plan.y - projected.y) < 1e-9);
      }
      assert.ok(Math.abs(projected.x) < .96 && Math.abs(projected.y) < .85, "Terrain must fit " + walk.id);
    }
  }
  const mesh = terrainMesh(surface);
  const overhead = terrainProjection(mesh, 160, 160, 0, Math.PI / 2, 1);
  const diagonal = terrainProjection(mesh, 160, 160, -.4, .8, 1);
  const landmark = surface.point(trace[Math.floor(trace.length / 2)]);
  assert.notDeepEqual(overhead.project(landmark), diagonal.project(landmark));
  const nw = overhead.project(surface.point([west,north]));
  const se = overhead.project(surface.point([east,south]));
  assert.ok(nw[0] < se[0] && nw[1] < se[1]);
  const ctx = {
    canvas:{width:160,height:160},
    createImageData:(width,height) => ({width,height,data:new Uint8ClampedArray(width*height*4)}),
    putImageData(value){this.image=value;},
    save(){}, restore(){}, beginPath(){}, moveTo(){}, lineTo(){}, fill(){},
  };
  // Four distinct texture corners catch a flipped or transposed orthophoto.
  const texture = {width:2,height:2,data:Uint8ClampedArray.from([255,0,0,255, 0,255,0,255, 0,0,255,255, 255,255,255,255])};
  drawTerrain(ctx, mesh, overhead, texture, walk.id.startsWith("joshua"));
  for (const [u,v,r,g,b] of [[.1,.1,true,false,false],[.9,.1,false,true,false],[.1,.9,false,false,true],[.9,.9,true,true,true]]) {
    const x=Math.round(nw[0]+u*(se[0]-nw[0])), y=Math.round(nw[1]+v*(se[1]-nw[1]));
    const sample=ctx.image.data.slice((y*160+x)*4,(y*160+x)*4+4);
    assert.deepEqual(Array.from(sample,value=>value>127),[r,g,b,true]);
  }
  assert.ok(fs.statSync("public/relief/"+walk.id+".webp").size>1000);
}
console.log("PASS all eight 3D surfaces align with paper bounds and dense 3DEP samples. The follow camera frames the hiker through turns and return legs with clear terrain sightlines. The first-person camera stays at walking eye height and matches the projected guide on phone and desktop.");
