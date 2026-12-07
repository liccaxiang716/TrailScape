import { useEffect, useMemo, useSyncExternalStore } from "react";
import type { Dispatch, SetStateAction } from "react";
import { initialState } from "../data";
import type { SavedState } from "../data";
import { readTrailSaved, walkKey } from "../trailCatalog";
import type { TrailConfig } from "../trailCatalog";
import { api, ApiError, errorMessage, trailPath } from "./api";
import type { JourneyRecord } from "./api";
import { usePlatform } from "./PlatformProvider";

export type JourneyStatus = "loading" | "saving" | "saved" | "error" | "conflict" | "practice" | "guest";
export type CheckInLocation = { latitude: number; longitude: number; accuracy: number; timestamp?: number | string };
type Mode = "account" | "practice" | "guest" | "loading" | "unavailable";
type Snapshot = { saved: SavedState; status: JourneyStatus; error: string | null; canEdit: boolean; updatedAt: string | null };
type Draft = { state: SavedState; version: number; dirty: boolean };

function emptyState(): SavedState {
  return { ...initialState, preferences: { ...initialState.preferences }, unlockedDiscoveries: [], collectedFragments: [], userContributions: [] };
}

function normalizeState(value: SavedState, trail: TrailConfig): SavedState {
  const ids = new Set(trail.checkpoints.map((checkpoint) => checkpoint.id));
  const base = emptyState();
  return {
    ...base, ...value,
    preferences: { ...base.preferences, ...value.preferences },
    unlockedDiscoveries: Array.isArray(value.unlockedDiscoveries) ? value.unlockedDiscoveries.filter((id) => ids.has(id)) : [],
    collectedFragments: Array.isArray(value.collectedFragments) ? value.collectedFragments.filter((id) => ids.has(id)) : [],
    userContributions: Array.isArray(value.userContributions) ? value.userContributions : [],
  };
}

/** Keep server-verified arrival/completion fields authoritative. */
function editableState(server: SavedState, device: SavedState): SavedState {
  return {
    ...server,
    preferences: { ...device.preferences },
    routeSaved: device.routeSaved,
    onTrailMode: device.onTrailMode,
    reflection: device.reflection,
    collectedFragments: device.collectedFragments.filter((id) => server.unlockedDiscoveries.includes(id)),
    userContributions: [],
  };
}

class JourneyStore {
  private saved: SavedState;
  private loaded = false;
  private dirty = false;
  private version = 0;
  private revision = 0;
  private active = 0;
  private resetting = false;
  private error: string | null = null;
  private conflict: JourneyRecord | null = null;
  private updatedAt: string | null = null;
  private timer: ReturnType<typeof setTimeout> | null = null;
  private tail: Promise<unknown> = Promise.resolve();
  private abort: AbortController | null = null;
  private disposed = false;
  private listeners = new Set<() => void>();
  private snapshot: Snapshot;
  private readonly cacheKey: string | null;

  constructor(private trail: TrailConfig, private mode: Mode, ownerId?: string, sessionError?: string | null) {
    this.cacheKey = mode === "account" && ownerId ? `trailscape-account-v1:${encodeURIComponent(ownerId)}:${walkKey(trail)}` : null;
    this.saved = mode === "practice" ? normalizeState(readTrailSaved(trail), trail) : emptyState();
    this.loaded = mode === "practice" || mode === "guest";
    this.error = mode === "unavailable" ? sessionError || "The account service is unavailable. Please retry." : null;
    this.snapshot = this.makeSnapshot();
  }

  private makeSnapshot(): Snapshot {
    const status: JourneyStatus = this.mode === "loading" ? "loading" :
      this.mode === "unavailable" ? "error" : this.conflict ? "conflict" :
      this.error ? "error" : this.mode === "practice" ? "practice" :
      this.mode === "guest" ? "guest" : !this.loaded ? "loading" :
      this.active || this.dirty ? "saving" : "saved";
    return { saved: this.saved, status, error: this.error, canEdit: this.loaded && !this.resetting, updatedAt: this.updatedAt };
  }

  private notify() {
    this.snapshot = this.makeSnapshot();
    if (!this.disposed) this.listeners.forEach((listener) => listener());
  }
  subscribe = (listener: () => void) => { this.listeners.add(listener); return () => { this.listeners.delete(listener); }; };
  getSnapshot = () => this.snapshot;

  start = () => {
    this.disposed = false;
    if (this.mode === "account" && !this.loaded) void this.load();
  };
  dispose = () => {
    this.disposed = true;
    this.abort?.abort();
    this.clearTimer();
    // Account drafts have their own owner-scoped cache; practice data is never replaced.
    this.cache();
  };

