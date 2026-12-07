const assert = require('node:assert/strict');
const esbuild = require('esbuild');
(async () => {
  await esbuild.build({entryPoints:['src/location/proximity.ts'],bundle:true,platform:'node',format:'cjs',outfile:'.qa/location-proximity.cjs'});
  await esbuild.build({entryPoints:['src/trailCatalog.ts'],bundle:true,platform:'node',format:'cjs',outfile:'.qa/location-trails.cjs'});
  const {checkpointProximity,nearestRoutePosition,distanceMeters} = require('../.qa/location-proximity.cjs');
  const {trailConfigs} = require('../.qa/location-trails.cjs');
  const now = Date.now();
  for (const trail of Object.values(trailConfigs)) {
    for (const place of trail.geography.geographicCheckpoints) {
      const position = {longitude:place.coordinates[0],latitude:place.coordinates[1],accuracy:60,timestamp:now};
      assert.equal(checkpointProximity(trail,place.id,position,now).eligible,true);
      assert.equal(checkpointProximity(trail,place.id,{...position,accuracy:60.01},now).eligible,false);
      assert.equal(checkpointProximity(trail,place.id,{...position,timestamp:now-120001},now).eligible,false);
      assert.equal(checkpointProximity(trail,place.id,{...position,timestamp:now+30001},now).eligible,false);
      assert.equal(checkpointProximity(trail,place.id,{...position,latitude:position.latitude+.001},now).eligible,false);
      assert.equal(checkpointProximity(trail,place.id,null,now).eligible,false);
      const closest=nearestRoutePosition(trail.geography.geographicRoute,position);
      assert.ok(closest.progress>=0&&closest.progress<=1);
      assert.ok(closest.distanceMeters<60);
    }
    const [longitude,latitude]=trail.geography.geographicRoute[0];
    assert.equal(checkpointProximity(trail,'finish',{longitude,latitude,accuracy:10,timestamp:now},now).eligible,true);
    assert.equal(checkpointProximity(trail,'unknown',{longitude,latitude,accuracy:10,timestamp:now},now).eligible,false);
  }
  assert.equal(distanceMeters([0,0],[0,0]),0);
  const middle=nearestRoutePosition([[0,0],[.01,0]],{longitude:.005,latitude:.001,accuracy:10,timestamp:now});
  assert.ok(Math.abs(middle.progress-.5)<.0001);
  assert.ok(middle.distanceMeters>100&&middle.distanceMeters<120);
  console.log('PASS: actual checkpoint and finish proximity on both trails, stale/future/poor-accuracy/remote/missing fixes rejected, unknown places rejected, nearest route point projected between source vertices.');
})().catch(e=>{console.error(e);process.exitCode=1;});
