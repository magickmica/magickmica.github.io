/* Cosmic Camera Rush: the scenes for COSMIC SCENE RUSH.
   Twelve original illustrations drawn on a canvas, each a function of time so they can move gently,
   plus five rare moments that can drift across any scene. Everything is drawn here: no images, no
   network, no camera. A snap redraws the exact same moment into its own canvas.
   MMRushScenes.list[i] = { id, name, prompt, draw(ctx, t) } on a 1200 x 900 stage. */
(function () {
'use strict';
var W = 1200, H = 900, TAU = Math.PI * 2;

/* ---------- helpers ---------- */
function rnd(seed) { var s = seed; return function () { s = (s * 9301 + 49297) % 233280; return s / 233280; }; }
function sky(c, stops) { var g = c.createLinearGradient(0, 0, 0, H); stops.forEach(function (s, i) { g.addColorStop(i / (stops.length - 1), s); }); c.fillStyle = g; c.fillRect(0, 0, W, H); }
function blob(c, x, y, r, col) { var g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, col); g.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2); }
function stars(c, seed, n, t, area) {
  var R = rnd(seed), h = area || H;
  for (var i = 0; i < n; i++) {
    var x = R() * W, y = R() * h, s = 1 + R() * 2.6, ph = R() * TAU;
    c.globalAlpha = .35 + .65 * (.5 + .5 * Math.sin(t * (1 + R() * 2) + ph));
    c.fillStyle = '#fff'; c.fillRect(x, y, s, s);
  }
  c.globalAlpha = 1;
}
function sparkle(c, x, y, r, col) {
  c.save(); c.fillStyle = col; c.beginPath();
  for (var i = 0; i < 8; i++) { var a = i * Math.PI / 4, rr = i % 2 ? r * .3 : r; c.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); }
  c.closePath(); c.fill(); c.restore();
}
function ball(c, x, y, r, inner, outer) { var g = c.createRadialGradient(x - r * .35, y - r * .35, r * .05, x, y, r); g.addColorStop(0, inner); g.addColorStop(1, outer); c.fillStyle = g; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); }
function rr(c, x, y, w, h, r) { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }
function cloud(c, x, y, s, col) { c.fillStyle = col; [[0, 0, 1], [-.9, .2, .7], [.9, .25, .75], [-.4, -.35, .7], [.45, -.3, .65]].forEach(function (p) { c.beginPath(); c.arc(x + p[0] * s, y + p[1] * s, p[2] * s, 0, TAU); c.fill(); }); }
function ghostCat(c, x, y, s, t, alpha) {
  c.save(); c.translate(x, y); c.scale(s, s); c.globalAlpha = alpha == null ? .82 : alpha;
  var g = c.createLinearGradient(0, -120, 0, 170); g.addColorStop(0, '#f4ecff'); g.addColorStop(1, 'rgba(200,180,255,.35)');
  c.fillStyle = g; c.shadowColor = 'rgba(213,194,255,.9)'; c.shadowBlur = 40;
  c.beginPath(); c.moveTo(-70, -60);
  c.lineTo(-78, -128); c.lineTo(-32, -92); c.quadraticCurveTo(0, -102, 32, -92); c.lineTo(78, -128); c.lineTo(70, -60);
  c.quadraticCurveTo(92, 40, 74, 120);
  for (var k = 0; k <= 6; k++) { var px = 74 - k * 148 / 6, py = 130 + Math.sin(t * 4 + k) * 10 + (k % 2 ? 18 : 0); c.lineTo(px, py); }
  c.quadraticCurveTo(-92, 40, -70, -60); c.closePath(); c.fill(); c.shadowBlur = 0;
  c.strokeStyle = 'rgba(244,236,255,.8)'; c.lineWidth = 14; c.lineCap = 'round'; c.beginPath(); c.moveTo(70, 80); c.bezierCurveTo(150, 60 + Math.sin(t * 2) * 20, 140, -10, 110, -20); c.stroke();
  c.globalAlpha = 1; c.strokeStyle = '#4a3a7a'; c.lineWidth = 6;
  c.beginPath(); c.arc(-30, -40, 12, Math.PI * 1.1, Math.PI * 1.9); c.stroke(); c.beginPath(); c.arc(30, -40, 12, Math.PI * 1.1, Math.PI * 1.9); c.stroke();
  c.beginPath(); c.moveTo(-8, -18); c.quadraticCurveTo(0, -10, 8, -18); c.stroke();
  c.fillStyle = 'rgba(255,154,208,.6)'; c.beginPath(); c.arc(-52, -22, 12, 0, TAU); c.arc(52, -22, 12, 0, TAU); c.fill();
  c.restore();
}
function swirl(c, x, y, r, t, cols) {
  for (var k = 0; k < 6; k++) {
    c.strokeStyle = cols[k % cols.length]; c.lineWidth = r * (.12 - k * .012); c.beginPath();
    for (var u = 0; u <= 1.001; u += .025) { var a = u * TAU * 1.6 + k * 1.05 + t * 1.4, d = r * (1 - u); var px = x + Math.cos(a) * d, py = y + Math.sin(a) * d; if (u === 0) c.moveTo(px, py); else c.lineTo(px, py); }
    c.stroke();
  }
  var core = c.createRadialGradient(x, y, 1, x, y, r * .45); core.addColorStop(0, '#fff'); core.addColorStop(1, 'rgba(191,249,244,0)'); c.fillStyle = core; c.beginPath(); c.arc(x, y, r * .45, 0, TAU); c.fill();
}

