/* SCENE 07 — 00:18–00:21 — THE AWAKENING
   Terraced underground hangar. Start tight on the front rank, eyes dark.
   Red eyes ignite in synchronised waves travelling back through the ranks
   while the camera pulls back and cranes up to reveal thousands. */
(function () {
  const F = window.FILM, A = F.assets;
  const ROWS = 44, COLS = 28, FOCAL = 900, ROW_Z = 170, COL_X = 175;

  F.registerScene('s07', {
    render(ctx, t) {
      const e = F.ease.inOut(F.range(t, 0.15, 3.3));
      const cam = { z: F.lerp(-60, -1700, e), h: F.lerp(380, 1150, e), x: F.lerp(40, 0, e), horizon: F.lerp(520, 330, e) };
      const sprites = A.crowdSprites('military');
      // hangar background
      ctx.fillStyle = F.linGrad(ctx, 0, 0, 0, 1080, [[0, '#050102'], [0.5, '#0c0204'], [1, '#030102']]);
      ctx.fillRect(0, 0, 1920, 1080);
      // ceiling trusses with red work lights
      for (let i = 0; i < 16; i++) {
        const z = 300 + i * 520, d = z - cam.z; if (d < 50) continue;
        const k = FOCAL / d, y = cam.horizon + (cam.h - 1500) * k;
        ctx.fillStyle = `rgba(30,8,10,${Math.min(1, k * 2)})`; ctx.fillRect(0, y - 8 * k, 1920, 16 * k);
        for (let j = -4; j <= 4; j++) { const x = 960 + (j * 700 - cam.x) * k; F.glow(ctx, x, y + 10 * k, 90 * k + 4, [255, 40, 30], 0.6 * F.range(t, 0.2, 0.6)); }
      }
      const eyeOn = (j, i) => {                       // wave travels back through the ranks
        const ign = 0.35 + j * 0.042 + Math.abs(i) * 0.004;
        if (t < ign) return 0;
        const flash = F.pulse(t, ign + 0.02, 0.05) * 1.2;
        const wave = 0.65 + 0.35 * Math.sin(j * 0.55 - t * 9 + i * 0.12);
        return Math.min(1.6, F.range(t, ign, ign + 0.08) * wave + flash);
      };
      for (let j = ROWS - 1; j >= 0; j--) {
        const z = 400 + j * ROW_Z, d = z - cam.z; if (d < 60) continue;
        const k = FOCAL / d, terrace = j * 26;
        const gy = cam.horizon + (cam.h - terrace) * k;
        if (gy - 520 * k > 1100) continue;
        // terrace edge
        ctx.fillStyle = `rgba(60,10,14,${Math.min(0.9, 0.3 + k)})`; ctx.fillRect(0, gy, 1920, Math.max(1, 6 * k));
        for (let i = -COLS / 2; i <= COLS / 2; i++) {
          const wx = i * COL_X + (j % 2 ? COL_X / 2 : 0);
          const x = 960 + (wx - cam.x) * k;
          if (x < -200 * k || x > 1920 + 200 * k) continue;
          const on = eyeOn(j, i);
          const breathe = Math.sin(t * 2 + i + j) * 2;
          if (k > 1.1) {
            A.drawRobotFront(ctx, x, gy, k, { variant: 'military', eyeA: on, eye: A.COL.red, rim: [255, 40, 40], rimA: 0.5 + on * 0.5, walk: 0 });
          } else {
            const w = 260 * k, h = 520 * k;
            const sp = sprites[0];
            ctx.drawImage(sp, x - w / 2, gy - h + breathe * k, w, h);
            if (on > 0.01) {
              const ey = gy - 438 * k + breathe * k;
              if (k > 0.25) { F.glow(ctx, x - 13 * k, ey, 34 * k + 2, A.COL.red, 0.9 * on); F.glow(ctx, x + 13 * k, ey, 34 * k + 2, A.COL.red, 0.9 * on); }
              ctx.fillStyle = `rgba(255,60,60,${Math.min(1, on)})`;
              ctx.fillRect(x - 17 * k, ey - 1.5 * k, 10 * k + 0.8, 3 * k + 0.8); ctx.fillRect(x + 7 * k, ey - 1.5 * k, 10 * k + 0.8, 3 * k + 0.8);
            }
          }
        }
        // depth fog between ranks
        if (j % 4 === 0) { ctx.fillStyle = `rgba(20,2,4,${0.12})`; ctx.fillRect(0, 0, 1920, gy); }
      }
      // volumetric haze + floor glow
      ctx.globalCompositeOperation = 'lighter';
      ctx.fillStyle = F.linGrad(ctx, 0, 0, 0, 1080, [[0, 'rgba(80,0,8,0)'], [1, `rgba(120,0,10,${0.25 * F.range(t, 0.4, 2)})`]]);
      ctx.fillRect(0, 0, 1920, 1080);
      ctx.globalCompositeOperation = 'source-over';
      const clank = [0.35, 1.05, 1.75, 2.45].reduce((m, c) => m + F.pulse(t, c, 0.05), 0);
      return { bloom: 0.7, grain: 0.09, chroma: 2.5 * clank };
    },
  });
})();
