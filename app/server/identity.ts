import type { Identity, PlatformEnv } from "./types";

// Sites dispatch supplies these headers after validating the signed-in visitor.
// The deployment must retain that trust boundary; do not expose this Worker on a
// second, unprotected workers.dev origin that accepts visitor-supplied headers.
export function sitesIdentity(request: Request, env: PlatformEnv): Identity | null {
  const id = request.headers.get("oai-authenticated-user-id")?.trim();
  const email = request.headers.get("oai-authenticated-user-email")?.trim();
  if (!id || !email || id.length > 256 || email.length > 320) return null;
  const moderatorEmail = env.MODERATOR_EMAIL?.trim().toLowerCase();
  return { id, email, isModerator: Boolean(moderatorEmail && email.toLowerCase() === moderatorEmail) };
}

export function canCreateWorlds(env:PlatformEnv, user:Identity|null) {
  if (!user) return false;
  if (user.canCreateWorlds !== undefined) return user.canCreateWorlds;
  const allow = env.WORLDLABS_CREATOR_EMAILS?.trim();
  return !allow || allow.split(",").some(email=>email.trim().toLowerCase() === user.email?.toLowerCase());
}
