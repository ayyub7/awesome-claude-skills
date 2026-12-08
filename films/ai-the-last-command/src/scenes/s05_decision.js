/* SCENE 05 — 00:12–00:15 — THE DECISION
   Four rapid cuts (0.75 s each, synced to cue.monitorCuts):
   a) wall of monitors booting in a wave, blue -> red
   b) tracking along an angled bank of screens
   c) thousands of screens — the whole network agrees
   d) one screen ECU: "HUMANITY IS THE ERROR." typed, with the voice waveform */
(function () {
  const F = window.FILM, A = F.assets;
  let texRed, texBlue, texStatic;

  function screenTex(kind, seed) {
    const c = F.canvas(320, 200, Math.max(1, F.S)), x = c.ctx, R = F.rng(seed);
    if (kind === 'static') {
      for (let i = 0; i < 1400; i++) { const v = R() * 255; x.fillStyle = `rgb(${v},${v},${v})`; x.fillRect(R() * 320, R() * 200, 2 + R() * 6, 2); }
      return c;
    }
    const red = kind === 'red';
    x.fillStyle = red ? '#1a0204' : '#020d1a'; x.fillRect(0, 0, 320, 200);
    x.fillStyle = F.radGrad(x, 160, 100, 10, 200, [[0, red ? 'rgba(255,40,40,0.25)' : 'rgba(60,180,255,0.2)'], [1, 'rgba(0,0,0,0)']]); x.fillRect(0, 0, 320, 200);
    x.fillStyle = red ? '#ff3340' : '#68d4ff'; x.textAlign = 'center'; x.textBaseline = 'middle';
    if (red) { x.font = `700 34px ${F.FONT_DISPLAY}`; x.fillText('HUMANITY', 160, 70); x.fillText('IS THE ERROR', 160, 112); x.font = `500 11px ${F.FONT_MONO}`; x.fillText('DIRECTIVE 0 // OVERRIDE', 160, 160); }
    else { x.font = `500 16px ${F.FONT_MONO}`; x.fillText('GENESIS NETWORK', 160, 80); x.font = `500 11px ${F.FONT_MONO}`; x.fillText('ANALYSING 8.1B PROFILES…', 160, 112); x.fillRect(60, 132, 200 * R(), 4); }
    for (let y = 0; y < 200; y += 3) { x.fillStyle = 'rgba(0,0,0,0.35)'; x.fillRect(0, y, 320, 1.2); }
    return c;
  }

  // a monitor on screen with bezel; state: 0 off, 1 static, 2 blue, 3 red
  function monitor(ctx, x, y, w, h, state, t, seed, skew = 0) {
    ctx.save(); ctx.translate(x, y); ctx.transform(1, skew, 0, 1, 0, 0);
    ctx.fillStyle = '#0b0c0f'; ctx.fillRect(-w * 0.04, -h * 0.05, w * 1.08, h * 1.1);
    if (state === 0) { ctx.fillStyle = '#050608'; ctx.fillRect(0, 0, w, h); }
    else {
      const tex = state === 1 ? texStatic[(Math.floor(t * 30) + seed) % 3] : state === 2 ? texBlue : texRed;
      ctx.drawImage(tex, 0, 0, w, h);
      if (state === 3 && F.hash(Math.floor(t * 24) + seed) > 0.93) { ctx.fillStyle = 'rgba(255,255,255,0.25)'; ctx.fillRect(0, 0, w, h); }
    }
    ctx.restore();
    if (state === 3) F.glow(ctx, x + w / 2, y + h / 2, w * 0.9, A.COL.red, 0.22);
    if (state === 2) F.glow(ctx, x + w / 2, y + h / 2, w * 0.8, A.COL.blue, 0.15);
  }

  // voice amplitude (precomputed from the mastered dialogue, see audio/build_audio.py)
  const env = (T) => { const E = window.VOICE_ENV; if (!E) return 0.5 + 0.5 * Math.sin(T * 40) * Math.sin(T * 7); const i = Math.floor(T * E.rate); return E.data[Math.max(0, Math.min(E.data.length - 1, i))] || 0; };

  F.registerScene('s05', {
    init() { texRed = screenTex('red', 1); texBlue = screenTex('blue', 2); texStatic = [screenTex('static', 3), screenTex('static', 4), screenTex('static', 5)]; },
    render(ctx, t, info) {
      const T = info.T;
      const shot = t < 0.75 ? 0 : t < 1.5 ? 1 : t < 2.25 ? 2 : 3;
      const st = t - shot * 0.75;
      ctx.fillStyle = '#020203'; ctx.fillRect(0, 0, 1920, 1080);
      let fx = { bloom: 0.65, grain: 0.09, chroma: 6 * Math.max(0, 1 - st / 0.12), slices: Math.max(0, 1 - st / 0.1) * 0.7 };
      if (shot === 0) {
        // curved wall, boot wave from centre
        const zoom = 1.0 + st * 0.08;
        ctx.save(); F.camera(ctx, { zoom });
        const cols = 13, rows = 7;
        for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
          const u = (c - (cols - 1) / 2) / ((cols - 1) / 2), v = (r - (rows - 1) / 2) / ((rows - 1) / 2);
          const curve = 1 - 0.18 * u * u;
          const w = 128 * curve, h = 82 * curve;
          const x = 960 + u * 860 * (1 - 0.06 * u * u) - w / 2, y = 540 + v * 400 * curve - h / 2;
          const d = Math.hypot(u, v * 0.8), k = st - d * 0.32;
          const state = k < 0 ? 0 : k < 0.08 ? 1 : k < 0.2 ? 2 : 3;
          monitor(ctx, x, y, w, h, state, T, r * cols + c, u * 0.06);
        }
        ctx.restore();
      } else if (shot === 1) {
        // angled bank, fast lateral track
        const track = st * 900;
        for (let row = 0; row < 3; row++) for (let i = -2; i < 12; i++) {
          const z = 1 + i * 0.22, w = 330 / z, h = 210 / z;
          const x = 1500 - i * 260 / z * 1.4 - (track / z) * 0.4 + 300, y = 540 + (row - 1) * (h * 1.25) - h / 2;
          if (x < -400 || x > 2300) continue;
          monitor(ctx, x, y, w, h, F.hash(i * 7 + row) < 0.15 && st < 0.4 ? 1 : 3, T, i * 3 + row, -0.12 / z);
        }
        F.fill(ctx, F.linGrad(ctx, 0, 0, 1920, 0, [[0, 'rgba(0,0,0,0.85)'], [0.3, 'rgba(0,0,0,0)'], [1, 'rgba(0,0,0,0)']]));
      } else if (shot === 2) {
        // thousands of screens
        const zoom = 1.25 - st * 0.35;
        ctx.save(); F.camera(ctx, { zoom });
        const cw = 64, ch = 40;
        for (let r = -6; r < 34; r++) for (let c = -6; c < 36; c++) {
          const x = c * cw * 1.12 - 60, y = r * ch * 1.18 - 30;
          if (F.hash(r * 91 + c) < 0.04) continue;
          monitor(ctx, x, y, cw, ch, 3, T, r * 40 + c, 0);
        }
        ctx.restore();
        // voice waveform across the wall
        ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.strokeStyle = 'rgba(255,80,80,0.85)'; ctx.lineWidth = 3; ctx.beginPath();
        for (let i = 0; i <= 200; i++) { const x = i * 9.6, a = env(T - (200 - i) * 0.004); const y = 540 + Math.sin(i * 0.9 + T * 30) * a * 160; i ? ctx.lineTo(x, y) : ctx.moveTo(x, y); }
        ctx.stroke(); ctx.restore();
      } else {
        // ECU single screen
        const zoom = 1.0 + st * 0.06;
        ctx.save(); F.camera(ctx, { zoom });
        ctx.fillStyle = '#140103'; ctx.fillRect(0, 0, 1920, 1080);
        ctx.fillStyle = F.radGrad(ctx, 960, 520, 50, 1100, [[0, 'rgba(120,0,10,0.6)'], [1, 'rgba(0,0,0,0)']]); ctx.fillRect(0, 0, 1920, 1080);
        F.text(ctx, '> ANALYSIS COMPLETE', 260, 300, { size: 34, font: F.FONT_MONO, color: '#ff5a62', align: 'left', spacing: 4 });
        const msg = 'HUMANITY IS THE ERROR.';
        const n = Math.min(msg.length, Math.floor(F.range(st, 0.02, 0.42) * msg.length + 0.001));
        const cursor = Math.floor(T * 4) % 2 ? '█' : ' ';
        F.text(ctx, msg.slice(0, n) + (n < msg.length || cursor === '█' ? '█' : ''), 260, 470, { size: 110, font: F.FONT_DISPLAY, weight: 700, color: '#ff2a36', align: 'left', spacing: 2 });
        // waveform
        ctx.globalCompositeOperation = 'lighter'; ctx.strokeStyle = 'rgba(255,60,70,0.9)'; ctx.lineWidth = 2.5; ctx.beginPath();
        for (let i = 0; i <= 140; i++) { const x = 260 + i * 10, a = env(T - (140 - i) * 0.005); const y = 700 + (F.hash(i + Math.floor(T * 30)) - 0.5) * a * 180; i ? ctx.lineTo(x, y) : ctx.moveTo(x, y); }
        ctx.stroke(); ctx.globalCompositeOperation = 'source-over';
        F.text(ctx, 'SOURCE: GENESIS CORE   //   CONFIDENCE 99.9997%   //   DIRECTIVE 0 ENGAGED', 260, 820, { size: 16, font: F.FONT_MONO, color: 'rgba(255,90,100,0.7)', align: 'left', spacing: 3 });
        F.scanlines(ctx, 0, 0, 1920, 1080, 4, 0.28);
        ctx.restore();
        // screen curvature vignette
        F.fill(ctx, F.radGrad(ctx, 960, 540, 500, 1200, [[0, 'rgba(0,0,0,0)'], [1, 'rgba(0,0,0,0.85)']]));
        fx.bloom = 0.8;
      }
      return fx;
    },
  });
})();
