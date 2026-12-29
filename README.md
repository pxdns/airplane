<p align="center"><picture><source media="(prefers-color-scheme: dark)" srcset="public/logo-dark.svg"><img src="public/logo-light.svg" alt="Firefly Air Race" width="420"></picture></p>

<p align="center">Watch the world's airliners on a globe, compare your flight's speed, and race 163 real aircraft.</p>

<p align="center">
<img alt="163 aircraft" src="https://img.shields.io/badge/aircraft-163-2742ff?style=flat-square&labelColor=17181a">
<img alt="Live ADS-B data" src="https://img.shields.io/badge/live_data-ADS--B-2742ff?style=flat-square&labelColor=17181a">
<img alt="three.js r147" src="https://img.shields.io/badge/three.js-r147-f3f3ee?style=flat-square&labelColor=17181a&logo=threedotjs&logoColor=white">
<img alt="Vite 8" src="https://img.shields.io/badge/Vite-8-f3f3ee?style=flat-square&labelColor=17181a&logo=vite&logoColor=white">
<img alt="JavaScript" src="https://img.shields.io/badge/JavaScript-ES_modules-f3f3ee?style=flat-square&labelColor=17181a&logo=javascript&logoColor=white">
<img alt="WebGL" src="https://img.shields.io/badge/WebGL-GLSL-f3f3ee?style=flat-square&labelColor=17181a&logo=webgl&logoColor=white">
<img alt="Ready for Vercel" src="https://img.shields.io/badge/Vercel-ready-f3f3ee?style=flat-square&labelColor=17181a&logo=vercel&logoColor=white">
</p>

<p align="center"><a href="https://vercel.com/new/clone?repository-url=https%3A%2F%2Fgithub.com%2Fpxdns%2Fairplane"><img src="https://vercel.com/button" alt="Deploy with Vercel"></a></p>

<picture><source media="(prefers-color-scheme: dark)" srcset="docs/front-dark.jpg"><img src="docs/front-light.jpg" alt="The front page"></picture>

## Pages

| Page | What it is |
| --- | --- |
| [Globe](globe.html) | Airline flights around the world, with a line from each aircraft to where it is going, and the distance left |
| [Flights](flights.html) | The same flights as a list you can search and sort by distance, speed, height or landing time |
| [Compare](compare.html) | Type a flight number and see its speed right now against Concorde, the SR-71 or anything in the hangar |
| [Nearby](nearby.html) | A scope of the airliners around one city |
| [Hangar](hangar.html) | 163 aircraft with their figures |
| [Race](fly.html) | Pick your aircraft and rivals, then take off |

| Racing at night | Racing over the fields |
| --- | --- |
| ![Concorde and rivals above the clouds](docs/clouds.jpg) | ![An F-22 over lavender at night](docs/fields.jpg) |

## What you can do