/* ---------- the twelve scenes ---------- */
var list = [
  { id: 'saturn', name: 'SATURN DREAM', prompt: 'CATCH SATURN!', draw: function (c, t) {
    sky(c, ['#0b0f2e', '#2b2470', '#6e4aa8']);
    blob(c, 280, 230, 380, 'rgba(255,154,208,.32)'); blob(c, 930, 640, 420, 'rgba(95,243,232,.18)'); blob(c, 700, 160, 300, 'rgba(213,194,220,.22)');
    stars(c, 3, 160, t);
    var y = 470 + Math.sin(t * .6) * 10;
    c.save(); c.translate(600, y); c.rotate(-.32);
    c.strokeStyle = 'rgba(255,209,102,.9)'; c.lineWidth = 22; c.beginPath(); c.ellipse(0, 0, 360, 92, 0, Math.PI, TAU); c.stroke();
    c.strokeStyle = 'rgba(255,240,200,.45)'; c.lineWidth = 8; c.beginPath(); c.ellipse(0, 0, 400, 104, 0, Math.PI, TAU); c.stroke();
    ball(c, 0, 0, 190, '#ffe3f1', '#8a4fc2'); var sh = c.createLinearGradient(-190, -80, 190, 80); sh.addColorStop(0, 'rgba(255,154,208,.0)'); sh.addColorStop(.5, 'rgba(255,154,208,.35)'); sh.addColorStop(1, 'rgba(95,243,232,.25)');
    c.fillStyle = sh; c.beginPath(); c.arc(0, 0, 190, 0, TAU); c.fill();
    c.strokeStyle = 'rgba(95,243,232,.95)'; c.lineWidth = 22; c.beginPath(); c.ellipse(0, 0, 360, 92, 0, 0, Math.PI); c.stroke();
    c.strokeStyle = 'rgba(191,249,244,.5)'; c.lineWidth = 8; c.beginPath(); c.ellipse(0, 0, 400, 104, 0, 0, Math.PI); c.stroke();
    c.restore();
    ball(c, 220, 700, 34, '#fff8e6', '#b8a6d8');
  } },
  { id: 'portal', name: 'RAINBOW PORTAL', prompt: 'JUMP THROUGH THE PORTAL!', draw: function (c, t) {
    sky(c, ['#05060c', '#140f3c', '#2a1a5e']); stars(c, 7, 180, t);
    blob(c, 600, 430, 460, 'rgba(255,154,208,.18)');
    [[170, 680, 70], [1010, 260, 50], [1060, 720, 90], [150, 230, 40]].forEach(function (r2, i) {
      var y = r2[1] + Math.sin(t * .8 + i) * 12; c.fillStyle = '#2a2350'; c.beginPath(); c.moveTo(r2[0] - r2[2], y); c.lineTo(r2[0] - r2[2] * .4, y - r2[2] * .7); c.lineTo(r2[0] + r2[2] * .6, y - r2[2] * .5); c.lineTo(r2[0] + r2[2], y + r2[2] * .2); c.lineTo(r2[0], y + r2[2] * .6); c.closePath(); c.fill();
      c.fillStyle = 'rgba(95,243,232,.35)'; c.fillRect(r2[0] - r2[2] * .4, y - r2[2] * .55, r2[2] * .9, 3);
    });
    var bob = Math.sin(t * .9) * 10, cx = 600, base = 760 + bob, aw = 360, top = 210 + bob;
    function arch(pad) { c.beginPath(); c.moveTo(cx - aw / 2 - pad, base); c.lineTo(cx - aw / 2 - pad, top + aw / 2); c.arc(cx, top + aw / 2, aw / 2 + pad, Math.PI, 0); c.lineTo(cx + aw / 2 + pad, base); }
    ['#ff6fb0', '#ff9f6b', '#ffd166', '#8ff0a4', '#5ff3e8', '#7aa8ff', '#b48cff'].forEach(function (col, i) { c.strokeStyle = col; c.lineWidth = 14; arch(78 - i * 13); c.stroke(); });
    c.save(); arch(0); c.closePath(); c.clip(); c.fillStyle = '#0b0726'; c.fillRect(0, 0, W, H); swirl(c, cx, top + 300, 300, t, ['#5ff3e8', '#ff4fa3', '#b48cff', '#ffd166']); c.restore();
    c.fillStyle = 'rgba(95,243,232,.3)'; c.beginPath(); c.ellipse(cx, base + 14, 280, 22, 0, 0, TAU); c.fill();
  } },
  { id: 'tea', name: 'MOONLIGHT TEA PARTY', prompt: 'TEA TIME ON THE MOON!', draw: function (c, t) {
    sky(c, ['#0b1030', '#24215e', '#4a3a8a']); stars(c, 11, 150, t);
    blob(c, 900, 220, 330, 'rgba(255,240,210,.28)');
    c.save(); c.beginPath(); c.arc(900, 230, 150, 0, TAU); c.clip();
    var mg = c.createRadialGradient(850, 190, 10, 900, 230, 150); mg.addColorStop(0, '#fff8e6'); mg.addColorStop(1, '#e0cfe8');
    c.fillStyle = mg; c.beginPath(); c.arc(900, 230, 150, 0, TAU); c.arc(960, 190, 140, 0, TAU, true); c.fill('evenodd'); c.restore();
    for (var s = 0; s < 3; s++) {
      c.strokeStyle = 'rgba(255,255,255,' + (.35 - s * .08) + ')'; c.lineWidth = 10; c.lineCap = 'round'; c.beginPath();
      for (var k = 0; k <= 30; k++) { var yy = 420 - k * 9, xx = 520 + s * 70 + Math.sin(k * .35 + t * 2 + s) * 22; if (k === 0) c.moveTo(xx, yy); else c.lineTo(xx, yy); }
      c.stroke();
    }
    var cy = 610 + Math.sin(t * .7) * 6;
    c.fillStyle = '#d5c2ff'; c.beginPath(); c.ellipse(600, cy + 150, 300, 56, 0, 0, TAU); c.fill();
    c.fillStyle = '#b8a6e8'; c.beginPath(); c.ellipse(600, cy + 140, 210, 34, 0, 0, TAU); c.fill();
    c.strokeStyle = '#ff9ad0'; c.lineWidth = 30; c.beginPath(); c.arc(820, cy + 30, 70, -1.2, 1.2); c.stroke();
    var cg = c.createLinearGradient(380, 0, 820, 0); cg.addColorStop(0, '#ff8fc8'); cg.addColorStop(.5, '#ffd6ec'); cg.addColorStop(1, '#ff6fb0');
    c.fillStyle = cg; c.beginPath(); c.moveTo(370, cy - 110); c.lineTo(830, cy - 110); c.bezierCurveTo(820, cy + 110, 700, cy + 150, 600, cy + 150); c.bezierCurveTo(500, cy + 150, 380, cy + 110, 370, cy - 110); c.fill();
    c.fillStyle = '#c87a3a'; c.beginPath(); c.ellipse(600, cy - 110, 230, 34, 0, 0, TAU); c.fill();
    c.fillStyle = 'rgba(255,220,160,.6)'; c.beginPath(); c.ellipse(600, cy - 114, 200, 20, 0, 0, TAU); c.fill();
    c.strokeStyle = '#ffd166'; c.lineWidth = 6; c.beginPath(); c.ellipse(600, cy - 110, 230, 34, 0, 0, TAU); c.stroke();
    [[460, cy - 20], [740, cy - 30], [600, cy + 60]].forEach(function (p) { sparkle(c, p[0], p[1], 16, '#ffd166'); });
    var R = rnd(5); for (var i = 0; i < 9; i++) { var a = t * .5 + i * .7; sparkle(c, 200 + R() * 800, 330 + Math.sin(a) * 30 + R() * 120, 8 + R() * 10, i % 2 ? '#fff' : '#ffe38a'); }
  } },
  { id: 'icecream', name: 'ALIEN ICE CREAM STOP', prompt: 'ORDER A STARDUST SCOOP!', draw: function (c, t) {
    sky(c, ['#1a0f3a', '#3a1a6a', '#7a3b9a']); stars(c, 13, 120, t, 500);
    ball(c, 1010, 160, 70, '#bff9f4', '#2f7a8a'); ball(c, 170, 130, 36, '#ffd6ec', '#9a4a8a');
    c.fillStyle = '#1b6b74'; c.beginPath(); c.moveTo(0, 690); c.quadraticCurveTo(600, 600, W, 690); c.lineTo(W, H); c.lineTo(0, H); c.fill();
    c.fillStyle = 'rgba(15,59,72,.7)'; [[200, 790, 60], [900, 820, 80], [560, 860, 40]].forEach(function (k) { c.beginPath(); c.ellipse(k[0], k[1], k[2], k[2] * .3, 0, 0, TAU); c.fill(); });
    // the stand
    c.fillStyle = '#ffd6ec'; rr(c, 520, 470, 520, 250, 18); c.fill();
    c.fillStyle = '#ff4fa3'; rr(c, 520, 640, 520, 80, 14); c.fill();
    c.fillStyle = '#5a1450'; c.fillRect(560, 300, 18, 180); c.fillRect(982, 300, 18, 180);
    for (var s = 0; s < 8; s++) { c.fillStyle = s % 2 ? '#fff6e3' : '#ff4fa3'; c.fillRect(500 + s * 70, 260, 70, 70); c.beginPath(); c.arc(535 + s * 70, 330, 35, 0, Math.PI); c.fill(); }
    c.fillStyle = '#2a1640'; rr(c, 610, 500, 340, 70, 14); c.fill();
    c.font = '900 44px Orbitron, sans-serif'; c.textAlign = 'center'; c.fillStyle = '#5ff3e8'; c.fillText('ICE CREAM', 780, 550);
    // cones on the counter
    [[600, '#ffd166'], [700, '#8ff0a4'], [880, '#b48cff'], [980, '#5ff3e8']].forEach(function (k, i) {
      c.fillStyle = '#e0a060'; c.beginPath(); c.moveTo(k[0] - 22, 640); c.lineTo(k[0] + 22, 640); c.lineTo(k[0], 700); c.fill();
      ball(c, k[0], 628, 28, '#fff', k[1]);
    });
    // the alien
    var ay = 560 + Math.sin(t * 2) * 8;
    c.fillStyle = '#7dffb0'; c.beginPath(); c.ellipse(330, ay + 120, 95, 120, 0, 0, TAU); c.fill();
    ball(c, 330, ay - 40, 105, '#c8ffe0', '#3ec47a');
    c.strokeStyle = '#3ec47a'; c.lineWidth = 8; [[-1], [1]].forEach(function (d) { var sx = 330 + d[0] * 45; c.beginPath(); c.moveTo(sx, ay - 130); c.quadraticCurveTo(sx + d[0] * 30, ay - 200, sx + d[0] * 40 + Math.sin(t * 3) * 8, ay - 230); c.stroke(); ball(c, sx + d[0] * 40 + Math.sin(t * 3) * 8, ay - 236, 16, '#fff', '#ff4fa3'); });
    [[-38], [38]].forEach(function (d) { c.fillStyle = '#10132e'; c.beginPath(); c.ellipse(330 + d[0], ay - 50, 26, 34, 0, 0, TAU); c.fill(); c.fillStyle = '#fff'; c.beginPath(); c.arc(330 + d[0] + 8, ay - 62, 8, 0, TAU); c.fill(); });
    c.strokeStyle = '#10132e'; c.lineWidth = 6; c.beginPath(); c.arc(330, ay - 10, 26, .2, Math.PI - .2); c.stroke();
    c.save(); c.translate(440, ay + 40); c.rotate(.3);
    c.fillStyle = '#e0a060'; c.beginPath(); c.moveTo(-24, 0); c.lineTo(24, 0); c.lineTo(0, 80); c.fill();
    ball(c, 0, -14, 30, '#fff', '#ff6fb0'); ball(c, 0, -60, 26, '#fff', '#5ff3e8'); ball(c, 0, -98, 22, '#fff', '#ffd166');
    c.restore();
    c.strokeStyle = '#7dffb0'; c.lineWidth = 24; c.lineCap = 'round'; c.beginPath(); c.moveTo(395, ay + 80); c.lineTo(440, ay + 60); c.stroke();
  } },
  { id: 'crystal', name: 'CRYSTAL PLANET', prompt: 'SNAP THE SPARKLY CRYSTALS!', draw: function (c, t) {
    sky(c, ['#070a22', '#1a1450', '#3a1a6e']); stars(c, 17, 170, t, 600);
    ball(c, 220, 170, 70, '#ffe3f1', '#9a4fc2'); ball(c, 1000, 120, 40, '#bff9f4', '#3a8aa8');
    blob(c, 600, 640, 520, 'rgba(95,243,232,.22)');
    var shards = [[140, 900, 120, 420, '#5ff3e8'], [330, 900, 170, 560, '#b48cff'], [560, 900, 210, 680, '#ff6fb0'], [800, 900, 170, 540, '#5ff3e8'], [1010, 900, 150, 470, '#b48cff'], [450, 900, 90, 320, '#ffd166'], [700, 900, 90, 360, '#bff9f4']];
    shards.forEach(function (s, i) {
      var x = s[0], w = s[2], h = s[3], tip = s[1] - h;
      c.save(); c.shadowColor = s[4]; c.shadowBlur = 30;
      var g = c.createLinearGradient(x - w / 2, 0, x + w / 2, 0); g.addColorStop(0, s[4]); g.addColorStop(.5, '#ffffff'); g.addColorStop(1, s[4]);
      c.globalAlpha = .9; c.fillStyle = g; c.beginPath(); c.moveTo(x - w / 2, s[1]); c.lineTo(x - w / 3, tip + h * .25); c.lineTo(x, tip); c.lineTo(x + w / 3, tip + h * .25); c.lineTo(x + w / 2, s[1]); c.closePath(); c.fill();
      c.globalAlpha = .35; c.fillStyle = '#10132e'; c.beginPath(); c.moveTo(x, tip); c.lineTo(x + w / 3, tip + h * .25); c.lineTo(x + w / 2, s[1]); c.lineTo(x, s[1]); c.closePath(); c.fill();
      c.restore();
      var tw = .5 + .5 * Math.sin(t * 2.4 + i * 1.7); c.globalAlpha = tw; sparkle(c, x, tip - 6, 22, '#ffffff'); c.globalAlpha = 1;
    });
    c.fillStyle = '#120d31'; c.beginPath(); c.moveTo(0, 860); c.quadraticCurveTo(600, 820, W, 860); c.lineTo(W, H); c.lineTo(0, H); c.fill();
  } },
  { id: 'carnival', name: 'COSMIC CARNIVAL', prompt: 'STEP RIGHT UP!', draw: function (c, t) {
    sky(c, ['#120a2e', '#2a145a', '#5a2470']); stars(c, 19, 140, t, 560);
    // ferris wheel
    var fx = 250, fy = 440, fr = 220, a0 = t * .25;
    c.strokeStyle = 'rgba(95,243,232,.9)'; c.lineWidth = 6; c.shadowColor = '#5ff3e8'; c.shadowBlur = 16;
    c.beginPath(); c.arc(fx, fy, fr, 0, TAU); c.stroke(); c.beginPath(); c.arc(fx, fy, fr * .3, 0, TAU); c.stroke();
    for (var k = 0; k < 10; k++) { var a = a0 + k * TAU / 10; c.beginPath(); c.moveTo(fx, fy); c.lineTo(fx + Math.cos(a) * fr, fy + Math.sin(a) * fr); c.stroke(); }
    c.shadowBlur = 0;
    for (var g2 = 0; g2 < 10; g2++) { var b = a0 + g2 * TAU / 10; c.fillStyle = g2 % 2 ? '#ff4fa3' : '#ffd166'; rr(c, fx + Math.cos(b) * fr - 18, fy + Math.sin(b) * fr, 36, 30, 8); c.fill(); }
    c.strokeStyle = '#3a2a6a'; c.lineWidth = 14; c.beginPath(); c.moveTo(fx - 120, 880); c.lineTo(fx, fy); c.lineTo(fx + 120, 880); c.stroke();
    // the big top
    var tx = 520, tw = 600, ty = 300;
    for (var s = 0; s < 10; s++) {
      c.fillStyle = s % 2 ? '#fff6e3' : '#ff4fa3';
      c.beginPath(); c.moveTo(tx + tw / 2, ty); c.lineTo(tx + tw * s / 10, ty + 220); c.lineTo(tx + tw * (s + 1) / 10, ty + 220); c.closePath(); c.fill();
      c.fillRect(tx + tw * s / 10, ty + 220, tw / 10 + 1, 360);
    }
    c.strokeStyle = 'rgba(255,79,163,.9)'; c.lineWidth = 6; c.shadowColor = '#ff4fa3'; c.shadowBlur = 24; c.beginPath(); c.moveTo(tx, ty + 220); c.lineTo(tx + tw / 2, ty); c.lineTo(tx + tw, ty + 220); c.stroke(); c.shadowBlur = 0;
    c.fillStyle = '#120a2e'; c.beginPath(); c.moveTo(tx + tw / 2 - 90, ty + 580); c.quadraticCurveTo(tx + tw / 2, ty + 300, tx + tw / 2 + 90, ty + 580); c.fill();
    for (var bl = 0; bl <= 20; bl++) { var on = (Math.floor(t * 4) + bl) % 2; c.fillStyle = on ? '#ffe38a' : '#8a6a2a'; c.beginPath(); c.arc(tx + tw * bl / 20, ty + 220, 9, 0, TAU); c.fill(); }
    c.fillStyle = '#ffd166'; c.fillRect(tx + tw / 2 - 4, ty - 90, 8, 92); c.fillStyle = '#5ff3e8'; c.beginPath(); c.moveTo(tx + tw / 2 + 4, ty - 90); c.lineTo(tx + tw / 2 + 70 + Math.sin(t * 4) * 6, ty - 72); c.lineTo(tx + tw / 2 + 4, ty - 54); c.fill();
    c.fillStyle = '#1a0f33'; c.fillRect(0, 880, W, 20);
    // star confetti
    var R = rnd(23); for (var i = 0; i < 26; i++) { var x0 = R() * W, sp = 40 + R() * 60, y0 = ((R() * H + t * sp) % (H + 60)) - 30; sparkle(c, x0 + Math.sin(t + i) * 12, y0, 7 + R() * 9, ['#ffd166', '#5ff3e8', '#ff9ad0', '#fff'][i % 4]); }
  } },
  { id: 'ghostcat', name: 'GHOST CAT GALAXY', prompt: 'THE GHOST CAT IS HERE!', draw: function (c, t) {
    sky(c, ['#0a0820', '#1e1450', '#3a1a5e']);
    var R = rnd(29);
    for (var i = 0; i < 900; i++) { var arm = i % 3, u = R(), a = arm * TAU / 3 + u * 5 + t * .08, d = 40 + u * 520; var x = 600 + Math.cos(a) * d + (R() - .5) * 60, y = 450 + Math.sin(a) * d * .55 + (R() - .5) * 40;
      c.fillStyle = ['rgba(255,154,208,', 'rgba(191,249,244,', 'rgba(213,194,255,'][arm] + (.25 + R() * .5) + ')'; c.fillRect(x, y, 2 + R() * 3, 2 + R() * 3); }
    blob(c, 600, 450, 260, 'rgba(255,230,250,.35)'); stars(c, 31, 90, t);
    ghostCat(c, 600 + Math.sin(t * .7) * 40, 430 + Math.sin(t * 1.3) * 20, 1.35, t);
  } },
  { id: 'starship', name: 'STARSHIP WINDOW', prompt: 'WAVE AT THE PLANETS!', draw: function (c, t) {
    var g = c.createLinearGradient(0, 0, W, H); g.addColorStop(0, '#3a4066'); g.addColorStop(1, '#1c2140'); c.fillStyle = g; c.fillRect(0, 0, W, H);
    c.strokeStyle = 'rgba(255,255,255,.07)'; c.lineWidth = 3; for (var p = 0; p < W; p += 150) { c.beginPath(); c.moveTo(p, 0); c.lineTo(p, H); c.stroke(); }
    var cx = 600, cy = 430, r = 330;
    c.save(); c.beginPath(); c.arc(cx, cy, r, 0, TAU); c.clip();
    sky(c, ['#040509', '#120d31', '#2a1a5e']); stars(c, 37, 200, t);
    var drift = (t * 26) % 1700;
    [[1300 - drift, 330, 110, '#ffe3f1', '#ff4fa3', true], [1800 - drift, 560, 70, '#bff9f4', '#2f7a8a', false], [900 - drift * .6, 640, 50, '#fff8e6', '#b8a6d8', false], [1500 - drift * .8, 210, 40, '#ffe38a', '#c98a12', false]].forEach(function (pl) {
      var x = ((pl[0] % 1700) + 1700) % 1700 - 250; ball(c, x, pl[1], pl[2], pl[3], pl[4]);
      if (pl[5]) { c.strokeStyle = 'rgba(95,243,232,.8)'; c.lineWidth = 10; c.beginPath(); c.ellipse(x, pl[1], pl[2] * 1.9, pl[2] * .45, -.3, 0, TAU); c.stroke(); }
    });
    var gl = c.createLinearGradient(cx - r, cy - r, cx + r, cy + r); gl.addColorStop(0, 'rgba(255,255,255,.16)'); gl.addColorStop(.4, 'rgba(255,255,255,0)'); c.fillStyle = gl; c.fillRect(cx - r, cy - r, r * 2, r * 2);
    c.restore();
    var ring = c.createLinearGradient(cx - r, cy - r, cx + r, cy + r); ring.addColorStop(0, '#f4f6ff'); ring.addColorStop(.35, '#9aa3c7'); ring.addColorStop(.6, '#eef0fb'); ring.addColorStop(1, '#6b7499');
    c.strokeStyle = ring; c.lineWidth = 46; c.beginPath(); c.arc(cx, cy, r + 22, 0, TAU); c.stroke();
    for (var k = 0; k < 16; k++) { var a = k * TAU / 16; ball(c, cx + Math.cos(a) * (r + 22), cy + Math.sin(a) * (r + 22), 8, '#ffffff', '#6b7499'); }
    c.fillStyle = '#141833'; rr(c, 220, 820, 760, 60, 16); c.fill();
    for (var l = 0; l < 12; l++) { var on = (Math.floor(t * 3) + l * 7) % 5 > 1; c.fillStyle = on ? ['#5ff3e8', '#ff4fa3', '#ffd166'][l % 3] : '#2a2f50'; c.beginPath(); c.arc(270 + l * 60, 850, 10, 0, TAU); c.fill(); }
  } },
  { id: 'rainbowmoon', name: 'RAINBOW MOON', prompt: 'SNAP THE RAINBOW!', draw: function (c, t) {
    sky(c, ['#2a2a6e', '#6a4aa8', '#ff9ad0']); stars(c, 41, 90, t, 420);
    ['#ff6fb0', '#ff9f6b', '#ffd166', '#8ff0a4', '#5ff3e8', '#7aa8ff', '#b48cff'].forEach(function (col, i) { c.strokeStyle = col; c.globalAlpha = .75; c.lineWidth = 26; c.beginPath(); c.arc(600, 980, 760 - i * 26, Math.PI, TAU); c.stroke(); });
    c.globalAlpha = 1;
    var my = 560 + Math.sin(t * .5) * 8;
    blob(c, 600, my, 420, 'rgba(255,240,230,.45)');
    ball(c, 600, my, 280, '#fffaf0', '#e8cdf0');
    c.fillStyle = 'rgba(200,170,230,.45)'; [[-90, -80, 46], [80, -20, 34], [-20, 90, 28], [120, 110, 22], [-150, 60, 20]].forEach(function (k) { c.beginPath(); c.arc(600 + k[0], my + k[1], k[2], 0, TAU); c.fill(); });
    var dx = (t * 30) % 1600;
    cloud(c, ((200 + dx) % 1600) - 200, 700, 70, 'rgba(255,255,255,.92)'); cloud(c, ((900 + dx * .7) % 1600) - 200, 760, 90, 'rgba(255,214,236,.95)'); cloud(c, ((500 + dx * 1.2) % 1600) - 200, 820, 60, 'rgba(255,255,255,.9)');
    cloud(c, ((1200 + dx * .5) % 1600) - 200, 300, 50, 'rgba(255,255,255,.6)');
  } },
  { id: 'secret', name: 'THE SECRET PLANET', prompt: 'WHAT IS THAT FLOWER?!', draw: function (c, t) {
    sky(c, ['#0a1a3a', '#2a2a6e', '#5a2a7a']); stars(c, 43, 140, t, 500);
    ball(c, 230, 160, 230, '#bff9f4', '#3a4aa8'); c.strokeStyle = 'rgba(255,209,102,.7)'; c.lineWidth = 16; c.beginPath(); c.ellipse(230, 160, 380, 70, -.2, 0, TAU); c.stroke();
    c.fillStyle = '#2a1650'; c.beginPath(); c.moveTo(0, 620); c.quadraticCurveTo(300, 520, 620, 610); c.quadraticCurveTo(900, 680, W, 580); c.lineTo(W, H); c.lineTo(0, H); c.fill();
    c.fillStyle = '#14304a'; c.beginPath(); c.moveTo(0, 740); c.quadraticCurveTo(400, 660, 760, 740); c.quadraticCurveTo(1000, 790, W, 720); c.lineTo(W, H); c.lineTo(0, H); c.fill();
    var flowers = [[180, 840, 300, '#5ff3e8'], [380, 860, 420, '#ff6fb0'], [620, 850, 340, '#ffd166'], [860, 870, 460, '#b48cff'], [1060, 850, 310, '#8ff0a4']];
    flowers.forEach(function (f, i) {
      var sway = Math.sin(t * 1.2 + i) * 18, tx = f[0] + sway, ty = f[1] - f[2];
      c.strokeStyle = '#3ec47a'; c.lineWidth = 10; c.beginPath(); c.moveTo(f[0], f[1]); c.bezierCurveTo(f[0] - 40, f[1] - f[2] * .4, tx + 40, f[1] - f[2] * .7, tx, ty); c.stroke();
      c.strokeStyle = '#7dffb0'; c.lineWidth = 6; c.beginPath(); for (var k = 0; k < 40; k++) { var a = k * .35, d = 4 + k * 1.2; var px = f[0] - 30 + Math.cos(a) * d, py = f[1] - f[2] * .45 + Math.sin(a) * d; if (!k) c.moveTo(px, py); else c.lineTo(px, py); } c.stroke();
      c.save(); c.shadowColor = f[3]; c.shadowBlur = 30; ball(c, tx, ty, 36, '#ffffff', f[3]); c.restore();
      for (var pp = 0; pp < 6; pp++) { var pa = pp * TAU / 6 + t * .6; c.fillStyle = f[3]; c.globalAlpha = .55; c.beginPath(); c.ellipse(tx + Math.cos(pa) * 52, ty + Math.sin(pa) * 52, 22, 12, pa, 0, TAU); c.fill(); }
      c.globalAlpha = 1;
    });
    [[300, 780], [760, 800]].forEach(function (m) { c.fillStyle = '#ff9ad0'; c.beginPath(); c.ellipse(m[0], m[1], 60, 34, 0, Math.PI, TAU); c.fill(); c.fillStyle = '#fff6e3'; c.fillRect(m[0] - 12, m[1], 24, 46); c.fillStyle = '#fff'; [[-25, -14], [10, -22], [30, -8]].forEach(function (d) { c.beginPath(); c.arc(m[0] + d[0], m[1] + d[1], 7, 0, TAU); c.fill(); }); });
    var R = rnd(47); for (var i = 0; i < 18; i++) { c.globalAlpha = .4 + .6 * (.5 + .5 * Math.sin(t * 3 + i)); c.fillStyle = '#ffe38a'; c.beginPath(); c.arc(R() * W, 450 + R() * 380 + Math.sin(t + i) * 10, 4, 0, TAU); c.fill(); }
    c.globalAlpha = 1;
  } },
  { id: 'waterfall', name: 'STARDUST WATERFALL', prompt: 'CATCH THE STARDUST!', draw: function (c, t) {
    sky(c, ['#05060c', '#16114e', '#2e1c66']);
    c.save(); c.translate(600, 200); c.rotate(-.35); c.scale(1, .28); blob(c, 0, 0, 760, 'rgba(255,214,236,.55)'); blob(c, 0, 0, 420, 'rgba(255,255,255,.4)'); c.restore();
    stars(c, 53, 240, t, 560);
    // cliffs
    function cliff(pts, col) { c.fillStyle = col; c.beginPath(); c.moveTo(pts[0][0], pts[0][1]); for (var i = 1; i < pts.length; i++) c.lineTo(pts[i][0], pts[i][1]); c.closePath(); c.fill(); }
    cliff([[0, 360], [110, 330], [230, 350], [340, 320], [470, 345], [520, 380], [470, 520], [500, 640], [430, 800], [0, 820]], '#1a1040');
    cliff([[W, 330], [1080, 300], [960, 335], [850, 310], [730, 340], [680, 380], [730, 520], [700, 650], [770, 800], [W, 820]], '#1a1040');
    cliff([[0, 360], [110, 330], [230, 350], [340, 320], [470, 345], [520, 380], [500, 400], [340, 372], [200, 390], [0, 400]], '#2c1e5e');
    cliff([[W, 330], [1080, 300], [960, 335], [850, 310], [730, 340], [680, 380], [700, 398], [860, 360], [1000, 380], [W, 375]], '#2c1e5e');
    // the falls
    var fall = c.createLinearGradient(0, 380, 0, 760); fall.addColorStop(0, 'rgba(230,255,252,.95)'); fall.addColorStop(.6, 'rgba(150,240,235,.75)'); fall.addColorStop(1, 'rgba(95,243,232,.45)');
    c.fillStyle = fall; c.beginPath(); c.moveTo(512, 382); c.lineTo(688, 382); c.bezierCurveTo(700, 520, 730, 660, 760, 760); c.lineTo(440, 760); c.bezierCurveTo(470, 660, 500, 520, 512, 382); c.fill();
    c.save(); c.beginPath(); c.moveTo(512, 382); c.lineTo(688, 382); c.bezierCurveTo(700, 520, 730, 660, 760, 760); c.lineTo(440, 760); c.bezierCurveTo(470, 660, 500, 520, 512, 382); c.clip();
    for (var k = 0; k < 14; k++) { var x = 460 + k * 22, off = (t * 160 + k * 53) % 120; c.strokeStyle = 'rgba(255,255,255,' + (.18 + (k % 3) * .1) + ')'; c.lineWidth = 3 + (k % 2) * 3; c.beginPath(); for (var y = 380 - off; y < 780; y += 120) { c.moveTo(x + (y - 380) * (x - 600) / 1200, y); c.lineTo(x + (y + 60 - 380) * (x - 600) / 1200, y + 60); } c.stroke(); }
    c.restore();
    var R = rnd(59); for (var i = 0; i < 120; i++) { var x0 = 500 + R() * 200, sp = 200 + R() * 220, y = 382 + ((R() * 400 + t * sp) % 400), spread = (y - 382) / 400; c.globalAlpha = .55 + R() * .45; c.fillStyle = i % 4 ? '#ffffff' : '#ffd166'; c.beginPath(); c.arc(x0 + (x0 - 600) * spread * .6, y, 2 + R() * 2.5, 0, TAU); c.fill(); }
    c.globalAlpha = 1;
    c.strokeStyle = 'rgba(191,249,244,.9)'; c.lineWidth = 5; c.shadowColor = '#5ff3e8'; c.shadowBlur = 18; c.beginPath(); c.moveTo(508, 382); c.lineTo(692, 382); c.stroke(); c.shadowBlur = 0;
    // the pool
    c.fillStyle = '#120a32'; c.fillRect(0, 780, W, 120);
    var pool = c.createRadialGradient(600, 790, 20, 600, 790, 460); pool.addColorStop(0, 'rgba(191,249,244,.95)'); pool.addColorStop(.5, 'rgba(95,243,232,.35)'); pool.addColorStop(1, 'rgba(95,243,232,0)'); c.fillStyle = pool; c.beginPath(); c.ellipse(600, 790, 520, 100, 0, 0, TAU); c.fill();
    c.strokeStyle = 'rgba(255,255,255,.55)'; c.lineWidth = 3; for (var q = 0; q < 3; q++) { var rp = ((t * 60 + q * 100) % 300); c.globalAlpha = 1 - rp / 300; c.beginPath(); c.ellipse(600, 778, 140 + rp, 20 + rp * .18, 0, 0, TAU); c.stroke(); }
    c.globalAlpha = 1;
    blob(c, 600, 740, 260, 'rgba(255,255,255,.22)');
  } },
  { id: 'library', name: 'THE DREAMING LIBRARY', prompt: 'SHHH… SNAP THE BOOKS!', draw: function (c, t) {
    var g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#1a0f2a'); g.addColorStop(1, '#2a1640'); c.fillStyle = g; c.fillRect(0, 0, W, H);
    [[310, 120], [890, 120]].forEach(function (wn, i) {
      var x = wn[0], y = wn[1], w = 240, h = 460;
      c.save(); c.beginPath(); c.moveTo(x - w / 2, y + h); c.lineTo(x - w / 2, y + w / 2); c.arc(x, y + w / 2, w / 2, Math.PI, 0); c.lineTo(x + w / 2, y + h); c.closePath(); c.clip();
      sky(c, ['#0b1030', '#2b2470', '#6e4aa8']); stars(c, 61 + i, 120, t); if (i === 1) ball(c, x + 30, y + 120, 44, '#fff8e6', '#d5c2dc');
      c.restore();
      c.strokeStyle = '#ffd166'; c.lineWidth = 10; c.beginPath(); c.moveTo(x - w / 2, y + h); c.lineTo(x - w / 2, y + w / 2); c.arc(x, y + w / 2, w / 2, Math.PI, 0); c.lineTo(x + w / 2, y + h); c.closePath(); c.stroke();
      c.lineWidth = 5; c.beginPath(); c.moveTo(x, y); c.lineTo(x, y + h); c.moveTo(x - w / 2, y + h * .55); c.lineTo(x + w / 2, y + h * .55); c.stroke();
      blob(c, x, y + h * .5, 320, 'rgba(255,214,160,.16)');
    });
    [[0, 140], [W - 140, 140]].forEach(function (sh) {
      c.fillStyle = '#3a1f2a'; c.fillRect(sh[0], 0, sh[1], H);
      var R = rnd(sh[0] + 3); for (var row = 0; row < 6; row++) { var by = 60 + row * 140, bx = sh[0] + 8; c.fillStyle = '#5a2f1a'; c.fillRect(sh[0], by + 110, sh[1], 12);
        while (bx < sh[0] + sh[1] - 16) { var bw = 14 + R() * 16, bh = 70 + R() * 36; c.fillStyle = ['#ff6fb0', '#5ff3e8', '#ffd166', '#b48cff', '#8ff0a4'][Math.floor(R() * 5)]; c.fillRect(bx, by + 110 - bh, bw, bh); bx += bw + 3; } }
    });
    c.fillStyle = '#2a1640'; c.fillRect(0, 780, W, 120);
    var books = [[470, 540, '#ff6fb0'], [740, 400, '#5ff3e8'], [620, 690, '#ffd166'], [850, 640, '#b48cff'], [400, 330, '#8ff0a4']];
    books.forEach(function (b, i) {
      var y = b[1] + Math.sin(t * 1.1 + i * 1.3) * 18, rot = Math.sin(t * .7 + i) * .15;
      c.save(); c.translate(b[0], y); c.rotate(rot); c.scale(1.6, 1.6); c.shadowColor = 'rgba(255,214,160,.6)'; c.shadowBlur = 24;
      c.fillStyle = b[2]; c.beginPath(); c.moveTo(-90, -6); c.quadraticCurveTo(-45, -30, 0, -10); c.quadraticCurveTo(45, -30, 90, -6); c.lineTo(90, 18); c.quadraticCurveTo(45, -4, 0, 14); c.quadraticCurveTo(-45, -4, -90, 18); c.fill();
      c.shadowBlur = 0; c.fillStyle = '#fff8ee'; c.beginPath(); c.moveTo(-82, -8); c.quadraticCurveTo(-42, -30, -2, -12); c.lineTo(-2, 8); c.quadraticCurveTo(-42, -10, -82, 10); c.fill();
      c.beginPath(); c.moveTo(82, -8); c.quadraticCurveTo(42, -30, 2, -12); c.lineTo(2, 8); c.quadraticCurveTo(42, -10, 82, 10); c.fill();
      c.restore();
    });
    var R2 = rnd(67); for (var m = 0; m < 40; m++) { c.globalAlpha = .3 + .7 * (.5 + .5 * Math.sin(t * 2 + m)); c.fillStyle = '#ffe38a'; c.beginPath(); c.arc(200 + R2() * 800, 200 + R2() * 560 - (t * 10 + m * 7) % 60, 2.5, 0, TAU); c.fill(); }
    c.globalAlpha = 1;
  } }
];

