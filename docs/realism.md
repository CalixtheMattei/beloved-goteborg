# Beloved Göteborg · Buildings and streets

**Start at the window seat.** A rider should recognise a familiar stretch of Göteborg before the next stop appears on screen. Judge the work by what a person can see on the approach, through the turn and as the street falls behind.

For the interactive comparisons and copy button, open [realism.html](realism.html) from a local checkout. To try the ride links, run `node server.mjs` from the repository root with Node.js 22 or newer.

## Assignment to paste into a new session

> Improve one continuous stretch of Beloved Göteborg. Use the location I specify, or start on tram 10 from 4,360 to 4,560 metres through the turn at Valand. Follow `docs/realism.md`. Use the existing Three.js project. Work locally and carry the task through implementation, testing and before-and-after comparisons.
>
> Ride it first in simulation. Capture the ordinary passenger or side view and the exterior view. Find the two or three things that most weaken the illusion. Compare with Helsinki at the same camera height. Verify the place against Göteborg’s municipal data and recent street photographs. Use credited, reusable photos only after confirming the exact façade. Fix the most visible problem first, then its immediate surroundings. Keep what already works.
>
> Check the result in motion, in reverse, by day and at night. Try a second route through the area when possible. Show me matched before-and-after views and a short moving comparison. Explain what you verified, what you approximated, what the change cost and what you deliberately left alone. Stop when the stretch holds together at normal riding speed. Leave publishing and deployment for a separate request.

## Choose a place

