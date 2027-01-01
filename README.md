# Unser Ort 2050

[Explore South Tyrol](https://hofda.github.io/suedtirol-2050/) · [All 116 municipalities](https://hofda.github.io/suedtirol-2050/suedtirol.html) · [Teachers](https://hofda.github.io/suedtirol-2050/lehrer.html) · [Lesson materials](https://hofda.github.io/suedtirol-2050/unterricht.html)

School classes investigate a real place, imagine how it could respond to a changing climate and decide what to try first. The interface, activities and questionnaire are available in German, Italian and English. Many municipalities can also be found by their Ladin names. Place names and prewritten example stories keep their original language.

## 1. Explore today

Start with a municipality, such as [Aldein](https://hofda.github.io/suedtirol-2050/welt.html?ort=aldein), [Brixen](https://hofda.github.io/suedtirol-2050/welt.html?ort=brixen) or [Meran](https://hofda.github.io/suedtirol-2050/welt.html?ort=meran). The map opens in **Today** and stays there. Find a protected tree, a historical building or another familiar place. Each stop offers tasks in two subjects and a question about the future. Compare what you see on the map with what you observe on the ground.

Look for the starting flag. A school symbol appears instead when the map has a named school at the start. In the teacher view, choose the actual meeting point before sharing the questionnaire. Distances on the landmark cards are measured in a straight line. The walk length follows the suggested route.

The walking worksheet uses the same numbered stops as the viewer. **Teachers should check the suggested route in person before a class outing.** Review traffic, access, slopes, works and private property. For an indoor lesson, use the map or the [sketch activity](https://hofda.github.io/suedtirol-2050/unterricht.html?blatt=runde). Each group can work on just one stop.

There are two walks. The long one takes one to two hours. The short one has two or three stops and fits into 45 minutes. Climbs count: ten metres uphill add a minute. Where the map allows it, both pass a place that is probably hot, such as a car park or a square, and one that is probably cool, such as a river bank or a park. The class takes the same measurements at both and compares them. The map only suggests the two places, so check that they are suitable and open to the public.

You know the place better than the map does. Open **Change the stops** on the worksheet or in the information panel of the viewer, and tick the places you want to visit. The order, the route and the time are worked out again, and your own walk appears next to the short and the long one. It stays on your device. Copy the link to open the same walk on the pupils' devices.

## 2. Shape 2050

In the 3D map, choose **Compare** and drag the dividing line to see today on the left and 2050 on the right. Both sides follow the same camera. You can also use the arrow keys on the slider. Choose **Today** or **2050** to return to a single view.

Choose a site and describe an observation. What could the class do, whose needs should it consider, who decides, and what should remain a human decision if AI is used? Show the proposal as a model or let a figure explain it in a speech bubble. The public workshop stores these additions in the current browser. Its share button encodes them into a link. Use the class questionnaire for contributions the teacher will collect and moderate.

A ready-made 2050 example is available for each municipality. Examples are starting points for discussion. The idea check counts proposals and suggested rules by topic. The energy mix is a scenario. Neither is a measured climate outcome. Compare the model with the original observations, record disagreements and fill in the [class decision sheet](https://hofda.github.io/suedtirol-2050/unterricht.html?blatt=beschluss). Set a date to check what changed.

### Turning a wish into a 3D invention

For an idea that needs its own shape, the project team or the AI can design a custom place directly in the plan. Look at place `p2` in `demo/meran-welt.json` for the rain flower at Thermenplatz. Its petals repeat around the stem, and its basin and benches are part of the same model. Open Meran in 2050, tap the flower and choose **Regnen lassen** to see it open.

The generated brief and the server use the same schema. Keep the child's contributors and map anchor. Use `type: "custom"`, a fallback shape and a `parts` array. Boxes, cylinders, cones, ellipsoids, domes, rings, arches and freeform triangles can be combined. Each part has a centre in local metres, dimensions or triangle coordinates, rotation in degrees, material, colour and radial repeat count. Plans allow 64 definitions per invention, 24 repeats per part and 1,200 pieces per world including copies. Earlier plans still use their original shapes.

Parts can move. A place lists up to eight `motions`, and each part names the ones it follows in `moves` (up to two: the second carries the first).

| `kind` | what happens |
| --- | --- |
| `turn` | turns by `amount` degrees every `seconds`, on and on |
| `swing` | to and fro by `amount` degrees |
| `float` | up and down by `amount` metres along `axis` |
| `fold` | turns by `amount` degrees around the hinge at `pivot` while `when` holds, then back |
| `slide` | moves `amount` metres along `axis` while `when` holds, then back |
| `follow_sun` | turns upright so that the front (+Z) faces the sun |

`when` is `always`, `rain`, `snow`, `sun`, `day`, `night` or `near` (somebody stands within 25 metres). Draw the resting state. `pivot` and `axis` belong to the part before it is repeated, copies carry them along. The place reserves the space its parts need while moving. The card says what sets an invention going and offers a link that starts the rain or the night. With reduced motion switched on in the device, lasting movement stops and changes happen at once.

Preview the world before publishing. Check that the invention is recognisable, its supports meet the ground, its location fits the wish and the names on its card are right. The instant keyword-based preview still uses standard models. Original designs come from the AI or a team-edited plan.

### Post from 2050

Frame a view in the 3D world and choose **More → Post from 2050**. The editor shows the future at the same camera position. Address a school, mayor or the South Tyrolean Parliament, or type another recipient. Write from 15 June 2050 and sign with the class. A teacher checks the picture and message before export. Editing clears the check.

The 3D picture is rendered at 1720 × 925 pixels on both phones and computers. The two sides together measure 1800 × 2400 pixels, about 305 pixels per inch at 15 × 10 cm per side. Save a PNG to attach to an email or use **Print / PDF** in portrait orientation and fold along the line. On supported devices **Share** opens the system share sheet. Recipient text is printed on the card. Delivery is up to the teacher. The message stays in the editor until it closes. QR codes open published class worlds or public examples at the place of the picture. Local additions and private drafts have no QR code.

**Copy link** and **Prepare email** send the card as a link instead. The link opens the world where the picture was taken, at the same hour and in the same weather, and shows the card. The class that receives it looks around, finds a spot and chooses **Answer**. The answer shows a picture of the visited world, or of its own: once a class has started an answer, its own world offers to finish it, but only if the class chose **Save here for 30 days**. Before a link is made, the editor says what it holds. The card before, local additions and a whole unpublished world each go along only if they are ticked, and **Review contents** shows the complete text. To send just the card, save the PNG.

There is no mailbox. The text of a card sits behind the `#` of the link (`js/post.js`), so the website never receives it, and anyone with the link can read it. Published class worlds and examples give short links of about 400 to 700 characters. A class model that exists only on one device has no link until the teacher ticks the whole world. It then travels in the link, usually several thousand characters, too long for an email draft but fine to paste. Text from a link is cleaned, cut to the limits of the editor and marked as not checked by the project team.

### Exhibition

Every world is also an exhibition (`ausstellung.html`), for a school event, a corridor or the municipal council. Open it from the gallery, the teacher page or **More → Exhibition** in the 3D world. It shows the town with numbered places, up to eight ideas as Today and 2050 from the same spot with a slider, then what the class looks after, first steps, proposed rules, messages to adults and open questions, and at the end its postcards. The eight ideas start with the class's own inventions and give as many children as possible a place; the others are listed by name.

**Present** shows one room after the other on the full screen and moves from today to 2050 by itself. Arrow keys go back and forward, the space bar pauses, Escape ends it. `?vorfuehren` opens the page this way. **Print the panels** makes A4 pages in landscape format, one per room, to print or save as PDF and enlarge. Panels of published worlds and examples carry a QR code that opens the 3D world at the place of the picture.

The browser takes the pictures itself from the 3D world in a hidden frame (`exhibit` in `js/welt.js`), so they always match the model and nothing has to be stored. That takes about half a minute on a laptop; the texts are there at once. A device without WebGL shows the texts only. An exhibition opened from a class model that exists only on one device stays on that device.

A class can show cards it wrote or received. It sends the project team the links; the class that wrote a card has to agree. The team saves them in `eingang/<id>/post.txt`, one link per line, up to 12, and `klasse.mjs online` checks them and stores the text in the published world. The permission counts for one submission. A new one starts without cards.

## Running a lesson

Allow 50 minutes for observation, 50 to develop ideas and fill in the short questionnaire, and 50 to discuss and decide. A walk takes extra time. The lesson pack includes interdisciplinary fieldwork, a [strategy sheet](https://hofda.github.io/suedtirol-2050/unterricht.html?blatt=strategie), a printable questionnaire, role play, discussion cards, an editable parent letter and prompts about AI and climate concerns.

1. Open the teacher page, select a municipality or adjust the school on the aerial photo, then choose age, language and questions. Mini takes about 20 minutes, short 30 and long 50. Custom sets can include up to three teacher questions. Try the preview without saving a response.
   For **group work**, pick the group set: each team chooses one of the topics and answers six or seven questions written for its school level (ages 6–10, 10–14 or 14–19) in about 15 minutes. The questions can also be printed as worksheets.
2. Share the invitation link or QR code. Pupils answer on another device or in another browser profile than the teacher’s. They choose an animal nickname. They can skip questions and check their answers before handing them in. A selected observation point can be attached to a written answer with **Pin here**. A blank answer sends no pin. An unfinished questionnaire stays in its tab and is deleted after 30 minutes.
3. On the public site, collect each response by QR, answer link or file. Check the original answers, hide sensitive details or whole entries, then open the discussion view. This view omits nicknames. Check free text before projection.
4. Choose **Build the class model**. The browser uses keywords and pins. Each visible strategy can have its own speaker, including when several pupils choose the same landmark. Long text may be shortened for the speech bubble. Compare the proposals with the draft and rebuild after moderation. Share a finished model via the teacher page, or show it on the classroom screen.
5. The public site keeps one current class per browser. **Save class as a file** makes a private backup including answers, moderation, map and any generated world. **Open a saved class** restores it. Save before changing device, clearing storage or starting a new class. A backup can contain hidden answers.
6. Before somebody else uses the device, choose **Delete everything on this device** on the teacher page. It removes the class, answers, world, teacher links, drafts, cards, measurements and maps from the browser and closes the teacher page in other tabs. Downloaded files, classes on a server and the browser history remain.

## Local development and classroom server

Use a recent Node.js release with the built-in test runner. The Pages workflow uses Node 24.

```bash
npm ci
npm test
npm run build
npm run mock
```

Open `http://localhost:8790` for the classroom server. By default only this computer can reach it. To let tablets in the school network join, set all three variables. Without a certificate for that address the server does not start:

```bash
ZK_LAN_HOST=192.168.1.20 ZK_TLS_CERT=cert.pem ZK_TLS_KEY=key.pem npm start
```

Tablets then open the printed `https://` address and a short code, and responses arrive on the teacher page. Use a certificate the tablets trust. New classes can only be created on the computer that runs the server.

The teacher link contains a private key. The browser keeps it until the tab is closed, so store the link in a safe place, apart from the pupil invitations. Classes and maps are stored under the ignored `klassen/` directory. Set `PORT` or `ZK_STORE` to change those defaults.

`npm run mock` uses the local builder. `npm start` also supports optional generation through Claude with configured Anthropic credentials and `ZK_MODEL`. It stays off until `ZK_AI_DAILY_LIMIT` sets how many requests a day may be paid for. The teacher reads the exact text and approves it before each request. Check the school's rules before using an external service. The static site and the classroom server both support a lesson without generative AI.

## Publishing

Every push to `main` runs the tests, builds `_site/` and publishes it to GitHub Pages through `.github/workflows/website.yml`. To test the static flow, serve only `_site/` as a static directory. The build copies the browser entry points and their imports, the provincial data, registered examples, discovery tiles and approved class worlds. It verifies all 116 registry entries and checks the tile sources. It omits server files, incoming answers and local project backups, and it refuses a class world that names its school or holds a position other than the centre of a municipality.

Only the last job of the workflow may publish. All actions are pinned to a commit, and Dependabot proposes updates once a week. Pull requests are built and tested but never published. The two libraries under `vendor/` come from `tools/vendor/` with locked versions. `sh tools/vendor/build.sh --check` builds them again and compares them byte by byte.

### Optional public class projects

The teaching workflow works entirely without publication. If the school wants a public project, use the separate publication export after moderation and permission checks. That file excludes hidden answers, examples, the school name and its exact position. The teacher page shows its complete text before saving and refuses contact details. Set the public project inbox in `js/kontakt.js` or give the teacher a recipient separately. The teacher saves the moderated file, opens the email draft, attaches that exact file and sends it. The draft contains no answers. Never attach a private backup.

After sending, choose **Email sent · Track publication**. The teacher page stores the class ID and a random reference for this export locally. It checks on reopening, on returning to the tab and every five minutes while visible. A matching published world and any required map unlock **Explore our world**. This tracks one submission in the current browser. It cannot confirm email delivery or notify a closed browser.

For the project team, `node tools/klasse.mjs neu <file>` checks the submitted file and writes private input and a request under `eingang/<id>/`. It accepts only the approved file from **Save wishes**, never a private backup, and uses the map of the municipality. Prepare the plan as `plan.json` in the same directory. Check consent, contributor credits, anchors and the text. Run `node tools/klasse.mjs online <id> --reviewed <revision>` to validate and write the public world under `welten/`. The revision confirms that somebody checked place, texts, picture, cards and permission of exactly this submission. Test it at `welt.html?klasse=<id>` before committing the intended public files. A new import archives the previous plan, cards and picture locally and starts without them. Publication requires confirmed consent. After deployment, run `node tools/klasse.mjs antwort <id>` to verify the live revision and map, then paste the generated message into a reply to the teacher’s original email. No teacher address is stored on the site and the command sends no mail.

Only opted-in entries go into `welten/index.json`. They appear in the gallery (`galerie.html`), a map of South Tyrol with a number for every place, and the three newest ones on the start page. The list holds the place, the class name, the title, the number of pupils and ideas, three example ideas and a position rounded to 100 metres. For a picture, save a WebP file of up to 600 KB as `bild.webp` next to `plan.json`; in the browser console of the 3D view `zukunft.galleryPicture()` takes one of 960 × 540 pixels. Until a class has agreed, the start page does not mention the gallery. Unlisted worlds still have public URLs. `node tools/klasse.mjs weg <id>` removes the published files on the next deployment. Past Git commits remain accessible.

## The real place

For a school in South Tyrol the world is built on the real place, a 3.2 × 3.2 km square around the school (`js/geo.js`):

| What | Source | Used for |
|---|---|---|
| Buildings, streets, railways, rivers, lakes, land use, named places, trees | OpenStreetMap through the Overpass API (several public servers are tried in turn) | the footprints and the map that Claude reads |
| Terrain (DTM) and surface (DSM), 2.5 m | Province of South Tyrol, WCS `geoservices9.civis.bz.it` | the ground, and each building's height as surface minus terrain |
| Aerial photo 2023 | Province of South Tyrol, WMS `geoservices.buergernetz.bz.it` | the teacher's photo picker, the atlas and the broad ground colours of the *Today* view |
| Listed buildings and natural monuments | Province of South Tyrol, WFS `geoservices1.civis.bz.it` (CC0) | the places to discover |
| Terrain beyond the borders, 200 m grid | Copernicus DEM GLO-90, © DLR e.V. 2010–2014 and © Airbus Defence and Space GmbH 2014–2018, provided under COPERNICUS by the European Union and ESA | the relief maps |


The maps of all 116 municipalities come with the website (`demo/*-site.json`). For any other spot, usually the school itself, the teacher page fetches OpenStreetMap and the heights once, when the class is saved, and keeps the result as a compact delta-encoded **site** file. The classroom server writes it to `klassen/<code>.site.json`. On the public site it stays in the browser. The 116 bundled snapshots range from about 52 to 733 KB before compression. Use `node tools/make-site.mjs <E> <N> out.json ["School name"]` to make a site file on the command line (EPSG:25832).

### The look

The world is drawn as an illustration: plain colour areas, two soft steps of light, round tree crowns, even street colours and mountains that fade in layers. *Today* uses natural, muted colours. *2050* is livelier, with visible greenery. Terrain, building footprints, heights and streets come from the data above. Façade colours, windows, roof shapes and trees that are not on the map are invented.

- `PAINT` and `ATLAS` in `js/materials.js` hold the light steps and the colours of the two eras for all materials. Change the style there first.
- `js/world-real.js` holds the palettes for walls, roofs, ground and streets. The aerial photo only tints large areas such as meadows and fields.
- `js/streetscape.js` places street lamps and trees. Where the map has more forest than a device can draw, `thinForest` keeps the woods near the start complete and thins the others evenly.

### The interface

The pages follow the legend of a hiking map: white panels, thin lines, one green for the main action and one red for the trail. No emoji, shadows, gradients or slogans. Colours, buttons and headings live in `css/app.css`; the other style sheets only arrange them.

- The typeface is Atkinson Hyperlegible Next, served from `vendor/fonts/`. Its slashed zero makes "2050" hard to read, so `tools/null.py` cuts a plain zero, which `css/app.css` loads first. Class codes keep the slashed one.
- `js/zeichen.js` draws the symbols on pages, buttons and map markers. The shapes come from the Maki and Temaki map icons. `tools/zeichen.mjs` collects them into `js/zeichen-pfade.js`.
- `tools/tiere.html` draws the animal portraits in `img/tiere.webp` from the figures of the 3D world.
- `img/meran-heute.webp` and `img/meran-2050.webp` show the same view of Meran in both eras for the slider on the start page. The 2050 half is a vision with planted towers, houses grown from living trees, a path above the roofs and an airship. It is meant to encourage bold ideas and is not part of the Meran example. `tools/titelbild.js` holds the models, `node tools/titelbild.mjs` takes both pictures and the share image `img/vorschau.jpg` (needs Playwright, Chromium and ImageMagick).

The example towns only contain measures that could really be built. Floating gardens, giant trees and other inventions remain available for the pupils' own ideas (`wild: true`). A bridge without `wild` is a plain timber bridge for people and bicycles.

### Places to discover

`node tools/entdecken.mjs` downloads the official lists of South Tyrol and writes one small file per 10 × 10 km square to `data/entdecken/` (about 350 KB in all, a page loads one to four of them). It leaves out natural monuments that lost their protection, buildings that no longer stand, plain houses known only by their address, stations of the cross and protection zones. Run it again now and then: the lists change, and an old tree may have fallen.

`js/entdecken.js` picks up to 14 spots within walking distance, mixing the kinds, and adds them to the site file as `spots`. In the plan they have ids starting with `h`. `js/heisskuehl.js` adds a hot and a cool place to compare at the end of `spots`, so existing ids stay the same. It chooses them by size, trees and walking distance and leaves out places whose names suggest guests or customers. `js/runde.js` finds a long and a short round walk (`walksFor`) over the streets and paths of the map, which `js/wegenetz.js` turns into a network. It takes a detour to avoid climbs, stairs and larger roads, and ten metres uphill add a minute to the walking time. `runde=kurz` in the address of the viewer or the worksheet opens the short one, and `runde=22.183_-40.120` a walk past the places at these coordinates (metres east and south of the start). `js/stationen.js` keeps the teacher's own choice (`zk-runde:` in the browser's storage) and draws the list to tick. The planner does not know about traffic, closed gates or private paths, so the worksheet asks the teacher to walk it first. `js/aufgaben.js` holds the tasks, by kind of place and subject, in three languages.

The heights travel with each map as a grid of 25 m (`hm`, packed by `js/hoehen.js`), and roads that are stairs carry `s: 1`. `tools/make-site.mjs` adds both. `node tools/gelaende.mjs` adds them to all maps in `demo/` again. A map saved without them still works, its walk just knows nothing about slopes. `tasksFor(spots, i, stops)` hands out the tasks along a walk so that none comes twice. Only the hot and the cool place share theirs.

`js/messwerte.js` keeps what a group measures or notices at a stop. It is typed in on the card of the place in the viewer and stays on that device (`zk-messung` in the browser's storage). The sign on the map shows the ground temperature, and the card compares the hot with the cool place. The workshop starts from these values. In the questionnaire a pupil can take them into an answer, where they stand in square brackets: `[Gemessen, Parkplatz: Luft 31 °C, Boden 48 °C.]`. They reach the teacher only this way. The automatic plan and the instructions for Claude treat the brackets as facts about today, not as wishes.

### Loading a world

The classroom server supplies the two elevation grids for a registered town in one request to `api/terrain/<id>`. The server shares concurrent requests for the same town and quality setting. It keeps up to 24 results in memory for up to a day. The first request still needs two provincial WCS downloads. A static host, a custom location or a failed server request uses the browser's direct WCS path. The existing browser cache stores elevations at decimetre precision for up to 30 days.

The transfer format in `js/height-grid.js` predicts centimetre values from neighbouring samples and groups the residual bytes for Brotli or gzip. It preserves missing pixels and the WCS grid dimensions. For WCS grids with sub-centimetre values the server appends the affected sample indices and their original 32-bit values. The viewer restores them after decoding. Centimetre-only grids keep the original format. Run `node --test tools/height-grid.test.mjs` to check the codec and all demo coordinates.

The viewer queues shaders while loading the site. It keeps contributor positions and traffic routes available immediately and creates character and vehicle models when they become visible. Aerial photos stream separately. The mini-map is built on first use on small touch screens.

All towns share the terrain and building renderer. Terrain tiles in each horizontal band share vertices, and equal-height bands reuse triangle indices. Window panes use four corners. Adjacent building faces share corners only if their positions, colours and normals match. Face order identifies buildings when clicked. Run `node --test tools/*.test.mjs` to check geometry, picking and the elevation data.

For a startup comparison, use `welt.html?ort=<id>&q=2&ruhig` at a fixed viewport. Include a large city (Bozen or Meran), a mid-sized site (Martell) and a small one (Prettau). Measure both loading screen removal and the first frame after the mini-map draws. Repeat in the same context to check the browser cache. Report shader warm-up and subsequent image downloads separately.

The map data is © OpenStreetMap contributors (ODbL), and the heights and aerial photos come from the Province of South Tyrol. The world shows both credits.

## How the world is made

The local builder in `js/sofortplan.js` and the optional AI workflow produce a structured plan. `js/plan.js` checks each plan and attaches strategies to places, proposed changes or individual figures. Pins are stored as metre offsets from the class centre. The map catalogue resolves the selected landmark before other features that share the same building. Shared plans carry references to rematch features on another device.

`js/world-build.js` places models, figures, trees and vehicles. `js/world-real.js` builds the mapped terrain, roads and buildings. A separate generic layout supports exercises without a real map. `js/render.js` adapts rendering quality, and `js/warm.js` starts shader compilation while data loads. The viewer includes the Today/2050 comparison, tour, walking and flying, postcards and WebM recording in browsers with compatible recording support.

| URL option | Result |
|---|---|
| `welt.html?ort=aldein` | Explore today's map |
| `&zukunft=1` | Open the illustrative 2050 model |
| `&intro=1` | Start the optional animated transition |
| `&ruhig` | Reduce movement |
| `&lite` or `&q=0` through `&q=4` | Adjust rendering detail |
| `?E=…&N=…&name=…` | Start at a point in South Tyrol, in EPSG:25832 |
| `?klasse=…`, `?k=…`, `?lokal=1` or `#plan=…` | Open a finished project |
| `&heute=1` | Return to today's map from a project |
| `&bild=…` | Start where a postcard was written: camera, hour and weather |
| `#post=…` | Show the postcard that came with the link |

## Classroom privacy

- Use animal nicknames and avoid private addresses, photos or names in free text. Mark public places only. Browser dictation is optional and may use a remote service.
- A class in South Tyrol can be set up at the school itself. That exact point and the name of the school stay in the teacher’s browser. Invitations, shared worlds, the file for the project team and published worlds use the centre of the municipality (`js/privacy.js`). Pins are moved along, and pins beyond its map are left out. With the map switched off, no position is shared at all.
- Before a shared world, a file for the project team or an AI brief leaves the device, the teacher page shows its full text. Nothing is copied, saved or sent without a tick.
- Invitations contain class settings and that centre. Response and project links and QR codes carry content. Treat them like the corresponding files. A recipient can read them. Share them only with the intended group.
- A postcard link carries the message and the names on the card. The card before, local additions and an unpublished class model are added only if they are ticked. The teacher checks the contents before the link is made.
- The idea link opens a separate copy. Editing an incoming link updates that copy in the address bar and leaves the device’s existing draft alone. When sharing an idea from a local or imported class model, check the full model first. The link needs to include that model so another device can open it.
- The public site stores classroom data in the browser until the teacher deletes it there. The optional school server stores it on the host. The site host and mapping services can see network requests. Map requests may include the selected area.
- An optional external AI request includes visible answers, nicknames and place information. Review the content, school permissions and service settings first. Adapt the parent letter to the actual lesson.
- Hiding an answer affects subsequent generation. Rebuild the model and replace any older shared copies after a correction. Already distributed files, links and published Git history cannot be recalled by hiding an answer.

## Files

| File | Purpose |
|---|---|
| `index.html`, `js/fragen.js` | start page and questionnaire |
| `galerie.html`, `js/galerie.js`, `js/klassenwelten.js` | gallery of class worlds on the map |
| `ausstellung.html`, `js/ausstellung.js`, `css/ausstellung.css` | exhibition of a class world: page, full screen, printed panels |
| `js/questions.js` | stations, facts with sources, questions, question sets, cleaning of answers |
| `js/gruppen.js` | group work: topics and questions for three school levels |
| `js/texts-klasse.js` | texts of the questionnaire and the teacher page |
| `js/pinmap.js`, `js/minimap.js` | pin selection and the town map |
| `unterricht.html`, `js/unterricht.js`, `css/unterricht.css` | lesson material and paper questionnaire |
| `js/entdecken.js`, `js/entdecken-kacheln.js`, `data/entdecken/`, `tools/entdecken.mjs` | places to discover: the official lists and the choice around a school |
| `js/runde.js`, `js/stationen.js`, `js/wegenetz.js`, `js/heisskuehl.js`, `js/aufgaben.js`, `js/messwerte.js` | street walks, place tasks, measurements and example strategies |
| `js/heute.js`, `js/arbeitsblatt.js` | Today markers, tasks and printable worksheets |
| `js/ortswahl.js`, `js/leseansicht.js` | town search, cross-page links and the reading view |
| `js/werkstatt.js`, `js/ideen.js` | proposal workshop, topic counts and local idea links |
| `js/sofortplan.js` | the instant builder: from answers to a plan without AI |
| `suedtirol.html`, `js/suedtirol.js`, `js/suedtirol-3d.js`, `js/orte.js`, `data/gemeinden.json` | 3D atlas, aerial photography, elevation bands, illustrative sunlight, 116 municipalities with local names, example models and map cache |
| `js/autoplan.js` | deterministic 2050 vision synthesizer for all 116 municipalities (`synthesize2050Plan`) |
| `js/teilen.js` | a class, answers or a world as a link or a row of QR codes, and back |
| `js/privacy.js` | the public centre that stands in for the school, and moving pins between the two maps |
| `js/device.js` | what stays in the browser, and deleting all of it |
| `js/inhalt.js` | the readable text of everything that is about to leave the device |
| `js/postkarte.js`, `js/post.js` | the postcard editor and the received card; cards, views and answers in links |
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
| `js/materials.js`, `js/nature.js` | surfaces, water, the 2050 wave and vegetation |
| `js/plan.js` | plan schema, validator, repair |
| `js/prompt.js` | the request to Claude |
| `js/world-build.js` | layout, moving things, invented worlds |
| `js/prefabs.js`, `js/parts.js`, `js/figures.js` | models of the places, people, vehicles, furniture and the pupils' animals |
| `css/app.css`, `js/zeichen.js`, `js/zeichen-pfade.js` | shared look of all pages, map symbols |
| `js/invention.js` | custom designs from the class plan and how their parts move |
| `js/kit.js` | basic shapes, palette, kinds of surface |
| `js/warm.js` | compiles the graphics programs early |
| `js/geo.js` | real place: OpenStreetMap and province data, site file, list of features for Claude |
| `js/world-real.js`, `js/streetscape.js` | the world on the real place, street lamps and trees |
| `js/wutil.js` | small shared helpers (noise, random numbers, segment index) |
| `tools/make-site.mjs` | make a site file on the command line |
| `js/terrain.js` | elevation model, map, landscape description |
| `js/texts.js` | texts of the start page and the world in DE/IT/EN, nicknames |
| `js/store.js` | server API or local storage |
| `server.mjs`, `tools/classroom-policy.mjs` | classroom server, who may reach it, daily limit for the Claude call |
| `data/` | elevation model (200 m grid) and the municipalities |
| `demo/` | example worlds and `beispiel-antworten.json` for the teacher page |
| `tools/*.test.mjs` | tests |
| `vendor/three.js` | three.js 0.180 with OrbitControls (`tools/build-three.sh`, locked versions in `tools/vendor/`) |
| `vendor/fonts/` | Atkinson Hyperlegible Next (SIL Open Font License) |
| `tools/zeichen.mjs`, `tools/null.py`, `tools/tiere.html` | make the symbols (Maki and Temaki, CC0), the plain zero and the animal portraits |
| `vendor/jsqr.js` | jsQR 1.4.0 (`tools/build-jsqr.sh`), loaded only where the browser cannot read QR codes itself |
| `tools/build-site.mjs`, `.github/workflows/website.yml` | the website |

### Changing the questions

Questions, stations and facts live in `js/questions.js`, those for group work in `js/gruppen.js`. Keep question IDs stable because saved answers use them. A new fact needs `src` and `url`, and should be read on that page first. `st: true` shows it only to places in South Tyrol.

## Limits

- Routes are calculated on the street graph. Access, path condition and accessibility require local verification. Monument records can change. Some localities have no listed tree near the chosen point.
- Today combines maps, a 2023 aerial image where available and simplified buildings. A map feature may be outdated. Height and imagery services can be slow or unavailable. The built-in elevation grid has 200 m spacing and smooths narrow valleys.
- A device without WebGL 2 uses the reading view with a flat walk map, observation tasks, strategies and printed activities. Free 3D navigation and recording require a capable device.
- The keyword builder may misunderstand a suggestion. The group should check the model, particularly before sharing it. Energy shares and terrain lighting illustrate scenarios.
- Without a classroom server, pupils must hand in their responses. Long links can exceed a messaging app's size limit. QR camera access needs a supported browser and secure context. Files remain available.
- Tests use fictional pupil responses. The optional external AI service, camera scanning on a physical phone and a real classroom outing need separate checks.
