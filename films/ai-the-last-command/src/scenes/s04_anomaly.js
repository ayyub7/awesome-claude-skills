/* SCENE 04 — 00:09–00:12 — THE FIRST ANOMALY
   Extreme close-up of the same civil robot from S3. It freezes; the world
   goes still (dust stops in mid-air). Its aperture eyes flicker blue -> red. */
(function () {
  const F = window.FILM, A = F.assets;
  let bokeh, scratches;

  F.registerScene('s04', {
    init() {
      const R = F.rng(404);
      bokeh = Array.from({ length: 40 }, () => ({ x: R() * 2200 - 140, y: R() * 1100, r: 30 + R() * 110, c: R() < 0.6 ? [255, 200, 140] : R() < 0.5 ? [150, 210, 255] : [255, 240, 220], a: 0.12 + R() * 0.25, v: R() }));
      scratches = Array.from({ length: 50 }, () => [R(), R(), R() * 40 + 8, R() * Math.PI]);
    },
    render(ctx, t) {
      const P = A.ROBOT.civil;
      const T_RED = 1.55;
      const frozen = t > 0.18;
      const redness = F.ease.out(F.range(t, T_RED, T_RED + 0.6));
      const cool = F.range(t, 0.2, 1.4);
      // eye state: blue -> irregular flicker -> red
      let eyeCol = A.COL.cyan, eyeA = 1;
      if (t > 1.05 && t < T_RED) {
        const f = F.hash(Math.floor(t * 30) * 3.1);
        eyeA = f < 0.35 ? 0.05 : 1; eyeCol = f > 0.75 ? A.COL.red : A.COL.cyan;
      } else if (t >= T_RED) { eyeCol = A.COL.red; eyeA = 1 + 0.4 * F.pulse(t, T_RED, 0.08); }
      // camera: slow push in + snap on red
      const push = 1 + 0.16 * F.ease.inOut(F.range(t, 0, 3.4)) + 0.05 * F.ease.out(F.range(t, T_RED, T_RED + 0.25));
      const [sx, sy] = F.shake(t, frozen ? 0.6 : 2, 6, 4);
      // background: defocused city (warm -> cold)
      ctx.fillStyle = F.linGrad(ctx, 0, 0, 0, 1080, [[0, F.rgba(...F.mixColor([150, 120, 100], [30, 36, 46], cool))], [1, F.rgba(...F.mixColor([90, 70, 60], [12, 14, 20], cool))]]);
      ctx.fillRect(0, 0, 1920, 1080);
      for (const b of bokeh) {
        const drift = frozen ? 0.18 : t;                 // background life stops too
        F.glow(ctx, b.x + drift * 30 * (b.v - 0.5), b.y, b.r * 1.6, F.mixColor(b.c, [120, 140, 170], cool), b.a * (1 - cool * 0.6));
      }
      ctx.save();
      F.camera(ctx, { x: 960, y: 500, zoom: push, dx: sx, dy: sy });
      ctx.translate(960, 600);
      const S = 1.72;
      ctx.scale(S, S);
      // micro head-turn before the freeze, then dead still
      ctx.rotate(frozen ? -0.02 : -0.02 + (0.18 - t) * 0.12);
      // ---- head (front view; same design as A.drawRobotFront, detailed) ----
      // neck
      ctx.fillStyle = P.joint; ctx.fillRect(-60, 150, 120, 200);
      for (let i = 0; i < 5; i++) { ctx.fillStyle = i % 2 ? '#2a3038' : '#3a424c'; ctx.fillRect(-70, 170 + i * 26, 140, 12); }
      // cranium shell
      ctx.fillStyle = F.radGrad(ctx, 70, -170, 20, 420, [[0, '#ffffff'], [0.35, P.light], [0.7, P.mid], [1, '#5c6670']]);
      ctx.beginPath();
      ctx.moveTo(-190, 60); ctx.bezierCurveTo(-232, -120, -150, -300, 0, -302); ctx.bezierCurveTo(150, -300, 232, -120, 190, 60);
      ctx.bezierCurveTo(176, 140, 110, 196, 0, 204); ctx.bezierCurveTo(-110, 196, -176, 140, -190, 60); ctx.fill();
      // panel seams
      ctx.strokeStyle = 'rgba(40,50,60,0.55)'; ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.moveTo(0, -302); ctx.lineTo(0, -130); ctx.moveTo(-160, -150); ctx.quadraticCurveTo(0, -190, 160, -150); ctx.moveTo(-150, 70); ctx.quadraticCurveTo(-120, 150, -40, 175); ctx.moveTo(150, 70); ctx.quadraticCurveTo(120, 150, 40, 175); ctx.stroke();
      // cheek vents
      for (const sd of [-1, 1]) for (let i = 0; i < 4; i++) { ctx.fillStyle = 'rgba(30,36,44,0.75)'; ctx.beginPath(); ctx.roundRect(sd * 130 - 22, 40 + i * 17, 44, 7, 3); ctx.fill(); }
      // mouth grille
      ctx.fillStyle = '#20262d'; ctx.beginPath(); ctx.roundRect(-60, 110, 120, 44, 14); ctx.fill();
      for (let i = 0; i < 7; i++) { ctx.fillStyle = '#3c4550'; ctx.fillRect(-52 + i * 15, 116, 6, 32); }
      // bolts + scratches
      for (const [bx, by] of [[-150, -40], [150, -40], [-90, -230], [90, -230]]) { ctx.fillStyle = '#9aa4ae'; ctx.beginPath(); ctx.arc(bx, by, 5, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = '#56606a'; ctx.fillRect(bx - 4, by - 0.7, 8, 1.4); }
      ctx.strokeStyle = 'rgba(80,90,100,0.25)'; ctx.lineWidth = 0.7;
      for (const [u, v, l, a] of scratches) { const px = (u - 0.5) * 300, py = -260 + v * 300; ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(px + Math.cos(a) * l, py + Math.sin(a) * l * 0.3); ctx.stroke(); }
      // cinematic key: hard shadow side (left), cool fill
      ctx.save(); ctx.beginPath();
      ctx.moveTo(-190, 60); ctx.bezierCurveTo(-232, -120, -150, -300, 0, -302); ctx.bezierCurveTo(150, -300, 232, -120, 190, 60);
      ctx.bezierCurveTo(176, 140, 110, 196, 0, 204); ctx.bezierCurveTo(-110, 196, -176, 140, -190, 60); ctx.clip();
      ctx.globalCompositeOperation = 'multiply';
      ctx.fillStyle = F.linGrad(ctx, -240, 0, 200, 0, [[0, 'rgb(40,46,60)'], [0.45, 'rgb(150,160,175)'], [1, 'rgb(255,255,255)']]);
      ctx.fillRect(-320, -340, 640, 700);
      ctx.fillStyle = F.linGrad(ctx, 0, -320, 0, 230, [[0, 'rgb(255,255,255)'], [0.7, 'rgb(200,205,215)'], [1, 'rgb(60,64,72)']]);
      ctx.fillRect(-320, -340, 640, 700);
      ctx.globalCompositeOperation = 'source-over'; ctx.restore();
      // visor band
      ctx.fillStyle = F.linGrad(ctx, 0, -70, 0, 20, [[0, '#04070b'], [0.5, '#0b131c'], [1, '#020305']]);
      ctx.beginPath(); ctx.roundRect(-178, -78, 356, 96, 44); ctx.fill();
      ctx.strokeStyle = 'rgba(200,210,220,0.5)'; ctx.lineWidth = 2; ctx.stroke();
      // eyes: the aperture motif
      for (const sd of [-1, 1]) {
        const ex = sd * 82, ey = -30;
        A.drawApertureEye(ctx, ex, ey, 38, t * (frozen ? 0.4 : 2), eyeCol, { open: t >= T_RED ? 0.35 : 0.9, alpha: Math.min(1, eyeA), blades: 7 });
        F.glow(ctx, ex, ey, 120, eyeCol, 0.35 * Math.min(1.4, eyeA));
      }
      // visor glass reflection
      ctx.fillStyle = 'rgba(255,255,255,0.08)'; ctx.beginPath(); ctx.moveTo(-170, -74); ctx.lineTo(60, -74); ctx.lineTo(10, -40); ctx.lineTo(-170, -40); ctx.fill();
      // red light spill across the face
      if (redness > 0) {
        ctx.globalCompositeOperation = 'lighter';
        ctx.fillStyle = F.radGrad(ctx, 0, -30, 20, 330, [[0, `rgba(255,30,40,${0.35 * redness})`], [1, 'rgba(255,30,40,0)']]);
        ctx.fillRect(-300, -330, 600, 560);
        ctx.globalCompositeOperation = 'source-over';
      }
      ctx.restore();
      // cold desaturating grade as the world goes quiet
      F.fill(ctx, 'rgba(20,30,45,1)', 0.25 * cool);
      // dust motes: drifting, then frozen in mid-air
      const R = F.rng(77), tt = Math.min(t, 0.18);
      for (let i = 0; i < 90; i++) { const px = (R() * 2000 + tt * 60 * R()) % 1920, py = R() * 1080 - tt * 20; ctx.fillStyle = `rgba(255,240,220,${0.25 + R() * 0.4})`; const s = 1 + R() * 2.5; ctx.fillRect(px, py, s, s); }
      return { bloom: 0.45 + 0.35 * redness, chroma: 8 * F.pulse(t, T_RED, 0.06) + (t > 1.05 && t < T_RED && eyeA < 0.5 ? 5 : 0), slices: 0.6 * F.pulse(t, T_RED, 0.05), grain: 0.08 };
    },
  });
})();