Use [Helsinki in 3D](https://jussisaurio.github.io/hsl-3d/) to compare the apparent scale of buildings, detail at eye level, uninterrupted movement and the transition between near and distant scenery. Use Göteborg references for the actual design. Compare like-for-like camera heights and speeds. If you have only seen a film, say so.

Start with a short stretch where an improvement benefits several journeys. Prioritise a long view of an unconvincing corner over a tiny roof fitting visible for one frame. A good test is to hide the controls, pause at three points and ask what identifies this particular street.

| Starting ride | What to inspect |
| --- | --- |
| [10 · Brunnsparken to Valand](http://127.0.0.1:8787/?line=10&from=Brunnsparken&source=simulation&view=cinema) | Watch how the canal edge, bridge railings, Stora Teatern, shopfronts and rooflines meet as the camera rises. |
| [61 · Järntorget](http://127.0.0.1:8787/?line=61&metres=1930&source=simulation&view=cinema) | Look past the bus to the fountain, red-brick corner, shelter, paving and places people wait. |
| [18 · Götaplatsen](http://127.0.0.1:8787/?line=18&metres=4080&source=simulation&view=cinema) | Check Poseidon against the museum steps, then turn around and follow the long sightline down Avenyn. |
| [286 · Göta älv](http://127.0.0.1:8787/?line=286&metres=475&source=simulation&view=cinema) | Check the shoreline, quay height, lit windows and Karlatornet’s silhouette. Protect the night reflections and wake. |

Line 10 is a useful reference ride. Design improvements for the whole network. Use shared geometry and materials where they describe the same place. Keep landmark details local. A bus passenger and a tram passenger looking at the same corner should see the same building.

## Work from the street outwards

1. **Find the error before adding detail.** Match a reference photograph to the street by the junction, roof outline, neighbouring doors and direction of view. Check its date. If the tram appears to climb the pavement, inspect the kerb mesh, terrain and camera first. Preserve the route.
2. **Get the shape right.** Check footprint, height, floor count, corner angle, roof pitch and the gap to the next building. A cornice, recessed entrance or projecting balcony needs depth when it moves against the background. Flat brickwork and window ornament can usually live in a texture.
3. **Make the ground floor work at walking speed.** Align entrances with the pavement and upper window bays. Give glass a reveal, a darker interior and a restrained reflection. Vary shop widths, thresholds and awning depths using evidence. Avoid repeating a photographed business, pedestrian or parked car down the block.
4. **Join the street together.** Follow the grade with paving and kerbs. Taper kerbs into crossings. Check drains, cycle lanes, platform edges, rails, poles and wires from both directions. Look for floating furniture, markings through junctions and shimmering overlaps. Place benches, passengers and pedestrians where they have a reason to be.
5. **Leave space to see.** Vary tree crown height, density and spacing. Keep trunks out of tracks, doorways and footpaths. Preserve important views through the canopy. Check that the ordinary camera can pass a pole or shelter without spending the shot inside it.
6. **Return after dark.** Keep masonry darker than lit interiors. Vary which windows are on. Check for daylight baked into photographs, glowing roofs and reflections without a plausible source. Revisit in daylight so shadows cannot conceal a poor join.

## Three changes worth studying

These earlier comparisons show the local simulation. The current map may differ. See [city and map sources](city.md) and [photo credits and adaptations](https://goteborg.calixthemattei.com/facades/credits.html).

### Vasagatan 46

| Before | After |
| --- | --- |
| ![Repeated dark shop windows beside the tram](images/realism/vasagatan-46-before.webp) | ![An arched entrance and distinct shop windows beside the tram](images/realism/vasagatan-46-after.webp) |

Follow the doorway to the pavement. The entrance comes from a photograph of number 46. The signs and shop interiors are illustrative.

### Vasagatan rooftops

| Before | After |
| --- | --- |
| ![A flat corner with a green roof edge](images/realism/vasagatan-roofs-before.webp) | ![Pitched roofs and dormers wrap the corner](images/realism/vasagatan-roofs-after.webp) |

Look above the cornice. The roof pitch, dormers and chimneys change the silhouette even when the windows are too small to read.

### Chalmers

| Before | After |
| --- | --- |
| ![An exposed hillside beside a pedestrian crossing](images/realism/chalmers-before.webp) | ![Trees frame the track and kerbs taper into the marked crossing](images/realism/chalmers-after.webp) |

Follow the kerb into the crossing, then look through the trees. The space left open for the tram matters as much as the foliage.

## Use photographs carefully

Search by the Swedish street name, house number and nearest junction. Check Wikimedia Commons and the city’s historical collections for alternate views. Compare the photograph with current aerial imagery and a second angle before committing to a corner or roof shape. Record the source URL and date even for reference-only images.

Start with the [city data guide](city.md). Göteborgs Stad’s aerial imagery, heights and roof contours give the base shape. OpenStreetMap contributes street and building information. The scene is an independent reconstruction. A newer photograph can reveal a completed building missing from older survey data, as happened with Karlatornet. Record the discrepancy and isolate the correction.

- **Matched photograph** means the subject, address and side of the building have been checked. The photographer’s coordinates alone are insufficient. Check the original file page for the author, licence and permitted adaptations before including an image.
- **Illustrative material** means shared architectural details, repeated samples or generated surfaces. Use it where a reliable match is unavailable. Keep its status clear. Compare the normal view with `&facades=matched` to see which shared samples disappear.
- **Project a clean section.** Choose four corners clockwise from the top left. Rectify the perspective and align the crop to real bays, storeys and wall endpoints. Split at corners. Check from an oblique angle. Keep generated walls visible while images load.
- **Leave a record.** Add the image and source metadata, dimensions and digest to the existing pipeline. Put placement in `scripts/facade-survey.json` and source details in `scripts/facade-sources.json`. Regenerate the catalogue and credits. Follow the [façade guide](facades.md) and [photo credits](https://goteborg.calixthemattei.com/facades/credits.html). The project’s MIT licence covers original code only.

## First assignment · the last block before Valand

**Inspect the transition from the long frontage on Avenyn to the turn at Valand.** Begin with [the side window at 4,360 m](http://127.0.0.1:8787/?line=10&metres=4360&source=simulation&view=side) and [the opposite direction at 4,560 m](http://127.0.0.1:8787/?line=10&metres=4560&dir=-1&source=simulation&view=cinema). Turn to face the wall if necessary.

At revision [2c6eedf](https://github.com/CalixtheMattei/beloved-goteborg/commit/2c6eedf97b11a54e8897824778ebbcd1d72c594f), the survey flagged these candidates. Confirm them visually before choosing one.

| Building / edge | Line 10 distance | Why inspect it |
| --- | --- | --- |
| 346 / 0 | 4,416 m | Six tram lines see this edge in the plan-view scan. It already has steel and glass samples and modelled shops. Check the repeated bays and how the shopfronts meet the corner. |
| 686 / 15 | 4,524 m | The next frontage is close to the track. Check whether the material change and pavement make sense through the turn. |
| 10544 / 5 | 3,720 m | Alternative near Brunnsparken. Twelve tram routes appear in the scan. Use it if Valand already looks convincing or no better evidence is available. |

The network scan casts horizontal rays and ignores height, trees and terrain. Its ranking is a shortlist. A ray hit cannot tell you whether the rider can see a wall. Use the individual line’s queue for distances. The combined queue keeps the strongest observation, which can belong to a different route.

**A successful result** lets a rider see a coherent run of doors, windows and paving as the angle changes. A full-block photo that stretches across an entrance or duplicates a shop fails this test. If the current wall is convincing, document that observation and move on.

## Implementation notes

From the repository root, use Node.js 22+ and a WebGL 2 browser. Start the server in one terminal. The local ride links above use simulation and require no credentials.

```sh
node server.mjs
```

In a second terminal, refresh the visibility reports when choosing work. These commands also regenerate tracked façade outputs. Inspect the diff. The optional discovery command searches Wikimedia Commons and requires network access.

```sh
node scripts/build-facades.mjs --line=all
node scripts/build-facades.mjs --line=10
# Optional candidate search
node scripts/build-facades.mjs --line=10 --discover --limit=24
```

Read `outputs/tram-network/queue.json` and `outputs/line10/queue.json`. Automate visibility ranking, candidate discovery, geometry checks and credits. Review the actual building match and final appearance by eye.

| Change | Start in the tracked source under `dist/` |
| --- | --- |
| Wall shape and materials | `building-layout.js`, `facades.js`, `line-materials.js`, `photo-bays.js` |
| Shops, roofs and local landmarks | `line-fronts.js`, `roofscape.js`, `boulevard.js`, `kungsportsplatsen.js`, `karlatornet.js` |
| Roads, trees and street activity | `line-streets.js`, `street.js`, `streetscape.js`, `traffic.js`, `world.js` |
| Squares and waterfront | `squares.js`, `plaza-details.js`, `river.js` |

Read [ROUTES.md](../ROUTES.md) before any transit geometry work. Keep historical 10H separate from present-day 10. Label operator estimates accurately. Rebuild groves with `node scripts/build-groves.mjs` when tree, building or route data changes. Keep private references, credentials, the local setup form and unreviewed captures out of public releases.

## Evidence to return

- [ ] **Matched views.** Give three before-and-after pairs covering the approach, closest view and departure. Include a passenger view. Match route, direction, distance, field of view, viewport, lighting and camera phase. Record the settings. A ride link alone does not freeze a moving camera.
- [ ] **Motion.** Show a short uninterrupted pass at normal speed. Check both directions for texture popping, clipping, floating objects and repeated details. Use the actual public camera modes. Label any separately directed film shot.
- [ ] **Performance.** Compare the same warmed-up ride on the same device, browser and viewport. Record frame timing and added download size. Check a narrow screen. If movement gets visibly worse, reduce distant detail, share geometry or load nearby textures on demand.
- [ ] **Correctness.** Run `node --test test.mjs` and `git diff --check`. Check the browser console, missing assets and photo credits. Inspect an adjacent unedited block and another route using the same materials.
- [ ] **Decision.** State what a rider can now see, what remains approximate and whether another pass would make a visible difference. Stop when the next improvement is visible only in an enlarged still. Report local, GitHub and production status separately.
