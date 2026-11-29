/* From the Magick Mica Emoji Universe: Egyptian page, A–Z Letters, saving any combo,
   plus the Bookmark button. Uses shared helpers from app.js. */

/* ---------- Saved combos & text (lives on the Favorites page) ---------- */
let savedText = strList(store.get("sme-saved", []));
const isSaved = t => savedText.includes(t);
function toggleSaved(t){
  if (isSaved(t)){ savedText = savedText.filter(x => x !== t); toast("Removed from Favorites"); }
  else { savedText = [t, ...savedText].slice(0, 300); toast("Saved ♡ " + t + "  (see Favorites)"); }
  store.set("sme-saved", savedText);
  return isSaved(t);
}
/* a copyable text tile with a small ♡ save button in its corner */
function savableTile(t, label){
  const w = el("div", "tw");
  const b = textTile(t); if (label){ b.appendChild(el("small", "lbl", label)); }
  const h = el("button", "sv" + (isSaved(t) ? " on" : ""), isSaved(t) ? "♥" : "♡"); h.type = "button";
  const lab = () => (isSaved(t) ? "Remove from favorites: " : "Save to favorites: ") + t;
  h.setAttribute("aria-label", lab()); h.title = isSaved(t) ? "Saved" : "Save to Favorites";
  h.addEventListener("click", e => { e.stopPropagation(); const on = toggleSaved(t); h.classList.toggle("on", on); h.textContent = on ? "♥" : "♡"; h.setAttribute("aria-label", lab()); h.title = on ? "Saved" : "Save to Favorites"; });
  w.append(b, h); return w;
}
function savableGrid(list, cls){ const g = el("div", "grid " + (cls || "combo")); list.forEach(t => g.appendChild(savableTile(t))); return g; }

/* ---------- Egyptian ---------- */
/* Draw hieroglyphs only once the bundled font is ready; otherwise some browsers keep showing boxes. */
const HIERO_RE = /[\u{13000}-\u{1343F}]/u;
let hieroReady = false;
function withHieroFont(app, draw){
  if (hieroReady || !document.fonts || !document.fonts.load){ draw(); return; }
  const where = location.hash;
  app.appendChild(el("p", "empty", "𓂀 Loading hieroglyphs…"));
  const go = () => { if (hieroReady) return; hieroReady = true; if (location.hash === where){ app.innerHTML = ""; draw(); } };
  document.fonts.load('24px "MM Hieroglyphs"', "\u{13080}").then(go, go);
  setTimeout(go, 2500);
}
function pageEgyptian(app, which){ withHieroFont(app, () => drawEgyptian(app, which)); }
function drawEgyptian(app, which){
  const x = which ? EGYPT_SETS.find(y => y.s === which) : null;
  if (which && !x){ app.appendChild(el("p", "empty", "That Egyptian set isn't here.")); return; }
  if (x){ const back = el("a", "crumb", "← all Egyptian"); back.href = "#/egyptian"; app.appendChild(back); }
  app.appendChild(el("h1", "pagetitle hiero", x ? x.i + " " + x.n : "𓂀 Egyptian"));
  app.appendChild(el("p", "pagesub", x ? x.d + ". Tap to copy, ♡ to save." : "Hieroglyph combos and all 1,071 Egyptian hieroglyphs. Tap to copy, ♡ to save."));
  const bar = setBar([...EGYPT_SETS, {s:"hieroglyphs", n:"All 1,071 hieroglyphs", i:"📜"}], "egyptian", which);
  bar.classList.add("hiero"); app.appendChild(bar);
  if (x){ app.appendChild(savableGrid(x.t, "combo hiero")); return; }
  EGYPT_SETS.forEach(y => app.appendChild(sec(y.i + " " + y.n, y.t.length + " combos · " + y.d, savableGrid(y.t.slice(0, 18), "combo hiero"), "#/egyptian/" + y.s, "All " + y.t.length + " →")));
  const s = sec("📜 All 1,071 hieroglyphs", "every Egyptian hieroglyph in Unicode", null, "#/egyptian/hieroglyphs", "Open →");
  const list = []; for (let c = HIEROGLYPH_FIRST; c < HIEROGLYPH_FIRST + 60; c++) list.push(String.fromCodePoint(c));
  s.appendChild(textGrid(list, "sym hiero")); app.appendChild(s);
  app.appendChild(el("p", "pagesub", "Hieroglyphs show on this page everywhere. Once pasted elsewhere they use your reader's fonts: most newer phones and computers show them, some older ones show boxes."));
}
function pageHieroglyphs(app){ withHieroFont(app, () => drawHieroglyphs(app)); }
function drawHieroglyphs(app){
  const back = el("a", "crumb", "← all Egyptian"); back.href = "#/egyptian"; app.appendChild(back);
  app.appendChild(el("h1", "pagetitle hiero", "📜 All Egyptian hieroglyphs"));
  app.appendChild(el("p", "pagesub", "1,071 symbols. Hover to see each one's code, tap to copy."));
  const g = el("div", "grid sym hiero");
  for (let c = HIEROGLYPH_FIRST; c <= HIEROGLYPH_LAST; c++){
    const t = String.fromCodePoint(c); const b = textTile(t); const code = "U+" + c.toString(16).toUpperCase();
    b.title = "Copy hieroglyph " + code; b.setAttribute("aria-label", "Copy Egyptian hieroglyph " + code); g.appendChild(b);
  }
  app.appendChild(g);
}

