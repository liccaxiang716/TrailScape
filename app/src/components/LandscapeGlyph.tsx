import type { ReactNode } from "react";
import type { TerrainKind } from "../data";

type FeatureIndex = 0 | 1 | 2;
type FeatureSet = readonly [ReactNode, ReactNode, ReactNode];

// Each silhouette is paired with a visible feature name in the interface.
const illustrations = {
  yosemite: [
    // Half Dome seen from the valley: steep face on the left, rounded back on the right.
    <g>
      <path d="M2 34 9 30l6-1 5-6 2-13q2-4 7-4c8 0 13 6 16 13l4 7 5 5v5H2Z" fill="#a1aaa9"/>
      <path d="m15 29 5-6 2-13 3-3 3 1-2 14-5 7-8 5-7 1Z" fill="#536774"/>
      <path d="M28 7c7 0 12 6 17 16l-5-5-5-4-7-3Z" fill="#d2d4c9"/>
      <path d="m24 13-1 10-3 4m13-12q6 3 8 8" fill="none" stroke="#7a8a8f" strokeWidth="1.2"/>
      <path d="m3 34 7-3 5 2 8-3 5 2 8-3 7 3 7-1 4 3-8 2-32 1Z" fill="#547267"/>
    </g>,
    <g>
      <path d="m4 35 3-15 4-9 10-1 4-6 10 1 4 6 8 2 3 13 4 10Z" fill="#a2aeaa"/>
      <path d="m7 21 4-10 10-1-4 10-4 2-7 11Zm18-17 9 1-1 9-3 5 6 3-4 6 5 6-12 2 1-11-4-3 5-11Z" fill="#637a81"/>
      <path d="m28 5 1 3-1 10-3 5 4 2 2 5-1 5" fill="none" stroke="#6da4ad" strokeWidth="5"/>
      <path d="m27 5 1 3-1 10-3 5 4 2 2 5-1 5" fill="none" stroke="#f7f9ed" strokeWidth="2.8"/>
      <path d="M8 36q5-4 13-2l5-2 5 1 6-1 9 3q-12 5-25 3Z" fill="#78abac"/>
      <path d="m22 35 4-1 4 1 4-1" fill="none" stroke="#edf6e8" strokeWidth="1.6"/>
    </g>,
    <g>
      <path d="m4 16 9-5 6 3 6-6 8 6 9-3 10 6-12 9-26-1Z" fill="#a5b7b0"/>
      <path d="m3 21 11-5 10 3 10-4 6 3 13-2v14l-12 5-21 1L4 32Z" fill="#8eab77"/>
      <path d="M31 17c-1 3-11 3-9 5s16 1 14 5c-1 4-16 5-16 10l-13-2c5-7 22-7 23-10 0-1-11 0-12-3 0-3 9-3 13-5Z" fill="#528a94"/>
      <path d="m4 31 2-7 2 6 3-4-1 7Zm35-6 2-8 2 7 3-3-1 5Zm8 8 2-7 1 5 3-1-3 4Z" fill="#4f7760"/>
      <path d="m10 25 5-1m6 7 5-1m-9 3 3-1" fill="none" stroke="#d3d6a7" strokeWidth="1.3"/>
    </g>,
  ],
  joshua: [
    <g>
      <path d="M5 36q12-4 24-2 9-3 21 1l-6 2-31 1Z" fill="#d3c8ae"/>
      <path d="m23 35 2-15-9-5-3-8 3-1 3 7 7 3 2-10 3 1-1 15 7-5 3-7 3 1-3 9-10 8 1 8Z" fill="#78674d"/>
      <path d="m25 34 1-9-6-6 8 5v10Z" fill="#a39370"/>
      <g fill="#486c50">
        <path d="m14 11-8-1 5-2-5-4 6 2-1-5 4 5 3-5v5l5-2-4 5Z"/>
        <path d="m28 9-6-3 5 1-2-6 4 4 2-5 1 5 5-2-3 4 4 1-7 2Z"/>
        <path d="m39 13-6-3h5l-3-5 5 3 1-6 2 6 5-3-2 5 5-1-6 5Z"/>
      </g>
      <path d="m7 35 3-4 3 1 2 3Z" fill="#a99e86"/>
    </g>,
    <g>
      <path d="M2 36q15-6 49-2l3 3-18 1-27-1Z" fill="#d7cab1"/>
      <path d="M6 30q-1-7 3-10l5-2 6 2 4 7-3 6-10 1Z" fill="#b9ac92"/>
      <path d="m8 21 6-3 6 2-4 2-6 1Z" fill="#d5c8aa"/>
      <path d="M17 19q0-7 4-10l7-2 6 4 3 8-4 5-12-1Z" fill="#baa98f"/>
      <path d="m23 9 5-2 6 4 3 8-5 4-4-1 2-7Z" fill="#938675"/>
      <path d="M20 33q-2-7 1-11l7-4 8 3 4 7-4 6-10 1Z" fill="#cec1a6"/>
      <path d="m28 18 8 3 4 7-4 6-10 1 6-4 1-6Z" fill="#a49781"/>
      <path d="M36 29q0-8 4-10l6 1 4 5 2 7-4 2-11-2Z" fill="#b9ae96"/>
      <path d="m8 31 5 1 6-1m18-2 4 2 6-1" fill="none" stroke="#847c6c" strokeWidth="1.2"/>
    </g>,
    <g>
      <path d="M4 32C4 19 12 6 26 5c13-2 24 7 27 23l-1 5-16 3-19-1Z" fill="#37485f"/>
      <path d="m5 29 8-6 6 2 9-6 7 4 7-4 10 8v5H5Z" fill="#65717a"/>
      <path d="m4 33 9-3 10 2 7-2 11-1 11 3-1 3-24 3-18-1Z" fill="#8b9278"/>
      <path d="m14 10 1 3 3 1-3 1-1 3-1-3-3-1 3-1ZM40 11l.8 2.2 2.2.8-2.2.8L40 17l-.8-2.2L37 14l2.2-.8Z" fill="#f0ead2"/>
      <g fill="#e5edf0"><circle cx="27" cy="10" r="1.15"/><circle cx="32" cy="13" r="1"/><circle cx="23" cy="18" r=".9"/><circle cx="45" cy="19" r=".85"/></g>
      <path d="m18 34 1-6-3-2-1-4 2 1 1 2 2 1 1-5 1 1v6l3-2 1-3 1 1-1 4-4 3v3Z" fill="#364b47"/>
    </g>,
  ],
  zion: [
    <g>
      <path d="M3 7 13 5l7 3 4 8-5 4 6 4-4 13-17-2Z" fill="#ac7f74"/>
      <path d="m15 6 5 2 4 8-5 4 6 4-4 13-7-1 5-10-6-5 5-6Z" fill="#805e65"/>
      <path d="m34 6 8-3 11 3-1 29-22 2 3-9-4-7 7-6Z" fill="#a47770"/>
      <path d="m34 6 8-3-3 10-7 10 5 4-5 9-4 1 4-10-4-6 7-7Z" fill="#705763"/>
      <path d="m4 15 8-2 5 1m22 4 12-4M5 24l9-1m28 4 9-2" fill="none" stroke="#d1a79a" strokeWidth="1.5"/>
      <path d="M27 22q4 2 1 4l-3 4 5 2-2 6-13-1 10-5-3-2 4-4Z" fill="#648e91"/>
    </g>,
    <g>
      <path d="m4 10 7-3 13 1 13-3 15 1-2 12-10 4-15-1-9 2H5Z" fill="#aa817c"/>
      <path d="m5 14 10 1 12-3 11 1 12-3-1 7-9 5-15-1-9 2H5Z" fill="#806769"/>
      <path d="m7 10 13 1 10-2m7-1 11-1" fill="none" stroke="#d4aba0" strokeWidth="1.4"/>
      <path d="M8 18q3-5 7-2 3-5 8-2 4-3 8 0 6-3 9-2 3 0 5 2l-1 3-5 1-2 3-3-1-5 3-3-2-5 3-4-2-4 2-5-2Z" fill="#718b61"/>
      <g fill="none" stroke="#52765e" strokeWidth="2.2"><path d="M15 19q4 7-1 12m12-13q4 10-1 17m12-18q2 7-2 11"/></g>
      <g fill="#789b6b"><path d="M15 24q-5-4-6-2 1 5 6 5Zm11 1q5-5 8-4-2 5-8 7Zm-1 3q-5-5-8-4 1 5 8 7Zm11-7q4-4 6-3-1 4-6 6Z"/></g>
      <path d="M45 22q4 5 .2 6-3-1-.2-6Zm-3 9q3 4 0 4.5-2-1 0-4.5Z" fill="#70a2a8"/>
    </g>,
    <g>
      <path d="m3 15 5-2 5-7 6 2 2 5 5-1 3 6 4-3 3-5 8-1 4 7 6 3-2 8-22 5-26-5Z" fill="#b28a80"/>
      <path d="m10 16 5-7 4 1 1 5 5-1 3 5-8 1Zm28-4 6-2 1 4 4 3-12 2Z" fill="#916f71"/>
      <path d="M3 21q9-4 17-1l12-2q11-1 20 3v10l-8 5-23 1-16-4Z" fill="#8a9d74"/>
      <path d="M31 17c-1 4-11 3-13 7-2 4 11 4 16 6s-1 5-4 8l14-2q4-5-1-8c-5-3-18-2-18-5 1-2 7-3 6-6Z" fill="#5c989d"/>
      <path d="M20 25q2 2 12 3m6 2q4 1 2 4" fill="none" stroke="#c6dfd5" strokeWidth="1.3"/>
      <path d="m6 26 3-5 4-1 2 3-2 3Zm29-4 1-3 3-2 3 3-2 2Z" fill="#536f59"/>
    </g>,
  ],
  acadia: [
    <g>
      <path d="M2 31q16-8 24-3l15-1 13 4-1 5-20 2-25-1Z" fill="#7ea4aa"/>
      <path d="m3 13 11-6 15 3 11 6 7 3-2 8-7 1-4 5-14-1-17-7Z" fill="#c49f9c"/>
      <path d="m3 13 11-6 14 3 10 6-12-2-11 2Z" fill="#dfbeb3"/>
      <path d="m3 16 13 4 8-2 5 5 9-5 8 2-2 6-8 2-2 5-14-1-17-7Z" fill="#977f84"/>
      <path d="m10 17 9 4 4 9m9-14-2 6 2 6m9-7-2 4" fill="none" stroke="#6c727d" strokeWidth="1.3"/>
      <path d="m20 34 9 1 8-1m4-4 5-1 5 1" fill="none" stroke="#e6f0e7" strokeWidth="1.6"/>
    </g>,
    <g>
      <path d="M3 27c7 0 13-2 19-9 5-7 10-11 18-9 4 1 7 4 6 8-3-3-6-3-8-1-2 3 2 8 7 9l8 2-2 7-14 3-22-1-12-3Z" fill="#417c8d"/>
      <path d="M4 29c8 0 15-4 19-11 5-7 10-10 16-8-5 1-7 4-8 9-1 7 1 10 8 12-14-1-21 5-35 2Z" fill="#70a8aa"/>
      <path d="M20 19c4-7 10-12 17-12 7 0 12 5 12 10l-3 2-2-4-3 1-2-3-4 1-1-2-4 2-1-1-4 5Z" fill="#e4efe7"/>
      <path d="m7 33 7-1 7-3m21 4 5-1 5-2" fill="none" stroke="#dbeae1" strokeWidth="1.8"/>
      <circle cx="47" cy="7" r="1.3" fill="#95b6b6"/><circle cx="51" cy="12" r="1.1" fill="#95b6b6"/>
    </g>,
    <g>
      <path d="M2 35q11-5 24-1l14-2 13 2-6 3-32 1Z" fill="#bdc8ab"/>
      <path d="m7 32 4-9-3 1 5-10-2 1 4-10 5 10-2-1 4 9-2-1 4 9-7-1v4h-2v-4Z" fill="#708d77"/>
      <path d="m27 35 4-10-3 1 5-11-2 1 4-10 5 10-2-1 5 10-3-1 4 10-6-1v3h-2v-3Z" fill="#729380"/>
      <path d="m12 34 7-11-4 1 6-11-3 2 6-14 5 13-3-1 6 11-4-2 6 11-9-1v5h-2v-5Z" fill="#3f6a60"/>
      <path d="m25 12-2 10 3-2m-3 5-2 4" fill="none" stroke="#82a28a" strokeWidth="1.2"/>
    </g>,
  ],
  rainier: [
    <g>
      <path d="m2 34 8-7 6-7 4-2 3-7 5-3 3-4 5 1 3 8 4 3 4 8 8 8-6 4-25 1Z" fill="#8d9faa"/>
      <path d="m7 30 11-12 3-1 2-6 5-3 3-4 5 1 4 9 4 3 4 9-9-8 1 5-5-6-2-6-4 7-4 1-6 6 3-6-3 1Z" fill="#eef2ea"/>
      <path d="m7 31 13-10-4 7 7-5 5-3 5-10 2 8-5 9-5 2-6 5Z" fill="#6e8996"/>
      <path d="m36 16 6 10 9 6-7-1-7-7Z" fill="#b8c9cb"/>
      <path d="m2 35 8-4 11 2 6-3 10 2 6-3 11 5-9 3-27 1Z" fill="#658373"/>
    </g>,
    <g>
      <path d="m4 21 9-6 5-6 7-2 4-4 6 2 5 8 7 4 5 4-26 4Z" fill="#a1b1b5"/>
      <path d="m15 16 6-8 5-1 4-4 5 2 4 8-5-4 1 4-5-5-4 4-3 1-5 4 1-4Z" fill="#eaf0e9"/>
      <path d="M3 22q11-3 23-1l11-2 15 2 1 4-4 8-9 4-26 .5-10-6Z" fill="#60939f"/>
      <path d="m8 23 9 3 5 5 5 1 4 4 4-3 3-5 8-4-13 2-6-2-9 1Z" fill="#a3bec0"/>
      <path d="m22 29 4 1 5 5 3-2 3-5-4 3-2-1-3 1-2-2Z" fill="#d5dfd5"/>
      <path d="m2 21 4-6-2 1 4-10 4 10-2-1 4 5 5 1 4 2-12-1-7 1Zm38-1 4-5-2 1 4-9 4 9-2-1 5 6Z" fill="#496e62"/>
      <path d="m5 27 8 1m24 4 8-1m-29 3 8 1" fill="none" stroke="#c6d9ce" strokeWidth="1.3"/>
    </g>,
    <g>
      <path d="m2 32 6-7 8-2 7-8 4 1 8-7 6 3 11 12-1 9-9 4-28 1Z" fill="#afbfaa"/>
      <path d="m3 31 12-5 8 2 14-6 14 4 2 7-12 5-26-1Z" fill="#78956d"/>
      <g fill="none" stroke="#4d775e" strokeWidth="1.6"><path d="m12 34 2-10m9 12-1-22m11 20 5-16m6 16 1-9"/></g>
      <path d="m21 29-6-4 1 4 5 3Zm3-7 5-4 1 3-6 4Zm11 5-5-4-1 2 5 5Zm5 3 5-1-2 3-4 1Z" fill="#537b5b"/>
      <path d="m21 7 3 3-1 2 3 2-1 2 3 3-6 1-5-1 3-3-2-1 3-3-2-1Z" fill="#71698e"/>
      <path d="m37 11 3 3-1 2 3 2-1 2 2 2-6 .5-4-2 3-2-1-2 3-2-1-1Z" fill="#9280a0"/>
      <path d="m11 24-3-3 4 .5 2-4 1 4 4 1-4 2-1 4-2-3Zm31 4-2-2 3 .3 2-3 .5 3.2 3 .8-3 1-1.2 3-1-2.5Z" fill="#f3edcd"/>
    </g>,
  ],
  minnewaska: [
    <g>
      <path d="m2 20 7-5 6 1 8-5 7 2 9-4 11 5 3 7-8 8-28 5-14-5Z" fill="#809c7b"/>
      <path d="m6 19 7-3 8 2 8-2 10-4 9 2-6 5-8 2-10 4-14 2Z" fill="#c9c8b4"/>
      <path d="M5 26q2-4 13-4l9-2q10-5 21-3l4 3-6 8-11 6-20 1-11-4Z" fill="#628f9c"/>
      <path d="M15 24q5 .5 10-1m5 4 9-3m-14 6 8-1" fill="none" stroke="#c7d9d2" strokeWidth="1.2"/>
      <path d="m2 32 9-3 8 1 6-2-3 5-9 4-9-2Zm35 1 10-7 5 .5-.5 6-10 4-8 .5Z" fill="#718968"/>
      <path d="m2 32 8-3 8 2-5 1-8 2" fill="#d5d2bb"/>
    </g>,
    <g>
      <path d="m3 15 6-6 9 1 7-4 9 2 7-3 10 5 1 7-17 8-22-2Z" fill="#739171"/>
      <path d="m3 16 11 1 11-5 9 2 10-3 9 3-2 12-9 4-6 4-22-2-10-5Z" fill="#d7d8cb"/>
      <path d="m3 16 8 2 3 7 5 5-10-2-5-2Zm22-4-2 9 1 5-5 4 3-9Zm9 2 10-3-4 6-2 11-3 4 .6-12Zm12 4 6-2-2 9-6 3Z" fill="#a7b0a8"/>
      <path d="m10 22 2 4m17-9-1 6 2 4m15-9-1 5" fill="none" stroke="#8d9c97" strokeWidth="1.3"/>
      <path d="m3 31 7-4 12 4 10-2 6 2 11-4 4 4-9 5-17 1-13-2-10 1Z" fill="#577762"/>
    </g>,
    <g>
      <path d="m3 25 4-10 5 1 6-6 8 2 8-3 7 3 8 1 4 12-2 10-15 3-24-1-8-5Z" fill="#88a383"/>
      <path d="M28 17q15-2 18 1c5 4-7 7-14 10-7 3-5 6-1 10L13 37c-3-7 6-11 16-14 12-4 11-6-1-6Z" fill="#d6ceb6"/>
      <path d="M40 17c9 1 7 4-2 7m-10 3q-9 4-7 9" fill="none" stroke="#b5ad95" strokeWidth="1.3"/>
      <path d="m3 14 4-4 1-6 5 5 1 4 4 3-4 5-8-1Zm13-1 3-5 6 1 3 6-4 4-7-2Zm26-1 2-5 5 2 3 6-5 3Z" fill="#5c806c"/>
      <path d="m6 26 6-1 5-3 6 .5-.5 5-7 1-5 3-4-.5Z" fill="#a6aea0"/>
      <path d="m6 26 6-1 5-3 6 .5-3 2-6 1-5 3-3-.5Z" fill="#d9d9c8"/>
      <path d="m11 28-.4 2m6-5 .3 2.6" fill="none" stroke="#7d8b83" strokeWidth="1.1"/>
    </g>,
  ],
  grand: [
    <g>
      <path d="m2 9 13-2 9 2 11-4 9 2 10-1-1 10-12 2-7 5-9 3-8 6-14 2Z" fill="#d2b4a2"/>
      <path d="m3 13 12-2 9 2 11-4 9 2 10-1-1 6-11 1-8 5-10 2-11 6-10 1Z" fill="#b79289"/>
      <path d="m3 17 12-2 10 2 11-4 9 2 8-1v3l-11 2-8 4-9 3-6 6-16 2Z" fill="#d7bca5"/>
      <path d="m3 21 12-2 11 1 10-3 7 1-10 5-9 4-5 6-16 2Z" fill="#a27e7a"/>
      <path d="m3 26 11-2 10 1 9-3-3 3-10 4-4 6-13 1Z" fill="#c3a193"/>
      <path d="m3 31 10-3 7 1-5 7-11 1Zm21-2 11-4 7-5 10-2-2 5-6 3-7 5-12 4-5 .5Z" fill="#8b7b80"/>
      <path d="m5 11 9-1m17 .2 6-2m-22 15 7 .3" fill="none" stroke="#e7d3b9" strokeWidth="1.1"/>
    </g>,
    <g>
      <path d="M2 35q11-5 21-4l9 1 12-3 10 4-3 4-34 .5Z" fill="#c2b2a0"/>
      <path d="m4 32 7-4 4-7 1-7 11-.4 2 7 2 5 5 5 4 3-19 1Z" fill="#b68e80"/>
      <path d="m13 17 3-4 11-.5 4 3-2 3-13 1Z" fill="#805f62"/>
      <path d="m24 19 5-1 2 8 5 5 4 3-12-1-4-7Z" fill="#946f6d"/>
      <path d="m31 27 4-7 1-9 2-3h8l2 3v7l2 6 4 5-10 3Z" fill="#c7a193"/>
      <path d="m35 12 1-4 3-1h7l3 2-.5 3-4-1-5 1Z" fill="#8d6e6e"/>
      <path d="m44 12 4-.4v6l2 6 3 5-7-1-3-8Z" fill="#a17c74"/>
      <path d="m13 25 8-.5m10 3 3 .2m3-9 5-.5" fill="none" stroke="#e0bd9f" strokeWidth="1.4"/>
    </g>,
    <g>
      <path d="m2 14 8-4 9 2 8-5 12 3 4-2 10 1v21l-10 6-19 2-18-4Z" fill="#c2a59a"/>
      <path d="m2 16 10-3 8 2 7-4 10 2-7 4-7 2-7 5-12 1Zm32 4 8-5 11-1v8l-11 1-7 5-12 2 2-5Z" fill="#9e8180"/>
      <path d="m3 24 12-2 9-5 9-3-5 7-10 4-5 5-9 2Zm31 4 7-4 12-1-2 7-9 5-12 .5Z" fill="#7f727a"/>
      <path d="M40 12q-12 5-7 7t1 5c-3 2-11 1-13 4-1.5 2 9 3 7 7l-3 3-10-2c11-4-1-4-1-8 .5-5 12-4 16-6 2-1-3-2-2-4 2-2 7-5 12-6Z" fill="#597f7d"/>
      <path d="M32 23q-2 2-7 2m-4 5 4 2" fill="none" stroke="#bbd0be" strokeWidth="1.35"/>
      <path d="m5 18 8-2m-7 11 4-.7m33-8 8-1" fill="none" stroke="#ddc0a6" strokeWidth="1.2"/>
    </g>,
  ],
} satisfies Record<TerrainKind, FeatureSet>;

export default function LandscapeGlyph({ park, index }: { park: TerrainKind; index: FeatureIndex }) {
  return <svg className="landscape-glyph" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 56 42"
    width="56" height="42" aria-hidden="true" focusable="false" strokeLinecap="round" strokeLinejoin="round">
    {illustrations[park][index]}
  </svg>;
}
