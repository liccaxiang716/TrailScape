import { assetUrl } from "../siteLocation";
import type { FieldSpecies } from "./fieldSpecies";
import { speciesMedia } from "./speciesMedia";

type SpeciesId = FieldSpecies["id"];
type SavedPlace = { url: string; label: string; cue: string };
type SavedStudy = { name: string; places: SavedPlace[]; data: string };
export type OfflineStudies = Map<SpeciesId, SavedStudy>;

function selectedStudies(sheet: HTMLElement) {
  const studies: OfflineStudies = new Map();
  for (const cue of sheet.querySelectorAll<HTMLElement>(".paper-species-cue")) {
    const id = cue.querySelector("[data-species]")?.getAttribute("data-species") as SpeciesId | null;
    const anchor = cue.querySelector<HTMLAnchorElement>(".paper-species-name");
    if (!id || !Object.hasOwn(speciesMedia, id) || !anchor?.textContent) continue;
    const row = cue.closest<HTMLLIElement>("li[data-field-stop]");
    const number = row?.getAttribute("value");
    const location = (row?.querySelector(".paper-site-name") ?? row?.querySelector(".paper-stop-body > strong"))?.textContent;
    const place = { url: anchor.href, label: [number && "Stop " + number, location].filter(Boolean).join(" · "),
      cue: cue.querySelector("p")?.textContent ?? "" };
    const existing = studies.get(id);
    if (existing) existing.places.push(place);
    else studies.set(id, { name: anchor.textContent, places: [place], data: "" });
  }
  return studies;
}

const maxAssetBytes = 1024 * 1024;

export async function downloadStudies(sheet: HTMLElement, signal: AbortSignal) {
  const studies = selectedStudies(sheet);
  // Each source is a bundled reference asset. A failed download keeps its online link.
  await Promise.all([...studies].map(async ([id, study]) => {
    const media = speciesMedia[id];
    try {
      const res = await fetch(assetUrl(media.src), { signal });
      const type = media.kind === "audio" ? "audio/mpeg" : "image/webp";
      if (!res.ok || res.headers.get("content-type")?.split(";")[0] !== type ||
          Number(res.headers.get("content-length")) > maxAssetBytes) return;
      const bytes = new Uint8Array(await res.arrayBuffer());
      if (!bytes.length || bytes.length > maxAssetBytes) return;
      let binary = "";
      for (let start = 0; start < bytes.length; start += 8192) {
        binary += String.fromCharCode(...bytes.subarray(start, start + 8192));
      }
      study.data = `data:${type};base64,${btoa(binary)}`;
    } catch { /* The map can still be taken offline without this study. */ }
  }));
  return studies;
}

export function addOfflineStudies(doc: Document, sheet: HTMLElement, studies: OfflineStudies) {
  const roster = doc.createElement("section");
  roster.className = "paper-screen-only paper-offline-studies";
  sheet.id = "folded-map";
  for (const [id, study] of studies) {
    if (!study.data) continue;
    const media = speciesMedia[id];
    const card = doc.createElement("article");
    card.id = "study-" + id;
    // Several stops can share a recording. Each local link still opens its own place and cue.
    for (const [index, place] of study.places.entries()) {
      const context = doc.createElement("div");
      context.className = "paper-local-place";
      context.id = card.id + "-stop-" + (index + 1);
      const location = doc.createElement("strong");
      location.textContent = place.label;
      const cue = doc.createElement("p");
      cue.textContent = place.cue;
      context.append(location, cue);
      card.append(context);
      for (const link of sheet.querySelectorAll("a[href]")) {
        if (link.getAttribute("href") === place.url) link.setAttribute("href", "#" + context.id);
      }
    }
    const heading = doc.createElement("h2");
    heading.textContent = study.name;
    const caption = doc.createElement("p");
    caption.textContent = media.description;
    const back = doc.createElement("a");
    back.className = "paper-back-to-map";
    back.href = "#folded-map";
    back.textContent = "Back to my guide";

    if (media.kind === "audio") {
      const audio = doc.createElement("audio");
      audio.controls = true;
      audio.preload = "none";
      audio.src = study.data;
      audio.setAttribute("aria-label", study.name + " field recording");
      card.append(back, heading, audio, caption);
    } else {
      const photo = doc.createElement("img");
      photo.alt = media.description;
      photo.src = study.data;
      card.append(back, heading, photo, caption);
    }
    const credit = doc.createElement("small");
    const source = doc.createElement("a");
    source.href = media.sourceUrl;
    source.textContent = media.credit;
    const license = doc.createElement("a");
    license.href = media.licenseUrl;
    license.textContent = media.license;
    credit.append(source, " · ", license);
    card.append(credit);
    roster.append(card);
  }
  if (roster.children.length) doc.body.append(roster);
}