/* ---------- A–Z Letters ---------- */
const LETTER_STYLES = [...SCRIPT_STYLES.slice(0, 16), {n:"Glitch", f:ch => /\s/.test(ch) ? ch : ch + "̴"}, ...SCRIPT_STYLES.slice(16)];
const AZ_EMOJI = {A:"👽",B:"🦋",C:"🏰",D:"💎",E:"👁️",F:"🔥",G:"👾",H:"🔮",I:"🍦",J:"🪼",K:"🗝️",L:"💡",M:"🌙",N:"🌌",O:"🪐",P:"💊",Q:"👑",R:"🌹",S:"❄️",T:"📺",U:"🦄",V:"📼",W:"🪄",X:"❌",Y:"💛",Z:"⚡"};
let azStyle = store.get("sme-az-style", 0); if (!(Number.isInteger(azStyle) && azStyle >= 0 && azStyle < LETTER_STYLES.length)) azStyle = 0;
let azText = "Magick Mica";
function pageLetters(app){
  app.appendChild(el("h1", "pagetitle", "𝒜 Fancy Text Generator"));
  app.appendChild(el("p", "pagesub", "Type anything and get it in 20 styles: 𝓼𝓬𝓻𝓲𝓹𝓽, 𝔤𝔬𝔱𝔥𝔦𝔠, ⓑⓤⓑⓑⓛⓔ, 𝕠𝕦𝕥𝕝𝕚𝕟𝕖, ꜱᴍᴀʟʟ ᴄᴀᴘꜱ and more. Tap a style to copy it."));
  const card = el("div", "card");
  card.appendChild(el("div", "lbl2", "✍️ Fancy letter typer"));
  const inp = el("input"); inp.type = "search"; inp.value = azText; inp.style.width = "100%"; inp.setAttribute("aria-label", "Text to turn into fancy letters"); card.appendChild(inp);
  const lab = el("label", "pagesub"); lab.style.display = "flex"; lab.style.gap = "8px"; lab.style.alignItems = "center"; lab.style.marginTop = "10px";
  const cb = el("input"); cb.type = "checkbox"; lab.append(cb, document.createTextNode("Add a sparkle frame ⋆｡°✩ … ✩°｡⋆")); card.appendChild(lab);
  const cg = el("div", "grid combo script"); cg.style.marginTop = "10px"; card.appendChild(cg); app.appendChild(card);
  app.appendChild(el("p", "pagesub fx-note", "Tip: these work best for names, titles and bios. Screen readers and search may not read fancy letters as normal words."));
  const drawConv = () => { azText = inp.value; cg.innerHTML = ""; const raw = inp.value || "Magick Mica";
    LETTER_STYLES.forEach(st => { let t = scriptText(raw, st); if (cb.checked) t = "⋆｡°✩ " + t + " ✩°｡⋆"; cg.appendChild(savableTile(t, st.n)); }); };
  inp.addEventListener("input", drawConv); cb.addEventListener("change", drawConv); drawConv();

  const s = el("section"); const sh = el("div", "sh"); sh.appendChild(el("h2", null, "🔠 Alphabet by style")); s.appendChild(sh);
  const nav = el("div", "azstyles"); s.appendChild(nav);
  const row = el("div", "btns"); row.style.marginTop = "10px"; const all = el("button", "btn ghost", "📋 Copy the whole A–Z"); all.type = "button"; row.appendChild(all); s.appendChild(row);
  const g = el("div"); s.appendChild(g);
  const s2 = el("section"); const sh2 = el("div", "sh"); sh2.appendChild(el("h2", null, "🪐 Emoji alphabet")); sh2.appendChild(el("span", "sub", "each letter with a Magick Mica emoji, in the style above")); s2.appendChild(sh2);
  const g2 = el("div"); s2.appendChild(g2);
  app.append(s, s2);
  const draw = () => {
    nav.innerHTML = ""; LETTER_STYLES.forEach((st, i) => { const b = el("button", "kw" + (i === azStyle ? " on" : ""), scriptText(st.n, st)); b.type = "button"; b.setAttribute("aria-label", st.n); b.setAttribute("aria-pressed", i === azStyle);
      b.addEventListener("click", () => { azStyle = i; store.set("sme-az-style", i); draw(); }); nav.appendChild(b); });
    const st = LETTER_STYLES[azStyle]; g.innerHTML = ""; g2.innerHTML = "";
    const up = [..."ABCDEFGHIJKLMNOPQRSTUVWXYZ"].map(st.f), lo = [..."abcdefghijklmnopqrstuvwxyz"].map(st.f);
    g.appendChild(textGrid(up, "sym")); if (lo.join("") !== up.join("")) { const gl = textGrid(lo, "sym"); gl.style.marginTop = "6px"; g.appendChild(gl); }
    const pairs = [..."ABCDEFGHIJKLMNOPQRSTUVWXYZ"].map(L => st.f(L) + " " + AZ_EMOJI[L]);
    g2.appendChild(textGrid(pairs, "combo azemo"));
  };
  all.addEventListener("click", () => copyEmoji(null, [..."ABCDEFGHIJKLMNOPQRSTUVWXYZ"].map(LETTER_STYLES[azStyle].f).join(" ")));
  draw();
}

