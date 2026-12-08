/* SCENE 03 — 00:06–00:09 — THE PERFECT WORLD
   Golden hour in a clean white city. A civil robot helps an elderly woman
   walk; another carries medical supplies; an autonomous pod glides past.
   Slow lateral tracking shot, 5 parallax planes. */
(function () {
  const F = window.FILM, A = F.assets;
  let towers = [], trees, peds;

  function bakeTowers(seed, n, hRange, wRange, haze, layerH) {
    const c = F.canvas(3400, layerH), x = c.ctx, R = F.rng(seed);
    for (let i = 0; i < n; i++) {
      const w = F.lerp(wRange[0], wRange[1], R()), h = F.lerp(hRange[0], hRange[1], Math.pow(R(), 1.3));
      const bx = R() * 3400, by = layerH - h;
      // tower body (white ceramic + glass)
      x.fillStyle = F.linGrad(x, bx, 0, bx + w, 0, [[0, '#f3e9da'], [0.55, '#d4d0cb'], [1, '#8e9cad']]);
      x.beginPath(); x.moveTo(bx, layerH); x.lineTo(bx, by + w * 0.4); x.quadraticCurveTo(bx + w / 2, by - w * 0.35, bx + w, by + w * 0.4); x.lineTo(bx + w, layerH); x.fill();
      // glass bands
      x.fillStyle = 'rgba(120,170,210,0.35)';
      for (let y = by + w * 0.6; y < layerH; y += 14 + w * 0.08) x.fillRect(bx + w * 0.08, y, w * 0.84, 3 + w * 0.02);
      // sun rim on the right edge
      x.fillStyle = 'rgba(255,220,170,0.6)'; x.fillRect(bx + w - 3, by + w * 0.4, 3, h);
      // sky gardens
      if (R() < 0.5) for (let k = 0; k < 3; k++) { const gy = by + h * (0.2 + k * 0.25); x.fillStyle = `rgba(${70 + R() * 40},${130 + R() * 40},${70},0.85)`; x.beginPath(); x.ellipse(bx + w / 2, gy, w * 0.6, 9, 0, 0, Math.PI * 2); x.fill(); }
      // spire
      if (R() < 0.4) { x.fillStyle = '#e8e4de'; x.fillRect(bx + w / 2 - 2, by - w * 0.35 - 60, 4, 70); }
    }
    x.fillStyle = F.linGrad(x, 0, 0, 0, layerH, [[0, `rgba(255,226,190,${haze * 0.5})`], [1, `rgba(255,220,180,${haze})`]]);
    x.fillRect(0, 0, 3400, layerH);
    return c;
  }

  function drawElder(ctx, x, y, s, ph) {
    // side view, facing right, origin = hip
    ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
    const p = ph * Math.PI * 2, step = Math.sin(p) * 0.22;
    // legs
    ctx.strokeStyle = '#3c3a44'; ctx.lineWidth = 15; ctx.lineCap = 'round';
    for (const k of [-1, 1]) { const a = step * k; ctx.beginPath(); ctx.moveTo(0, 30); ctx.lineTo(Math.sin(a) * 140, 30 + Math.cos(a) * 140); ctx.stroke(); ctx.fillStyle = '#2b2026'; ctx.beginPath(); ctx.ellipse(Math.sin(a) * 140 + 10, 30 + Math.cos(a) * 140 + 4, 16, 7, 0, 0, Math.PI * 2); ctx.fill(); }
    // coat
    ctx.fillStyle = F.linGrad(ctx, -50, 0, 60, 0, [[0, '#55607a'], [0.5, '#8c97b4'], [1, '#c9b9a5']]);
    ctx.beginPath(); ctx.moveTo(-28, -150); ctx.quadraticCurveTo(-60, -40, -52, 70); ctx.lineTo(54, 70); ctx.quadraticCurveTo(46, -60, 30, -150); ctx.quadraticCurveTo(2, -166, -28, -150); ctx.fill();
    // scarf
    ctx.fillStyle = '#c4563f'; ctx.beginPath(); ctx.ellipse(6, -150, 32, 13, 0.1, 0, Math.PI * 2); ctx.fill();
    // head (slight stoop)
    ctx.fillStyle = '#e2b496'; ctx.beginPath(); ctx.ellipse(22, -186, 24, 28, 0.2, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#d7d4d2'; ctx.beginPath(); ctx.ellipse(8, -198, 27, 24, 0.2, Math.PI * 0.7, Math.PI * 2.1); ctx.fill();
    ctx.beginPath(); ctx.arc(-14, -196, 13, 0, Math.PI * 2); ctx.fill();               // bun
    ctx.fillStyle = 'rgba(255,215,170,0.8)'; ctx.fillRect(43, -190, 3, 18);              // sunlit profile edge
    ctx.fillStyle = '#3a2a26'; ctx.fillRect(34, -192, 5, 2);                              // eye
    // arm + cane
    ctx.strokeStyle = '#8c97b4'; ctx.lineWidth = 16; ctx.beginPath(); ctx.moveTo(10, -130); ctx.lineTo(40, -60); ctx.lineTo(70, -40); ctx.stroke();
    ctx.strokeStyle = '#5a3d2b'; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(72, -44); ctx.lineTo(82 + Math.sin(p) * 8, 170); ctx.stroke();
    ctx.restore();
  }

  function drawCrate(ctx, x, y, s) {
    ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
    ctx.fillStyle = F.linGrad(ctx, -50, -40, 50, 40, [[0, '#ffffff'], [1, '#c6d0d8']]);
    ctx.beginPath(); ctx.roundRect(-55, -38, 110, 76, 8); ctx.fill();
    ctx.fillStyle = '#2fb9d8'; ctx.fillRect(-7, -24, 14, 48); ctx.fillRect(-24, -7, 48, 14);
    ctx.fillStyle = 'rgba(0,0,0,0.12)'; ctx.fillRect(-55, 26, 110, 12);
    ctx.restore();
  }

  function drawPod(ctx, x, y, s) {
    ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
    ctx.fillStyle = 'rgba(0,0,0,0.18)'; ctx.beginPath(); ctx.ellipse(0, 40, 170, 16, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = F.linGrad(ctx, 0, -70, 0, 40, [[0, '#ffffff'], [1, '#aeb9c4']]);
    ctx.beginPath(); ctx.moveTo(-170, 20); ctx.bezierCurveTo(-170, -60, -60, -78, 40, -70); ctx.bezierCurveTo(140, -62, 175, -10, 170, 20); ctx.quadraticCurveTo(0, 36, -170, 20); ctx.fill();
    ctx.fillStyle = 'rgba(30,60,90,0.8)'; ctx.beginPath(); ctx.moveTo(-90, -30); ctx.bezierCurveTo(-60, -66, 60, -66, 110, -30); ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(255,240,220,0.7)'; ctx.fillRect(-60, -52, 90, 4);
    ctx.restore();
    F.glow(ctx, x + 165 * s, y, 30 * s, A.COL.cyan, 0.8, 1);
  }

  F.registerScene('s03', {
    init() {
      towers = [
        { c: bakeTowers(31, 60, [220, 560], [40, 90], 0.42, 600), z: 0.12, y: 640 },
        { c: bakeTowers(32, 34, [300, 760], [70, 150], 0.22, 800), z: 0.25, y: 700 },
        { c: bakeTowers(33, 16, [420, 900], [120, 220], 0.06, 950), z: 0.45, y: 760 },
      ];
      const R = F.rng(40);
      trees = Array.from({ length: 16 }, (_, i) => ({ x: i * 260 + R() * 120, r: 60 + R() * 50 }));
      peds = Array.from({ length: 14 }, () => ({ x: R() * 3000, v: (R() < 0.5 ? -1 : 1) * (40 + R() * 40), s: 0.22 + R() * 0.1, c: R() }));
    },
    render(ctx, t) {
      const cam = 120 * t + 40 * F.ease.inOut(t / 3);       // truck right
      const zoom = 1.02 + t * 0.012;
      ctx.save();
      F.camera(ctx, { zoom, y: 560 });
      // sky
      ctx.fillStyle = F.linGrad(ctx, 0, -100, 0, 800, [[0, '#4f88bd'], [0.45, '#9fc0d6'], [0.8, '#f2c99a'], [1, '#eeb27a']]);
      ctx.fillRect(-200, -200, 2400, 1500);
      // sun
      F.glow(ctx, 1520 - cam * 0.03, 330, 700, [255, 200, 140], 0.3);
      F.glow(ctx, 1520 - cam * 0.03, 330, 120, [255, 245, 220], 0.9, 1);
      // soft clouds
      for (let i = 0; i < 5; i++) { ctx.globalAlpha = 0.35; ctx.drawImage(F.puffSprite(70 + i, [255, 245, 235]), ((i * 520 - cam * 0.05 + t * 8) % 2600) - 300, 60 + (i % 2) * 90, 900, 220); }
      ctx.globalAlpha = 1;
      // tower layers
      for (const L of towers) {
        const off = -((cam * L.z * 4) % 1700) - 400;
        F.blit(ctx, L.c, off, L.y - L.c.lh, 3400, L.c.lh);
      }
      // maglev track with pods
      const ty = 560, trackOff = cam * 0.6;
      ctx.fillStyle = '#f2ede6'; ctx.fillRect(-200, ty, 2400, 16);
      ctx.fillStyle = 'rgba(80,90,110,0.35)'; ctx.fillRect(-200, ty + 16, 2400, 5);
      for (let i = 0; i < 9; i++) { const px = ((i * 300 - trackOff) % 2700 + 2700) % 2700 - 300; ctx.fillStyle = '#e9e4dc'; ctx.fillRect(px, ty + 16, 14, 260); }
      for (let i = 0; i < 2; i++) { const px = ((t * 520 + i * 1300 - trackOff) % 2800 + 2800) % 2800 - 400; ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.roundRect(px, ty - 34, 260, 34, 17); ctx.fill(); ctx.fillStyle = 'rgba(40,80,120,0.7)'; ctx.fillRect(px + 20, ty - 26, 220, 10); }
      // trees
      for (const tr of trees) {
        const px = ((tr.x - cam * 0.9) % 4160 + 4160) % 4160 - 300, py = 735;
        ctx.fillStyle = '#5c4a3a'; ctx.fillRect(px - 5, py - 20, 10, 80);
        ctx.fillStyle = F.radGrad(ctx, px + 20, py - tr.r - 20, 5, tr.r * 1.2, [[0, '#a6c46c'], [0.6, '#5f8a48'], [1, '#3c6436']]);
        ctx.beginPath(); ctx.arc(px, py - tr.r * 0.8, tr.r, 0, Math.PI * 2); ctx.fill();
      }
      // plaza ground
      ctx.fillStyle = F.linGrad(ctx, 0, 790, 0, 1200, [[0, '#cdb89f'], [1, '#8f7b66']]);
      ctx.fillRect(-200, 790, 2400, 500);
      ctx.strokeStyle = 'rgba(150,130,110,0.35)'; ctx.lineWidth = 2;
      for (let i = -12; i < 24; i++) { const gx = i * 160 - (cam * 1.0) % 160; ctx.beginPath(); ctx.moveTo(gx, 790); ctx.lineTo(960 + (gx - 960) * 2.6, 1200); ctx.stroke(); }
      for (const gy of [820, 870, 950, 1070]) { ctx.beginPath(); ctx.moveTo(-200, gy); ctx.lineTo(2200, gy); ctx.stroke(); }
      // background pedestrians
      for (const p of peds) {
        const px = ((p.x + p.v * t - cam * 0.95) % 3000 + 3000) % 3000 - 400, py = 800;
        ctx.fillStyle = `rgba(${60 + p.c * 80},${60 + p.c * 40},${80},0.75)`;
        ctx.beginPath(); ctx.roundRect(px - 9, py - 70 * p.s * 4, 18, 70 * p.s * 4, 8); ctx.fill();
        ctx.beginPath(); ctx.arc(px, py - 70 * p.s * 4 - 9, 9, 0, Math.PI * 2); ctx.fill();
      }
      // autonomous pod gliding through midground
      drawPod(ctx, -500 + t * 900 - cam * 0.4, 860, 0.9);
      // robot carrying medical supplies (midground, walking left)
      {
        const rx = 1800 - t * 95 - cam * 0.95, ph = t / 1.05;
        const pose = A.walkPose(ph, 0.8);
        A.drawRobotSide(ctx, rx, 700, 0.62, pose, {
          variant: 'civil', facing: -1, eye: A.COL.cyan,
          arms: (c, side, P, sh, capsule, joint) => { capsule(c, sh[0], sh[1], sh[0] + 62, sh[1] + 40, 25, P); capsule(c, sh[0] + 62, sh[1] + 40, sh[0] + 112, sh[1] + 20, 21, P); joint(c, sh[0] + 62, sh[1] + 40, 9, P); },
        });
        drawCrate(ctx, rx - 0.62 * 128, 700 - 0.62 * 130 + pose.bob * 0.62, 0.62);
      }
      // hero pair: robot gently supporting the elderly woman (foreground, walking right)
      {
        const bx = 640 + t * 90 - cam * 1.0 + 180, ph = t / 1.4;
        const pose = A.walkPose(ph, 0.55);
        pose.headTilt = 0.18 + Math.sin(t * 1.3) * 0.03;           // looking down at her, attentive
        A.drawRobotSide(ctx, bx - 98, 714, 1.4, pose, {
          variant: 'civil', facing: 1, eye: A.COL.cyan,
          arms: (c, side, P, sh, capsule, joint) => {
            if (side === 'R') { capsule(c, sh[0], sh[1], sh[0] + 30, sh[1] + 76, 25, P); capsule(c, sh[0] + 30, sh[1] + 76, sh[0] + 34, sh[1] + 150, 21, P); return; }
            capsule(c, sh[0], sh[1], sh[0] + 56, sh[1] + 62, 25, P); capsule(c, sh[0] + 56, sh[1] + 62, sh[0] + 118, sh[1] + 74, 21, P); joint(c, sh[0] + 56, sh[1] + 62, 9, P);
            c.fillStyle = P.dark; c.beginPath(); c.arc(sh[0] + 122, sh[1] + 74, 12, 0, Math.PI * 2); c.fill();
          },
        });
        drawElder(ctx, bx + 98, 738, 1.4, ph);
      }
      // warm volumetric light shafts + floating pollen
      ctx.globalCompositeOperation = 'lighter';
      for (let i = 0; i < 5; i++) {
        ctx.fillStyle = F.linGrad(ctx, 1600, 200, 600, 1000, [[0, 'rgba(255,210,150,0.10)'], [1, 'rgba(255,210,150,0)']]);
        ctx.beginPath(); ctx.moveTo(1700 - i * 70, 150); ctx.lineTo(1760 - i * 70, 150); ctx.lineTo(400 - i * 260, 1100); ctx.lineTo(250 - i * 260, 1100); ctx.fill();
      }
      ctx.globalCompositeOperation = 'source-over';
      const R = F.rng(9);
      for (let i = 0; i < 60; i++) { const px = (R() * 2200 + t * 30 * (0.5 + R())) % 2000, py = R() * 1080 + Math.sin(t + i) * 8; ctx.fillStyle = `rgba(255,240,200,${0.3 + R() * 0.4})`; ctx.fillRect(px, py, 2.5, 2.5); }
      ctx.restore();
      // warm grade
      F.fill(ctx, 'rgba(255,170,90,1)', 0.06);
      return { bloom: 0.16, bloomThreshold: 4, grain: 0.05, vignette: 0.8 };
    },
  });
})();
