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

**Compressed files (optional).** The viewer also reads compressed geometry
(`EXT_meshopt_compression`) and compressed textures (KTX2 / Basis, `KHR_texture_basisu`). KTX2
textures stay compressed on the graphics card: about 4–6 times less graphics memory than JPEG,
so phones cope with bigger tours. Make them with
[gltfpack](https://github.com/zeux/meshoptimizer) and keep the node names and extras:
`gltfpack -i in.glb -o out.glb -cc -ce ext -tc -tq 10 -kn -km -ke -vpf` (add `-tl 2048` for the
phone version). The decoder for KTX2 textures is a copy of three's
`examples/jsm/libs/basis` in `client/public/basis/`: copy it again when `three` is upgraded.

**Baked scans.** If the light and shadows are baked into the textures (as in a photogrammetry or
LiDAR capture), export the materials as **unlit** (`KHR_materials_unlit`). The viewer then shows
those textures exactly as they are: no tone mapping and no real-time shadows on top.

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
lights are not solid (nor is any material whose name ends in `_leaf`); everything else is
(`client/src/pages/Tour/walkMode.js`). Anything up to
0.4 m high counts as a step, so very low furniture (a coffee table, a sun lounger) can be stepped
onto; taller things block, table tops and seats included.

### Guided walk-through (optional)

The **Guided** button (or G) takes the visitor through the home along a path you choose, room by
room, **at their own pace**: it starts at the first stop and only moves when they press **Next**
(Space or N) or **Back** (B), then walks them to that room and waits. It only shows for models that have the path: **empty nodes** named `Walk_<number>` or
`Walk_<number>_<room name>`, taken in number order.

| Node | What it is |
|---|---|
| `Walk_07` | a point the path goes through (in a doorway, round a corner, on the stairs) |
| `Walk_08_Living_room` | a **stop**: a room the walk stops at, shown as "Living room" |

- Each node's **position is the feet on the floor**, like the start points. The path is a smooth
  curve through all of them and is **not checked for walls**, so put the points where a person
  can walk: through the middle of doorways, at least ~0.3 m from walls and furniture, and a point
  at the bottom, the middle and the top of each flight of stairs.
- A stop with a **rotation** turns the view that way on arrival (like the start points); without one
  it looks the way the path arrived. From then on the visitor looks around themselves (drag, or the
  mouse); they can look around on the way too.
- Underscores in the room name become spaces. Walking with the keys or the joystick ends the
  walk-through, and the visitor walks on from there. Without any `Walk_*` node there is no Guided button, and Walk works as before.

**360° photos at the stops (optional).** Any node can carry a photo-real 360° picture, the way
Matterport tours do: put `"panorama": "<folder>/<name>.jpg"` in the node's glTF **extras**, the
path relative to the tour file. The picture is an equirectangular JPEG (2:1, e.g. 4096 × 2048),
taken at eye height (1.6 m) above the node, with its centre facing **−Z**. When a walking visitor
stands still within 0.3 m of the node, the picture fades in over the model (they can still look
around); when they move on it fades out. The guided walk-through stops are the natural spots,
because the guide stops exactly on them. `"panoramaDetailed"` (optional) is a sharper copy loaded
only together with the full-detail file (see below). Pictures of nearby spots load ahead of time
(`client/src/pages/Tour/panoramas.js`).

**360° walkthrough (optional).** When the photo spots also say which spots are next to them, the
tour gets a **360°** button (or V): the visitor tours the home photo by photo, like a Matterport or
RealTourVision tour. They drag to look around, scroll to zoom, and click a white circle on the floor
(or anywhere towards a spot) to glide to it; a list of rooms and a small map of the floor jump
straight to a room (`client/src/pages/Tour/panoramaTour.js`, `PanoMap.jsx`). In each spot's
**extras**, next to `"panorama"`:

- `"links"`: the names of the nodes a visitor can step to from it (links to nodes without a photo
  are dropped). Link only spots in sight of each other, a few metres apart, and the spots on the
  stairs to the nearest spot of each floor.
- `"room"` (optional): the name shown for it. Without it, the room comes from the node name, like
  the guided stops (`Walk_05_Living_room`, `Pano_41_Hall` → "Hall"); `Spawn_Outside` is "Outside".
- The node's turn about Y (optional) is the first look when the visitor jumps to that room.
- `"start": true` (optional) on one spot: the walkthrough begins there.

Spots about 1.5–2.5 m apart through every room feel like walking; one per room feels like a slideshow.
The walkthrough starts at the spot marked `start`, else at `Spawn_Outside` when it has a photo,
else at the first guided stop.

**The opening.** A tour with a 360° walkthrough opens like a scanned tour: the whole house turns
slowly for about two seconds, then the camera flies down into the start spot, and the floors above it
fade out of the way (this needs `Level_*` nodes). Leaving the walkthrough flies back up. A touch, a
scroll or any tool during the opening keeps the whole house on screen; with "reduce motion" switched
on there is no flight (`startIntro` and `fly` in `TourViewer.js`).

**Floor plans on the map (optional).** Any node's extras `"panoramaPlans"`: `[{ "image": "<folder>/plan.jpg",
"ylo": -5, "yhi": 2.4, "x0": 3.6, "z0": -5.2, "x1": 16.8, "z1": 18.5, "opacity": 1 }]`, one picture per
floor seen from above (street at the bottom), covering `x0..x1` and `z0..z1`, for spots standing
between heights `ylo` and `yhi`. Without `opacity` it is drawn faintly (0.3), for a plain white floor
shape; a furnished plan uses 1.

**The view behind the windows (optional).** Any node's extras `"surroundings": "<folder>/view.jpg"`:
an equirectangular picture (2:1, its centre facing **−Z**, like the 360° photos) of what lies around
the house, taken with the house and its garden left out. It fades in behind the model while a visitor
is inside, so the windows look out on hills and neighbours instead of a plain sky; seen from above,
the house still stands on the plain sky (`client/src/pages/Tour/surroundings.js`).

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

Four more samples are **not** made by `npm run tours`:

| File | Used by (seed data) | Shows |
|---|---|---|
| `aawas-scan-style-house.glb` (under 25 MB) | Modern eco house in Jhamsikhel | a demo house made in Blender and baked to look like a LiDAR scan: unlit textures with the light baked in, soft small objects, no glass, a ragged edge where the scan stops; nodes `Site`, `Level_1`, `Level_2`, `Level_3` (shown as **Roof**) and Walk start points `Spawn_Outside`, `Spawn_Level_1`, `Spawn_Level_2`, plus a guided walk-through (`Walk_*` nodes) and a 360° walkthrough: 36 photo-real 360° photos, outside (`Spawn_Outside`) and through every room (`Pano_*` nodes, each turned to look into its room first), photos in `aawas-scan-style-house-360/`. Compressed (meshopt + KTX2), textures 2048 px |
| `aawas-scan-style-house-hd.glb` (under 50 MB) | the same listing, on computers | its full-detail version: 4096 px textures and the sharp 360° photos, compressed the same way (see below) |
| `aawas-eco-villa.glb` (under 25 MB) | Eco Villa in Godawari | a second demo house made in Blender, built to its floor plans (12 x 12 m, two floors), with its own design: warm white walls, honey stone and dark timber slats outside, pale stone, walnut and oak inside. The light is baked straight onto the house's own shapes, so edges stay crisp; leaves have no picture, their colour and light sit in their vertex colours; window panes are lightly see-through. Same node names as above, a guided walk-through, a 360° walkthrough that starts in the living room, furnished floor plans on its map, and a view of its surroundings behind the windows; photos in `aawas-eco-villa-360/` |
| `aawas-eco-villa-hd.glb` (under 50 MB) | the same listing, on computers | its full-detail version |

Both houses are made in Blender: they are not real scans or real properties. Their files are
**committed to git** (exceptions in `.gitignore`), so they work straight after a clone. Their listing
photos (`server/db/seed-assets/listings/modern-eco-house-in-jhamsikhel/` and
`eco-villa-in-godawari/`) are renders of the models, not photos of a real home.

**Full-detail version (computers only).** A sample tour can also ship a sharper copy, named
`<name>-hd.glb`, listed in `client/src/utils/sampleTours.js`. It breaks the
25 MB / 2048 px rules on purpose, so the viewer only loads it on a computer with a mouse, enough
memory (8 GB), no data saver and 4096 px texture support (`canShowDetailed()` in
`TourViewer.js`). Phones and tablets get the normal file, and so does any device where the
full-detail file fails to load. Keep it under 50 MB (GitHub warns above that), with the same
nodes as the normal file. Uploaded tours have one file only.

**Walkthrough video (sample only).** `sampleTours.js` can also give a sample tour a pre-rendered
walkthrough video and its poster (`aawas-scan-style-house-walkthrough.mp4` / `.jpg`, rendered in
Blender with Cycles); the listing page then shows it under "Video walkthrough". Keep it under about
25 MB (1080p H.264).

## Photo walkthrough

A listing can have a **photo walkthrough** instead of a 3D model: still photos of the home, linked
room to room, with a 3D depth effect. Its `tour_url` points to a `tour.json` (any URL ending in
`.json`), and the Tour screen opens the photo viewer (`PhotoTourScreen.jsx`, `photoTour.js`)
instead of the 3D viewer. The samples are `client/public/tours/newari-brick-house/` (Newari brick
house in Kirtipur in the seed data; 26 stops, about 8 MB) and `client/public/tours/modern-nepali-house/`
(Modern Nepali house in Dhapakhel; 54 stops with a floor plan, about 18 MB).

How it looks: each stop's photo fills the screen and is drawn on a finely divided plane pushed
toward the camera by a **depth map** of the photo (white = near). When the mouse moves, the
visitor drags, or nothing happens for a while (a slow drift), the camera sways a little, so near
things move against far things as if you were standing in the room. **Gold circles** walk to
another stop (the camera moves toward the circle while the next photo fades in), **side buttons**
turn or walk around, an **i** opens a close-up card, and Back / Next and a strip of every stop
(grouped by room) run along the bottom. Arrow keys and Space work too.

Files in the folder, per stop `<id>`: `<id>.jpg` (the photo, about 1340 px wide), `<id>_d.png`
(its depth map, half size, 8-bit grey) and `<id>_t.jpg` (a 256 px thumbnail), plus the close-up
pictures for the info cards and `tour.json`:

```json
{
  "title": "Newari brick house",
  "start": "08_01",
  "rooms": ["Outside", "Entrance", "Living room"],
  "views": [
    {
      "id": "08_01", "name": "Gate and front", "room": "Outside",
      "image": "08_01.jpg", "depth": "08_01_d.png", "thumb": "08_01_t.jpg",
      "links": [
        { "to": "10_01", "u": 0.43, "v": 0.56, "label": "Front door" },
        { "to": "04_02", "edge": "right", "label": "Walk around" }
      ],
      "info": [{ "u": 0.14, "v": 0.66, "title": "Brickwork", "text": "...", "image": "detail-brick.jpg" }]
    }
  ]
}
```

`u`, `v` place a circle or an info point on the photo (0..1 from its top-left corner); `edge` puts a
link at the side of the screen instead.

**Floor plan (optional).** Add `"map": { "image": "plan.svg", "width": 40, "height": 66, "label":
"Ground floor" }` to the tour and `"at": [x, y]` to each stop (in the plan's own units, from its
top-left corner), and a small plan with a dot for every place the photos were taken appears at the
top right (`PhotoMap.jsx`): gold where you are, click a dot to walk there. Stops taken from the same
place share a dot. The plan is drawn for a dark panel (white lines on a transparent background). The stops' order in `views` is the order of Back / Next, and
stops of the same room should be next to each other (the strip groups them).

**3D walkthrough (optional).** To make a photo tour feel like a scanned tour (the Dhapakhel
sample does this), add a simple 3D model of the floor and give each stop where it was taken from:
`"look"` (the way the photo faces, in degrees: 0 = up the plan, 90 = right) and, for photos taken
from above, `"h"` (eye height). The model is plain blocks in the plan's units (`dollhouse.js`):

```json
"model": {
  "height": 9.5, "eye": 5.2, "center": [20, 33], "size": [40, 66],
  "textures": { "brick": { "image": "tex-brick.jpg", "size": [1.3, 3] } },
  "floors": [{ "r": [4, 38, 16, 52], "m": "marble" }],
  "boxes": [{ "b": [4, 12, 0, 36, 12.75, 9.5], "m": "brick" }],
  "ceilings": [[4, 38, 16, 52]],
  "labels": [{ "text": "Living", "at": [10, 45] }]
}
```

(`b` is `[x0, y0, z0, x1, y1, z1]`; `size` is how much of the plan one picture of the texture
covers.) With a model the tour gets an **Inside / Dollhouse / Floor plan** switch: it opens on the
house from above and flies down into the first stop; walking from stop to stop flies through the
model while one photo fades into the next, so the move feels like a camera going through the
rooms; the walk circles lie on the floor; dragging past a photo's edge turns to the view on that
side; in Dollhouse or Floor plan, a circle on the floor goes inside there. The small plan shows
which way you are facing. Tours without a model (the Kirtipur sample) work as before.

The sample's model and its textures (small crops of the tour photos) are made by a script outside
the repo from a hand-drawn plan of the rooms, doors and windows.

**Making one.** Depth maps come from Depth Anything V2 Small (Apache-2.0, run once offline with
OpenCV; it is not shipped). The near edges of each depth map are widened a few pixels and softened,
so the sway never smears a near object's outline. Give the photos one look (the same white balance,
brightness and fine grain, as if one photographer shot them all) and leave out pictures that don't
match the rest of the house. The samples' photos were supplied by the project owner for this demo;
they are not real properties, and the scripts that made them are outside the repo.