/* ---------- Bookmark button ---------- */
function setupBookmark(){
  const btn = document.getElementById("bmBtn"), pop = document.getElementById("bmPop");
  if (!btn || !pop) return;
  const ua = navigator.userAgent || "";
  const isMac = /Mac|iPhone|iPad|iPod/.test(navigator.platform || ua);
  const touch = (navigator.maxTouchPoints || 0) > 0 && /Mobi|Android|iPhone|iPad|iPod/.test(ua);
  const ios = /iPhone|iPad|iPod/.test(ua) || (/Mac/.test(ua) && (navigator.maxTouchPoints || 0) > 1);
  const close = () => { pop.hidden = true; btn.setAttribute("aria-expanded", "false"); };
  function open(){
    pop.innerHTML = "";
    pop.appendChild(el("div", "bm-t", "✨ Keep the magic close ✨"));
    if (touch){
      pop.appendChild(el("p", null, ios ? "Tap the Share button ⬆︎ in Safari, then “Add Bookmark” or “Add to Home Screen”." : "Open your browser menu ⋮, then tap the ☆ star or “Add to Home screen”."));
    } else {
      const k = el("div", "bm-keys"); (isMac ? ["⌘", "D"] : ["Ctrl", "D"]).forEach((x, i) => { if (i) k.appendChild(el("span", "plus", "+")); k.appendChild(el("kbd", null, x)); });
      pop.appendChild(k);
      pop.appendChild(el("p", null, "Press these together to bookmark this page."));
    }
    const row = el("div", "bm-row");
    if (navigator.share){ const s = el("button", "btn", "📤 Share / save link"); s.type = "button"; s.addEventListener("click", () => { navigator.share({title: document.title, url: location.href.split("#")[0]}).catch(() => {}); }); row.appendChild(s); }
    const c = el("button", "btn ghost", "🔗 Copy link"); c.type = "button";
    c.addEventListener("click", async () => { const ok = await copyText(location.href.split("#")[0]); c.textContent = ok ? "✓ Link copied!" : "Couldn't copy"; });
    row.appendChild(c); pop.appendChild(row);
    pop.appendChild(el("p", "bm-note", "Browsers don't let websites add bookmarks for you, so this is the quickest way."));
    pop.hidden = false; btn.setAttribute("aria-expanded", "true");
  }
  btn.addEventListener("click", e => { e.stopPropagation(); pop.hidden ? open() : close(); });
  pop.addEventListener("click", e => e.stopPropagation());
  document.addEventListener("click", close);
  document.addEventListener("keydown", e => { if (e.key === "Escape" && !pop.hidden){ close(); btn.focus(); } });
  window.addEventListener("hashchange", close);
}
setupBookmark();

/* ---------- Emoji Box: build your own sequence ----------
   While the box is open, tapping any emoji (or combo) adds it to the box instead of copying.
   Visitors can also type or paste straight into it. Saved in this browser. */
