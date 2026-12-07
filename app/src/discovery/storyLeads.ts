import type { ParkSource } from "./sources";

export type StoryLead = { title: string; question: string; recall: string };

// Stable physical stop IDs also identify stops on shorter and reversed routes.
const leads: Record<string, StoryLead> = {
  "meadow": {
    title: "A pantry in an oak",
    question: "If the forest had a pantry, what would give it away?",
    recall: "Which tree would you take a friend back to, and what would you show them?",
  },
  "river": {
    title: "A waterfall in the moonlight",
    question: "What could a full moon add to a waterfall?",
    recall: "What would you expect to change at the footbridge in a different season?",
  },
  "pine": {
    title: "The older road at the fork",
    question: "One arm of this junction follows a much older route through the valley.",
    recall: "How would you recognize the Valley Loop junction without reading its sign?",
  },
  "wildlife": {
    title: "Reading a trunk from the boardwalk",
    question: "Can you recognize a pine before you see its needles?",
    recall: "Which color or texture brings the woodland back to you?",
  },
  "granite": {
    title: "A songbird below the surface",
    question: "What might a songbird find on a creek bed?",
    recall: "What would you listen for beside Yosemite Creek on another visit?",
  },
  "boulders": {
    title: "Corners that disappeared underground",
    question: "Were these boulders round when they first saw daylight?",
    recall: "Which line in the boulders would you draw first?",
  },
  "dam": {
    title: "The mines in the dam wall",
    question: "Why would pieces of an abandoned mine turn up in a cattle dam?",
    recall: "What detail made the wall look human-made, even if the basin was dry?",
  },
  "desert": {
    title: "A flower’s smallest visitor",
    question: "Who moves pollen between Joshua tree flowers after the branches bloom?",
    recall: "Which detail would you look for on a Joshua tree during flowering season?",
  },
  "wash": {
    title: "The last grain to settle",
    question: "What can the size of a grain tell you about a storm?",
    recall: "Which mark in the wash gave you the strongest sense of moving water?",
  },
  "return": {
    title: "A young tree’s first shelter",
    question: "Where would a seedling find shelter in the open desert?",
    recall: "What did you notice on the return that you walked past earlier?",
  },
  "tenaya-bridge": {
    title: "One creek in a much larger river",
    question: "Where does the water below Tenaya Creek Bridge go next?",
    recall: "What do you remember of the water on either side of the bridge?",
  },
  "canyon-road": {
    title: "The shape of the missing ice",
    question: "Where can you see the outline of a glacier that has gone?",
    recall: "Where did a gap between trees let you see the shape of the canyon?",
  },
  "interpretive-path": {
    title: "Two names for one place",
    question: "Why might someone arriving in August call the lake a meadow?",
    recall: "Which name would you put on a postcard from this walk?",
  },
  "mirror-view": {
    title: "A meadow in the making",
    question: "What might a reflection hide below its surface?",
    recall: "What part of the shoreline would you compare in a photograph from next year?",
  },
  "valley-junction": {
    title: "A whole watershed at Happy Isles",
    question: "How much of the mountainside sends water past Happy Isles?",
    recall: "How far upstream did you imagine the water beginning?",
  },
  "canyon-bend": {
    title: "The river keeps mountain time",
    question: "How long does warmth on a distant snowfield take to reach the valley?",
    recall: "Where could you first hear the Merced without seeing it?",
  },
  "footbridge": {
    title: "A waterfall framed by a bridge",
    question: "Which part of Vernal Fall can you first see from the crossing?",
    recall: "Which part of the view tells you this is the footbridge and not the top?",
  },
  "mist-junction": {
    title: "Two ways around the same drop",
    question: "Why do the two trails separate just above the footbridge?",
    recall: "How did the shape of each trail help you understand the hillside?",
  },
  "granite-stairs": {
    title: "A staircase inside the spray",
    question: "What gives the Mist Trail its name?",
    recall: "Which detail would you use to describe the stairs to someone who has never climbed them?",
  },
  "upper-view": {
    title: "Where the river drops out of sight",
    question: "What disappears when you look downriver from the top?",
    recall: "What did the lookout reveal that the view from the bridge could not?",
  },
  "cottonwood-oasis": {
    title: "When the palms arrived",
    question: "Which trees at Cottonwood Spring appear first in the historical record?",
    recall: "Which tree would you recognize from its silhouette alone?",
  },
  "lost-palms-junction": {
    title: "Where the palms stop",
    question: "What does the edge of an oasis tell you about water underground?",
    recall: "Where along the trail did you first sense the edge of the oasis?",
  },
  "peak-junction": {
    title: "A seam inside the peak",
    question: "Which lines in the rock continue across more than one block?",
    recall: "What did your eye follow first at the spur: the skyline or a seam in the rock?",
  },
  "mastodon-mine": {
    title: "Gold needed water",
    question: "Why did miners care where a spring lay?",
    recall: "Which clue helped you imagine the work that happened at the mine?",
  },
  "western-return": {
    title: "Rain at the foot of the mountains",
    question: "Where does a wash lose the strength to carry stones?",
    recall: "Where would you draw the boundary between a slope and the open basin?",
  },
  "lower-approach": {
    title: "A shrub that can outgrow its center",
    question: "How could separate stems belong to the same old plant?",
    recall: "What detail made a small shrub look older than you first imagined?",
  },
  "rock-step-climb": {
    title: "Stripes older than the boulders",
    question: "Which rock on Ryan Mountain carries its own stripes?",
    recall: "How would you recognize Pinto gneiss again without this guide?",
  },
  "upper-slope": {
    title: "A ledge wide enough for a hoof",
    question: "What looks like a foothold to a desert bighorn sheep?",
    recall: "Which ledge would you never have counted as a route before this walk?",
  },
  "ryan-summit": {
    title: "A horizon beyond the park",
    question: "Which mountains on the horizon belong to a different landscape?",
    recall: "If you could put a name on just one part of the horizon, which would you choose?",
  },
  "skull-rock-view": {
    title: "How a hollow keeps growing",
    question: "What does a raindrop find inside a dent in granite?",
    recall: "What shape did you find after you stopped looking for a face?",
  },
  "jumbo-boulders": {
    title: "The grid inside a jumble",
    question: "Can you find a straight line in a pile of round rocks?",
    recall: "Which crack would you use to piece two nearby boulders back together?",
  },
  "campground-turn": {
    title: "A pile with no builder",
    question: "Who stacked the boulders beside the campground?",
    recall: "Which boulder would you use to find the campground turn again?",
  },
  "north-side-scrub": {
    title: "The footprint of a vanished stream",
    question: "What remains of a stream when the water has gone?",
    recall: "If rain returned, which bend in the sandy channel would you watch from the path?",
  },
};

