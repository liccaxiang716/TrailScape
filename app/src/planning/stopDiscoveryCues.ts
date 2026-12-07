// Mapped stops with habitat-specific prompts. A listening stop can be quiet on the day.
export const stopDiscoveryCues: Record<string, Record<string, string>> = {
  meadow: {
    Birdsong: "Pause at the tree line. Can you hear a call beyond the path?",
    "Plants & Trees": "Trace a trunk from the forest floor to its crown.",
  },
  wildlife: {
    Birdsong: "Listen for a short call and a longer phrase from the boardwalk.",
    "Plants & Trees": "Compare the shapes of two crowns from the boardwalk.",
  },
  granite: { Birdsong: "At the creek, listen for a sound above the water." },
  dam: { Birdsong: "Stand still at the basin. Where does the first call come from?" },
  desert: {
    "Plants & Trees": "Follow the forks of a Joshua tree against the sky.",
    Birdsong: "Listen across the open desert, then towards the trees.",
  },
  return: { "Plants & Trees": "Look for plants taking root in the gaps between boulders." },
  "tenaya-bridge": {
    "Local Stories": "From the bridge, trace where the road first crosses Tenaya Creek.",
  },
  "valley-junction": {
    "Plants & Trees": "Compare the bark on two trees beside the signed junction.",
    "Nature & Wildlife": "Listen for movement in the branches above the trail sign.",
  },
  "canyon-road": {
    "Plants & Trees": "Look for the boundary between tree shade and open ground.",
    Birdsong: "Pause beneath the canopy and listen in two directions.",
    Geology: "Look for seams in the rock face above the canopy.",
    "Nature & Wildlife": "Look for movement where sunlit branches meet the shade.",
  },
  "interpretive-path": {
    Photography: "Frame the change from paved road to narrow path.",
  },
  "mirror-view": {
    "Plants & Trees": "Look for meadow grasses along the seasonal shoreline.",
    Birdsong: "From the lake edge, listen across the clearing.",
    Photography: "Frame the opposite bank and its reflection or exposed sand.",
    "Nature & Wildlife": "Watch the edge of the clearing for movement.",
    Geology: "Look for changes in the size of sediment along the shoreline.",
  },
  "canyon-bend": {
    Geology: "Trace the sides of the canyon above the river bend.",
    "Scenic Views": "Look up the canyon from the bend in the paved path.",
  },
  footbridge: {
    Waterfalls: "Look upstream for the white ribbon of Vernal Fall.",
    "Scenic Views": "Follow the line of the Merced from the bridge toward the falls.",
  },
  "mist-junction": {
    "Scenic Views": "Look uphill along each branch before taking the Mist Trail.",
  },
  "granite-stairs": {
    Geology: "From a wide spot, trace the grain of one granite step.",
    Photography: "Frame the curve of the stairs from a wide spot on the path.",
  },
  "upper-view": {
    Waterfalls: "From behind the barrier, listen to the river above the drop.",
    Photography: "Keep the barrier between you and the drop as you frame the water.",
  },
  "cottonwood-oasis": {
    "Plants & Trees": "Compare a palm frond with a cottonwood leaf from the path.",
    Birdsong: "Listen beneath the palms for a call above the rustling fronds.",
    Photography: "Frame a fan of palm leaves against the light.",
    "Local Stories": "Look back from the oasis to see how close the palms stand to the trailhead.",
  },
  "lost-palms-junction": {
    "Plants & Trees": "Look for the change from palms to lower scrub.",
    "Scenic Views": "At the signed turn, look back toward the palms.",
  },
  "peak-junction": {
    Geology: "Look for a seam that breaks the granite shoulder into blocks.",
    Photography: "Frame the peak against open sky from the main loop.",
  },
  "mastodon-mine": {
    "Local Stories": "Trace the outline of the old mine workings from the trail.",
    Photography: "Frame one straight edge of the workings against the natural rock.",
  },
  "western-return": {
    "Scenic Views": "Look across the open scrub for the lowest point on the horizon.",
  },
  "lower-approach": {
    "Plants & Trees": "Compare the leaf shapes on two trailside shrubs.",
    Photography: "Frame a low shrub and its shadow together.",
  },
  "rock-step-climb": {
    Photography: "Frame a change in rock color beside the steps.",
  },
  "upper-slope": {
    "Scenic Views": "From the open path, follow the ridgeline back toward the trailhead.",
  },
  "ryan-summit": {
    Geology: "Look for a notch that breaks the outline of a nearby rocky ridge.",
    Photography: "Layer a nearby ridge against a distant one in the same frame.",
  },
  "skull-rock-view": {
    "Scenic Views": "Find the angle on the path where the two hollows look like eyes.",
    Photography: "Frame Skull Rock with one hollow in light and the other in shade, if the sun allows.",
  },
  "jumbo-boulders": {
    Geology: "Look for a crack that crosses the face of a boulder.",
    Photography: "Frame a trailside plant against one rounded rock.",
  },
  "campground-turn": {
    "Scenic Views": "At the signed crossing, look back along the line of boulders.",
  },
  "north-side-scrub": {
    "Plants & Trees": "Compare the gaps between shrubs on either side of the wash.",
    Birdsong: "Pause beside the scrub and listen for calls between the bushes.",
    Photography: "Frame one shrub against a patch of open sand.",
    "Scenic Views": "Follow the sandy corridor with your eyes as it passes between shrubs.",
  },
};
