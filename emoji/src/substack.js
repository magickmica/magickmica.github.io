/* Substack category: script letters, writing, journals, reading, podcasting, newsletter bits */
const _cp = n => String.fromCodePoint(n);
function _math(U, L, D, ex){ ex = ex || {}; return ch => {
  if (ex[ch]) return ex[ch];
  const c = ch.charCodeAt(0);
  if (c >= 65 && c <= 90 && U != null) return _cp(U + c - 65);
  if (c >= 97 && c <= 122 && L != null) return _cp(L + c - 97);
  if (c >= 48 && c <= 57 && D != null) return _cp(D + c - 48);
  return ch; }; }
const _small = "ᴀʙᴄᴅᴇꜰɢʜɪᴊᴋʟᴍɴᴏᴘǫʀꜱᴛᴜᴠᴡxʏᴢ";
const _up = base => ch => { const u = ch.toUpperCase().charCodeAt(0); return u >= 65 && u <= 90 ? _cp(base + u - 65) : ch; };
const SCRIPT_STYLES = [
 {n:"Bold Script", f:_math(0x1D4D0,0x1D4EA)},
 {n:"Script", f:_math(0x1D49C,0x1D4B6,null,{B:"ℬ",E:"ℰ",F:"ℱ",H:"ℋ",I:"ℐ",L:"ℒ",M:"ℳ",R:"ℛ",e:"ℯ",g:"ℊ",o:"ℴ"})},
 {n:"Gothic", f:_math(0x1D504,0x1D51E,null,{C:"ℭ",H:"ℌ",I:"ℑ",R:"ℜ",Z:"ℨ"})},
 {n:"Bold Gothic", f:_math(0x1D56C,0x1D586)},
 {n:"Bold", f:_math(0x1D400,0x1D41A,0x1D7CE)},
 {n:"Italic", f:_math(0x1D434,0x1D44E,null,{h:"ℎ"})},
 {n:"Bold Italic", f:_math(0x1D468,0x1D482)},
 {n:"Sans Bold", f:_math(0x1D5D4,0x1D5EE,0x1D7EC)},
 {n:"Sans Italic", f:_math(0x1D608,0x1D622)},
 {n:"Typewriter", f:_math(0x1D670,0x1D68A,0x1D7F6)},
 {n:"Outline", f:_math(0x1D538,0x1D552,0x1D7D8,{C:"ℂ",H:"ℍ",N:"ℕ",P:"ℙ",Q:"ℚ",R:"ℝ",Z:"ℤ"})},
 {n:"Small Caps", f:ch => { const u = ch.toUpperCase().charCodeAt(0); return u >= 65 && u <= 90 ? _small[u-65] : ch; }},
 {n:"Bubble", f:_math(0x24B6,0x24D0)},
 {n:"Dark Bubble", f:_up(0x1F150)},
 {n:"Squares", f:_up(0x1F130)},
 {n:"Wide", f:_math(0xFF21,0xFF41,0xFF10)},
 {n:"Struck", f:ch => /\s/.test(ch) ? ch : ch + "̶"},
 {n:"Underline", f:ch => ch + "̲"},
 {n:"Sparkle", f:ch => /\s/.test(ch) ? " " : ch + "⋆"}
];
const scriptText = (s, st) => Array.from(s).map(st.f).join("");

