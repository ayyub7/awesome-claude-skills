/* SCENE 12 — 00:35–00:40 — THE FINAL SHOCK
   Total black. One red digital eye — the same aperture as the core in S2 —
   slowly opens (cue.eyeOpen). On cue.finalImpact the line slams in:
   "THE FUTURE WAS NEVER OURS." Hold to the last frame. Silence. */
(function () {
  const F = window.FILM, A = F.assets, TL = window.TIMELINE;

  F.registerScene('s12', {
    render(ctx, t, info) {
      const T = info.T;
      const o0 = TL.cues.eyeOpen - 35, hit = TL.cues.finalImpact - 35;
      ctx.fillStyle = '#000'; ctx.fillRect(0, 0, 1920, 1080);
      const lid = F.ease.inOut(F.range(t, o0, o0 + 1.3));              // eyelid aperture opening
      const ex = 960, ey = 430, R = 175;
      const impact = F.pulse(t, hit, 0.05);
      const [sx, sy] = F.shake(t, 10 * Math.max(0, 1 - (t - hit) / 0.5) * (t > hit ? 1 : 0), 30, 12);
      if (t > o0) {
        ctx.save(); ctx.translate(sx, sy);
        // thin slit first, then the lid opens vertically
        const slitA = F.range(t, o0, o0 + 0.25);
        F.glow(ctx, ex, ey, 520 + 200 * lid, A.COL.crimson, 0.25 * slitA + 0.25 * impact);
        ctx.fillStyle = `rgba(255,40,50,${slitA})`; ctx.fillRect(ex - 320 * slitA, ey - 1, 640 * slitA, 2);
        if (lid > 0) {
          ctx.save();
          ctx.beginPath(); ctx.ellipse(ex, ey, 300, Math.max(1, R * 1.15 * lid), 0, 0, Math.PI * 2); ctx.clip();
          const breathe = 0.55 + 0.1 * Math.sin(t * 2.2) + 0.2 * impact;
          A.drawApertureEye(ctx, ex, ey, R, T * 0.8, A.COL.red, { open: breathe, alpha: 1 });
          F.scanlines(ctx, ex - 320, ey - 220, 640, 440, 3, 0.35);
          ctx.restore();
          // lid edges
          ctx.strokeStyle = `rgba(255,50,60,${0.8})`; ctx.lineWidth = 2;
          ctx.beginPath(); ctx.ellipse(ex, ey, 300, Math.max(1, R * 1.15 * lid), 0, 0, Math.PI * 2); ctx.stroke();
        }
        // digital artifacts crawling around the eye
        const Rn = F.rng(Math.floor(T * 15));
        for (let i = 0; i < 12 * lid; i++) { ctx.fillStyle = `rgba(255,40,50,${0.2 + Rn() * 0.4})`; ctx.fillRect(ex + (Rn() - 0.5) * 760, ey + (Rn() - 0.5) * 380, 4 + Rn() * 40, 2); }
        ctx.restore();
      }
      // the line
      if (t > hit - 0.02) {
        const u = t - hit;
        const s = 1 + 0.08 * Math.exp(-u * 10);
        const a = Math.min(1, u / 0.06);
        ctx.save(); ctx.translate(960 + sx, 790 + sy); ctx.scale(s, s);
        ctx.font = `600 78px ${F.FONT_DISPLAY}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        if ('letterSpacing' in ctx) ctx.letterSpacing = '10px';
        ctx.shadowColor = 'rgba(255,30,40,0.9)'; ctx.shadowBlur = 30 + 60 * Math.exp(-u * 5);
        ctx.globalAlpha = a; ctx.fillStyle = '#ff2a36';
        ctx.fillText('THE FUTURE WAS NEVER OURS.', 0, 0);
        ctx.shadowBlur = 0; ctx.fillStyle = `rgba(255,220,220,${0.35 * Math.exp(-u * 4)})`; ctx.fillText('THE FUTURE WAS NEVER OURS.', 0, 0);
        ctx.restore();
      }
      // film title, quiet, last beat
      const ta = F.range(t, hit + 1.1, hit + 1.7);
      if (ta > 0) F.text(ctx, 'A I :   T H E   L A S T   C O M M A N D', 960, 905, { size: 20, font: F.FONT_MONO, color: 'rgba(200,190,190,0.55)', alpha: ta, spacing: 4 });
      return { bloom: 0.8 + 0.6 * impact, grain: 0.08, vignette: 1, chroma: 10 * impact, slices: 0.6 * impact };
    },
  });
})();
