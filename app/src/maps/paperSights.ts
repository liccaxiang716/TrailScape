import type { PaperSightKind } from "../components/PaperSightArt";

export type PaperSight = {
  stop: string;
  kind: PaperSightKind;
  caption: string;
};

/** Each key is a mapped viewing stop. Fall portraits belong at the footbridges.
 * NPS: nps.gov/yose/planyourvisit/lowerfalltrail.htm and vernalnevadatrail.htm
 * nps.gov/thingstodo/hike-barker-dam-trail.htm and nps.gov/places/geology-skull-rock.htm
 */
export const paperSights: Record<string, PaperSight[]> = {
  yosemite: [
    { stop: "river", kind: "waterfall", caption: "Lower Yosemite Fall" },
    { stop: "wildlife", kind: "woodland", caption: "Valley woodland" },
  ],
  "yosemite-vernal-footbridge": [
    { stop: "footbridge", kind: "waterfall", caption: "Vernal Fall" },
  ],
  "yosemite-vernal-fall": [
    { stop: "footbridge", kind: "waterfall", caption: "Vernal Fall" },
  ],
  "yosemite-mirror-lake": [
    { stop: "mirror-view", kind: "seasonal-lake", caption: "Seasonal shoreline" },
  ],
  joshua: [
    { stop: "boulders", kind: "boulders", caption: "Granite boulders" },
    { stop: "desert", kind: "joshua-tree", caption: "Joshua trees" },
  ],
  "joshua-skull-rock": [
    { stop: "skull-rock-view", kind: "skull-rock", caption: "Skull Rock" },
    { stop: "jumbo-boulders", kind: "boulders", caption: "Jumbo Rocks" },
  ],
  "joshua-mastodon-peak": [
    { stop: "peak-junction", kind: "granite-crag", caption: "Mastodon crag" },
  ],
  "joshua-ryan-mountain": [
    { stop: "ryan-summit", kind: "ridge-view", caption: "Summit panorama" },
  ],
};