const SUB_SETS = [
 {s:"script", n:"Script letters", i:"𝒜", d:"fancy letters for titles, names and headers"},
 {s:"writing", n:"Writing", i:"✍️", d:"drafts, posts, pens and ideas", e:"✍️ 🖋️ ✒️ 📝 🖊️ ✏️ 📜 💭 🗒️ 📃 📄 ⌨️ 💻 💡 🪶 📎 🧠 🗯️",
  t:["✍️ new post","🖋️ ⋆ ⋆ ⋆","📝 drafts ✨","✒️ — ⋆ — ✒️","💭 ✍️ 📝","🪶 ⋆˚࿔","⌨️ ☕ ✨","📜 ✒️ ⋆˚","✍︎ ⋆｡°✩","✎﹏ notes","💡 idea:","📝 ⋆ writing in progress ⋆","🖋️ words by me","✍️ 1,000 words today","🗒️ ⋆˚✿˖° first draft","✏️ ⋆ edit ⋆ ✂️","☕ + ✍️ = ✨","💭 thinking out loud","✍️ ⋆ morning pages ⋆","📝 notes to self","🖋️ ⋆ essay ⋆","💡 shower thoughts"]},
 {s:"journals", n:"Journals", i:"📓", d:"diaries, planners and cute notes", e:"📓 📔 📒 📕 📗 📘 📙 🗓️ 📅 📆 🖍️ ✂️ 📎 📌 🏷️ 🎀 🌸 🧷 🗂️",
  t:["📓 dear diary ⋆˚","📔 🌸 ✍️","🗓️ ⋆ today ⋆","📒 ꒰ა ♡ ໒꒱","✂️ 📎 🎀","☕ 📓 🕯️","⋆˚✿˖° journal °˖✿˚⋆","📌 to-do: ☐ ☐ ☑","☐ ","☑ ","☒ ","✓ done","🎀 ୨୧ 📔 ୨୧ 🎀","🌙 ⋆ night pages ⋆ 📓","🗓️ week in review","📅 ⋆ monthly reset ⋆","🖍️ doodles & notes","🌱 gratitude list:","♡ three good things ♡","📓 mood: 😊","📔 ⋆ goals for the week ⋆","✂️ scrapbook page","🌸 self-care check-in"]},
 {s:"reading", n:"Reading", i:"📚", d:"books, book clubs and ratings", e:"📚 📖 🔖 📕 📗 📘 📙 🤓 👓 ☕ 🕯️ 🛋️ 🌙 🏛️ 📰 🗞️",
  t:["📚 currently reading","📖 ☕ 🕯️","🔖 ⋆ chapter one","🤓📚","★★★★★","★★★★☆","★★★☆☆","⭐⭐⭐⭐⭐","📖 ⋆｡°✩ book club ✩°｡⋆","🌙 📖 💤","📚 TBR pile","🔖 ⋆ quote of the day ⋆","❝ ❞","“ … ”","📕 → 📗 → 📘","🛋️ 📖 ☕ cozy read","📚 ⋆ what I read this month ⋆","👓 ⋆˚ reading list","📚 ⋆ book haul ⋆","🔖 DNF 🙅","📖 reread worthy 💖","🌟 favorite of the year"]},
 {s:"podcasting", n:"Podcasting", i:"🎙️", d:"episodes, live shows and listening", e:"🎙️ 🎧 🎤 📻 🔊 🔴 ▶️ ⏯️ ⏸️ ⏭️ 📡 🎚️ 🎛️ 🗣️ 💬 📢 🎵 🎶",
  t:["🎙️ new episode","🔴 LIVE","🎧 ⋆ now playing ⋆","▶︎ •၊၊||၊|။||||။၊|•","🎙️ ⋆ on air ⋆ 📡","🗣️💬","🎧 ● REC","📻 ⋆˚ listen now","🔊 ▂▃▅▆▇","⏮ ⏯ ⏭","🎙️ EP. 01","🎧 ⋆ out now on all platforms ⋆","🔴 going live in 10 min","🗣️ guest episode ✨","🎙️ ⋆｡°✩ the pod ✩°｡⋆","▶ PLAY","ılıll|̲̅̅●̲̅̅|̲̅̅=̲̅̅|̲̅̅●̲̅̅|llılı","🎶 ⋆ intro music ⋆","🎙️ ⋆ ask me anything ⋆","🎧 listen on the go","📻 bonus episode"]},
 {s:"video", n:"Video & TV", i:"📺", d:"for MagickMica TV: episodes, streams and premieres", e:"📺 🎬 🎥 📼 🍿 📹 🎞️ 📡 🔴 ▶️ ⏯️ 🛋️ 🌟",
  t:["📺 now streaming","🎬 new video","🔴 LIVE now","📼 ⋆ rewind ⋆","🍿 watch party","📺 ⋆˚࿔ on air","🎥 behind the scenes","⏯️ part 2","🆕 new episode","▶ PLAY ⋆｡°✩","📡 ⋆ tune in ⋆","🎞️ ⋆ director's cut ⋆","🍿🎬✨","📺 channel surfing","⏰ premieres tonight","🎬 ⋆ trailer ⋆ 🎬"]},
 {s:"art", n:"Art & creative", i:"🎨", d:"for MagickMica Art: drops, process and downloads", e:"🎨 🖌️ 🖼️ 🖍️ ✏️ 📐 🧵 🪡 📷 🌈 🪄 💾 ✂️ 🧶",
  t:["🎨 new art drop","🖌️ work in progress","✨ process post","🖼️ ⋆ gallery ⋆","🪄 made with magic","🌈 color study","📸 behind the scenes","🧵 how I made it","💾 free download","🖍️ sketchbook","🎨 ⋆｡°✩ art of the day ✩°｡⋆","🖼️ prints available","🪄 before → after ✨","🧶 craft corner","🎨🖌️✨","💎 limited edition"]},
 {s:"newsletter", n:"Newsletter bits", i:"💌", d:"headers, calls to action and sign-offs", e:"💌 📬 📩 📨 ✉️ 📰 🗞️ 📣 🔗 🆕 🔒 🎁 🔁 ❤️ 💬",
  t:["💌 subscribe","✨ new post ✨","📬 in your inbox","xoxo ♡","— with love, ✍️","P.S. 💭","💬 leave a comment","❤️ like · 🔁 restack","🔁 restack","📣 announcement","🆓 free post","🔒 for paid subscribers","🎁 gift a subscription","🔗 link below ↓","👇 read more","📰 this week:","⋆｡°✩ thank you for reading ✩°｡⋆","🙏 thanks for being here","💌 see you next week","🗓️ ⋆ weekly digest ⋆","🌟 subscriber of the week","📌 pinned"]},
 {s:"titles", n:"Post titles", i:"🏷️", d:"title frames: swap in your own title",
  t:["⋆｡°✩ Your Title ✩°｡⋆","✨ Your Title ✨","🔮 Your Title 🔮","˚₊‧꒰ა Your Title ໒꒱ ‧₊˚","【 Your Title 】","✦ Your Title ✦","☾ Your Title ☽","🌙 Your Title ⋆˚࿔","📺 Your Title ⋆ ep. 1","🎨 Your Title (new art)","𓆩♡𓆪 Your Title","⊹ ࣪ ˖ Your Title ˖ ࣪ ⊹","Your Title 🪄✨","No. 01 ✦ Your Title","Your Title ⋆ part one","💌 Dear reader: Your Title"]},
 {s:"sections", n:"Section labels", i:"📌", d:"little headers inside a post",
  t:["📌 Quick note","💡 Tip","📣 Announcement","🗓️ This week","🔗 Links I loved","📚 What I'm reading","🎧 What I'm listening to","📸 Photo dump","💭 Thoughts","✅ To-do","⭐ Highlights","🎁 Freebie","🔒 Behind the paywall","❓ Q&A","🧵 Thread","⏰ Reminder","🛍️ Shop update","🌙 Before you go"]},
 {s:"notes", n:"Notes & restacks", i:"🔁", d:"quick replies for Substack Notes",
  t:["this!! 🔥","saving this 🔖","restacking ✨","👏👏👏","so good 😭","needed this today 🫶","obsessed 💖","the way this made me feel 🥹","bookmarking 📌","yes yes yes 🙌","can't stop thinking about this 💭","welcome to Substack! 💌","congrats!! 🥳","sending love 🤍","new here 👋✨","gm ☀️","gn 🌙✨","following ⋆｡°✩"]},
 {s:"xoxo", n:"XOXO & kisses", i:"💋", d:"xoxo in lookalike letters, kisses and hearts",
  t:["ﾒ૦ﾒ૦💋","ﾒ૦ﾒ૦","ﾒ𝟶ﾒ𝟶","༝༚༝༚","𝚡𝚘𝚡𝚘","𝔁𝓸𝔁𝓸","𝒙𝒐𝒙𝒐","𝑿𝑶𝑿𝑶","𝐱𝐨𝐱𝐨","𝕩𝕠𝕩𝕠","𝔵𝔬𝔵𝔬","ⓧⓞⓧⓞ","ˣᵒˣᵒ","✗♡✗♡","✘♡✘♡","×○×○","ㄨㄖㄨㄖ","乂ㄖ乂ㄖ","ﾒ૦ﾒ૦ ♡","ﾒ૦ﾒ૦ ⋆.˚✮","⋆.˚✮ ﾒ𝟶ﾒ𝟶 ✮˚.⋆","˖⁺‧₊˚ ﾒ૦ﾒ૦ ˚₊‧⁺˖","♡ 𝔁𝓸𝔁𝓸 ♡","⊹₊⟡⋆ 𝒙𝒐𝒙𝒐 ♡","𝔁𝓸𝔁𝓸 💋","𝚡𝚘𝚡𝚘!","xoxo 💋","xoxo ♡","XOXO 💋💋","𝒙𝒐𝒙𝒐 𝒃𝒂𝒃𝒚 💋","ﾒ૦ﾒ૦ 🫶","ﾒ૦ﾒ૦ ✨","💋","💋💋💋","😘","😚","😙","😗","💋♡💋","♡","❤︎","𐙚","<3","<𝟑","♡ ⋆ ♡ ⋆ ♡","˚ʚ♡ɞ˚","𓆩♡𓆪","────୨ৎ────","💌 ﾒ૦ﾒ૦","ﾒ૦ﾒ૦, see you soon 💋"]},
 {s:"signoffs", n:"Sign-offs", i:"🪄", d:"ways to end your post",
  t:["ﾒ૦ﾒ૦💋","with love & magic 🪄","until next time ⋆｡°✩","stay magical 🔮","see you in your inbox 💌","keep shining 🌟","love always ♡","talk soon 🫶","sending stardust ✨🌙","be kind, make art 🎨","thanks for being here 🙏","catch you on the next one 📺","with sparkle 💎"]},
 {s:"lists", n:"Lists & numbers", i:"🔢", d:"numbers and bullets for list posts",
  t:["1️⃣ 2️⃣ 3️⃣ 4️⃣ 5️⃣","6️⃣ 7️⃣ 8️⃣ 9️⃣ 🔟","① ② ③ ④ ⑤","⑥ ⑦ ⑧ ⑨ ⑩","❶ ❷ ❸ ❹ ❺","𝟭. 𝟮. 𝟯.","☐ ☐ ☐","☑ ","✓ ","→ ","✦ ","♡ ","⭐ ","🔹 ","🔸 ","▸ ","◆ ","⤷ "]},
 {s:"quotes", n:"Quote frames", i:"❝", d:"frames for quotes and pull-quotes",
  t:["❝ … ❞","“ … ”","『 … 』","「 … 」","⟪ … ⟫","〝 … 〞","✧ “ … ” ✧","💬 “ … ”","— quote of the week —","❝ ✨ … ✨ ❞","📖 “ … ” — book title","⋆｡°✩ “ … ” ✩°｡⋆"]},
 {s:"seasonal", n:"Seasonal posts", i:"🍂", d:"for holidays and seasons",
  t:["🍂 autumn notes","🦃 grateful for you","❄️ winter edition","🎄 holiday gift guide","🎁 12 days of magic","🥂 year in review","🎆 new year, new posts","💘 a valentine's letter","🍀 lucky links","🌷 spring reset","☀️ summer reading list","🎃 spooky season","🍁 cozy season","⛄ ⋆｡˚ snow day ˚｡⋆","🕯️ winter solstice","🌙 end of year wishes"]},
 {s:"dividers", n:"Post dividers", i:"✦", d:"section breaks for your posts",
  t:["⋆｡ﾟ☁︎｡⋆｡ ﾟ☾ ﾟ｡⋆","━━━━━━ ⊱✿⊰ ━━━━━━","✦•┈๑⋅⋯ ⋯⋅๑┈•✦","──── ୨୧ ────","✧ ═════ •❁• ═════ ✧","⋆ ˚｡⋆୨୧˚ ˚୨୧⋆｡˚ ⋆","* ⋆ ✧ ⋆ *","⊱ ────── {.⋅ ✯ ⋅.} ────── ⊰","· · ─────── ·𖥸· ─────── · ·","❦ ❦ ❦","§ § §","✻ ✻ ✻","〰️〰️〰️〰️〰️","┈┈┈┈┈┈┈┈┈┈","⁂","~ ✍️ ~","📖 ━━━━ 📖","🎙️ ━━━━ 🎧"]}
];

