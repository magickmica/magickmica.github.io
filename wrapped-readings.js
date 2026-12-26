/* SUBSTACK WRAPPED — the eight readings.
   wrapped.html fetches a year once; each reading here turns the same
   numbers into a different reveal. MMReadings.list names them, and
   MMReadings.render(key, ctx, el) paints one into el.
   ctx = { profile, s (crunched stats), notes, posts, year } */
(function () {
  'use strict';
  var MONTHS = ['January','February','March','April','May','June','July','August','September','October','November','December'];
  var MON = MONTHS.map(function (m) { return m.slice(0, 3); });
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function fmt(n) { return Math.round(n || 0).toLocaleString('en-US'); }
  function clamp(x, a, b) { return Math.max(a, Math.min(b, x)); }
  function hash(str) { var h = 2166136261; for (var i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
  function rng(seed) { var t = seed >>> 0; return function () { t += 0x6D2B79F5; var r = Math.imul(t ^ t >>> 15, 1 | t); r ^= r + Math.imul(r ^ r >>> 7, 61 | r); return ((r ^ r >>> 14) >>> 0) / 4294967296; }; }
  function snip(t, n) { t = String(t || '').replace(/https?:\/\/\S+/g, '').replace(/\s+/g, ' ').trim(); return t.length > n ? t.slice(0, n - 1).replace(/\s+\S*$/, '') + '…' : t; }

  /* ── the crystals every reading shares ── */
  var CRYSTALS = {
    quartz:      { name: 'Clear Quartz', role: 'The Broadcaster', a: '#F4F1FF', b: '#9FD8FF', glow: '#CFE9FF',
      line: 'You amplify everything you touch. Note after note, you kept the signal loud and clear all year.' },
    amethyst:    { name: 'Amethyst', role: 'The Deep Diver', a: '#C9A2FF', b: '#6B2FB3', glow: '#B07CFF',
      line: 'You go under the surface. Long posts, big ideas, the kind of writing people save for later.' },
    rose:        { name: 'Rose Quartz', role: 'The Connector', a: '#FFD1E3', b: '#E9557F', glow: '#FF9CC2',
      line: 'You turn readers into friends. Your year was replies, conversations and people coming back.' },
    citrine:     { name: 'Citrine', role: 'The Spark', a: '#FFE59A', b: '#F0962A', glow: '#FFC94D',
      line: 'Your notes catch fire. Fewer words, bigger reactions: hearts follow you around.' },
    labradorite: { name: 'Labradorite', role: 'The Night Weaver', a: '#7FE3D4', b: '#2B3A8C', glow: '#5FE8D0',
      line: 'You shimmer after dark. The timeline sleeps, and you weave the next day\'s magic.' },
    moonstone:   { name: 'Moonstone', role: 'The Visionary', a: '#E9F0FF', b: '#9C8CFF', glow: '#C7BEFF',
      line: 'You speak in pictures. Your year was a gallery: images first, words as the caption.' },
    tiger:       { name: 'Tiger\'s Eye', role: 'The Steady Flame', a: '#F7C873', b: '#8A4A12', glow: '#E8A33D',
      line: 'Day after day you showed up. Your power is momentum, and you never let it drop.' },
    smoky:       { name: 'Smoky Quartz', role: 'The Grounded One', a: '#CFC2B8', b: '#4A3B36', glow: '#9E8C80',
      line: 'A quieter chapter, and that is its own kind of strength. Roots grow in the dark.' }
  };

  /* A faceted crystal point as SVG: tall hexagonal prism with a pointed top. */
  function gemSVG(c, w, h, id) {
    id = id || ('g' + (hash(c.name + w + h) % 1e6));
    return '<svg viewBox="0 0 60 100" width="' + w + '" height="' + h + '" aria-hidden="true"><defs>' +
      '<linearGradient id="' + id + 'a" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="' + c.a + '"/><stop offset="1" stop-color="' + c.b + '"/></linearGradient>' +
      '<linearGradient id="' + id + 'b" x1="1" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".85"/><stop offset=".5" stop-color="' + c.a + '" stop-opacity=".2"/><stop offset="1" stop-color="' + c.b + '" stop-opacity=".6"/></linearGradient></defs>' +
      '<polygon points="30,2 52,26 52,84 30,98 8,84 8,26" fill="url(#' + id + 'a)"/>' +
      '<polygon points="30,2 52,26 30,34 8,26" fill="url(#' + id + 'b)"/>' +
      '<polygon points="30,34 52,26 52,84 30,98" fill="' + c.b + '" opacity=".35"/>' +
      '<polyline points="8,26 30,34 52,26 M30,34 30,98" fill="none" stroke="#fff" stroke-opacity=".55" stroke-width="1.2"/>' +
      '<polygon points="14,30 20,32 20,70 14,66" fill="#fff" opacity=".35"/></svg>';
  }

  /* ── extra numbers the readings need, worked out once ── */
  var STOP = ('the,and,for,are,but,not,you,your,yours,all,any,can,had,her,was,one,our,out,day,get,has,him,his,how,its,may,new,now,old,see,two,way,who,did,let,put,say,she,too,use,that,with,have,this,will,from,they,know,want,been,good,much,some,time,very,when,come,here,just,like,long,make,many,more,only,over,such,take,than,them,then,were,what,also,into,year,your,about,after,again,could,every,first,other,their,there,these,thing,things,think,those,would,which,while,where,being,because,really,still,doesn,isn,don,didn,can,won,it\'s,i\'m,i\'ve,you\'re,that\'s,there\'s,what\'s,https,http,www,com,substack,amp,yes,got,going,need,even,well,back,most,made,via,today,always,never,every,something,someone,nothing,everything,little,just,should,might,must,shall,does,doing,done,said,says,thank,thanks,love,loved,lol,omg,really,https,html,github,vercel,app,link,comments,comment,info,below,above,post,posts,note,notes,check,try,open,now,new,join,via,here,there,make,made,using,used,use,way,ways,yet,own,off,why,who,whom,whose,ever,each,both,few,same,another,through,between,before,during,without,within,around,under,again,once,i\'ll,it\'ll,we\'re,they\'re,let\'s,can\'t,won\'t,don\'t,didn\'t,isn\'t,aren\'t,wasn\'t').split(',');
  var STOPSET = {}; STOP.forEach(function (w) { STOPSET[w] = 1; });
  var TOPICS = [
    { k: 'crystals', name: 'Crystalline Studies', re: /\b(crystal|crystals|quartz|amethyst|gem|gems|stone|stones|mineral|geode|opal|labradorite|citrine|obsidian|jewel)\b/ },
    { k: 'ai', name: 'Machine Magic & AI', re: /\b(ai|prompt|prompts|prompting|chatgpt|gpt|claude|midjourney|gemini|model|models|llm|agent|agents|algorithm|code|coding|bot)\b/ },
    { k: 'art', name: 'Visual Spellcraft (Art)', re: /\b(art|artist|paint|painting|draw|drawing|image|images|style|design|color|colour|portrait|illustration|gallery|museum|gif|aesthetic)\b/ },
    { k: 'cosmic', name: 'Cosmic Astronomy', re: /\b(cosmic|universe|galaxy|star|stars|moon|planet|planets|alien|aliens|space|orbit|astral|celestial|stardust|nebula|ufo)\b/ },
    { k: 'mind', name: 'Mindful Alchemy', re: /\b(soul|heal|healing|peace|calm|mindful|gratitude|grateful|breathe|intention|manifest|manifesting|energy|spirit|spiritual|aura|meditation|self)\b/ },
    { k: 'writing', name: 'The Written Word', re: /\b(write|writing|writer|writers|story|stories|essay|essays|book|books|poem|poetry|read|reading|reader|readers|publish|publishing|newsletter|words)\b/ },
    { k: 'community', name: 'Community Arts', re: /\b(friend|friends|community|together|welcome|congrats|congratulations|shoutout|collab|join|everyone|people|tag|share)\b/ },
    { k: 'play', name: 'Games & Whimsy', re: /\b(game|games|play|playing|arcade|carnival|circus|prize|prizes|fun|toy|puzzle|quiz|advent|candy|chocolate)\b/ },
    { k: 'dream', name: 'Dreamwork & Wonder', re: /\b(dream|dreams|dreaming|wonder|wonderland|imagine|imagination|magic|magical|magick|fairy|fantasy|whimsical|enchanted)\b/ },
    { k: 'biz', name: 'Creator Economics', re: /\b(subscribe|subscribers|growth|grow|audience|business|money|sell|shop|store|paid|launch|brand|marketing|followers)\b/ }
  ];
  var SYMBOLS = [
    { k: 'moon', name: 'The Moon', re: /\b(moon|moons|lunar|moonlit|moonlight)\b/, means: 'cycles and intuition. You trust timing more than force.' },
    { k: 'star', name: 'Stars', re: /\b(star|stars|starlight|stardust|starry)\b/, means: 'guidance. Something far away is pointing you home.' },
    { k: 'door', name: 'Doors & Portals', re: /\b(door|doors|portal|portals|gate|gateway|threshold)\b/, means: 'thresholds. You spent the year walking through new openings.' },
    { k: 'water', name: 'Water', re: /\b(water|ocean|sea|rain|river|wave|waves|tide|tides|pool)\b/, means: 'feeling. Emotion moved through your year like a current.' },
    { k: 'cat', name: 'Cats', re: /\b(cat|cats|kitten|kitty|cheshire)\b/, means: 'independence and mischief. You go your own way and grin about it.' },
    { k: 'rabbit', name: 'The White Rabbit', re: /\b(rabbit|rabbits|bunny|hare)\b/, means: 'curiosity and urgency. You followed something strange and it led somewhere good.' },
    { k: 'tea', name: 'Tea & Cups', re: /\b(tea|teacup|cup|cups|coffee|cocoa)\b/, means: 'ritual. Small daily ceremonies held the whole year together.' },
    { k: 'crystal', name: 'Crystals', re: /\b(crystal|crystals|quartz|gem|gems|jewel|jewels|diamond)\b/, means: 'clarity. You kept polishing an idea until it caught the light.' },
    { k: 'light', name: 'Light & Glow', re: /\b(light|glow|glowing|shine|shining|sparkle|sparkling|neon|luminous|radiant)\b/, means: 'visibility. You stepped further into being seen.' },
    { k: 'garden', name: 'Gardens & Flowers', re: /\b(garden|gardens|flower|flowers|bloom|blooming|rose|roses|orchard|petal|petals)\b/, means: 'growth. Seeds you planted early are starting to open.' },
    { k: 'mirror', name: 'Mirrors', re: /\b(mirror|mirrors|reflection|reflect)\b/, means: 'self-recognition. You met a truer version of yourself.' },
    { k: 'fire', name: 'Fire', re: /\b(fire|flame|flames|burn|burning|spark|sparks)\b/, means: 'drive. A creative fire kept you moving.' },
    { k: 'key', name: 'Keys', re: /\b(key|keys|unlock|unlocked|lock)\b/, means: 'access. You found the answer you had been carrying all along.' },
    { k: 'sky', name: 'Sky & Clouds', re: /\b(sky|skies|cloud|clouds|heaven|horizon)\b/, means: 'possibility. Your ceiling kept turning out to be a floor.' },
    { k: 'alien', name: 'Visitors', re: /\b(alien|aliens|ufo|ufos|visitor|visitors|martian)\b/, means: 'the outsider\'s gift. Being a little otherworldly is your superpower.' },
    { k: 'machine', name: 'Machines & Screens', re: /\b(computer|screen|screens|software|system|reality|update|upload|download|signal|transmission|broadcast)\b/, means: 'transformation. You were rewriting your own operating system.' }
  ];

  function analyse(ctx) {
    if (ctx._a) return ctx._a;
    var notes = ctx.notes || [], words = {}, topics = {}, symbols = {}, monthTop = Array(12).fill(null), images = 0;
    var monthsHalf = [0, 0], q = [0, 0, 0, 0], qLikes = [0, 0, 0, 0], qReplies = [0, 0, 0, 0];
    notes.forEach(function (n) {
      var d = new Date(n.date), m = d.getMonth();
      if (!monthTop[m] || n.likes > monthTop[m].likes) monthTop[m] = n;
      if (n.image) images++;
      var qi = Math.floor(m / 3); q[qi]++; qLikes[qi] += n.likes; qReplies[qi] += n.replies;
      var t = String(n.text || '').toLowerCase().replace(/https?:\/\/\S+/g, ' ').replace(/[@#][\w.-]+/g, ' ');
      TOPICS.forEach(function (tp) { if (tp.re.test(t)) topics[tp.k] = (topics[tp.k] || 0) + 1; });
      SYMBOLS.forEach(function (sy) { if (sy.re.test(t)) symbols[sy.k] = (symbols[sy.k] || 0) + 1; });
      var seen = {};
      (t.match(/[\p{L}][\p{L}'’]{2,}/gu) || []).forEach(function (w) {
        w = w.replace(/[’]/g, '\'').replace(/'s$/, '');
        if (w.length < 4 || STOPSET[w] || seen[w]) return;
        seen[w] = 1; words[w] = (words[w] || 0) + 1;
      });
    });
    var posts = ctx.posts || [];
    posts.forEach(function (p) {
      var t = String(p.title || '').toLowerCase();
      TOPICS.forEach(function (tp) { if (tp.re.test(t)) topics[tp.k] = (topics[tp.k] || 0) + 3; });
    });
    var topWords = Object.keys(words).filter(function (w) { return words[w] > 1; })
      .sort(function (a, b) { return words[b] - words[a]; }).slice(0, 30).map(function (w) { return { w: w, n: words[w] }; });
    var topicList = TOPICS.map(function (t) { return { k: t.k, name: t.name, n: topics[t.k] || 0 }; }).sort(function (a, b) { return b.n - a.n; });
    var symList = SYMBOLS.map(function (sy) { return { k: sy.k, name: sy.name, means: sy.means, n: symbols[sy.k] || 0 }; })
      .filter(function (x) { return x.n > 0; }).sort(function (a, b) { return b.n - a.n; });
    var postWords = posts.length ? posts.reduce(function (a, p) { return a + (p.words || 0); }, 0) / posts.length : 0;
    ctx._a = { topWords: topWords, topics: topicList, symbols: symList, monthTop: monthTop, images: images,
      q: q, qLikes: qLikes, qReplies: qReplies, postWords: postWords };
    return ctx._a;
  }

  /* Which crystal is this year? Every crystal scores itself; best wins. */
  function crystalScores(s, a, sub) {
    sub = sub || { notes: s.notes, likes: s.likes, replies: s.replies, days: s.activeDays, span: 365 };
    var n = Math.max(1, sub.notes);
    return {
      quartz: clamp(sub.notes / sub.span, 0, 3) * 1.1,
      amethyst: (a.postWords ? clamp(a.postWords / 1400, 0, 2.5) : 0) + clamp((s.posts || 0) / 40, 0, 1),
      rose: clamp(sub.replies / n / 1.6, 0, 3),
      citrine: clamp(sub.likes / n / 14, 0, 3),
      labradorite: s.notes ? clamp(s.night / s.notes * 3.2, 0, 3) : 0,
      moonstone: s.notes ? clamp(a.images / s.notes * 2.4, 0, 2.6) : 0,
      tiger: clamp(sub.days / sub.span * 2.2, 0, 2.4) + clamp(s.streak / 120, 0, 0.8),
      smoky: sub.notes < sub.span * 0.05 ? 2 : 0
    };
  }
  function rank(scores) { return Object.keys(scores).sort(function (x, y) { return scores[y] - scores[x]; }); }

  /* ── 1 · Crystal Oracle ─────────────────────────────── */
  function crystalOracle(ctx) {
    var s = ctx.s, a = analyse(ctx), order = rank(crystalScores(s, a)), c = CRYSTALS[order[0]];
    ctx._crystal = order[0];
    var props = {
      quartz: [[fmt(s.notes), 'notes broadcast'], [fmt(s.activeDays), 'days on air'], [fmt(s.restacks), 'restacks']],
      amethyst: [[fmt(a.postWords), 'words per post'], [fmt(s.posts), 'posts'], [fmt(s.words), 'words in all']],
      rose: [[fmt(s.replies), 'replies'], [(s.replies / Math.max(1, s.notes)).toFixed(1), 'replies per note'], [fmt(s.restacks), 'restacks']],
      citrine: [[fmt(s.likes), 'hearts'], [(s.avg || 0).toFixed(1), 'hearts per note'], [fmt(s.top[0] ? s.top[0].likes : 0), 'on your best note']],
      labradorite: [[Math.round(s.night / Math.max(1, s.notes) * 100) + '%', 'notes after 9 PM'], [fmt(s.night), 'night notes'], [((s.topHour % 12) || 12) + (s.topHour < 12 ? ' AM' : ' PM'), 'witching hour']],
      moonstone: [[fmt(a.images), 'images shared'], [Math.round(a.images / Math.max(1, s.notes) * 100) + '%', 'of notes had art'], [fmt(s.likes), 'hearts']],
      tiger: [[fmt(s.streak), 'day streak'], [fmt(s.activeDays), 'days showed up'], [fmt(s.notes), 'notes']],
      smoky: [[fmt(s.notes), 'notes'], [fmt(s.activeDays), 'days active'], [fmt(ctx.profile.followerCount), 'followers']]
    }[order[0]];
    return '<div class="rd-crystal">' +
      '<div class="cc-card" style="--ca:' + c.a + ';--cb:' + c.b + ';--cg:' + c.glow + '">' +
        '<div class="cc-holo"></div>' +
        '<div class="cc-top"><span>CRYSTAL ORACLE</span><span>' + ctx.year + '</span></div>' +
        '<div class="cc-gem">' + gemSVG(c, 150, 250, 'ccmain') + '</div>' +
        '<div class="cc-name">' + esc(c.name) + '</div><div class="cc-role">' + esc(c.role) + '</div>' +
        '<div class="cc-props">' + props.map(function (p) { return '<div><b>' + esc(p[0]) + '</b><span>' + esc(p[1]) + '</span></div>'; }).join('') + '</div>' +
        '<div class="cc-foot">@' + esc(ctx.profile.handle) + ' ✦ magickmica.github.io/wrapped</div>' +
      '</div>' +
      '<div class="rd-side"><div class="tag">Your crystal</div><h3 class="rd-h">' + esc(c.name) + ', ' + esc(c.role) + '</h3>' +
        '<p class="rd-p">' + esc(c.line) + '</p>' +
        '<div class="rd-small">Also in your stones: ' + order.slice(1, 3).map(function (k) { return '<span class="chip" style="--cc:' + CRYSTALS[k].glow + '">' + esc(CRYSTALS[k].name) + '</span>'; }).join(' ') + '</div>' +
        '<button class="btn" type="button" data-save-crystal>Save my crystal card ✦</button></div></div>';
  }

  function saveCrystal(ctx) {
    var c = CRYSTALS[ctx._crystal || 'quartz'], s = ctx.s;
    var W = 1080, H = 1350, cv = document.createElement('canvas'); cv.width = W; cv.height = H;
    var g = cv.getContext('2d');
    var bg = g.createLinearGradient(0, 0, W, H); bg.addColorStop(0, '#160A2B'); bg.addColorStop(1, '#0B0417'); g.fillStyle = bg; g.fillRect(0, 0, W, H);
    var holo = g.createLinearGradient(0, 0, W, H);
    ['#FFB3E1', '#B79CFF', '#8FE3FF', '#B6FFD8', '#FFF3A8', '#FFB3E1'].forEach(function (col, i) { holo.addColorStop(i / 5, col); });
    g.globalAlpha = .22; g.fillStyle = holo; g.fillRect(40, 40, W - 80, H - 80); g.globalAlpha = 1;
    g.strokeStyle = holo; g.lineWidth = 8; g.strokeRect(40, 40, W - 80, H - 80);
    var rg = g.createRadialGradient(W / 2, 520, 10, W / 2, 520, 420); rg.addColorStop(0, c.glow); rg.addColorStop(1, 'transparent');
    g.globalAlpha = .55; g.fillStyle = rg; g.fillRect(0, 0, W, H); g.globalAlpha = 1;
    /* the crystal */
    var cx = W / 2, top = 190, w = 360, h = 640;
    function P(x, y) { return [cx + (x - 30) / 60 * w, top + y / 100 * h]; }
    function poly(pts, fill) { g.beginPath(); pts.forEach(function (p, i) { var q = P(p[0], p[1]); if (i) g.lineTo(q[0], q[1]); else g.moveTo(q[0], q[1]); }); g.closePath(); g.fillStyle = fill; g.fill(); }
    var cg = g.createLinearGradient(cx - w / 2, top, cx + w / 2, top + h); cg.addColorStop(0, c.a); cg.addColorStop(1, c.b);
    poly([[30, 2], [52, 26], [52, 84], [30, 98], [8, 84], [8, 26]], cg);
    poly([[30, 2], [52, 26], [30, 34], [8, 26]], 'rgba(255,255,255,.55)');
    poly([[30, 34], [52, 26], [52, 84], [30, 98]], 'rgba(0,0,0,.18)');
    poly([[14, 30], [20, 32], [20, 70], [14, 66]], 'rgba(255,255,255,.35)');
    g.textAlign = 'center';
    g.fillStyle = '#F5C044'; g.font = '700 30px "Space Mono", monospace'; g.fillText('✦ CRYSTAL ORACLE ' + ctx.year + ' ✦', W / 2, 130);
    g.fillStyle = '#FFF6FB'; g.font = '400 92px "Sedgwick Ave Display", cursive'; g.fillText(c.name, W / 2, 960);
    g.fillStyle = c.glow; g.font = '700 38px "Space Mono", monospace'; g.fillText(c.role.toUpperCase(), W / 2, 1020);
    g.fillStyle = 'rgba(255,246,251,.85)'; g.font = '400 30px "Space Mono", monospace';
    g.fillText(fmt(s.notes) + ' notes · ' + fmt(s.likes) + ' hearts · ' + fmt(s.streak) + '-day streak', W / 2, 1110);
    g.fillStyle = '#F5C044'; g.font = '400 32px "Space Mono", monospace'; g.fillText('@' + ctx.profile.handle, W / 2, 1180);
    g.fillStyle = 'rgba(255,246,251,.55)'; g.font = '400 24px "Space Mono", monospace'; g.fillText('magickmica.github.io/wrapped ✦ Magick Mica TV', W / 2, 1265);
    savePNG(cv, 'crystal-oracle-' + ctx.year + '-' + ctx.profile.handle + '.png');
  }

  /* phones get the share sheet (Save Image puts it in Photos); computers get a download */
  function savePNG(cv, name) {
    cv.toBlob(function (b) {
      var file = typeof File === 'function' ? new File([b], name, { type: 'image/png' }) : null;
      var phone = (window.matchMedia && matchMedia('(pointer:coarse)').matches) || (navigator.maxTouchPoints > 0 && /Mobi|Android|iPhone|iPad/i.test(navigator.userAgent));
      function download() { var l = document.createElement('a'); l.href = URL.createObjectURL(b); l.download = name; document.body.appendChild(l); l.click(); l.remove(); setTimeout(function () { URL.revokeObjectURL(l.href); }, 4000); }
      if (phone && file && navigator.canShare && navigator.canShare({ files: [file] })) {
        navigator.share({ files: [file] }).catch(function (e) { if (!e || e.name !== 'AbortError') download(); });
      } else download();
    }, 'image/png');
  }
  function fontsReady() { return document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve(); }
  /* shrink a font until the text fits in maxW */
  function fit(g, text, weight, size, family, maxW) {
    do { g.font = weight + ' ' + size + 'px ' + family; size -= 2; } while (g.measureText(text).width > maxW && size > 12);
  }
  var MONO = '"Space Mono", monospace', TAG = '"Sedgwick Ave Display", cursive', BODY = '"Cormorant Garamond", Georgia, serif';
  function holoFrame(g, W, H) {
    var holo = g.createLinearGradient(0, 0, W, H);
    ['#FFB3E1', '#B79CFF', '#8FE3FF', '#B6FFD8', '#FFF3A8', '#FFB3E1'].forEach(function (col, i) { holo.addColorStop(i / 5, col); });
    g.strokeStyle = holo; g.lineWidth = 8; g.strokeRect(40, 40, W - 80, H - 80);
  }

  /* ── sky share card: the constellation, your top five words, and the sentence ── */
  function saveSky(ctx) {
    var words = analyse(ctx).topWords.slice(0, 24);
    if (words.length < 3) return;
    var W = 1080, H = 1350, cv = document.createElement('canvas'); cv.width = W; cv.height = H;
    var g = cv.getContext('2d');
    var bg = g.createRadialGradient(W / 2, 480, 40, W / 2, 520, 900); bg.addColorStop(0, '#2A1450'); bg.addColorStop(.7, '#0B0417'); bg.addColorStop(1, '#07020F');
    g.fillStyle = bg; g.fillRect(0, 0, W, H);
    holoFrame(g, W, H);
    g.textAlign = 'center';
    g.fillStyle = '#F5C044'; g.font = '700 30px ' + MONO; g.fillText('✦ MY WORD CONSTELLATION ' + ctx.year + ' ✦', W / 2, 118);
    /* the sky itself */
    var SX = 70, SY = 150, SW = W - 140, SH = 760;
    var L = skyLayout(ctx.profile.handle + 'sky', words, SW, SH, 1.7);
    g.save(); g.translate(SX, SY);
    for (var k = 0; k < 220; k++) { g.globalAlpha = L.R() * .6 + .2; g.fillStyle = '#fff'; g.beginPath(); g.arc(L.R() * SW, L.R() * SH, L.R() * 1.8 + .5, 0, 7); g.fill(); }
    g.globalAlpha = .45; g.strokeStyle = '#B79CFF'; g.lineWidth = 2;
    L.edges.forEach(function (e) { g.beginPath(); g.moveTo(e[0].x, e[0].y); g.lineTo(e[1].x, e[1].y); g.stroke(); });
    L.placed.forEach(function (p) {
      g.globalAlpha = .14; g.fillStyle = '#F5C044'; g.beginPath(); g.arc(p.x, p.y, p.r * 2.4, 0, 7); g.fill();
      g.globalAlpha = 1; g.shadowColor = '#F5C044'; g.shadowBlur = 16; g.fillStyle = '#FFF6D8'; g.beginPath(); g.arc(p.x, p.y, p.r, 0, 7); g.fill(); g.shadowBlur = 0;
      g.fillStyle = '#FFF6FB'; g.font = '400 ' + p.fs.toFixed(0) + 'px ' + MONO; g.fillText(p.w, p.x, p.y + p.r + p.fs * .95);
    });
    g.restore(); g.globalAlpha = 1;
    /* top five */
    g.fillStyle = '#B79CFF'; g.font = '700 24px ' + MONO; g.fillText('MY TOP WORDS', W / 2, 965);
    var top = words.slice(0, 5), colW = (W - 160) / top.length;
    top.forEach(function (w, i) {
      var x = 80 + colW * i + colW / 2;
      g.fillStyle = '#F5C044'; fit(g, w.w, '700', 34, MONO, colW - 14); g.fillText(w.w, x, 1015);
      g.fillStyle = 'rgba(255,246,251,.7)'; g.font = '400 22px ' + MONO; g.fillText(fmt(w.n) + ' notes', x, 1050);
    });
    /* the sentence from the page, wrapped */
    g.fillStyle = '#FFF6FB'; g.font = 'italic 400 38px ' + BODY;
    var line = '', y = 1125, maxW = W - 200;
    skySentence(words).split(' ').forEach(function (word) {
      var t = line ? line + ' ' + word : word;
      if (g.measureText(t).width > maxW) { g.fillText(line, W / 2, y); y += 46; line = word; } else line = t;
    });
    g.fillText(line, W / 2, y);
    g.fillStyle = '#F5C044'; g.font = '400 30px ' + MONO; g.fillText('@' + ctx.profile.handle, W / 2, 1238);
    g.fillStyle = 'rgba(255,246,251,.55)'; g.font = '400 22px ' + MONO; g.fillText('magickmica.github.io/constellation ✦ Magick Mica TV', W / 2, 1282);
    savePNG(cv, 'my-sky-' + ctx.year + '-' + ctx.profile.handle + '.png');
  }

  /* ── report card: the certificate as one image ── */
  function saveAcademy(ctx, seal) {
    var D = academyData(ctx), W = 1080, cv = document.createElement('canvas'), g = cv.getContext('2d');
    /* the comment decides how tall the card is */
    var CF = 'italic 400 34px ' + BODY, lines = ['']; g.font = CF;
    D.comment.split(' ').forEach(function (w) { var k = lines.length - 1, t = lines[k] ? lines[k] + ' ' + w : w; if (g.measureText(t).width > W - 270) lines.push(w); else lines[k] = t; });
    var extra = 100 + lines.length * 42 + (D.sign ? 66 : 0), H = 1350 + extra; cv.width = W; cv.height = H;
    g.fillStyle = '#0B0417'; g.fillRect(0, 0, W, H);
    /* paper with a purple drop shadow, like on the page */
    var X = 60, Y = 50, PW = W - 130, PH = H - 120;
    g.fillStyle = '#6B2FB3'; g.fillRect(X + 14, Y + 14, PW, PH);
    var paper = g.createLinearGradient(X, Y, X + PW, Y + PH); paper.addColorStop(0, '#FFF8EC'); paper.addColorStop(1, '#F3E6FF');
    g.fillStyle = paper; g.fillRect(X, Y, PW, PH);
    g.strokeStyle = '#B08A3E'; g.lineWidth = 5; g.strokeRect(X + 8, Y + 8, PW - 16, PH - 16); g.strokeRect(X + 20, Y + 20, PW - 40, PH - 40);
    g.fillStyle = '#B08A3E'; g.font = '34px ' + MONO; g.textAlign = 'center';
    [[X + 46, Y + 66], [X + PW - 46, Y + 66], [X + 46, Y + PH - 34], [X + PW - 46, Y + PH - 34]].forEach(function (c) { g.fillText('✦', c[0], c[1]); });
    var cx = X + PW / 2, y = Y + 70;
    if (seal) { g.drawImage(seal, cx - 70, y, 140, 140); y += 160; } else y += 30;
    g.fillStyle = '#6B2FB3'; g.font = '700 28px ' + MONO; g.fillText('M A G I C K   M I C A   A I   A C A D E M Y', cx, y + 20);
    g.fillStyle = '#7A5C3A'; g.font = 'italic 400 32px ' + BODY; g.fillText('Official Report Card ✦ Class of ' + ctx.year, cx, y + 66);
    g.fillStyle = '#2B1240'; fit(g, ctx.profile.name || ctx.profile.handle, '400', 84, TAG, PW - 120); g.fillText(ctx.profile.name || ctx.profile.handle, cx, y + 170);
    g.font = '400 32px ' + BODY;
    var maj = 'Major' + (D.majors.length > 1 ? 's' : '') + ': ' + D.majors.join(' & ');
    fit(g, maj, '600', 34, BODY, PW - 120); g.fillText(maj, cx, y + 228);
    if (D.minor) { fit(g, 'Minor: ' + D.minor, '600', 30, BODY, PW - 120); g.fillText('Minor: ' + D.minor, cx, y + 270); }
    /* the grades */
    var ty = y + 320, L0 = X + 70, R0 = X + PW - 70;
    D.courses.forEach(function (c, i) {
      var ry = ty + i * 82;
      g.textAlign = 'left'; g.fillStyle = '#2B1240'; g.font = '400 34px ' + BODY; g.fillText(c.name, L0, ry + 36);
      g.fillStyle = '#7A5C3A'; g.font = '400 20px ' + MONO; g.fillText(c.why, L0, ry + 64);
      g.textAlign = 'right'; g.fillStyle = '#B8326A'; g.font = '700 40px ' + MONO; g.fillText(c.mark, R0, ry + 50);
      if (c.was) {
        var gx = R0 - g.measureText(c.mark).width - 22; g.font = '400 28px ' + MONO; g.fillStyle = 'rgba(122,92,58,.75)'; g.fillText(c.was, gx, ry + 48);
        g.strokeStyle = '#B8326A'; g.lineWidth = 3; g.beginPath(); g.moveTo(gx - g.measureText(c.was).width - 5, ry + 42); g.lineTo(gx + 5, ry + 35); g.stroke();
      }
      g.strokeStyle = '#B08A3E'; g.lineWidth = 2; g.setLineDash([3, 6]); g.beginPath(); g.moveTo(L0, ry + 80); g.lineTo(R0, ry + 80); g.stroke(); g.setLineDash([]);
    });
    /* footer: GPA, honors, the dean */
    var ky = ty + D.courses.length * 82 + 40;
    g.textAlign = 'left'; g.fillStyle = '#7A5C3A'; g.font = '400 18px ' + MONO; g.fillText('PROFESSOR’S COMMENT', L0, ky);
    g.fillStyle = '#2B1240'; g.font = CF; lines.forEach(function (l, i) { g.fillText(l, L0, ky + 42 + i * 42); });
    g.textAlign = 'right'; g.fillStyle = '#6B2FB3'; g.font = '400 20px ' + MONO; g.fillText(D.teacher, R0, ky + 40 + lines.length * 42);
    if (D.sign) {
      var py = ky + 106 + lines.length * 42;
      g.textAlign = 'left'; g.fillStyle = '#7A5C3A'; g.font = '400 18px ' + MONO; g.fillText('PARENT SIGNATURE', L0, py);
      g.strokeStyle = '#2B1240'; g.lineWidth = 2; g.beginPath(); g.moveTo(L0 + 220, py + 6); g.lineTo(R0, py + 6); g.stroke();
      g.fillStyle = '#24408E'; fit(g, D.sign, 'italic 600', 42, BODY, 560); g.fillText(D.sign, L0 + 240, py - 4);
    }
    var fy = ty + D.courses.length * 82 + 80 + extra;
    g.textAlign = 'left'; g.fillStyle = '#2B1240'; g.font = '700 44px ' + MONO; g.fillText(D.gpa.toFixed(2), L0, fy);
    g.fillStyle = '#7A5C3A'; g.font = '400 18px ' + MONO; g.fillText('CRYSTAL GPA', L0, fy + 30);
    g.textAlign = 'center'; g.font = 'italic 600 32px ' + BODY;
    var hw = g.measureText(D.honors).width + 44;
    g.strokeStyle = '#B08A3E'; g.lineWidth = 3; g.beginPath();
    if (g.roundRect) g.roundRect(cx - hw / 2, fy - 38, hw, 54, 27); else g.rect(cx - hw / 2, fy - 38, hw, 54);
    g.stroke(); g.fillStyle = '#B08A3E'; g.fillText(D.honors, cx, fy - 1);
    g.textAlign = 'right'; g.fillStyle = '#6B2FB3'; g.font = '400 44px ' + TAG; g.fillText('Magick Mica', R0, fy);
    g.strokeStyle = '#2B1240'; g.lineWidth = 2; g.beginPath(); g.moveTo(R0 - 250, fy + 10); g.lineTo(R0, fy + 10); g.stroke();
    g.fillStyle = '#7A5C3A'; g.font = '400 18px ' + MONO; g.fillText('DEAN OF WONDER', R0, fy + 36);
    g.textAlign = 'center'; g.fillStyle = 'rgba(255,246,251,.6)'; g.font = '400 20px ' + MONO;
    g.fillText('@' + ctx.profile.handle + ' ✦ magickmica.github.io/magick-year', W / 2, H - 22);
    savePNG(cv, 'report-card-' + ctx.year + '-' + ctx.profile.handle + '.png');
  }
  function loadImg(src) {
    return new Promise(function (ok) { var im = new Image(); im.onload = function () { ok(im); }; im.onerror = function () { ok(null); }; im.src = src; });
  }

  /* ── 2 · Crystal Chaos geode ────────────────────────── */
  function geode(ctx) {
    var s = ctx.s;
    var kinds = [
      { c: CRYSTALS.amethyst, label: 'notes', v: s.notes, per: 100 },
      { c: CRYSTALS.rose, label: 'hearts', v: s.likes, per: 1000 },
      { c: CRYSTALS.citrine, label: 'restacks', v: s.restacks, per: 200 },
      { c: CRYSTALS.labradorite, label: 'replies', v: s.replies, per: 300 },
      { c: CRYSTALS.moonstone, label: 'posts', v: s.posts || 0, per: 4 },
      { c: CRYSTALS.quartz, label: 'streak days', v: s.streak, per: 10 }
    ];
    /* gems grow with the log of each stat, so 10 notes and 10,000 notes both look like something */
    kinds.forEach(function (k) { k.gems = k.v ? clamp(Math.ceil(Math.log10(k.v + 1) * 3.2), 1, 16) : 0; });
    var total = kinds.reduce(function (a, k) { return a + k.gems; }, 0);
    /* lay the gems round the inside of the shell, pointing to the middle */
    var cx = 300, cy = 215, rx = 205, ry = 150, R = rng(hash(ctx.profile.handle + ctx.year)), gems = '', i = 0;
    var slots = [];
    kinds.forEach(function (k) { for (var j = 0; j < k.gems; j++) slots.push(k); });
    slots.sort(function () { return R() - .5; });
    slots.forEach(function (k, n) {
      var t = n / Math.max(1, slots.length) * Math.PI * 2 + R() * .2, ring = n % 3;
      var f = 1 - ring * .2 - R() * .08;
      var x = cx + Math.cos(t) * rx * f, y = cy + Math.sin(t) * ry * f;
      var ang = Math.atan2(cy - y, cx - x) * 180 / Math.PI + 90;
      var sz = 26 + R() * 22 - ring * 4;
      gems += '<g class="gd-gem" style="animation-delay:' + (0.15 + i++ * 0.03).toFixed(2) + 's"><g transform="translate(' + x.toFixed(1) + ',' + y.toFixed(1) + ') rotate(' + ang.toFixed(0) + ') translate(' + (-sz * .3).toFixed(1) + ',' + (-sz * .5).toFixed(1) + ')">' + gemSVG(k.c, (sz * .6).toFixed(1), sz.toFixed(1), 'gd' + n) + '</g></g>';
    });
    var shell = '';
    for (var a = 0; a < 40; a++) {
      var t = a / 40 * Math.PI * 2, j = 1 + (R() - .5) * .06;
      shell += (a ? 'L' : 'M') + (cx + Math.cos(t) * (rx + 36) * j).toFixed(1) + ',' + (cy + Math.sin(t) * (ry + 34) * j).toFixed(1);
    }
    return '<div class="rd-geode"><svg viewBox="0 0 600 430" class="gd-svg" role="img" aria-label="Your year as a geode of ' + total + ' crystals">' +
      '<defs><radialGradient id="gdIn"><stop offset="0" stop-color="#1A0B30"/><stop offset=".75" stop-color="#2B1240"/><stop offset="1" stop-color="#5A3A7A"/></radialGradient>' +
      '<linearGradient id="gdRock" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#8C7E8F"/><stop offset="1" stop-color="#3B3140"/></linearGradient></defs>' +
      '<path d="' + shell + 'Z" fill="url(#gdRock)" stroke="#1d1424" stroke-width="3"/>' +
      '<ellipse cx="' + cx + '" cy="' + cy + '" rx="' + (rx + 16) + '" ry="' + (ry + 14) + '" fill="url(#gdIn)" stroke="#C9B6E0" stroke-opacity=".5" stroke-width="2"/>' +
      gems + '<text x="300" y="222" text-anchor="middle" class="gd-count">' + total + '</text><text x="300" y="246" text-anchor="middle" class="gd-cap">crystals grown in ' + ctx.year + '</text></svg>' +
      '<div class="rd-side"><div class="tag">Your year as a geode</div><h3 class="rd-h">It grew one stat at a time</h3>' +
      '<ul class="gd-key">' + kinds.map(function (k) {
        return '<li>' + gemSVG(k.c, 14, 24, 'gk' + k.label.replace(/\W/g, '')) + '<span><b>' + k.gems + ' ' + esc(k.c.name) + '</b> · ' + fmt(k.v) + ' ' + k.label + '</span></li>';
      }).join('') + '</ul><a class="rd-link" href="crystal-chaos.html">Play Crystal Chaos ↗</a></div></div>';
  }

  /* ── 3 · Daily Transmission recap ───────────────────── */
  function transmissions(ctx) {
    var a = analyse(ctx), now = new Date(), last = ctx.year === now.getFullYear() ? now.getMonth() : 11;
    var wins = a.monthTop.map(function (n, m) {
      if (m > last) return '';
      var body = n ? (n.image ? '<img src="' + esc(n.image) + '" alt="" loading="lazy">' : '') + (n.text ? '<p>' + esc(snip(n.text, 170)) + '</p>' : (n.image ? '' : '<p><i>(a wordless transmission)</i></p>')) +
        '<div class="tx-meta">♥ ' + fmt(n.likes) + ' · ⟲ ' + fmt(n.restacks) + ' · ' + new Date(n.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }) + '</div>'
        : '<div class="tx-static">no signal this month</div>';
      return '<a class="tx-win" ' + (n ? 'href="' + esc(n.url) + '" target="_blank" rel="noopener"' : '') + ' style="animation-delay:' + (m * 0.05).toFixed(2) + 's">' +
        '<div class="tx-bar"><span>📡 TRANSMISSION_' + String(m + 1).padStart(2, '0') + '.TXT</span><span class="tx-btns"><i>_</i><i>□</i><i>×</i></span></div>' +
        '<div class="tx-body"><div class="tx-month">' + MONTHS[m] + '</div>' + body + '</div></a>';
    }).join('');
    return '<div class="rd-tx"><div class="tx-desk"><div class="tx-head">MAGICK OS 98 ✦ ' + ctx.year + ' TRANSMISSION LOG ✦ ' + (last + 1) + ' FILES</div>' +
      '<div class="tx-grid">' + wins + '</div></div></div>';
  }

  /* ── 4 · Word Constellation ─────────────────────────── */
  /* lays words out as stars in a W×H sky; k scales star and text size */
  function skyLayout(seed, words, W, H, k) {
    var R = rng(hash(seed)), placed = [], max = words[0].n, min = words[words.length - 1].n;
    words.forEach(function (w, i) {
      var r = (3 + (w.n - min) / Math.max(1, max - min) * 9) * k, fs = (13 + (w.n - min) / Math.max(1, max - min) * 15) * k;
      var hw = w.w.length * fs * .32 + 6 * k, hh = fs + r + 8 * k, x, y, ok = false, tries = 0;
      /* biggest words near the middle, then anywhere free; a word that can't fit is left out */
      while (!ok && tries < 400) {
        var spread = Math.min(1, .25 + tries / 120 + i / 30);
        x = W / 2 + (R() - .5) * (W - 2 * hw - 20 * k) * spread; y = H / 2 + (R() - .5) * (H - hh - 50 * k) * spread;
        ok = placed.every(function (p) { return Math.abs(p.x - x) > p.hw + hw || Math.abs(p.y - y) > (p.hh + hh) / 2 + 6 * k; });
        tries++;
      }
      if (ok) placed.push({ w: w.w, n: w.n, x: x, y: y, r: r, fs: fs, hw: hw, hh: hh });
    });
    /* join each star to its nearest earlier star: a constellation */
    var edges = [];
    placed.forEach(function (p, i) {
      if (!i) return;
      var best = null, bd = 1e9;
      for (var j = 0; j < i; j++) { var d = Math.hypot(placed[j].x - p.x, placed[j].y - p.y); if (d < bd) { bd = d; best = placed[j]; } }
      if (best && bd < 260 * k) edges.push([best, p, i]);
    });
    return { placed: placed, edges: edges, R: R };
  }
  function skySentence(words) {
    return 'Your brightest star is ' + words[0].w + ', in ' + fmt(words[0].n) + ' notes, followed by ' + words[1].w + ' and ' + words[2].w + '.';
  }

  function constellation(ctx) {
    /* phones get a tall sky with fewer, bigger stars */
    var narrow = window.innerWidth < 600, a = analyse(ctx), words = a.topWords.slice(0, narrow ? (ctx.big ? 20 : 16) : (ctx.big ? 34 : 26));
    if (words.length < 3) return '<p class="rd-p">Not enough words in the sky yet: the constellation needs a few more notes with text.</p>';
    var W = narrow ? 420 : 900, H = narrow ? (ctx.big ? 700 : 600) : (ctx.big ? 600 : 520);
    var L = skyLayout(ctx.profile.handle + 'sky', words, W, H, 1), placed = L.placed, R = L.R;
    var lines = L.edges.map(function (e) {
      return '<line x1="' + e[0].x.toFixed(0) + '" y1="' + e[0].y.toFixed(0) + '" x2="' + e[1].x.toFixed(0) + '" y2="' + e[1].y.toFixed(0) + '" style="animation-delay:' + (0.6 + e[2] * 0.05).toFixed(2) + 's"/>';
    }).join('');
    var dust = '';
    for (var k = 0; k < 120; k++) dust += '<circle cx="' + (R() * W).toFixed(0) + '" cy="' + (R() * H).toFixed(0) + '" r="' + (R() * 1.2 + .3).toFixed(1) + '" opacity="' + (R() * .6 + .2).toFixed(2) + '"/>';
    var stars = placed.map(function (p, i) {
      return '<g class="ws-star" style="animation-delay:' + (i * 0.05).toFixed(2) + 's"><circle cx="' + p.x.toFixed(0) + '" cy="' + p.y.toFixed(0) + '" r="' + (p.r * 2.4).toFixed(1) + '" class="ws-halo"/>' +
        '<circle cx="' + p.x.toFixed(0) + '" cy="' + p.y.toFixed(0) + '" r="' + p.r.toFixed(1) + '" class="ws-core"/>' +
        '<text x="' + p.x.toFixed(0) + '" y="' + (p.y + p.r + p.fs * .95).toFixed(0) + '" font-size="' + p.fs.toFixed(0) + '">' + esc(p.w) + '</text><title>' + esc(p.w) + ' · in ' + p.n + ' notes</title></g>';
    }).join('');
    return '<div class="rd-sky"><svg viewBox="0 0 ' + W + ' ' + H + '" class="ws-svg" role="img" aria-label="Your most-used words as a constellation"><g class="ws-dust">' + dust + '</g><g class="ws-lines">' + lines + '</g>' + stars + '</svg>' +
      '<p class="rd-p">Your brightest star is <b>' + esc(words[0].w) + '</b>, in ' + fmt(words[0].n) + ' notes, followed by <b>' + esc(words[1].w) + '</b> and <b>' + esc(words[2].w) + '</b>. Bigger stars are words you came back to more often.</p>' +
      '<div class="rd-acts"><button class="btn" type="button" data-save="sky">Save my sky card ✦</button>' +
      '<a class="rd-link" href="explore/sky.html">Wander the Magick Mica sky map ↗</a></div></div>';
  }

  /* ── 5 · Academy Report Card ────────────────────────── */
  var MARKS = [['A+', .95], ['A', .85], ['A−', .75], ['B+', .65], ['B', .55], ['B−', .45], ['C+', .35], ['C', .25], ['Incomplete', 0]];
  function markOf(x) { for (var i = 0; i < MARKS.length; i++) if (x >= MARKS[i][1]) return i; return MARKS.length - 1; }
  /* The faculty. Each gets the year's facts (see academyFacts) and writes one comment. */
  var FACULTY = [
    ['Professor Prism, Crystalline Studies', function (f) { return 'I held ' + f.name + '’s year up to the light. ' + f.n + ' notes, and every one threw a rainbow on my ceiling.'; }],
    ['Dr. Starling, Cosmic Astronomy', function (f) { return 'My telescope keeps finding ' + f.name + ' online at ' + f.late + '. I have named the constellation “' + f.word + '.”'; }],
    ['Madame Tempo, Daily Practice', function (f) { return f.name + ' practiced on ' + f.days + '. The metronome has asked for a holiday.'; }],
    ['The Prompt Librarian', function (f) { return '“' + f.word + '” has been checked out so often this year that the shelf now simply belongs to ' + f.name + '.'; }],
    ['Professor Byte, Machine Magic', function (f) { return 'I asked the robot to summarize ' + f.name + '. It said “' + f.word + '” and began to glow. Full marks.'; }],
    ['Sister Moonbeam, Dreamwork', function (f) { return f.name + ' handed in ' + f.n + ' dreams and labeled them notes. I accepted all of them, including the sticky one.'; }],
    ['Coach Comet, Endurance Lab', function (f) { return f.streak + ' in a row! ' + f.name + ' lapped the moon twice and waved both times. Hydrate, champion.'; }],
    ['The Potions Master', function (f) { return 'Recipe for ' + f.name + ': one cup of ' + f.best + ', a pinch of ' + f.worst + ', stir until ' + f.hour + '. Do not leave unattended.'; }],
    ['Dame Quillfeather, Composition', function (f) { return 'I asked for a page. ' + f.name + ' gave me a year. The word “' + f.word + '” deserves its own office.'; }],
    ['The Cafeteria Oracle', function (f) { return 'The tea leaves say ' + f.name + ' will post again shortly. The soup agrees. The soup is never wrong.'; }],
    ['Professor Echo, Community Arts', function (f) { return f.name + ' started ' + f.replies + ' this year. My classroom has not been quiet since, and I would not change it.'; }],
    ['The Night Custodian', function (f) { return 'Lights still on at ' + f.late + '. It was ' + f.name + ' again. I left a cookie and tiptoed out.'; }],
    ['Dr. Abacus, Magical Mathematics', function (f) { return f.hearts + ' divided among ' + f.n + ' notes. I checked the sum twice, then drew a heart on it myself.'; }],
    ['The Hall Ghost', function (f) { return 'I have haunted this Academy for 300 years and never seen a ' + f.month + ' like the one ' + f.name + ' had. Boo. Respectfully.'; }],
    ['Professor Wick, Candle Theory', function (f) { return f.name + ' burns at both ends and in the middle. Brightest in ' + f.best + '. Please keep away from curtains.'; }],
    ['The Substitute Wizard', function (f) { return 'I was only here on a ' + f.day + ', which turns out to be ' + f.name + '’s loudest day. Nobody warned me. Wonderful.'; }],
    ['Señor Cometa, Portal Studies', function (f) { return f.name + ' opened ' + f.n + ' little doors this year and left every one ajar. There is a lovely draft.'; }],
    ['The Guidance Crystal', function (f) { return 'Future path for ' + f.name + ': more ' + f.best + '. As for ' + f.worst + ', the crystal shrugged kindly.'; }]
  ];
  var PLEAS = ['The professor sighed and reached for the red quill.', 'A very convincing argument. Regraded.', 'You brought a slideshow. It worked.', 'The dragon really did eat it. Regraded.'];
  /* what the visitor has changed on this card; it lasts as long as this year is on screen */
  function academyState(ctx) {
    return ctx._acad || (ctx._acad = { up: {}, t: hash(ctx.profile.handle + 'faculty') % FACULTY.length, sign: '' });
  }
  function academyData(ctx) {
    var s = ctx.s, a = analyse(ctx), st = academyState(ctx), t = a.topics.filter(function (x) { return x.n > 0; });
    var majors = t.slice(0, 2).map(function (x) { return x.name; }), minor = t[2] ? t[2].name : null;
    if (!majors.length) majors = ['Undeclared Wonder'];
    var courses = [
      ['Daily Practice', s.activeDays / 300, fmt(s.activeDays) + ' days attended'],
      ['Audience Resonance', (s.avg || 0) / 15, (s.avg || 0).toFixed(1) + ' hearts per note'],
      ['Community Arts', s.replies / Math.max(1, s.notes) / 2.2, fmt(s.replies) + ' replies'],
      ['Long-Form Composition', (s.posts || 0) / 40 + (a.postWords / 3000), fmt(s.posts || 0) + ' posts'],
      ['Endurance Lab', s.streak / 100, fmt(s.streak) + '-day streak'],
      ['Nocturnal Studies', s.notes ? s.night / s.notes * 2.2 : 0, Math.round(s.night / Math.max(1, s.notes) * 100) + '% after dark']
    ].map(function (c, i) {
      var v = clamp(c[1], 0, 1), m = markOf(v), was = null;
      if (st.up[i] && m) { was = MARKS[m][0]; m--; v = MARKS[m][1]; }      /* one step up, and the GPA follows */
      return { name: c[0], v: v, why: c[2], mark: MARKS[m][0], was: was };
    });
    var gpa = courses.reduce(function (acc, c) { return acc + c.v; }, 0) / courses.length * 4;
    var honors = gpa >= 3.6 ? 'Summa Cum Lumine' : gpa >= 3.2 ? 'Magna Cum Lumine' : gpa >= 2.6 ? 'Cum Lumine' : 'With Curiosity';
    return { majors: majors, minor: minor, courses: courses, gpa: gpa, honors: honors, teacher: FACULTY[st.t][0], comment: FACULTY[st.t][1](academyFacts(ctx, courses)), sign: st.sign };
  }
  function academyFacts(ctx, courses) {
    var s = ctx.s, top = analyse(ctx).topWords[0], L = courses.slice().sort(function (a, b) { return b.v - a.v; });
    function many(n, w, ws) { return fmt(n) + ' ' + (n === 1 ? w : ws); }
    var full = String(ctx.profile.name || ctx.profile.handle).normalize('NFKC').split(/\s+[|•·–—]\s+|\s*\|\s*/)[0].trim() || ctx.profile.handle;
    function clock(h) { return (h % 12 || 12) + ' ' + (h < 12 ? 'AM' : 'PM'); }
    var late = [21, 22, 23, 0, 1, 2, 3].reduce(function (m, h) { return s.hours[h] > s.hours[m] ? h : m; }, 21);
    return { name: full, n: fmt(s.notes), days: many(s.activeDays, 'day', 'days'), streak: many(s.streak, 'day', 'days'),
      hearts: many(s.likes, 'heart', 'hearts'), replies: many(s.replies, 'reply', 'replies'), hour: clock(s.topHour), late: clock(s.hours[late] ? late : s.topHour),
      day: ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'][s.topDay], month: MONTHS[s.topMonth],
      word: top ? top.w : 'wonder', best: L[0].name, worst: L[L.length - 1].name };
  }
  /* the three parts of the certificate that change when somebody plays with it */
  function acGrades(D) {
    return '<tbody>' + D.courses.map(function (c, i) {
      return '<tr data-argue="' + i + '"><td>' + c.name + '</td><td class="ac-ev">' + c.why + '</td><td class="ac-g">' + (c.was ? '<s>' + c.was + '</s> ' : '') +
        '<button type="button" aria-label="' + c.name + ': ' + c.mark + '. Argue for a better grade">' + c.mark + '</button></td></tr>';
    }).join('') + '</tbody>';
  }
  function acComment(D) {
    return '<b>Professor’s comment</b><p>' + esc(D.comment) + '</p><span>' + esc(D.teacher) + '</span>' + (D.sign ? '<div class="ac-parent"><b>Parent signature</b><i>' + esc(D.sign) + '</i></div>' : '');
  }
  function acFoot(D) {
    return '<div><b>' + D.gpa.toFixed(2) + '</b><span>Crystal GPA</span></div><div class="ac-honors">' + D.honors + '</div><div><b class="ac-sig">Magick Mica</b><span>Dean of Wonder</span></div>';
  }
  function academy(ctx) {
    var D = academyData(ctx), majors = D.majors, minor = D.minor;
    return '<div class="rd-acad"><p class="ac-hint">Tap a grade to argue for a better one ✦</p><div class="ac-cert">' +
      '<div class="ac-corner tl">✦</div><div class="ac-corner tr">✦</div><div class="ac-corner bl">✦</div><div class="ac-corner br">✦</div>' +
      '<img class="ac-seal" src="academy/crystal-scholar.svg" alt="">' +
      '<div class="ac-school">MAGICK MICA AI ACADEMY</div><div class="ac-kind">Official Report Card ✦ Class of ' + ctx.year + '</div>' +
      '<div class="ac-name">' + esc(ctx.profile.name || ctx.profile.handle) + '</div>' +
      '<div class="ac-major">Major' + (majors.length > 1 ? 's' : '') + ': <b>' + majors.map(esc).join(' &amp; ') + '</b>' + (minor ? '<br>Minor: <b>' + esc(minor) + '</b>' : '') + '</div>' +
      '<table class="ac-grades">' + acGrades(D) + '</table><p class="ac-msg" role="status"></p><div class="ac-comment">' + acComment(D) + '</div><div class="ac-foot">' + acFoot(D) + '</div></div>' +
      '<div class="rd-acts"><button class="btn ghost" type="button" data-ac="teacher">Ask another professor</button>' +
      '<label class="ac-forge">Forge a parent’s signature <input type="text" maxlength="28" placeholder="Mom" value="' + esc(D.sign) + '"></label></div>' +
      '<div class="rd-acts"><button class="btn" type="button" data-save="academy">Save my report card ✦</button>' +
      '<a class="rd-link" href="academy/">Visit the AI Academy ↗</a></div></div>';
  }
  function playAcademy(ctx, el) {
    var st = academyState(ctx), msg = el.querySelector('.ac-msg');
    function paint() {
      var D = academyData(ctx);
      el.querySelector('.ac-grades').innerHTML = acGrades(D);
      el.querySelector('.ac-comment').innerHTML = acComment(D);
      el.querySelector('.ac-foot').innerHTML = acFoot(D);
    }
    el.querySelector('.ac-grades').onclick = function (e) {
      var row = e.target.closest('[data-argue]'); if (!row) return;
      var i = +row.getAttribute('data-argue'), c = academyData(ctx).courses[i];
      if (c.was) msg.textContent = 'One regrade per course. Don’t push it.';
      else if (c.mark === 'A+') msg.textContent = c.name + ' is already an A+. Sit down.';
      else { st.up[i] = true; msg.textContent = PLEAS[i % PLEAS.length]; paint(); el.querySelector('[data-argue="' + i + '"] button').focus({ preventScroll: true }); }
    };
    el.querySelector('[data-ac="teacher"]').onclick = function () { st.t = (st.t + 1) % FACULTY.length; paint(); };
    el.querySelector('.ac-forge input').oninput = function () { st.sign = this.value.trim(); paint(); };
  }

  /* ── 6 · Prize Case reveal ──────────────────────────── */
  var TIERS = { common: 'Common', uncommon: 'Uncommon', rare: 'Rare', epic: 'Epic', legendary: 'Legendary', mythic: 'Mythic' };
  function prizeCase(ctx) {
    var s = ctx.s, best = s.top[0] ? s.top[0].likes : 0;
    var P = [
      ['common', '📡', 'First Transmission', 'Post a note', s.notes >= 1],
      ['common', '🌱', 'Seedling', '7 days active', s.activeDays >= 7],
      ['uncommon', '💌', 'Hundred Club', '100 notes', s.notes >= 100],
      ['uncommon', '🔥', 'Week of Fire', '7-day streak', s.streak >= 7],
      ['uncommon', '💬', 'Chatterbox', '100 replies', s.replies >= 100],
      ['rare', '💎', 'Thousand Signals', '1,000 notes', s.notes >= 1000],
      ['rare', '❤️‍🔥', 'Heartthrob', '5,000 hearts', s.likes >= 5000],
      ['rare', '🌙', 'Moon Month', '30-day streak', s.streak >= 30],
      ['rare', '📜', 'Scroll Keeper', '12 posts published', (s.posts || 0) >= 12],
      ['epic', '🚀', 'Breakout Note', 'One note with 100+ hearts', best >= 100],
      ['epic', '🔁', 'Echo Chamber', '1,000 restacks', s.restacks >= 1000],
      ['epic', '🦉', 'Night Owl', '40% of notes after 9 PM', s.notes > 20 && s.night / s.notes > .4],
      ['epic', '📚', 'Prolific Scribe', '50 posts published', (s.posts || 0) >= 50],
      ['legendary', '👑', 'Five Thousand', '5,000 notes', s.notes >= 5000],
      ['legendary', '🌈', 'Heart Storm', '50,000 hearts', s.likes >= 50000],
      ['legendary', '🗓️', 'The Long Haul', '100-day streak', s.streak >= 100],
      ['mythic', '🦄', 'Viral Unicorn', 'One note with 1,000+ hearts', best >= 1000],
      ['mythic', '♾️', 'Never Off Air', '300-day streak', s.streak >= 300]
    ];
    var got = P.filter(function (p) { return p[4]; }).length, topTier = null;
    ['mythic', 'legendary', 'epic', 'rare', 'uncommon', 'common'].some(function (t) { if (P.some(function (p) { return p[0] === t && p[4]; })) { topTier = t; return true; } });
    return '<div class="rd-prize"><div class="pz-head"><div><div class="tag">Your prize case</div><h3 class="rd-h">' + got + ' of ' + P.length + ' prizes unlocked</h3></div>' +
      (topTier ? '<div class="pz-best pz-' + topTier + '">Rarest: ' + TIERS[topTier] + '</div>' : '') + '</div>' +
      '<div class="pz-case">' + P.map(function (p, i) {
        return '<div class="pz-slot pz-' + p[0] + (p[4] ? ' on' : ' off') + '" style="animation-delay:' + (i * 0.05).toFixed(2) + 's"><div class="pz-e">' + (p[4] ? p[1] : '?') + '</div>' +
          '<div class="pz-n">' + (p[4] ? esc(p[2]) : 'Locked') + '</div><div class="pz-req">' + esc(p[3]) + '</div><div class="pz-t">' + TIERS[p[0]] + '</div></div>';
      }).join('') + '</div><a class="rd-link" href="my-prizes.html">See your carnival prize case ↗</a></div>';
  }

  /* ── 7 · Dream Journal reading ──────────────────────── */
  function dreamJournal(ctx) {
    var s = ctx.s, a = analyse(ctx), sy = a.symbols.slice(0, 5);
    var c = CRYSTALS[ctx._crystal || rank(crystalScores(s, a))[0]];
    if (!sy.length) return '<div class="rd-dream"><div class="dj-page"><p class="dj-entry">The pages are blank this year: no symbols surfaced yet. Blank pages are where new dreams start.</p></div></div>';
    var first = sy[0], season = ['winter', 'spring', 'summer', 'autumn'][Math.floor(((s.topMonth + 1) % 12) / 3)];
    var interp = 'The dream returned again and again to <b>' + esc(first.name.toLowerCase()) + '</b>, a sign of ' + esc(first.means) + ' ' +
      (sy[1] ? 'Alongside it, <b>' + esc(sy[1].name.toLowerCase()) + '</b> kept surfacing, which speaks of ' + esc(sy[1].means.split('.')[0].toLowerCase()) + '. ' : '') +
      'The dream was most vivid in ' + MONTHS[s.topMonth] + ', deep in ' + season + '. Keep a piece of <b>' + esc(c.name) + '</b> near your pillow: it holds the energy of ' + esc(c.role.toLowerCase()) + ', and it will help next year\'s dream finish its sentence.';
    return '<div class="rd-dream"><div class="dj-page"><div class="dj-date">Dream Journal ✦ the year ' + ctx.year + '</div>' +
      '<h3 class="dj-title">Recurring symbols</h3><ol class="dj-syms">' + sy.map(function (x, i) {
        return '<li style="animation-delay:' + (i * 0.12).toFixed(2) + 's"><span class="dj-n">' + esc(x.name) + '</span><span class="dj-c">appeared in ' + fmt(x.n) + ' note' + (x.n === 1 ? '' : 's') + '</span><span class="dj-m">Meaning: ' + esc(x.means) + '</span></li>';
      }).join('') + '</ol><h3 class="dj-title">The interpretation</h3><p class="dj-entry">' + interp + '</p>' +
      '<div class="dj-crystal">' + gemSVG(c, 34, 56, 'djc') + '<span>Dream crystal: ' + esc(c.name) + '</span></div></div>' +
      '<a class="rd-link" href="dream-journal.html">Keep your own dream journal ↗</a></div>';
  }

  /* ── 8 · Fortune Teller booth ───────────────────────── */
  function fortune(ctx) {
    var s = ctx.s, a = analyse(ctx), now = new Date();
    var lastM = ctx.year === now.getFullYear() ? now.getMonth() : 11;
    function sub(m0, m1) {
      var n = 0, likes = 0, replies = 0, days = {};
      (ctx.notes || []).forEach(function (x) { var d = new Date(x.date), m = d.getMonth(); if (m >= m0 && m <= m1) { n++; likes += x.likes; replies += x.replies; days[d.toDateString()] = 1; } });
      return { notes: n, likes: likes, replies: replies, days: Object.keys(days).length, span: Math.max(1, (m1 - m0 + 1) * 30.4) };
    }
    var early = sub(0, Math.min(3, lastM)), late = sub(Math.max(0, lastM - 2), lastM);
    var pastK = rank(crystalScores(s, a, early))[0], presK = rank(crystalScores(s, a, late))[0];
    if (presK === pastK) presK = rank(crystalScores(s, a, late))[1];
    var rateEarly = early.notes / early.span, rateLate = late.notes / late.span;
    var nextK = rateLate > rateEarly * 1.25 ? 'citrine' : rateLate < rateEarly * .6 ? 'smoky' : 'tiger';
    if (nextK === presK || nextK === pastK) nextK = ['labradorite', 'moonstone', 'amethyst', 'rose'].filter(function (k) { return k !== presK && k !== pastK; })[0];
    var futures = {
      citrine: 'Your signal is rising. Next year asks you to say yes to the bigger stage you\'ve been building toward.',
      smoky: 'Rest is part of the spell. Next year your best work comes from slower, deeper roots.',
      tiger: 'Keep your rhythm. Next year rewards the steady flame. Small daily magic becomes something enormous.',
      labradorite: 'Something hidden is about to shimmer. Next year, follow the idea that only appears at night.',
      moonstone: 'Trust the pictures in your head. Next year your visions become things other people can hold.',
      amethyst: 'Go deeper. Next year one long piece of writing will open more doors than a hundred short ones.',
      rose: 'Your people are coming. Next year the conversations become a circle, and the circle becomes a home.'
    };
    var cards = [['THE PAST', pastK, 'In early ' + ctx.year + ', you were ' + CRYSTALS[pastK].role.toLowerCase() + '. ' + CRYSTALS[pastK].line],
      ['THE PRESENT', presK, 'Lately you carry ' + CRYSTALS[presK].name + ', ' + CRYSTALS[presK].role.toLowerCase() + '. ' + CRYSTALS[presK].line],
      ['NEXT YEAR', nextK, futures[nextK]]];
    return '<div class="rd-fortune"><div class="ft-booth"><div class="ft-sign">✦ MADAME MICA READS YOUR YEAR ✦</div>' +
      '<p class="ft-intro">“Sit, sit. The crystal ball has watched your ' + fmt(s.notes) + ' notes. Three stones rise from the velvet…”</p>' +
      '<div class="ft-cards">' + cards.map(function (c, i) {
        var cr = CRYSTALS[c[1]];
        return '<div class="ft-card" style="--cg:' + cr.glow + ';animation-delay:' + (0.3 + i * 0.35).toFixed(2) + 's"><div class="ft-when">' + c[0] + '</div>' + gemSVG(cr, 66, 110, 'ft' + i) +
          '<div class="ft-name">' + esc(cr.name) + '</div><p>' + esc(c[2]) + '</p></div>';
      }).join('') + '</div></div><a class="rd-link" href="fortune-teller.html">Ask Madame Mica for a fortune ↗</a></div>';
  }

  var LIST = [
    { key: 'crystal', icon: '💎', name: 'Crystal Oracle', fn: crystalOracle },
    { key: 'geode', icon: '🪨', name: 'Geode', fn: geode },
    { key: 'transmissions', icon: '📡', name: 'Transmissions', fn: transmissions },
    { key: 'sky', icon: '✨', name: 'Word Constellation', fn: constellation },
    { key: 'academy', icon: '🎓', name: 'Report Card', fn: academy },
    { key: 'prizes', icon: '🏆', name: 'Prize Case', fn: prizeCase },
    { key: 'dream', icon: '🌙', name: 'Dream Journal', fn: dreamJournal },
    { key: 'fortune', icon: '🔮', name: 'Fortune Teller', fn: fortune }
  ];

  window.MMReadings = {
    list: LIST.map(function (r) { return { key: r.key, icon: r.icon, name: r.name }; }),
    topWords: function (ctx) { return analyse(ctx).topWords; },
    render: function (key, ctx, el) {
      var r = LIST.filter(function (x) { return x.key === key; })[0] || LIST[0];
      if (!ctx._crystal) ctx._crystal = rank(crystalScores(ctx.s, analyse(ctx)))[0];
      el.innerHTML = '<div class="rd-wrap rd-' + r.key + '-wrap">' + r.fn(ctx) + '</div>';
      if (r.key === 'academy') playAcademy(ctx, el);
      el.querySelectorAll('img').forEach(function (im) { im.onerror = function () { im.remove(); }; });
      var b = el.querySelector('[data-save-crystal]'); if (b) b.onclick = function () { saveCrystal(ctx); };
      el.querySelectorAll('[data-save]').forEach(function (btn) {
        btn.onclick = function () {
          var was = btn.textContent; btn.disabled = true; btn.textContent = 'Drawing your card…';
          var done = function () { btn.disabled = false; btn.textContent = was; };
          var go = btn.getAttribute('data-save') === 'sky'
            ? fontsReady().then(function () { saveSky(ctx); })
            : Promise.all([fontsReady(), loadImg('academy/crystal-scholar.svg')]).then(function (r) { saveAcademy(ctx, r[1]); });
          go.then(done, function (e) { done(); if (window.console) console.error(e); });
        };
      });
      return r.key;
    }
  };
})();
