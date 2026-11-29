/* Dividers page: data + the Divider Maker. Uses shared helpers from app.js / extras.js. */
const DIVIDER_SETS = [
 {s:"lines", n:"Lines & rules", i:"─", d:"clean lines, short to long",
  t:["────────────","━━━━━━━━━━━━","════════════","┈┈┈┈┈┈┈┈┈┈┈┈","┄┄┄┄┄┄┄┄┄┄┄┄","╌╌╌╌╌╌╌╌╌╌╌╌","﹌﹌﹌﹌﹌﹌﹌﹌","﹏﹏﹏﹏﹏﹏﹏﹏","〰〰〰〰〰〰〰〰","⫘⫘⫘⫘⫘⫘⫘⫘","▬▬▬▬▬▬▬▬▬▬","▭▭▭▭▭▭▭▭▭▭","─────── ⋆ ───────","━━━━━━ ◦ ━━━━━━","═══════ ✦ ═══════","┈┈┈┈┈ ⋆ ┈┈┈┈┈","╾━━━━━━━━━━━━╼","⊢─────────────⊣","◁━━━━━━━━━━━━▷","┅┅┅┅┅┅┅┅┅┅┅┅","─── · ─── · ───","═ ═ ═ ═ ═ ═ ═ ═","━━ ✧ ━━ ✧ ━━ ✧ ━━"]},
 {s:"dots", n:"Dots & specks", i:"⋯", d:"soft dotted breaks",
  t:["・・・・・・・・","• • • • • • • •","∘ ∘ ∘ ∘ ∘ ∘ ∘","◦ ◦ ◦ ◦ ◦ ◦ ◦","⋯⋯⋯⋯⋯⋯⋯⋯","· · · · · · · · · ·","‧₊˚ ‧₊˚ ‧₊˚ ‧₊˚","° ‧ ° ‧ ° ‧ ° ‧ °",". ݁₊ ⊹ . ݁ ⟡ ݁ . ⊹ ₊ ݁.","⋆ ˚｡⋆ ˚｡⋆ ˚｡⋆","⁺ ˖ ⁺ ˖ ⁺ ˖ ⁺","∴ ∵ ∴ ∵ ∴ ∵ ∴","⁘ ⁙ ⁘ ⁙ ⁘ ⁙","⋮","⁞","┆","⸝⸝","· · ─ · · ─ · ·","⋆ ⋅ ⋆ ⋅ ⋆ ⋅ ⋆ ⋅ ⋆","◌ ◌ ◌ ◌ ◌ ◌ ◌"]},
 {s:"sparkles", n:"Stars & sparkles", i:"✦", d:"twinkly and starry",
  t:["✦•┈๑⋅⋯ ⋯⋅๑┈•✦","── ⋆⋅✧⋅⋆ ──","─ ⊹ ⊱ ⊰ ⊹ ─","⋆｡ﾟ☁︎｡⋆｡ ﾟ☾ ﾟ｡⋆","✧ ═════ •❁• ═════ ✧","·͙⁺˚*•̩̩͙✩•̩̩͙*˚⁺‧͙","˚✧₊⁎⁺˳✧༚˚✧₊⁎⁺˳✧༚","⋆⁺₊⋆ ━━━━ ⋆⁺₊⋆","✦ ✧ ✦ ✧ ✦ ✧ ✦","⋆ ⋆ ⋆ ✦ ⋆ ⋆ ⋆","✩₊˚.⋆☾⋆⁺₊✧","⟡ ─────── ⟡","☆ﾟ.*･｡ﾟ ☆ﾟ.*･｡ﾟ","✶⋆.˚ ─── ˚.⋆✶","*ੈ✩‧₊˚ ─── ˚₊‧✩ੈ*","⊹ ࣪ ˖ ─── ˖ ࣪ ⊹","── ⋆⋅☆⋅⋆ ──","✧･ﾟ: *✧･ﾟ:* *:･ﾟ✧*:･ﾟ✧"]},
 {s:"arcs", n:"Arcs & wings", i:"︵", d:"curvy scallops and waves",
  t:["︵︵︵︵︵︵︵︵","︶︶︶︶︶︶︶︶","‿‿‿‿‿‿‿‿‿‿","⏔⏔⏔⏔⏔⏔⏔⏔","⏝⏝⏝⏝⏝⏝⏝⏝","︶ ⏝ ︶ ୨୧ ︶ ⏝ ︶","︵︵︵ ๑ ♡ ๑ ︵︵︵","⊹₊˚‧︵‿₊୨୧₊‿︵‧˚₊⊹","꒷꒦︶꒷꒦︶꒷꒦︶","‿︵‿︵‿︵‿︵‿︵","⌒⌒⌒⌒⌒⌒⌒⌒","∽∽∽∽∽∽∽∽∽","≋≋≋≋≋≋≋≋","〜〜〜 ✦ 〜〜〜","︵‿︵‿ ⋆ ‿︵‿︵"]},
 {s:"hearts", n:"Hearts", i:"♡", d:"love-note breaks",
  t:["──── ୨୧ ────","────୨ৎ────","♡ ─────── ♡","· · ─ ·ʚɞ· ─ · ·","˚ʚ♡ɞ˚ ─── ˚ʚ♡ɞ˚","♡ ⋆ ♡ ⋆ ♡ ⋆ ♡","❤︎ ┈┈┈┈┈ ❤︎","⋆｡‧˚ʚ♡ɞ˚‧｡⋆","𓆩♡𓆪 ─── 𓆩♡𓆪","♡⸝⸝ ♡⸝⸝ ♡⸝⸝","꒰ ♡ ꒱ ─── ꒰ ♡ ꒱","❀•°•═════ஓ๑♡๑ஓ═════•°•❀","♥︎ ♡ ♥︎ ♡ ♥︎ ♡","─── ⋆♡⋆ ───","💗 ┈┈┈ 💗 ┈┈┈ 💗","♡ · ♡ · ♡ · ♡","❥ ┈┈┈┈┈ ❥","🤍 ─── 🤍 ─── 🤍"]},
 {s:"flowers", n:"Flowers & bows", i:"❀", d:"petals, ribbons and lace",
  t:["✿ ❀ ✿ ❀ ✿ ❀ ✿","❁ ⊱✿⊰ ❁","━━━━━━ ⊱✿⊰ ━━━━━━","⋆˚✿˖° ─── °˖✿˚⋆","❀ ──────── ❀","✾ ✿ ❀ ❁ ✾ ✿ ❀","୨୧ ✿ ୨୧ ✿ ୨୧","🎀 ┈┈┈┈ 🎀","─── 🎀 ───","ꕤ ─────── ꕤ","❦ ❦ ❦","❧ ─────── ☙","⚘ ⋆ ⚘ ⋆ ⚘","𖧷 ─── 𖧷","❃ ❃ ❃ ❃ ❃"]},
 {s:"ornate", n:"Ornate frames", i:"༻", d:"fancy bracket borders",
  t:["⋆⊱༻ ✦ ༺⊰⋆","‿̩͙⊱༻♱༺⊰‿̩͙","⊱ ────── {.⋅ ✯ ⋅.} ────── ⊰","· · ─────── ·𖥸· ─────── · ·","╔══════ ≪ °❈° ≫ ══════╗","╚══════ ≪ °❈° ≫ ══════╝","┏━━━━━━ ✦ ━━━━━━┓","┗━━━━━━ ✦ ━━━━━━┛","《 ─────── ✦ ─────── 》","⟢ ─────── ⟣","⊰ ─── ✧ ─── ⊱","༺ ────── ༻","⋆⊱ ━━━━━ ⊰⋆","§ ─────── §","❖ ─────── ❖","⚜ ═══════ ⚜","†། ͝ ︶ ͝ ⏝ ͝ ︶ ͝ †།"]},
 {s:"cute", n:"Cute & critters", i:"꒰ ꒱", d:"faces, paws and tiny friends",
  t:["⏔⏔⏔ ꒰ ᧔ෆ᧓ ꒱ ⏔⏔⏔","─── ʕ•ᴥ•ʔ ───","┈┈ ฅ^•ﻌ•^ฅ ┈┈","🐾 ┈┈┈ 🐾 ┈┈┈ 🐾","─── (˶ᵔ ᵕ ᵔ˶) ───","꒰ ꒱ ─── ꒰ ꒱","˚₊‧꒰ა ☆ ໒꒱ ‧₊˚","─── ૮ ˶ᵔ ᵕ ᵔ˶ ა ───","🐇 ‿‿‿ 🥕 ‿‿‿ 🐇","🐝 ┈┈ 🌼 ┈┈ 🐝","🐸 ⋆ 🍄 ⋆ 🐸","─── ⸜(｡˃ ᵕ ˂ )⸝ ───"]},
 {s:"emoji", n:"Emoji dividers", i:"🌸", d:"rows of emojis",
  t:["✨🌙✨🌙✨🌙✨","🌸🌸🌸🌸🌸🌸🌸","💖✨💖✨💖✨💖","⭐️ ⭐️ ⭐️ ⭐️ ⭐️","🦋 ┈┈ 🦋 ┈┈ 🦋","🌈☁️🌈☁️🌈☁️","🍓🍰🍓🍰🍓🍰","🌙 ⋆ 🌙 ⋆ 🌙","🔮 ─── ✨ ─── 🔮","🌿🍃🌿🍃🌿🍃","🌊🐚🌊🐚🌊🐚","🎄❄️🎄❄️🎄❄️","🍂🍁🍂🍁🍂🍁","💌 ┈┈┈┈ 💌","🪩✨🪩✨🪩","🫧🫧🫧🫧🫧🫧","☕ ┈┈ 📚 ┈┈ 🕯️","🎙️ ─── 🎧 ─── 🎙️","🍒 ⋆ 🍒 ⋆ 🍒 ⋆ 🍒","👑 ─── 💎 ─── 👑"]},
 {s:"magick", n:"Magick Mica", i:"🔮", d:"cosmic, glitchy and holo",
  t:["▓▒░ ─── 👁️ ─── ░▒▓","░▒▓█▓▒░ ✦ ░▒▓█▓▒░","⋆｡°✩ ───── ✩°｡⋆","📺⋆˚࿔ ───── ࿔˚⋆📺","🪐 ⋆⁺₊ ─── ₊⁺⋆ 🪐","☾ ─── ✧ ─── ☽","▚▞▚▞▚▞▚▞▚▞","⌁⌁⌁ ⚡ ⌁⌁⌁","✦ ⟦ ─────── ⟧ ✦","💎 ✧･ﾟ ─── ﾟ･✧ 💎","🔮 ⋆˙⟡ ─── ⟡˙⋆ 🔮","ˋˏ ─── ꒰ 🌙 ꒱ ─── ˎˊ","▀▄▀▄▀▄▀▄▀▄▀▄","░░░░░░░░░░░░"]},
 {s:"egyptian", n:"Egyptian", i:"☥", d:"hieroglyph borders",
  t:["𓆞 .⋆𓆝 𓆟 𓆞⋆. 𓆝","𓂀 ─────── 𓂀","☥ ─── 𓋹 ─── ☥","𓇼 ⋆.˚ 𓇼 ⋆.˚ 𓇼","𓆸 ┈┈┈ 𓆸 ┈┈┈ 𓆸","𓏻𓏻𓏻𓏻𓏻𓏻","𓎢𓎠𓎟𓎠𓎡","𓇳 ─── 𓂀 ─── 𓇳"]},
 {s:"accents", n:"Short accents", i:"ᯓ", d:"tiny marks for the start of a line",
  t:["⊹ ࣪ ˖","‧₊˚","⋆.˚","˚₊‧","⟡","✦","⬩➤","ᯓ★","↳","⤷","┆","⸝⸝","੭﹕﹒","✎﹏﹏","-ˋˏ✄┈┈┈┈","|၊","꒰ ꒱","༄","✧","♱","𖤓"]}
];