let boxOpen = false;
function boxCatch(text, node){
  if (!boxOpen || !node) return false;
  const ta = document.getElementById("boxText"); if (!ta) return false;
  ta.value = ta.value + text; boxSave(); boxCount();
  node.classList.remove("flash"); void node.offsetWidth; node.classList.add("flash");
  return true;
}
function boxSave(){ const ta = document.getElementById("boxText"); if (ta) store.set("sme-box", ta.value.slice(0, 2000)); }
function boxCount(){
  const ta = document.getElementById("boxText"), n = document.getElementById("boxN"); if (!ta || !n) return;
  const parts = graphemes(ta.value).filter(g => g.trim()); n.textContent = parts.length ? String(parts.length) : ""; n.hidden = !parts.length;
}
function graphemes(s){
  try { return [...new Intl.Segmenter(undefined, {granularity: "grapheme"}).segment(s)].map(x => x.segment); }
  catch(e){ return Array.from(s); }
}
function setupBox(){
  const fab = el("button", "box-fab"); fab.type = "button"; fab.id = "boxFab"; fab.setAttribute("aria-expanded", "false"); fab.setAttribute("aria-controls", "boxPanel");
  fab.append(el("span", "box-fi", "🧺"), el("span", "box-fl", "Emoji Box"));
  const n = el("span", "box-n"); n.id = "boxN"; n.hidden = true; fab.appendChild(n);
  const p = el("section", "box-panel"); p.id = "boxPanel"; p.hidden = true; p.setAttribute("aria-label", "My Emoji Box");
  const head = el("div", "box-head"); head.appendChild(el("b", null, "🧺 My Emoji Box"));
  const x = el("button", "box-x", "✕"); x.type = "button"; x.setAttribute("aria-label", "Close the Emoji Box"); head.appendChild(x); p.appendChild(head);
  p.appendChild(el("p", "box-hint", "While this is open, tap any emoji to drop it in. You can type or paste here too."));
  const ta = el("textarea"); ta.id = "boxText"; ta.rows = 2; ta.setAttribute("aria-label", "Your emoji sequence"); ta.placeholder = "Tap emojis to build your mix ✨";
  ta.value = (() => { const v = store.get("sme-box", ""); return typeof v === "string" ? v : ""; })();
  p.appendChild(ta);
  const row = el("div", "box-row");
  const bCopy = el("button", "btn", "📋 Copy all"); bCopy.type = "button";
  const bSpace = el("button", "btn ghost", "␣ Space"); bSpace.type = "button";
  const bBack = el("button", "btn ghost", "⌫"); bBack.type = "button"; bBack.setAttribute("aria-label", "Delete the last emoji");
  const bSave = el("button", "btn ghost", "♡ Save"); bSave.type = "button";
  const bClear = el("button", "btn ghost", "Clear"); bClear.type = "button";
  row.append(bCopy, bSpace, bBack, bSave, bClear); p.appendChild(row);
  const status = el("p", "box-status"); status.setAttribute("role", "status"); status.setAttribute("aria-live", "polite"); p.appendChild(status);
  document.body.append(p, fab);

  const open = on => { boxOpen = on; p.hidden = !on; fab.setAttribute("aria-expanded", String(on)); document.body.classList.toggle("box-on", on); if (on){ status.textContent = ""; } };
  fab.addEventListener("click", () => open(!boxOpen));
  x.addEventListener("click", () => { open(false); fab.focus(); });
  ta.addEventListener("input", () => { boxSave(); boxCount(); });
  bSpace.addEventListener("click", () => { ta.value += " "; boxSave(); });
  bBack.addEventListener("click", () => { const g = graphemes(ta.value); g.pop(); while (g.length && g[g.length - 1] === " ") g.pop(); ta.value = g.join(""); boxSave(); boxCount(); });
  bCopy.addEventListener("click", async () => {
    const t = ta.value.trim(); if (!t){ status.textContent = "Your box is empty. Tap some emojis first!"; return; }
    const ok = await copyText(t);
    if (ok){ status.textContent = "Copied! " + t; bCopy.textContent = "✓ Copied!"; setTimeout(() => bCopy.textContent = "📋 Copy all", 1500); }
    else { ta.focus(); ta.select(); status.textContent = "Couldn't copy automatically. It's selected, so copy it yourself."; }
  });
  bSave.addEventListener("click", () => { const t = ta.value.trim(); if (!t){ status.textContent = "Nothing to save yet."; return; }
    if (isSaved(t)) status.textContent = "Already in your Favorites ♥"; else { toggleSaved(t); status.textContent = "Saved to Favorites ♥"; } });
  bClear.addEventListener("click", () => { if (!confirmClear(bClear, "Tap again to clear")) return; ta.value = ""; boxSave(); boxCount(); status.textContent = "Box cleared."; });
  document.addEventListener("keydown", e => { if (e.key === "Escape" && boxOpen && document.getElementById("bmPop").hidden){ open(false); fab.focus(); } });
  boxCount();
}
setupBox();


