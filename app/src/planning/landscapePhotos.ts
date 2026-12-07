import type { TerrainKind } from "../data";

type LandscapePhoto = {
  path: string;
  alt: string;
  place: string;
  credit: string;
  url: string;
  license?: { label: string; url: string };
};

export const landscapePhotos: Record<TerrainKind, LandscapePhoto> = {
  yosemite: {
    path: "/atlas/yosemite-landscape.webp",
    alt: "Granite walls rise above the forested floor of Yosemite Valley.",
    place: "Tunnel View",
    credit: "NPS / Cindy Jacoby",
    url: "https://www.nps.gov/yose/index.htm",
  },
  joshua: {
    path: "/atlas/joshua-landscape.webp",
    alt: "Rounded desert boulders surround the basin at Barker Dam.",
    place: "Barker Dam",
    credit: "NPS / Hannah Schwalbe",
    url: "https://www.nps.gov/jotr/planyourvisit/barker-dam-trail.htm",
  },
  zion: {
    path: "/atlas/intro-zion.webp",
    alt: "Hikers look out across layers of sandstone from the Canyon Overlook Trail.",
    place: "Canyon Overlook",
    credit: "National Park Service",
    url: "https://npgallery.nps.gov/AssetDetail/a00a56e0-b0d7-4d44-b9da-138bdbe3564b",
  },
  acadia: {
    path: "/atlas/intro-acadia.webp",
    alt: "Atlantic waves break against the sunlit rock face at Otter Cliff.",
    place: "Otter Cliff",
    credit: "NPS / Matthew Lambert",
    url: "https://commons.wikimedia.org/wiki/File:Acadia_National_Park,_Otter_Cliff.jpg",
  },
  rainier: {
    path: "/atlas/intro-rainier.webp",
    alt: "Mount Rainier is reflected in a mountain lake in the Tatoosh Range.",
    place: "Tatoosh Range",
    credit: "National Park Service",
    url: "https://commons.wikimedia.org/wiki/File:Mount_Rainier_and_lake_reflection.jpg",
  },
  minnewaska: {
    path: "/atlas/intro-minnewaska.webp",
    alt: "Steep cliffs and autumn woods border Lake Minnewaska.",
    place: "Lake Minnewaska",
    credit: "Juliancolton · resized",
    url: "https://commons.wikimedia.org/wiki/File:Lake_Minnewaska_from_cliffs.jpg",
    license: { label: "CC BY-SA 4.0", url: "https://creativecommons.org/licenses/by-sa/4.0/" },
  },
  grand: {
    path: "/atlas/intro-grand.webp",
    alt: "From the Mather Point overlook, visitors look across sunlit terraces of red rock.",
    place: "Mather Point",
    credit: "NPS / Michael Quinn",
    url: "https://commons.wikimedia.org/wiki/File:View_from_Mather_Point.jpg",
  },
};
