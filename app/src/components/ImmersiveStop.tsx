import { useEffect, useRef, useState, type ReactNode } from "react";
import { ArrowLeft, BookOpen, ExternalLink, Info, Minimize2 } from "lucide-react";
import "./immersive-stop.css";

export type StopPanorama = {
  title:string; description?:string; credit:string; sourceUrl:string;
  license?:{label:string; url:string};
  view:{kind:"embed"; src:string};
};

function PanoramaFrame({scene}: {scene:StopPanorama}) {
  const [attempt, setAttempt] = useState(0);
  const [status, setStatus] = useState<"loading" | "ready" | "failed">("loading");
  const [online, setOnline] = useState(() => navigator.onLine !== false);
  useEffect(() => {
    const connection = () => {
      setOnline(navigator.onLine);
      if (navigator.onLine) {setStatus("loading"); setAttempt(n => n + 1);}
    };
    window.addEventListener("offline", connection);
    window.addEventListener("online", connection);
    return () => {window.removeEventListener("offline", connection); window.removeEventListener("online", connection);};
  }, []);
  useEffect(() => {
    if (!online || status !== "loading") return;
    const timer = window.setTimeout(() => setStatus("failed"), 15000);
    return () => window.clearTimeout(timer);
  }, [attempt, online, status]);
  return <div className="stop-panorama-viewport">
    {online && <iframe key={attempt} src={scene.view.src} className="stop-panorama-frame" title={`Interactive 360° photograph of ${scene.title}`}
      allow="fullscreen; geolocation 'none'; camera 'none'; microphone 'none'; autoplay 'none'" allowFullScreen
      referrerPolicy="strict-origin-when-cross-origin"
      onLoad={() => setStatus("ready")} onError={() => setStatus("failed")}/>}
    {(!online || status !== "ready") && <div className="stop-panorama-status" role="status">
      {!online ? "Connect to the internet to look around." : status === "loading" ? "Opening 360° view…" :
        <><p>Panorama unavailable.</p><button type="button" onClick={() => {setStatus("loading"); setAttempt(n => n + 1);}}>Try again</button></>}
    </div>}
  </div>;
}

export default function ImmersiveStop({scene, stopName, onBack, onStory, onExitExpanded, sound, inactive = false}: {
  scene:StopPanorama; stopName:string; onBack:()=>void; onStory:()=>void; onExitExpanded?:()=>void; sound?:ReactNode; inactive?:boolean;
}) {
  const panel = useRef<HTMLElement>(null);
  useEffect(() => {
    if (!inactive) panel.current?.focus({preventScroll:true});
  }, [scene.view.src, inactive]);
  // Reading covers the scene and pauses the app's audio. Keeping the photo
  // frame mounted preserves the direction the hiker was facing.
  return <section className="stop-panorama" aria-label={`360° view of ${stopName}`} inert={inactive}
    aria-hidden={inactive || undefined} data-reading={inactive || undefined} ref={panel} tabIndex={-1}
    onKeyDown={event => {if (event.key === "Escape" && !event.defaultPrevented) {
      event.preventDefault(); event.stopPropagation(); onBack();
    }}}>
    <header className="stop-panorama-top">
      <button type="button" className="stop-panorama-back" onClick={onBack} aria-label="Back to trail view"><ArrowLeft size={18}/></button>
      <div className="stop-panorama-title"><span>360° panorama</span><h3>{scene.title}</h3>{scene.description && <p>{scene.description}</p>}</div>
      {onExitExpanded && <button type="button" className="stop-panorama-back stop-panorama-exit" onClick={onExitExpanded}
        aria-label="Exit expanded map" title="Exit expanded map"><Minimize2 size={18}/></button>}
    </header>
    <PanoramaFrame key={scene.view.src} scene={scene}/>
    <footer className="stop-panorama-bottom">
      <div className="stop-panorama-actions">{sound}
        <button type="button" className="stop-panorama-story" onClick={onStory}><BookOpen size={17}/>Explore story</button>
      </div>
      <details className="stop-panorama-credit"><summary aria-label="Panorama credits"><Info size={14}/>View credits</summary>
        <div><a href={scene.sourceUrl} target="_blank" rel="noreferrer">{scene.credit} <ExternalLink size={12}/></a>
        {scene.license && <> · <a href={scene.license.url} target="_blank" rel="noreferrer">{scene.license.label}</a></>}</div>
      </details>
      <a className="stop-panorama-source" href={scene.sourceUrl} target="_blank" rel="noreferrer">Open original view <ExternalLink size={12}/></a>
    </footer>
  </section>;
}