export function stopStoryLead(id: string): StoryLead | undefined {
  return Object.hasOwn(leads, id) ? leads[id] : undefined;
}

export type WalkReading = { title: string; text: string; source: ParkSource };

export const afterReadings: Record<string, WalkReading> = {
  "yosemite": {
    title: "The volume changes with the season",
    text: "The waterfall you remember belongs to a particular day. By late summer the drop can go quiet, and a late fall storm can start it again. Picture the same footbridge in a month with a different sound.",
    source: "lowerfall",
  },
  "yosemite-mirror-lake": {
    title: "Two pictures for one map pin",
    text: "Picture the shore with your feet in exactly the same place next season. A band of sand might be underwater, or the reflection you remember might give way to grass. Which part of the frame would still tell you where you stood?",
    source: "mirror",
  },
  "yosemite-vernal-footbridge": {
    title: "A river after dark",
    text: "Even after hikers leave Happy Isles, the river can keep rising on spring nights. Meltwater from the high country takes hours to arrive. A quiet evening in the valley can belong to the same cycle as a loud afternoon walk.",
    source: "snow",
  },
  "yosemite-vernal-fall": {
    title: "Try drawing the river sideways",
    text: "Draw one line for the river above Vernal Fall and one for its course below. Add the place where you stopped. That little side view can hold something a map seen from above leaves out. It shows how suddenly the Merced changes height.",
    source: "vernal",
  },
  "joshua": {
    title: "Rain remembered in stone",
    text: "What did the basin hold when you saw it? A dry floor and a sheet of water are two chapters of the same catchment. Rain determines which one a visitor finds. Your account gives the next hiker something a map symbol can’t.",
    source: "dam",
  },
  "joshua-skull-rock": {
    title: "A second look at the face",
    text: "Try drawing Skull Rock without its two eyes. Which edge or crease do you still remember? The moment you began looking beyond the face is a good place to start your account of this walk.",
    source: "skull",
  },
  "joshua-mastodon-peak": {
    title: "Carry the shape of the oasis",
    text: "Draw a line for the palms and a second for the lower scrub. That jump in height maps an underground resource. Fan palms in the desert trace places where water stays close enough to support them.",
    source: "oases",
  },
  "joshua-ryan-mountain": {
    title: "An outline you can take home",
    text: "Stack two or three ridgelines as you remember them. Ryan Mountain looks across the Wonderland of Rocks toward far higher peaks beyond the park. Which ridge would let you find your bearings in a photograph?",
    source: "ryan",
  },
};
export const walkReadings: Record<string, WalkReading> = {
  "yosemite": {
    title: "Under the fall, among the oaks",
    text: "California black oaks spread low, broad crowns across parts of Yosemite Valley. Tribal stewards care for these trees with pruning and carefully tended fire. On your way toward the falls, look for a broad crown among the pines. Its shape holds a human history too.",
    source: "oak",
  },
  "yosemite-mirror-lake": {
    title: "The lake that changes its name",
    text: "Two hikers could visit this basin months apart and bring back very different pictures. Snowmelt can fill it in spring. By late summer, grass and sand may reach across much of the lake bed. The name on the map stays put while the shoreline moves.",
    source: "mirror",
  },
  "yosemite-vernal-footbridge": {
    title: "Reading the river at a bend",
    text: "The Merced gathers water from a high basin of creeks, lakes and snowfields before reaching Happy Isles. As the path climbs, listen when the river slips behind rock. You can follow a waterway with your ears long before it comes back into view.",
    source: "watershed",
  },
  "yosemite-vernal-fall": {
    title: "Two views of falling water",
    text: "The footbridge frames Vernal Fall from below. Higher up, granite steps run beside the same river, close enough for spray to reach the trail when flows are high. Keep the first angle in mind as you read the turns on your map.",
    source: "vernal",
  },
  "joshua": {
    title: "A wall that catches a storm",
    text: "Look at the narrow gap between the boulders on the map of Barker Dam. Ranchers used a wall to turn seasonal runoff into stored water for cattle. You can read the shape of the reservoir even in a season when the basin is dry.",
    source: "dam",
  },
  "joshua-skull-rock": {
    title: "How to look past the face",
    text: "At Skull Rock, two hollows are enough to suggest a face. Try following their rims instead. Each curve belongs to a rock surface that rain has been changing, drop by drop, for a very long time.",
    source: "skull",
  },
  "joshua-mastodon-peak": {
    title: "A patch of green in the Colorado Desert",
    text: "Cottonwood Spring drew Cahuilla people long before gold miners came looking for water. Today the crowns of palms and cottonwoods mark the spring from a distance. See where the canopy ends on the map and where the open desert begins.",
    source: "cottonwood",
  },
  "joshua-ryan-mountain": {
    title: "A mountain in stripes",
    text: "Many Joshua Tree photographs feature pale, round boulders. Ryan Mountain also exposes Pinto gneiss, dark and light bands running through rock around 1.8 billion years old. Keep an eye on the steps themselves as the park opens out below.",
    source: "ryan",
  },
};
