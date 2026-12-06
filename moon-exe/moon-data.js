/* ============================================================
   MOON.EXE · data
   Scene options, quote library and starter presets.
   To add a quote: add { text, cat } to quoteLibrary. Wording is
   shown exactly as written here.
   ============================================================ */
(function (root) {
  'use strict';

  /* Each option has the label people see and the phrase used in the prompt. */
  var sceneOptions = {
    setting: {
      label: 'Lunar setting', icon: '🌙',
      options: [
        { id: 'surface',     label: 'Moon surface under a deep star field',         phrase: "on the moon's surface beneath a deep star field" },
        { id: 'crater',      label: 'Moon crater with a glowing blue horizon',       phrase: 'in a moon crater with a glowing blue horizon' },
        { id: 'outpost',     label: 'Lunar desktop outpost',                         phrase: 'at a lonely lunar desktop outpost' },
        { id: 'base',        label: 'Cosmic moon base at night',                     phrase: 'at a cosmic moon base at night' },
        { id: 'island',      label: 'Floating moon island above a nebula',           phrase: 'on a floating moon island drifting above a nebula' },
        { id: 'codemoon',    label: 'Crescent moon made of luminous computer code',  phrase: 'beside a crescent moon made of luminous computer code' },
        { id: 'observatory', label: 'Retro computer observatory on the lunar surface', phrase: 'inside a retro computer observatory on the lunar surface' },
        { id: 'cafe',        label: 'Moonlit alien internet café',                   phrase: 'in a moonlit alien internet café on the lunar surface' }
      ]
    },
    object: {
      label: 'Retro computer object', icon: '🖱️',
      options: [
        { id: 'crt',      label: 'Beige 1990s CRT computer',                    phrase: 'a beige 1990s CRT computer',                   noun: 'monitor' },
        { id: 'mouse',    label: 'Chunky blue computer mouse',                  phrase: 'a chunky blue computer mouse',                 noun: 'mouse' },
        { id: 'keyboard', label: 'Mechanical beige keyboard',                   phrase: 'a mechanical beige keyboard',                  noun: 'keyboard' },
        { id: 'floppies', label: 'Floppy disks floating in zero gravity',       phrase: 'floppy disks floating in zero gravity',         noun: 'floppy' },
        { id: 'folders',  label: 'Rainbow-colored desktop folders',             phrase: 'rainbow-colored desktop folders',               noun: 'folder' },
        { id: 'tower',    label: 'Retro computer tower with glowing vents',     phrase: 'a retro computer tower with glowing vents',     noun: 'tower' },
        { id: 'trackball',label: 'Vintage trackball mouse',                     phrase: 'a vintage trackball mouse',                     noun: 'mouse' },
        { id: 'manuals',  label: 'Stack of old computer manuals',               phrase: 'a stack of old computer manuals',               noun: 'manuals' },
        { id: 'cursor',   label: 'Pixelated cursor enlarged into a floating object', phrase: 'a pixelated cursor enlarged into a floating object', noun: 'cursor' },
        { id: 'portal',   label: 'Computer monitor used as a portal',           phrase: 'a computer monitor used as a portal',           noun: 'monitor' }
      ]
    },
    iface: {
      label: 'Cosmic interface element', icon: '🪟',
      options: [
        { id: 'windows',  label: 'Floating desktop windows',          phrase: 'floating desktop windows',          plural: true },
        { id: 'loading',  label: 'Glowing loading bar',               phrase: 'a glowing loading bar' },
        { id: 'pixels',   label: 'Pixel stars and question marks',    phrase: 'pixel stars and question marks',    plural: true },
        { id: 'errors',   label: 'Colorful error dialog boxes',       phrase: 'colorful error dialog boxes',       plural: true },
        { id: 'files',    label: 'Floating file icons',               phrase: 'floating file icons',               plural: true },
        { id: 'search',   label: 'Neon search window',                phrase: 'a neon search window' },
        { id: 'progress', label: 'Retro progress indicators',         phrase: 'retro progress indicators',         plural: true },
        { id: 'ribbons',  label: 'Luminous blue code ribbons',        phrase: 'luminous blue code ribbons',        plural: true },
        { id: 'bin',      label: 'Cosmic recycle bin',                phrase: 'a cosmic recycle bin' },
        { id: 'status',   label: 'Glowing connection status panel',   phrase: 'a glowing connection status panel' },
        { id: 'orbit',    label: 'Tiny desktop icons orbiting the moon', phrase: 'tiny desktop icons orbiting the moon', plural: true, busy: true }
      ]
    },
    composition: {
      label: 'Main visual composition', icon: '✨',
      options: [
        { id: 'crescentui', label: 'Giant crescent-shaped computer interface',       phrase: 'a giant crescent-shaped computer interface glowing against the dark' },
        { id: 'bigmouse',   label: 'Oversized computer mouse hovering above the moon', phrase: 'an oversized computer mouse hovering above the moon', noun: 'mouse' },
        { id: 'crtcrater',  label: 'CRT monitor rising from a crater',               phrase: 'a CRT monitor rising out of a crater',               noun: 'monitor' },
        { id: 'keyfore',    label: 'Keyboard stretching across the lunar foreground', phrase: 'a keyboard stretching across the lunar foreground', noun: 'keyboard' },
        { id: 'orbitwin',   label: 'Desktop windows orbiting a glowing moon',        phrase: 'desktop windows orbiting a glowing moon' },
        { id: 'dustfold',   label: 'Computer folders emerging from lunar dust',      phrase: 'computer folders emerging from the lunar dust',     noun: 'folder' },
        { id: 'workstation',label: 'Retro computer workstation overlooking space',   phrase: 'a retro computer workstation overlooking space' },
        { id: 'cursorearth',label: 'A giant cursor pointing toward Earth',           phrase: 'a giant cursor pointing toward Earth',              noun: 'cursor' },
        { id: 'archway',    label: 'A computer interface forming a lunar archway',   phrase: 'a computer interface forming a glowing lunar archway' },
        { id: 'satellite',  label: 'A floppy disk floating like a satellite',        phrase: 'a floppy disk floating like a satellite',           noun: 'floppy' }
      ]
    },
    art: {
      label: 'Art treatment', icon: '🎨',
      options: [
        { id: 'cine3d',   label: 'Cinematic surreal 3D render',       phrase: 'cinematic, surreal 3D-rendered' },
        { id: 'retrofut', label: 'Retro-futurist digital illustration', phrase: 'retro-futurist digital illustration of a' },
        { id: 'game3d',   label: '1990s computer-game-inspired 3D',   phrase: '1990s computer-game-inspired 3D' },
        { id: 'collage',  label: 'Holographic cosmic collage',        phrase: 'holographic cosmic collage of a' },
        { id: 'analog',   label: 'Dreamy analog space photography',   phrase: 'dreamy analog space photograph of a' },
        { id: 'pixel3d',  label: 'Pixel-art-meets-polished-3D',       phrase: 'pixel-art-meets-polished-3D' },
        { id: 'airbrush', label: 'Airbrushed retro sci-fi illustration', phrase: 'airbrushed retro sci-fi illustration of a' },
        { id: 'y2k',      label: 'Glossy Y2K digital dreamscape',     phrase: 'glossy Y2K digital dreamscape of a' }
      ]
    },
    color: {
      label: 'Color atmosphere', icon: '🌈',
      options: [
        { id: 'cyanindigo', label: 'Electric cyan and deep indigo',               phrase: 'electric cyan and deep indigo' },
        { id: 'violet',     label: 'Blue, violet, and holographic lavender',     phrase: 'blue, violet, and holographic lavender' },
        { id: 'neon',       label: 'Neon cyan with magenta and lime accents',    phrase: 'neon cyan with magenta and lime accents', loud: true },
        { id: 'rainbow',    label: 'Midnight blue with rainbow interface highlights', phrase: 'midnight blue with rainbow interface highlights', loud: true },
        { id: 'pastel',     label: 'Pastel cosmic haze with electric blue glow', phrase: 'a pastel cosmic haze with an electric blue glow' },
        { id: 'chrome',     label: 'Chrome, icy blue, and starlight white',      phrase: 'chrome, icy blue, and starlight white' }
      ]
    },
    mood: {
      label: 'Mood', icon: '💫',
      options: [
        { id: 'nostalgic', label: 'Playfully nostalgic',            phrase: 'playfully nostalgic' },
        { id: 'curious',   label: 'Cosmic and curious',             phrase: 'cosmic and curious' },
        { id: 'dreamy',    label: 'Dreamlike and magical',          phrase: 'dreamlike and magical' },
        { id: 'deadpan',   label: 'Deadpan science-fiction humor',  phrase: 'full of deadpan science-fiction humor' },
        { id: 'absurd',    label: 'Wonderfully absurd',             phrase: 'wonderfully absurd' },
        { id: 'quiet',     label: 'Quiet and contemplative',        phrase: 'quiet and contemplative', calm: true },
        { id: 'fever',     label: 'Early-internet fever dream',     phrase: 'an early-internet fever dream', loud: true }
      ]
    },
    detail: {
      label: 'Detail level', icon: '🔍',
      options: [
        { id: 'minimal',  label: 'Minimal focal composition', phrase: 'minimal, with one clear focal object and plenty of dark space' },
        { id: 'balanced', label: 'Balanced surreal scene',    phrase: 'balanced, with a few well-placed surreal details' },
        { id: 'maximal',  label: 'Maximalist cosmic desktop', phrase: 'maximalist, a rich cosmic desktop full of tiny discoveries' }
      ]
    }
  };

  var order = ['setting', 'object', 'iface', 'composition', 'art', 'color', 'mood', 'detail'];

  var quoteCategories = [
    { id: 'connection', label: 'Cosmic connection' },
    { id: 'upgrades',   label: 'Reality upgrades' },
    { id: 'dialup',     label: 'Dial-up nostalgia' },
    { id: 'lunar',      label: 'Lunar humor' },
    { id: 'wisdom',     label: 'Imagination wisdom' }
  ];

  /* Exactly as written in the MOON.EXE handoff, numbered 1–36. */
  var quoteLibrary = [
    { n: 1,  cat: 'connection', text: 'The universe is online. Earth is still buffering.' },
    { n: 2,  cat: 'connection', text: 'Connecting to the moon... please do not disturb my imagination.' },
    { n: 3,  cat: 'connection', text: "The moon has free Wi-Fi. Earth just hasn't figured out the password." },
    { n: 4,  cat: 'connection', text: 'Somewhere between dial-up and deep space, I found myself.' },
    { n: 5,  cat: 'connection', text: 'My imagination has unlimited bandwidth.' },
    { n: 6,  cat: 'connection', text: "The future is calling. Unfortunately, it's using a 56K modem." },
    { n: 7,  cat: 'connection', text: 'Earthlings, please update your sense of wonder.' },
    { n: 8,  cat: 'connection', text: 'My desktop has more dimensions than your dimension.' },
    { n: 9,  cat: 'upgrades',   text: "Sorry, Earth. I'm currently upgrading my reality." },
    { n: 10, cat: 'upgrades',   text: "Don't let yesterday's software run tomorrow's dreams." },
    { n: 11, cat: 'upgrades',   text: 'Upgrade your thoughts. Reboot your expectations.' },
    { n: 12, cat: 'upgrades',   text: 'Life is too short to run outdated beliefs.' },
    { n: 13, cat: 'upgrades',   text: 'Error 404: Normal reality not found.' },
    { n: 14, cat: 'upgrades',   text: 'Sometimes the best escape is opening a new window.' },
    { n: 15, cat: 'upgrades',   text: 'Reality is just a desktop. You decide what opens.' },
    { n: 16, cat: 'upgrades',   text: "I didn't lose my mind. I just opened another dimension." },
    { n: 17, cat: 'dialup',     text: 'Remember when the internet made that noise? That was the sound of possibility.' },
    { n: 18, cat: 'dialup',     text: 'My soul is running on dial-up, but my imagination has fiber optics.' },
    { n: 19, cat: 'dialup',     text: 'Please wait... your cosmic awakening is downloading.' },
    { n: 20, cat: 'dialup',     text: 'Loading a better timeline. Estimated completion: three business eternities.' },
    { n: 21, cat: 'dialup',     text: 'Not everyone is lost. Some of us are just exploring alternate directories.' },
    { n: 22, cat: 'dialup',     text: 'Keep your curiosity plugged in and your nonsense unplugged.' },
    { n: 23, cat: 'lunar',      text: 'BRB. Taking my desktop to the moon.' },
    { n: 24, cat: 'lunar',      text: 'The moon called. It wants its operating system back.' },
    { n: 25, cat: 'lunar',      text: 'My moon landing was emotional. My computer crashed.' },
    { n: 26, cat: 'lunar',      text: 'I came. I clicked. I transcended.' },
    { n: 27, cat: 'lunar',      text: 'The 1990s never ended. They just moved to the moon.' },
    { n: 28, cat: 'lunar',      text: 'Earth to human: Have you tried turning your reality off and on again?' },
    { n: 29, cat: 'lunar',      text: 'I put my problems in the recycle bin. The universe emptied it.' },
    { n: 30, cat: 'lunar',      text: 'Warning: This personality contains experimental software.' },
    { n: 31, cat: 'wisdom',     text: 'Your imagination is the original search engine.' },
    { n: 32, cat: 'wisdom',     text: "The universe doesn't have a help desk. Trust your cosmic instincts." },
    { n: 33, cat: 'wisdom',     text: 'Keep your curiosity plugged in and your nonsense unplugged.' },
    { n: 34, cat: 'wisdom',     text: 'Some people need a vacation. I need a new operating system for my consciousness.' },
    { n: 35, cat: 'wisdom',     text: 'You have successfully escaped the ordinary.' },
    { n: 36, cat: 'wisdom',     text: 'The best things in life are still loading.' }
  ];

  /* Starter scenes. `scene` is the preset's own description, used as the
     opening of the prompt while the preset's selections are unchanged. */
  var starterPresets = [
    { id: 'lunar-desktop', name: 'The Lunar Desktop', icon: '🖥️',
      scene: 'A giant glowing blue crescent moon shaped like a retro computer interface, filled with original desktop windows, pixel icons, tiny stars, and luminous code-like textures. A chunky blue computer mouse floats above a detailed moon surface. A beige keyboard rests in the lunar foreground. Deep cosmic space surrounds the scene.',
      quote: 1,
      sel: { setting: 'codemoon', object: 'mouse', iface: 'windows', composition: 'crescentui', art: 'cine3d', color: 'cyanindigo', mood: 'nostalgic', detail: 'balanced' } },
    { id: 'dial-up-divine', name: 'Dial-Up to the Divine', icon: '📞',
      scene: 'A vintage beige CRT monitor on a moon crater, its screen glowing with a surreal cosmic connection window. A long luminous connection cable disappears into a field of stars. Floppy disks float nearby like tiny satellites. Dreamy blue-violet atmosphere.',
      quote: 2,
      sel: { setting: 'crater', object: 'floppies', iface: 'status', composition: 'crtcrater', art: 'retrofut', color: 'violet', mood: 'dreamy', detail: 'balanced' } },
    { id: 'recycle-bin', name: 'The Cosmic Recycle Bin', icon: '🗑️',
      scene: 'A colorful retro desktop recycle bin sitting on the lunar surface, surrounded by floating icons, discarded error windows, and sparkling cosmic dust. A tiny rainbow folder peeks out from behind a crater. Playful, cinematic, and slightly absurd.',
      quote: 29,
      sel: { setting: 'surface', object: 'folders', iface: 'bin', composition: 'workstation', art: 'cine3d', color: 'rainbow', mood: 'absurd', detail: 'balanced' } },
    { id: '56k-landing', name: '56K Moon Landing', icon: '🚀',
      scene: 'A retro computer workstation overlooking a vast lunar horizon. A glowing progress bar floats in the sky while a pixelated cursor points toward Earth. The entire scene has the feel of a lost 1990s science-fiction computer game, rendered with glossy 3D detail.',
      quote: 6,
      sel: { setting: 'observatory', object: 'cursor', iface: 'loading', composition: 'workstation', art: 'game3d', color: 'cyanindigo', mood: 'deadpan', detail: 'balanced' } },
    { id: 'windows-dimension', name: 'Windows to Another Dimension', icon: '🪟',
      scene: 'Several floating desktop windows form a portal above a moon crater. Beyond the windows is a luminous nebula and an impossible alternate universe. A retro mouse hovers in front of the portal as if someone has just clicked into another reality.',
      quote: 14,
      sel: { setting: 'crater', object: 'mouse', iface: 'windows', composition: 'archway', art: 'y2k', color: 'pastel', mood: 'curious', detail: 'balanced' } },
    { id: 'stopped-responding', name: 'Moon.exe Has Stopped Responding', icon: '⚠️',
      scene: 'A surreal lunar computer station with a giant glowing error dialog hovering over a beautiful blue moon horizon. The computer appears to be overwhelmed by cosmic wonder. Use humor through visual contrast rather than making the scene look broken or ugly.',
      quote: 25,
      sel: { setting: 'outpost', object: 'tower', iface: 'errors', composition: 'workstation', art: 'cine3d', color: 'chrome', mood: 'deadpan', detail: 'minimal' } }
  ];

  var defaults = { setting: 'surface', object: 'mouse', iface: 'windows', composition: 'crescentui', art: 'cine3d', color: 'cyanindigo', mood: 'nostalgic', detail: 'balanced' };

  root.MOON_DATA = { sceneOptions: sceneOptions, order: order, quoteCategories: quoteCategories, quoteLibrary: quoteLibrary, starterPresets: starterPresets, defaults: defaults };
})(typeof window !== 'undefined' ? window : globalThis);
