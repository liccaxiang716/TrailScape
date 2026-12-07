import { parkSources, type ParkSource } from "../src/discovery/sources";

// These on-site chapters stay in the Worker. Public previews and practice stories are separate.
const chapters: Record<string, { text: string; source: ParkSource }> = {
  "meadow": {
    text: "Acorn woodpeckers make a pantry one hole at a time. A family drills holes in a trunk and fits one acorn into each for winter. If a standing trunk looks peppered with dots, look for a brown acorn wedged into one of the holes.",
    source: "woodpecker",
  },
  "river": {
    text: "On a clear night with high flow, light from a full moon can meet the spray at just the right angle to make a moonbow. The droplets for that night-time rainbow are the same mist you may feel at this bridge in spring. In a dry season, the stage can be empty.",
    source: "lowerfall",
  },
  "pine": {
    text: "Imagine a wagon going east across the valley floor. Parts of today’s Valley Loop still use those early wagon roads and footpaths. Meeting this longer trail gives the little waterfall loop a different scale. Follow the sign with your eyes and picture a journey that continues for miles beneath the cliffs.",
    source: "valleyloop",
  },
  "wildlife": {
    text: "A young ponderosa can have nearly black bark. With age the surface breaks into cinnamon-colored plates, separated by deep irregular furrows. If you find an older pine from the boardwalk, trace the edge of one plate with your eyes and see where it meets the next.",
    source: "pine",
  },
  "granite": {
    text: "An American dipper can slip under moving water and work its way along the bed, turning to pebbles and leaf litter for aquatic insects. If the creek is running, pick a stone that breaks the current. From a dipper’s height, it could be the dry doorstep to a meal.",
    source: "dipper",
  },
  "boulders": {
    text: "Picture the rounded pile as a solid block crossed by cracks. Underground water reached each corner from several sides and slowly loosened its grains. Long before the softer material washed away and exposed the pile, much of its rounding had already happened out of sight.",
    source: "jgeology",
  },
  "dam": {
    text: "Rusted pipes from abandoned mines stick out of the dam’s upper masonry. The Barker and Shay cattle company built the catchment, and Bill Keys later added to it. One wall brings two desert trades together. Look from the trail for where the work of a mason meets the natural rock.",
    source: "dam",
  },
  "desert": {
    text: "A Joshua tree bloom depends on a small yucca moth. The female packs pollen into a flower and lays her eggs inside. Her young eat some of the seeds. The surviving seeds can produce another tree. That crooked silhouette carries the outcome of an encounter small enough to miss.",
    source: "jtree",
  },
  "wash": {
    text: "A rush of water can carry a mixture of grit, sand and stones. As it slows, the larger pieces drop out sooner while finer grains travel farther. From the path, pick out a patch of coarse gravel and one of fine sand. Each records a different moment in moving water.",
    source: "wash",
  },
  "return": {
    text: "A Joshua tree can begin life tucked under a neighboring shrub. Its spiky outline becomes obvious only when it grows above its shelter. From the return path, look again at the spaces beneath nearby shrubs. A patch that first looked like empty shade may look quite different now.",
    source: "jtree",
  },
  "tenaya-bridge": {
    text: "Tenaya Creek is one of many streams feeding the Merced River. In spring, melting snow high in the Sierra can fill Mirror Lake upstream. From this bridge, its outlet is already on the way down the valley. Looking upstream and downstream puts you between those two landscapes.",
    source: "watershed",
  },
  "canyon-road": {
    text: "A river cuts deepest along a narrow channel. Moving ice can also scrape high along a canyon’s sides, leaving steep walls above a wide floor. At a break in the canopy, let your eyes travel across the valley rather than along it. The shape of that empty space is part of the evidence.",
    source: "ygeology",
  },
  "interpretive-path": {
    text: "One visitor might describe a reflection of Mount Watkins. Another, standing near the same bend months later, might describe grasses and exposed sand. The park sometimes calls this place Mirror Meadow in late summer. Keep both names in mind as the short path opens onto the basin.",
    source: "mirror",
  },
  "mirror-view": {
    text: "Sediment carried into Mirror Lake is slowly filling the basin. The spring reflection and the exposed sand of late summer are two views of the same long change. Look for the line where grass meets sand or water. Imagine what a hiker might stand beside here generations from now.",
    source: "ygeology",
  },
  "valley-junction": {
    text: "More than a thousand lakes and ponds lie in the upper Merced watershed above Happy Isles. Water from slopes, creeks and small basins comes together here. The route climbs beside just one reach of that river, but the sound at this junction has traveled from a much larger landscape.",
    source: "watershed",
  },
  "canyon-bend": {
    text: "A warm afternoon high in the Sierra starts snow melting, but the resulting pulse takes time to reach the valley. The Merced near Happy Isles can rise after the warmest part of the day has passed. The water you hear around this bend can reflect weather from hours earlier, high upstream.",
    source: "snow",
  },
  "footbridge": {
    text: "On the approach, rock and trees interrupt the view of the river. The footbridge opens a sightline upstream to Vernal Fall. From the deck, follow the white drop down to the river and then back toward your feet. For a moment you can see a whole stretch of the Merced at once.",
    source: "vernal",
  },
  "mist-junction": {
    text: "Look at the shape of the two lines on the map. The Mist Trail takes the direct climb beside the waterfall. The John Muir Trail swings up toward Clark Point. Both gain ground around the same break in the river, yet they reveal it from very different angles.",
    source: "vernal",
  },
  "granite-stairs": {
    text: "More than six hundred granite steps carry the Mist Trail up beside Vernal Fall. At spring flows, spray can cross the trail and darken one step while another stays light. From a wide, secure place on the path, look for that boundary. The river reaches farther than its channel.",
    source: "vernal",
  },
  "upper-view": {
    text: "From behind the railing, the Merced comes into view above the fall and then vanishes over a 317-foot drop. The footbridge gave you the falling water face-on. Here, the missing stretch of river is the clue. Recall the lower view and fit the two together.",
    source: "vernal",
  },
  "cottonwood-oasis": {
    text: "An 1875 mining claim already mentions cottonwoods at this spring. Fan palms appear in the record around 1920. Park interpreters suggest a bird or coyote may have delivered the seeds. Look up at the two crowns and imagine this same patch of shade before a single fan opened here.",
    source: "cottonwood",
  },
  "lost-palms-junction": {
    text: "Fan palms need dependable water close to the surface. In this park a fault can help bring groundwater up where hard rock interrupts its path. From the junction, look back at the tall canopy. A sharp change in the plants can be your first glimpse of a boundary underground.",
    source: "oases",
  },
  "peak-junction": {
    text: "Joshua Tree’s granitic rock began as molten material cooling underground. Cracks formed in the solid rock, making lines that weathering could follow. From the junction, find one line that crosses a rock face. Even before a block separates, its outline can be there to read.",
    source: "jgeology",
  },
  "mastodon-mine": {
    text: "Extracting ore was only part of the work. Around Cottonwood Spring, mills needed water to process gold-bearing rock. The spring drew prospectors, miners and the teams that carried supplies. From the marked overlook, place the old workings and the palms on the same mental map.",
    source: "cottonwood",
  },
  "western-return": {
    text: "Where a steep wash reaches flatter ground, water slows and leaves its load behind. Repeated flows can spread sediment into a fan at a mountain’s foot. Look out from the open stretch and follow a slope down to the plain. The gentle part can be something water built.",
    source: "wash",
  },
  "lower-approach": {
    text: "Creosote often sends branches outward from a central crown. As it ages, the middle can die back while outer stems keep growing into a ring of clones. If you see a group shaped like a loose circle, consider that its story might have begun with just one seed.",
    source: "creosote",
  },
  "rock-step-climb": {
    text: "The striped stone on Ryan Mountain is Pinto gneiss, among the oldest rock in the park. Its pale and dark bands make a striking change from the light-colored, rounded granite below. Pick out two neighboring bands from the steps and follow how they run through the stone.",
    source: "ryan",
  },
  "upper-slope": {
    text: "A bighorn sheep can find footing on a ledge only a few inches wide. Ryan Mountain is part of its habitat. Try looking across the slope for a chain of small shelves, even on a day when no sheep appear. What looks like a wall to a hiker can hold a route for another animal.",
    source: "bighorn",
  },
  "ryan-summit": {
    text: "On a clear day the summit view reaches beyond the park to Mount San Jacinto and Mount San Gorgonio. Closer in, the Wonderland of Rocks covers a very different scale. Let your eye settle on the closest ridge first, then work outward until individual rocks merge into a single outline.",
    source: "ryan",
  },
  "skull-rock-view": {
    text: "Rain collecting in small depressions slowly weathered the surface of Skull Rock. A deeper hollow could hold more water the next time it rained. The two striking sockets are the result of that loop over many years. From the path, see if a shallower hollow catches a different light.",
    source: "skull",
  },
  "jumbo-boulders": {
    text: "Jumbo Rocks preserves sets of cracks that once divided solid rock into blocks. Some run nearly level while others cross through them. Scan a few rounded faces from the path. At a distance their edges can line up, briefly giving you a glimpse of the older, block-shaped pattern.",
    source: "jgeology",
  },
  "campground-turn": {
    text: "Much of the rounding of these rocks happened while they were buried. Later, floods stripped away the softer material around them, leaving harder boulders to settle against one another. Look at a meeting point between two stones. That small point of contact is part of what holds the pile in place.",
    source: "brochure",
  },
  "north-side-scrub": {
    text: "A desert wash can be dry for much of the year and still be the busiest route for sediment. Storm runoff moves grains downslope, leaving curves and bars after the flow has gone. From the trail, try to follow one sandy bend through the scrub without losing it.",
    source: "wash",
  },
};

export function fieldChapter(id: string) {
  if (!Object.hasOwn(chapters, id)) return undefined;
  const chapter = chapters[id];
  return { text: chapter.text, source: parkSources[chapter.source] };
}