/* Divider Maker: line + center + length */
const DM_LINES = ["─","━","═","┈","﹌","︵","‿","⋯","·","⏔","⫘","~"];
const DM_CENTERS = ["","୨୧","୨ৎ","♡","✦","⋆✧⋆","❀","ʚɞ","⟡","☾","🌙","✨","💋","🔮","🦋","🎀"];
let dmPick = {line:"─", center:"୨୧", len:4, ends:true};
function dividerMaker(){
  const card = el("div", "card xo-card");
  card.appendChild(el("div", "lbl2", "✂️ Divider Maker"));
  const pv = el("div", "xo-preview dm-preview"); pv.setAttribute("aria-live", "polite");
  const text = () => { const run = dmPick.line.repeat(dmPick.len); const c = dmPick.center;
    const mid = c ? run + " " + c + " " + run : run + run + run;
    return dmPick.ends && c ? "⋆ " + mid + " ⋆" : mid; };
  const row = (label, list, key) => { const w = el("div", "xo-row"); w.appendChild(el("span", "xo-lab", label)); const g = el("div", "xo-opts"); w.appendChild(g);
    const draw = () => { g.innerHTML = ""; list.forEach(v => { const b = el("button", "kw" + (dmPick[key] === v ? " on" : ""), v === "" ? "none" : String(v)); b.type = "button";
      b.setAttribute("aria-pressed", dmPick[key] === v); b.setAttribute("aria-label", label + ": " + (v === "" ? "none" : v));
      b.addEventListener("click", () => { dmPick[key] = v; draw(); update(); }); g.appendChild(b); }); };
    draw(); return w; };
  card.append(row("Line", DM_LINES, "line"), row("Middle", DM_CENTERS, "center"));
  const lens = {Short:2, Medium:4, Long:7, "Extra long":11};
  const lr = el("div", "xo-row"); lr.appendChild(el("span", "xo-lab", "Length")); const lg = el("div", "xo-opts"); lr.appendChild(lg);
  const drawLen = () => { lg.innerHTML = ""; Object.entries(lens).forEach(([k, v]) => { const b = el("button", "kw" + (dmPick.len === v ? " on" : ""), k); b.type = "button"; b.setAttribute("aria-pressed", dmPick.len === v);
    b.addEventListener("click", () => { dmPick.len = v; drawLen(); update(); }); lg.appendChild(b); }); };
  drawLen(); card.appendChild(lr);
  const tw = el("label", "pagesub xo-twice"); const cb = el("input"); cb.type = "checkbox"; cb.checked = dmPick.ends;
  cb.addEventListener("change", () => { dmPick.ends = cb.checked; update(); }); tw.append(cb, document.createTextNode(" Add little stars at the ends")); card.appendChild(tw);
  card.appendChild(pv);
  const btns = el("div", "btns"); const bc = el("button", "btn", "📋 Copy"); bc.type = "button"; const bs = el("button", "btn ghost", "♡ Save"); bs.type = "button";
  const bm = el("button", "btn ghost", "🎲 Surprise me"); bm.type = "button"; btns.append(bc, bs, bm); card.appendChild(btns);
  const update = () => { pv.textContent = text(); };
  bc.addEventListener("click", () => copyEmoji(null, text(), pv));
  bs.addEventListener("click", () => { const t = text(); if (!isSaved(t)) toggleSaved(t); else toast("Already in your Favorites ♥"); });
  bm.addEventListener("click", () => { const r = a => a[Math.floor(Math.random() * a.length)];
    dmPick = {line:r(DM_LINES), center:r(DM_CENTERS.filter(Boolean)), len:r([2, 4, 7]), ends:dmPick.ends}; card.replaceWith(dividerMaker()); });
  update(); return card;
}

