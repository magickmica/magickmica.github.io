# Your worlds

The 3D flight on the homepage: four floating islands, one for each toy that stays all year.

| File | Job |
|---|---|
| `worlds.js` | Scrolling, the handle box, the buttons and the plain picture cards for browsers without WebGL. |
| `flight.js` | The 3D scene. Loaded only when someone gets near. Uses `../carousel/vendor/three.js`. |
| `worlds.css` | The look, for both the flight and the cards. |
| `nebula.webp`, characters | Painted by the Cosmic Museum's own sky, and cut from its cast. |
| `card-*.webp` | The picture cards. |

The words, links and buttons are in `index.html`, in the section `your-worlds`. The yearbook's
"Class of" year is `data-year` there. The islands' places and colours are `ISLES` in `flight.js`.

People whose device asks for less motion get still stops with a "Play the 3D flight" button.
A handle typed here is only drawn on screen and added to the links. It is never looked up or saved.
