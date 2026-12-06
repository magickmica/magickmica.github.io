/* ============================================================
   MOON.EXE · prompt engine (no page code in here)
     buildPrompt(selections, opts)      -> one polished image prompt
     getRandomQuote(category, exceptN)  -> a quote from the library
     getSurpriseSelections()            -> a coherent random combination
     validate(selections)               -> selections with sensible defaults
   ============================================================ */
(function (root) {
  'use strict';
  var D = root.MOON_DATA;

  function find(key, id) {
    var list = D.sceneOptions[key].options;
    for (var i = 0; i < list.length; i++) if (list[i].id === id) return list[i];
    return null;
  }
  function pick(list) { return list[Math.floor(Math.random() * list.length)]; }
  function cap(s) { return s.charAt(0).toUpperCase() + s.slice(1); }

  function validate(sel) {
    var out = {};
    D.order.forEach(function (k) { out[k] = (sel && find(k, sel[k])) ? sel[k] : D.defaults[k]; });
    return out;
  }

  /* Lighting and texture, tuned a little to the art treatment. */
  var LIGHT = {
    analog:   'soft film grain, gentle lens bloom, and bright cyan interface glow against dark space',
    pixel3d:  'crisp pixel details set against polished 3D surfaces, bright cyan interface glow, and subtle CRT scanlines',
    game3d:   'glossy low-poly sheen, bright cyan interface glow, and subtle CRT scanlines',
    collage:  'layered holographic textures, iridescent reflections, and luminous nebula haze',
    airbrush: 'smooth airbrushed gradients, soft starlight, and a bright cyan interface glow',
    y2k:      'glossy chrome reflections, soft holographic bloom, and iridescent highlights',
    _:        'bright cyan interface glow against dark space, soft holographic bloom, iridescent reflections, and subtle CRT scanlines with analog softness'
  };

  function buildPrompt(selections, opts) {
    opts = opts || {};
    var s = validate(selections);
    var set = find('setting', s.setting), obj = find('object', s.object), ui = find('iface', s.iface),
        comp = find('composition', s.composition), art = find('art', s.art), col = find('color', s.color),
        mood = find('mood', s.mood), det = find('detail', s.detail);

    var parts = [];
    // 1-2. scene, main subject and environment
    parts.push('Create a ' + art.phrase + ' scene set ' + set.phrase + '.');
    if (opts.scene) parts.push(opts.scene);

    // 3-4. retro objects and how the interface elements are lit
    //      (a preset's own scene already describes this, so it's skipped then)
    var glow = ui.phrase + (ui.plural ? ' glow' : ' glows') + ' softly in the darkness, casting cyan light across the lunar dust.';
    var sameThing = obj.noun && comp.noun && obj.noun === comp.noun;   // don't say "mouse" twice
    if (!opts.scene) {
      parts.push('The main composition features ' + comp.phrase + (sameThing ? '' : ', incorporating ' + obj.phrase) + ', while ' + glow);
    }
    parts.push('The environment feels like a forgotten 1990s desktop operating system has expanded into outer space.');
    // 5. art, palette, mood, detail
    parts.push('Use a palette of ' + col.phrase + ', with ' + (LIGHT[art.id] || LIGHT._) + '.');
    parts.push('The mood is ' + mood.phrase + '.');
    // 6. composition and quality
    parts.push('Keep the composition ' + det.phrase + '. Make it visually coherent and richly atmospheric, with clear focal hierarchy and a strong sense of scale.');
    parts.push('Blend nostalgic 1990s computer design with surreal lunar exploration and Magick Mica TV cosmic dreamcore, using original interface details rather than any real operating system\'s artwork.');
    // 7. text and clutter
    if (opts.quote) {
      parts.push('Typography: add this exact quote once, as a single clearly legible caption, spelled exactly as written: "' + opts.quote + '"');
      parts.push('No other text anywhere in the image. No logos, watermarks, signatures, or random lettering, and no clutter of tiny pseudo-text.');
    } else {
      parts.push('No text in the image: no logos, watermarks, signatures, random lettering, or tiny pseudo-text.');
    }
    return parts.join(' ').replace(/\s+/g, ' ').trim();
  }

  function getRandomQuote(category, exceptN) {
    var list = D.quoteLibrary.filter(function (q) { return !category || category === 'all' || q.cat === category; });
    if (list.length > 1 && exceptN) list = list.filter(function (q) { return q.n !== exceptN; });
    return pick(list);
  }

  /* Random, but never contradictory:
     - the object and the composition never show the same kind of thing
     - quiet moods don't get loud palettes or maximalist detail
     - minimal detail doesn't get "tiny icons orbiting the moon" */
  function getSurpriseSelections() {
    var O = D.sceneOptions, s = {};
    s.setting = pick(O.setting.options).id;
    var comp = pick(O.composition.options);
    s.composition = comp.id;
    var objs = O.object.options.filter(function (o) { return !(o.noun && o.noun === comp.noun); });
    s.object = pick(objs).id;
    s.mood = pick(O.mood.options).id;
    var mood = find('mood', s.mood);
    var cols = O.color.options.filter(function (c) { return !(mood.calm && c.loud); });
    s.color = pick(cols).id;
    var dets = O.detail.options.filter(function (d) { return !(mood.calm && d.id === 'maximal') && !(mood.loud && d.id === 'minimal'); });
    s.detail = pick(dets).id;
    var uis = O.iface.options.filter(function (u) { return !(s.detail === 'minimal' && u.busy); });
    s.iface = pick(uis).id;
    s.art = pick(O.art.options).id;
    return s;
  }

  root.MOON_ENGINE = { buildPrompt: buildPrompt, getRandomQuote: getRandomQuote, getSurpriseSelections: getSurpriseSelections, validate: validate, find: find };
})(typeof window !== 'undefined' ? window : globalThis);