/* Home page: a mini fancy-text typer so people discover the effects */
function fancyTeaser(){
  const box = el("section", "fx-teaser"); box.setAttribute("aria-label", "Fancy Text");
  const head = el("div", "fx-head");
  head.append(el("b", null, "𝒜 Fancy Text"), el("span", null, "type anything, get 20 styles"));
  const go = el("a", null, "ALL 20 STYLES →"); go.href = "#/letters"; head.appendChild(go); box.appendChild(head);
  const inp = el("input"); inp.type = "search"; inp.value = azText; inp.placeholder = "Type your name or a title…"; inp.setAttribute("aria-label", "Type text to make it fancy"); box.appendChild(inp);
  const rows = el("div", "fx-rows"); box.appendChild(rows);
  const pick = ["Bold Script", "Gothic", "Bubble", "Outline", "Small Caps", "Sparkle"].map(n => LETTER_STYLES.find(s => s.n === n)).filter(Boolean);
  const draw = () => { azText = inp.value; rows.innerHTML = ""; const raw = inp.value || "Magick Mica";
    pick.forEach(st => { const t = scriptText(raw, st); const b = textTile(t); b.appendChild(el("small", null, st.n)); rows.appendChild(b); }); };
  inp.addEventListener("input", draw); draw();
  return box;
}

/* ---------- Install as an app ---------- */
function setupInstall(){
  const btn = document.getElementById("appBtn"), pop = document.getElementById("appPop");
  const standalone = () => { try { return matchMedia("(display-mode: standalone)").matches || navigator.standalone === true; } catch(e){ return false; } };
  const onSite = location.pathname.startsWith("/emoji/") && (location.protocol === "https:" || location.hostname === "localhost" || location.hostname === "127.0.0.1");
  if (onSite && "serviceWorker" in navigator){ navigator.serviceWorker.register("/emoji/sw.js", {scope: "/emoji/"}).catch(() => {}); }
  if (!btn || !pop || !onSite) return;   // only offer installing on the real site, not in copies of the page
  const ua = navigator.userAgent || "";
  const ios = /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && (navigator.maxTouchPoints || 0) > 1);
  const macSafari = !ios && /Macintosh/.test(ua) && /Safari/.test(ua) && !/Chrome|Chromium|Edg|Firefox/.test(ua);
  let deferred = null;
  const show = on => { btn.hidden = !on || standalone(); };
  const close = () => { pop.hidden = true; btn.setAttribute("aria-expanded", "false"); };
  const steps = lines => { pop.innerHTML = ""; pop.appendChild(el("div", "bm-t", "📲 Get the Magick Emoji app"));
    const ol = el("ol", "app-steps"); lines.forEach(l => ol.appendChild(el("li", null, l))); pop.appendChild(ol);
    pop.appendChild(el("p", "bm-note", "It opens full screen with the 🔮 icon and works offline. Free, no app store needed."));
    pop.hidden = false; btn.setAttribute("aria-expanded", "true"); };
  window.addEventListener("beforeinstallprompt", e => { e.preventDefault(); deferred = e; show(true); });
  window.addEventListener("appinstalled", () => { deferred = null; show(false); close(); toast("Installed! Find 🔮 Magick Emoji with your apps"); });
  if (ios) show(true);
  else if (macSafari) show(true);
  btn.addEventListener("click", async e => {
    e.stopPropagation();
    if (!pop.hidden){ close(); return; }
    if (deferred){ deferred.prompt(); const r = await deferred.userChoice.catch(() => null); deferred = null; if (!r || r.outcome !== "accepted") show(false); return; }
    if (ios) steps(["Tap the Share button ⬆︎ at the bottom of Safari.", "Scroll down and tap “Add to Home Screen”.", "Tap “Add”. 🔮 Magick Emoji is now on your home screen."]);
    else if (macSafari) steps(["In the menu bar, choose File ▸ Add to Dock.", "Click “Add”. 🔮 Magick Emoji opens like an app from your Dock."]);
  });
  pop.addEventListener("click", e => e.stopPropagation());
  document.addEventListener("click", close);
  document.addEventListener("keydown", e => { if (e.key === "Escape" && !pop.hidden){ close(); btn.focus(); } });
  window.addEventListener("hashchange", close);
  if (standalone()) document.body.classList.add("is-app");
}
setupInstall();
