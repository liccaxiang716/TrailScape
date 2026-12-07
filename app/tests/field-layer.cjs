require.extensions['.css']=()=>{};
const assert=require('node:assert/strict');const fs=require('node:fs');const {JSDOM}=require('jsdom');const esbuild=require('esbuild');
const dom=new JSDOM('<!doctype html><div id="map"></div>',{url:'https://trailscape.test',pretendToBeVisual:true});
for(const name of ['window','document','navigator','HTMLElement','Element','SVGElement','SVGSVGElement','getComputedStyle'])global[name]=dom.window[name];
SVGSVGElement.prototype.createSVGRect=()=>({});Object.defineProperty(HTMLElement.prototype,'clientWidth',{get(){return 850;}});Object.defineProperty(HTMLElement.prototype,'clientHeight',{get(){return 650;}});
(async()=>{
 await esbuild.build({entryPoints:['src/maps/fieldLayer.ts'],outfile:'.qa/field-layer-module.cjs',bundle:true,platform:'node',format:'cjs',external:['leaflet'],loader:{'.css':'empty'}});
 const {addFieldMap}=require('../.qa/field-layer-module.cjs');const L=require('leaflet');
 const map=L.map(document.getElementById('map'),{zoomControl:false,zoomAnimation:false,fadeAnimation:false}).setView([37.746,-119.596],16);
 const originalPanes=Object.keys(map.getPanes()).length;let moves=0;map.on('move',()=>moves++);
 for(const id of ['yosemite','joshua']){
   const data=JSON.parse(fs.readFileSync('src/maps/data/'+id+'-field.json','utf8'));
   map.setView(id==='yosemite'?[37.746,-119.596]:[34.02,-116.145],16,{animate:false});const before=moves;
   const layer=addFieldMap(map,id,{showIllustrations:true,showLandmarks:true});
   assert.equal(moves,before,'adding field layer must never move or imply a device location');assert.ok(layer.bounds.isValid());
   assert.equal(Object.keys(map.getPanes()).length,originalPanes+3);assert.equal(document.querySelectorAll('svg.field-map-land-art').length,1);
   const paths=[...document.querySelectorAll('.field-map-land-art path[data-field-kind]')];assert.ok(paths.length>20);assert.ok(paths.every(p=>!/(NaN|Infinity)/.test(p.getAttribute('d'))));
   const sourceIds=new Set(data.features.map(f=>f.properties.osmId));assert.ok(paths.every(p=>sourceIds.has(p.getAttribute('data-osm-id'))));
   assert.equal(document.querySelectorAll('.field-map-land-art pattern').length,5);assert.ok(document.querySelector('.leaflet-control-attribution').textContent.includes('OpenStreetMap contributors'));
   if(id==='joshua'){
     const pool=data.features.find(f=>f.properties.name==='Barker Pool');assert.ok(pool);const rendered=paths.find(p=>p.getAttribute('data-osm-id')===pool.properties.osmId);assert.equal(rendered.getAttribute('fill-opacity'),'0.22');assert.equal(rendered.getAttribute('stroke-dasharray'),'5 5');
   }
   const placeData=data.features.find(f=>id==='yosemite'?f.properties.name==='Lower Yosemite Fall'&&f.geometry.type==='Point':f.properties.name==='Barker Pool');
   const coordinates=placeData.geometry.type==='Point'?placeData.geometry.coordinates:placeData.geometry.coordinates[0].reduce((sum,p)=>[sum[0]+p[0]/placeData.geometry.coordinates[0].length,sum[1]+p[1]/placeData.geometry.coordinates[0].length],[0,0]);
   map.setView([coordinates[1],coordinates[0]],16,{animate:false});assert.ok(document.querySelector('.field-map-identity'));assert.equal(document.querySelector('.field-map-identity svg').getAttribute('viewBox'),'0 0 48 48');
   const identityPane=document.querySelector('.field-map-identity').closest('.leaflet-pane');assert.equal(identityPane.style.zIndex,'350','physical landmark artwork remains behind selected route');
   const pattern=document.querySelector('.field-map-land-art pattern');const oldWidth=Number(pattern.getAttribute('width'));map.setZoom(17,{animate:false});const nextPattern=document.querySelector('.field-map-land-art pattern');assert.ok(Number(nextPattern.getAttribute('width'))<oldWidth*.6,'symbol screen size stays restrained on zoom');
   layer.remove();layer.remove();assert.equal(document.querySelectorAll('.field-map-land-art').length,0);assert.equal(document.querySelectorAll('.field-map-place').length,0);assert.equal(Object.keys(map.getPanes()).length,originalPanes);assert.equal(document.querySelector('.leaflet-control-attribution').textContent.includes('Field map'),false);
   const quiet=addFieldMap(map,id,{showIllustrations:false,showLandmarks:false});assert.equal(document.querySelector('.field-map-land-art > g:last-child').childElementCount,0);assert.equal(document.querySelectorAll('.field-map-place').length,0);quiet.remove();assert.equal(Object.keys(map.getPanes()).length,originalPanes);
 }
 map.remove();console.log('PASS illustrated field layers: real source-feature paths and bounds, finite projected geometry, seasonal pool styling, restrained fixed-screen textures, no auto-pan, optional illustrations/landmarks, attribution and repeated pane/layer/listener cleanup on both parks.');dom.window.close();
})().catch(error=>{console.error(error);process.exitCode=1;dom.window.close();});
