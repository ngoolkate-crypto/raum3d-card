# Raum 3D Card

Cosy, live 3D room views for Home Assistant, plus a converter that turns a WalkMyPlan floor plan into the card's house file.

![Example home by day and in the evening](docs/preview.png)

*The home in the pictures is invented.*

- Tap a room and it opens on its own; walls towards you drop away as you turn it.
- Lamps glow in their real colour and brightness, and their light stays in the room.
- Blinds and doors with a sensor move with their state. A leak sensor turns its room red.
- The mood follows the sun: bright by day, warm in the evening, dark at night.
- Tap a lamp to switch it, hold it for details. Everything else only opens its details, so no blind or garage moves by accident.
- Nothing is drawn while nothing changes. English and German.

## Install

1. Add this repository in the Marketplace (HACS before Home Assistant 2026.11) as a custom repository, type *Dashboard*, and install it.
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

`npm ci`, `npm test`, `npm run build`. `test/interact.py` and `test/shot.py` check the card in Chrome (Python with Playwright).

Not affiliated with Home Assistant or WalkMyPlan. MIT licence; three.js is MIT, © three.js authors.
