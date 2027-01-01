<div align="center">

# Raum 3D Card

**Live 3D room views for your Home Assistant dashboard**

[![CI](https://github.com/ngoolkate-crypto/raum3d-card/actions/workflows/ci.yml/badge.svg)](https://github.com/ngoolkate-crypto/raum3d-card/actions/workflows/ci.yml)
[![Licence: MIT](https://img.shields.io/badge/licence-MIT-a8561f)](LICENSE)
[![Home Assistant 2024.8+](https://img.shields.io/badge/Home%20Assistant-2024.8%2B-41bdf5)](https://www.home-assistant.io/)

[**Try the live demo**](https://ngoolkate-crypto.github.io/raum3d-card/) · [Install](#install) · [Create the house file](#create-the-house-file) · [Deutsch](README.de.md)

![The example home in the evening with its lamps on](docs/images/hero.png)

</div>

When a lamp is on at home, it glows in the card too. Tap a room to look inside, switch its lamps and turn it with one finger. A converter builds the 3D home from a WalkMyPlan floor plan.

*All pictures show an invented example home.*

<img src="docs/images/demo.gif" align="right" width="300" alt="Opening the living room, turning it and switching a lamp">

## What it does

- Tap a room and it opens on its own; walls towards you drop away as you turn it.
- Lamps glow in their real colour and brightness, and their light stays in the room.
- Blinds and doors with a sensor move with their state. A leak sensor turns its room red.
- The mood follows the sun: bright by day, warm in the evening, dark at night.
- Tap a lamp to switch it, hold it for details. Everything else only opens its details, so no blind or garage moves by accident.
- Nothing is drawn while nothing changes. English and German.

<br clear="right">

![Living room by day, bedroom in the evening, kitchen at night](docs/images/rooms.png)

## Install

1. Add `ngoolkate-crypto/raum3d-card` in the Marketplace (HACS before Home Assistant 2026.11) as a custom repository, type *Dashboard*, and install it.
2. Create your house file (below) and copy it to `/config/www/house.json`.
3. Add the card, best in a view of type *panel*:

```yaml
type: custom:raum3d-card
house: /local/house.json
```

**Files there are public: anyone who can reach your Home Assistant address can open `/local/` files without signing in.** To keep the floor plan behind the login, put the house data straight into the card (`house: { floors: [...] }`) instead.

`dist/raum3d-card.js` contains three.js and loads nothing from the internet. `dist/raum3d-card.cdn.js` is small and loads three.js from jsDelivr.

| Option | Default | |
|---|---|---|
| `house` | required | House data, path of a JSON file, or a name registered in `window.raum3dHouses` |
| `start` | first floor | Floor id, or `house` for all floors |
| `room` | – | Open with this room |
| `mode` | `auto` | `auto`, `day`, `evening`, `night` |
| `height` | screen height | Any CSS height |

## Create the house file

![Floor plan lines beside the finished 3D view](docs/images/plan-to-3d.png)

1. Ask an assistant connected to WalkMyPlan for `get_plan_structure` of each floor and save each answer as a JSON file.
2. Write `extras.json`: room names, floor coverings and which device stands where. Start from [`examples/demo-extras.json`](examples/demo-extras.json); all fields are in [`docs/format.md`](docs/format.md).
3. Convert:

```bash
node tools/walkmyplan-to-raum3d.mjs extras.json > house.json
```

Your house file shows rooms, doors and windows of your home. Keep it out of public repositories; `.gitignore` already excludes `house.json` and `extras.json`.

## Limits

- No editor: the house is described in JSON.
- Furniture is rebuilt from simple shapes, not copied from WalkMyPlan.
- At most 10 glowing lamps per light group.
- Only U-shaped stairs are converted.

## Development

`npm ci`, `npm test`, `npm run build`. `npm run site` refreshes the demo page in `docs/`, `tools/images.py` renders the pictures. `test/interact.py` and `test/shot.py` check the card in Chrome (Python with Playwright).

Not affiliated with Home Assistant or WalkMyPlan. MIT licence; three.js is MIT, © three.js authors.
