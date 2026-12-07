import type { FieldSpecies } from "./fieldSpecies";

export type SpeciesMedia = {
  kind: "audio" | "image";
  src: string;
  label: string;
  description: string;
  credit: string;
  sourceUrl: string;
  license: string;
  licenseUrl: string;
};

const publicDomain = { license: "Public domain", licenseUrl: "https://creativecommons.org/publicdomain/mark/1.0/" };
const ccZero = { license: "CC0", licenseUrl: "https://creativecommons.org/publicdomain/zero/1.0/" };
const shareAlike = { license: "CC BY-SA 3.0", licenseUrl: "https://creativecommons.org/licenses/by-sa/3.0/" };

// Each bird has a field recording. The seven botanical studies are species-identified photographs.
// Crops and audio excerpts retain the source license. The credits distinguish recording locations from trail stops.
export const speciesMedia: Record<FieldSpecies["id"], SpeciesMedia> = {
  "stellers-jay": {
    kind: "audio", src: "/encounters/stellers-jay.mp3", label: "Hear the calls",
    description: "Several jays call from trees beside a creek. Listen for the quick change from a rising note to a rasp.",
    credit: "Jonathon Jongsma · Santa Clara, CA · edited excerpt, XC110261",
    sourceUrl: "https://commons.wikimedia.org/wiki/File:Cyanocitta_stelleri_-_Steller%27s_Jay_-_XC110261.ogg", ...shareAlike,
  },
  "acorn-woodpecker": {
    kind: "audio", src: "/encounters/acorn-woodpecker.mp3", label: "Hear the calls",
    description: "Two agitated woodpeckers trade sharp, squeaky calls. Listen for the brief gaps between bursts.",
    credit: "Jonathon Jongsma · Santa Clara, CA · edited excerpt, XC110258",
    sourceUrl: "https://commons.wikimedia.org/wiki/File:Melanerpes_formicivorus_-_Acorn_Woodpecker_-_XC110258.ogg", ...shareAlike,
  },
  "american-dipper": {
    kind: "audio", src: "/encounters/american-dipper.mp3", label: "Hear the song",
    description: "A dipper sings beside the Firehole River. Listen for bright, changing notes above the river and the lower calls of geese.",
    credit: "Jennifer Jerrett / NPS & MSU Acoustic Atlas · Yellowstone · edited excerpt",
    sourceUrl: "https://www.nps.gov/yell/learn/photosmultimedia/sounds-dipper.htm",
    license: "Public domain", licenseUrl: "https://www.nps.gov/yell/learn/photosmultimedia/soundlibrary.htm",
  },
  "gambels-quail": {
    kind: "audio", src: "/encounters/gambels-quail.mp3", label: "Hear the call",
    description: "A quail whistles a short phrase. Listen for the longer note and the clipped notes beside it.",
    credit: "gsexauer / iNaturalist · Water Ranch Lake, AZ · edited excerpt",
    sourceUrl: "https://www.inaturalist.org/observations/97011702", ...ccZero,
  },
  "cactus-wren": {
    kind: "audio", src: "/encounters/cactus-wren.mp3", label: "Hear the song",
    description: "One scratchy, pulsing phrase carries across the scrub. Listen through the pause for the next burst.",
    credit: "Annie Evankow / iNaturalist · Saguaro National Park · edited excerpt",
    sourceUrl: "https://www.inaturalist.org/observations/107803298",
    license: "CC BY 4.0", licenseUrl: "https://creativecommons.org/licenses/by/4.0/",
  },
  "california-black-oak": {
    kind: "image", src: "/encounters/california-black-oak.webp", label: "See the bark",
    description: "A deeply lobed green leaf rests against thick ridges and dark furrows in mature black oak bark.",
    credit: "Splarka / Wikimedia Commons · resized",
    sourceUrl: "https://commons.wikimedia.org/wiki/File:Quercus_kelloggii_(bark_leaf).jpg", ...publicDomain,
  },
  "ponderosa-pine": {
    kind: "image", src: "/encounters/ponderosa-pine.webp", label: "See the bark",
    description: "Warm brown plates fit together like puzzle pieces, with narrow dark cracks between them.",
    credit: "Elisa Stamm / USDA Forest Service · cropped",
    sourceUrl: "https://commons.wikimedia.org/wiki/File:Ponderosa_pine_bark_(51811729362).jpg", ...publicDomain,
  },
  "white-alder": {
    kind: "image", src: "/encounters/white-alder.webp", label: "See the bark",
    description: "Smooth, pale gray bark carries small dark marks and mottled patches across the trunk.",
    credit: "Steve Woodward / iNaturalist · Carmichael, CA · cropped",
    sourceUrl: "https://www.inaturalist.org/photos/107542047", ...ccZero,
  },
  "joshua-tree": {
    kind: "image", src: "/encounters/joshua-tree.webp", label: "See the bark",
    description: "Deep vertical grooves break the brown outer surface into long strips on an older Joshua tree.",
    credit: "Peri Sasnett / Joshua Tree National Park · cropped",
    sourceUrl: "https://commons.wikimedia.org/wiki/File:Joshua_tree_bark_(50714452368).jpg", ...publicDomain,
  },
  "mojave-yucca": {
    kind: "image", src: "/encounters/mojave-yucca.webp", label: "See the leaves",
    description: "Rigid, sword-shaped leaves taper to long points against the sky. Follow the outline of a single blade.",
    credit: "Alessandra Puig-Santana / Joshua Tree National Park · resized",
    sourceUrl: "https://commons.wikimedia.org/wiki/File:Mojave_Yucca_(51309621228).jpg", ...publicDomain,
  },
  "california-fan-palm": {
    kind: "image", src: "/encounters/california-fan-palm.webp", label: "See the trunk",
    description: "Fine vertical grooves run down a gray fan palm trunk. Compare their spacing across the frame.",
    credit: "Steve L. Martin / Wikimedia Commons · cropped",
    sourceUrl: "https://commons.wikimedia.org/wiki/File:Washingtonia_filifera_trunk_(SLiM).jpg",
    license: "CC BY 2.0", licenseUrl: "https://creativecommons.org/licenses/by/2.0/",
  },
  "catclaw-acacia": {
    kind: "image", src: "/encounters/catclaw-acacia.webp", label: "See the thorns",
    description: "A short thorn curves back toward the twig beside rows of small, rounded leaflets.",
    credit: "Stan Shebs / Wikimedia Commons · resized",
    sourceUrl: "https://commons.wikimedia.org/wiki/File:Acacia_greggii_thorns.jpg", ...shareAlike,
  },
};
