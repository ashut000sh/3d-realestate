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

**Make it smaller.** As the last step, pack the finished file. It becomes about a third of the size and
looks the same; node names and extras stay:

```bash
node scripts/pack-tour.mjs tour.glb tour-small.glb
```

It packs the shapes with Draco (`KHR_draco_mesh_compression`, exact to 1 mm) and saves the pictures as WebP
(`EXT_texture_webp`). A third number is the picture quality (84; 90 for a full-detail file). Keep the
unpacked file: packing twice loses quality. The decoder is a copy of three's
`examples/jsm/libs/draco/gltf` in `client/public/draco/`: copy it again when `three` is upgraded.

**Other compressed files (optional).** The viewer also reads compressed geometry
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

### One floor of a building (optional)

When only one floor of a building is for rent or for sale, the model shows the **whole building** and that
floor. Mark its level in the glTF **extras**:

```json
{ "listed": true, "summary": "This office" }
```

The tour then opens with the whole building, seen from its front corner about as high as the floor. The floor
has a gold outline and a warm glow that pulses three times and stays on, and the other levels are a little
darker. A label tells which level it is ("Level 3 of 5", with the area of the listing). **See inside**, or a
click on the floor, hides the levels above, turns those below see-through and flies to its rooms, seen from
above. Two buttons, **Whole building** and the `summary`, replace **Floors**. All of this is drawn by the
viewer (`client/src/pages/Tour/listedFloor.js`), so it works at every time of day. Models without a listed
level have none of it.

- The street front faces **+Z** and the right side **+X** (in Blender: -Y and +X), so the first view shows both.
- Name **every** level (`Level_1` …). Cut walls, glass and stair towers at every floor, so that each level can
  be hidden alone. The **ceiling** of the listed floor and its lamps belong to the level **above**: when that is
  hidden, the rooms are open from above.
- A roof with a lift tower is taller than a storey: give its level the extras `{ "roof": true }`, or it is
  counted as a level.
- **Names of the rooms:** empty nodes `Room_<name>` on the floor (`Room_Open_office` → "Open office").
- **Walk** starts at `Spawn_Level_<number>` of the listed floor, and that button says "Level 3", not "Top floor".
  The **glass** of the listed floor (materials whose name starts with `glass`) is solid there, so nobody falls
  out of the building. Leave out `Spawn_Outside`.
- Only the listed floor needs rooms and see-through glass. The windows of the others are plain dark surfaces: in
  a **lit** file see-through glass glows at night.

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

Spots about 1.5–2.5 m apart through every room feel like walking; one per room feels like a slideshow.
The walkthrough starts at `Spawn_Outside` when it has a photo, else at the first guided stop.

A sample tour with `start: "360"` in `client/src/utils/sampleTours.js` opens with its 360° pictures; the
3D model is one press away (**V**). The eco house in Jhamsikhel does so.

**The same spot at other times of day (optional).** A picture shows one light only. Put more pictures of
the same spot in `"panoramaTimes"`, and the **Time of day** button works in the 360° walkthrough and at
the photo spots of Walk mode too: the picture fades over and the visitor keeps looking the same way.

```json
{
  "panorama": "my-house-360/13-2k.jpg",
  "panoramaDetailed": "my-house-360/13.jpg",
  "panoramaTimes": {
    "morning": { "panorama": "my-house-360/13-morning-2k.jpg", "panoramaDetailed": "my-house-360/13-morning.jpg" },
    "evening": { "panorama": "my-house-360/13-evening-2k.jpg", "panoramaDetailed": "my-house-360/13-evening.jpg" },
    "night": { "panorama": "my-house-360/13-night-2k.jpg", "panoramaDetailed": "my-house-360/13-night.jpg" }
  }
}
```

- `"panorama"` itself is the day. A time that is missing keeps the day picture in the 360° walkthrough, and
  shows the 3D model in Walk mode. Without any `"panoramaTimes"` the button is hidden in the 360° walkthrough.
- Every time must be taken from exactly the same point and in the same direction. Put the sun where it is
  for that home (`northOffsetDegrees`, see below), so that pictures and model agree.
- Keep the folder and file names short: Windows allows 260 letters for a whole path.

### Time of day (optional)

