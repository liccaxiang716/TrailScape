import { appPath } from "../siteLocation";
import { defaultPreferences } from "../preferences";
import { walkKey, type ActiveTrailId } from "../trailCatalog";
import { fieldSpeciesAt, type FieldSpecies } from "./fieldSpecies";
import { makeTrailPlan } from "./trailPlan";
import { walksInPark, walkById } from "./walkCatalog";

export function fieldEncounter(park: ActiveTrailId, stopId: string, speciesId: string) {
  const species = (["Birdsong", "Plants & Trees"] as const)
    .map(interest => fieldSpeciesAt(park, stopId, interest))
    .find((s): s is FieldSpecies => s?.id === speciesId);
  if (!species) return;
  const walk = walksInPark(park).find(w => w.checkpoints.some(s => s.id === stopId));
  if (!walk) return;
  const stop = makeTrailPlan(walk, defaultPreferences).moments.find(m => m.id === stopId);
  if (!stop) return;
  const placeLink = new URLSearchParams({ view: "landscape", walk: walkKey(walk), stop: stopId });
  return { park, stopId, place: stop.name, walk: walk.name, species, mapUrl: appPath() + "?" + placeLink };
}

export type FieldEncounter = NonNullable<ReturnType<typeof fieldEncounter>>;

export function encounterFromCode(code: string) {
  const [park, stop, species, ...rest] = code.split(".");
  if (rest.length || !stop || !species || (park !== "y" && park !== "j")) return;
  return fieldEncounter(park === "y" ? "yosemite" : "joshua", stop, species);
}

export function placeEntry(params: URLSearchParams) {
  if (params.get("view") !== "landscape") return;
  const walkId = params.get("walk") ?? "";
  const stopId = params.get("stop") ?? "";
  const walk = walkById(walkId);
  if (walk?.checkpoints.some(s => s.id === stopId)) return { walkId, stopId };
}
