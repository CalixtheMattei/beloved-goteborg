[Beloved Göteborg](../README.md) / [Contributing](../CONTRIBUTING.md)

# Optional Västtrafik connection

The simulation runs without an account. Add a connection only if you want to explore operator estimates for current services. Historic 10H always uses simulation.

## Connect locally

Use the [developer portal](https://developer.vasttrafik.se/guides/get-started) to create a personal login, register an application and subscribe to [Planera Resa v4](https://developer.vasttrafik.se/apis/13/v4). Follow Västtrafik’s applicable usage and attribution terms.

1. Start `node server.mjs` from the repository root.
2. Open the private setup page at `http://127.0.0.1:8787/setup` on the same machine. Enter your Client ID and Secret and select **Save and open map**.
3. Once Västtrafik accepts the pair, check **Vehicle data** on the map. Use the clock menu to return to simulation.

Alternatively, use a secret manager to set `VASTTRAFIK_CLIENT_ID` and `VASTTRAFIK_CLIENT_SECRET` in the server process environment before launch. These take precedence and disable form updates. Keep both values out of URLs, client files, screenshots, Git and chat.

## Keep setup private

The local setup page writes a plaintext, owner-only file named `.env.vasttrafik` next to the server. It is ignored by Git. Set `GBG_ENV_FILE` to put it in a different private directory outside the web root. This file only contains the two credential fields and is replaced when you save a new pair. Keep it out of archives and cloud sync.

The setup page and server listen on IPv4 loopback only. Keep the setup form private. For a hosted deployment, supply the two values through server-side secrets and serve only the public assets and read-only feed endpoints. Never expose the development server through a public proxy or tunnel.

## Positions and timing

The server calls the OAuth token endpoint, caches a token in memory and requests tram, bus and ferry separately. While the map is open in operator mode, it refreshes estimates about every five seconds. Visitors share a five-second server cache for each batch of three mode requests. At most 200 results per mode are requested for the map area. Data older than 60 seconds is dropped and the app returns to simulation. Missing modes and capped responses are listed in Vehicle data. These are [Västtrafik’s interpolated estimates](https://github.com/vasttrafik/api-pr-docs/blob/main/docs/REST.md#9-tjänst-för-fordonspositionering). They do not measure continuous GPS. Age is measured from the fetch. Speed is derived from successive positions, and matched stop order and bearing are local approximations. For actual departures and service status, use Västtrafik.

The map animates each pair of confirmed estimates over about five seconds, so rides generally trail the feed by one poll plus smoothing and network latency. Västtrafik calculates positions for the request time using stop timings and average speed. This polling interval is a map setting, independent of how often the vehicles report to the operator. The server includes one previous point for each matching journey when available. A cold start needs two reports to show movement. Vehicles accelerate and brake gradually, with a short braking allowance between stops if the next report is late. They do not extrapolate indefinitely. A disappeared vehicle retains its last pose until its report reaches 60 seconds of age. Shared operator links try the original journey ID, then another vehicle of the same line and mode. Simulation links carry their source explicitly.

## Arrival estimates

For a selected ride or watched stop, the server can request [Västtrafik arrivals](https://github.com/vasttrafik/api-pr-docs/blob/main/docs/REST.md#102-stop-areasstopareagidarrivals) for a bundled stop area. It caches the response for 20 seconds and limits new lookups to one every three seconds. Only an exact match to a current journey reference with both planned and estimated times can produce an early or late label. The app drops timetable matches after 30 seconds. Otherwise the stop panel estimates time from route distance and speed, or shows that an ETA is unavailable. Neither the raw journey reference nor credentials are returned to the browser.
