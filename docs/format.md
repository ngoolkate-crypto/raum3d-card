# Formats

All lengths are metres. Plan axes: x to the right, y up the plan.

## extras.json (input of the converter)

`{ "floors": [ … ] }`, lowest floor first. Per floor:

| Field | Meaning |
|---|---|
| `id`, `name`, `short` | `short` is the label of the button |
| `plan` | Path of the saved `get_plan_structure` answer |
| `offset` | `[x, y]` added to this floor so that floors line up |
| `rooms` | List of rooms, see below. Left out: the rooms of the plan |
| `virtual` | `[[[x,y],[x,y]], …]` invisible borders: close gaps in walls or divide an open-plan room |
| `walls` | `{ "<wall id>": { "height": 0.95 } }`, such as railings |
| `openings` | `{ "<opening id>": { "sensor": "binary_sensor.…", "cover": "cover.…" } }` |
| `skip` | Fixture ids to leave out |
| `skipBelowHeight` | Leaves out rugs that are only painted floor, up to this height |
| `ground` | Outline of the lawn |
| `devices` | See below |

**Room:** `id`, `name`, `at` (any point inside) or `poly` (own outline, for a terrace), `floor` (`wood`, `tile`, `concrete`, `deck`, `paving`), `color`, `wall`, `temp` and `hum` (sensor entities), `outside`, `view` (camera direction in degrees), `group`. Rooms with the same `group` share their lamps' light.

**Device:** `e` (entity), `room`, `at`, `h` (height), `name`, `icon`, `k`. Kinds: lamps `table`, `floor`, `point`, `spot`, `strip`; others `climate`, `cover`, `media`, `contact`, `leak`, `motion`, `camera`.

## house.json (output, read by the card)

Per floor `rooms` with `poly`, `walls` (`a`, `b`, thickness `t`, rooms `l`/`r` left and right of a→b, openings `o`), `items` (kind `k`, `at`, size `s`, `rot`, elevation `e`, colour `c`), `stairs`, `devices`.
