/* mm-gif.js: a small GIF reader and writer for the save cards, no libraries.
   MMGif.decode(bytes)            -> { width, height, frames: [{ rgba, delay }] } (delay in ms, frames fully composited)
   MMGif.palette(rgba, n)         -> Uint8Array of n*3 (or fewer) colours, by median cut
   MMGif.Writer(w, h, { tol, colors }) -> .add(rgba, delayMs) for each whole frame, then .finish() -> Uint8Array */
(function () {
  'use strict';

  /* ── reading ── */
  function decode(buf, maxFrames) {
    var b = buf instanceof Uint8Array ? buf : new Uint8Array(buf), p = 0;
    function u8() { return b[p++]; }
    function u16() { var v = b[p] | b[p + 1] << 8; p += 2; return v; }
    function blocks() { var out = [], n; while ((n = b[p++])) { out.push(b.subarray(p, p + n)); p += n; } return out; }
    if (String.fromCharCode(b[0], b[1], b[2]) !== 'GIF') throw new Error('not a GIF');
    p = 6;
    var W = u16(), H = u16(), f = u8(); u8(); u8();
    var gct = null;
    if (f & 0x80) { var gn = 3 * (1 << ((f & 7) + 1)); gct = b.subarray(p, p + gn); p += gn; }
    var canvas = new Uint8ClampedArray(W * H * 4), frames = [], gce = { delay: 0, trans: -1, disp: 0 };
    maxFrames = maxFrames || 200;
    while (p < b.length && frames.length < maxFrames) {
      var t = u8();
      if (t === 0x3B) break;
      if (t === 0x21) {
        var label = u8();
        if (label === 0xF9) {
          u8(); var pf = u8(), d = u16(), ti = u8(); u8();
          gce = { delay: d * 10, trans: pf & 1 ? ti : -1, disp: (pf >> 2) & 7 };
        } else blocks();
        continue;
      }
      if (t !== 0x2C) break;
      var fx = u16(), fy = u16(), fw = u16(), fh = u16(), lf = u8(), ct = gct;
      if (lf & 0x80) { var ln = 3 * (1 << ((lf & 7) + 1)); ct = b.subarray(p, p + ln); p += ln; }
      var minCode = u8(), data = blocks();
      var idx = lzwDecode(minCode, data, fw * fh);
      if (lf & 0x40) idx = deinterlace(idx, fw, fh);
      var before = gce.disp === 3 ? canvas.slice() : null;
      for (var yy = 0; yy < fh; yy++) {
        var cy = fy + yy; if (cy >= H) break;
        for (var xx = 0; xx < fw; xx++) {
          var cx = fx + xx; if (cx >= W) continue;
          var k = idx[yy * fw + xx]; if (k === gce.trans || !ct || k * 3 >= ct.length) continue;
          var o = (cy * W + cx) * 4; canvas[o] = ct[k * 3]; canvas[o + 1] = ct[k * 3 + 1]; canvas[o + 2] = ct[k * 3 + 2]; canvas[o + 3] = 255;
        }
      }
      frames.push({ rgba: canvas.slice(), delay: gce.delay < 20 ? 100 : gce.delay });
      if (gce.disp === 2) {
        for (var y2 = fy; y2 < Math.min(H, fy + fh); y2++) canvas.fill(0, (y2 * W + fx) * 4, (y2 * W + Math.min(W, fx + fw)) * 4);
      } else if (before) canvas = before;
      gce = { delay: 0, trans: -1, disp: 0 };
    }
    return { width: W, height: H, frames: frames };
  }
  function lzwDecode(minCode, chunks, npix) {
    var out = new Uint8Array(npix), op = 0;
    var clear = 1 << minCode, eoi = clear + 1, size = minCode + 1, mask = (1 << size) - 1, next = eoi + 1;
    var prefix = new Int16Array(4096), suffix = new Uint8Array(4096), stack = new Uint8Array(4097);
    for (var i = 0; i < clear; i++) { prefix[i] = -1; suffix[i] = i; }
    var prev = -1, firstCh = 0, acc = 0, bits = 0;
    for (var c = 0; c < chunks.length; c++) {
      var ch = chunks[c];
      for (var j = 0; j < ch.length; j++) {
        acc |= ch[j] << bits; bits += 8;
        while (bits >= size) {
          var code = acc & mask; acc >>>= size; bits -= size;
          if (code === clear) { size = minCode + 1; mask = (1 << size) - 1; next = eoi + 1; prev = -1; continue; }
          if (code === eoi) return out;
          var sp = 0, cur = code;
          if (code >= next) { if (prev < 0) return out; stack[sp++] = firstCh; cur = prev; }
          while (cur >= clear) { stack[sp++] = suffix[cur]; cur = prefix[cur]; }
          stack[sp++] = cur; firstCh = cur;
          while (sp > 0 && op < npix) out[op++] = stack[--sp];
          if (prev >= 0 && next < 4096) {
            prefix[next] = prev; suffix[next] = firstCh; next++;
            if (next > mask && size < 12) { size++; mask = (1 << size) - 1; }
          }
          prev = code;
          if (op >= npix) return out;
        }
      }
    }
    return out;
  }
  function deinterlace(idx, w, h) {
    var out = new Uint8Array(idx.length), row = 0, passes = [[0, 8], [4, 8], [2, 4], [1, 2]];
    passes.forEach(function (ps) { for (var y = ps[0]; y < h; y += ps[1]) { out.set(idx.subarray(row * w, row * w + w), y * w); row++; } });
    return out;
  }

  /* ── colours: median cut over a sample of the pixels ── */
  function palette(rgba, n, skipMask) {
    var total = rgba.length / 4, step = Math.max(1, Math.floor(total / 60000)), px = [];
    for (var i = 0; i < total; i += step) { if (skipMask && skipMask[i]) continue; if (rgba[i * 4 + 3] < 128) continue; px.push(rgba[i * 4] << 16 | rgba[i * 4 + 1] << 8 | rgba[i * 4 + 2]); }
    if (!px.length) px.push(0);
    function box(list) {
      var lo = [255, 255, 255], hi = [0, 0, 0];
      list.forEach(function (c) { var v = [c >> 16 & 255, c >> 8 & 255, c & 255]; for (var k = 0; k < 3; k++) { if (v[k] < lo[k]) lo[k] = v[k]; if (v[k] > hi[k]) hi[k] = v[k]; } });
      var r = [hi[0] - lo[0], hi[1] - lo[1], hi[2] - lo[2]], ax = r[0] >= r[1] && r[0] >= r[2] ? 0 : r[1] >= r[2] ? 1 : 2;
      return { list: list, ax: ax, score: r[ax] * Math.sqrt(list.length) };
    }
    var boxes = [box(px)];
    while (boxes.length < n) {
      var bi = -1, best = 0;
      boxes.forEach(function (bx, k) { if (bx.list.length > 1 && bx.score > best) { best = bx.score; bi = k; } });
      if (bi < 0) break;
      var bx = boxes[bi], sh = 16 - bx.ax * 8;
      bx.list.sort(function (a, c) { return (a >> sh & 255) - (c >> sh & 255); });
      var mid = bx.list.length >> 1;
      boxes.splice(bi, 1, box(bx.list.slice(0, mid)), box(bx.list.slice(mid)));
    }
    var pal = new Uint8Array(boxes.length * 3);
    boxes.forEach(function (bx, k) {
      var s = [0, 0, 0]; bx.list.forEach(function (c) { s[0] += c >> 16 & 255; s[1] += c >> 8 & 255; s[2] += c & 255; });
      for (var q = 0; q < 3; q++) pal[k * 3 + q] = Math.round(s[q] / bx.list.length);
    });
    return pal;
  }
  function mapper(pal) {
    var lut = new Int16Array(32768).fill(-1), n = pal.length / 3;
    return function (r, g, b) {
      var key = (r >> 3) << 10 | (g >> 3) << 5 | (b >> 3), v = lut[key];
      if (v >= 0) return v;
      var rr = (r & 0xF8) | 4, gg = (g & 0xF8) | 4, bb = (b & 0xF8) | 4, bd = 1e9, bi = 0;
      for (var i = 0; i < n; i++) {
        var dr = rr - pal[i * 3], dg = gg - pal[i * 3 + 1], db = bb - pal[i * 3 + 2], d = dr * dr * 2 + dg * dg * 4 + db * db * 3;
        if (d < bd) { bd = d; bi = i; }
      }
      lut[key] = bi; return bi;
    };
  }

  /* ── writing ── */
  function lzwEncode(minCode, idx, out) {
    var clear = 1 << minCode, eoi = clear + 1, size, next, acc = 0, bits = 0, block = [];
    var stamp = new Int32Array(4096 * 256), codes = new Int16Array(4096 * 256), gen = 1;
    function emit(code) {
      acc |= code << bits; bits += size;
      while (bits >= 8) { block.push(acc & 255); acc >>>= 8; bits -= 8; if (block.length === 255) { out.push(255); out.push.apply(out, block); block = []; } }
    }
    function reset() { gen++; size = minCode + 1; next = eoi + 1; }
    out.push(minCode);
    reset(); emit(clear);
    var cur = idx[0];
    for (var i = 1; i < idx.length; i++) {
      var k = idx[i], key = cur << 8 | k;
      if (stamp[key] === gen) { cur = codes[key]; continue; }
      emit(cur);
      if (next < 4096) {
        stamp[key] = gen; codes[key] = next++;
        if (next > (1 << size) && size < 12) size++;
      } else { emit(clear); reset(); }
      cur = k;
    }
    emit(cur); emit(eoi);
    if (bits > 0) { block.push(acc & 255); if (block.length === 255) { out.push(255); out.push.apply(out, block); block = []; } }
    if (block.length) { out.push(block.length); out.push.apply(out, block); }
    out.push(0);
  }
  /* Writer(W, H, { tol, colors }): add whole frames with .add(rgba, delayMs); only the box that changed
     since what is already on screen is stored, and pixels within `tol` of it stay see-through.
     The first frame is dithered (the card's gradients), later ones are not (they would shimmer). */
  function Writer(W, H, opt) {
    opt = opt || {};
    var tol = opt.tol || 0, colors = Math.min(255, opt.colors || 255), frames = [], shown = null, bytes = 0;
    /* `shown` keeps the original colour of each pixel as last painted, so slow fades still repaint once they add up */
    function w16(a, v) { a.push(v & 255, v >> 8 & 255); }
    function encode(rgba, x0, y0, w, h, first) {
      var n = w * h, sub = new Uint8ClampedArray(n * 4), same = first ? null : new Uint8Array(n);
      for (var yy = 0; yy < h; yy++) {
        var a = ((y0 + yy) * W + x0) * 4; sub.set(rgba.subarray(a, a + w * 4), yy * w * 4);
        if (same) for (var xx = 0; xx < w; xx++) {
          var o = a + xx * 4;
          if (Math.abs(rgba[o] - shown[o]) <= tol && Math.abs(rgba[o + 1] - shown[o + 1]) <= tol && Math.abs(rgba[o + 2] - shown[o + 2]) <= tol) same[yy * w + xx] = 1;
        }
      }
      var pal = palette(sub, first ? 256 : colors, same), map = mapper(pal), ncol = pal.length / 3, trans = first ? -1 : ncol;
      var tot = ncol + (first ? 0 : 1), bitsz = 1; while ((1 << bitsz) < tot) bitsz++;
      var tbl = new Uint8Array(3 * (1 << bitsz)); tbl.set(pal);
      var idx = new Uint8Array(n);
      for (var p = 0; p < n; p++) {
        if (same && same[p]) { idx[p] = trans; continue; }
        var r = sub[p * 4], g = sub[p * 4 + 1], b = sub[p * 4 + 2];
        if (first) { var d = BAYER[(Math.floor(p / w) & 3) * 4 + (p % w & 3)]; r = clamp(r + d); g = clamp(g + d); b = clamp(b + d); }
        idx[p] = map(r, g, b);
        var so = ((y0 + Math.floor(p / w)) * W + x0 + p % w) * 4;
        shown[so] = sub[p * 4]; shown[so + 1] = sub[p * 4 + 1]; shown[so + 2] = sub[p * 4 + 2];
      }
      var img = [0x2C]; w16(img, x0); w16(img, y0); w16(img, w); w16(img, h); img.push(0x80 | (bitsz - 1));
      for (var t = 0; t < tbl.length; t++) img.push(tbl[t]);
      lzwEncode(Math.max(2, bitsz), idx, img);
      var body = new Uint8Array(img); bytes += body.length + 8;
      frames.push({ body: body, trans: trans });
    }
    this.add = function (rgba, delay) {
      if (!shown) { shown = new Uint8ClampedArray(W * H * 4); encode(rgba, 0, 0, W, H, true); frames[0].delay = delay; return; }
      var x0 = W, y0 = H, x1 = -1, y1 = -1;
      for (var y = 0; y < H; y++) for (var x = 0, o = y * W * 4; x < W; x++, o += 4) {
        if (Math.abs(rgba[o] - shown[o]) > tol || Math.abs(rgba[o + 1] - shown[o + 1]) > tol || Math.abs(rgba[o + 2] - shown[o + 2]) > tol) {
          if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y;
        }
      }
      if (x1 < 0) { frames[frames.length - 1].delay += delay; return; }
      encode(rgba, x0, y0, x1 - x0 + 1, y1 - y0 + 1, false);
      frames[frames.length - 1].delay = delay;
    };
    this.size = function () { return bytes; };
    this.finish = function () {
      var head = [];
      function s(str) { for (var i = 0; i < str.length; i++) head.push(str.charCodeAt(i)); }
      s('GIF89a'); w16(head, W); w16(head, H); head.push(0, 0, 0);
      head.push(0x21, 0xFF, 11); s('NETSCAPE2.0'); head.push(3, 1, 0, 0, 0);
      var parts = [new Uint8Array(head)];
      frames.forEach(function (f) {
        var g = [0x21, 0xF9, 4, (1 << 2) | (f.trans >= 0 ? 1 : 0)]; w16(g, Math.max(2, Math.round(f.delay / 10))); g.push(f.trans >= 0 ? f.trans : 0, 0);
        parts.push(new Uint8Array(g), f.body);
      });
      parts.push(new Uint8Array([0x3B]));
      var len = parts.reduce(function (n, x) { return n + x.length; }, 0), out = new Uint8Array(len), off = 0;
      parts.forEach(function (x) { out.set(x, off); off += x.length; });
      return out;
    };
  }
  var BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map(function (v) { return (v - 7.5) * 1.1; });
  function clamp(v) { return v < 0 ? 0 : v > 255 ? 255 : v; }

  window.MMGif = { decode: decode, palette: palette, Writer: Writer };
})();
