import type { PlannedMoment } from "./planning/trailPlan";

type PlaceNarrative = {
  verb: string;
  preview: string;
  prompt: string;
};

// Checkpoint IDs persist across the complete walks and their personalized sections.
// Write from the spot itself so each cue also works on a reversed or shortened walk.
const narratives: Record<string, PlaceNarrative> = {
  meadow: {
    verb: "Look up",
    preview: "On the forest floor, patches of light echo the gaps between branches overhead.",
    prompt: "Can you match one bright patch to its opening in the canopy?",
  },
  river: {
    verb: "Listen",
    preview: "From the footbridge, spring can sound like thunder. By late summer, the same cliff can fall silent.",
    prompt: "Beyond the sound of your footsteps, what can you hear from the bridge?",
  },
  pine: {
    verb: "Orient",
    preview: "A sign in the trees links this little waterfall loop to a trail across Yosemite Valley.",
    prompt: "Which way does the Valley Loop go from here?",
  },
  wildlife: {
    verb: "Listen",
    preview: "The boardwalk gives you a place to stand still while the sounds of the woodland carry on.",
    prompt: "What is the farthest sound you can pick out?",
  },
  granite: {
    verb: "Trace",
    preview: "At the foot of the cliffs, Yosemite Creek winds between trees and stones.",
    prompt: "Where would the water go next around the bend?",
  },
  boulders: {
    verb: "Frame",
    preview: "Between the boulders, the sky narrows to a strip edged in granite.",
    prompt: "Find a rounded edge and a straight crack in the same view.",
  },
  dam: {
    verb: "Trace",
    preview: "A low wall joins the boulders. After rain, a pool can fill the hollow behind it.",
    prompt: "Where would you draw the waterline today?",
  },
  desert: {
    verb: "Look up",
    preview: "Joshua tree branches draw crooked outlines against the open sky.",
    prompt: "How would you sketch one tree with just three strokes?",
  },
  wash: {
    verb: "Trace",
    preview: "A ribbon of sand curves across the rocky ground, even when the wash is dry.",
    prompt: "Which way does the channel bend beyond the path?",
  },
  return: {
    verb: "Turn around",
    preview: "The same cluster of boulders makes two different skylines when you turn around.",
    prompt: "Which outline would help you recognize this spot again?",
  },
  "tenaya-bridge": {
    verb: "Follow",
    preview: "From the bridge, Tenaya Creek comes into view between the banks.",
    prompt: "What catches your eye upstream that you miss looking downstream?",
  },
  "canyon-road": {
    verb: "Look up",
    preview: "Between the trees, slivers of granite wall come into view along the canyon road.",
    prompt: "How much of the cliff can you see through a single gap?",
  },
  "interpretive-path": {
    verb: "Notice",
    preview: "Where the pavement ends, a narrower path draws your eye toward the lake.",
    prompt: "How does the surface change at the junction?",
  },
  "mirror-view": {
    verb: "Reflect",
    preview: "The cliffs may appear twice here in spring. By late summer, sand and grasses can fill the view.",
    prompt: "Where is the edge of the lake today?",
  },
  "valley-junction": {
    verb: "Orient",
    preview: "At this wooded fork near Happy Isles, one path follows the valley and another leads into the canyon.",
    prompt: "Which direction follows the valley floor?",
  },
  "canyon-bend": {
    verb: "Listen",
    preview: "The path bends above the Merced. Listen for the river even where rock hides it.",
    prompt: "Can you tell where the water is before you see it?",
  },
  footbridge: {
    verb: "Look upstream",
    preview: "From this bridge the Merced leads your eye upriver to the white drop of Vernal Fall.",
    prompt: "Trace the water from the foot of the fall to the bridge.",
  },
  "mist-junction": {
    verb: "Trace",
    preview: "Two trails part here. One stays close to the waterfall, the other climbs in switchbacks.",
    prompt: "Can you trace both routes on your map from this spot?",
  },
  "granite-stairs": {
    verb: "Listen",
    preview: "The granite stairs climb beside the fall. In spring, its spray can reach the steps.",
    prompt: "From a safe stopping place, listen for a change in the sound of the falling water.",
  },
  "upper-view": {
    verb: "Look back",
    preview: "Behind the railing, the river fills the view right up to the point where it drops out of sight.",
    prompt: "From the viewpoint, which part of the canyon can you recognize?",
  },
  "cottonwood-oasis": {
    verb: "Look up",
    preview: "Fan palms and cottonwoods gather in a patch of shade below the desert trailhead.",
    prompt: "Can you pick out a fan-shaped frond among the smaller leaves?",
  },
  "lost-palms-junction": {
    verb: "Notice",
    preview: "Near the fork, low scrub takes the place of the tall palms around Cottonwood Spring.",
    prompt: "How does the height of the plants change along the path?",
  },
  "peak-junction": {
    verb: "Trace",
    preview: "Above the fork, the crags of Mastodon Peak cut a jagged edge against the sky.",
    prompt: "Can you trace the peak’s outline from the main trail?",
  },
  "mastodon-mine": {
    verb: "Look closer",
    preview: "At the old mine, straight edges stand out among the rough slopes.",
    prompt: "From the overlook, which shapes look made by hand?",
  },
  "western-return": {
    verb: "Look out",
    preview: "On the west side of the loop, open scrub gives you a longer view across the desert.",
    prompt: "Where do plants grow close together, and where is the ground bare?",
  },
  "lower-approach": {
    verb: "Notice",
    preview: "Low shrubs leave long gaps of open ground on Ryan Mountain’s lower slopes.",
    prompt: "Which shrub casts the clearest outline on the ground?",
  },
  "rock-step-climb": {
    verb: "Look closer",
    preview: "Beside the rock steps, pale bands interrupt the darker stone.",
    prompt: "How far can you follow a single band with your eyes?",
  },
  "upper-slope": {
    verb: "Watch",
    preview: "Across the open slope, each ledge comes into focus when you stop moving.",
    prompt: "Pick a ledge and watch quietly. What moves, if anything?",
  },
  "ryan-summit": {
    verb: "Look out",
    preview: "From the summit, ridge after ridge stretches out beyond the nearest boulders.",
    prompt: "How many ridgelines can you separate before their colors blend?",
  },
  "skull-rock-view": {
    verb: "Look closer",
    preview: "Two deep hollows give Skull Rock its familiar face. Smaller hollows are easier to overlook.",
    prompt: "If you stop looking for a face, what other shapes appear?",
  },
  "jumbo-boulders": {
    verb: "Find shade",
    preview: "Among the Jumbo Rocks boulders, pockets of shade make little islands for desert plants.",
    prompt: "Which plants grow against the stone and which stand out in the open?",
  },
  "campground-turn": {
    verb: "Orient",
    preview: "At Jumbo Rocks the dirt path meets pavement, with rounded boulders above the campground.",
    prompt: "Which boulder makes a good landmark from this junction?",
  },
  "north-side-scrub": {
    verb: "Trace",
    preview: "Between the shrubs, sandy channels sketch the route water takes through this stretch of desert.",
    prompt: "Where do the shrubs grow closest together?",
  },
};

export function placeNarrative(moment: Pick<PlannedMoment, "id" | "preview">): PlaceNarrative {
  return narratives[moment.id] ?? { verb: "Notice", preview: moment.preview, prompt: "" };
}
