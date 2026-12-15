# Tomaszowo

Ride a motorbike through a small Polish village on a summer morning in 1999. It runs in the browser.

**Play: https://kjanus03.github.io/tomaszowo/**

You need a computer with a keyboard and a current Chrome, Edge or Firefox. The first visit downloads about 8 MB.

| Key | What it does |
| --- | --- |
| W A S D or arrows | ride |
| Space | slide the rear wheel |
| Q, or click | throw a bottle |
| E | do whatever the prompt says |
| M, or click the small map | open the map |
| N | day or night |
| V | sound on or off |

## Run it yourself

Needs Node 24.

```
npm ci
npm run dev     # local server
npm test        # rules: physics, people, bottles, map
npm run e2e     # the whole game in Chromium; run "npx playwright install chromium" once first
npm run build   # finished page in dist/
```

The live page is the finished build on the `gh-pages` branch. A push to `main` alone does not change it.

## What is where

- `public/world/` holds the village: terrain, buildings, trees, lamps and the drawn map. It is exported from a separate modelling project, so edit it there rather than here.
- `src/tune.ts` holds the numbers behind the feel of the ride, such as speed, grip, camera and shake.
- `src/bike.ts`, `people.ts`, `bottles.ts`, `loose.ts` hold the rules. They draw nothing, which is why they can be tested.
- `src/scene.ts`, `shaders.ts`, `post.ts` hold the picture.
- `src/sound.ts`, `music.ts` make all sound in the browser. There are no audio files.

## Data and credits

- Terrain, LiDAR, aerial photos and BDOT10k: [GUGiK](https://www.geoportal.gov.pl)
- Roads and buildings: © [OpenStreetMap](https://www.openstreetmap.org/copyright) contributors, ODbL
- Paving and lamps: Powiat żagański
- Typefaces: Anton and Barlow Condensed, SIL Open Font License
- Drawing library: [three.js](https://threejs.org), MIT

The people, the brands on the bike and everything anyone says are made up.
