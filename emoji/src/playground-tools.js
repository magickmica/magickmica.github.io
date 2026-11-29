/* Magick Mica Emoji Playground: the seven tools beyond the Shuffler.
   Data lives in playground-data.js. Shared helpers: el, store, BYCHAR, bare, withTone, copyText, toast,
   toggleSaved / isSaved (extras.js), SHUFFLE_POOLS (playground.js). */

const pgResolve = str => [...new Set(String(str || "").split(/\s+/).filter(Boolean).map(c => BYCHAR[bare(c)]).filter(Boolean))];
const pgPick = (pool, n, keep) => {        // n random, no repeats while the pool allows
  const a = pool.filter(x => !(keep || []).includes(x));
  for (let i = a.length - 1; i > 0; i--){ const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  const out = a.slice(0, n); while (out.length < n && pool.length) out.push(pool[Math.floor(Math.random() * pool.length)]);
  return out;
};
const pgText = list => list.map(x => withTone(x)).join(" ");

/* Title with plain emojis on the ends and rainbow letters in the middle
   (the rainbow text effect would otherwise paint over the emojis). */
function pgTitle(title){
  const h = el("h2", "pg-title"); const m = title.match(/^(\S+)\s(.+)\s(\S+)$/);
  if (m){ h.append(el("span", "pg-te", m[1]), el("span", "pg-tt", " " + m[2] + " "), el("span", "pg-te", m[3])); }
  else h.appendChild(el("span", "pg-tt", title));
  return h;
}
/* Window chrome shared by every tool (same look as the Shuffler). */
function toolWindow(id, file, title, tagline){
  const win = el("section", "pg-win"); win.id = id; win.setAttribute("aria-labelledby", id + "-title");
  const bar = el("div", "pg-bar"); bar.setAttribute("aria-hidden", "true"); bar.append(el("span", "pg-bar-t", "✦ " + file), el("span", "pg-dots", "● ● ●")); win.appendChild(bar);
  const body = el("div", "pg-body"); win.appendChild(body);
  ["s1","s2","s3","s4"].forEach(c => body.appendChild(el("span", "px-star " + c)));
  const h = pgTitle(title); h.id = id + "-title"; body.appendChild(h);
  body.appendChild(el("p", "pg-tag", tagline));
  const status = el("p", "pg-status"); status.setAttribute("role", "status"); status.setAttribute("aria-live", "polite");
  return {win, body, status, say: m => status.textContent = m};
}
function chipGroup(label, items, current, onPick){
  const wrap = el("div");
  const lab = el("div", "pg-label", label); lab.id = "lab-" + Math.random().toString(36).slice(2); wrap.appendChild(lab);
  const g = el("div", "pg-chips"); g.setAttribute("role", "group"); g.setAttribute("aria-labelledby", lab.id); wrap.appendChild(g);
  const draw = cur => { g.innerHTML = ""; items.forEach(it => {
    const b = el("button", "pg-chip" + (it.id === cur ? " on" : "")); b.type = "button"; b.setAttribute("aria-pressed", it.id === cur); if (it.d) b.title = it.d;
    b.append(el("span", "pg-ci", it.icon), document.createTextNode(it.name));
    b.addEventListener("click", () => { onPick(it.id); draw(it.id); }); g.appendChild(b); }); };
  draw(current); return wrap;
}
function segGroup(label, values, current, onPick, unit){
  const wrap = el("div"); const lab = el("div", "pg-label", label); lab.id = "lab-" + Math.random().toString(36).slice(2); wrap.appendChild(lab);
  const g = el("div", "pg-seg"); g.setAttribute("role", "group"); g.setAttribute("aria-labelledby", lab.id); wrap.appendChild(g);
  const draw = cur => { g.innerHTML = ""; values.forEach(v => { const b = el("button", "pg-segb" + (v === cur ? " on" : ""), String(v)); b.type = "button";
    b.setAttribute("aria-pressed", v === cur); b.setAttribute("aria-label", v + " " + unit); b.addEventListener("click", () => { onPick(v); draw(v); }); g.appendChild(b); }); };
  draw(current); return wrap;
}
/* A row of big emojis (display only; each can be tapped to copy just that one). */
function emojiRow(list, animate){
  const r = el("div", "pg-result"); r.setAttribute("role", "group"); r.setAttribute("aria-label", "Result");
  list.forEach((x, i) => { const b = el("button", "pg-slot pg-plain"); b.type = "button"; b.setAttribute("aria-label", "Copy " + x.name);
    b.appendChild(el("span", "pg-emo", withTone(x))); b.appendChild(el("span", "pg-lock", x.name));
    if (animate && !REDUCED_MOTION){ b.classList.add("spin"); b.style.animationDelay = (i * 60) + "ms"; }
    b.addEventListener("click", () => copyEmoji(x, withTone(x), b)); r.appendChild(b); });
  return r;
}
function actions(btns){ const a = el("div", "pg-acts"); btns.forEach(b => a.appendChild(b)); return a; }
function mkBtn(text, cls){ const b = el("button", cls || "pg-btn", text); b.type = "button"; return b; }
async function pgCopy(text, btn, say){
  const ok = await copyText(text);
  if (ok){ say("Copied! " + text); if (btn){ const t = btn.textContent; btn.textContent = "✓ Copied!"; setTimeout(() => btn.textContent = t, 1500); } }
  else say("Couldn't copy automatically. Press and hold (or select) the text to copy it yourself: " + text);
}
function pgSave(text, say){ if (!text.trim()) return; if (isSaved(text)) say("Already in your Favorites ♥"); else { toggleSaved(text); say("Saved to Favorites ♥ " + text); } }

/* ---------- Mood Generator & Aesthetic Generator (same engine) ---------- */
function curatedMixer(o){
  const st = store.get(o.key, null); let cur = st && o.items.some(i => i.id === st) ? st : o.items[0].id;
  const t = toolWindow(o.id, o.file, o.title, o.tagline);
  const pools = Object.fromEntries(o.items.map(i => [i.id, pgResolve(i.pool)]));
  let mix = [];
  const resBox = el("div"), desc = el("p", "pg-hint");
  const show = (fresh, animate) => {
    const it = o.items.find(i => i.id === cur);
    mix = fresh && it.starter ? pgResolve(it.starter) : pgPick(pools[cur], o.count);
    desc.textContent = it.icon + " " + it.name + (it.d ? ": " + it.d : "");
    resBox.innerHTML = ""; resBox.appendChild(emojiRow(mix, animate));
  };
  t.body.appendChild(chipGroup(o.chipLabel, o.items, cur, id => { cur = id; store.set(o.key, id); show(true, true); t.say(o.items.find(i => i.id === id).name + " mix ready ✨"); }));
  t.body.append(resBox, desc, t.status);
  const bShuf = mkBtn(o.shuffleText, "pg-big"), bCopy = mkBtn("📋 Copy mix"), bSave = mkBtn("♡ Save", "pg-btn ghost");
  bShuf.addEventListener("click", () => { show(false, true); t.say("One more shuffle? Your magick mix is ready."); });
  bCopy.addEventListener("click", () => pgCopy(pgText(mix), bCopy, t.say));
  bSave.addEventListener("click", () => pgSave(pgText(mix), t.say));
  t.body.appendChild(actions([bShuf, bCopy, bSave]));
  show(true, false); return t.win;
}
const moodPanel = () => curatedMixer({id:"mood", file:"mood_generator.exe", title:"💭 MOOD GENERATOR 💭", tagline:"Pick a mood. Find your emojis.",
  items:PG_MOODS, key:"sme-pg-mood", chipLabel:"How are you feeling?", count:5, shuffleText:"SHUFFLE THIS MOOD"});
const aestheticPanel = () => curatedMixer({id:"aesthetic", file:"aesthetic_mixer.exe", title:"🌈 AESTHETIC GENERATOR 🌈", tagline:"Pick a vibe. Get a matching mix.",
  items:PG_AESTHETICS, key:"sme-pg-aesthetic", chipLabel:"Aesthetic", count:5, shuffleText:"MAKE A NEW MIX"});

/* ---------- Emoji Dice ---------- */
function dicePanel(){
  const t = toolWindow("dice", "emoji_dice.exe", "🎯 EMOJI DICE 🎯", "Roll the emojis. Make something with what you get.");
  let n = 3, roll = [];
  const pool = SHUFFLE_POOLS.everything;
  const tray = el("div", "dice-tray"), prompt = el("p", "pg-hint");
  const draw = animate => {
    tray.innerHTML = "";
    roll.forEach((x, i) => { const d = el("button", "die"); d.type = "button"; d.setAttribute("aria-label", "Die " + (i + 1) + ": " + x.name + ". Tap to copy.");
      d.appendChild(el("span", null, withTone(x))); if (animate && !REDUCED_MOTION){ d.classList.add("rolling"); d.style.animationDelay = (i * 90) + "ms"; }
      d.addEventListener("click", () => copyEmoji(x, withTone(x), d)); tray.appendChild(d); });
    prompt.textContent = n === 1 ? "✍️ Prompt: write one sentence inspired by this emoji." : "✍️ Prompt: make a story using all " + (n === 2 ? "two" : "three") + " emojis.";
  };
  const doRoll = () => { roll = pgPick(pool, n); draw(true); };
  t.body.appendChild(segGroup("How many dice?", [1, 2, 3], n, v => { n = v; doRoll(); }, "dice"));
  t.body.append(tray, prompt, t.status);
  const bRoll = mkBtn("🎲 ROLL THE EMOJIS", "pg-big"), bCopy = mkBtn("📋 Copy roll"), bSave = mkBtn("♡ Save", "pg-btn ghost");
  bRoll.addEventListener("click", () => { doRoll(); t.say("You rolled " + pgText(roll) + ". What will you create with these?"); });
  bCopy.addEventListener("click", () => pgCopy(pgText(roll), bCopy, t.say));
  bSave.addEventListener("click", () => pgSave(pgText(roll), t.say));
  t.body.appendChild(actions([bRoll, bCopy, bSave]));
  roll = pgPick(pool, n); draw(false); return t.win;
}

/* ---------- Fortune Teller ---------- */
function fortunePanel(){
  const t = toolWindow("fortune", "fortune_teller.exe", "🔮 EMOJI FORTUNE TELLER 🔮", "A tiny surprise from the emoji universe.");
  const pool = pgResolve(Object.keys(PG_FORTUNE_WORDS).join(" "));
  const wordOf = x => PG_FORTUNE_WORDS[x.e] || PG_FORTUNE_WORDS[bare(x.e)] || "a little wonder";
  const cap = s => s.charAt(0).toUpperCase() + s.slice(1);
  let three = [], text = "", lastT = -1;
  const out = el("div", "fortune"); out.hidden = true;
  const ball = el("div", "fortune-ball", "🔮"); ball.setAttribute("aria-hidden", "true");
  t.body.append(ball, out, t.status);
  t.body.appendChild(el("p", "pg-hint", "Just for fun! Fortunes are playful, not predictions."));
  const reveal = () => {
    three = pgPick(pool, 3);
    let ti; do { ti = Math.floor(Math.random() * PG_FORTUNES.length); } while (ti === lastT && PG_FORTUNES.length > 1); lastT = ti;
    const [a, b, c] = three.map(wordOf);
    text = PG_FORTUNES[ti].replace("{a}", a).replace("{b}", b).replace("{c}", c).replace("{B}", cap(b));
    out.innerHTML = ""; out.appendChild(emojiRow(three, true)); out.appendChild(el("p", "fortune-text", "“" + text + "”")); out.hidden = false;
    if (!REDUCED_MOTION){ ball.classList.remove("shake"); void ball.offsetWidth; ball.classList.add("shake"); }
    bCopy.disabled = false; bCopyE.disabled = false; bSave.disabled = false; bReveal.textContent = "✨ DRAW AGAIN"; t.say("Your emoji fortune is here.");
  };
  const bReveal = mkBtn("REVEAL MY EMOJI FORTUNE", "pg-big"), bCopy = mkBtn("📋 Copy fortune"), bCopyE = mkBtn("Copy emojis", "pg-btn ghost"), bSave = mkBtn("♡ Save", "pg-btn ghost");
  [bCopy, bCopyE, bSave].forEach(b => b.disabled = true);
  bReveal.addEventListener("click", reveal);
  bCopy.addEventListener("click", () => pgCopy(pgText(three) + "\n" + text, bCopy, t.say));
  bCopyE.addEventListener("click", () => pgCopy(pgText(three), bCopyE, t.say));
  bSave.addEventListener("click", () => pgSave(pgText(three) + " " + text, t.say));
  t.body.appendChild(actions([bReveal, bCopy, bCopyE, bSave]));
  return t.win;
}

/* ---------- Combo Maker ---------- */
function comboPanel(){
  const t = toolWindow("combo", "combo_maker.exe", "🧩 COMBO MAKER 🧩", "Build a sequence for titles, bios, captions and comments.");
  let theme = "everything"; let seq = (() => { const v = store.get("sme-pg-combo", []); return Array.isArray(v) ? v.filter(s => typeof s === "string" && BYSLUG[s]).map(s => BYSLUG[s]).slice(0, 20) : []; })();
  const save = () => store.set("sme-pg-combo", seq.map(x => x.slug));
  const seqBox = el("div", "seq"); seqBox.setAttribute("role", "list"); seqBox.setAttribute("aria-label", "Your sequence");
  const palette = el("div", "palette");
  const drawSeq = () => {
    seqBox.innerHTML = "";
    if (!seq.length){ seqBox.appendChild(el("p", "pg-hint", "Tap emojis below to add them here, or start from a suggestion.")); return; }
    seq.forEach((x, i) => {
      const it = el("div", "seq-it"); it.setAttribute("role", "listitem");
      it.appendChild(el("span", "seq-e", withTone(x)));
      const ctr = el("div", "seq-ctr");
      const L = mkBtn("◀", "seq-b"), X = mkBtn("×", "seq-b"), R = mkBtn("▶", "seq-b");
      L.setAttribute("aria-label", "Move " + x.name + " left"); X.setAttribute("aria-label", "Remove " + x.name); R.setAttribute("aria-label", "Move " + x.name + " right");
      L.disabled = i === 0; R.disabled = i === seq.length - 1;
      L.addEventListener("click", () => { [seq[i - 1], seq[i]] = [seq[i], seq[i - 1]]; save(); drawSeq(); seqBox.querySelectorAll(".seq-it")[i - 1].querySelector(".seq-b").focus(); });
      R.addEventListener("click", () => { [seq[i + 1], seq[i]] = [seq[i], seq[i + 1]]; save(); drawSeq(); const b = seqBox.querySelectorAll(".seq-it")[i + 1].querySelectorAll(".seq-b")[2]; (b.disabled ? seqBox.querySelectorAll(".seq-it")[i + 1].querySelector(".seq-b") : b).focus(); });
      X.addEventListener("click", () => { seq.splice(i, 1); save(); drawSeq(); t.say(x.name + " removed."); });
      ctr.append(L, X, R); it.appendChild(ctr); seqBox.appendChild(it);
    });
  };
  const drawPalette = () => { palette.innerHTML = ""; (SHUFFLE_POOLS[theme] || []).forEach(x => {
    const b = el("button", "e"); b.type = "button"; b.title = "Add " + x.name; b.setAttribute("aria-label", "Add " + x.name);
    b.textContent = withTone(x);
    b.addEventListener("click", () => { if (seq.length >= 20){ t.say("That's 20 emojis! Remove some to add more."); return; } seq.push(x); save(); drawSeq(); t.say("Added " + withTone(x)); });
    palette.appendChild(b); }); };
  const themes = SHUFFLE_CATEGORIES.map(c => ({id:c.id, name:c.name, icon:c.icon, d:c.blurb}));
  t.body.appendChild(el("div", "pg-label", "Your sequence"));
  t.body.append(seqBox, t.status);
  const bCopy = mkBtn("📋 Copy combination", "pg-big"), bMix = mkBtn("🔀 Shuffle order"), bSug = mkBtn("✨ Suggest one", "pg-btn ghost"), bSave = mkBtn("♡ Save", "pg-btn ghost"), bClear = mkBtn("Clear", "pg-btn ghost");
  bCopy.addEventListener("click", () => { if (!seq.length) return t.say("Add some emojis first!"); pgCopy(pgText(seq), bCopy, t.say); });
  bMix.addEventListener("click", () => { if (seq.length < 2) return t.say("Add at least two emojis to shuffle."); seq = pgPick(seq, seq.length); save(); drawSeq(); t.say("Shuffled!"); });
  bSug.addEventListener("click", () => { seq = pgPick(SHUFFLE_POOLS[theme], 5); save(); drawSeq(); t.say("Here's a starting point. Edit it any way you like."); });
  bSave.addEventListener("click", () => { if (!seq.length) return t.say("Nothing to save yet."); pgSave(pgText(seq), t.say); });
  bClear.addEventListener("click", () => { if (!confirmClear(bClear, "Tap again to clear")) return; seq = []; save(); drawSeq(); t.say("Cleared."); });
  t.body.appendChild(actions([bCopy, bMix, bSug, bSave, bClear]));
  t.body.appendChild(chipGroup("Pick emojis from", themes, theme, id => { theme = id; drawPalette(); }));
  t.body.appendChild(palette);
  drawSeq(); drawPalette(); return t.win;
}

/* ---------- Sentence Decorator ---------- */
function decoratorPanel(){
  const t = toolWindow("decorator", "sentence_decorator.exe", "✍️ SENTENCE DECORATOR ✍️", "Add a few fitting emojis to your own words. Your wording never changes.");
  let tone = "sweet", where = "end", count = 2, picks = [];
  const ta = el("textarea", "deco-in"); ta.rows = 3; ta.placeholder = "Type or paste your sentence here…"; ta.setAttribute("aria-label", "Your sentence");
  t.body.appendChild(ta);
  const suggest = el("div"); const preview = el("div", "deco-out"); preview.setAttribute("aria-live", "polite");
  const sentence = () => ta.value.trim();
  const decorated = () => { const e = pgText(picks); const s = sentence(); if (!s) return e;
    return where === "start" ? e + " " + s : where === "both" ? e + " " + s + " " + e : s + " " + e; };
  /* emojis whose name matches a word in the sentence come first, then the tone's own */
  const pick = () => {
    const STOP = new Set("for you are was has had but not all can our out get got its his her him she who why how now too off any own did does may new my the and with this that your have from just what when then than they them their there here were will would could should about into over very really some more most much many like love loves happy".split(" "));
    const words = (sentence().toLowerCase().match(/[a-z]{3,}/g) || []).filter(w => !STOP.has(w)).slice(0, 15);
    const usable = x => !x.e.includes("\u200D") && x.v !== NEWEST;   // skip combined and brand-new emojis
    const find = w => { const sing = w.length > 3 && w.endsWith("s") ? w.slice(0, -1) : w;
      const fav = PG_WORD_EMOJI[w] || PG_WORD_EMOJI[sing]; if (fav && BYCHAR[bare(fav)]) return BYCHAR[bare(fav)];
      return ALL.find(x => usable(x) && (x.name === w || x.name === sing))
          || ALL.find(x => usable(x) && (x.name.split(" ").includes(w) || x.name.split(" ").includes(sing)))
          || ALL.find(x => usable(x) && ((" " + x.kw + " ").includes(" " + w + " ") || (" " + x.kw + " ").includes(" " + sing + " "))); };
    const matches = []; words.forEach(w => { const hit = find(w); if (hit && !matches.includes(hit)) matches.push(hit); });
    const tonePool = pgResolve(PG_TONES.find(x => x.id === tone).pool);
    const a = matches.slice(0, count); picks = [...a, ...pgPick(tonePool, count - a.length, a)].slice(0, count);
  };
  const draw = () => { suggest.innerHTML = ""; suggest.appendChild(emojiRow(picks, true)); preview.textContent = decorated(); };
  t.body.appendChild(chipGroup("Tone", PG_TONES.map(x => ({id:x.id, name:x.name, icon:x.icon})), tone, id => { tone = id; pick(); draw(); }));
  const opts = el("div", "deco-opts");
  opts.appendChild(segGroup("Where?", ["start", "end", "both"], where, v => { where = v; draw(); }, ""));
  opts.appendChild(segGroup("How many?", [1, 2, 3], count, v => { count = v; pick(); draw(); }, "emojis"));
  t.body.appendChild(opts);
  t.body.appendChild(el("div", "pg-label", "Suggestions")); t.body.appendChild(suggest);
  t.body.appendChild(el("div", "pg-label", "Preview")); t.body.appendChild(preview); t.body.appendChild(t.status);
  const bCopy = mkBtn("📋 Copy decorated text", "pg-big"), bE = mkBtn("Copy emojis only"), bTry = mkBtn("🔀 Try others", "pg-btn ghost");
  bCopy.addEventListener("click", () => { if (!sentence()) return t.say("Type a sentence first, then copy."); pgCopy(decorated(), bCopy, t.say); });
  bE.addEventListener("click", () => pgCopy(pgText(picks), bE, t.say));
  bTry.addEventListener("click", () => { pick(); draw(); t.say("Fresh suggestions ✨"); });
  t.body.appendChild(actions([bCopy, bE, bTry]));
  let tm; ta.addEventListener("input", () => { clearTimeout(tm); tm = setTimeout(() => { pick(); draw(); }, 300); });
  pick(); draw(); return t.win;   // the sentence itself is never saved anywhere
}

/* ---------- Story Machine (with Emoji Challenge) ---------- */
function storyPanel(){
  const t = toolWindow("story", "story_machine.exe", "📖 STORY MACHINE 📖", "An emoji sequence to start your story. What will you create with these?");
  let type = "tiny", len = 5, seq = [];
  const pools = Object.fromEntries(PG_STORY_TYPES.map(s => [s.id, pgResolve(s.pool)]));
  const res = el("div"), prompt = el("p", "story-prompt"), chal = el("p", "pg-hint");
  const gen = animate => { seq = pgPick(pools[type], len); const ty = PG_STORY_TYPES.find(s => s.id === type);
    res.innerHTML = ""; res.appendChild(emojiRow(seq, animate));
    prompt.textContent = "✍️ Write a " + ty.name.toLowerCase() + " that uses all " + len + " emojis, in this order.";
    chal.textContent = "⭐ Bonus challenge: " + PG_CHALLENGES[Math.floor(Math.random() * PG_CHALLENGES.length)]; };
  t.body.appendChild(chipGroup("Story type", PG_STORY_TYPES.map(s => ({id:s.id, name:s.name, icon:s.icon})), type, id => { type = id; gen(true); }));
  t.body.appendChild(segGroup("How many emojis?", [3, 5, 7], len, v => { len = v; gen(true); }, "emojis"));
  t.body.append(res, prompt, chal, t.status);
  const bGen = mkBtn("📖 NEW STORY PROMPT", "pg-big"), bCopy = mkBtn("📋 Copy"), bP = mkBtn("Copy with prompt", "pg-btn ghost"), bSave = mkBtn("♡ Save", "pg-btn ghost");
  bGen.addEventListener("click", () => { gen(true); t.say("A new story is waiting."); });
  bCopy.addEventListener("click", () => pgCopy(pgText(seq), bCopy, t.say));
  bP.addEventListener("click", () => pgCopy(pgText(seq) + "\n" + prompt.textContent, bP, t.say));
  bSave.addEventListener("click", () => pgSave(pgText(seq), t.say));
  t.body.appendChild(actions([bGen, bCopy, bP, bSave]));
  gen(false); return t.win;
}

const PG_PANELS = {shuffler: () => shufflerPanel(), mood: moodPanel, aesthetic: aestheticPanel, dice: dicePanel, fortune: fortunePanel, combo: comboPanel, decorator: decoratorPanel, story: storyPanel};
