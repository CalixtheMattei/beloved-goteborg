[Beloved Göteborg](../README.md) / [Contributing](../CONTRIBUTING.md)

# Adding photographic façades

Start with a wall, identify the building and check the photo licence before adding an image. The [city guide](city.md) explains how the map mixes location-specific photography with shared materials.

## Find visible walls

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

## Place and validate a photograph

To add a verified photo, save the credited JPEG in `dist/facades/` and record its metadata, dimensions and SHA-256 digest in `scripts/facade-sources.json`. Copy the wall ID, edge and endpoints from the queue into `scripts/facade-survey.json`. For each section, give four clockwise source pixel corners starting at top left, the number of repetitions across and up, and the fractional start and end along the wall as seen from outside. Prefer unobstructed upper floors. The renderer projects each section above an illustrative street level. The original three buildings with custom roof and storefront geometry remain in `dist/kungsportsplatsen.js` and `dist/facades.js`.

Rerun the offline build to validate the geometry and JPEG files, regenerate `dist/facades/catalog.js` and update credits from `scripts/facade-credits.html`. Run `node --test test.mjs`, then check the result in WebGL 2. Discovery never publishes images or automatically assigns a street address.

## Brunnsparken to Valand

The [local cinema ride](http://127.0.0.1:8787/?line=10&from=Brunnsparken&source=simulation&view=cinema) uses the current Line 10 alignment. The camera looks ahead on bends in simulation. The operator camera follows the reported vehicle heading.

`dist/boulevard.js` adds illustrative roof fittings, shops, seating and Kungsportsbron balustrades to the central area. `dist/traffic.js` batches animated pedestrians and cars on the existing paths. The display boards show the endpoints of Line 10. Building-specific photos use selected upper floors, sometimes projected onto adjoining walls or repeated along a simplified block. Ground floors, signs, overhead supports, lighting and vegetation remain approximations.

When the building address has been verified, the façade tool can rank nearby walls and draft the placement of a photograph. Give it the latitude and longitude of the subject. Supplying only the address prints the nearest candidates. The optional draft arguments use a source already recorded in the catalogue, a frontage width in metres, a site name and four clockwise pixel corners. This example locates Östra Hamngatan 33, which is already in the survey.

```sh
node scripts/build-facades.mjs --address=57.705498,11.968398
node scripts/build-facades.mjs --address=57.705498,11.968398 --source=geoall312 --width=23 --site="Östra Hamngatan 33" --pixels=463,85,805,88,809,380,453,377
```

Check the proposed edge and crop in `outputs/line10/draft.json`. The placement uses the nearest sampled wall, accounts for outline direction and centres a panel of the requested width on the address. Check the original photograph for trees and signs and adjust the repetition count before accepting a new placement.

## Line 10 street detail

The [simulated ride from Vasaplatsen](http://127.0.0.1:8787/?line=10&from=Vasaplatsen&source=simulation&view=cinema) runs towards Aschebergsgatan and Landala. The long brick frontage uses several perspective-corrected window groups from one location photograph. Balcony depth, railings and ground floors are modelled approximations. The multi-storey architectural samples in `dist/line-materials.js` are illustrative and hidden by `facades=matched`.

`dist/line-streets.js` creates short street sections near the camera from the present-day Line 10 path. The sections include kerbs, drains, parking markings and selected red cycle lanes. Offsets and markings are illustrative. The mesh follows the elevation triangles, leaves gaps at crossings and junctions, and never modifies vehicle paths.

Run `node scripts/build-groves.mjs` after changing tree, building or route data. It regenerates `dist/groves.js` offline using approximate woodland boundaries traced from the bundled municipal aerial tiles around Chalmers and Guldheden. A separate table relocates or hides mapped stems in the simulated carriageway. The original tree inventory remains in `city.json`.
