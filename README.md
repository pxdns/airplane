<p align="center"><img src="public/logo.svg" alt="Firefly Air Race" width="480"></p>

<p align="center">Race 137 real aircraft over a moonlit cloud deck, from the Wright Flyer to the A380, Concorde and the X-15.</p>

<p align="center">
<img alt="137 aircraft" src="https://img.shields.io/badge/aircraft-137-ffe14d?style=flat-square&labelColor=0a0f1e">
<img alt="three.js r147" src="https://img.shields.io/badge/three.js-r147-e8eefb?style=flat-square&logo=threedotjs&logoColor=white&labelColor=0a0f1e">
<img alt="Vite 8" src="https://img.shields.io/badge/Vite-8-a98bff?style=flat-square&logo=vite&logoColor=white&labelColor=0a0f1e">
<img alt="JavaScript" src="https://img.shields.io/badge/JavaScript-ES_modules-f7df1e?style=flat-square&logo=javascript&logoColor=white&labelColor=0a0f1e">
<img alt="WebGL" src="https://img.shields.io/badge/WebGL-GLSL-ff6a4d?style=flat-square&logo=webgl&logoColor=white&labelColor=0a0f1e">
<img alt="Ready for Vercel" src="https://img.shields.io/badge/Vercel-ready-ffffff?style=flat-square&logo=vercel&logoColor=white&labelColor=0a0f1e">
</p>

<p align="center"><a href="https://vercel.com/new/clone?repository-url=https%3A%2F%2Fgithub.com%2Fpxdns%2Fairplane"><img src="https://vercel.com/button" alt="Deploy with Vercel"></a></p>

![The front page](docs/front.jpg)

| Above the clouds | Over the fields |
| --- | --- |
| ![Concorde above the clouds](docs/clouds.jpg) | ![A Constellation over lavender](docs/fields.jpg) |

![The hangar](docs/hangar.jpg)

## What you can do

- **Pick a grid** of up to ten from 79 jets, 34 turboprops, 15 propliners, 2 supersonic airliners and 7 legends. Search, filter, or take a ready-made set.
- **Fly it** with a throttle, a touch stick or the keyboard, and four cameras.
- **Choose the race:** side by side, handicap, or true speed.
- **Choose the sky:** night or sunset, above the clouds or low over the fields.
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
| `npm test` | Checks the aircraft data |

## Deploy to Vercel

Import this repo at [vercel.com/new](https://vercel.com/new) and press Deploy. `vercel.json` already sets the framework, build command and output folder. There are no environment variables to add. After that, every push to `main` deploys.

## How it works

| File | Job |
| --- | --- |
| `src/fleet.js` | The aircraft data, plus the wing, tail and engine geometry shared by the 3D models and the hangar outlines |
| `src/airliner.js` | Builds an airliner from its length, span, body width, wing sweep and engine layout |
| `src/models.js` | Hand-built models (Concorde, DC-3, Spitfire, SR-71 and others) and the modelling tools |
| `src/world.js` | Sky, moon, clouds, city lights, fields, trees and fireflies |
| `src/main.js` | Page, race rules, cameras, controls and sound |

There are no downloaded models or textures. Every shape and surface is made in code.

To add an airliner, add one row to `src/fleet.js`. The 3D model, outline, hangar card and race entry follow from it.

## About the figures

- **Speed** is the certified maximum operating Mach number for most jets, converted at 1,062 km/h for Mach 1 above 11 km. Other types use a published maximum or maximum cruise speed.
- **Checked:** 64 of the 137 were compared with a reference, mainly [OpenAP](https://github.com/junzis/openap), [pycontrails](https://github.com/contrailcirrus/pycontrails), Wikipedia, NASA, the Smithsonian and manufacturer pages. They have `checked: true` in the data.
- **Not yet checked:** the other 73 are well-known published figures that still need a second look. Corrections are welcome.
- **Scope:** airliner types that entered service, one main version each or a few for big families, plus two still in testing. It is not every sub-variant ever built.
- **Shapes** follow real dimensions and layouts but are simplified. Paint schemes are invented.
- Flying at those speeds near the ground is fiction.
