import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import type { PropsWithChildren } from "react";
import { isPagesClient } from "../siteLocation";
import { pagesSession, pagesSessionEvent } from "./pagesAuth";
import { api, errorMessage } from "./api";
import type { PlatformUser } from "./api";
import "./platform.css";

export type SessionStatus = "loading" | "ready" | "error";
type PlatformContextValue = {
  user: PlatformUser | null;
  status: SessionStatus;
  error: string | null;
  retry: () => Promise<void>;
  updateProfile: (displayName: string) => Promise<void>;
};
const PlatformContext = createContext<PlatformContextValue | null>(null);

export function PlatformProvider({ children }: PropsWithChildren) {
  const [user, setUser] = useState<PlatformUser | null>(null);
  const [status, setStatus] = useState<SessionStatus>("loading");
  const [error, setError] = useState<string | null>(null);
  const request = useRef<AbortController | null>(null);
  const generation = useRef(0);
  const retry = useCallback(async () => {
    request.current?.abort();
    const abort = new AbortController();
    request.current = abort;
    const currentGeneration = ++generation.current;
    setStatus("loading");
    setError(null);
    try {
      const result = await api<{ user: PlatformUser | null }>("/api/session", { signal: abort.signal });
      if (abort.signal.aborted || generation.current !== currentGeneration) return;
      if (!("user" in result)) throw new Error("The account service returned an incomplete response.");
      setUser(result.user);
      setStatus("ready");
    } catch (cause) {
      if (abort.signal.aborted || generation.current !== currentGeneration) return;
      setUser(null);
      setError(errorMessage(cause));
      setStatus("error");
    }
  }, []);
  useEffect(() => {
    void retry();
    return () => { request.current?.abort(); generation.current += 1; };
  }, [retry]);
  useEffect(() => {
    if (!isPagesClient()) return;
    // A rejected or expired token ends this tab's account session, including its private views.
    const changed = () => { setUser(null); void retry(); };
    const checkExpiry = () => { pagesSession(); };
    window.addEventListener(pagesSessionEvent, changed);
    window.addEventListener("pageshow", checkExpiry);
    window.addEventListener("focus", checkExpiry);
    const session = pagesSession();
    const timer = session ? window.setTimeout(checkExpiry, Math.max(1, Date.parse(session.expiresAt) - Date.now() + 1)) : undefined;
    return () => {
      window.removeEventListener(pagesSessionEvent, changed);
      window.removeEventListener("pageshow", checkExpiry);
      window.removeEventListener("focus", checkExpiry);
      window.clearTimeout(timer);
    };
  }, [retry]);
  const updateProfile = useCallback(async (displayName: string) => {
    const currentGeneration = generation.current;
    const result = await api<{ user: PlatformUser }>("/api/profile", {
      method: "PATCH", body: JSON.stringify({ displayName: displayName.trim() }),
    });
    if (generation.current === currentGeneration) setUser(result.user);
  }, []);
  return <PlatformContext.Provider value={{ user, status, error, retry, updateProfile }}>{children}</PlatformContext.Provider>;
}

export function usePlatform() {
  const context = useContext(PlatformContext);
  if (!context) throw new Error("usePlatform must be used within PlatformProvider.");
  return context;
}
