# The Cosmic Carousel

A 3D merry-go-round where every ride is one of the tools: <https://magickmica.github.io/carousel/>

| File | Job |
|---|---|
| `rides.js` | The rides: name, link, colour, button words. |
| `models.js` | One small 3D model per ride, all drawn in code. |
| `carousel.js` | The carousel, lights, turning, tapping and the music box. |
| `backdrop.js` | The sky, planet, mountains, balloons, trees, tents and Ferris wheel. |
| `palette.js` | The five palette colours. `carousel.css` has the same ones at the top. |
| `index.html` | The page, and the plain list of links under the stage. |
| `vendor/three.js` | The parts of three.js the carousel uses. |

**Add a ride:** add a line to `rides.js`, a model with the same `id` to `models.js`, and a link
to the list in `index.html`. Update the word "twelve" in `index.html`. The spacing adjusts itself.

**Link straight to a ride:** `carousel/#galaxy` (any `id` from `rides.js`).

**Rebuild `vendor/three.js`** only if a model needs a three.js class that isn't in it: list every
`T.Something` used here in a file as `export { ... } from 'three';`, then run
`npx esbuild that-file.js --bundle --minify --format=esm --outfile=carousel/vendor/three.js`
with `three@0.188.0` installed.

The page never looks up a Substack handle, so opening it adds no load to the relay.
