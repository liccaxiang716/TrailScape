export type PlacePhoto = {
  src: string;
  alt: string;
  caption: string;
  credit: string;
  sourceUrl: string;
  license?: string;
  licenseUrl?: string;
};

// Photographs are associated with a documented feature or viewpoint on this walk.
// The source records identify the photographer, place, and any historic date.
const vernalBridge: PlacePhoto = {
  src: "/place-photos/old-vernal-bridge.webp",
  alt: "An early wooden footbridge spans the rocky Merced River in a black-and-white photograph.",
  caption: "An earlier bridge on the Vernal Fall trail. Yosemite park archive.",
  credit: "NPS / Carl Parcher Russell",
  sourceUrl: "https://npgallery.nps.gov/AssetDetail/608ba0845abd46b58b3d27585286f933",
};

const photos: Record<string, Record<string, PlacePhoto>> = {
  yosemite: {
    meadow: {
      src: "/place-photos/western-approach.webp",
      alt: "Tall conifers frame Yosemite Falls at the far end of the western approach.",
      caption: "Yosemite Falls between the trees on the western approach.",
      credit: "Juhibhan · detail",
      sourceUrl: "https://commons.wikimedia.org/wiki/File:Yoesmitejbh6.jpg",
      license: "CC BY-SA 4.0",
      licenseUrl: "https://creativecommons.org/licenses/by-sa/4.0/",
    },
    river: {
      src: "/place-photos/lower-fall.webp",
      alt: "A white curtain of water drops between granite walls into the rocky creek below.",
      caption: "Lower Yosemite Fall at the viewing area.",
      credit: "NPS / C. Jacoby",
      sourceUrl: "https://www.nps.gov/places/000/yosemite-falls.htm",
    },
  },
  "yosemite-vernal-footbridge": { footbridge: vernalBridge },
  "yosemite-vernal-fall": {
    footbridge: vernalBridge,
    "granite-stairs": {
      src: "/place-photos/vernal-fall.webp",
      alt: "Vernal Fall spills over a sheer ledge into the rocky Merced River.",
      caption: "Vernal Fall, seen from below the lip.",
      credit: "NPS / Cindy Jacoby",
      sourceUrl: "https://www.nps.gov/yose/planyourvisit/waterfalls.htm",
    },
  },
  "yosemite-mirror-lake": {
    "mirror-view": {
      src: "/place-photos/mirror-lake-1935.webp",
      alt: "A black-and-white photograph of still water and the wooded shoreline at Mirror Lake.",
      caption: "Across Mirror Lake in August 1935.",
      credit: "NPS / Ralph H. Anderson",
      sourceUrl: "https://npgallery.nps.gov/AssetDetail/c65b7c8d65454184aed17bf6ba4f77e6",
    },
  },
  joshua: {
    boulders: {
      src: "/place-photos/barker-passage.webp",
      alt: "Three hikers follow the sandy Barker Dam trail between walls of rounded granite.",
      caption: "Through the boulders of the Barker Dam Trail.",
      credit: "NPS / Kelsey Graczyk",
      sourceUrl: "https://www.nps.gov/thingstodo/hike-barker-dam-trail.htm",
    },
    dam: {
      src: "/place-photos/barker-basin.webp",
      alt: "Sunset catches the granite rim of the Barker Dam basin, with water among the rocks.",
      caption: "Evening light on the basin at Barker Dam.",
      credit: "NPS / Hannah Schwalbe",
      sourceUrl: "https://www.nps.gov/jotr/learn/nature/barker-dam-loop.htm",
    },
    return: {
      src: "/place-photos/barker-pinyon.webp",
      alt: "A single-leaf pinyon grows between granite boulders beside the Barker Dam Trail.",
      caption: "A single-leaf pinyon on the approach to the loop.",
      credit: "NPS / Robb Hannawacker",
      sourceUrl: "https://commons.wikimedia.org/wiki/File:Single-leaf_pine_(Pinus_monophylla);_Barker_Dam_Trail.jpg",
    },
  },
  "joshua-mastodon-peak": {
    "cottonwood-oasis": {
      src: "/place-photos/cottonwood-spring.webp",
      alt: "Fan palms at Cottonwood Spring stand beneath a star-filled sky.",
      caption: "Cottonwood Spring under a new moon.",
      credit: "NPS / Hannah Schwalbe",
      sourceUrl: "https://www.nps.gov/jotr/learn/nature/cottonwood-spring-and-mastodon-peak-loop.htm",
    },
  },
  "joshua-ryan-mountain": {
    "ryan-summit": {
      src: "/place-photos/ryan-summit.webp",
      alt: "A hiker on Ryan Mountain’s summit looks out over distant desert ranges.",
      caption: "The desert opens out at Ryan Mountain’s summit.",
      credit: "NPS / Alison Taggart-Barone",
      sourceUrl: "https://www.nps.gov/thingstodo/hike-ryan-mountain.htm",
    },
  },
  "joshua-skull-rock": {
    "skull-rock-view": {
      src: "/place-photos/skull-rock.webp",
      alt: "Two deep hollows give Skull Rock the outline of a face in the warm evening light.",
      caption: "Skull Rock in the late light.",
      credit: "NPS / Robb Hannawacker",
      sourceUrl: "https://www.nps.gov/places/geology-skull-rock.htm",
    },
  },
};

export function getPlacePhoto(walkKey: string, stopId: string): PlacePhoto | undefined {
  return photos[walkKey]?.[stopId];
}

// An optional view elsewhere on the same named trail when the stop only has aerial coverage.
export function getTrailReferencePhoto(walk: string): PlacePhoto | undefined {
  const collection = photos[walk];
  return collection && Object.values(collection)[0];
}
