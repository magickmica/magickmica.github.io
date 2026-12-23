# The Cosmic Carousel

A 3D merry-go-round where every ride is one of the tools: <https://magickmica.github.io/carousel/>

| File | Job |
|---|---|
| `rides.js` | The rides: name, link, colour, button words. |
| `models.js` | One small 3D model per ride, all drawn in code. |
| `carousel.js` | The carousel, lights, turning, tapping and the music box. |
| `backdrop.js` | The sky, planet, mountains, balloons, trees, tents, Ferris wheel and fireworks, by day and by night. |
| `sky.js` | The dream sky seen from the seat after "Climb on": galaxy, northern lights, moon, star whales, lanterns, shooting stars and a constellation for every ride (`SIGNS`). A new ride needs a drawing there too. |
| `world.js` | The tiny world: a little planet with a building for every ride. Loaded only when someone goes there. |
| `name.js` | The name booth: films a lap of the carousel with a visitor's name on the roof. |
| `letters.js` | The bubble letters for that name, in neon or gold. |
| `gif.js` | Writes the GIF. |
| `palette.js` | The five palette colours. `carousel.css` has the same ones at the top. |
| `index.html` | The page, and the plain list of links under the stage. |
| `../yearbook-lab.html` | Extra Credit, the highlighted notebook page under the carousel. `?p=` opens one of its seven tabs. |
| `vendor/three.js` | The parts of three.js the carousel uses. |

**Add a ride:** add a line to `rides.js`, a model with the same `id` to `models.js`, and a link
to the list in `index.html`. Update the word "twelve" in `index.html`. The spacing adjusts itself.

**The secret 13th ride:** fling the carousel hard twice in a row, or press an arrow 13 times
quickly, and a unicorn comes down with a golden ticket (gold letters for the name GIF). Its card
is in `secret` in `carousel.js`, and the unicorn is in `models.js`.

**Link straight to a ride:** `carousel/#galaxy` (any `id` from `rides.js`).

**Rebuild `vendor/three.js`** only if a model needs a three.js class that isn't in it: list every
`T.Something` used here and in `coffee/` in a file as `export { ... } from 'three';`, then run
`npx esbuild that-file.js --bundle --minify --format=esm --outfile=carousel/vendor/three.js`
with `three@0.188.0` installed.

The page never looks up a Substack handle, so opening it adds no load to the relay.
Names typed in the name booth stay on the visitor's device.
