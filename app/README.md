# TrailScape

TrailScape is a Personalized Landscape Experience System. Hikers explore terrain in 3D, build a walk around places they care about, carry a field guide, unlock stories by visiting, and leave an observation at the same place. Route geometry comes from the National Park Service and OpenStreetMap.

## GitHub Pages

The [public app](https://liccaxiang716.github.io/TrailScape/) serves its client, terrain models, imagery and audio from this repository. See the [repository instructions](../README.md) to update the published build.

Account sign-in goes through the existing Sites identity provider and returns to the same GitHub Pages tab. Both addresses use the same database for saved journeys, verified visits, and notes. Practice journeys use each address’s browser storage.

## Working platform

- Anyone can explore four walks in Yosemite and four in Joshua Tree, and read notes at each stop. The library compares two or three of its seven landscapes side by side, with model miniatures, named walks, route facts, shade, terrain, and discovery opportunities. Five entries offer landscape previews with official park information.
- **Along the Way** places landscape cues on the terrain and the geographic map. Tap a pin to see the place, distance, approximate walking time, a short observation, and its public notes. Curated stories open through a location check-in or in private practice.
- **Take This Map With You** opens a two-sided field guide with the planned pauses, map, start/finish, a discovery register and writing space. Landmarks, discoveries, public observations and route facts are independent print options. **Print Map** uses double-sided landscape Letter or A4, short-edge flip, then two folds. **Save Offline** downloads one self-contained HTML guide.
- Sign in with ChatGPT to save private journeys across devices. Sites supplies identity; there is no separate password database.
- Plans, fragments, and reflections belong to the signed-in account. Debounced writes show loading, saving, saved, failure, and revision-conflict states. Pending device drafts are scoped to the account and trail.
- On-trail discovery requires an explicit device-location check-in. The server checks a fresh fix (within 120 seconds, no more than 30 seconds in the future), accuracy within 60 metres, and proximity within 60 metres of the curated stop. Device reports can be inaccurate or spoofed; these are proximity checks, not physical-presence guarantees.
- Collect each stop’s guide fragment and check in at the trailhead to complete a journey. Preview playback never creates visits.
- Community posts are durable shared data. Authors are derived from the authenticated account and public display name. Publishing requires a stored check-in at that stop. Visitors can read without signing in or unlocking stories.
- Notes support a compressed JPEG, PNG, or WebP photo, deletion by the author, reports, and moderator hide/restore. The API limits note publishing to five in a rolling minute and uploads to 350 KiB with a 50-photo account quota. Unattached and hidden photos are not public.
- Reset clears only the selected private journey and its visits. Published notes remain shared and can be deleted individually.
- **Simulate on trail** opens the manual on-trail practice directly from the route, preview, ready screen or map summary, without sign-in or GPS. Simulate arrivals, reveal stories, collect fragments and return to the trailhead; Restart simulation clears practice progress while keeping its notes, reflection and preferences.
- Practice mode keeps the original browser-local experience under separate, trail-specific keys. Its example notes, manual arrivals, and observations are labelled private practice and are never imported as real visits or published automatically.

## 3D photo walks

Open **3D photo walks**, choose a trail, and open a shared scene or a local Gaussian-splat SPZ or PLY file. The viewer supports keyboard, mouse and touch movement. An imported scan stays in the browser. Photographic scenes have their own local coordinates. The geographic route and check-in locations use the published trail geometry.

To enable generation, configure `WORLDLABS_API_KEY` as an encrypted Sites runtime variable with a funded Atlas project. By default, signed-in hikers can generate scenes using that project’s credits. Set `WORLDLABS_CREATOR_EMAILS` to a comma-separated list to limit generation to selected creators. The project owner can also set a monthly spend limit in Atlas. [World Labs projects and API keys](https://docs.atlas.worldlabs.ai/projects-and-api-keys)

A creator selects one to four overlapping JPEG or PNG photos of the same spot, then confirms generation. Atlas estimates the camera positions and depth and reconstructs a Gaussian splat. A single-photo job uses generated neighboring views. The finished SPZ is copied to the Site’s R2 storage. The creator can share that scene on the trail or unpublish it. Source photos are sent to the Atlas project and are excluded from the public gallery. [Atlas scene reconstruction](https://docs.atlas.worldlabs.ai/scene-to-splats) · [Spark rendering](https://docs.atlas.worldlabs.ai/rendering-with-spark)

## Run and build

Use Node.js 20.19+ and Python 3 for the transactional SQLite tests.

```sh
npm ci
npm run dev
npm test
npm run build
```

The Vite dev server previews the interface. Hosted identity, D1, and R2 are available on the Sites deployment; local Vite has no account API, so choose **Practice on this device** for local exploration. API and React integration tests use an isolated in-memory SQLite database and simulated dispatch identity; they never create production records.

`npm run build` emits Vite assets in `dist/client` and a self-contained Cloudflare Worker module at `dist/server/index.js`. Public assets are gzip-compressed into the Worker, avoiding an undeclared filesystem or asset binding. The source manifest preserves the existing Sites project ID and declares D1 as `DB` and R2 as `BUCKET`.

Generate schema migrations with `npm run db:generate`. Commit `db/schema.ts`, SQL migrations and Drizzle metadata together. Applied migrations must remain immutable. The Sites packaging helper includes migration files in deployment metadata and applies them before the Worker is published. No runtime request creates tables.

Configure `MODERATOR_EMAIL` as a secret runtime environment variable in Sites. It identifies the owner moderator by authenticated email; email is never stored in the application database or exposed in public profiles. Secrets and account data are excluded from source archives.

## Components and storage

- `src/platform`: session provider, typed API client, journey save/conflict queue, public community repository, account/journey/moderation panels.
- `src/location`: explicit GPS opt-in, lifecycle/error handling, proximity eligibility, and the check-in panel. Watchers stop and discard the raw fix when leaving on-trail mode.
- `src/components/GeographicMap.tsx`: online basemaps, sourced trail context, route and stop markers, a separate blue device marker and accuracy circle. Device mode never uses the preview marker as a real position.
- `src/components/CommunityPanel.tsx`: independent public feed, loading/empty/error states, pagination, deletion and reports.
- `src/planning/trailPlan.ts` builds an interest- and time-matched schedule shared by the interactive route, simulation and physical guide. `src/components/RoutePlan.tsx` shows the selected walk’s mapped legs, access information, official conditions and GPX links.
- `src/components/PaperGuide.tsx` and `PaperRouteMap.tsx` render and export the same foldable sheets. `src/maps/data/paper-*.json` records the USGS 3DEP relief, contour intervals and context sources used in the self-contained map.
- `server/api.ts`: authorization, validation, revision control, check-ins, shared notes, image visibility, rate limits and moderation.
- `db/schema.ts`, `drizzle/`: profiles, private journeys, visit evidence, notes, media metadata, reports and rate buckets. Photos reside in R2.
- `worker/index.ts`, `scripts/build-worker.mjs`: Worker API/static dispatch and build packaging.

Sites dispatch validates the visitor and injects `oai-authenticated-user-id` and email. Keep this Worker behind the Sites boundary; do not expose a separate origin accepting untrusted identity headers. Writes must be same-origin and account-owned. SQL uses prepared statements. The browser cannot choose an author or supply an authoritative unlocked state.

Raw latitude/longitude and continuous tracks are not stored. A check-in retains the account, stop, time, device accuracy, distance and method. The UI requests GPS only after an explicit action and sends one current fix on check-in. Private plans/reflections are separate from public notes. New live feeds start empty; illustrative seed notes are shown only in practice mode.

## Active routes and provenance

**Lower Yosemite Fall Loop:** official NPS headline 1 mile, about 30 minutes, easy, about 50 feet gain. The 505-point source trace assembles 20 connected segments into a 1,558.151 m / 0.968 mi closed loop. Nearby trail context contains 240 NPS features. [Official guide](https://www.nps.gov/yose/planyourvisit/lowerfalltrail.htm).

**Barker Dam Loop, Joshua Tree:** official NPS headline 1.1 miles, 30–45 minutes, easy, about 50 feet gain. The complete 549-point walk is 2,037.870 m / 1.266 mi, including a repeated access-path return omitted from the original source feature. A documented 0.617 m junction normalization joins that mapped access path within the source positional accuracy. The UI distinguishes mapped and official lengths. Five nearby NPS trails supply context. [Official guide](https://www.nps.gov/jotr/planyourvisit/barker-dam-trail.htm).

| Additional walk | Park | Park distance | Mapped track | Park walking time |
|---|---|---:|---:|---:|
| Mirror Lake out and back | Yosemite | 2 mi | 1.915 mi | 1 hr |
| Vernal Fall Footbridge | Yosemite | 1.6 mi | 1.762 mi | 1–1½ hr |
| Top of Vernal Fall via Mist Trail | Yosemite | 2.4 mi | 3.027 mi | 3 hr |
| Skull Rock Nature Trail | Joshua Tree | 1.7 mi | 1.708 mi | 1–2 hr |
| Mastodon Peak Loop | Joshua Tree | 2.4 mi | 2.335 mi | 2–3 hr |
| Ryan Mountain | Joshua Tree | 3 mi | 2.847 mi | 2–3 hr |

Six walks use NPS trail geometry. Skull Rock and Mastodon Peak use connected OpenStreetMap paths and road crossings. The Mastodon route follows the main loop past the optional summit spur. The park’s botanical guide lists this loop at 2.4 miles. Source links for each additional walk and stop coordinates are in `src/planning/walks.json`. Full-trail GPX files are in `public/geodata/`. Personal routes generate a GPX from their selected sections. [NPS Public Trails](https://mapservices.nps.gov/arcgis/rest/services/NationalDatasets/NPS_Public_Trails/FeatureServer/0) · [OpenStreetMap contributors](https://www.openstreetmap.org/copyright) · [Mastodon Peak botanical guide](https://www.nps.gov/jotr/learn/nature/cottonwood-spring-and-mastodon-peak-loop.htm)

The planner builds a return walk from mapped trail sections. Hikers can compare up to three qualifying walks within one park, including their route traces, planned pauses and time with stops. Hikers can combine a total time limit, round-trip distance limit, uphill comfort and must-see places. Up to three discovery interests and a top interest guide the choice of trail and how much time to spend at each stop. On mapped loops, a walk can use both approaches from the same trailhead. Incompatible places or limits produce an explanation. Each personal walk carries its own route geometry, GPX and journey progress.

The route preview and pocket guide give each numbered discovery a clue. In the field, checking in at that place unlocks the story. Hikers can collect it and read it again from their living map. Simulated visits stay on the device. Community observations can be read before arrival.

The live map uses attributed Esri and OpenStreetMap layers and retains bundled route geometry when tiles fail. The downloaded field guide includes the route, shaded relief, elevation contours, orientation, and any selected public note excerpts. GPX is available separately. Account saves, verified check-ins, and new public notes require connectivity.

## Illustrated field maps

The geographic route stages now open in a georeferenced **Field map**. Yosemite uses forest, meadow, river and granite colors; Joshua Tree uses warm sand, mapped desert cover, granite textures and Joshua-tree motifs. Each basemap shows the same selected route and discovery coordinates.

The Lower Yosemite Fall and Barker Dam illustrations follow clipped OpenStreetMap cover, water, roads, building footprints and selected physical facilities. The six additional walks use route-specific USGS terrain and contours. Trees and rocks are symbolic textures clipped to mapped cover, not surveyed individual objects. Named physical landmarks use restrained square symbols, distinct from numbered TrailScape story stops. Barker Pool is mapped as intermittent and receives a subdued dashed basin treatment; it is never shown as guaranteed open water.

**Layers** offers Field map, Topographic, Satellite and Street views, with nearby NPS trails. The two illustrated loops also offer landmark and illustration toggles. Field mode adds actual USGS shaded relief beneath the vectors; online relief failure leaves the bundled geography and route visible. The map key explains symbols. Only the selected stop keeps its name open, reducing label collisions. Device GPS remains a separate blue position and accuracy circle.

A compact route summary offers official distance, walking time, gain, GPX download, trail start and distance-proportional section selectors for that walk. It does not fabricate an elevation profile. Expanded map mode supports Escape, focus containment and focus restoration. Along the Way also offers the tactile 3D terrain during route preview. Its route overlay uses the same trace and place coordinates as the geographic map.

Data and provenance are in `src/maps/data/` and matching `public/geodata/*field*` files, with OpenStreetMap ODbL attribution and original feature IDs. Regenerate with `python3 scripts/build-field-data.py`; check committed snapshots without network using `--check`. The generator uses two bounded OSM extracts and complete relevant multipolygons, clips geometry to local route surroundings, and simplifies by at most one metre. Data is a mapped snapshot, not a live statement about facility access, water levels, shuttle service or park conditions. The user's older park maps informed visual hierarchy, not current service claims.

- [OpenStreetMap attribution and license](https://www.openstreetmap.org/copyright)
- [USGS shaded-relief service](https://basemap.nationalmap.gov/arcgis/rest/services/USGSShadedReliefOnly/MapServer)

## Readability and verification

The interface uses cream reading panels, blue and terracotta park accents, orange routes, opaque map labels, larger body text, explicit journey stages and separate account/save/mode controls. Main reading and form text is 16px, supporting UI labels use a 12px minimum, and checked primary contrast pairs exceed 4.5:1. Local fonts are DM Sans and Instrument Serif under the SIL Open Font License.

Tests cover real SQLite migrations/transactions, two-account ownership, stale revisions and races, check-ins on all eight routes, author/idempotency/rate rules, photo visibility, moderation, reset semantics, actual React save hooks, explicit GPS lifecycle, Leaflet layers/cleanup, and complete app → API → SQLite journeys for the original two loops. The field-guide tests cover preference matching, comparison selection, spoiler-free map markers, public notes, two-sided print and self-contained offline exports. Production deployment also checks storage health and public read/auth boundaries.

Native browser preview is unavailable on the build Mac. Screenshot layout verification, hosted sign-in round trips and physical on-trail GPS accuracy remain manual pilot checks.

## California map sources

The walking line, printable guide, and GPX share the NPS trace for Lower Yosemite Fall and Barker Dam. To compare the bundled tracks with the current NPS GIS features, run `python3 scripts/check-california-tracks.py`. Barker Dam includes the mapped approach in both directions. Park guide distances and measured track lengths are labeled separately.

The walk models sample the USGS 3DEP GeoTIFFs used by the paper guide. The north-up grids contain elevations in decimeters, sampled at 101 by 86 nodes across the recorded bounds. The terrain mesh and the walking line share the same metric scale. Field-map artwork includes OpenStreetMap features where available. [USGS 3DEP](https://www.usgs.gov/3d-elevation-program) · [OpenStreetMap contributors](https://www.openstreetmap.org/copyright)

The library photographs show Tunnel View in Yosemite Valley (NPS / Cindy Jacoby) and Barker Dam (NPS / Hannah Schwalbe). [Yosemite photography](https://www.nps.gov/yose/index.htm) · [Barker Dam photography](https://www.nps.gov/jotr/planyourvisit/barker-dam-trail.htm)
