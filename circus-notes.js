/* MAGICKMICA · circus-notes.js
   Lines from Magick Mica's own Substack notes, for the Fortune Teller and
   the Photo Booth. Reads search-index.json (rebuilt by the site bot), so new
   notes show up here by themselves.

   MMNotes.load()  -> Promise of [{id, d, text, url}], tidy one-liners only
   MMNotes.pretty(d) -> "June 1, 2026"
   MMNotes.picks()  -> [{id, text, url}], a short hand-picked list for cards
*/
(function () {
  'use strict';
  var BAD = /https?:|www\.|@|posted|year ago|subscri|substack|restack|comment|giveaway|sale|discount|\$|\bdm\b|follow|thank|link in|click|politic|trump|inspiration:|available|shop|order|episode|issue|chat|live now|\bpost\b|new note|prompt|claude|chatgpt|#|\*|horoscope|see what|here for you|\bme:|\bx\b|today is|tag|share/i;
  var MONTHS = ['January','February','March','April','May','June','July','August','September','October','November','December'];
  var cache = null;

  function tidy(t) {
    t = String(t || '').replace(/\s+/g, ' ').trim();
    // drop decorative symbol runs (kaomoji borders, sparkle strings) at either end
    var keep = /[A-Za-z0-9.,!?'’"“”…\-—–:;() ]/;
    var a = 0, b = t.length;
    while (a < b && !/[A-Za-z0-9“"‘']/.test(t[a])) a++;
    while (b > a && !/[A-Za-z0-9.!?…”"’')]/.test(t[b - 1])) b--;
    t = t.slice(a, b).trim();
    // a quote followed by an author name is someone else's line: skip it
    if (/[”"]\s*[-—–~]?\s*[A-Z][a-z]+/.test(t) && /^[“"]/.test(t)) return '';
    if (/\s[-—–]\s?[A-Z][a-z]+( [A-Z][a-z]+)?\.?$/.test(t)) return '';
    // unwrap a line that is one whole quote
    var m = t.match(/^[“"](.+?)[”"]$/);
    if (m && !/[“”"]/.test(m[1])) t = m[1].trim();
    var plain = 0;
    for (var i = 0; i < t.length; i++) if (keep.test(t[i])) plain++;
    if (!t.length || plain !== t.length || /[“”"]/.test(t)) return '';
    return t;
  }

  function load() {
    if (cache) return cache;
    cache = fetch('search-index.json', {cache: 'no-cache'}).then(function (r) { return r.json(); }).then(function (d) {
      var seen = {}, out = [];
      (d.notes || []).forEach(function (n) {
        var raw = n[2] || '';
        if (raw.length < 34 || raw.length > 230 || BAD.test(raw) || /\n/.test(raw)) return;
        var t = tidy(raw);
        if (t.length < 30 || t.length > 170 || t.split(' ').length < 6) return;
        var k = t.toLowerCase().replace(/[^a-z]/g, '');
        if (seen[k]) return; seen[k] = 1;
        out.push({id: n[0], d: n[1], text: t, url: 'https://substack.com/@magickmica/note/c-' + n[0]});
      });
      return out;
    }).catch(function () { cache = null; return []; });
    return cache;
  }

  /* hand-picked lines that read well on their own, on a card: the Photo Booth uses only these */
  var PICKS = [
    [382729316, "Currently accepting wishes, impossible dreams, and mildly suspicious moonbeams."],
    [243966808, "Shine like a hologram in a world of matte."],
    [392460371, "My inner child has requested an unlimited holiday budget and a private reindeer."],
    [396611691, "It's beginning to look a lot like an entirely different dimension."],
    [394674839, "My aura is booked, my heart is open, and my worry department is permanently understaffed."],
    [329631979, "Keep the glitter. Keep the ghosts. Keep the portals. Keep asking ridiculous questions."],
    [347512759, "The further you wander, the wonderer you become."],
    [396264773, "Reality is a most excellent adventure with absolutely no user manual."],
    [210006269, "Some truths glow softly, so only the awake can see them."],
    [393555380, "Let the universe dream you into something wonderful."],
    [334668078, "A beautiful surprise is making its way through the cosmic doorway."],
    [311576389, "Magic begins the moment you stop asking if it's possible and start asking what's next."],
    [357444145, "Wonder is what happens when curiosity gets permission to outgrow the rules."],
    [300121667, "We are seafoam on an ocean made entirely of starlight."],
    [299643411, "We are made of borrowed stardust learning how to swim home."],
    [337167771, "Even the stars admire generous hearts."],
    [381987594, "My dreams have windows. Sometimes the universe stops by for tea."],
    [334958084, "Nobody’s perfect. That’s where the magic gets in."],
    [392348568, "The universe has a peculiar habit of turning misfits into miracles."],
    [246668161, "Magic isn’t gone. It just upgraded its aesthetic."],
    [347746076, "May your problems shrink, your coffee sparkle, and your weird little dreams become suspiciously real."],
    [272955900, "Moonlight hits different when you are the source."],
    [329478185, "You are a temporary arrangement of stardust having thoughts about eternity. Act accordingly."],
    [313200980, "You are one brave decision away from meeting a completely different universe."],
    [319894634, "The stars are rearranging themselves around your new beginning."],
    [354517704, "The stars are sparkling. The candy is glowing. Somebody clearly told the universe to GO BIG."],
    [303303135, "The universe signs every masterpiece with starlight."],
    [370420320, "The universe is being weird again. Honestly, very on-brand."],
    [303919447, "The moon keeps extra light reserved just for people who refuse to give up."],
    [325144216, "Sparkles are not optional. They’re a lifestyle choice."],
    [269800608, "The invitation simply read: Bring wonder."],
    [292420109, "Your sparkle is far too magnificent to sit quietly in a corner."],
    [336144171, "Your soul glows brightest when nobody is watching."],
    [280943739, "A fairy never forgets that wonder is the oldest magic."],
    [388350373, "Some magic refuses to become a memory."],
    [375761015, "I sent a signal into the universe. Something unexpected answered back."],
    [331275026, "Galaxy dust is the secret ingredient."]
  ];
  function picks() {
    return PICKS.map(function (p) { return {id: p[0], text: p[1], url: 'https://substack.com/@magickmica/note/c-' + p[0]}; });
  }

  function pretty(d) {
    var p = String(d || '').split('-');
    return p.length === 3 ? MONTHS[+p[1] - 1] + ' ' + (+p[2]) + ', ' + p[0] : '';
  }

  window.MMNotes = {load: load, tidy: tidy, pretty: pretty, picks: picks};
})();
