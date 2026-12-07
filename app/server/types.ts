export interface D1Result<T = Record<string, unknown>> {
  results: T[];
  success: boolean;
  meta: { changes?: number; [key: string]: unknown };
}

export interface D1Statement {
  bind(...values: unknown[]): D1Statement;
  first<T = Record<string, unknown>>(column?: string): Promise<T | null>;
  all<T = Record<string, unknown>>(): Promise<D1Result<T>>;
  run<T = Record<string, unknown>>(): Promise<D1Result<T>>;
}

export interface D1Binding {
  prepare(sql: string): D1Statement;
  // D1 executes a batch as a transaction, rolling all statements back on error.
  batch<T = Record<string, unknown>>(statements: D1Statement[]): Promise<D1Result<T>[]>;
}

export interface R2ObjectBody {
  body: ReadableStream<Uint8Array>;
  size: number;
  httpEtag?: string;
}

export interface R2Binding {
  put(key: string, body: ArrayBuffer | Uint8Array | ReadableStream<Uint8Array>, options?: { httpMetadata?: { contentType: string } }): Promise<unknown>;
  get(key: string): Promise<R2ObjectBody | null>;
  delete(key: string): Promise<void>;
}

export interface PlatformEnv {
  DB?: D1Binding;
  BUCKET?: R2Binding;
  MODERATOR_EMAIL?: string;
  WORLDLABS_API_KEY?: string;
  WORLDLABS_CREATOR_EMAILS?: string;
}

export interface Identity {
  id: string;
  email: string | null;
  isModerator: boolean;
  canCreateWorlds?: boolean;
}

export interface JourneyState {
  preferences: import("../src/preferences").Preferences;
  routeSaved: boolean;
  onTrailMode: boolean;
  unlockedDiscoveries: string[];
  collectedFragments: string[];
  userContributions: never[];
  reflection: string;
  routeFinished: boolean;
}

export interface JourneySnapshot {
  state: JourneyState;
  version: number;
  updatedAt: string | null;
}