/* ---------- rare moments: drawn on top of any scene, for p in 0..1 of their run ---------- */
var specials = {
  shootingstar: { name: 'SHOOTING STAR', prompt: 'CAPTURE THE SHOOTING STAR!', dur: 1.6, draw: function (c, p) {
    var x = -100 + p * 1500, y = 80 + p * 420, tail = c.createLinearGradient(x - 260, y - 78, x, y); tail.addColorStop(0, 'rgba(255,255,255,0)'); tail.addColorStop(1, 'rgba(255,255,255,.95)');
    c.strokeStyle = tail; c.lineWidth = 7; c.lineCap = 'round'; c.beginPath(); c.moveTo(x - 260, y - 78); c.lineTo(x, y); c.stroke(); sparkle(c, x, y, 22, '#fff'); } },
  ufo: { name: 'UFO', prompt: 'FIND THE UFO!', dur: 3.2, draw: function (c, p) {
    var x = -160 + p * 1520, y = 180 + Math.sin(p * 18) * 16;
    var beam = c.createLinearGradient(0, y, 0, y + 260); beam.addColorStop(0, 'rgba(125,255,176,.5)'); beam.addColorStop(1, 'rgba(125,255,176,0)'); c.fillStyle = beam; c.beginPath(); c.moveTo(x - 30, y + 20); c.lineTo(x + 30, y + 20); c.lineTo(x + 90, y + 260); c.lineTo(x - 90, y + 260); c.fill();
    ball(c, x, y - 18, 40, '#e6fffa', '#5ff3e8'); c.fillStyle = '#9aa3c7'; c.beginPath(); c.ellipse(x, y + 4, 110, 30, 0, 0, TAU); c.fill(); c.fillStyle = '#dfe3f5'; c.beginPath(); c.ellipse(x, y - 2, 110, 18, 0, 0, TAU); c.fill();
    for (var k = 0; k < 5; k++) { c.fillStyle = (Math.floor(p * 30) + k) % 2 ? '#ffd166' : '#ff4fa3'; c.beginPath(); c.arc(x - 72 + k * 36, y + 10, 7, 0, TAU); c.fill(); } } },
  ghostcat: { name: 'GHOST CAT', prompt: 'THE GHOST CAT IS HERE!', dur: 2.8, draw: function (c, p, t) {
    var up = Math.sin(p * Math.PI); ghostCat(c, 1030, 960 - up * 290, .7, t, .9 * up); } },
  rainbowcomet: { name: 'RAINBOW COMET', prompt: 'SNAP THE RAINBOW COMET!', dur: 2.2, draw: function (c, p) {
    var x = 1300 - p * 1500, y = 120 + p * 260;
    ['#ff6fb0', '#ffd166', '#8ff0a4', '#5ff3e8', '#b48cff'].forEach(function (col, i) { c.strokeStyle = col; c.globalAlpha = .8; c.lineWidth = 9; c.beginPath(); c.moveTo(x, y + (i - 2) * 9); c.quadraticCurveTo(x + 160, y - 60 + (i - 2) * 10, x + 340, y - 30 + (i - 2) * 12); c.stroke(); });
    c.globalAlpha = 1; ball(c, x, y, 26, '#ffffff', '#ffd6ec'); } },
  portal: { name: 'SECRET PORTAL', prompt: 'A PORTAL IS OPENING!', dur: 2.6, draw: function (c, p, t) {
    var s = Math.sin(p * Math.PI); if (s < .02) return; c.save(); c.globalAlpha = Math.min(1, s * 1.4);
    blob(c, 960, 300, 200 * s, 'rgba(255,154,208,.6)'); swirl(c, 960, 300, 120 * s, t, ['#ff4fa3', '#5ff3e8', '#ffd166']); c.restore(); } }
};

window.MMRushScenes = { W: W, H: H, list: list, specials: specials, ghostCat: ghostCat, ball: ball, sparkle: sparkle };
})();
