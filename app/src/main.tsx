import React from "react";
import ReactDOM from "react-dom/client";
import { finishPagesSignIn } from "./platform/pagesAuth";
import { PocketEncounter } from "./components/FieldEncounter";
// A printed encounter can open without downloading the atlas or requesting a session.
const LandscapeApp = React.lazy(() => import("./PlatformApp"));
const root = ReactDOM.createRoot(document.getElementById("root")!);
function renderApp(notice: string | null = null) {
  const code = new URLSearchParams(window.location.search).get("e");
  root.render(<React.StrictMode>
    {notice && <div className="account-return-notice" role="status">{notice} <button type="button" onClick={() => renderApp()}>Dismiss</button></div>}
    {code !== null ? <PocketEncounter code={code}/> :
      <React.Suspense fallback={<p className="app-loading" role="status">Opening landscape…</p>}><LandscapeApp/></React.Suspense>}
  </React.StrictMode>);
}
const handoff = finishPagesSignIn();
if (handoff) {
  root.render(<p className="app-loading" role="status">Returning to your walk…</p>);
  void handoff.then(renderApp);
} else renderApp();
