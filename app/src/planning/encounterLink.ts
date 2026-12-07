import { HOSTED_ORIGIN, isPagesClient, PAGES_URL } from "../siteLocation";
import type { ActiveTrailId } from "../trailCatalog";
import type { FieldSpecies } from "./fieldSpecies";

// The printed code must keep working when the sheet is saved to a file or printed from a preview.
export function encounterUrl(park: ActiveTrailId, stopId: string, speciesId: FieldSpecies["id"]) {
  const link = new URL(isPagesClient() ? PAGES_URL : HOSTED_ORIGIN);
  link.searchParams.set("e", [park === "yosemite" ? "y" : "j", stopId, speciesId].join("."));
  return link.href;
}
