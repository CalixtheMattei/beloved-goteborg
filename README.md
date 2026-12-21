# Beloved Göteborg

[Explore the live map](https://goteborg.calixthemattei.com/) · [Ride historic line 10 from Guldheden](https://goteborg.calixthemattei.com/?line=10H&from=Guldheden) · [Play the city quiz](https://goteborg.calixthemattei.com/?activity=quiz)

Explore Göteborg’s tram, bus and ferry routes in a 3D city model. Use **Node 22 or newer** and a WebGL 2 browser. There are no package dependencies.

```sh
node server.mjs
```

Open [the map](http://127.0.0.1:8787/) or [set up Västtrafik](http://127.0.0.1:8787/setup). Paste your Client ID and Secret once and choose **Save and open map**. When Västtrafik accepts them the server switches to the operator feed and opens the map. The next launch loads the saved configuration automatically. The clock menu lets you return to simulation. Historical line 10 always uses simulation.

Run `node --test test.mjs` for offline checks of the server, routes, lighting, platform matching, motion and synthetic timetable responses. No credentials are required.

## Places to start

- [Cinema ride on tram 10 at Kungsportsplatsen](http://127.0.0.1:8787/?line=10&from=Kungsportsplatsen&view=cinema). On any tram, bus or ferry ride, press **C** or choose **Cinema** next to **Follow**. The camera moves from a low tracking shot to a high view and back over 28 seconds. Try [bus 17](http://127.0.0.1:8787/?line=17&metres=8060&view=cinema&source=simulation) or [ferry 286](http://127.0.0.1:8787/?line=286&metres=408&view=cinema&source=simulation). Drag or zoom to take over, press **H** to fold the controls, or press **C** again to return to Follow.

- [Current tram 10 from Guldheden](http://127.0.0.1:8787/?line=10&from=Guldheden&view=passenger) starts at Doktor Sydows Gata and heads to Lindholmen. A starting stop requests simulation. Unrecognised or ambiguous names leave the rider on the map.
- [Historic line 10 from Guldheden](http://127.0.0.1:8787/?line=10H&from=Guldheden) runs via Gropegårdsgatan to Väderilsgatan. [Begin one stop before Gropegårdsgatan](http://127.0.0.1:8787/?line=10H&from=Rambergsvallen) for a shorter ride. 10H is a label used only by this simulation.
- Open Stops to board an approaching vehicle, start a simulated ride at a specific stop, see transfers, watch a platform or set a 180 m reminder. Reminders chime automatically. Sound under More adds the engine and Swedish stop announcements when supported by the browser. Stars, stamps, tickets and quiz progress stay in the browser. Shared links require access to the same site.
- Click the yellow ticket or press G for all seven side trips. [Open the city quiz](http://127.0.0.1:8787/?activity=quiz). T prints a souvenir ticket. R picks a surprise ride. P saves a postcard.
- M opens the 2D route overview. Use / for stop search, H to fold the controls, and Escape to leave a ride. Drag to look around. The More menu includes walking, flying and a city tour. Move with WASD, hold Shift for speed, use Q and Z for altitude and E to board within 65 m of a vehicle. In search, use the arrows to highlight a result, Enter to watch or Shift+Enter to ride. Try [Brunnsparken A1](http://127.0.0.1:8787/?stop=Brunnsparken&id=9022014001760001).
- The mode buttons show fleet totals, including vehicles off screen. A plus sign marks a capped result. Replay shows up to 40 seconds of the current ride at 4×. The fleet continues while you watch. Leaving the ride clears the recording.
- Day and night follow the sun in Göteborg, using the displayed clock. Tap the sun or moon to override the lighting. Choose Automatic lighting under More to restore it.

## Optional Västtrafik connection

Use the [developer portal](https://developer.vasttrafik.se/guides/get-started) to create a personal login, register an application and subscribe to [Planera Resa v4](https://developer.vasttrafik.se/apis/13/v4). Follow Västtrafik’s applicable usage and attribution terms. Set VASTTRAFIK_CLIENT_ID and VASTTRAFIK_CLIENT_SECRET in the server process environment using a secret manager. Never enter them into a URL, browser bundle, public source file or chat.

The local setup page writes a plaintext, owner-only file named `.env.vasttrafik` next to the server. It is ignored by Git. Set `GBG_ENV_FILE` to put it in a different private directory outside the web root. This file only contains the two credential fields and is replaced when you save a new pair. Keep it out of archives and cloud sync. You can instead set both environment variables before launching the server. These take precedence and disable form updates.

The setup page and server listen on IPv4 loopback only. Keep the setup form private. For a hosted deployment, supply the two values through server-side secrets and serve only the public assets and read-only feed endpoints. The offline copy uses simulation. No tracked files contain operational credentials.

The companion calls the OAuth token endpoint, caches a token in memory and requests tram, bus and ferry separately. While the map is open in operator mode, it refreshes estimates about every five seconds. Visitors share a five-second server cache for each batch of three mode requests. At most 200 results per mode are requested for the map area. Data older than 60 seconds is dropped and the app returns to simulation. Missing modes and capped responses are listed in Vehicle data. These are [Västtrafik’s interpolated estimates](https://github.com/vasttrafik/api-pr-docs/blob/main/docs/REST.md#9-tjänst-för-fordonspositionering). They do not measure continuous GPS. Age is measured from the fetch. Speed is derived from successive positions, and matched stop order and bearing are local approximations. For actual departures and service status, use Västtrafik.

The map animates each pair of confirmed estimates over about five seconds, so rides generally trail the feed by one poll plus smoothing and network latency. Västtrafik calculates positions for the request time using stop timings and average speed. This polling interval is a map setting, independent of how often the vehicles report to the operator. The server includes one previous point for each matching journey when available. A cold start needs two reports to show movement. Vehicles accelerate and brake gradually, with a short braking allowance between stops if the next report is late. They do not extrapolate indefinitely. A disappeared vehicle retains its last pose until its report reaches 60 seconds of age. Shared operator links try the original journey ID, then another vehicle of the same line and mode. Simulation links carry their source explicitly.

For a selected ride or watched stop, the companion can request [Västtrafik arrivals](https://github.com/vasttrafik/api-pr-docs/blob/main/docs/REST.md#102-stop-areasstopareagidarrivals) for a bundled stop area. It caches the response for 20 seconds and limits new lookups to one every three seconds. Only an exact match to a current journey reference with both planned and estimated times can produce an early or late label. The app drops timetable matches after 30 seconds. Otherwise the stop panel estimates time from route distance and speed, or shows that an ETA is unavailable. Neither the raw journey reference nor credentials are returned to the browser.

## City and credits

The original 33 m tram model is an approximation of the double-ended M33B, based on the [operator’s fleet guide](https://goteborgssparvagar.se/om-oss/sparvagnar/) and [M33 design illustrations](https://goteborgssparvagar.se/form-och-design-klar-for-goteborgs-nya-sparvagn/). It represents every tram in the simulation and operator view, including the reconstructed 10H route. It does not identify which vehicle is running the service. Nearby trams use shared detailed sections and individual destination displays. The map uses simpler bodies at a distance.

The rigid and articulated buses use [Volvo 7900 Electric proportions](https://www.volvobuses.com/en/city-and-intercity/buses/volvo-7900-electric/specifications.html), inspired by [Göteborg’s electric fleet](https://www.volvobuses.com/en/news-stories/stories/2021/dec/the-impact-of-the-gothenburg-electric-delivery.html). Ferry 285 uses the dimensions of [Älvsnabben 4](https://transdev.se/wp-content/uploads/sites/5/2024/07/Alvsnabben-4-tillganglighet-uppdaterad-20150708.pdf). The shorter crossings on 286 and 287 use a double-ended model based on [Älveli and Älvfrida](https://transdev.se/wp-content/uploads/sites/5/2024/07/Alveli-och-Alvfrida-tillganglighet.pdf). Service numbers select representative models. Actual vehicle assignments can differ.

The city is reconstructed from open data in Three.js. [Karlatornet](https://karlatornet.se/) uses a custom 246 m, 74-storey model aligned with the municipal roof record. Its [twisting middle section](https://www.som.com/projects/karlatornet/), façade and crown are approximations. Stora Teatern and selected street-facing roofs around Vasaplatsen, Vasagatan and Aschebergsgatan use additional modelled geometry. The shop displays and businesses are illustrative. Two entrances use street photos of Vasagatan 42 and 46.

Street materials, pavement widths, crosswalks, platform edges, glass reflections, window treatments and shop awnings are illustrative. The scene uses surveyed and mapped positions, generated materials and municipal aerial imagery. Selected walls along line 10 use photographs from Wikimedia Commons. Some window groups repeat and some side elevations reuse details from the front. Other multi-storey buildings can use a shared library of Göteborg window, brick and balcony samples. These are illustrative. [View only location-matched photos](http://127.0.0.1:8787/?line=10&from=Vasaplatsen&view=cinema&facades=matched) to hide shared samples. The model retains generated walls while images load. See [photographers, licences and adaptations](dist/facades/credits.html). The close camera can pass behind poles, trees and buildings on some curves.

The municipal CC0 aerial coverage spans 20 × 22 km. The higher-detail centre covers 6 × 5 km. The central 8 m terrain grid uses [Göteborgs Stad 2022 elevation data](https://opengeodata.goteborg.se/files/hojdmodell/2022/hojdmodell_2022_en.pdf). The outer 50 m grid is interpolated from surveyed heights in [Baskarta](https://catalog.goteborg.se/store/6/resource/6500). Municipal roof contours supply 10,108 central and 20,882 outer building sections along transit corridors. Other buildings and street paths derive from OpenStreetMap via OpenFreeMap and OpenMapTiles. See ROUTES.md for geometry, timetables and provenance. The combined derived database in dist/city.json is made available under [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/).

At Götaplatsen and Järntorget, the fountains, bronze figures and surrounding landmarks are approximate 3D reconstructions. Selected photographs wrap the geometry, including the Poseidon sculpture and the reliefs around Järntorgsbrunnen. Some details repeat where the photographs only show part of a surface. The river reflects a second camera view near the waterfront. Ripples, ferry wakes, pedestrians, passengers and night lighting are simulated.

The model reconstructs buildings from survey information. Façades, roofs, bridges, lighting, models, pedestrians, cars, terrain between measurements and simulated vehicle timing are approximate. This independent project does not include Göteborg’s Unreal Engine scene. Jussi Saurio’s [Helsinki transit in 3D](https://github.com/jussisaurio/hsl-3d) inspired the navigation and original local activities. The project is independently implemented. See the bundled Three.js and DM Sans licences in dist.

## Expanding the photographic façades

Run these commands from the project root using Node 22 or newer. The first two work offline. The last uses curl and the Wikimedia Commons API.

```sh
node scripts/build-facades.mjs
node scripts/build-facades.mjs --line=all
node scripts/build-facades.mjs --line=10 --discover --limit=24
```

- The default is present-day tram 10. Use any tram number or `--line=all` for the 13 current routes, with shared walls counted once. Use `--line=10H` separately for the historical reconstruction.
- The script casts 72 horizontal rays every 12 m along the track, takes the nearest wall within 140 m and ranks edges at least 3 m long by sightings. It ignores trees, terrain and building heights. This estimates visibility in plan view. A reviewed wall may have a photo on only part of its length.
- See `outputs/line10/queue.json` and `coverage.json` for the ranking and coverage. Network results go under `outputs/tram-network/`. City counts cover modelled building sections, which can share a property. A section can have both matched and illustrative sides. The coverage report uses the renderer’s upper-storey and wall-width criteria on exterior edges.
- Discovery searches up to the requested number of areas, caches responses and saves `candidates.json` and a searchable `review.html` beside the ranking. Repeating the command reuses cached results. The licence filter is an initial screen. Check the original file page, photographer, terms, address and side of the street. A geotag can locate the photographer across the street from the subject.

To add a verified photo, save the credited JPEG in `dist/facades/` and record its metadata, dimensions and SHA-256 digest in `scripts/facade-sources.json`. Copy the wall ID, edge and endpoints from the queue into `scripts/facade-survey.json`. For each section, give four clockwise source pixel corners starting at top left, the number of repetitions across and up, and the fractional start and end along the wall as seen from outside. Prefer unobstructed upper floors. The renderer projects each section above an illustrative street level. The original three buildings with custom roof and storefront geometry remain in `dist/kungsportsplatsen.js` and `dist/facades.js`.

Rerun the offline build to validate the geometry and JPEG files, regenerate `dist/facades/catalog.js` and update credits from `scripts/facade-credits.html`. Run `node --test test.mjs`, then check the result in WebGL 2. Discovery never publishes images or automatically assigns a street address.

### Brunnsparken to Valand

The [local cinema ride](http://127.0.0.1:8787/?line=10&from=Brunnsparken&source=simulation&view=cinema) uses the current Line 10 alignment. The camera looks ahead on bends in simulation. The operator camera follows the reported vehicle heading. The route and stops are unchanged.

`dist/boulevard.js` adds illustrative roof fittings, shops, seating and Kungsportsbron balustrades to the central area. `dist/traffic.js` batches animated pedestrians and cars on the existing paths. The display boards show the endpoints of Line 10. Building-specific photos use selected upper floors, sometimes projected onto adjoining walls or repeated along a simplified block. Ground floors, signs, overhead supports, lighting and vegetation remain approximations.

When the building address has been verified, the façade tool can rank nearby walls and draft the placement of a photograph. Give it the latitude and longitude of the subject. Supplying only the address prints the nearest candidates. The optional draft arguments use a source already recorded in the catalogue, a frontage width in metres, a site name and four clockwise pixel corners. This example locates Östra Hamngatan 33, which is already in the survey.

```sh
node scripts/build-facades.mjs --address=57.705498,11.968398
node scripts/build-facades.mjs --address=57.705498,11.968398 --source=geoall312 --width=23 --site="Östra Hamngatan 33" --pixels=463,85,805,88,809,380,453,377
```

Check the proposed edge and crop in `outputs/line10/draft.json`. The placement uses the nearest sampled wall, accounts for outline direction and centres a panel of the requested width on the address. Check the original photograph for trees and signs and adjust the repetition count before accepting a new placement.

### Line 10 street detail

The [simulated ride from Vasaplatsen](http://127.0.0.1:8787/?line=10&from=Vasaplatsen&source=simulation&view=cinema) runs towards Aschebergsgatan and Landala. The long brick frontage uses several perspective-corrected window groups from one location photograph. Balcony depth, railings and ground floors are modelled approximations. The multi-storey architectural samples in `dist/line-materials.js` are illustrative and hidden by `facades=matched`.

`dist/line-streets.js` creates short street sections near the camera from the present-day Line 10 path. The sections include kerbs, drains, parking markings and selected red cycle lanes. Offsets and markings are illustrative. The mesh follows the elevation triangles, leaves gaps at crossings and junctions, and never modifies vehicle paths.

Run `node scripts/build-groves.mjs` after changing tree, building or route data. It regenerates `dist/groves.js` offline using approximate woodland boundaries traced from the bundled municipal aerial tiles around Chalmers and Guldheden. A separate table relocates or hides mapped stems in the simulated carriageway. The original tree inventory remains in `city.json`.
