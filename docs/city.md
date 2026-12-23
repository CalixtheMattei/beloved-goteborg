[Beloved Göteborg](../README.md) / [Contributing](../CONTRIBUTING.md)

# How Göteborg is built

## Vehicles

The original 33 m tram model is an approximation of the double-ended M33B, based on the [operator’s fleet guide](https://goteborgssparvagar.se/om-oss/sparvagnar/) and [M33 design illustrations](https://goteborgssparvagar.se/form-och-design-klar-for-goteborgs-nya-sparvagn/). It represents every tram in the simulation and operator view, including the reconstructed 10H route. It does not identify which vehicle is running the service. Nearby trams use shared detailed sections and individual destination displays. The map uses simpler bodies at a distance.

The rigid and articulated buses use [Volvo 7900 Electric proportions](https://www.volvobuses.com/en/city-and-intercity/buses/volvo-7900-electric/specifications.html), inspired by [Göteborg’s electric fleet](https://www.volvobuses.com/en/news-stories/stories/2021/dec/the-impact-of-the-gothenburg-electric-delivery.html). Ferry 285 uses the dimensions of [Älvsnabben 4](https://transdev.se/wp-content/uploads/sites/5/2024/07/Alvsnabben-4-tillganglighet-uppdaterad-20150708.pdf). The shorter crossings on 286 and 287 use a double-ended model based on [Älveli and Älvfrida](https://transdev.se/wp-content/uploads/sites/5/2024/07/Alveli-och-Alvfrida-tillganglighet.pdf). Service numbers select representative models. Actual vehicle assignments can differ.

## Buildings and streets

The city is reconstructed from open data in Three.js. [Karlatornet](https://karlatornet.se/) uses a custom 246 m, 74-storey model aligned with the municipal roof record. Its [twisting middle section](https://www.som.com/projects/karlatornet/), façade and crown are approximations. Stora Teatern and selected street-facing roofs around Vasaplatsen, Vasagatan and Aschebergsgatan use additional modelled geometry. The shop displays and businesses are illustrative. Two entrances use street photos of Vasagatan 42 and 46.

Street materials, pavement widths, crosswalks, platform edges, glass reflections, window treatments and shop awnings are illustrative. The scene uses surveyed and mapped positions, generated materials and municipal aerial imagery. Selected walls along line 10 use photographs from Wikimedia Commons. Some window groups repeat and some side elevations reuse details from the front. Other multi-storey buildings can use a shared library of Göteborg window, brick and balcony samples. These are illustrative. [View only location-matched photos](http://127.0.0.1:8787/?line=10&from=Vasaplatsen&view=cinema&facades=matched) to hide shared samples. The model retains generated walls while images load. See [photographers, licences and adaptations](https://goteborg.calixthemattei.com/facades/credits.html). The close camera can pass behind poles, trees and buildings on some curves.

## City data

The [municipal CC0 aerial coverage](https://catalog.goteborg.se/store/6/resource/2689) spans 20 × 22 km. The higher-detail centre covers 6 × 5 km. The central 8 m terrain grid uses [Göteborgs Stad 2022 elevation data](https://opengeodata.goteborg.se/files/hojdmodell/2022/hojdmodell_2022_en.pdf). The outer 50 m grid is interpolated from surveyed heights in [Baskarta](https://catalog.goteborg.se/store/6/resource/6500). Municipal roof contours supply 10,108 central and 20,882 outer building sections along transit corridors. Other buildings and street paths derive from [© OpenStreetMap contributors](https://www.openstreetmap.org/copyright) via OpenFreeMap and OpenMapTiles. See [the route guide](../ROUTES.md) for geometry, timetables and provenance. The combined derived database in [dist/city.json](../dist/city.json) is made available under [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/).

## Squares and river

At Götaplatsen and Järntorget, the fountains, bronze figures and surrounding landmarks are approximate 3D reconstructions. Selected photographs wrap the geometry, including the Poseidon sculpture and the reliefs around Järntorgsbrunnen. Some details repeat where the photographs only show part of a surface. The river reflects a second camera view near the waterfront. Ripples, ferry wakes, pedestrians, passengers and night lighting are simulated.

## Scope and credits

The model reconstructs buildings from survey information. Façades, roofs, bridges, lighting, models, pedestrians, cars, terrain between measurements and simulated vehicle timing are approximate. This independent project does not include Göteborg’s Unreal Engine scene. Jussi Saurio’s [Helsinki transit in 3D](https://github.com/jussisaurio/hsl-3d) inspired the navigation and original local activities. The project is independently implemented. See the bundled [Three.js](../dist/three-LICENSE.txt) and [DM Sans](../dist/dm-LICENSE.txt) licences.

The README shows three frames rendered with custom camera positions. The Poseidon model uses a crop of [At Göteborg 2026 0147.jpg](https://commons.wikimedia.org/wiki/File:At_G%C3%B6teborg_2026_0147.jpg) by Mike Peel (www.mikepeel.net), projected onto the sculpture under [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). See the [complete photo credits](../dist/facades/credits.html) and [source metadata](../scripts/facade-sources.json) for the other images and adaptations.
