# Contributing to Beloved Göteborg

A useful contribution can be as small as a corrected stop name, a clearer explanation or a screenshot of a misplaced building. For a map issue, include a **simulation link**, the direction of travel and what you expected to see. You can [open an issue](https://github.com/CalixtheMattei/beloved-goteborg/issues/new) without setting up a development environment.

## Make your first change

1. [Fork the repository](https://github.com/CalixtheMattei/beloved-goteborg/fork). Use your GitHub username in place of `YOUR-USERNAME` below.
2. With Git and Node.js 22 or newer, run the following in a terminal.

   ```sh
   git clone https://github.com/YOUR-USERNAME/beloved-goteborg.git
   cd beloved-goteborg
   git remote add upstream https://github.com/CalixtheMattei/beloved-goteborg.git
   git switch -c improve-map
   node server.mjs
   ```

3. Open [the local map](http://127.0.0.1:8787/) in a WebGL 2 browser. Select a vehicle to see **Ride along**. For a quick experiment, change `--accent` in [dist/style.css](dist/style.css), reload and select a vehicle again. The button should change colour. Undo the experiment before starting unrelated work.
4. Edit the source directly in `dist/`. There is no package installation or compilation step. Reload after client edits and restart Node after server edits.

If port 8787 is busy, use `PORT=8788 node server.mjs` in a POSIX shell and open `http://127.0.0.1:8788/`. A blank map can mean WebGL 2 is unavailable. Check hardware acceleration and make sure you opened the server URL instead of the HTML file on disk.

## Where to edit

For a visual change, start with the [buildings and streets guide](docs/realism.md). It includes a sample assignment at Valand, three before-and-after comparisons and a checklist for reviewing the ride in motion.

| Area | Files and conventions |
| --- | --- |
| Browser | [HTML](dist/index.html) loads [main.js](dist/main.js), which handles camera, controls, animation and ride links. [activities.js](dist/activities.js) holds the side trips. |
| Vehicles | [m33.js](dist/m33.js), [fleet.js](dist/fleet.js) and [cabin.js](dist/cabin.js) define vehicle models and interiors. |
| City | [world.js](dist/world.js) builds the scene. [traffic.js](dist/traffic.js) adds street life. [squares.js](dist/squares.js) and [plaza-details.js](dist/plaza-details.js) add landmarks. |
| Routes | Read [ROUTES.md](ROUTES.md) before changing geometry or stop order. [transit.js](dist/transit.js) handles movement and matching. [build-network.mjs](scripts/build-network.mjs) generates the supplemental network. |
| Photographs and trees | Follow the [façade guide](docs/facades.md). Edit the survey and source metadata, then regenerate the catalogue and credits. [build-groves.mjs](scripts/build-groves.mjs) generates tree placements. |
| Server | [server.mjs](server.mjs) serves the client and optional operator feed. [test.mjs](test.mjs) uses offline fixtures. Keep the [local setup](docs/operator.md) private. |

## Check and share

In a second terminal at the repository root, run the offline suite and check your diff.

```sh
node --test test.mjs
git diff --check
git status --short
```

- **Visual changes** · Check the same [local tram ride](http://127.0.0.1:8787/?line=10&from=Brunnsparken&source=simulation&view=cinema) before and after. Match the camera and lighting. For shared rendering changes, try a narrow viewport and [the ferry at night](http://127.0.0.1:8787/?line=286&metres=475&source=simulation&view=cinema) using the sun or moon control.
- **Transport changes** · Check both travel directions. Keep today’s line 10 separate from historical 10H. Label simulation and operator estimates clearly. Add an offline test for changed behaviour where practical.
- **Data and images** · Include the original source, author, licence and any edits. Check [credits and reuse](README.md#credits-and-reuse) before sharing assets.
- **Privacy** · Keep credentials, local settings, private reference files and generated reports out of commits, screenshots and issues. Never put secrets in `dist/`. You can test every example above without operator credentials.

Stage only the files you intend to share, review `git diff --cached`, commit, then run `git push -u origin improve-map`. Open a pull request from your branch to `CalixtheMattei/beloved-goteborg:main`. Describe what changed, how to reproduce it and which checks you ran. Include matching before and after views for visual changes.
