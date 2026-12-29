# Your worlds

A 3D flight past four floating islands, one for each tool that stays all year. It has its own page,
`your-worlds/`, so the homepage never has to run it. The homepage gets a door: a short silent film of
the flight, a handle box that opens the flight with that name in it, and links to the four tools.

The door is the section `your-worlds` in `index.html`.

| File | Job |
|---|---|
| `door.css`, `door.js` | Old copies for browsers holding an older homepage. The door's live style and script are inside `index.html`. |
| `flight.mp4`, `flight.webp` | The film (16 seconds, loops, 1080 x 810) and its still picture. Filmed with `centre: true` in `flight.js`. |
| `worlds.js` | The flight page: scrolling, the handle box, the buttons and the picture cards for browsers without WebGL. |
| `flight.js` | The 3D scene. Uses `../carousel/vendor/three.js`. |
| `worlds.css` | The look of the flight page and the cards. |
| `nebula.webp`, characters | Painted by the Cosmic Museum's own sky, and cut from its cast. |
| `card-*.webp` | The picture cards. |

The yearbook's "Class of" year is `data-year` in `your-worlds/index.html`. The islands' places and colours
are `ISLES` in `flight.js`. If they move, film the flight again and check the times in the door's script in `index.html`.

People whose device asks for less motion get the still picture on the homepage, and still stops with a
"Play the 3D flight" button on the flight page. A handle typed here is only drawn on screen and added to
the links. It is never looked up or saved.
