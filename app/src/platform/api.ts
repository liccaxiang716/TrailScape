import type { PeerNote, SavedState } from "../data";
import { apiFetch } from "./pagesAuth";
export { apiFetch, apiUrl } from "./pagesAuth";

export type PlatformUser = {
  id: string;
  displayName: string;
  isModerator: boolean;
};

export type JourneyRecord = {
  state: SavedState;
  version: number;
  updatedAt: string | null;
};

export type CommunityNote = PeerNote & { isMine: boolean };

export class ApiError extends Error {
  readonly status: number;
  readonly code: string;
  readonly current?: JourneyRecord;
  constructor(status: number, code: string, message: string, current?: JourneyRecord) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.code = code;
    this.current = current;
  }
}

export async function api<T>(path: string, options: RequestInit = {}): Promise<T> {
  const headers = new Headers(options.headers);
  headers.set("Accept", "application/json");
  if (typeof options.body === "string" && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }
  let response: Response;
  try {
    response = await apiFetch(path, { ...options, headers });
  } catch (error) {
    if (error instanceof DOMException && error.name === "AbortError") throw error;
    throw new ApiError(0, "network_error", "We couldn’t reach TrailScape. Your changes haven’t been saved to your account.");
  }
  const contentType = response.headers.get("content-type") || "";
  let body: any = null;
  if (contentType.includes("application/json")) {
    try { body = await response.json(); } catch { /* Handled below. */ }
  }
  if (!response.ok) {
    const detail = body?.error;
    throw new ApiError(
      response.status,
      typeof detail?.code === "string" ? detail.code : "request_failed",
      typeof detail?.message === "string" ? detail.message :
        response.status === 401 ? "Sign in to continue with your account." :
        response.status === 403 ? "Your account can’t perform this action." :
        "TrailScape couldn’t complete this request. Please try again.",
      body?.current,
    );
  }
  if (response.status === 204) return undefined as T;
  if (!body || !contentType.includes("application/json")) {
    throw new ApiError(response.status, "service_unavailable", "The account service isn’t available here. Your changes haven’t been saved to your account.");
  }
  return body as T;
}

export function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : "Something went wrong. Please try again.";
}

export function trailPath(trailId: string) {
  return `/api/journeys/${encodeURIComponent(trailId)}`;
}
