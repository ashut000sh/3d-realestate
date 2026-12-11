# 3D pipeline: from a LiDAR scan to the tour on the website

How the scan team prepares a property's 3D model so the website's Tour screen (and its
**Measure** and **Floors** tools) work properly.

## 1. Capture

Scan every room and the stairs with the LiDAR scanner. Keep doors open between rooms, and scan
each storey fully before going up, so the storeys line up in one model.

## 2. Export rules

Export **one binary glTF file (`.glb`)** per property.

| Rule | Why |
|---|---|
| **Metres**: 1 unit = 1 m | The Measure tool reads distances straight from the model |
| **Y is up**, ground floor at about Y = 0 | Floors are found by height |
| Under **25 MB** (aim for 5–15 MB) | Buyers on mobile data; the upload limit |
| Textures: JPEG/WebP, 2048 px or smaller | Download size and phone memory |
| No cameras or lights in the file | The viewer sets its own |

## 3. Name the storeys (multi-storey homes)

So that buyers can press **Floors** to pull the storeys apart, put each storey under its own
**top-level node** named by its level number:

```
Scene
├── Level_1      ← ground floor (rooms, floor slab, furniture, stairs going up)
├── Level_2      ← first floor
└── Level_3      ← second floor / roof terrace
```

- Accepted names (any capitals): `Level_1`, `Level-1`, `Level 1`, `Floor_1`, `Floor_01`, `L1`.
  Level 1 is the **ground floor**.
- A single root node around all levels is fine (`Scene › House › Level_1 …`).
- Put the **stairs** in the level they start from.
- Optional: add glTF **extras** to a level node to set its label, for example
  `{ "summary": "2 bedrooms · bath" }`. Without it, the label says "Ground floor", "1st floor", …
- Single-storey homes: no naming needed. The Floors button only appears when there are
  2 or more levels.
- **Roof:** if the top named level rises less than 2.2 m (`LEVEL_GAP_M`) above the top of the
  level below (roof slab, solar panels, parapet), it is labelled **Roof** instead of "2nd floor".
- Any other top-level node (e.g. `Site` for the garden and street) is not a level: it is never
  lifted, faded or hidden. Nodes without any mesh are never levels either.
- In the Floors view, picking one level **hides the levels above it** (so its rooms are clear from
  above) and fades the ones below. "All" shows everything again.

### Walk start points (optional)

The **Walk** button (or P) puts the visitor inside the home in first person. Add **empty nodes**
(no mesh) to choose where they start; each also becomes a quick-jump button:

| Node | Button | Put it |
|---|---|---|
| `Spawn_Outside` | Outside | on the path in front of the entrance |
| `Spawn_Level_1` | Ground floor | just inside the front door (Walk starts here) |
| `Spawn_Level_2` | Upstairs | on the upper landing |

The node's **position is the feet on the floor** (the viewer adds 1.6 m eye height) and its
**rotation is the facing direction** (with no rotation, the visitor looks towards −Z). Without any
`Spawn_*` node, Walk starts in the middle of the lowest floor.

For walking to work well: keep doors **open** (a closed door is a wall), keep stair risers at
**0.4 m or less**, and leave at least ~0.8 m clear in doorways. Glass, curtains, plants, rugs and
lights are not solid; everything else is (`client/src/pages/Tour/walkMode.js`). Anything up to
0.4 m high counts as a step, so very low furniture (a coffee table, a sun lounger) can be stepped
onto; taller things block, table tops and seats included.

### If the levels aren't named

The viewer then finds the levels by height (`client/src/pages/Tour/tourLevels.js`):

1. Floor-like slabs (thin, covering at least a quarter of the house's footprint) mark where a
   level may start. A new level starts when a slab is more than **2.2 m** (`LEVEL_GAP_M`) above
   the start of the current level, so a ceiling and the floor just above it count as one start.
2. Every part goes to the highest level that starts at or below its lowest point, so parts that
   span storeys (stairs, tall outer walls) stay with the level they start on.
3. A "level" with nothing at least 1.5 m tall (only a ceiling or roof slab) is folded into the
   one below, so single-storey homes never get a Floors button.

This works for clean models, but **naming the levels is more reliable**, especially for split
levels, mezzanines and sloping sites. Please name them.

## 4. Check before publishing

1. Open the file in a glTF viewer (e.g. <https://gltf-viewer.donmccurdy.com/>): right way up,
   right size, nothing missing.
2. Measure a known wall in the viewer: a 4 m wall should read about 4 m.
3. For multi-storey homes, check the level nodes are named as above.

## 5. Publish

Admin dashboard → **Scan queue** → the request → **Upload tour & publish** → choose the `.glb`.
The listing goes live with its tour (`server/uploads/tours/<id>.glb`).

## Sample models

`npm run tours` builds simple box models into `client/public/tours/` for development and the
demo (they are git-ignored):

| File | Used by (seed data) | Shows |
|---|---|---|
| `house.glb`, `apartment.glb`, `room.glb`, `office.glb` | most listings | single storey: no Floors button |
| `house-two-storey.glb` | 3BHK house in Budhanilkantha | levels **named** `Level_1` / `Level_2`, with `summary` extras |
| `townhouse.glb` | Newari house in Patan | 3 storeys, **unnamed**: levels are auto-detected |

One more sample is **not** made by `npm run tours`:

| File | Used by (seed data) | Shows |
|---|---|---|
| `aawas-eco-villa.glb` (5.5 MB) | Eco Villa (sample tour) | a detailed procedural two-storey house with textures, glass and a garden: nodes `Site`, `Level_1`, `Level_2`, `Level_3` (shown as **Roof**) and Walk start points `Spawn_Outside`, `Spawn_Level_1`, `Spawn_Level_2`; about 39 × 34 m with the street |

It is built procedurally in code (not a scan, not a real property). Put the file in
`client/public/tours/` yourself; without it, that listing's tour shows "We couldn't open this tour".
Its three listing photos (`server/db/seed-assets/listings/eco-villa-sample-tour/`) are renders of
the model taken in the tour viewer.
