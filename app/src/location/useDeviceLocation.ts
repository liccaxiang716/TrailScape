import { useCallback, useEffect, useRef, useState } from "react";

export type DevicePosition = {
  latitude: number;
  longitude: number;
  accuracy: number;
  timestamp: number;
};
export type LocationStatus =
  | "idle"
  | "locating"
  | "ready"
  | "stopped"
  | "unsupported"
  | "denied"
  | "unavailable"
  | "timeout";

/** A temporary device fix. Starting location always requires a user action. */
export function useDeviceLocation(active: boolean) {
  const [position, setPosition] = useState<DevicePosition | null>(null);
  const [status, setStatus] = useState<LocationStatus>("idle");
  const [error, setError] = useState<string | null>(null);
  const [watching, setWatching] = useState(false);
  const [now, setNow] = useState(Date.now);
  const [online, setOnline] = useState(
    () => typeof navigator === "undefined" || navigator.onLine,
  );
  const watch = useRef<number | null>(null);
  const generation = useRef(0);
  const activeRef = useRef(active);
  activeRef.current = active;

  const clearWatch = useCallback(() => {
    generation.current++;
    if (watch.current !== null && typeof navigator !== "undefined")
      navigator.geolocation?.clearWatch(watch.current);
    watch.current = null;
  }, []);

  const stop = useCallback(() => {
    clearWatch();
    setWatching(false);
    setPosition(null);
    setStatus("stopped");
    setError(null);
  }, [clearWatch]);

  const start = useCallback(() => {
    if (!activeRef.current) return;
    clearWatch();
    setError(null);
    setPosition(null);
    if (
      typeof navigator === "undefined" ||
      !navigator.geolocation ||
      (typeof window !== "undefined" && !window.isSecureContext)
    ) {
      setStatus("unsupported");
      setWatching(false);
      setError("Use a secure connection and a browser that supports location.");
      return;
    }
    setStatus("locating");
    setWatching(true);
    const requestGeneration = generation.current;
    try {
      watch.current = navigator.geolocation.watchPosition(
      (fix) => {
        if (!activeRef.current || requestGeneration !== generation.current) return;
        const next = {
          latitude: fix.coords.latitude,
          longitude: fix.coords.longitude,
          accuracy: fix.coords.accuracy,
          timestamp: fix.timestamp,
        };
        if (
          !Object.values(next).every(Number.isFinite) ||
          Math.abs(next.latitude) > 90 ||
          Math.abs(next.longitude) > 180 ||
          next.accuracy < 0
        ) {
          setStatus("unavailable");
          setError("Couldn’t read your location. Try again outdoors.");
          return;
        }
        setPosition(next);
        setNow(Date.now());
        setError(null);
        setStatus("ready");
      },
      (failure) => {
        if (!activeRef.current || requestGeneration !== generation.current) return;
        if (failure.code === 1) {
          clearWatch();
          setWatching(false);
          setStatus("denied");
          setError("Enable location permission for this site, then retry.");
        } else if (failure.code === 3) {
          setStatus("timeout");
          setError("Location timed out. Try again outdoors.");
        } else {
          setStatus("unavailable");
          setError("Location unavailable. Try again in an open area.");
        }
      },
        { enableHighAccuracy: true, maximumAge: 0, timeout: 20000 },
      );
    } catch {
      clearWatch();
      setWatching(false);
      setStatus("unavailable");
      setError("Check this site’s location permission and try again.");
    }
  }, [clearWatch]);

  useEffect(() => {
    if (!active) stop();
  }, [active, stop]);
  useEffect(() => () => clearWatch(), [clearWatch]);
  useEffect(() => {
    const update = () => setOnline(navigator.onLine);
    window.addEventListener("online", update);
    window.addEventListener("offline", update);
    return () => {
      window.removeEventListener("online", update);
      window.removeEventListener("offline", update);
    };
  }, []);
  useEffect(() => {
    if (!watching) return;
    const timer = window.setInterval(() => setNow(Date.now()), 10000);
    return () => window.clearInterval(timer);
  }, [watching]);

  const stale = position !== null &&
    (now - position.timestamp > 120000 || position.timestamp - now > 30000);
  return { position, status, error, watching, stale, online, start, stop };
}
