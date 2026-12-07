const assert = require("node:assert/strict");
const esbuild = require("esbuild");
const { JSDOM } = require("jsdom");

const dom = new JSDOM("<!doctype html><html><body></body></html>", {url:"https://atlas.test", pretendToBeVisual:true});
for (const key of ["window","document","navigator","HTMLElement","MutationObserver","Event","File","FormData","localStorage"]) {
  Object.defineProperty(globalThis,key,{ value:dom.window[key], configurable:true });
}
URL.createObjectURL = () => "blob:fixture";
URL.revokeObjectURL = () => {};
const React = require("react");
const {render,screen,fireEvent,waitFor,cleanup,within} = require("@testing-library/react");

(async () => {
  await esbuild.build({stdin:{contents:`
    import React from "react";
    import PhotoWorlds from "./src/components/PhotoWorlds";
    import AtlasCover from "./src/components/AtlasCover";
    import {PlatformProvider} from "./src/platform/PlatformProvider";
    export {landscapeAlmanac} from "./src/planning/landscapeAlmanac";
    export {AtlasCover};
    export function Photos(){return <PlatformProvider><PhotoWorlds trailId="joshua" onBack={()=>{}}/></PlatformProvider>;}
  `,resolveDir:process.cwd(),loader:"tsx"},outfile:".qa/photo-ui.cjs",bundle:true,platform:"node",format:"cjs",packages:"external",loader:{".css":"empty"},jsx:"automatic"});
  const {AtlasCover, Photos, landscapeAlmanac}=require("../.qa/photo-ui.cjs");
  let chosen;
  render(React.createElement(AtlasCover,{onExplore:id=>chosen=id}));
  assert.equal(document.querySelector(".atlas-landscape-plate img").getAttribute("src"),"/relief/yosemite-mini.webp");
  assert.ok(screen.getByRole("button",{name:"Explore Yosemite Valley in 3D"}));
  assert.equal(document.querySelector(".atlas-card-caption").textContent, landscapeAlmanac.yosemite.feature);
  fireEvent.click(within(screen.getByRole("group",{name:"Featured California park"})).getByRole("button",{name:"Joshua Tree"}));
  assert.equal(document.querySelector(".atlas-landscape-plate img").getAttribute("src"),"/relief/joshua-mini.webp");
  const enterJoshua = screen.getByRole("button",{name:"Explore Joshua Tree in 3D"});
  assert.equal(enterJoshua.querySelector(".atlas-card-caption").textContent, landscapeAlmanac.joshua.feature);
  assert.ok(document.querySelector(".atlas-cover-photo").getAttribute("src").includes("joshua-landscape"));
  fireEvent.click(enterJoshua);
  assert.equal(chosen,"joshua");
  cleanup();
  let user=null, enabled=false, submission;
  global.fetch=async(path,opts={})=>{
    if(path==="/api/session") return Response.json({user});
    assert.equal(path,"/api/trails/joshua/worlds");
    if(opts.method==="POST") {
      submission=opts.body;
      return Response.json({world:{id:"fixture",status:"failed",isMine:true,createdAt:new Date(0).toISOString()}});
    }
    return Response.json({enabled,canGenerate:enabled,worlds:[]});
  };
  render(React.createElement(Photos));
  await screen.findByText("Photo generation is unavailable.");
  assert.ok(screen.getByRole("button",{name:"Choose scan"}));
  cleanup();
  enabled=true; user={id:"walker",displayName:"Walker"};
  render(React.createElement(Photos));
  await screen.findByRole("button",{name:"Add photos"});
  const photo=new File(["fixture"],"place.png",{type:"image/png"});
  fireEvent.change(document.querySelector("input[multiple]"),{target:{files:[photo]}});
  fireEvent.click(screen.getByRole("radio",{name:"Detailed"}));
  assert.equal(submission,undefined);
  fireEvent.click(screen.getByRole("button",{name:"Generate with World Labs"}));
  await waitFor(()=>assert.equal(submission?.get("quality"),"refined"));
  assert.equal(submission.get("photos").name,"place.png");
  cleanup();dom.window.close();
  console.log("PASS landscape cover switches its photograph and terrain miniature and opens the selected 3D landscape. Photo walks support guest scan import and explicit creator quality selection.");
})().catch(e=>{console.error(e);process.exitCode=1;dom.window.close()});
