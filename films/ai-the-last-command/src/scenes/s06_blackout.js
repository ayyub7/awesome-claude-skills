/* SCENE 06 — 00:15–00:18 — BLACKOUT
   High aerial over the SAME city from S1 (same baked layers). Power dies in
   waves from the centre outwards (cue.blackoutWaves): towers flicker and go
   dark one after another, street grids die, transformers spark. Only red
   emergency beacons remain. Slow descending crane. */
(function () {
  const F = window.FILM, A = F.assets, TL = window.TIMELINE;
  let streets, traffic, waves;

  F.registerScene('s06', {
    init() {
      const R = F.rng(606);
      waves = TL.cues.blackoutWaves.map((c) => c - 15.0);
      streets = Array.from({ length: 26 }, (_, i) => ({ z: 700 + i * 180 + R() * 60, ph: R() * 100, warm: R() < 0.7 }));
      traffic = A.makeTraffic(66, 50, [800, 5000], [20, 260]);
    },
    render(ctx, t) {
      const e = F.ease.inOut(F.range(t, 0, 3.3));
      const cam = { x: F.lerp(-120, 60, e), h: F.lerp(1500, 1050, e), z: F.lerp(-900, -380, e), horizon: F.lerp(250, 300, e) };
      // when does building/street at screen-x sx die? centre first, outward
      const offAt = (sx, salt) => {
        const d = Math.min(1, Math.abs(sx - 960) / 1100);
        const wi = Math.min(waves.length - 1, Math.floor(d * waves.length * 0.999 + F.hash(salt) * 0.9));
        return waves[wi] + F.hash(salt * 3.7) * 0.3;
      };
      const state = (tOff, salt) => {               // 0 = lit, 1 = dark; flicker before death
        if (t < tOff - 0.16) return 0;
        if (t < tOff) return F.hash(Math.floor(t * 40) + salt) > 0.5 ? 1 : 0;
        return 1;
      };
      const mood = F.ease.inOut(F.range(t, 0.3, 2.6));
      A.drawNightSky(ctx, cam.horizon, mood);
      // street grid on the ground plane (aerial)
      for (let i = streets.length - 1; i >= 0; i--) {
        const s = streets[i];
        const p = A.project(cam, 0, 0, s.z); if (!p) continue;
        const y = p.y; if (y > 1200) continue;
        for (let k = -40; k <= 40; k++) {
          const wx = k * 260 + (s.ph % 260);
          const q = A.project(cam, wx, 0, s.z); if (q.x < -20 || q.x > 1940) continue;
          const dead = state(offAt(q.x, i * 100 + k), i * 100 + k);
          if (dead >= 1) continue;
          F.glow(ctx, q.x, y, 10 * q.k + 2, s.warm ? [255, 170, 90] : [160, 210, 255], 0.5, 1);
        }
        // avenue lines
        const dead = state(offAt(960, i * 13), i * 13);
        if (dead < 1) { ctx.fillStyle = s.warm ? 'rgba(255,160,80,0.22)' : 'rgba(140,200,255,0.18)'; ctx.fillRect(0, y - 1, 1920, Math.max(1, 3 * p.k)); }
      }
      A.drawCity(ctx, cam, {
        version: 'lit',
        off: (li, bi, b, sx) => state(offAt(sx, li * 1000 + bi), li * 1000 + bi),
      });
      // traffic dies with the grid
      const trafficA = 1 - F.range(t, waves[1], waves[4]);
      if (trafficA > 0) A.drawTraffic(ctx, cam, traffic, t + 4, trafficA);
      A.drawBeacons(ctx, cam, t, 0.5 + 0.5 * mood);
      // transformer sparks at each wave
      waves.forEach((w, wi) => {
        const R = F.rng(70 + wi);
        for (let k = 0; k < 3; k++) {
          const tt = w + R() * 0.25, x = 960 + (R() - 0.5) * (300 + wi * 360), y = 450 + R() * 500;
          const a = F.pulse(t, tt, 0.05);
          if (a > 0.02) { F.glow(ctx, x, y, 160, [170, 220, 255], a); F.glow(ctx, x, y, 30, [255, 255, 255], a, 1); }
        }
      });
      // red emergency haze rising
      ctx.globalCompositeOperation = 'lighter';
      ctx.fillStyle = F.linGrad(ctx, 0, 300, 0, 1080, [[0, 'rgba(120,0,10,0)'], [1, `rgba(140,0,12,${0.35 * mood})`]]);
      ctx.fillRect(0, 0, 1920, 1080);
      ctx.globalCompositeOperation = 'source-over';
      // whole-frame dimming as the grid fails
      F.fill(ctx, '#000', 0.35 * mood);
      const [sx, sy] = F.shake(t, 3 * waves.reduce((m, w) => m + F.pulse(t, w, 0.06), 0), 30, 6);
      if (sx || sy) { ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalCompositeOperation = 'source-over'; ctx.drawImage(ctx.canvas, sx * F.S, sy * F.S); ctx.restore(); }
      return { bloom: 0.6, grain: 0.09, chroma: 3 * waves.reduce((m, w) => m + F.pulse(t, w, 0.05), 0) };
    },
  });
})();
