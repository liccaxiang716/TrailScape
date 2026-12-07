import { useState, type ReactNode } from "react";
import { isPagesClient } from "../siteLocation";
import { beginPagesSignIn, endPagesSession } from "./pagesAuth";

type Props = { children: ReactNode; className?: string; signOut?: boolean };

export default function AccountLink({children, className, signOut = false}: Props) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  if (!isPagesClient()) return <a href={signOut ? "/signout-with-chatgpt?return_to=/" : "/signin-with-chatgpt?return_to=/"} target="_top" className={className}>{children}</a>;
  async function handle() {
    setBusy(true);
    setError("");
    try {
      if (signOut) await endPagesSession();
      else await beginPagesSignIn();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "The account service is unavailable. Please try again.");
    } finally { setBusy(false); }
  }
  return <><button type="button" disabled={busy} className={className} onClick={() => void handle()}>{children}</button>
    {error && <span role="alert" className="platform-error">{error}</span>}</>;
}
