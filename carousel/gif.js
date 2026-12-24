/* A small animated GIF writer, so a visitor's picture is made on their own device.
   const g = gif(w, h, delay in hundredths of a second); g.learn(pixels) for a few sample
   frames, then g.add(pixels) for every frame, then g.done() for a Blob. */
export function gif(w, h, delay) {
  const out = []; let page = new Uint8Array(65536), at = 0;
  const byte = (b) => { if (at === 65536) { out.push(page); page = new Uint8Array(65536); at = 0; } page[at++] = b; };
  const word = (n) => { byte(n & 255); byte(n >> 8 & 255); };
  const text = (s) => { for (const c of s) byte(c.charCodeAt(0)); };
  const CLEAR = 255;                                   /* this palette slot means "same as the last frame" */
  const count = new Uint32Array(32768); let pal = null, seen = null, before = null;

  function learn(px) {
    for (let i = 0; i < px.length; i += 4) count[px[i] >> 3 << 10 | px[i + 1] >> 3 << 5 | px[i + 2] >> 3]++;
  }

  /* median cut: keep splitting the box with the widest spread of colors */
  function palette() {
    const all = []; for (let i = 0; i < 32768; i++) if (count[i]) all.push([(i >> 10) * 8 + 4, (i >> 5 & 31) * 8 + 4, (i & 31) * 8 + 4, Math.sqrt(count[i])]);
    const box = (list) => {
      let axis = 0, wide = -1, weight = 0; list.forEach((c) => { weight += c[3]; });
      for (let k = 0; k < 3; k++) { let lo = 255, hi = 0; list.forEach((c) => { if (c[k] < lo) lo = c[k]; if (c[k] > hi) hi = c[k]; }); if (hi - lo > wide) { wide = hi - lo; axis = k; } }
      return { list, axis, weight, score: wide * Math.sqrt(weight) };
    };
    const boxes = [box(all)];
    while (boxes.length < CLEAR) {
      let b = 0; boxes.forEach((x, i) => { if (x.score > boxes[b].score) b = i; });
      const { list, axis, weight, score } = boxes[b]; if (list.length < 2 || !score) break;
      list.sort((p, q) => p[axis] - q[axis]); let sum = 0, cut = 1;
      for (let i = 0; i < list.length - 1; i++) { sum += list[i][3]; cut = i + 1; if (sum >= weight / 2) break; }
      boxes.splice(b, 1, box(list.slice(0, cut)), box(list.slice(cut)));
    }
    return boxes.map(({ list, weight }) => [0, 1, 2].map((k) => Math.round(list.reduce((s, c) => s + c[k] * c[3], 0) / weight)));
  }

  function begin() {
    pal = palette(); seen = new Int16Array(262144).fill(-1);
    text('GIF89a'); word(w); word(h); byte(0xf7); byte(0); byte(0);
    for (let i = 0; i < 256; i++) (pal[i] || [0, 0, 0]).forEach(byte);
    byte(0x21); byte(0xff); byte(11); text('NETSCAPE2.0'); byte(3); byte(1); word(0); byte(0);   /* loop forever */
  }
  function nearest(r, g, b) {
    const key = r >> 2 << 12 | g >> 2 << 6 | b >> 2; if (seen[key] >= 0) return seen[key];
    let best = 0, far = 1e9;
    for (let i = 0; i < pal.length; i++) { const p = pal[i], x = p[0] - r, y = p[1] - g, z = p[2] - b, d = x * x * 2 + y * y * 4 + z * z * 3; if (d < far) { far = d; best = i; } }
    return seen[key] = best;
  }

  const GRID = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((v) => (v - 7.5) * .9);
  const fit = (v) => (v < 0 ? 0 : v > 255 ? 255 : v);
  function add(px) {
    if (!pal) begin();
    const now = new Uint8Array(w * h), send = new Uint8Array(w * h);
    for (let y = 0, i = 0; y < h; y++) for (let x = 0; x < w; x++, i++) {
      const d = GRID[(y & 3) << 2 | x & 3], q = i * 4;
      now[i] = nearest(fit(px[q] + d), fit(px[q + 1] + d), fit(px[q + 2] + d));
      send[i] = before && before[i] === now[i] ? CLEAR : now[i];
    }
    before = now;
    byte(0x21); byte(0xf9); byte(4); byte(5); word(delay); byte(CLEAR); byte(0);
    byte(0x2c); word(0); word(0); word(w); word(h); byte(0);
    squeeze(send);
  }

  /* LZW, the GIF kind */
  const next = new Int16Array(4096 * 256);
  function squeeze(data) {
    const block = new Uint8Array(255); let size = 0, bits = 0, held = 0, wide = 9, free = 258;
    const flush = () => { byte(size); for (let i = 0; i < size; i++) byte(block[i]); size = 0; };
    const code = (c) => { bits |= c << held; held += wide; while (held >= 8) { block[size++] = bits & 255; bits >>>= 8; held -= 8; if (size === 255) flush(); } };
    byte(8); next.fill(0); code(256); let p = data[0];
    for (let i = 1; i < data.length; i++) {
      const c = data[i], k = p << 8 | c;
      if (next[k]) { p = next[k]; continue; }
      code(p);
      if (free < 4096) { next[k] = free; if (free === 1 << wide) wide++; free++; } else { code(256); next.fill(0); wide = 9; free = 258; }
      p = c;
    }
    code(p); code(257); if (held) { block[size++] = bits & 255; if (size === 255) flush(); } if (size) flush(); byte(0);
  }

  return { learn, add, done() { byte(0x3b); out.push(page.slice(0, at)); return new Blob(out, { type: 'image/gif' }); } };
}
