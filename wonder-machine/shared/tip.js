/* ============================================================
   THE WONDER MACHINE · TAP TIPS                    shared/tip.js
   A small bubble beside the star or flower that was tapped, so the
   answer shows up where the eye already is. The caption under the
   artwork still says the same words for screen readers.
   ============================================================ */
const CSS = `.wm-tip-host{position:relative}
.wm-tip{position:absolute;z-index:4;left:0;top:0;max-width:min(320px,86%);padding:10px 14px;border-radius:14px;pointer-events:none;
  background:rgba(4,5,9,.94);border:1px solid rgba(143,233,255,.55);box-shadow:0 10px 30px rgba(0,0,0,.55),0 0 18px rgba(143,233,255,.25);
  font:400 14px/1.45 'Space Grotesk',system-ui,sans-serif;color:#f4eefb;opacity:0;transform:translateY(4px);transition:opacity .18s,transform .18s}
.wm-tip b{display:block;font:700 16px/1.25 Unbounded,system-ui,sans-serif;color:#8fe9ff;margin-bottom:2px}
.wm-tip.is-on{opacity:1;transform:none}
@media (prefers-reduced-motion:reduce){.wm-tip{transition:none}}`;

function ensureStyle() {
  if (document.getElementById('wm-tip-style')) return;
  const s = document.createElement('style'); s.id = 'wm-tip-style'; s.textContent = CSS; document.head.append(s);
}

/** Show a bubble inside `host` next to `target`. title is bold, text is the detail. */
export function showTip(host, target, title, text) {
  ensureStyle();
  host.classList.add('wm-tip-host');
  let tip = host.querySelector(':scope > .wm-tip');
  if (!tip) { tip = document.createElement('div'); tip.className = 'wm-tip'; tip.setAttribute('aria-hidden', 'true'); host.append(tip); }
  const b = document.createElement('b'); b.textContent = title;
  tip.replaceChildren(b, document.createTextNode(text));
  const H = host.getBoundingClientRect(), T = target.getBoundingClientRect();
  const tw = tip.offsetWidth, th = tip.offsetHeight, gap = 10;
  let x = T.left - H.left + T.width / 2 - tw / 2;
  x = Math.max(8, Math.min(H.width - tw - 8, x));
  let y = T.top - H.top - th - gap;                 // above the target if it fits
  if (y < 8) y = T.bottom - H.top + gap;            // otherwise below
  y = Math.max(8, Math.min(H.height - th - 8, y));
  tip.style.left = Math.round(x) + 'px'; tip.style.top = Math.round(y) + 'px';
  tip.classList.add('is-on');
}

export function hideTip(host) {
  const tip = host && host.querySelector(':scope > .wm-tip');
  if (tip) tip.classList.remove('is-on');
}

/** Hide on Escape or a tap outside the marks. */
export function bindTipDismiss(host, markSelector) {
  if (host.dataset.tipBound) return;
  host.dataset.tipBound = '1';
  document.addEventListener('keydown', e => { if (e.key === 'Escape') hideTip(host); });
  document.addEventListener('pointerdown', e => { if (!e.target.closest || !e.target.closest(markSelector)) hideTip(host); });
}