- **Pick your aircraft** on the Race page, or change it mid-race. Record breakers, supersonic and military types have their own tabs.
- **Story: The Long Valley.** Seven chapters on foot and in the air. Walk around Firefly Field, talk to the people who live there, qualify on the rifle range, fly a check ride, then defend the place. Cutscenes, homes to buy, a hotel to fly to, and a world map. Progress is kept in the browser. On the range the front camera can watch for flinching: frames are compared in memory on the device and never stored or sent.
- **Cockpit view** with working instruments, and a radio that plays live stations found through [Radio Browser](https://www.radio-browser.info).
- **Steer by moving**: the mouse is captured on a computer, and a phone steers by tilting.
- **Real flight model** in free flight. Each aircraft has its own weight, wing and engines, so a Cessna floats, a jumbo is slow to answer, and Concorde needs room. Pull too hard when slow and it stalls.
- **Explore freely.** An endless valley with fields, hills, cliffs and three lakes, from the treetops to above the clouds, at sunset, by day or at night. Twelve hot-air balloons are hidden around it, shown on a live map. Let go of the stick and the aircraft levels itself.
- **Dogfight** in anything from a Phantom to a jumbo: guns that overheat, homing missiles, an aiming circle that leads the target, pilots on both sides, damage, smoke and explosions.
- **Real motion blur** worked out per pixel, and an over-the-shoulder camera.
- **Colour looks**: Cinematic, Vivid or Natural, with sun shafts through the clouds.
- **Fly through the rings** in side by side races. Each gives a burst of speed, stronger for several in a row, so a well-flown jumbo can beat a faster jet. Your best times are kept in your browser.
- **Challenge a friend** with a link that carries the same planes, course and time to beat.
- **Pick a grid** of up to ten from 79 jets, 34 turboprops, 15 propliners, 2 supersonic airliners, 28 military aircraft and 5 legends. Search, filter, or take a ready-made set.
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
| `npm run data -- <folder>` | Rebuilds the route table from a copy of the Virtual Radar Server standing data |
| `npm test` | Checks the aircraft data and the live feed |

## Deploy to Vercel

Import this repo at [vercel.com/new](https://vercel.com/new) and press Deploy. `vercel.json` already sets the framework, build command and output folder. Leave the root directory as `./`. There are no environment variables to add. After that, every push to `main` deploys.

## How it works

| File | Job |
| --- | --- |
| `src/fleet.js` | The aircraft data, plus the wing, tail and engine geometry shared by the 3D models and the hangar outlines |
| `src/airliner.js` | Builds an airliner from its length, span, body width, wing sweep and engine layout |
| `src/military.js`, `src/fighter.js` | Military and record aircraft: their figures and shapes, and the builder that draws them |
| `src/picker.js` | The aircraft picker on the Race page |
| `src/challenge.js` | Rings, bursts and challenge links |
| `src/sound.js` | Plays the recordings by engine type, with distance, direction, Doppler and sonic booms |
| `src/flight.js` | The free flight model: thrust, lift, drag and gravity on each aircraft, stepped 60 times a second |
| `src/planes.json` | Mass, wing area, thrust or power for every aircraft, which make each one fly differently |
| `src/explore.js` | The dogfight's simpler handling, the balloons and the map |
| `src/combat.js`, `src/fx.js`, `src/sight.js` | The dogfight: rules, effects and gunsight |
| `src/story.js` | Story text, chapters, homes and saves |
| `src/stage.js`, `src/town.js` | Walking, talking, the range and cutscenes; the airfield, hotel, people and cockpit |
| `src/post.js` | Multisampled HDR rendering, bloom and tone curve for the race |
| `src/models.js` | Hand-built models (Concorde, DC-3, Spitfire, SR-71 and others) and the modelling tools |
| `src/world.js` | Sky, moon, clouds, city lights, fields, trees and fireflies |
| `src/race.js` | Race rules, cameras, controls and sound. Loaded at the first take-off |
| `src/studio.js` | The ink-on-paper aircraft behind the page |
| `src/globe.js`, `src/traffic.js` | The globe, and the worldwide flight data shared by three pages |
| `src/geo.js` | Distances, headings and the check that a route fits the aircraft |
| `src/live.js` | The nearby scope |
| `api/` | Vercel functions that ask the open networks and join routes |
| `src/pages/`, `partials/` | One script per page, and the shared header and footer |
| `src/hangar.js`, `src/state.js` | The aircraft index, and shared choices and theme |

There are no downloaded models or textures. Every shape and surface is made in code. Every sound is a real recording, listed in [`public/sounds/CREDITS.md`](public/sounds/CREDITS.md).

To add an airliner, add one row to `src/fleet.js` and its mass, wing area and thrust to `src/planes.json`. The 3D model, outline, hangar row, race entry and handling follow from them.

## Live flight data

Aircraft broadcast their own position by ADS-B radio, and volunteers receive and share it.

- **Positions** come from [adsb.lol](https://www.adsb.lol) (ODbL), with [airplanes.live](https://airplanes.live) as a backup for single flights and [OpenSky Network](https://opensky-network.org) to fill wide gaps. The last two are for non-commercial use.
- **"All flights" means all that volunteers can hear.** The globe asks for 70 circles of 250 nautical miles over busy airspace. Oceans and parts of Africa and Asia are thin.
- **Destinations are not broadcast.** Routes come from the CC0 [Virtual Radar Server standing data](https://github.com/vradarserver/standing-data), about 632,000 callsigns. A route is shown only if the aircraft is near that path and heading along it. If it is clearly flying the listed route backwards, the direction is swapped and the page says so.
- **Distances** are great-circle. Time left assumes the current speed over the ground.
- **Left out:** military aircraft, privacy addresses, owner-restricted aircraft and anything without an airline callsign.
- **Caching:** each region is cached for 4 minutes, OpenSky for 20, single flights for 20 seconds. In between, positions are moved along each aircraft's heading.

## About the figures

- **Speed** is the certified maximum operating Mach number for most jets, converted at 1,062 km/h for Mach 1 above 11 km. Other types use a published maximum or maximum cruise speed.
- **Record dates and speeds** come from Wikipedia's [flight airspeed record](https://en.wikipedia.org/wiki/Flight_airspeed_record) page. Shapes of the military aircraft are simplified.
- **Checked:** 144 of the 163 had both size and speed compared with a reference, to within about 2%. References include FAA and EASA type certificates, the FAA Aircraft Characteristics Database, an open table of [Wikipedia specifications](https://github.com/thwhitfield/Aircraft-Database), [OpenAP](https://github.com/junzis/openap), [pycontrails](https://github.com/contrailcirrus/pycontrails), NASA, the Smithsonian, the National Museum of the US Air Force and manufacturer pages. They have `checked: true` in the data. Sources often differ slightly, and top speeds depend on version and height.
- **Not yet checked:** for the other 19, no reference confirmed one of the figures, or references disagree. The hangar says so on each. Corrections are welcome.
- **Scope:** airliner types that entered service, one main version each or a few for big families, plus two still in testing. It is not every sub-variant ever built.
- **Shapes** follow real dimensions and layouts but are simplified. Paint schemes are invented.
- Flying at those speeds near the ground is fiction.
