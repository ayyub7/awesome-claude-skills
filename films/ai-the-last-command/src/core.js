/* ==========================================================================
   CORE ENGINE — math, deterministic randomness, canvases, light sprites,
   camera helpers and post-processing. Everything is a pure function of time
   so any frame can be rendered in any order (parallel/offline rendering).
   All drawing uses a 1920x1080 logical space; F.S scales to 4K etc.
   ========================================================================== */
(function () {
  const F = (window.FILM = window.FILM || {});
  F.W = 1920; F.H = 1080; F.S = 1;
  F.scenes = {};
  F.registerScene = (id, def) => { F.scenes[id] = def; };

  /* ---------------- math ---------------- */
  const clamp = (F.clamp = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v));
  F.lerp = (a, b, t) => a + (b - a) * t;
  F.range = (t, a, b) => clamp((t - a) / (b - a));
  F.smooth = (t) => { t = clamp(t); return t * t * (3 - 2 * t); };
  F.ease = {
    inOut: (t) => { t = clamp(t); return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; },
    out: (t) => 1 - Math.pow(1 - clamp(t), 3),
    in: (t) => Math.pow(clamp(t), 3),
    expoOut: (t) => (t >= 1 ? 1 : 1 - Math.pow(2, -10 * clamp(t))),
    expoIn: (t) => (t <= 0 ? 0 : Math.pow(2, 10 * clamp(t) - 10)),
    sine: (t) => -(Math.cos(Math.PI * clamp(t)) - 1) / 2,
  };
  F.pulse = (t, at, w) => Math.exp(-Math.pow((t - at) / w, 2));

  /* ---------------- deterministic randomness ---------------- */
  F.rng = (seed) => {
    let a = seed >>> 0;
    return () => {
      a = (a + 0x6d2b79f5) >>> 0;
      let t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  };
  F.hash = (n) => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
  F.noise = (x, seed = 0) => {
    const i = Math.floor(x), f = x - i, u = f * f * (3 - 2 * f);
    return F.lerp(F.hash(i + seed * 57.3), F.hash(i + 1 + seed * 57.3), u) * 2 - 1;
  };
  F.fbm = (x, seed = 0) => F.noise(x, seed) * 0.6 + F.noise(x * 2.3, seed + 3) * 0.3 + F.noise(x * 5.1, seed + 7) * 0.1;
  F.shake = (t, amp, freq = 18, seed = 1) => [F.fbm(t * freq, seed) * amp, F.fbm(t * freq, seed + 11) * amp];

  /* ---------------- canvases (logical units, scaled by F.S) ---------------- */
  F.canvas = (w, h, s = F.S) => {
    const c = document.createElement('canvas');
    c.width = Math.max(1, Math.round(w * s)); c.height = Math.max(1, Math.round(h * s));
    c.lw = w; c.lh = h;
    const ctx = c.getContext('2d');
    ctx.setTransform(s, 0, 0, s, 0, 0);
    c.ctx = ctx;
    return c;
  };
  F.blit = (ctx, c, x = 0, y = 0, w = c.lw, h = c.lh) => ctx.drawImage(c, x, y, w, h);
  F.rgba = (r, g, b, a = 1) => `rgba(${r | 0},${g | 0},${b | 0},${a})`;
  F.mixColor = (c1, c2, t) => [F.lerp(c1[0], c2[0], t), F.lerp(c1[1], c2[1], t), F.lerp(c1[2], c2[2], t)];

  /* ---------------- light sprites (soft radial glows, cached) ---------------- */
  const spriteCache = {};
  F.glowSprite = (r, g, b, hard = 0) => {
    const key = `${r | 0},${g | 0},${b | 0},${hard}`;
    if (spriteCache[key]) return spriteCache[key];
    const c = F.canvas(128, 128, Math.max(1, F.S));
    const x = c.ctx, gr = x.createRadialGradient(64, 64, 0, 64, 64, 64);
    gr.addColorStop(0, F.rgba(r, g, b, 1));
    gr.addColorStop(hard ? 0.18 : 0.08, F.rgba(r, g, b, hard ? 0.9 : 0.55));
    gr.addColorStop(0.35, F.rgba(r, g, b, 0.16));
    gr.addColorStop(1, F.rgba(r, g, b, 0));
    x.fillStyle = gr; x.fillRect(0, 0, 128, 128);
    return (spriteCache[key] = c);
  };
  /* additive glow at (x,y) radius rad */
  F.glow = (ctx, x, y, rad, col, a = 1, hard = 0) => {
    if (a <= 0.003 || rad <= 0.1) return;
    const s = F.glowSprite(col[0], col[1], col[2], hard);
    const p = ctx.globalAlpha, op = ctx.globalCompositeOperation;
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = p * Math.min(1, a);
    ctx.drawImage(s, x - rad, y - rad, rad * 2, rad * 2);
    ctx.globalAlpha = p; ctx.globalCompositeOperation = op;
  };

  F.linGrad = (ctx, x0, y0, x1, y1, stops) => {
    const g = ctx.createLinearGradient(x0, y0, x1, y1);
    for (const [o, c] of stops) g.addColorStop(o, c);
    return g;
  };
  F.radGrad = (ctx, x, y, r0, r1, stops) => {
    const g = ctx.createRadialGradient(x, y, r0, x, y, r1);
    for (const [o, c] of stops) g.addColorStop(o, c);
    return g;
  };
  F.fill = (ctx, style, a = 1) => {
    ctx.save(); ctx.setTransform(F.S, 0, 0, F.S, 0, 0);
    ctx.globalAlpha = a; ctx.fillStyle = style; ctx.fillRect(-10, -10, F.W + 20, F.H + 20);
    ctx.restore();
  };

  /* 2.5D camera: apply a zoom/pan about a focal point with optional roll */
  F.camera = (ctx, { x = F.W / 2, y = F.H / 2, zoom = 1, rot = 0, dx = 0, dy = 0 }) => {
    ctx.translate(F.W / 2 + dx, F.H / 2 + dy);
    ctx.rotate(rot);
    ctx.scale(zoom, zoom);
    ctx.translate(-x, -y);
  };

  /* soft blurred fog/smoke puff sprites (cached) */
  F.puffSprite = (seed, col = [255, 255, 255]) => {
    const key = 'puff' + seed + col.join();
    if (spriteCache[key]) return spriteCache[key];
    const c = F.canvas(256, 256, 1), x = c.ctx, R = F.rng(seed);
    for (let i = 0; i < 26; i++) {
      const px = 128 + (R() - 0.5) * 120, py = 128 + (R() - 0.5) * 90, r = 30 + R() * 70;
      const g = x.createRadialGradient(px, py, 0, px, py, r);
      g.addColorStop(0, F.rgba(col[0], col[1], col[2], 0.11));
      g.addColorStop(1, F.rgba(col[0], col[1], col[2], 0));
      x.fillStyle = g; x.fillRect(0, 0, 256, 256);
    }
    return (spriteCache[key] = c);
  };

  /* ---------------- text ---------------- */
  F.FONT_DISPLAY = '"FilmDisplay", "Inter Display", "Inter", "Helvetica Neue", Arial, sans-serif';
  F.FONT_LIGHT = '"FilmDisplayLight", "Inter Display", "Inter", "Helvetica Neue", Arial, sans-serif';
  F.FONT_MONO = '"FilmMono", "JetBrains Mono", "DejaVu Sans Mono", Menlo, monospace';
  F.text = (ctx, str, x, y, { size = 40, font = F.FONT_DISPLAY, weight = '', color = '#fff', align = 'center', base = 'middle', spacing = 0, alpha = 1 } = {}) => {
    ctx.save();
    ctx.globalAlpha *= alpha;
    ctx.font = `${weight} ${size}px ${font}`;
    ctx.fillStyle = color; ctx.textAlign = align; ctx.textBaseline = base;
    if ('letterSpacing' in ctx) ctx.letterSpacing = spacing + 'px';
    ctx.fillText(str, x, y);
    ctx.restore();
  };

  /* ==========================================================================
     POST-PROCESSING
     ========================================================================== */
  const post = (F.post = {});
  post.init = () => {
    const W = F.W, H = F.H;
    post.buf = F.canvas(W, H);                 // full-res scratch
    post.buf2 = F.canvas(W, H);
    post.half = F.canvas(W / 2, H / 2, 1);
    post.q = F.canvas(W / 4, H / 4, 1);
    post.e = F.canvas(W / 8, H / 8, 1);
    post.s = F.canvas(W / 16, H / 16, 1);
    // vignette
    post.vig = F.canvas(W, H, 0.5);
    const v = post.vig.ctx;
    v.fillStyle = F.radGrad(v, W / 2, H / 2, H * 0.35, H * 1.05, [[0, 'rgba(0,0,0,0)'], [0.6, 'rgba(0,0,0,0.25)'], [1, 'rgba(0,0,0,0.85)']]);
    v.fillRect(0, 0, W, H);
    // film grain tiles
    post.grain = [];
    for (let k = 0; k < 4; k++) {
      const g = document.createElement('canvas'); g.width = g.height = 256;
      const gx = g.getContext('2d'), id = gx.createImageData(256, 256), R = F.rng(900 + k);
      for (let i = 0; i < id.data.length; i += 4) {
        const n = (R() + R() + R()) / 3 * 255;
        id.data[i] = id.data[i + 1] = id.data[i + 2] = n; id.data[i + 3] = 255;
      }
      gx.putImageData(id, 0, 0); post.grain.push(g);
    }
  };

  /* bloom: progressive downsample (box blur) + self-multiply threshold + additive upsample */
  post.bloom = (ctx, strength = 0.55, threshold = 2) => {
    if (strength <= 0) return;
    const src = ctx.canvas, W = F.W, H = F.H;
    const h = post.half.ctx, q = post.q.ctx, e = post.e.ctx, s = post.s.ctx;
    for (const c of [h, q, e, s]) { c.setTransform(1, 0, 0, 1, 0, 0); c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1; c.imageSmoothingQuality = 'high'; }
    h.drawImage(src, 0, 0, W / 2, H / 2);
    for (let i = 0; i < threshold; i++) { h.globalCompositeOperation = 'multiply'; h.drawImage(post.half, 0, 0); }
    h.globalCompositeOperation = 'source-over';
    q.drawImage(post.half, 0, 0, W / 4, H / 4);
    e.drawImage(post.q, 0, 0, W / 8, H / 8);
    s.drawImage(post.e, 0, 0, W / 16, H / 16);
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalCompositeOperation = 'lighter';
    ctx.imageSmoothingQuality = 'high';
    const cw = src.width, ch = src.height;
    ctx.globalAlpha = strength * 0.45; ctx.drawImage(post.q, 0, 0, cw, ch);
    ctx.globalAlpha = strength * 0.6; ctx.drawImage(post.e, 0, 0, cw, ch);
    ctx.globalAlpha = strength * 0.8; ctx.drawImage(post.s, 0, 0, cw, ch);
    ctx.restore();
  };

  /* RGB split: R channel shifted left, B channel shifted right */
  post.chroma = (ctx, amount) => {
    if (amount < 0.4) return;
    const W = F.W, H = F.H, src = ctx.canvas;
    const a = post.buf.ctx, b = post.buf2.ctx;
    for (const [x, col] of [[a, '#ff0000'], [b, '#00ffff']]) {
      x.save(); x.setTransform(1, 0, 0, 1, 0, 0);
      x.globalCompositeOperation = 'source-over'; x.globalAlpha = 1;
      x.drawImage(src, 0, 0);
      x.globalCompositeOperation = 'multiply'; x.fillStyle = col; x.fillRect(0, 0, src.width, src.height);
      x.restore();
    }
    ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalCompositeOperation = 'source-over'; ctx.fillStyle = '#000'; ctx.fillRect(0, 0, src.width, src.height);
    ctx.globalCompositeOperation = 'lighter';
    const d = amount * F.S;
    ctx.drawImage(post.buf, -d, 0);
    ctx.drawImage(post.buf2, d, 0);
    ctx.restore();
  };

  /* horizontal slice displacement glitch */
  post.slices = (ctx, amount, seed) => {
    if (amount <= 0.01) return;
    const src = ctx.canvas, b = post.buf.ctx, R = F.rng(seed | 0);
    b.save(); b.setTransform(1, 0, 0, 1, 0, 0); b.globalCompositeOperation = 'source-over'; b.globalAlpha = 1;
    b.drawImage(src, 0, 0); b.restore();
    ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0);
    const n = 6 + Math.floor(R() * 10);
    for (let i = 0; i < n; i++) {
      const y = R() * src.height, h = (4 + R() * 70) * F.S, dx = (R() - 0.5) * 180 * amount * F.S;
      ctx.drawImage(post.buf, 0, y, src.width, h, dx, y, src.width, h);
      if (R() < 0.3) { ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = `rgba(255,${R() < 0.5 ? 20 : 220},${R() < 0.5 ? 40 : 255},${0.12 * amount})`; ctx.fillRect(0, y, src.width, h); ctx.globalCompositeOperation = 'source-over'; }
    }
    ctx.restore();
  };

  post.grainVignette = (ctx, T, grain = 0.07, vig = 1) => {
    ctx.save(); ctx.setTransform(F.S, 0, 0, F.S, 0, 0);
    if (vig > 0) { ctx.globalAlpha = vig; ctx.drawImage(post.vig, 0, 0, F.W, F.H); }
    if (grain > 0) {
      const frame = Math.floor(T * 24), g = post.grain[frame % 4];
      ctx.globalCompositeOperation = 'overlay'; ctx.globalAlpha = grain;
      const ox = (F.hash(frame) * 256) | 0, oy = (F.hash(frame + 7) * 256) | 0;
      ctx.translate(-ox, -oy);
      ctx.fillStyle = ctx.createPattern(g, 'repeat');
      ctx.fillRect(0, 0, F.W + 256, F.H + 256);
    }
    ctx.restore();
  };

  /* scanlines (for screens / holograms) */
  F.scanlines = (ctx, x, y, w, h, gap = 4, a = 0.25, col = '0,0,0') => {
    ctx.save(); ctx.fillStyle = `rgba(${col},${a})`;
    for (let yy = y; yy < y + h; yy += gap) ctx.fillRect(x, yy, w, gap / 2);
    ctx.restore();
  };
})();
