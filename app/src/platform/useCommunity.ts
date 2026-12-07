import { useEffect, useMemo, useSyncExternalStore } from "react";
import type { NoteType } from "../data";
import { api, ApiError, errorMessage } from "./api";
import type { CommunityNote } from "./api";
import { usePlatform } from "./PlatformProvider";

export type CommunityStatus = "loading" | "ready" | "error";
export type NoteSubmission = { type: NoteType; text: string; photoDataUrl?: string };
type Page = { notes: CommunityNote[]; nextCursor: string | null };
type Snapshot = { notes: CommunityNote[]; status: CommunityStatus; error: string | null; hasMore: boolean; submitting: boolean; loadingMore: boolean };

async function photoBlob(dataUrl: string): Promise<Blob> {
  const match = /^data:(image\/(?:jpeg|png|webp));base64,([A-Za-z0-9+/=\s]+)$/.exec(dataUrl);
  if (!match) throw new ApiError(400, "invalid_photo", "Choose a JPEG, PNG, or WebP image.");
  const bytes = atob(match[2]);
  if (bytes.length > 350 * 1024) throw new ApiError(413, "photo_too_large", "Choose a photo smaller than 350 KB.");
  const buffer = new Uint8Array(bytes.length);
  for (let index = 0; index < bytes.length; index += 1) buffer[index] = bytes.charCodeAt(index);
  return new Blob([buffer], { type: match[1] });
}

class CommunityStore {
  private notes: CommunityNote[] = [];
  private status: CommunityStatus = "loading";
  private error: string | null = null;
  private cursor: string | null = null;
  private submitting = false;
  private loadingMore = false;
  private disposed = false;
  private abort: AbortController | null = null;
  private listeners = new Set<() => void>();
  private snapshot: Snapshot;
  private pendingSubmission: { fingerprint: string; idempotencyKey: string; mediaId?: string } | null = null;
  private endpoint: string | null;

  constructor(trailId: string, checkpointId: string | null, private signedIn: boolean) {
    this.endpoint = checkpointId === null ? null : `/api/trails/${encodeURIComponent(trailId)}/checkpoints/${encodeURIComponent(checkpointId)}/notes`;
    if (!this.endpoint) this.status = "ready";
    this.snapshot = this.makeSnapshot();
  }
  private makeSnapshot(): Snapshot {
    return { notes: this.notes, status: this.status, error: this.error, hasMore: this.cursor !== null, submitting: this.submitting, loadingMore: this.loadingMore };
  }
  private notify() { this.snapshot = this.makeSnapshot(); if (!this.disposed) this.listeners.forEach((listener) => listener()); }
  subscribe = (listener: () => void) => { this.listeners.add(listener); return () => { this.listeners.delete(listener); }; };
  getSnapshot = () => this.snapshot;
  start = () => { this.disposed = false; void this.refresh(); };
  dispose = () => { this.disposed = true; this.abort?.abort(); };

  refresh = async (): Promise<void> => {
    if (!this.endpoint) return;
    this.abort?.abort();
    const abort = new AbortController();
    this.abort = abort;
    this.status = "loading";
    this.loadingMore = false;
    this.error = null;
    this.notify();
    try {
      const page = await api<Page>(`${this.endpoint}?limit=20`, { signal: abort.signal });
      if (abort.signal.aborted || this.disposed) return;
      this.notes = page.notes;
      this.cursor = page.nextCursor || null;
      this.status = "ready";
    } catch (cause) {
      if (abort.signal.aborted || this.disposed) return;
      this.error = errorMessage(cause);
      this.status = "error";
    }
    this.notify();
  };

  loadMore = async (): Promise<void> => {
    if (!this.cursor || this.loadingMore || this.status === "loading" || this.disposed) return;
    const abort = this.abort || new AbortController();
    this.abort = abort;
    this.loadingMore = true;
    this.error = null;
    this.notify();
    try {
      const page = await api<Page>(`${this.endpoint}?limit=20&cursor=${encodeURIComponent(this.cursor)}`, { signal: abort.signal });
      if (abort.signal.aborted || this.disposed) return;
      const ids = new Set(this.notes.map((note) => note.id));
      this.notes = [...this.notes, ...page.notes.filter((note) => !ids.has(note.id))];
      this.cursor = page.nextCursor || null;
      this.status = "ready";
    } catch (cause) {
      if (abort.signal.aborted || this.disposed) return;
      this.error = errorMessage(cause);
      this.status = "error";
    } finally { this.loadingMore = false; this.notify(); }
  };

  submit = async (submission: NoteSubmission): Promise<CommunityNote> => {
    if (!this.endpoint) throw new ApiError(400, "checkpoint_required", "Open a trail stop before publishing a note.");
    if (!this.signedIn) throw new ApiError(401, "sign_in_required", "Sign in to publish a community note.");
    if (this.submitting) throw new ApiError(409, "submission_in_progress", "Your note is already being published.");
    const text = submission.text.trim();
    if (!text) throw new ApiError(400, "empty_note", "Write a few words before publishing your note.");
    const fingerprint = JSON.stringify({ ...submission, text });
    if (this.pendingSubmission?.fingerprint !== fingerprint) {
      this.pendingSubmission = { fingerprint, idempotencyKey: crypto.randomUUID() };
    }
    const pending = this.pendingSubmission;
    this.submitting = true;
    this.error = null;
    this.notify();
    try {
      if (submission.photoDataUrl && !pending.mediaId) {
        const blob = await photoBlob(submission.photoDataUrl);
        const media = await api<{ mediaId: string }>("/api/media", { method: "POST", headers: { "Content-Type": blob.type }, body: blob });
        pending.mediaId = media.mediaId;
      }
      const result = await api<{ note: CommunityNote }>(this.endpoint, {
        method: "POST", body: JSON.stringify({ idempotencyKey: pending.idempotencyKey, type: submission.type, text, ...(pending.mediaId ? { mediaId: pending.mediaId } : {}) }),
      });
      this.notes = [result.note, ...this.notes.filter((note) => note.id !== result.note.id)];
      this.status = "ready";
      this.pendingSubmission = null;
      return result.note;
    } catch (cause) {
      this.error = errorMessage(cause);
      // Keep the same idempotency key when a response is lost and the user retries.
      throw cause;
    } finally { this.submitting = false; this.notify(); }
  };

  remove = async (id: string): Promise<boolean> => {
    this.error = null;
    try {
      await api(`/api/notes/${encodeURIComponent(id)}`, { method: "DELETE" });
      this.notes = this.notes.filter((note) => note.id !== id);
      this.notify();
      return true;
    } catch (cause) { this.error = errorMessage(cause); this.notify(); return false; }
  };

  report = async (id: string, reason: string): Promise<boolean> => {
    this.error = null;
    try {
      await api(`/api/notes/${encodeURIComponent(id)}/report`, { method: "POST", body: JSON.stringify({ reason: reason.trim() }) });
      this.notify();
      return true;
    } catch (cause) { this.error = errorMessage(cause); this.notify(); return false; }
  };
}

export function useCommunity(trailId: string, checkpointId: string | null) {
  const { user } = usePlatform();
  const store = useMemo(() => new CommunityStore(trailId, checkpointId, Boolean(user)), [trailId, checkpointId, user?.id]);
  const snapshot = useSyncExternalStore(store.subscribe, store.getSnapshot, store.getSnapshot);
  useEffect(() => { store.start(); return store.dispose; }, [store]);
  return { ...snapshot, refresh: store.refresh, loadMore: store.loadMore, submit: store.submit, remove: store.remove, report: store.report };
}
