const fs=require('node:fs'),assert=require('node:assert/strict'),postcss=require('postcss');
function l(h){const v=h.slice(1).match(/../g).map(s=>parseInt(s,16)/255).map(c=>c<=.04045?c/12.92:((c+.055)/1.055)**2.4);return .2126*v[0]+.7152*v[1]+.0722*v[2];}
const pairs=[['main text','#193c29','#f5f3e8'],['supporting text','#4b5c43','#fffdf4'],['body copy','#465d3d','#fffdf4'],['community text','#2e4c2b','#fffdf4'],['link','#365e2c','#fffdf4'],['primary action','#fffef2','#265432'],['active tab','#274f28','#dfecc7'],['metadata','#536848','#fffdf4']];
pairs.push(
  ['granite action','#ffffff','#25566c'], ['desert action','#ffffff','#334c78'],
  ['granite facts','#263c45','#e6eff2'], ['desert facts','#263c45','#edf0f6'],
  ['water moment','#275b6e','#d9ebf0'], ['geology moment','#49556a','#e6e9ef'],
  ['route ink on casing','#334c78','#fafbf6'], ['discovery ink on casing','#735169','#fafbf6'],
  ['community note','#6d4865','#eee3eb'], ['forest moment','#365b3e','#e2ecd9'],
);
for(const [role,a,b] of pairs){const r=(Math.max(l(a),l(b))+.05)/(Math.min(l(a),l(b))+.05);assert.ok(r>=4.5,`${role} contrast ${r.toFixed(2)}`);console.log(role,r.toFixed(1)+':1');}
const css=postcss.parse(fs.readFileSync('src/readability.css','utf8'));const small=[];css.walkDecls('font-size',d=>{if(/^\d*\.?\d+px$/.test(d.value)&&parseFloat(d.value)<12)small.push(d.parent.selector);});assert.deepEqual(small,[]);
const {JSDOM}=require('jsdom');const dom=new JSDOM('<!doctype html><style>'+css.toString()+'</style><div class="trail-panel"><p class="panel-description">Description</p><div class="community-note"><p>Observation</p></div><textarea>Note</textarea></div>');
for(const selector of ['.panel-description','.community-note p','textarea'])assert.ok(parseFloat(dom.window.getComputedStyle(dom.window.document.querySelector(selector)).fontSize)>=16,selector);
console.log('PASS: primary text pairs exceed 4.5:1 contrast; field-guide UI type floor12px; main reading/form text16px. Visual layout still needs browser verification.');
