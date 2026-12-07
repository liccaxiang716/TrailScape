# TrailScape

[Open TrailScape](https://liccaxiang716.github.io/TrailScape/)

Explore seven landscapes in 3D or compare two or three with synchronized rotation, zoom and overhead views. Yosemite and Joshua Tree also offer mapped walks, a personalized planner, on-trail discovery and a pocket guide.

## Run locally

The application source is in [app/](app/). From that directory, run `npm ci` and `npm run dev`. Use Node.js 20.19 or newer.

## Update GitHub Pages

GitHub Pages serves the compiled client from the root of `main`. From the repository root, run these commands after changing the source:

```sh
(cd app && npm ci && npm test && npm run build)
rsync -a --exclude='.vite/' app/dist/client/ ./
```

Commit the source and generated files together. Pages publishes that revision at the share link above. Static files, including maps and audio, load from GitHub Pages. Sign-in, saved journeys and community observations use the existing TrailScape API.
