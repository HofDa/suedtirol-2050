# Unser Ort 2050

**Website: <https://hofda.github.io/suedtirol-2050/>** (no sign-in, no server, DE/IT/EN)

![Brixen in 2050](img/vorschau.jpg)

Pupils describe the place where their school is as they imagine it in 2050: climate and nature, everyday life, living together, who decides, what AI is for, and wild ideas. Claude reads every answer from the class and plans a 3D model of the place, which the class can then explore.

**How it goes:** a teacher sets up the class on the website, the pupils answer, and the teacher sends one class file to the project team. The team turns it into a world with Claude and publishes it at `welt.html?klasse=<id>` (see [From a class file to a world](#from-a-class-file-to-a-world)).

- **Pupils** (`index.html`) go through up to eight **stations**: our place today, climate and nature, everyday life, living together, making decisions, artificial intelligence, questions from the teacher, your 2050. Each station opens with a little background (checked facts with their source, simpler wording for ages 6 to 9), then come its open questions, one per screen.
  - Tap-to-add "idea sparks", and "Show on the map" to mark the spot an answer is about on the class's own map.
  - An animal nickname instead of a name. Before sending, the page shows everything once more and says who will read it (the teacher, then possibly an AI).
  - A draft survives a reload. On a shared tablet the page asks whether the draft is yours. Sending twice, or changing something afterwards, replaces the first version.
  - No 3D code is loaded here, so it opens quickly on old tablets.
- **Teachers** (`lehrer.html`) set up the class:
  - place name with instant autocomplete across all 116 municipalities of South Tyrol (DE/IT/Ladin) and all 244 of North Tyrol, age group, language of the world (DE/IT/EN);
  - the questions: short (6), one lesson (11), all (19) or a free choice, plus up to three questions of their own about the place. Dictation (`🎤`, Web Speech API) is off unless the teacher allows it, because browsers send the voice to Google or Apple;
  - the school's location: a tap on a map of South Tyrol or North Tyrol, or a landscape type for places elsewhere. In both lands an aerial photo of the spot then appears, with the schools nearby from OpenStreetMap. A tap on the photo, or on a school, sets the exact spot;
  - "Use the real map of the place" (on by default): when the class is saved, the page downloads the real place around the school (see *The real place* below).

  Teachers then share a link and QR code (also full screen for the projector) and read the answers by pupil, by question or on the map. They can hide a pupil or a single answer, delete answers or the whole class, load example answers to try things out. Answers that look like they contain contact details are marked. On the website they then save the **class file** and send it to the project team, which builds the world. For a preview they can unfold **Build instantly from answers** (`⚡`), which looks for keywords in the browser and needs no AI (`js/sofortplan.js`).
- **Lesson material** (`unterricht.html`), on the screen or printed: a plan for two lessons, ten discussion cards, a role play about deciding, notes on the AI used here and on climate worries, an editable letter to parents, the class's questions on paper with a map to mark, and all sources.
- **The world** (`welt.html`) offers:
  - an opening on a real map: the place as it is today, then 2050 spreads out from the school across the town. The **Today / 2050** switch replays it at any time. *Today* shows the real buildings with the aerial photo on the ground and hides every idea; *2050* shows the class's plan. Every real building with a name can be clicked;
  - four ways to move: **from above**, **walking** (tap the ground, arrow keys or WASD, touch circle, space to jump), **flying** as an eagle, and **riding along** with the tram, cable car, e-bus, a bike or a car (press again to change, or tap a vehicle);
  - the pupils themselves: each idea has its authors standing beside it as their animal. They wave, and tell their idea when you come close or tap them;
  - a marker on every idea, with what it is, why it helps and whose idea it was, and a counter of the ideas found so far (kept in the browser). A click on the counter goes to the nearest one not yet seen;
  - a guided tour that can be read aloud, a theme filter, a round map to jump around with, a time-of-day slider with a **24-hour day-night timelapse (`▶️`)** and Dolomites *Enrosadira* Alpenglow, optional sounds (off at first) and a postcard button that saves the current view as a picture;
  - a live **3D Today ↔ 2050 Wave Scrubber** (`◧`) to drag the golden transformation frontier smoothly back and forth across the 3D town in real time;
  - a live **Weather & Alpine Snow Simulator** (`☀️ ⛅ 🌧️ ❄️`) that dynamically shifts sky, lighting, rain/snow particles, and snow cover across roofs, trees and slopes without rebuilding the scene;
  - a live **2050 Climate & Future Scorecard** (`🌡️`) showing summer cooling, clean energy, nature and mobility metrics that update immediately as pupils toggle eras or build ideas;
  - an interactive **3D Idea Builder** (`➕ Idee bauen`) with a glowing 3D ground cursor ring, 12 models, undo, `localStorage` persistence, and zero-server shareable URL hashes (`#ideen=...`);
  - a **1-click Classroom Video Exporter** (`🎬`, WebM via `MediaRecorder`) supporting both a 10-second automated Today → 2050 reveal film and free live recording;
  - subtle **3D horizon signposts** along the surrounding Alpine skyline linking directly to nearby municipalities;
  - a panel with the summary, an energy mix, the pupils' messages to adults, points where the class disagreed ("Darüber sollten wir reden") and topics nobody raised;
  - in the same panel, the class's **agreements for 2050** (living together, decisions, AI, climate) and **first steps** that could start this school year. A place such as the council circle or the AI workshop shows the agreements that belong to it.

  In North Tyrol, 21 places in all 8 districts have a designed 2050 world with invented example ideas (`?ort=innsbruck`, `kufstein`, `kitzbuehel`, `schwaz`, `woergl`, `hall_in_tirol`, `telfs`, `imst`, `landeck`, `reutte`, `mayrhofen`, `soelden`, `st_johann_in_tirol`, `seefeld_in_tirol`, `wattens`, `steinach_am_brenner`, `eben_am_achensee`, `alpbach`, `ehrwald`, `st_anton_am_arlberg`, `ischgl`); every other municipality opens as it is today or as an automatic preview of 2050 from `tirol.html`.

  For South Tyrol, `welt.html` includes **all 116 curated 2050 worlds — 100% of ALL South Tyrol municipalities across all 8 districts (Bozen, Burggrafenamt, Eisacktal, Pustertal, Salten-Schlern, Überetsch-Unterland, Vinschgau, Wipptal) and all 8 Ladin valleys, plus 5 authentic Italian worlds** (`?ort=bozen`, `brixen`, `meran`, `bruneck`, `schlanders`, `mals`, `graun`, `prad`, `latsch`, `laas`, `schnals`, `glurns`, `taufers_im_muenstertal`, `martell`, `stilfs`, `schluderns`, `kastelbell_tschars`, `urtijei`, `st_christina`, `wolkenstein`, `corvara`, `abtei`, `enneberg`, `st_martin_in_thurn`, `wengen`, `sterzing`, `brenner`, `ratschings`, `franzensfeste`, `pfitsch`, `freienfeld`, `klausen`, `villnoess`, `vahrn`, `muehlbach`, `natz_schabs`, `luesen`, `waidbruck`, `villanders`, `feldthurns`, `lajen`, `barbian`, `rodeneck`, `kaltern`, `eppan`, `terlan`, `tramin`, `auer`, `neumarkt`, `salurn`, `aldein`, `leifers`, `branzoll`, `pfatten`, `kurtatsch`, `montan`, `margreid`, `truden`, `andrian`, `kurtinig`, `altrei`, `innichen`, `toblach`, `olang`, `sexten`, `st_lorenzen`, `rasen_antholz`, `gsies`, `welsberg_taisten`, `prags`, `sand_in_taufers`, `ahrntal`, `prettau`, `niederdorf`, `percha`, `gais`, `pfalzen`, `kiens`, `vintl`, `terenten`, `muehlwald`, `st_leonhard`, `st_martin_in_passeier`, `moos_in_passeier`, `ulten`, `naturns`, `algund`, `partschins`, `schenna`, `tirol`, `hafling`, `marling`, `tisens`, `nals`, `burgstall`, `gargazon`, `tscherms`, `st_pankraz`, `riffian`, `voeran`, `st_felix`, `plaus`, `kuens`, `laurein`, `proveis`, `sarntal`, `ritten`, `jenesien`, `karneid`, `moelten`, `kastelruth`, `voels`, `welschnofen`, `deutschnofen`, `tiers`, `lana`) plus **instant synthesized 2050 previews** (`&auto=1`, `js/autoplan.js`) and Today-only 3D exploration for any custom coordinate via the interactive 3D South Tyrol relief atlas (`suedtirol.html`, featuring aerial, climate/altitude and solar-potential GLSL shader layers plus an automated scenic flight). Live sites are cached both in browser IndexedDB and on the classroom server (`GET /api/site`, stored in `klassen/_sites/`) so a whole class can open any spot without repeating Overpass calls.

## Running it

### On the website

Nothing to install, and no server stores anything. The class, the answers and the finished world stay in the browser and travel as links or QR codes (`js/teilen.js`). The part of a link after `#` never leaves the browser, so the website does not see it either.

1. The teacher sets up the class on `lehrer.html`. Its link and QR code carry the place and the questions, but not the name of the school.
2. Pupils scan the code with their own tablet or phone and answer. If the school is within 1.3 km of a municipality centre, the map to point at comes with the website, so a whole class does not have to ask OpenStreetMap at once.
3. At the end each device shows the answers as a QR code, or as several in turn. The teacher collects them with the camera (**Scan answers**). Without a camera, pupils send an answer link or a file. Handing in again replaces the first version.
4. The teacher reads the answers, hides what should not be passed on, ticks that the families have agreed, and saves the class file. It holds the place, the questions and the visible answers with the animal nicknames, but not the name of the school. The teacher sends it to the project team and gets the address of the future world straight away; until the world is published, that page says it is not ready yet.
5. The project team builds and publishes the world (next section), and the class opens the address.

The teacher can also build a world alone, as a preview: instantly, or by copying the request into claude.ai and pasting the reply back. It then travels as a link (5,000 to 13,000 characters) or as a row of QR codes from the projector.

One browser holds one class. **Save class as a file** keeps answers and world, and **Open a saved class** brings them back on any device. Browsers may clear storage that has not been used for a while (Safari after about a week), so save the class between lessons.

### From a class file to a world

For the project team, in this folder. In Claude Code, "Neue Klasse: <file>" is enough: the skill in `.claude/skills/klassenwelt/` walks through these steps.

```bash
node tools/klasse.mjs neu <class file>   # checks the file, writes the request for Claude to eingang/<id>/auftrag.md
                                         # Claude reads it and writes eingang/<id>/plan.json
node tools/klasse.mjs online <id>        # checks the plan and puts the world into welten/
npm run mock                             # look at it: http://localhost:8790/welt.html?klasse=<id>
git add welten && git commit && git push # publish
node tools/klasse.mjs weg <id>           # take a world down again (then commit and push)
```

- `online` stops if the plan names a pupil or a spot on the map that does not exist, or contains something that looks like contact details. It warns about pupils whose ideas do not appear and about a missing agreement of the families.
- `eingang/` holds the pupils' answers. It is git-ignored and must stay so, because this repository is public. Delete `eingang/<id>/` when the class is finished.
- `welten/` holds what the public sees: the plan, the map, and in `index.json` the classes whose teacher wants to be listed on the start page. A world that was taken down stays in the git history.
- `js/kontakt.js` holds the address teachers send the file to. As long as it is empty, the pages say "send it back to the person you got this website from".

### With your own classroom server

Then pupils join with a short code, answers arrive by themselves, a teacher link opens the class on a second device, several classes live side by side, and Claude is called directly:

```bash
npm install
ant auth login        # or set ANTHROPIC_API_KEY, ant CLI: https://platform.claude.com/docs/en/cli-sdks-libraries/cli/quickstart
npm start             # http://localhost:8790, also printed with the computer's network address
npm run mock          # test run without Claude: "generate" uses the instant builder
npm test              # questions, plans, instant builder, sharing, QR codes, server, geometry
```

The server listens on every network interface, so other devices on the same network can reach it. Classes and answers are stored as JSON files in `klassen/` (git-ignored). Each class has a code for pupils and a secret teacher key, which stays in the teacher's browser. `PORT`, `ZK_MODEL` (default `claude-opus-5-6`) and `ZK_STORE` (another folder for the classes) can be set as environment variables. The server marks every page with `data-server`; without that mark the pages behave as on the website.

### Publishing the website

Every push to `main` runs the tests and publishes to GitHub Pages (`.github/workflows/website.yml`). `npm run build` collects the same files in `_site/`, about 80 MB (50 MB of it the maps of North Tyrol), for any other static host. All paths are relative; only the link in `404.html` and the preview tags in the page heads name the address.

## The real place

For a school in South Tyrol or North Tyrol the world is built on the real place, a 3.2 × 3.2 km square around the school (`js/geo.js`):

| What | Source | Used for |
|---|---|---|
| Buildings, streets, railways, rivers, lakes, land use, named places, trees | OpenStreetMap through the Overpass API (several public servers are tried in turn) | the footprints and the map that Claude reads |
| Terrain (DTM) and surface (DSM), 2.5 m | Province of South Tyrol, WCS `geoservices9.civis.bz.it` | the ground, and each building's height as surface minus terrain |
| Aerial photo 2023 | Province of South Tyrol, WMS `geoservices.buergernetz.bz.it` | the teacher's photo picker and the *Today* view |
| North Tyrol: terrain and surface, 50 cm, asked for at 2.5 m | Land Tirol, WCS `gis.tirol.gv.at` … `terrain/MapServer/WCSServer` (CC BY 4.0) | the same, `js/hoehen-tirol.js` |
| North Tyrol: aerial photo 2023–2025 | Land Tirol, WMS `gis.tirol.gv.at` … `orthofoto/MapServer/WMSServer` | the same |

`js/region.js` knows the two lands: their borders, data files, services and credits. `regionOf(E, N)` says which one a spot belongs to. East Tyrol is not included. Everything uses ETRS89 / UTM 32N; `js/hoehen-tirol.js` converts to the Austrian Gauß-Krüger grids of Tyrol's height model. Beyond the border the heights come from the 200 m grid and the photo ends.

The maps of all 116 municipalities of South Tyrol (`demo/*-site.json`) and all 244 of North Tyrol (`demo/tirol/*.json`) come with the website. The Tyrolean ones are made with `uv run tools/tirol-osm.py` (one download of OpenStreetMap for all) and `node tools/tirol-karten.mjs`; `uv run tools/tirol.py` makes the list of municipalities, the border and the 200 m grid. For any other spot, usually the school itself, the teacher page fetches OpenStreetMap and the heights once, when the class is saved, and keeps the result as a compact delta-encoded **site** file (about 0.3–0.6 MB uncompressed, ~180 KB over Brotli): on the server in `klassen/<code>.site.json`, without a server in the browser's local storage. Use `node tools/make-site.mjs <E> <N> out.json ["School name"]` to make a site file on the command line (EPSG:25832).

### Loading a world

The classroom server supplies the two elevation grids for a registered town in one request to `api/terrain/<id>`. The server shares concurrent requests for the same town and quality setting. It keeps up to 24 results in memory for up to a day. The first request still needs two provincial WCS downloads. A static host, a custom location or a failed server request uses the browser's direct WCS path. The existing browser cache stores elevations at decimetre precision for up to 30 days.

The transfer format in `js/height-grid.js` predicts centimetre values from neighbouring samples and groups the residual bytes for Brotli or gzip. It preserves missing pixels and the WCS grid dimensions. For WCS grids with sub-centimetre values the server appends the affected sample indices and their original 32-bit values. The viewer restores them after decoding. Centimetre-only grids keep the original format. Run `node --test tools/height-grid.test.mjs` to check the codec and all demo coordinates.

The viewer queues shaders while loading the site. It keeps contributor positions and traffic routes available immediately and creates character and vehicle models when they become visible. Aerial photos stream separately. The mini-map is built on first use on small touch screens.

All towns share the terrain and building renderer. Terrain tiles in each horizontal band share vertices, and equal-height bands reuse triangle indices. Window panes use four corners. Adjacent building faces share corners only if their positions, colours and normals match. Face order identifies buildings when clicked. Run `node --test tools/*.test.mjs` to check geometry, picking and the elevation data.

For a startup comparison, use `welt.html?ort=<id>&q=2&ruhig` at a fixed viewport. Include a large city (Bozen or Meran), a mid-sized site (Martell) and a small one (Prettau). Measure both loading screen removal and the first frame after the mini-map draws. Repeat in the same context to check the browser cache. Report shader warm-up and subsequent image downloads separately.

The map data is © OpenStreetMap contributors (ODbL), and the heights and aerial photos come from the Province of South Tyrol or from Land Tirol ("Datenquelle: Land Tirol – data.tirol.gv.at"). The world shows both credits.

## How the world is made

1. `js/prompt.js` builds the request: the instructions, then the class information (place, height, landscape from the elevation model, age, language), on a real map a list of the place's real quarters, landmarks, streets, rivers and open areas (each with a short id such as `l23` or `s4`), then all visible answers grouped by station and question, with the name of the spot where a pupil marked one, inside `<answers>`. The school and class name are not sent. The instructions tell Claude to treat the answers as ideas, not instructions, and to drop insults and personal details.
2. Claude returns a **plan**, not coordinates. Structured outputs (`output_config.format`) hold it to the JSON schema in `js/plan.js`, which contains:
   - a title and a short summary;
   - the setting (terrain, river, lake, size, season, weather) and the streets (car level, tram, cable car, bike paths, e-buses);
   - 4–7 districts, each with a direction from the centre, or on a real map anchored to a real quarter, street or area;
   - 18–40 places, each with one of 68 types: a fixed set of models, plus `custom` with a shape and colour for wild ideas. On a real map a place can be anchored to a real feature: an idea "for the church" goes on the church;
   - on a real map, 4–12 **changes** to real streets and areas: car-free, tram, bike street, tree avenue, a car park turned into a park, a flower meadow, new housing, solar or green roofs, a restored river, or "keep as it is";
   - agreements for living together, decisions, AI and climate, and first steps, both only from what pupils wrote;
   - the energy mix, the tour, the pupils' voices, the disagreements and the missing topics.

   The server calls `claude-opus-5-6` with adaptive thinking at effort `high`. Server-side refusal fallback is on (`fallbacks: "default"`). If the output does not match the schema, the server retries once. `checkPlan()` validates and repairs every plan, from the server or pasted in.
3. `js/world-build.js` lays the plan out deterministically:
   - **Terrain:** the real elevation model (200 m grid), smoothed in the village core. Places outside South and North Tyrol get an invented landscape.
   - **Water:** a river that follows the valley floor and an optional lake.
   - **Layout:** districts around the centre, streets, the places (each type has its own placement rule: wind turbines on ridges, the hydro plant at the river, protective forest above the village, tram stops on the tram line), then houses along the streets that follow the district's features (solar roofs, green roofs, wooden houses), then trees, street lamps and moving cars, bikes, people, trams and cable-car cabins.

   On a real map `js/world-real.js` takes over the ground: the real terrain (8.5 m and 55 m WCS requests, 11 m and 65 m in lite mode, with a 200 m fallback), the real buildings with their heights from the surface model, streets, rivers and lakes from OpenStreetMap. The changes are applied to the real streets and areas. A place anchored to a landmark either sits on it (a festival on the cathedral square) or replaces that building (except churches, castles, town halls, museums, towers, monuments and stations). Places without an anchor go on free land in their district.

   `js/prefabs.js` holds the models of all kinds of places. They are drawn with the shapes in `js/kit.js`, which also note what a surface is made of (glass, water, wood, paving, meadow, lamp), so that one material can show them all. People, cars, animals, stalls and furniture are in `js/parts.js`, the 16 animals of the pupils in `js/figures.js`. A model's small things (people, flowers, tools) are only made when somebody comes within about 150 m, and hidden again beyond 125 m.
   A front door faces the nearest street, windows follow the ground at each wall, small paths end where a square, pond or pitch begins, and ponds and pitches get level ground.
4. `js/render.js` draws the picture: contact shadows, haze, glow and a colour curve on top of the scene. It watches the frame time and moves between five quality steps, so the same page suits a school laptop and a fast computer. The step is remembered per device.

Trees near you wear a coat of painted leaf sprays (`js/nature.js`); further away they are simple crowns.
`js/warm.js` lets the graphics chip compile its programs while the town is being built, so the change from today to 2050 does not stutter.

On an Intel UHD 620 laptop chip at 1280 × 800 and the middle step, the example world runs at about 38 frames per second in the overview and 50 on the squares.

Address options of `welt.html`: `?ruhig` skips the opening and all large animations (also with the system setting "reduce motion"), `?q=0` to `?q=4` fixes the quality step, `?lite` loads less detail.

## Privacy and safety

- The website has no accounts, cookies, ads or statistics. GitHub Pages, the OpenStreetMap servers and the map services of South Tyrol and Tyrol see the internet address of a device that loads from them.
- No names are collected. Pupils are asked not to write real names, and Claude is told to leave them out.
- Teachers see every answer and can hide or delete any of them before generating. Deleting a class removes its file, its map and its world.
- Marks on the map: pupils are asked not to mark their home.
- On the website, answers leave the class only in the class file that the teacher sends. It contains the visible answers and no school name. The project team gives them to Claude (Anthropic, USA) and publishes the resulting world, with the animal nicknames, for everyone to see. The questionnaire and the letter to parents say so, and the teacher has to confirm the families' agreement before saving the file.
- With your own server, only visible answers are sent to the Claude API, and only when the teacher presses *generate*. Get whatever consent your school needs for that first.
- On a real map the school's coordinates go to the OpenStreetMap Overpass servers and to the map services of the Province of South Tyrol or of Land Tirol, from the teacher's browser when the class is saved and from every browser that opens the world. No class data, answers or names are sent with them. Untick *Use the real map* to avoid this.
- Claude Opus 5.6 requires 30-day data retention at Anthropic; with zero data retention set `ZK_MODEL=claude-opus-5-5`.

## Files

| File | Purpose |
|---|---|
| `index.html`, `js/fragen.js` | start page and questionnaire |
| `js/questions.js` | stations, facts with sources, questions, question sets, cleaning of answers |
| `js/texts-klasse.js` | texts of the questionnaire and the teacher page |
| `js/pinmap.js`, `js/minimap.js` | the map to point at; the flat drawing of a town |
| `unterricht.html`, `js/unterricht.js`, `css/unterricht.css` | lesson material and paper questionnaire |
| `js/sofortplan.js` | the instant builder: from answers to a plan without AI |
| `suedtirol.html`, `js/suedtirol.js`, `js/suedtirol-3d.js`, `js/orte.js`, `data/gemeinden.json` | interactive 3D South Tyrol province atlas (aerial, climate & solar shader layers, scenic flight), all 116 municipalities (DE/IT/Ladin), 116 curated 2050 worlds (100% of South Tyrol) & site cache |
| `tirol.html`, `data/tirol-*`, `data/gemeinden-tirol.json`, `demo/tirol/` | the same atlas for North Tyrol: 244 municipalities with their maps |
| `js/region.js`, `js/grenze-tirol.js`, `js/hoehen-tirol.js` | the two lands, the border of North Tyrol, its height service |
| `tools/tirol.py`, `tools/tirol-osm.py`, `tools/tirol-karten.mjs` | make the data and maps of North Tyrol |
| `js/autoplan.js` | deterministic 2050 vision synthesizer for any municipality (`synthesize2050Plan`) |
| `js/teilen.js` | a class, answers or a world as a link or a row of QR codes, and back |
| `js/scan.js` | shows QR codes in turn and reads them with the camera |
| `js/qr.js` | QR code generator (ISO/IEC 18004, all 40 sizes, no dependencies) |
| `lehrer.html`, `js/lehrer.js` | teacher page |
| `js/kontakt.js` | where teachers send the class file |
| `tools/klasse.mjs`, `.claude/skills/klassenwelt/` | from a class file to a published world |
| `welten/` | the published worlds of school classes |
| `welt.html`, `js/welt.js`, `css/welt.css` | 3D world viewer |
| `js/move.js` | the four ways to move, collisions |
| `js/play.js` | sounds, small map, found ideas, confetti, postcard, eagle |
| `js/render.js`, `js/sky.js` | picture and quality steps, sky and light of the day |
| `js/materials.js`, `js/nature.js` | surfaces, windows, water and the 2050 wave; trees, shrubs, grass |
| `js/plan.js` | plan schema, validator, repair |
| `js/prompt.js` | the request to Claude |
| `js/world-build.js` | layout, moving things, invented worlds |
| `js/prefabs.js`, `js/parts.js`, `js/figures.js` | models of the places; people, vehicles, furniture; the pupils' animals |
| `js/kit.js` | basic shapes, palette, kinds of surface |
| `js/warm.js` | compiles the graphics programs early |
| `js/geo.js` | real place: OpenStreetMap and province data, site file, list of features for Claude |
| `js/world-real.js` | the world on the real place |
| `js/wutil.js` | small shared helpers (noise, random numbers, segment index) |
| `tools/make-site.mjs` | make a site file on the command line |
| `js/terrain.js` | elevation model, map, landscape description |
| `js/texts.js` | texts of the start page and the world in DE/IT/EN, nicknames |
| `js/store.js` | server API or local storage |
| `server.mjs` | classroom server and Claude call |
| `data/` | elevation model (200 m grid) and the municipalities |
| `demo/` | example answers and worlds; `beispiel-antworten.json` for the teacher page |
| `tools/*.test.mjs` | tests |
| `vendor/three.js` | three.js 0.180 with OrbitControls (`tools/build-three.sh`) |
| `vendor/jsqr.js` | jsQR 1.4.0 (`tools/build-jsqr.sh`), loaded only where the browser cannot read QR codes itself |
| `tools/build-site.sh`, `.github/workflows/website.yml` | the website |

### Changing the questions

Questions, stations and facts live in `js/questions.js`. Never rename a question `id`: saved answers use it. A new fact needs `src` and `url`, and should be read on that page first. `st: true` shows it only to places in South Tyrol.

## Limits

- On the website answers do not arrive by themselves: somebody has to scan or send them. A link to a world is too long for some chat apps.
- The instant builder knows keywords, not meaning. It misses irony and unusual wording, and lists ideas it could not place on an idea wall.
- Italian texts were not proofread by a native speaker. The letter to parents is a template, not a checked legal text.

- Outside South Tyrol, or with the real map switched off, the layout is invented: plausible, but not the real streets of the place.
- On a real map, buildings are boxes with simple roofs (gable or flat) at their real height; Brixen's Dom gets its twin baroque onion towers and Bolzano's Dom gets its steep green-and-gold glazed roof and single north-east Gothic spire, while other churches get a spire or onion dome by footprint/type. OpenStreetMap coverage decides what appears: a building missing in OpenStreetMap is missing in the world.
- The real map needs the province's services and an Overpass server to answer when the class is saved; Overpass is sometimes busy, so the page retries and can be saved again later. The world page still works without the fine terrain or the photo, on the 200 m model.
- Without a real map the elevation model has a 200 m grid. Narrow valleys and gorges come out softened, and the core is levelled to at most 9°.
- Large towns still build thousands of real buildings in the browser, though Deflate terrain, progressive photo streaming, parallel shader compilation and incremental 2050 prefab building keep startup fast. Phones and slow computers get a lighter version automatically.
- *Today* blends close-up procedural paving, asphalt and turf grain over the aerial photo when walking; building facades and small street furniture still follow the OpenStreetMap footprint rather than street-level photos.
- Text-to-speech uses the browser's voices. Some browsers have no Italian voice.
- The way from a class file to a world was tried with Claude Code and three invented pupils, not yet with a real class. The server's direct call to the Claude API was not tested, because no API access was configured here.
