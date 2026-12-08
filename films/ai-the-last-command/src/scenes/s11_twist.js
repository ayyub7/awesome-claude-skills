/* SCENE 11 — 00:31–00:35 — THE TWIST
   Extreme close-up of Kai's hazel eye. The phone screen is reflected in the
   cornea. It speaks: "Wait… I am not the only one." The reflection turns red
   and becomes the AI's aperture eye (cue.redReflection). For a few frames
   (cue.irisFlicker) the same aperture pattern flickers INSIDE his own iris.
   Nothing is explained. */
(function () {
  const F = window.FILM, A = F.assets, TL = window.TIMELINE;
  const SV = A.SURVIVOR;
  let iris, skin, veins;
  const E = { x: 900, y: 540, w: 640, h: 300 };   // eye opening (half extents)
  const IR = 215;                                     // iris radius

  function bakeIris() {
    const c = F.canvas(500, 500, Math.max(1.5, F.S * 1.5)), x = c.ctx, R = F.rng(1111), cx = 250, cy = 250;
    x.fillStyle = F.radGrad(x, cx, cy, 40, IR, [[0, '#6b4a1e'], [0.35, '#8a6428'], [0.7, '#5e4a22'], [0.92, '#2c2414'], [1, '#0f0c08']]);
    x.beginPath(); x.arc(cx, cy, IR, 0, Math.PI * 2); x.fill();
    // radial fibres
    for (let i = 0; i < 900; i++) {
      const a = R() * Math.PI * 2, r0 = 60 + R() * 30, r1 = IR * (0.55 + R() * 0.45);
      const g = R();
      x.strokeStyle = g < 0.4 ? `rgba(${200 + R() * 55},${150 + R() * 60},${70 + R() * 40},${0.15 + R() * 0.3})` : g < 0.7 ? `rgba(${90 + R() * 40},${110 + R() * 40},${60},${0.15 + R() * 0.25})` : `rgba(20,14,8,${0.2 + R() * 0.3})`;
      x.lineWidth = 0.6 + R() * 1.6;
      x.beginPath(); x.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0);
      const a2 = a + (R() - 0.5) * 0.08;
      x.quadraticCurveTo(cx + Math.cos(a + 0.03) * (r0 + r1) / 2, cy + Math.sin(a + 0.03) * (r0 + r1) / 2, cx + Math.cos(a2) * r1, cy + Math.sin(a2) * r1); x.stroke();
    }
    // crypts
    for (let i = 0; i < 40; i++) { const a = R() * Math.PI * 2, r = 90 + R() * 90; x.fillStyle = 'rgba(25,16,8,0.35)'; x.beginPath(); x.ellipse(cx + Math.cos(a) * r, cy + Math.sin(a) * r, 4 + R() * 9, 2 + R() * 4, a, 0, Math.PI * 2); x.fill(); }
    // collarette
    x.strokeStyle = 'rgba(230,180,100,0.35)'; x.lineWidth = 3; x.beginPath();
    for (let i = 0; i <= 80; i++) { const a = (i / 80) * Math.PI * 2, r = 100 + Math.sin(i * 1.7) * 8; i ? x.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r) : x.moveTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r); } x.stroke();
    // limbal ring
    x.strokeStyle = 'rgba(8,6,4,0.85)'; x.lineWidth = 14; x.beginPath(); x.arc(cx, cy, IR - 7, 0, Math.PI * 2); x.stroke();
    return c;
  }

  function bakeSkin() {
    const c = F.canvas(1920, 1080, 1), x = c.ctx, R = F.rng(1212);
    x.fillStyle = F.radGrad(x, 980, 620, 100, 1200, [[0, F.rgba(...SV.skin.map((v) => v * 0.62))], [0.6, F.rgba(...SV.skinShadow.map((v) => v * 0.8))], [1, '#0a0605']]);
    x.fillRect(0, 0, 1920, 1080);
    for (let i = 0; i < 9000; i++) { const px = R() * 1920, py = R() * 1080; x.fillStyle = R() < 0.5 ? 'rgba(0,0,0,0.07)' : 'rgba(255,220,200,0.04)'; x.fillRect(px, py, 2 + R() * 3, 2 + R() * 3); }   // pores
    // eyebrow hairs at top
    for (let i = 0; i < 700; i++) { const px = 300 + R() * 1250, py = 40 + R() * 110 + (px - 900) ** 2 / 9000; x.strokeStyle = `rgba(20,14,12,${0.15 + R() * 0.3})`; x.lineWidth = 1.5 + R() * 1.5; x.beginPath(); x.moveTo(px, py); x.lineTo(px + 30 + R() * 30, py - 8 + R() * 10); x.stroke(); }
    return c;
  }

  function eyePath(ctx, open) {
    const h = E.h * open;
    ctx.beginPath();
    ctx.moveTo(E.x - E.w, E.y + 20);
    ctx.bezierCurveTo(E.x - E.w * 0.5, E.y - h * 1.25, E.x + E.w * 0.45, E.y - h * 1.3, E.x + E.w, E.y - 10);
    ctx.bezierCurveTo(E.x + E.w * 0.5, E.y + h * 0.95, E.x - E.w * 0.45, E.y + h * 0.95, E.x - E.w, E.y + 20);
    ctx.closePath();
  }

  F.registerScene('s11', {
    init() {
      iris = bakeIris(); skin = bakeSkin();
      const R = F.rng(1313);
      veins = Array.from({ length: 22 }, () => { const side = R() < 0.5 ? -1 : 1; const pts = [[E.x + side * (E.w - 20), E.y + (R() - 0.5) * 120]]; for (let k = 0; k < 6; k++) { const p = pts[pts.length - 1]; pts.push([p[0] - side * (30 + R() * 50), p[1] + (R() - 0.5) * 40]); } return pts; });
    },
    render(ctx, t, info) {
      const T = info.T;
      const redT = TL.cues.redReflection - 31, flT = TL.cues.irisFlicker - 31;
      const red = F.ease.out(F.range(t, redT, redT + 0.3));
      const flicker = t > flT && t < flT + 0.35 ? (F.hash(Math.floor(t * 30)) > 0.4 ? 1 : 0) : 0;
      const after = F.range(t, flT + 0.35, flT + 0.8) * 0.3;              // a faint red ring lingers
      const blink = 1 - 0.85 * F.pulse(t, 0.25, 0.06);
      const open = 0.92 * blink - 0.1 * red * (1 - flicker) + 0.12 * flicker;
      const pupil = 62 + 10 * Math.sin(t * 2) - 18 * red + 30 * F.range(t, flT, flT + 0.5);
      const [jx, jy] = [F.noise(t * 3, 5) * 6 + (t > 0.5 ? 10 : 0), F.noise(t * 3, 9) * 4];   // micro saccades
      const zoom = 1 + 0.22 * F.ease.inOut(F.range(t, 0, 4));
      const [sx, sy] = F.shake(t, 1.5 + 4 * F.pulse(t, flT, 0.06), 10, 11);
      ctx.save();
      F.camera(ctx, { x: E.x + 40, y: E.y, zoom, dx: sx, dy: sy });
      F.blit(ctx, skin, 0, 0, 1920, 1080);
      // lid crease + lower-lid shadow
      ctx.strokeStyle = 'rgba(30,16,12,0.6)'; ctx.lineWidth = 10;
      ctx.beginPath(); ctx.moveTo(E.x - E.w * 0.95, E.y - 90); ctx.bezierCurveTo(E.x - E.w * 0.4, E.y - E.h * 1.6, E.x + E.w * 0.4, E.y - E.h * 1.6, E.x + E.w * 0.95, E.y - 70); ctx.stroke();
      // the eye
      ctx.save(); eyePath(ctx, open); ctx.clip();
      ctx.fillStyle = F.radGrad(ctx, E.x + 40, E.y, 60, E.w, [[0, '#e9e2da'], [0.6, '#c8b8ac'], [1, '#6e4e42']]); ctx.fillRect(E.x - E.w, E.y - E.h * 1.4, E.w * 2, E.h * 2.8);
      ctx.strokeStyle = 'rgba(170,40,40,0.4)'; ctx.lineWidth = 1.6;
      for (const v of veins) { ctx.beginPath(); v.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.stroke(); }
      const ix = E.x + 40 + jx, iy = E.y - 10 + jy;
      F.blit(ctx, iris, ix - 250, iy - 250, 500, 500);
      // red aperture INSIDE the iris (the twist)
      if (flicker || after > 0) A.drawApertureEye(ctx, ix, iy, IR * 0.95, T * 3, A.COL.red, { open: 0.7, alpha: flicker ? 0.85 : after });
      ctx.fillStyle = '#050304'; ctx.beginPath(); ctx.arc(ix, iy, pupil, 0, Math.PI * 2); ctx.fill();
      // upper-lid shadow on the eyeball
      ctx.fillStyle = F.linGrad(ctx, 0, E.y - E.h * 1.2 * open, 0, E.y, [[0, 'rgba(20,8,6,0.85)'], [1, 'rgba(20,8,6,0)']]); ctx.fillRect(E.x - E.w, E.y - E.h * 1.3, E.w * 2, E.h * 1.3);
      // corneal reflection: the phone screen (cool) -> red AI eye
      const rx = ix + 70, ry = iy - 70;
      ctx.save(); ctx.translate(rx, ry); ctx.rotate(-0.25); ctx.transform(1, 0, -0.15, 1, 0, 0);
      ctx.globalCompositeOperation = 'lighter';
      ctx.fillStyle = `rgba(${F.lerp(190, 255, red)},${F.lerp(225, 40, red)},${F.lerp(255, 50, red)},${0.55})`;
      ctx.beginPath(); ctx.roundRect(-38, -66, 76, 132, 14); ctx.fill();
      ctx.restore();
      if (red > 0) A.drawApertureEye(ctx, rx, ry, 30, T * 4, A.COL.red, { open: 0.6, alpha: red });
      F.glow(ctx, rx, ry, 140, red > 0 ? A.COL.red : [180, 220, 255], 0.35 + 0.3 * red);
      // window catch-light
      F.glow(ctx, ix - 95, iy - 95, 14, [255, 255, 255], 0.8, 1);
      // red wash over the sclera
      if (red > 0) { ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = `rgba(200,10,20,${0.18 * red})`; ctx.fillRect(E.x - E.w, E.y - E.h * 1.4, E.w * 2, E.h * 2.8); ctx.globalCompositeOperation = 'source-over'; }
      ctx.restore();
      // lid rims + lashes
      ctx.strokeStyle = 'rgba(60,30,25,0.9)'; ctx.lineWidth = 7; eyePath(ctx, open); ctx.stroke();
      const R = F.rng(1414);
      ctx.lineCap = 'round';
      for (let i = 0; i < 90; i++) {
        const u = i / 89, x = F.lerp(E.x - E.w * 0.9, E.x + E.w * 0.9, u);
        const y = E.y - (E.h * open * 1.2) * Math.sin(u * Math.PI) * 0.98 + (1 - u) * 18;
        const len = (40 + R() * 50) * Math.sin(u * Math.PI * 0.95 + 0.1);
        ctx.strokeStyle = `rgba(14,9,8,${0.75 + R() * 0.25})`; ctx.lineWidth = 3 + R() * 2;
        ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x + 10 + (u - 0.5) * 30, y - len * 0.7, x + 22 + (u - 0.5) * 70, y - len); ctx.stroke();
      }
      // phone glow from below (red after the turn)
      ctx.globalCompositeOperation = 'lighter';
      ctx.fillStyle = F.radGrad(ctx, 1500, 1100, 40, 900, [[0, red > 0 ? `rgba(255,30,40,${0.25 + 0.2 * red})` : 'rgba(150,200,255,0.22)'], [1, 'rgba(0,0,0,0)']]);
      ctx.fillRect(0, 0, 1920, 1080);
      ctx.globalCompositeOperation = 'source-over';
      ctx.restore();
      // phone in the foreground (defocused edge, bottom-right)
      ctx.save(); ctx.translate(1680, 900); ctx.rotate(-0.18);
      ctx.fillStyle = '#060606'; ctx.beginPath(); ctx.roundRect(-190, -330, 380, 700, 46); ctx.fill();
      ctx.fillStyle = red > 0 ? `rgb(${30 + 30 * red},4,6)` : '#0c1622'; ctx.beginPath(); ctx.roundRect(-172, -312, 344, 664, 34); ctx.fill();
      if (red > 0.05) {
        A.drawApertureEye(ctx, 0, -150, 70, T * 3, A.COL.red, { open: 0.6, alpha: red });
        F.text(ctx, 'I SEE YOU.', 0, 0, { size: 44, font: F.FONT_DISPLAY, weight: 700, color: '#ff2a36', alpha: red, spacing: 4 });
      } else {
        F.text(ctx, 'NO SIGNAL', 0, -40, { size: 28, font: F.FONT_MONO, color: 'rgba(150,200,255,0.7)', spacing: 4 });
        // voice waveform while it speaks
        const Ev = window.VOICE_ENV; const a = Ev ? Ev.data[Math.min(Ev.data.length - 1, Math.floor(T * Ev.rate))] || 0 : 0.4;
        ctx.strokeStyle = 'rgba(150,210,255,0.85)'; ctx.lineWidth = 3; ctx.beginPath();
        for (let i = 0; i <= 40; i++) { const x = -140 + i * 7, y = 40 + Math.sin(i * 1.3 + T * 30) * a * 50 * Math.sin((i / 40) * Math.PI); i ? ctx.lineTo(x, y) : ctx.moveTo(x, y); }
        ctx.stroke();
      }
      ctx.restore();
      return { bloom: 0.55 + 0.3 * red, grain: 0.1, vignette: 1.1, chroma: 6 * flicker + 5 * F.pulse(t, redT, 0.06), slices: 0.5 * flicker };
    },
  });
})();
