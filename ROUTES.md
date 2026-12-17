# Göteborg route and overview data

The simulation has 35 entries. It follows one passenger path in both directions for each of the 13 numbered tram lines, 18 selected city bus routes, three ferries and a historical tram 10. The routes represent selected service patterns. Alternate destinations, roadworks, short turns and the actual return tracks can differ. These static paths and the vehicles moving along them do not provide real-time travel information.

## Geometry

- The tram and bus data come from Västtrafik via Trafiklab GTFS Regional, as published in the [Göteborg Public Transport map](https://agcghub.github.io/goteborg-bus-map/). The snapshot was generated on 26 October 2026. Passenger terminals are used instead of clipping the tracks to the central model. Each stop is projected to the route from the mapped stop records, with a 31 m tolerance. Stops with duplicate names are combined. This process can omit or misidentify an intermediate stop on complex alignments.
- Ferry paths are derived from [© OpenStreetMap contributors](https://www.openstreetmap.org/copyright) via OpenFreeMap and OpenMapTiles under ODbL. The piers follow [Västtrafik’s overview of river services](https://www.vasttrafik.se/info/alvsnabben-och-alvsnabbare/).
- The aerial imagery is [Göteborgs Stad Ortofoto 2025](https://catalog.goteborg.se/store/6/resource/2689), CC0. The map uses SWEREF 99 12 00 (EPSG:3007), in metres east and south of E 148032.65, N 6398538.89. The 10 × 11 tile grid has 2 km cells starting at local x −10200, z −11500.
- A line stores its ID, mode, a pair of destination names in arrival then departure order, an ordered array of distances in metres with stop names and the route polyline. Position zero is the first passenger stop. The last station distance is rounded down to the last full metre.

## Line 10

The [December 2026 timetable](https://tidtabeller.vasttrafik.se/5010__0__LINE__20261213__20270613__16224a08-1990-4971-8e12-dbeccd54a1d3__0,0__2830997.html) has 13 passenger stops between Lindholmen and Doktor Sydows Gata in Guldheden. The simulation covers approximately 7.22 km.

10H is a simulation-only label for the former full line 10. The 23 stops run from Doktor Sydows Gata to Väderilsgatan in Biskopsgården, including Gropegårdsgatan as stop 16 at 7.95 km. The terminal is 11.29 km from the start. The historic route is reconstructed from the south part of the current 10 and the north part of the 5, joined at Lilla Bommen with a gap of less than one metre. The track details show the later alignments. The stop names follow the [2024 Västtrafik map](https://www.vasttrafik.se/globalassets/media/kartor/linjenatskartor/sparvagn/sparvagn_stombuss_bat_aug_24_ny.pdf), which uses Frihamnen for the stop also known as Frihamnsviadukten. The [archived timetable](https://appassets.mvtdev.com/map/155/l/2750/633602.pdf#page=7) shows the full 32-minute journey as well as a shorter route ending at Eketrägatan. [Västtrafik’s December 2025 changes](https://www.vasttrafik.se/info/tidtabellsskifte-december-2025/) explain why the current line serves Lindholmen.