  private clearTimer() { if (this.timer) clearTimeout(this.timer); this.timer = null; }
  private cache() {
    if (!this.cacheKey || !this.loaded) return;
    try { localStorage.setItem(this.cacheKey, JSON.stringify({ state: this.saved, version: this.version, dirty: this.dirty } satisfies Draft)); } catch { /* Account saving can continue when device storage is full. */ }
  }
  private readDraft(): Draft | null {
    if (!this.cacheKey) return null;
    try {
      const draft = JSON.parse(localStorage.getItem(this.cacheKey) || "null");
      if (!draft || !Number.isInteger(draft.version) || !draft.state || !draft.dirty) return null;
      return { state: normalizeState(draft.state, this.trail), version: draft.version, dirty: true };
    } catch { return null; }
  }

  private async load() {
    this.abort?.abort();
    const abort = new AbortController();
    this.abort = abort;
    this.error = null;
    this.notify();
    try {
      const record = await api<JourneyRecord>(trailPath(walkKey(this.trail)), { signal: abort.signal });
      if (this.disposed || abort.signal.aborted) return;
      const server = normalizeState(record.state, this.trail);
      const draft = this.readDraft();
      this.saved = server;
      this.version = record.version;
      this.updatedAt = record.updatedAt;
      this.loaded = true;
      if (draft) {
        this.saved = editableState(server, draft.state);
        this.dirty = true;
        if (draft.version !== record.version) {
          this.conflict = { ...record, state: server };
          this.error = "This journey changed on another device. Choose which personal changes to keep.";
        } else this.schedule();
      }
      this.cache();
      this.notify();
    } catch (cause) {
      if (abort.signal.aborted || this.disposed) return;
      this.error = errorMessage(cause);
      this.notify();
    }
  }

  setSaved: Dispatch<SetStateAction<SavedState>> = (action) => {
    if (!this.loaded || this.resetting || this.disposed) return;
    const candidate = normalizeState(typeof action === "function" ? action(this.saved) : action, this.trail);
    const next = this.mode === "account" ? editableState(this.saved, candidate) : candidate;
    if (JSON.stringify(next) === JSON.stringify(this.saved)) return;
    this.saved = next;
    this.revision += 1;
    if (this.mode === "practice") {
      try { localStorage.setItem(this.trail.storageKey, JSON.stringify(next)); this.error = null; }
      catch { this.error = "Your device couldn’t store these practice changes. Keep this page open and try again."; }
    } else if (this.mode === "account") {
      this.dirty = true;
      if (!this.conflict) this.error = null;
      this.cache();
      this.schedule();
    }
    this.notify();
  };

  private schedule() {
    this.clearTimer();
    if (this.mode !== "account" || this.conflict || this.disposed) return;
    this.timer = setTimeout(() => { this.timer = null; void this.enqueue(() => this.flush()); }, 400);
  }

  private enqueue<T>(task: () => Promise<T>): Promise<T> {
    const work = this.tail.then(task, task);
    this.tail = work.then(() => undefined, () => undefined);
    return work;
  }

  private handleError(cause: unknown) {
    if (cause instanceof ApiError && cause.status === 409 && cause.current) {
      this.conflict = { ...cause.current, state: normalizeState(cause.current.state, this.trail) };
      this.error = "This journey changed on another device. Choose which personal changes to keep.";
    } else this.error = errorMessage(cause);
    this.cache();
    this.notify();
  }

  /** All writes use this one queue, including check-ins and resets. */
  private async flush(): Promise<boolean> {
    this.clearTimer();
    if (this.conflict || !this.loaded || this.disposed) return false;
    while (this.dirty && !this.conflict && !this.disposed) {
      const revision = this.revision;
      const state = this.saved;
      this.active += 1;
      this.error = null;
      this.notify();
      try {
        const record = await api<JourneyRecord>(trailPath(walkKey(this.trail)), {
          method: "PUT", body: JSON.stringify({ version: this.version, state: { ...state, userContributions: [] } }),
        });
        const server = normalizeState(record.state, this.trail);
        this.version = record.version;
        this.updatedAt = record.updatedAt;
        this.dirty = this.revision !== revision;
        this.saved = this.dirty ? editableState(server, this.saved) : server;
        this.cache();
      } catch (cause) { this.handleError(cause); return false; }
      finally { this.active -= 1; this.notify(); }
    }
    return !this.error && !this.conflict && !this.disposed;
  }

