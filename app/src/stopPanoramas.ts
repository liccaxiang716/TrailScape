import type { StopPanorama } from "./components/ImmersiveStop";

type Capture = {
  title: string;
  credit: string;
  id: string;
  latitude: number;
  longitude: number;
  heading: number;
  pitch: number;
  description?: string;
  sourceUrl?: string;
};

// Each capture has a reviewed location and opening direction. The provider's
// viewer keeps the original photography, attribution and look-around controls.
function streetView(capture: Capture): StopPanorama {
  const {title, credit, description, id, latitude, longitude, heading, pitch} = capture;
  const source = new URL("https://www.google.com/maps/@");
  source.search = new URLSearchParams({
    api: "1", map_action: "pano", pano: id, heading: String(heading), pitch: String(pitch),
  }).toString();
  const src = `https://www.google.com/maps/embed?pb=!6m8!1m7!1s${id}!2m2!1d${latitude}!2d${longitude}!3f${heading}!4f${pitch}!5f0.7820865974627469`;
  return {title, credit, description, sourceUrl: capture.sourceUrl ?? source.href, view: {kind: "embed", src}};
}

const vernalFootbridge = streetView({
  title: "Vernal Fall Footbridge",
  description: "Looking across the wooden footbridge on the Mist Trail.",
  credit: "Hugh Hou · July 2021 · Google Street View",
  id: "CIHM0ogKEICAgIDaicSifA",
  latitude: 37.7259286, longitude: -119.5515122, heading: 248, pitch: 0,
});

// Stop IDs repeat across walks. Match personalized routes to their mapped walk.
const scenes: Record<string, Record<string, StopPanorama>> = {
  yosemite: {
    meadow: streetView({
      title: "Western Approach",
      credit: "Brock Ackley · July 2022 · Google Street View",
      id: "CAoSF0NJSE0wb2dLRUlDQWdJQ3U4Sl9KX1FF",
      latitude: 37.74725249573071, longitude: -119.5964051099836,
      heading: 347.60835337252195, pitch: 25.96463802261566,
      sourceUrl: "https://www.google.com/maps/@?api=1&map_action=pano&pano=CIHM0ogKEICAgICu8J_J_QE",
    }),
    river: streetView({
      title: "Lower Yosemite Fall",
      description: "From the creek below the falls, near the footbridge.",
      credit: "Nicholas Klein · Google Street View",
      id: "AF1QipPEkHz3kLgC-j7tSY6nQYIdsXr9YUOunGs-7eKv",
      latitude: 37.7498703, longitude: -119.5958099, heading: 311, pitch: 16,
      sourceUrl: "https://goo.gl/maps/zHsjzTK2H4He3hPSA",
    }),
  },
  "yosemite-vernal-footbridge": {footbridge: vernalFootbridge},
  "yosemite-vernal-fall": {footbridge: vernalFootbridge},
  joshua: {
    boulders: streetView({
      title: "Boulder Approach",
      credit: "Google Street View · September 2013",
      id: "mIzOcQ6AbiY74RyWnIL-hw",
      latitude: 34.02808831500042, longitude: -116.1436790946659, heading: 0, pitch: 0,
    }),
    dam: streetView({
      title: "Barker Dam reservoir",
      credit: "Google Street View · September 2013",
      id: "xnSP-YOhh5SakObymLAIag",
      latitude: 34.0306667, longitude: -116.1461099, heading: 350, pitch: 2,
    }),
  },
  "joshua-skull-rock": {
    "skull-rock-view": streetView({
      title: "Skull Rock",
      description: "From the Park Boulevard pullout, about 24 m from the stop.",
      credit: "Google Street View · February 2024",
      id: "R0HNaGIOjI02WknmoJuscw",
      latitude: 33.9979958, longitude: -116.0598353, heading: 125, pitch: 2,
    }),
  },
};

export function panoramaAt(walk: string, stop: string): StopPanorama | undefined {
  return scenes[walk]?.[stop];
}
