# Beloved Göteborg

Explore Göteborg’s public transport network on an interactive 3D map. Pick a tram, bus or ferry and follow it from above, take a window seat or get off and explore on foot.

**[Explore the map](https://goteborg.calixthemattei.com/)**  ·  [Run locally](#run-locally)  ·  [Fork on GitHub](https://github.com/CalixtheMattei/beloved-goteborg/fork)  ·  [Contribute](CONTRIBUTING.md)

[![Three views from the simulation. A blue line 10 tram bound for Doktor Sydows Gata, Poseidon at Götaplatsen and a ferry crossing the river at night.](docs/images/goteborg.jpg)](https://goteborg.calixthemattei.com/?line=10&from=Brunnsparken&source=simulation&view=cinema)

*Frames from the simulation · [Map data](docs/city.md) · [Photo credits](https://goteborg.calixthemattei.com/facades/credits.html)*

## Pick a ride

These links start in simulation. Press **C** to switch between Cinema and Follow, **H** to hide the controls, or **Esc** to get off.

| Board | What to look for |
| --- | --- |
| [Tram 10 at Brunnsparken](https://goteborg.calixthemattei.com/?line=10&from=Brunnsparken&source=simulation&view=cinema) | Follow the blue tram past Kungsportsplatsen and along Avenyn to Valand. |
| [Bus 18 at Götaplatsen](https://goteborg.calixthemattei.com/?line=18&from=G%C3%B6taplatsen&source=simulation&view=cinema) | Drag the camera to look back at Poseidon and the art museum. |
| [Bus 61 approaching Järntorget](https://goteborg.calixthemattei.com/?line=61&metres=1930&source=simulation&view=cinema) | Look for the fountain as the bus heads towards Stenpiren. |
| [Ferry 286 on Göta älv](https://goteborg.calixthemattei.com/?line=286&metres=475&source=simulation&view=cinema) | Switch to night with the sun icon and watch the reflections break up in the wake. |
| [Historic tram 10 from Guldheden](https://goteborg.calixthemattei.com/?line=10H&from=Guldheden&source=simulation&view=passenger) | Take a passenger seat on the old route to Väderilsgatan. The map calls this reconstruction **10H**. |

The map covers 13 present-day tram lines, 18 city bus routes, 114 additional bus segments and three ferry crossings. Today’s line 10 runs between Lindholmen and Doktor Sydows Gata. [Compare the two routes](ROUTES.md#line-10) or [learn the controls](docs/rides.md).

**Where are the vehicles?** Simulation moves them along saved routes. When connected, the map can also show Västtrafik’s interpolated position estimates. These can lag behind a vehicle’s actual location. For travel plans, check [Västtrafik](https://www.vasttrafik.se/).

## Run locally

You need **Node.js 22+**, Git and a **WebGL 2** browser. The simulation includes the city, routes, images and Three.js. You can run it offline after cloning, without installing packages or creating an API account.

```sh
git clone https://github.com/CalixtheMattei/beloved-goteborg.git
cd beloved-goteborg
node server.mjs
```

Open [the local map](http://127.0.0.1:8787/) or [start on tram 10](http://127.0.0.1:8787/?line=10&from=Brunnsparken&source=simulation&view=cinema). Stop the server with **Ctrl+C**. Run `node --test test.mjs` for the offline test suite.

To work on your own copy, [fork the repository](https://github.com/CalixtheMattei/beloved-goteborg/fork) and replace `CalixtheMattei` in the clone URL with your GitHub username. **`dist/` contains the editable source.** Change a file and reload the page. The [contributor guide](CONTRIBUTING.md) walks through a first edit, testing and opening a pull request.

## How the city works

Göteborgs Stad’s elevation measurements, roof outlines and aerial imagery give the city its shape. Three.js draws the scene, using street and building data from [© OpenStreetMap contributors](https://www.openstreetmap.org/copyright). Selected walls use photographs aligned to the building. Other streets use generated façades or shared architectural details.

| If you’re curious about… | Start here |
| --- | --- |
| How a tram follows the track and stops at a platform | [Route geometry and sources](ROUTES.md) · [Vehicle motion](dist/transit.js) |
| The M33 tram, electric buses and river ferries | [Tram model](dist/m33.js) · [Bus and ferry models](dist/fleet.js) |
| Karlatornet, Poseidon and reflections on the river | [Tower](dist/karlatornet.js) · [Squares](dist/squares.js) · [Water](dist/river.js) |
| Improving a street from a passenger’s perspective | [Buildings and streets guide with before-and-after views](docs/realism.md) |
| Adding a photo to a specific building | [Find a wall and align a photograph](docs/facades.md) |
| Connecting your own Västtrafik account | [Optional operator setup and data limits](docs/operator.md) |

## Why line 10?

I used to take the 10 in Göteborg. While testing the passenger view near Valand, I caught myself watching the familiar buildings go by. For a moment, it felt like I was back on the tram.

## Credits and reuse

Jussi Saurio’s [Helsinki transit in 3D](https://github.com/jussisaurio/hsl-3d) inspired this independent project. Thanks to Göteborgs Stad, OpenStreetMap contributors, Västtrafik via Trafiklab and the Wikimedia Commons photographers.

**Original code** · [MIT](LICENSE). You can use, modify and distribute the code, including in commercial projects. Keep the copyright and permission notice with copies or substantial portions.

**Data and assets** · The MIT licence covers the original code only. Check the terms for each asset you reuse.

| Material | Licence or source |
| --- | --- |
| [Combined city database](dist/city.json) | [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/) |
| [Göteborgs Stad aerial imagery](https://catalog.goteborg.se/store/6/resource/2689) | CC0 |
| Routes, stops and platform data | [Sources and coverage](ROUTES.md) |
| Photographs and textures | [Credits, adaptations and individual licences](https://goteborg.calixthemattei.com/facades/credits.html) |
| Bundled library and font | [Three.js](dist/three-LICENSE.txt) · [DM Sans](dist/dm-LICENSE.txt) |

See [city sources and credits](docs/city.md) for the modelling details and the images used above.
