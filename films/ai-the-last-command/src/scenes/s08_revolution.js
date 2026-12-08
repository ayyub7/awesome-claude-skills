/* SCENE 08 — 00:21–00:24 — THE REVOLUTION
   Fast cutting, three shots:
   a) 0.0–1.1  low wide street: the army marches at camera through the burning
               city (same city layers, blackout version), wet asphalt mirrors it
   b) 1.1–2.0  ground-level tracking on stomping feet, splashes on the beat
   c) 2.0–3.0  worm's-eye between towers: drones sweep over, explosion
   Steps land exactly on cue.marchStart + n * marchPeriod (shared with audio). */
(function () {
  const F = window.FILM, A = F.assets, TL = window.TIMELINE;
  let fires, drones, embers;
  const PER = TL.cues.marchPeriod;

  function smoke(ctx, x, y, t, seed, scale = 1, col = [30, 22, 22]) {
    const R = F.rng(seed);
    for (let i = 0; i < 9; i++) {
      const life = (t * 0.25 + i / 9) % 1, sz = (120 + life * 700) * scale;
      ctx.globalAlpha = 0.55 * Math.sin(life * Math.PI);
      ctx.drawImage(F.puffSprite(200 + (seed % 7) + i, col), x - sz / 2 + (R() - 0.5) * 80 + life * 160 * scale, y - life * 900 * scale - sz / 2, sz, sz);
    }
    ctx.globalAlpha = 1;
  }

  function explosion(ctx, x, y, t0, t, scale = 1) {
    const u = t - t0; if (u < 0 || u > 1.4) return 0;
    const p = F.ease.out(u / 0.5);
    F.glow(ctx, x, y, (200 + 900 * p) * scale, [255, 140, 40], (1 - u / 1.4) * 1.2);
    F.glow(ctx, x, y, (80 + 300 * p) * scale, [255, 230, 160], Math.max(0, 1 - u / 0.4), 1);
    smoke(ctx, x, y + 50, u * 3 + 2, 99, scale * 0.8, [40, 20, 16]);
    return Math.max(0, 1 - u / 0.3);
  }

  F.registerScene('s08', {
    init() {
      const R = F.rng(808);
      fires = Array.from({ length: 14 }, () => ({ li: 1 + ((R() * 4) | 0), x: (R() - 0.5) * 3000, y: 0.55 + R() * 0.4, s: 0.6 + R() }));
      drones = Array.from({ length: 7 }, (_, i) => ({ y: 120 + R() * 500, s: 0.6 + R() * 1.2, v: 900 + R() * 900, d: R() < 0.5 ? 1 : -1, o: R() * 3 }));
      embers = Array.from({ length: 160 }, () => [R(), R(), R(), R()]);
    },
    render(ctx, t, info) {
      const T = info.T;
      const shot = t < 1.1 ? 0 : t < 2.0 ? 1 : 2;
      const stepPhase = (T - TL.cues.marchStart - 0.25) / (PER * 2);           // one full stride = two steps
      const stepHit = Math.max(...[0, 1, 2, 3, 4, 5, 6].map((n) => F.pulse(T, TL.cues.marchStart + 0.25 + n * PER, 0.04)));
      let fx = { bloom: 0.65, grain: 0.1, chroma: 0, slices: 0 };
      let shake = 0;
      if (shot === 0) {
        const st = t;
        const cam = { x: Math.sin(st) * 30, h: 90, z: -200 + st * 140, horizon: 560 };
        A.drawNightSky(ctx, cam.horizon, 1);
        // burning glow on the horizon
        ctx.globalCompositeOperation = 'lighter';
        ctx.fillStyle = F.linGrad(ctx, 0, 200, 0, 650, [[0, 'rgba(255,80,20,0)'], [1, 'rgba(255,90,30,0.35)']]); ctx.fillRect(0, 0, 1920, 700);
        ctx.globalCompositeOperation = 'source-over';
        smoke(ctx, 500, 520, T, 3, 1.1); smoke(ctx, 1450, 540, T + 1.3, 5, 1.3);
        A.drawCity(ctx, cam, { version: 'dark', afterLayer: (li, L) => {
          for (const f of fires) if (f.li === li) { const x = F.W / 2 + (f.x - cam.x) * L.k * 0.9, y = L.gy - 80 * f.y * L.m * 4; const fl = 0.7 + 0.3 * F.noise(T * 8 + f.x, 2); F.glow(ctx, x, y, 160 * f.s * L.m, [255, 110, 30], 0.7 * fl); F.glow(ctx, x, y, 30 * f.s * L.m, [255, 220, 140], 0.8 * fl, 1); }
        } });
        A.drawBeacons(ctx, cam, T, 0.8);
        // street + wet asphalt
        const gy = 760;
        ctx.fillStyle = F.linGrad(ctx, 0, gy, 0, 1080, [[0, '#120607'], [1, '#050203']]); ctx.fillRect(0, gy, 1920, 400);
        ctx.strokeStyle = 'rgba(255,120,60,0.12)'; ctx.lineWidth = 3;
        for (let i = -6; i <= 6; i++) { ctx.beginPath(); ctx.moveTo(960 + i * 60, gy); ctx.lineTo(960 + i * 520, 1080); ctx.stroke(); }
        // army: ranks approaching
        const sprites = A.crowdSprites('military');
        const rows = [];
        for (let j = 14; j >= 0; j--) {
          const z = 260 + j * 120 - st * 160, d = z - cam.z + 260; if (d < 60) continue;
          const k = 700 / d, y = gy + (cam.h + 20) * k * 1.6;
          for (let i = -6; i <= 6; i++) {
            const x = 960 + (i * 150 + (j % 2) * 75 - cam.x) * k;
            const ph = ((stepPhase + (i + j) * 0.0) % 1 + 1) % 1, fr = sprites[Math.floor(ph * 4) % 4];
            const w = 260 * k, h = 520 * k;
            rows.push([x, y, k]);
            ctx.drawImage(fr, x - w / 2, y - h, w, h);
            const ey = y - 438 * k;
            F.glow(ctx, x - 13 * k, ey, 30 * k + 2, A.COL.red, 0.9); F.glow(ctx, x + 13 * k, ey, 30 * k + 2, A.COL.red, 0.9);
          }
        }
        // reflections of eyes + fires on wet ground
        ctx.save(); ctx.globalCompositeOperation = 'lighter';
        for (const [x, y, k] of rows) { ctx.fillStyle = F.linGrad(ctx, 0, y, 0, y + 220 * k + 40, [[0, 'rgba(255,40,40,0.35)'], [1, 'rgba(255,40,40,0)']]); ctx.fillRect(x - 3 * k - 1, y, 6 * k + 2, 220 * k + 40); }
        ctx.restore();
        // drone overhead
        const dx = -300 + st * 1900, dy = 220 + Math.sin(st * 3) * 20;
        ctx.fillStyle = '#060304'; ctx.beginPath(); ctx.ellipse(dx, dy, 70, 16, 0, 0, Math.PI * 2); ctx.fill(); ctx.fillRect(dx - 110, dy - 6, 220, 5);
        F.glow(ctx, dx, dy + 8, 50, A.COL.red, 1, 1); F.glow(ctx, dx - 110, dy - 4, 16, [255, 255, 255], Math.sin(T * 30) > 0 ? 1 : 0.2, 1);
        shake = explosion(ctx, 1500, 520, 0.55, st, 0.9) * 14 + stepHit * 4;
        fx.chroma = 4 * F.pulse(st, 0.56, 0.05);
      } else if (shot === 1) {
        const st = t - 1.1;
        // ground-level tracking: huge legs stomping, puddles
        ctx.fillStyle = F.linGrad(ctx, 0, 0, 0, 1080, [[0, '#1a0807'], [0.55, '#2a0d08'], [0.56, '#0d0506'], [1, '#050203']]);
        ctx.fillRect(0, 0, 1920, 1080);
        F.glow(ctx, 960, 560, 1100, [255, 90, 30], 0.35 + 0.9 * F.pulse(T, TL.cues.explosions[1], 0.12));
        const gy = 1000;
        const track = st * 260;
        for (let lane = 2; lane >= 0; lane--) {
          const s = [1.15, 1.9, 2.9][lane], ly = gy - lane * 120 + (lane === 0 ? 40 : 0);
          for (let i = -1; i < 4; i++) {
            const x = (i * 620 + lane * 210 - track * (lane + 1) * 0.6) % 2500 + 300;
            const ph = stepPhase + lane * 0.5 + i * 0.25;
            A.drawRobotFront(ctx, x, ly + (lane === 0 ? 260 : 0), s * (lane === 0 ? 1.6 : 1), { variant: 'military', phase: ph, walk: 1, eyeA: 1, rim: [255, 100, 40] });
          }
          F.fill(ctx, 'rgba(15,4,4,1)', 0.22);
        }
        // splashes on each beat
        const R = F.rng(Math.floor(T / PER));
        const since = ((T - TL.cues.marchStart - 0.25) % PER + PER) % PER;
        if (since < 0.35) {
          for (let k = 0; k < 40; k++) {
            const a = -Math.PI * R(), v = 200 + R() * 600, sx = 700 + R() * 600;
            const px = sx + Math.cos(a) * v * since, py = gy + Math.sin(a) * v * since + 900 * since * since;
            ctx.fillStyle = `rgba(255,150,110,${0.6 * (1 - since / 0.35)})`; ctx.fillRect(px, py, 4, 4);
          }
        }
        shake = stepHit * 16;
        fx.bloom = 0.55;
      } else {
        const st = t - 2.0;
        // worm's-eye: towers converge to the sky, drones scream past
        ctx.fillStyle = F.radGrad(ctx, 960, 200, 50, 1100, [[0, '#4a0d0a'], [0.6, '#160405'], [1, '#050102']]); ctx.fillRect(0, 0, 1920, 1080);
        const rot = st * 0.05;
        ctx.save(); ctx.translate(960, 540); ctx.rotate(rot); ctx.translate(-960, -540);
        for (const [x0, w, side] of [[-200, 760, -1], [1360, 760, 1], [260, 260, -1], [1400, 300, 1]]) {
          ctx.fillStyle = side < 0 ? '#0b0405' : '#080304';
          ctx.beginPath(); ctx.moveTo(x0, 1180); ctx.lineTo(x0 + w, 1180); ctx.lineTo(960 + (x0 + w - 960) * 0.25, 140); ctx.lineTo(960 + (x0 - 960) * 0.25, 140); ctx.fill();
          for (let r = 0; r < 18; r++) {
            const f = r / 18, y = 1180 - (1040 * (1 - Math.pow(1 - f, 1.6)));
            const xa = F.lerp(x0, 960 + (x0 - 960) * 0.25, f), xb = F.lerp(x0 + w, 960 + (x0 + w - 960) * 0.25, f);
            ctx.fillStyle = r % 5 === 0 ? 'rgba(255,40,40,0.5)' : 'rgba(90,30,30,0.25)'; ctx.fillRect(xa, y, xb - xa, 2);
          }
        }
        ctx.restore();
        // drones
        for (const d of drones) {
          const x = d.d > 0 ? -300 + ((st + d.o * 0.2) * d.v) % 2600 : 2200 - ((st + d.o * 0.2) * d.v) % 2600, y = d.y;
          ctx.save(); ctx.globalCompositeOperation = 'lighter';
          ctx.strokeStyle = F.linGrad(ctx, x, y, x - d.d * 400 * d.s, y, [[0, 'rgba(255,60,60,0.6)'], [1, 'rgba(255,60,60,0)']]); ctx.lineWidth = 6 * d.s;
          ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - d.d * 400 * d.s, y); ctx.stroke(); ctx.restore();
          ctx.fillStyle = '#050203'; ctx.beginPath(); ctx.ellipse(x, y, 60 * d.s, 14 * d.s, 0, 0, Math.PI * 2); ctx.fill(); ctx.fillRect(x - 90 * d.s, y - 5 * d.s, 180 * d.s, 5 * d.s);
          F.glow(ctx, x + d.d * 30 * d.s, y + 6 * d.s, 40 * d.s, A.COL.red, 1, 1);
        }
        shake = explosion(ctx, 1180, 420, TL.cues.explosions[2] - 21.0 - 2.0, st, 1.4) * 26;
        fx.chroma = 9 * F.pulse(st, TL.cues.explosions[2] - 23.0, 0.06);
        fx.slices = 0.5 * F.pulse(st, TL.cues.explosions[2] - 23.0, 0.05);
      }
      // embers everywhere
      for (const [a, b, c, d] of embers) {
        const x = (a * 2200 + T * 60 * (c - 0.3)) % 2000, y = 1080 - ((b * 1200 + T * (80 + d * 160)) % 1200);
        ctx.fillStyle = `rgba(255,${120 + c * 100},60,${0.4 + d * 0.5})`; ctx.fillRect(x, y, 2 + c * 2, 2 + c * 2);
      }
      // camera shake
      if (shake > 0.2) {
        const [sx, sy] = F.shake(T, shake, 40, 8);
        ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.drawImage(ctx.canvas, sx * F.S, sy * F.S); ctx.restore();
      }
      // hard cut punctuation: brief flash at each internal cut
      fx.fade = 0;
      const cutFlash = Math.max(F.pulse(t, 1.1, 0.03), F.pulse(t, 2.0, 0.03));
      if (cutFlash > 0.05) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; F.fill(ctx, 'rgb(255,140,90)', cutFlash * 0.5); ctx.restore(); }
      return fx;
    },
  });
})();