  retry = async (): Promise<void> => {
    if (this.mode === "practice") {
      try { localStorage.setItem(this.trail.storageKey, JSON.stringify(this.saved)); this.error = null; }
      catch { this.error = "Your device still couldn’t store these practice changes."; }
      this.notify();
    } else if (this.mode === "account") {
      if (!this.loaded) await this.load();
      else if (!this.conflict) { this.error = null; await this.enqueue(() => this.flush()); }
    }
  };

  flushPending = async (): Promise<boolean> => {
    if (this.mode === "guest" || this.mode === "loading" || this.mode === "unavailable") return true;
    if (this.mode === "practice") return !this.error;
    if (!this.loaded) return true;
    if (this.disposed || this.conflict) return false;
    this.clearTimer();
    return this.enqueue(() => this.flush());
  };

  checkIn = async (checkpointId: string, location: CheckInLocation): Promise<boolean> => {
    if (this.mode !== "account" || !this.loaded || this.disposed || this.resetting) return false;
    this.clearTimer();
    return this.enqueue(async () => {
      if (!this.conflict) this.error = null;
      if (!(await this.flush()) || this.disposed) return false;
      const revision = this.revision;
      this.active += 1;
      this.error = null;
      this.notify();
      try {
        const record = await api<JourneyRecord>(`${trailPath(walkKey(this.trail))}/check-in`, {
          method: "POST", body: JSON.stringify({ checkpointId, latitude: location.latitude, longitude: location.longitude, accuracy: location.accuracy, timestamp: location.timestamp ?? Date.now() }),
        });
        const server = normalizeState(record.state, this.trail);
        this.version = record.version;
        this.updatedAt = record.updatedAt;
        this.dirty = this.revision !== revision;
        this.saved = this.dirty ? editableState(server, this.saved) : server;
        this.cache();
        if (this.dirty) this.schedule();
        return true;
      } catch (cause) { this.handleError(cause); return false; }
      finally { this.active -= 1; this.notify(); }
    });
  };

  reset = async (): Promise<boolean> => {
    if (!this.loaded || this.disposed || this.resetting) return false;
    if (this.mode !== "account") { this.setSaved(emptyState()); return true; }
    this.clearTimer();
    this.resetting = true;
    this.notify();
    return this.enqueue(async () => {
      if (this.disposed) return false;
      this.active += 1;
      this.error = null;
      this.notify();
      try {
        const record = await api<JourneyRecord>(trailPath(walkKey(this.trail)), { method: "DELETE" });
        this.saved = normalizeState(record.state, this.trail);
        this.version = record.version;
        this.updatedAt = record.updatedAt;
        this.dirty = false;
        this.conflict = null;
        this.revision += 1;
        this.cache();
        return true;
      } catch (cause) { this.handleError(cause); return false; }
      finally { this.active -= 1; this.resetting = false; this.notify(); }
    });
  };

  resolveConflict = async (choice: "cloud" | "device"): Promise<void> => {
    if (!this.conflict || this.disposed) return;
    const cloud = this.conflict;
    this.version = cloud.version;
    this.updatedAt = cloud.updatedAt;
    this.saved = choice === "cloud" ? cloud.state : editableState(cloud.state, this.saved);
    this.conflict = null;
    this.error = null;
    this.dirty = choice === "device";
    this.revision += 1;
    this.cache();
    this.notify();
    if (this.dirty) await this.enqueue(() => this.flush());
  };

  importLocalPreferences = async (): Promise<void> => {
    if (this.mode !== "account" || !this.loaded) return;
    const local = readTrailSaved(this.trail);
    this.setSaved((current) => ({ ...current, preferences: { ...local.preferences }, reflection: local.reflection }));
    if (!this.conflict) await this.enqueue(() => this.flush());
  };
}

export function useJourney(trail: TrailConfig, practice: boolean) {
  const session = usePlatform();
  const mode: Mode = practice ? "practice" : session.status === "loading" ? "loading" :
    session.status === "error" ? "unavailable" : session.user ? "account" : "guest";
  const store = useMemo(() => new JourneyStore(trail, mode, session.user?.id, session.error), [trail, mode, session.user?.id, session.error]);
  const snapshot = useSyncExternalStore(store.subscribe, store.getSnapshot, store.getSnapshot);
  useEffect(() => { store.start(); return store.dispose; }, [store]);
  return {
    ...snapshot,
    setSaved: store.setSaved,
    retry: mode === "unavailable" ? session.retry : store.retry,
    checkIn: store.checkIn,
    reset: store.reset,
    resolveConflict: store.resolveConflict,
    importLocalPreferences: store.importLocalPreferences,
    flush: store.flushPending,
  };
}