function pageSubstack(app, which){
  const x = which ? SUB_SETS.find(y => y.s === which) : null;
  if (which && !x){ app.appendChild(el("p", "empty", "That Substack set isn't here.")); return; }
  if (x){ const back = el("a", "crumb", "← all Substack"); back.href = "#/substack"; app.appendChild(back); }
  app.appendChild(el("h1", "pagetitle", x ? x.i + " " + x.n : "📰 Substack"));
  app.appendChild(el("p", "pagesub", x ? "For your Substack: " + x.d + ". Tap to copy." : "Emojis, symbols and fancy letters for writers, journalers, readers and podcasters. Tap anything to copy it."));
  app.appendChild(setBar(SUB_SETS, "substack", which));
  const show = y => {
    if (y.s === "script") return scriptBlock(!!x);
    const box = el("div");
    if (y.t) box.appendChild(savableGrid(x ? y.t : y.t.slice(0, 8), "combo phrase"));
    if (y.e){ const list = [...new Set(y.e.split(" ").map(c => BYCHAR[bare(c)]).filter(Boolean))]; const g = grid(list, !!x); g.style.marginTop = "8px"; box.appendChild(g); }
    return box;
  };
  if (x){ if (x.s === "xoxo") app.appendChild(xoxoMixer()); app.appendChild(show(x));
    if (x.s === "dividers"){ const more = el("a", "btn", "〰 See all 200+ dividers and the Divider Maker →"); more.href = "#/dividers"; more.style.marginTop = "16px"; app.appendChild(more); }
    return; }
  SUB_SETS.forEach(y => app.appendChild(sec(y.i + " " + y.n, y.d, show(y), "#/substack/" + y.s, "Open →")));
}
let scriptInput = "Magick Mica";
function scriptBlock(full){
  const box = el("div", "card");
  box.appendChild(el("div", "pagesub", "Type your title or name, then tap a style to copy it:"));
  const inp = el("input"); inp.type = "search"; inp.value = scriptInput; inp.style.width = "100%"; inp.setAttribute("aria-label", "Text to turn into script letters"); box.appendChild(inp);
  const g = el("div", "grid combo script"); g.style.marginTop = "12px"; box.appendChild(g);
  const alpha = el("div"); box.appendChild(alpha);
  const draw = () => { scriptInput = inp.value; g.innerHTML = ""; const raw = inp.value || "Magick Mica";
    (full ? SCRIPT_STYLES : SCRIPT_STYLES.slice(0, 8)).forEach(st => { g.appendChild(savableTile(scriptText(raw, st), st.n)); }); };
  inp.addEventListener("input", draw); draw();
  const more = el("a", "chip", "𝒜 More styles in Fancy Text →"); more.href = "#/letters"; more.style.marginTop = "12px"; box.appendChild(more);
  if (full){
    alpha.appendChild(el("div", "pagesub", "Script alphabets (tap a letter to copy it):")).style.marginTop = "18px";
    SCRIPT_STYLES.slice(0, 4).forEach(st => { alpha.appendChild(el("div", "lbl2", st.n));
      alpha.appendChild(textGrid([..."ABCDEFGHIJKLMNOPQRSTUVWXYZ"].map(st.f), "sym"));
      alpha.appendChild(textGrid([..."abcdefghijklmnopqrstuvwxyz"].map(st.f), "sym")); });
  }
  return box;
}


