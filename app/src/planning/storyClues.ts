import type { Checkpoint } from "../data";

const pocketClues: Record<string, string> = {
  "tenaya-bridge": "Where does the current slow?",
  "canyon-road": "Where does canopy give way to stone?",
  "interpretive-path": "Where does the pavement end?",
  "mirror-view": "Can you trace the old shoreline?",
  "valley-junction": "Which sign points up the canyon?",
  "canyon-bend": "Can you hear the river turn?",
  footbridge: "What can you see upstream?",
  "mist-junction": "Where do the two trails part?",
  "granite-stairs": "Where does dry granite turn dark?",
  "upper-view": "Where does the river disappear?",
  "cottonwood-oasis": "Palm frond or cottonwood leaf?",
  "lost-palms-junction": "What changes beyond the palms?",
  "peak-junction": "Can you trace the crag’s outline?",
  "mastodon-mine": "Which edges were cut by hand?",
  "western-return": "Where does the view open up?",
  "lower-approach": "Which shrub casts the longer shadow?",
  "rock-step-climb": "Can you spot a pale band in the rock?",
  "upper-slope": "What moves along the ridge?",
  "ryan-summit": "Which ridge looks farthest away?",
  "skull-rock-view": "How many hollows can you see?",
  "jumbo-boulders": "What grows in the boulders’ shade?",
  "campground-turn": "Where does the nature trail cross?",
  "north-side-scrub": "How far apart do the shrubs grow?",
};

export function discoveryClue(checkpoint: Pick<Checkpoint, "id" | "teaser">) {
  return pocketClues[checkpoint.id] ?? checkpoint.teaser;
}
