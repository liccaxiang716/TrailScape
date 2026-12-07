import type { ActiveTrailId } from "../trailCatalog";

const birdSounds = "Cornell Lab · Bird sounds";
const plants = "National Park Service · Plant guide";
const species = {
  "stellers-jay": {
    name: "Steller’s jay", sourceTitle: birdSounds,
    sourceUrl: "https://www.allaboutbirds.org/guide/stellers_jay/sounds",
  },
  "acorn-woodpecker": {
    name: "Acorn woodpecker", sourceTitle: birdSounds,
    sourceUrl: "https://www.allaboutbirds.org/guide/Acorn_Woodpecker/sounds",
  },
  "american-dipper": {
    name: "American dipper", sourceTitle: birdSounds,
    sourceUrl: "https://www.allaboutbirds.org/guide/american_dipper/sounds",
  },
  "gambels-quail": {
    name: "Gambel’s quail", sourceTitle: "Texas A&M · Quail calls",
    sourceUrl: "https://education.nri.tamu.edu/wildlife/the-sounds-a-quail-makes/",
  },
  "cactus-wren": {
    name: "Cactus wren", sourceTitle: birdSounds,
    sourceUrl: "https://www.allaboutbirds.org/guide/cactus_wren/sounds",
  },
  "california-black-oak": {
    name: "California black oak", sourceTitle: plants,
    sourceUrl: "https://www.nps.gov/yose/learn/historyculture/blackoakstewards.htm",
  },
  "ponderosa-pine": {
    name: "Ponderosa pine", sourceTitle: plants,
    sourceUrl: "https://www.nps.gov/articles/000/ponderosa-pine.htm",
  },
  "white-alder": {
    name: "White alder", sourceTitle: plants,
    sourceUrl: "https://www.nps.gov/articles/white-alder.htm",
  },
  "joshua-tree": {
    name: "Joshua tree", sourceTitle: plants,
    sourceUrl: "https://www.nps.gov/jotr/learn/nature/jtrees.htm",
  },
  "mojave-yucca": {
    name: "Mojave yucca", sourceTitle: plants,
    sourceUrl: "https://www.nps.gov/places/yucca-clump.htm",
  },
  "california-fan-palm": {
    name: "California fan palm", sourceTitle: plants,
    sourceUrl: "https://www.nps.gov/jotr/learn/nature/oases.htm",
  },
  "catclaw-acacia": {
    name: "Catclaw acacia", sourceTitle: plants,
    sourceUrl: "https://www.nps.gov/moca/learn/nature/trees-and-shrubs.htm",
  },
};

export type FieldSpecies = {
  id: keyof typeof species;
  name: string;
  cue: string;
  sourceTitle: string;
  sourceUrl: string;
};

type FieldMark = Pick<FieldSpecies, "id" | "cue">;
type StopMarks = { Birdsong?: FieldMark; "Plants & Trees"?: FieldMark };

// Species are candidates for the habitat beside a mapped trail, independent of travel direction.
// Yosemite Valley occurrence: https://www.nps.gov/yose/planyourvisit/birdwatching.htm
// https://www.nps.gov/yose/learn/nature/plants.htm
// White alder around Mirror Lake: Yosemite Nature Notes, vol. 26, no. 1, p. 12.
// Joshua Tree bird habitats: https://www.nps.gov/jotr/planyourvisit/birding.htm
// Local flora: NPS trail guides for Barker Dam, Skull Rock, and Cottonwood Spring / Mastodon Peak.
const fieldMarks: Record<ActiveTrailId, Record<string, StopMarks>> = {
  yosemite: {
    meadow: {
      Birdsong: { id: "acorn-woodpecker", cue: "At the forest edge, listen for a squeaky “waka-waka” from the oaks." },
      "Plants & Trees": { id: "california-black-oak", cue: "Scan the forest edge for a broad crown and dark, deeply ridged bark." },
    },
    wildlife: {
      Birdsong: { id: "stellers-jay", cue: "From the boardwalk, listen for a rough “shook-shook” in the canopy." },
      "Plants & Trees": { id: "ponderosa-pine", cue: "From the boardwalk, look for cinnamon-colored plates on older trunks." },
    },
    granite: {
      Birdsong: { id: "american-dipper", cue: "When the creek is running, listen for a burbling song above the water." },
    },
    "valley-junction": {
      "Plants & Trees": { id: "ponderosa-pine", cue: "At the junction, look up for tufts of long needles, then down for cinnamon bark." },
    },
    "canyon-road": {
      Birdsong: { id: "stellers-jay", cue: "Under the canopy, listen for a raspy call repeated several times." },
      "Plants & Trees": { id: "california-black-oak", cue: "Beside the road, look for a spreading crown with deeply lobed leaves in season." },
    },
    "mirror-view": {
      Birdsong: { id: "stellers-jay", cue: "Face the woods at the lake edge and listen for the jay’s repeated rasp." },
      "Plants & Trees": { id: "white-alder", cue: "Scan the shoreline branches for tiny brown cones among the toothed leaves." },
    },
  },
  joshua: {
    dam: {
      Birdsong: { id: "gambels-quail", cue: "Listen across the basin for a call in three or four notes." },
    },
    desert: {
      Birdsong: { id: "cactus-wren", cue: "Listen among the yuccas for a scratchy chattering song that gathers volume." },
      "Plants & Trees": { id: "joshua-tree", cue: "Trace a forked branch to the starburst of short leaves at its tip." },
    },
    return: {
      "Plants & Trees": { id: "mojave-yucca", cue: "Among the boulders, look for low clumps of long, pointed leaves." },
    },
    "cottonwood-oasis": {
      Birdsong: { id: "gambels-quail", cue: "Listen at the edge of the oasis for three or four notes from the scrub." },
      "Plants & Trees": { id: "california-fan-palm", cue: "Look up at the pleated fronds, then down the trunk for a skirt of dry fans." },
    },
    "lost-palms-junction": {
      "Plants & Trees": { id: "catclaw-acacia", cue: "From the fork, look for a shrub with tiny leaflets and short, hooked thorns." },
    },
    "lower-approach": {
      "Plants & Trees": { id: "mojave-yucca", cue: "Look along the lower slope for spiky rosettes growing together in clumps." },
    },
    "north-side-scrub": {
      Birdsong: { id: "cactus-wren", cue: "Listen over the wash for a raspy series of notes, a pause, then another burst." },
      "Plants & Trees": { id: "catclaw-acacia", cue: "Scan the wash for fine, feathery leaves on shrubs with hooked thorns." },
    },
  },
};

export function fieldSpeciesAt(park: ActiveTrailId, stopId: string, interest: string): FieldSpecies | undefined {
  if (interest !== "Birdsong" && interest !== "Plants & Trees") return;
  const mark = fieldMarks[park][stopId]?.[interest];
  if (mark) return { ...species[mark.id], ...mark };
}

