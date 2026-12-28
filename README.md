<p align="center"><picture><source media="(prefers-color-scheme: dark)" srcset="public/logo-dark.svg"><img src="public/logo-light.svg" alt="Firefly Air Race" width="420"></picture></p>

<p align="center">Race 137 real aircraft, from the Wright Flyer to the A380, and see which of them are in the air right now.</p>

<p align="center">
<img alt="137 aircraft" src="https://img.shields.io/badge/aircraft-137-2742ff?style=flat-square&labelColor=17181a">
<img alt="Live ADS-B data" src="https://img.shields.io/badge/live_data-ADS--B-2742ff?style=flat-square&labelColor=17181a">
<img alt="three.js r147" src="https://img.shields.io/badge/three.js-r147-f3f3ee?style=flat-square&labelColor=17181a&logo=threedotjs&logoColor=white">
<img alt="Vite 8" src="https://img.shields.io/badge/Vite-8-f3f3ee?style=flat-square&labelColor=17181a&logo=vite&logoColor=white">
<img alt="JavaScript" src="https://img.shields.io/badge/JavaScript-ES_modules-f3f3ee?style=flat-square&labelColor=17181a&logo=javascript&logoColor=white">
<img alt="WebGL" src="https://img.shields.io/badge/WebGL-GLSL-f3f3ee?style=flat-square&labelColor=17181a&logo=webgl&logoColor=white">
<img alt="Ready for Vercel" src="https://img.shields.io/badge/Vercel-ready-f3f3ee?style=flat-square&labelColor=17181a&logo=vercel&logoColor=white">
</p>

<p align="center"><a href="https://vercel.com/new/clone?repository-url=https%3A%2F%2Fgithub.com%2Fpxdns%2Fairplane"><img src="https://vercel.com/button" alt="Deploy with Vercel"></a></p>

<picture><source media="(prefers-color-scheme: dark)" srcset="docs/front-dark.jpg"><img src="docs/front-light.jpg" alt="The front page"></picture>

| The A380 sheet | The hangar |
| --- | --- |
| ![The A380 drawn as ink on paper](docs/a380.jpg) | ![The hangar index in dark mode](docs/hangar.jpg) |

| Racing at night | Racing over the fields |
| --- | --- |
| ![Concorde above the clouds](docs/clouds.jpg) | ![A Constellation over lavender](docs/fields.jpg) |

## What you can do

- **Watch real traffic.** Pick a city and see the airliners around it now, matched to the aircraft in the hangar.
- **Pick a grid** of up to ten from 79 jets, 34 turboprops, 15 propliners, 2 supersonic airliners and 7 legends. Search, filter, or take a ready-made set.
- **Fly it** with a throttle, a touch stick or the keyboard, and four cameras.
- **Choose the race:** side by side, handicap, or true speed.
- **Choose the sky:** night or sunset, above the clouds or low over the fields. By default it matches the theme.
- **Light or dark:** the site follows your device, or use the switch in the header.
- **Play a part** with your own callsign and role. The tower will use them.

| Control | Keyboard | Touch |
| --- | --- | --- |
| Steer | Arrow keys or WASD | Stick |
| Look around | Drag | Drag |
| Zoom | Scroll | Pinch |
| Change camera | C | Chase button |
| Restart | R | Restart button |

## Run it

Needs Node 20.19 or newer.

```bash
npm install
npm run dev
```

| Command | What it does |
| --- | --- |
| `npm run build` | Builds the site into `dist/` |
| `npm run preview` | Serves that build locally |
| `npm run build:single` | Makes one self-contained HTML file in `dist-single/` |
| `npm test` | Checks the aircraft data and the live feed |

## Deploy to Vercel

Import this repo at [vercel.com/new](https://vercel.com/new) and press Deploy. `vercel.json` already sets the framework, build command and output folder. Leave the root directory as `./`. There are no environment variables to add. After that, every push to `main` deploys.

## How it works

| File | Job |
| --- | --- |
| `src/fleet.js` | The aircraft data, plus the wing, tail and engine geometry shared by the 3D models and the hangar outlines |
| `src/airliner.js` | Builds an airliner from its length, span, body width, wing sweep and engine layout |
| `src/models.js` | Hand-built models (Concorde, DC-3, Spitfire, SR-71 and others) and the modelling tools |
| `src/world.js` | Sky, moon, clouds, city lights, fields, trees and fireflies |
| `src/race.js` | Race rules, cameras, controls and sound. Loaded at the first take-off |
| `src/studio.js` | The ink-on-paper aircraft behind the page |
| `src/live.js`, `api/live.js` | The live scope, and the Vercel function that feeds it |
| `src/hangar.js`, `src/main.js`, `src/state.js` | The index, the page, and shared choices and theme |

There are no downloaded models or textures. Every shape and surface is made in code.

To add an airliner, add one row to `src/fleet.js`. The 3D model, outline, hangar row and race entry follow from it.

## Live flight data

Aircraft broadcast their own position by ADS-B radio. Volunteers receive it and share it through [adsb.lol](https://www.adsb.lol) (open data under the ODbL) and [airplanes.live](https://airplanes.live) (non-commercial use), which is the backup.

- The browser asks this site's own `/api/live`, which only accepts listed cities and ranges and caches each answer for 15 seconds, so the volunteer networks see few requests.
- Only airliner types in the hangar are kept. Military aircraft, privacy addresses and aircraft on the owner-restricted list are dropped, and registrations are never passed on.
- Coverage depends on volunteers, so some places look emptier than they are.
- The single-file build has no server, so its live section is switched off.

## About the figures

- **Speed** is the certified maximum operating Mach number for most jets, converted at 1,062 km/h for Mach 1 above 11 km. Other types use a published maximum or maximum cruise speed.
- **Checked:** 64 of the 137 were compared with a reference, mainly [OpenAP](https://github.com/junzis/openap), [pycontrails](https://github.com/contrailcirrus/pycontrails), Wikipedia, NASA, the Smithsonian and manufacturer pages. They have `checked: true` in the data.
- **Not yet checked:** the other 73 are well-known published figures that still need a second look. Corrections are welcome.
- **Scope:** airliner types that entered service, one main version each or a few for big families, plus two still in testing. It is not every sub-variant ever built.
- **Shapes** follow real dimensions and layouts but are simplified. Paint schemes are invented.
- Flying at those speeds near the ground is fiction.
