/* ==========================================================================
   MASTER COMPOSITOR — 40 s timeline -> frame.
   renderFrame(T) is a pure function of time: used by the live player
   (synced to the audio clock) and by the offline renderer (frame-exact).
   ========================================================================== */
(function () {
  const F = window.FILM, TL = window.TIMELINE;
  F.TL = TL;

  F.init = async ({ canvas, scale = 1 }) => {
    F.S = scale;
    canvas.width = F.W * scale; canvas.height = F.H * scale;
    F.canvasEl = canvas;
    F.ctx = canvas.getContext('2d', { alpha: false });
    if (document.fonts) {
      try {
        await Promise.all([
          document.fonts.load(`600 40px FilmDisplay`), document.fonts.load(`300 40px FilmDisplayLight`), document.fonts.load(`500 40px FilmMono`),
        ]);
      } catch (e) { /* fall back to system fonts */ }
    }
    F.post.init();
    F.assets.init();
    for (const s of TL.scenes) { const def = F.scenes[s.id]; if (def && def.init) def.init(); }
    F.sceneBuf = F.canvas(F.W, F.H);
    F.ready = true;
  };

  F.sceneIndexAt = (T) => {
    const S = TL.scenes;
    for (let i = 0; i < S.length; i++) if (T < S[i].end) return i;
    return S.length - 1;
  };

  const renderScene = (ctx, i, t) => {
    const sc = TL.scenes[i], def = F.scenes[sc.id];
    ctx.save();
    ctx.setTransform(F.S, 0, 0, F.S, 0, 0);
    ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
    ctx.fillStyle = '#000'; ctx.fillRect(0, 0, F.W, F.H);
    let fx = {};
    if (def) fx = def.render(ctx, t, { dur: sc.end - sc.start, T: sc.start + t, scene: sc }) || {};
    ctx.restore();
    return fx;
  };

  F.renderFrame = (T, opt = {}) => {
    const ctx = F.ctx, S = F.S;
    T = Math.max(0, Math.min(TL.duration - 1e-4, T));
    const i = F.sceneIndexAt(T), sc = TL.scenes[i], t = T - sc.start, tr = sc.in || { type: 'cut', dur: 0 };
    const p = tr.dur > 0 ? F.clamp(t / tr.dur) : 1;
    let fx = renderScene(ctx, i, t);

    // dissolve: previous scene continues underneath and fades out
    if (tr.type === 'dissolve' && p < 1 && i > 0) {
      const prev = TL.scenes[i - 1];
      const b = F.sceneBuf;
      renderScene(b.ctx, i - 1, prev.end - prev.start + t);
      ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.globalAlpha = 1 - F.ease.sine(p); ctx.drawImage(b, 0, 0);
      ctx.restore();
    }

    // post stack
    const bloom = fx.bloom ?? 0.5;
    F.post.bloom(ctx, bloom, fx.bloomThreshold ?? 2);
    let chroma = fx.chroma || 0, slices = fx.slices || 0;
    if (tr.type === 'glitch' && p < 1) { const g = 1 - p; chroma += 14 * g; slices += g; }
    // outgoing glitch: last 0.12 s of a scene whose successor glitches in
    const next = TL.scenes[i + 1];
    if (next && next.in && next.in.type === 'glitch') {
      const rem = sc.end - T; if (rem < 0.12) { const g = 1 - rem / 0.12; chroma += 10 * g; slices += 0.8 * g; }
    }
    if (chroma > 0.4) F.post.chroma(ctx, chroma);
    if (slices > 0.02) F.post.slices(ctx, slices, Math.floor(T * 30) * 13 + 7);

    F.post.grainVignette(ctx, T, fx.grain ?? 0.07, fx.vignette ?? 1);

    ctx.save(); ctx.setTransform(S, 0, 0, S, 0, 0);
    // transition overlays
    if (tr.type === 'flash' && p < 1) { ctx.globalCompositeOperation = 'lighter'; F.fill(ctx, tr.color || 'rgb(200,240,255)', Math.pow(1 - p, 2.2)); ctx.globalCompositeOperation = 'source-over'; }
    if ((tr.type === 'dip' || tr.type === 'fadeFromBlack') && p < 1) F.fill(ctx, '#000', 1 - F.ease.sine(p));
    if (next && next.in && next.in.type === 'dip') { const rem = sc.end - T, d = 0.18; if (rem < d) F.fill(ctx, '#000', F.ease.sine(1 - rem / d)); }
    if (fx.fade) F.fill(ctx, fx.fadeColor || '#000', fx.fade);

    // subtitles (burned in)
    if (opt.subtitles !== false) drawSubtitles(ctx, T);
    ctx.restore();
    return { scene: i, t, id: sc.id };
  };

  function drawSubtitles(ctx, T) {
    for (const s of TL.subtitles) {
      if (T < s.start - 0.1 || T > s.end + 0.15) continue;
      const a = Math.min(F.range(T, s.start - 0.1, s.start + 0.06), 1 - F.range(T, s.end, s.end + 0.15));
      const phone = s.speaker === 'phone';
      ctx.save();
      ctx.globalAlpha = a;
      ctx.font = `500 38px ${F.FONT_DISPLAY}`;
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      if ('letterSpacing' in ctx) ctx.letterSpacing = '1.5px';
      ctx.shadowColor = 'rgba(0,0,0,0.95)'; ctx.shadowBlur = 14; ctx.shadowOffsetY = 2;
      ctx.fillStyle = phone ? 'rgb(255,190,190)' : 'rgb(236,244,250)';
      ctx.fillText(s.text, F.W / 2, F.H - 96);
      ctx.restore();
    }
  }
})();