function pageDividers(app, which){
  const x = which ? DIVIDER_SETS.find(y => y.s === which) : null;
  if (which && !x){ app.appendChild(el("p", "empty", "That divider set isn't here.")); return; }
  const needsFont = x ? x.s === "egyptian" : true;
  const draw = () => {
    if (x){ const back = el("a", "crumb", "← all dividers"); back.href = "#/dividers"; app.appendChild(back); }
    app.appendChild(el("h1", "pagetitle", x ? x.i + " " + x.n + " dividers" : "✦ Dividers"));
    const total = DIVIDER_SETS.reduce((n, y) => n + y.t.length, 0);
    app.appendChild(el("p", "pagesub", x ? x.d + ". Tap to copy, ♡ to save." : total + " text dividers for posts, bios and captions, plus a Divider Maker. Tap to copy, ♡ to save."));
    const bar = setBar(DIVIDER_SETS, "dividers", which); bar.classList.add("hiero"); app.appendChild(bar);
    if (x){ app.appendChild(savableGrid(x.t, "combo divider")); return; }
    app.appendChild(dividerMaker());
    DIVIDER_SETS.forEach(y => app.appendChild(sec(y.i + " " + y.n, y.t.length + " · " + y.d, savableGrid(y.t.slice(0, 8), "combo divider"), "#/dividers/" + y.s, "All " + y.t.length + " →")));
  };
  if (needsFont) withHieroFont(app, draw); else draw();
}
