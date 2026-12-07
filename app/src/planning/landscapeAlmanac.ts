import type { TerrainKind } from "../data";

export type SeasonMotif =
  | "waterfall" | "bloom" | "river" | "leaf" | "snow"
  | "heat" | "storm" | "ice" | "fog" | "birds"
  | "tide" | "meadow" | "rain" | "frost" | "sky";

export type SeasonCue = { title: string; detail: string; motif: SeasonMotif };

export type LandscapeAlmanac = {
  intro: string;
  feature: string;
  signatures: [string, string, string];
  seasons: [spring: SeasonCue, summer: SeasonCue, fall: SeasonCue, winter: SeasonCue];
  sources: { label: string; url: string }[];
};

export const landscapeAlmanac: Record<TerrainKind, LandscapeAlmanac> = {
  yosemite: {
    intro: "From Cook’s Meadow, Half Dome rises above the treetops and spring runoff sends a roar across the valley.",
    feature: "Waterfalls tumble from sheer granite walls",
    signatures: ["Half Dome", "Yosemite Falls", "River meadows"],
    seasons: [
      { title: "Snowmelt roar", detail: "Listen for Yosemite Falls across the valley as melting mountain snow feeds it.", motif: "waterfall" },
      { title: "Meadow channels", detail: "In Cook’s Meadow, bands of greener grass trace old bends of the Merced.", motif: "meadow" },
      { title: "Golden oaks", detail: "Look for black oaks turning gold among the valley’s evergreen trees.", motif: "leaf" },
      { title: "Frozen spray", detail: "Spray can freeze into a cone of ice at the foot of Upper Yosemite Fall.", motif: "ice" },
    ],
    sources: [
      { label: "NPS · Granite formations", url: "https://www.nps.gov/yose/planyourvisit/formations.htm" },
      { label: "NPS · Cook’s Meadow", url: "https://www.nps.gov/places/000/cooks-meadow-tour-change-the-passage-of-seasons-stop-6.htm" },
      { label: "NPS · Yosemite in fall", url: "https://www.nps.gov/yose/planyourvisit/fall.htm" },
    ],
  },
  joshua: {
    intro: "In the open desert, watch long boulder shadows stretch across the sand before the first stars appear.",
    feature: "Crooked trees among rounded boulders",
    signatures: ["Joshua trees", "Boulder piles", "Starry skies"],
    seasons: [
      { title: "Desert bloom", detail: "After a wet winter, flowers can appear first in low basins, then among the Joshua trees.", motif: "bloom" },
      { title: "Sunbaked rock", detail: "The open boulder fields have little shade, and summer afternoons often top 100°F.", motif: "heat" },
      { title: "Pegasus rising", detail: "On clear early-fall evenings, look northeast for the four bright stars of the Great Square of Pegasus.", motif: "sky" },
      { title: "High desert snow", detail: "An occasional snowfall dusts the higher desert, tracing the arms of Joshua trees in white.", motif: "snow" },
    ],
    sources: [
      { label: "NPS · Barker Dam landscape", url: "https://www.nps.gov/jotr/planyourvisit/barker-dam-trail.htm" },
      { label: "NPS · Desert seasons", url: "https://www.nps.gov/jotr/faqs.htm" },
      { label: "NPS · Wildflowers", url: "https://www.nps.gov/jotr/planyourvisit/blooms.htm" },
      { label: "NPS · Night sky", url: "https://www.nps.gov/jotr/planyourvisit/stargazing.htm" },
    ],
  },
  zion: {
    intro: "In the canyon’s shade, look up for columbines growing from wet seams in the rock.",
    feature: "A river between red sandstone walls",
    signatures: ["The Narrows", "Hanging gardens", "Virgin River"],
    seasons: [
      { title: "River rising", detail: "Snow melting upstream can swell the Virgin River through the Narrows.", motif: "river" },
      { title: "Monsoon skies", detail: "Summer thunderstorms can bring sudden floods, even where the canyon overhead looks clear.", motif: "storm" },
      { title: "Cottonwoods turn gold", detail: "Fall color reaches the canyon floor late, outlining the Virgin River in yellow.", motif: "leaf" },
      { title: "Ice in shade", detail: "After a storm, shaded stretches of trail can hold ice long after sunny spots thaw.", motif: "ice" },
    ],
    sources: [
      { label: "NPS · Virgin River Narrows", url: "https://www.nps.gov/zion/planyourvisit/virgin-river-narrows-information.htm" },
      { label: "NPS · Cliffside wildflowers", url: "https://www.nps.gov/zion/learn/nature/wildflowers.htm" },
      { label: "NPS · Zion through the seasons", url: "https://www.nps.gov/zion/planyourvisit/seasons.htm" },
      { label: "NPS · Canyon fall colors", url: "https://www.nps.gov/zion/learn/photosmultimedia/audiocasts.htm" },
    ],
  },
  acadia: {
    intro: "Along Ocean Path, spruce shade gives way to open ledges where you can hear the swells break below.",
    feature: "Ocean swells meet Maine’s granite coast",
    signatures: ["Pink granite cliffs", "Atlantic surf", "Spruce woods"],
    seasons: [
      { title: "Warblers return", detail: "Listen for migrating warblers calling from the woods around Sieur de Monts.", motif: "birds" },
      { title: "Sea fog", detail: "Fog often rolls over the coast, hiding the horizon beyond the granite headlands.", motif: "fog" },
      { title: "Forest color", detail: "Among the dark evergreens, broadleaf trees brighten through September and often peak in mid-October.", motif: "leaf" },
      { title: "Icy granite", detail: "Snow and freezing rain can leave a glaze on the exposed granite.", motif: "ice" },
    ],
    sources: [
      { label: "NPS · Acadia seasons", url: "https://www.nps.gov/acad/planyourvisit/faqs.htm" },
      { label: "NPS · Ocean Path", url: "https://www.nps.gov/thingstodo/hike-ocean-path-trail.htm" },
      { label: "NPS · Birds at Sieur de Monts", url: "https://www.nps.gov/thingstodo/birding-sieur-de-monts-springs.htm" },
    ],
  },
  rainier: {
    intro: "On a still morning at Reflection Lakes, the whole mountain can appear twice, right down to its snowy summit.",
    feature: "Summer blooms beneath a glacier-covered volcano",
    signatures: ["Ice-capped volcano", "Reflection Lakes", "Wildflower meadows"],
    seasons: [
      { title: "Lingering snow", detail: "The meadows at Paradise can still lie under snow well into June.", motif: "snow" },
      { title: "Avalanche lilies", detail: "White avalanche lilies often open along the edges of melting snow.", motif: "bloom" },
      { title: "Crimson meadows", detail: "By September, stretches of meadow can turn red and gold below the glaciers.", motif: "leaf" },
      { title: "Buried trails", detail: "Deep snow covers the summer footpaths and softens the shape of the slopes.", motif: "snow" },
    ],
    sources: [
      { label: "NPS · Reflection Lakes", url: "https://www.nps.gov/places/reflection-lakes.htm" },
      { label: "NPS · Paradise Meadows", url: "https://www.nps.gov/places/paradise-meadows-skyline.htm" },
      { label: "NPS · Subalpine wildflowers", url: "https://www.nps.gov/mora/learn/nature/subalpine-wildflowers-white.htm" },
      { label: "NPS · Meadow colors", url: "https://www.nps.gov/mora/planyourvisit/meadow-preservation.htm" },
    ],
  },
  minnewaska: {
    intro: "Broad gravel carriage roads wind through hardwood forest, then open onto pale ledges overlooking the lakes.",
    feature: "Still water on the Shawangunk Ridge",
    signatures: ["Sky lakes", "White cliffs", "Carriage roads"],
    seasons: [
      { title: "Rain-fed falls", detail: "Spring showers can swell Stony Kill Falls where the stream drops from the ridge.", motif: "waterfall" },
      { title: "Laurel in bloom", detail: "In June, look for clusters of mountain laurel blossoms along the carriage roads.", motif: "bloom" },
      { title: "Lakeside color", detail: "At Lake Minnewaska, autumn woods reflect in the water beneath pale cliffs.", motif: "leaf" },
      { title: "Snowy carriage roads", detail: "When snow settles on the ridge, the broad carriage roads turn into white ribbons through the woods.", motif: "snow" },
    ],
    sources: [
      { label: "NY State Parks · Minnewaska", url: "https://parks.ny.gov/visit/state-parks/minnewaska-state-park-preserve" },
      { label: "Scenic Hudson · Lake Awosting", url: "https://www.scenichudson.org/explore-the-valley/outdoor-adventures/adventure/lake-awosting-minnewaska-state-park-preserve/" },
      { label: "Scenic Hudson · Ridge waterfalls", url: "https://www.scenichudson.org/viewfinder/why-were-so-drawn-to-waterfalls-six-to-explore/" },
    ],
  },
  grand: {
    intro: "From Mather Point, a gap between distant ridges offers a glimpse of the river that carved the canyon.",
    feature: "A mile of rock below the rim",
    signatures: ["Banded cliffs", "Flat-topped buttes", "Colorado River"],
    seasons: [
      { title: "Rim wildflowers", detail: "Look for purple spikes of lupine among the low plants along the rim.", motif: "bloom" },
      { title: "Afternoon storms", detail: "During the monsoon, afternoon clouds can drop curtains of rain into the canyon.", motif: "storm" },
      { title: "Hawks on passage", detail: "Near Yaki Point, migrating hawks may glide past the rim on their way south.", motif: "birds" },
      { title: "Snow on ledges", detail: "Fresh snow picks out the upper rock layers while lower slopes often stay bare.", motif: "snow" },
    ],
    sources: [
      { label: "NPS · Views from Mather Point", url: "https://www.nps.gov/places/000/mather-point.htm" },
      { label: "NPS · Canyon depth", url: "https://www.nps.gov/grca/index.htm" },
      { label: "NPS · Canyon climate", url: "https://www.nps.gov/grca/learn/nature/weather.htm" },
      { label: "NPS · Rim wildflowers", url: "https://www.nps.gov/grca/learn/nature/wildflowers.htm" },
      { label: "NPS · Yaki Point hawks", url: "https://www.nps.gov/places/000/hawkwatch-site.htm" },
    ],
  },
};
