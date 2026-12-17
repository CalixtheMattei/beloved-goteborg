# Beloved Göteborg

[Explore the live map](https://goteborg.calixthemattei.com/) · [Ride historic line 10 from Guldheden](https://goteborg.calixthemattei.com/?line=10H&from=Guldheden) · [Play the city quiz](https://goteborg.calixthemattei.com/?activity=quiz)

Explore Göteborg’s tram, bus and ferry routes in a 3D city model. Use **Node 22 or newer** and a WebGL 2 browser. There are no package dependencies.

```sh
node server.mjs
```

Open [the map](http://127.0.0.1:8787/) or [set up Västtrafik](http://127.0.0.1:8787/setup). Paste your Client ID and Secret once and choose **Save and open map**. When Västtrafik accepts them the server switches to the operator feed and opens the map. The next launch loads the saved configuration automatically. The clock menu lets you return to simulation. Historical line 10 always uses simulation.

Run `node --test test.mjs` to test the integration against synthetic responses. No credentials are required.

## Places to start

- [Historic line 10 from Guldheden](http://127.0.0.1:8787/?line=10H&from=Guldheden) runs via Gropegårdsgatan to Väderilsgatan. [Begin one stop before Gropegårdsgatan](http://127.0.0.1:8787/?line=10H&from=Rambergsvallen) for a shorter ride. 10H is a label used only by this simulation.
- Open Stops to jump aboard, see other lines, watch a stop or set a 180 m reminder. Turn on sound under More for a chime. Stars, stamps, tickets and quiz progress stay in the browser. Shared links require access to the same site.
- Click the yellow ticket or press G for all seven side trips. [Open the city quiz](http://127.0.0.1:8787/?activity=quiz). T prints a souvenir ticket. R picks a surprise ride. P saves a postcard.
- M opens the 2D route overview. Use / for stop search, H to fold the controls, and Escape to leave a ride. Drag to look around. The More menu includes walking, flying and a city tour. Move with WASD, hold Shift for speed, use Q and Z for altitude and E to board near a vehicle at rest.

## Optional Västtrafik connection

Use the [developer portal](https://developer.vasttrafik.se/guides/get-started) to create a personal login, register an application and subscribe to [Planera Resa v4](https://developer.vasttrafik.se/apis/13/v4). Follow Västtrafik’s applicable usage and attribution terms. Set VASTTRAFIK_CLIENT_ID and VASTTRAFIK_CLIENT_SECRET in the server process environment using a secret manager. Never enter them into a URL, browser bundle, public source file or chat.

The local setup page writes a plaintext, owner-only file named `.env.vasttrafik` next to the server. It is ignored by Git. Set `GBG_ENV_FILE` to put it in a different private directory outside the web root. This file only contains the two credential fields and is replaced when you save a new pair. Keep it out of archives and cloud sync. You can instead set both environment variables before launching the server. These take precedence and disable form updates.

The setup page and server listen on IPv4 loopback only. Keep the setup form private. For a hosted deployment, supply the two values through server-side secrets and serve only the public assets and read-only feed endpoints. The offline copy uses simulation. No tracked files contain operational credentials.

The companion calls the OAuth token endpoint, caches a token in memory and requests tram, bus and ferry separately. Every 20 seconds the map refreshes estimates. At most 200 results per mode are requested for the map area. Data older than 60 seconds is dropped and the app returns to simulation. Missing modes and capped responses are listed in Vehicle data. These are [Västtrafik’s interpolated estimates](https://github.com/vasttrafik/api-pr-docs/blob/main/docs/REST.md#9-tjänst-för-fordonspositionering). They do not measure continuous GPS. Age is measured from the fetch. Speed is derived from successive positions, and matched stop order and bearing are local approximations. For actual departures and service status, use Västtrafik.

## City and credits

The municipal CC0 aerial coverage spans 20 × 22 km. The higher-detail centre covers 6 × 5 km. The central 8 m terrain grid uses [Göteborgs Stad 2022 elevation data](https://opengeodata.goteborg.se/files/hojdmodell/2022/hojdmodell_2022_en.pdf). The outer 50 m grid is interpolated from surveyed heights in [Baskarta](https://catalog.goteborg.se/store/6/resource/6500). Municipal roof contours supply 10,108 central and 20,882 outer building sections along transit corridors. Other buildings and street paths derive from OpenStreetMap via OpenFreeMap and OpenMapTiles. See ROUTES.md for geometry, timetables and provenance. The combined derived database in dist/city.json is made available under [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/).

The model reconstructs buildings from survey information. Façades, roofs, bridges, lighting, models, pedestrians, cars, terrain between measurements and simulated vehicle timing are approximate. This independent project does not include Göteborg’s Unreal Engine scene. Jussi Saurio’s [Helsinki transit in 3D](https://github.com/jussisaurio/hsl-3d) inspired the navigation and original local activities. The project is independently implemented. See the bundled Three.js and DM Sans licences in dist.