Every tour has a **Time of day** button (`client/src/pages/Tour/tourLight.js`). What it can show depends
on the materials of the file:

| Materials | Morning, day, evening, night |
|---|---|
| ordinary (PBR) | sun and moon with shadows, sky, house lights |
| unlit, with the light painted in (`KHR_materials_unlit`) | the sky and the overall colour only, with the note "This scan has fixed lighting" |
| unlit, plus a second "lit" file | the scan itself by day, the lit file at the other times |

**House lights.** Add **empty nodes** named `Light_01`, `Light_02`… where the lamps hang. Without any, the
viewer looks for the rooms and hangs a warm lamp near the ceiling of the larger ones. At most 12 of
them shine at once (6 on phones), the nearest ones first. In the evening about half are on. They cast
no shadows: only the sun and the moon do.

**The lit file** is the same model, in the same place and with the same storey names, but with ordinary
materials and plain colours (no light, no shadows in the pictures). Windows need a hole or real glass
(transparent), or no sun comes in. Upload it in the scan queue after the tour is published ("Add a file for the
time of day", up to 50 MB). It is downloaded only when a visitor chooses another time than day.

It may also hold baked light that does not move, which looks better than live lamps:

- **occlusion texture**: how much light of the sky reaches a spot. It dims the light of the sky only.
- **emissive texture** with `"extras": { "lamps": true }` on the material: the light of the lamps,
  without the colour of the surface. **Red** = lamps that are on in the evening and at night, **green** =
  lamps that are on at night only. The viewer mixes and colours them. Give its `Light_NN` nodes, if it
  has any, no other job: they are not used then.

**Which way the house stands** is not in the file. The seller sets it on the tour with a compass
(`northOffsetDegrees`: degrees clockwise, seen from above, from the model's −Z axis to north).

### The landscape around the plot (optional)

In Walk mode a visitor sees a plain sky behind the model. A model with a real view (mountains, a lake, a
street) can bring it as one long picture. Give any node, for example an empty one called `Far_View`,
these **extras**:

```json
{
  "farView": {
    "center": [0, 0],
    "from": -30,
    "to": 22,
    "pictures": { "day": "my-house-360/view-day-4k.webp", "evening": "my-house-360/view-evening-4k.webp" },
    "detailed": { "day": "my-house-360/view-day.webp", "evening": "my-house-360/view-evening.webp" }
  }
}
```

- The picture is the middle strip of a 360° picture (equirectangular, its centre facing **-Z**), taken at
  about balcony height over the middle of the plot, **without** the house, the garden walls and the trees that
  are in the model itself. `"from"` and `"to"` are its lower and upper edge in degrees above the horizon.
- `"center"`: where it was taken (x and z in metres of the model). It stands as a ring of 80 m around that point.
- `"pictures"` are for phones (4096 px wide), `"detailed"` (optional) for computers (8192 px). Times of day
  that are missing keep the plain sky.
- `"light"` (optional): the light of these pictures, for the times where the usual light of the tour does not
  fit them (a pink evening sky over a yellow landscape). Any value of `LOOKS` in `timeOfDay.js`, colours as
  text, for example `"light": { "evening": { "light": { "color": "#ffd6a0" }, "sky": { "middle": "#9dbfdc" } } }`.
- It is loaded and shown only while walking (Walk and Guided). From outside the model stays on its calm
  background. Models without `"farView"` look exactly as before. The code is in `farView.js`.

### Solid things nobody sees (optional)

A mesh whose name starts with `Solid_` is only there to be walked on or bumped into. The viewer never draws,
measures or lights it. Keep it inside the size of the model. Useful for:

- a **ramp over steep stairs**: a visitor climbs at most 0.4 m at once, so steps of 22 cm that are only
  22 cm deep are too steep to walk up without one
- a **pane in an open railing** and a **floor just under boards** with real gaps between them
- the **end of the garden**, so that nobody walks past the last piece of ground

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
| `house-two-storey.glb` | no listing at the moment | levels **named** `Level_1` / `Level_2`, with `summary` extras |
| `townhouse.glb` | no listing at the moment | 3 storeys, **unnamed**: levels are auto-detected |

These samples are **not** made by `npm run tours`:

| File | Used by (seed data) | Shows |
|---|---|---|
| `aawas-eco-house.glb` (under 25 MB) | Contemporary eco residence, Jhamsikhel | a demo house made in Blender in the scan style: unlit pictures with the light painted in, simple plants, a ragged edge where the scan stops, and clear panes (material `glass`) in windows and railings; nodes `Site`, `Level_1`, `Level_2`, `Level_3` (shown as **Roof**), Walk start points `Spawn_Outside`, `Spawn_Level_1`, `Spawn_Level_2`, a guided walk (`Walk_*`) and 36 spots for the 360° walkthrough at four times of day (`Pano_*`), pictures in `eco-house-360/` |
| `aawas-eco-house-hd.glb` | the same listing, on computers | its full-detail version: 4096 px pictures |
| `aawas-eco-house-lit.glb`, `aawas-eco-house-lit-hd.glb` (computers) | the same listing, at other times than day | its lit files: plain colours, the light of the sky and of the lamps in separate pictures |
| `aawas-office-building.glb` (under 25 MB) | Furnished office floor, Pulchowk | a five-storey office building made in Blender in the scan style, of which only level 3 has rooms: nodes `Site`, `Level_1` to `Level_5`, `Level_6` (roof), `Level_3` marked as **listed** (see "One floor of a building"), names of the rooms (`Room_*`), a start point in the reception (`Spawn_Level_3`), a guided walk with 6 stops and 24 spots for the 360° walkthrough at four times of day (`Pano_*`), pictures in `office-360/` |
| `aawas-office-building-hd.glb` | the same listing, on computers | its full-detail version: 4096 px pictures |
| `aawas-office-building-lit.glb`, `aawas-office-building-lit-hd.glb` (computers) | the same listing, at other times than day | its lit files: plain colours, the light of the sky and of the lamps in separate pictures |
| `aawas-nepali-house.glb` (under 25 MB) | Nepali-style brick residence, Bungamati | a second demo house made in Blender in the same scan style: unlit JPEG textures, no glass; nodes `Site`, `Level_1` to `Level_4` (roofs) and Walk start points `Spawn_Outside`, `Spawn_Level_1` to `Spawn_Level_3`, a guided walk-through (`Walk_*`, 13 stops), floor maps and a 360° walkthrough with 48 spots (`Pano_*`), photos for four times of day in `nepali-house-360/` |
| `aawas-nepali-house-hd.glb` (34 MB) | the same listing, on computers | its full-detail version: fourteen 4096 px textures |
| `aawas-nepali-house-lit.glb` (5 MB), `aawas-nepali-house-lit-hd.glb` (16 MB, computers) | the same listing, at other times than day | its lit files: plain colours, the light of the sky and of the lamps in separate pictures |

| `aawas-sarangkot-cottage.glb` (under 25 MB) | Stone cottage with Annapurna view, Sarangkot | a small round cottage of stone made in Blender in the scan style: unlit pictures with the light painted in, clear glasses and jars, leaves as pictures with holes; nodes `Site`, `Level_1`, `Level_2`, `Level_3` (shown as **Roof**), Walk start points `Spawn_*`, a guided walk with 12 stops (`Walk_*`) and 23 spots for the 360° walkthrough at four times of day (`Pano_*`), pictures in `sarangkot-cottage-360/` |
| `aawas-sarangkot-cottage-hd.glb` | the same listing, on computers | its full-detail version: 4096 px pictures |
| `aawas-sarangkot-cottage-lit.glb`, `aawas-sarangkot-cottage-lit-hd.glb` (computers) | the same listing, at other times than day | its lit files: plain colours, the light of the sky and of the lamps in separate pictures |
| `aawas-studio-flat.glb` (under 25 MB) | Furnished studio apartment, Thamel | a studio flat with a bathroom, made in Blender after photos and a plan of the owner: one node `Level_1`, unlit pictures with the light painted in. Walls and ceilings show only their inner side, and ceilings (materials ending in `__ceiling`) hide while one looks from above. Start point, a guided walk with 6 stops (`Walk_*`) and 8 spots for the 360° walkthrough at four times of day (`Pano_*`), pictures in `studio-360/` |
| `aawas-studio-flat-hd.glb` (under 100 MB) | the same listing, on computers | its full-detail version: twelve 4096 px pictures |
| `aawas-studio-flat-lit.glb`, `aawas-studio-flat-lit-hd.glb` (computers) | the same listing, at other times than day | its lit files: plain colours, the light of the sky and of the lamps in separate pictures |

The eco house is made in Blender: it is not a real scan or a real property. Its listing photos
(`server/db/seed-assets/listings/contemporary-eco-residence-jhamsikhel/`) are renders of the model, not photos
of a real home. Its models and its 360° pictures are not in git (see below).

The carved brick house is also made in Blender, not a real scan or a real property. Its four models, its
360° photos (`nepali-house-360/`) and its video are **not in git** (`.gitignore` leaves them out).

**Get the files that are not in git.** After a clone, `npm run tours:get` downloads them from the project's
GitHub release into `client/public/tours/`. What is there already is left alone; `npm run tours:check` only
lists what is missing. Which files belong to it stands in `scripts/tour-files.json`. After changing one, run
`node scripts/tour-files.mjs pack <folder> <new release name>`: it writes the archives, the new list and the
command that publishes them.

The office building is made in Blender too: it is not a real scan or a real property. Its listing photos
(`server/db/seed-assets/listings/furnished-office-floor-pulchowk/`), its floor plan and its 360° pictures are
renders of the model. The models and the 360° pictures are not in git.

The cottage near Sarangkot is made in Blender as well: it is not a real scan or a real property. Its
listing photos (`server/db/seed-assets/listings/stone-cottage-with-annapurna-view-sarangkot/`), its floor plans and its 360°
pictures are renders of the model. The mountains, the lake and the far houses are only in the photos and
in the 360° pictures, not in the 3D model. The models and the 360° pictures are not in git. Some textures
and objects are from [Poly Haven](https://polyhaven.com) (CC0).

The studio flat in Thamel is made in Blender after photos and a plan of its owner. The photos themselves are
not in the project, and the two paintings and the small leaf picture are own designs. The models and the 360°
pictures are not in git. Some textures and objects are from [Poly Haven](https://polyhaven.com) (CC0).

The farm house (`aawas-farm-house.glb`, `-hd`, `-lit` and `-lit-hd`, with `farm-house-360/`) is made
the same way for the Traditional courtyard farmhouse, Bharatpur: nodes `Site`, `Level_1`, `Level_2` and `Level_3` (roofs),
44 spots for the 360° walkthrough at four times of day, lamps that light the rooms in the evening and at
night, and a guided walk with 21 stops. It is not a real scan or a real property, and its files are not in
git either.

**Full-detail version (computers only).** A sample tour can also ship a sharper copy, named
`<name>-hd.glb`, listed in `client/src/utils/sampleTours.js`. It breaks the
25 MB / 2048 px rules on purpose, so the viewer only loads it on a computer with a mouse, enough
memory (8 GB), no data saver and 4096 px texture support (`canShowDetailed()` in
`TourViewer.js`). Phones and tablets get the normal file, and so does any device where the
full-detail file fails to load. Keep it under 50 MB (GitHub warns above that), with the same
nodes as the normal file. Uploaded tours have no full-detail version.

**Lit file.** `sampleTours.js` can also name a `lit` file of a sample tour, for its time of day (see
"Time of day" above), and a `litDetailed` one for computers.

**Walkthrough video (sample only).** `sampleTours.js` can also give a sample tour a pre-rendered
walkthrough video and its poster (`aawas-nepali-house-walkthrough.mp4` / `.jpg`, rendered in Blender
with Cycles); the listing page then
shows it under "Video walkthrough". Keep it under about
25 MB (1080p H.264).

## Photo walkthrough

A listing can have a **photo walkthrough** instead of a 3D model: still photos of the home, linked
room to room, with a 3D depth effect. Its `tour_url` points to a `tour.json` (any URL ending in
`.json`), and the Tour screen opens the photo viewer (`PhotoTourScreen.jsx`, `photoTour.js`)
instead of the 3D viewer. The samples are `client/public/tours/newari-brick-house/` (26 stops, about
8 MB) and `client/public/tours/modern-nepali-house/` (54 stops with a floor plan, about 18 MB). No listing
uses them at the moment.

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