/* Make your own XOXO: pick an X, an O and an extra, get a copyable sign-off. */
const XO_X = ["x","ﾒ","✗","✘","×","𝚡","𝔁","𝒙","𝑿","𝐱","𝕩","𝔵","ⓧ","ˣ","ㄨ","乂"];
const XO_O = ["o","૦","𝟶","♡","○","𝚘","𝓸","𝒐","𝑶","𝐨","𝕠","𝔬","ⓞ","ᵒ","ㄖ","❤︎"];
const XO_EXTRA = ["","💋","♡","✨","🫶","⋆.˚✮","˖⁺‧₊˚♡","💌","🌙","🦋"];
let xoPick = {x:"ﾒ", o:"૦", e:"💋", twice:true};
function xoxoMixer(){
  const card = el("div", "card xo-card");
  card.appendChild(el("div", "lbl2", "💋 Make your own XOXO"));
  const pv = el("div", "xo-preview"); pv.setAttribute("aria-live", "polite");
  const text = () => { const pair = xoPick.x + xoPick.o; return (xoPick.twice ? pair + pair : pair) + xoPick.e; };   // joined like ﾒ૦ﾒ૦💋
  const row = (label, list, key) => { const w = el("div", "xo-row"); w.appendChild(el("span", "xo-lab", label));
    const g = el("div", "xo-opts"); w.appendChild(g);
    const draw = () => { g.innerHTML = ""; list.forEach(v => { const b = el("button", "kw" + (xoPick[key] === v ? " on" : ""), v || "none"); b.type = "button";
      b.setAttribute("aria-pressed", xoPick[key] === v); b.setAttribute("aria-label", label + ": " + (v || "none"));
      b.addEventListener("click", () => { xoPick[key] = v; draw(); update(); }); g.appendChild(b); }); };
    draw(); return w; };
  card.append(row("X", XO_X, "x"), row("O", XO_O, "o"), row("Extra", XO_EXTRA, "e"));
  const tw = el("label", "pagesub xo-twice"); const cb = el("input"); cb.type = "checkbox"; cb.checked = xoPick.twice;
  cb.addEventListener("change", () => { xoPick.twice = cb.checked; update(); }); tw.append(cb, document.createTextNode(" Twice (xoxo instead of xo)")); card.appendChild(tw);
  card.appendChild(pv);
  const btns = el("div", "btns"); const bc = el("button", "btn", "📋 Copy"); bc.type = "button"; const bs = el("button", "btn ghost", "♡ Save"); bs.type = "button";
  const bm = el("button", "btn ghost", "🎲 Surprise me"); bm.type = "button"; btns.append(bc, bs, bm); card.appendChild(btns);
  const update = () => { pv.textContent = text(); };
  bc.addEventListener("click", () => copyEmoji(null, text(), pv));
  bs.addEventListener("click", () => { const t = text(); if (!isSaved(t)) toggleSaved(t); else toast("Already in your Favorites ♥"); });
  bm.addEventListener("click", () => { const r = a => a[Math.floor(Math.random() * a.length)];
    xoPick = {x:r(XO_X), o:r(XO_O), e:r(XO_EXTRA.filter(Boolean)), twice:xoPick.twice}; card.replaceWith(xoxoMixer()); });
  update(); return card;
}
