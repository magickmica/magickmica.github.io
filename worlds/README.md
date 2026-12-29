# Your worlds

A 3D flight past four floating islands, one for each tool that stays all year. It has its own page,
`your-worlds/`, so the homepage never has to run it. The homepage gets a door: a short silent film of
the flight, a handle box that opens the flight with that name in it, and links to the four tools.

Both are on trial. `your-worlds/` is unlisted (noindex), and the door is only in `your-worlds-preview.html`,
an unlisted copy of the homepage. To launch: move the door section, its chapter link and the `.wdr` entry
of the chapter script into `index.html`, and take the noindex line out of `your-worlds/index.html`.

| File | Job |
|---|---|
| `door.css`, `door.js` | The homepage door. The film loads and plays only while it is on screen. |
| `flight.mp4`, `flight.webp` | The film (16 seconds, loops) and its still picture. |
| `worlds.js` | The flight page: scrolling, the handle box, the buttons and the picture cards for browsers without WebGL. |
| `flight.js` | The 3D scene. Uses `../carousel/vendor/three.js`. |
| `worlds.css` | The look of the flight page and the cards. |
| `nebula.webp`, characters | Painted by the Cosmic Museum's own sky, and cut from its cast. |
| `card-*.webp` | The picture cards. |

The yearbook's "Class of" year is `data-year` in `your-worlds/index.html`. The islands' places and colours
are `ISLES` in `flight.js`. If they move, film the flight again and check the times at the top of `door.js`.

People whose device asks for less motion get the still picture on the homepage, and still stops with a
"Play the 3D flight" button on the flight page. A handle typed here is only drawn on screen and added to
the links. It is never looked up or saved.
