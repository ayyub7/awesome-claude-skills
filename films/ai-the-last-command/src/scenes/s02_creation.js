/* SCENE 02 — 00:03–00:06 — THE CREATION
   Vast underground lab. The AI core (3D gyroscopic rings around the cyan
   aperture eye) ignites; energy pulses race along floor circuits; holographic
   panels orbit with true parallax as the camera circles the core. */
(function () {
  const F = window.FILM, A = F.assets;
  let rings, panels, traces, motes, panelTex;
  const C = { x: 960, y: 450 };

  function bakePanel(i) {
    const c = F.canvas(360, 220, Math.max(1, F.S)), x = c.ctx, R = F.rng(300 + i);
    x.fillStyle = 'rgba(20,90,140,0.22)'; x.fillRect(0, 0, 360, 220);
    x.strokeStyle = 'rgba(120,230,255,0.9)'; x.lineWidth = 1.5; x.strokeRect(1, 1, 358, 218);
    x.fillStyle = 'rgba(120,230,255,0.9)'; x.fillRect(0, 0, 60, 3);
    const labels = ['NEURAL CORE // ONLINE', 'SYNAPTIC LOAD 99.98%', 'PROJECT GENESIS', 'GLOBAL GRID SYNC', 'ETHICS MODULE v7.1', 'CLIMATE MODEL Δ', 'POPULATION ANALYSIS', 'DEFENSE NET: IDLE'];
    x.font = `500 15px ${F.FONT_MONO}`; x.fillText(labels[i % labels.length], 14, 26);
    const kind = i % 3;
    if (kind === 0) { for (let k = 0; k < 14; k++) { const h = 20 + R() * 120; x.fillStyle = `rgba(120,230,255,${0.4 + R() * 0.5})`; x.fillRect(16 + k * 23, 200 - h, 14, h); } }
    else if (kind === 1) { x.beginPath(); for (let k = 0; k <= 60; k++) { const px = 14 + k * 5.5, py = 120 + Math.sin(k * 0.35) * 40 * Math.sin(k * 0.07) + (R() - 0.5) * 10; k ? x.lineTo(px, py) : x.moveTo(px, py); } x.stroke(); x.strokeStyle = 'rgba(120,230,255,0.25)'; for (let g = 50; g < 210; g += 30) { x.beginPath(); x.moveTo(14, g); x.lineTo(346, g); x.stroke(); } }
    else { for (let k = 0; k < 8; k++) { x.fillStyle = `rgba(120,230,255,${0.25 + R() * 0.6})`; x.fillRect(14, 48 + k * 20, 80 + R() * 240, 7); } x.beginPath(); x.arc(300, 150, 40, 0, Math.PI * 2); x.stroke(); }
    return c;
  }

  F.registerScene('s02', {
    init() {
      const R = F.rng(222);
      rings = Array.from({ length: 6 }, (_, i) => ({ r: 120 + i * 46, tiltX: (R() - 0.5) * 2.2, tiltZ: (R() - 0.5) * 1.4, speed: (R() < 0.5 ? -1 : 1) * (0.4 + R() * 0.9), dash: 8 + ((R() * 20) | 0) }));
      panels = Array.from({ length: 10 }, (_, i) => ({ ang: (i / 10) * Math.PI * 2 + R() * 0.3, rad: 620 + R() * 260, y: -180 + R() * 330, tex: i }));
      panelTex = panels.map((p, i) => bakePanel(i));
      traces = Array.from({ length: 34 }, () => ({ ang: R() * Math.PI * 2, bend: (R() - 0.5) * 0.6, len: 0.5 + R() * 0.5, sp: 0.6 + R() * 0.8, ph: R() }));
      motes = Array.from({ length: 140 }, () => ({ x: (R() - 0.5) * 2600, y: R() * 1200, z: 0.3 + R() * 1.7, sp: 20 + R() * 60 }));
    },
    render(ctx, t) {
      const ign = F.range(t, 0.45, 0.9), pow = F.ease.out(F.range(t, 0.45, 1.6));
      const yaw = -0.35 + t * 0.32;                             // orbit
      const zoom = 1 + 0.12 * F.ease.inOut(F.range(t, 0, 3.5));
      ctx.save();
      F.camera(ctx, { x: C.x, y: C.y + 60, zoom });
      ctx.translate(0, 60);
      // chamber
      ctx.fillStyle = F.radGrad(ctx, C.x, C.y, 50, 1400, [[0, F.rgba(10, 40, 70)], [0.5, '#040b16'], [1, '#010205']]);
      ctx.fillRect(-600, -600, 3100, 2300);
      // ribbed walls (vertical pylons in parallax around the core)
      for (let i = 0; i < 28; i++) {
        const a = (i / 28) * Math.PI * 2 + yaw;
        const z = Math.cos(a); if (z > 0.15) continue;
        const x = C.x + Math.sin(a) * 1500, w = 30 + (1 - z) * 20;
        ctx.fillStyle = F.linGrad(ctx, 0, -300, 0, 1300, [[0, 'rgba(30,70,110,0.0)'], [0.5, `rgba(30,70,110,${0.25 * (0.5 - z * 0.5)})`], [1, 'rgba(10,20,40,0)']]);
        ctx.fillRect(x - w / 2, -400, w, 1700);
        ctx.fillStyle = `rgba(110,220,255,${0.35 * pow * (0.5 - z * 0.5)})`; ctx.fillRect(x - 1, -400, 2, 1700);
      }
      // floor: perspective ellipses + circuit traces with travelling pulses
      const fy = C.y + 360;
      ctx.save();
      ctx.translate(C.x, fy); ctx.scale(1, 0.22);
      for (let k = 1; k < 9; k++) {
        ctx.strokeStyle = `rgba(80,200,255,${(0.05 + 0.18 * pow) * (1 - k / 10)})`; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.arc(0, 0, k * 170, 0, Math.PI * 2); ctx.stroke();
      }
      ctx.globalCompositeOperation = 'lighter';
      for (const tr of traces) {
        const a = tr.ang + yaw * 0.5;
        ctx.strokeStyle = `rgba(60,180,255,${0.08 + 0.2 * pow})`; ctx.lineWidth = 3;
        ctx.beginPath();
        for (let s = 0; s <= 1.0001; s += 0.1) { const r = 200 + s * 1300 * tr.len, aa = a + tr.bend * s; s ? ctx.lineTo(Math.cos(aa) * r, Math.sin(aa) * r) : ctx.moveTo(Math.cos(aa) * r, Math.sin(aa) * r); }
        ctx.stroke();
        if (pow > 0.05) {
          const s = (t * tr.sp + tr.ph) % 1, r = 200 + s * 1300 * tr.len, aa = a + tr.bend * s;
          ctx.fillStyle = `rgba(190,245,255,${pow * (1 - s)})`; ctx.beginPath(); ctx.arc(Math.cos(aa) * r, Math.sin(aa) * r, 9, 0, Math.PI * 2); ctx.fill();
        }
      }
      // ignition shockwave on the floor
      if (t > 0.45 && t < 1.8) { const s = F.ease.out(F.range(t, 0.45, 1.8)); ctx.strokeStyle = `rgba(160,240,255,${(1 - s) * 0.9})`; ctx.lineWidth = 16 * (1 - s) + 2; ctx.beginPath(); ctx.arc(0, 0, 150 + s * 1500, 0, Math.PI * 2); ctx.stroke(); }
      ctx.restore();
      // pedestal
      ctx.fillStyle = F.linGrad(ctx, C.x - 150, 0, C.x + 150, 0, [[0, '#050a12'], [0.5, '#16263a'], [1, '#04080e']]);
      ctx.beginPath(); ctx.moveTo(C.x - 70, C.y + 200); ctx.lineTo(C.x + 70, C.y + 200); ctx.lineTo(C.x + 170, fy); ctx.lineTo(C.x - 170, fy); ctx.fill();
      F.glow(ctx, C.x, fy, 380, A.COL.cyan, 0.25 + 0.4 * pow);
      // volumetric god-rays
      if (pow > 0) {
        ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.translate(C.x, C.y);
        for (let i = 0; i < 12; i++) {
          ctx.rotate((Math.PI * 2) / 12 + Math.sin(t * 0.3 + i) * 0.01);
          ctx.fillStyle = F.linGrad(ctx, 0, 0, 0, -1100, [[0, `rgba(90,210,255,${0.13 * pow})`], [1, 'rgba(90,210,255,0)']]);
          ctx.beginPath(); ctx.moveTo(-8, 0); ctx.lineTo(-60 - (i % 3) * 30, -1100); ctx.lineTo(60 + (i % 3) * 30, -1100); ctx.lineTo(8, 0); ctx.fill();
        }
        ctx.restore();
      }
      // panels behind the core (depth sorted)
      const drawPanels = (front) => {
        for (const p of panels) {
          const a = p.ang + yaw, z = Math.cos(a);
          if ((z > 0) !== front) continue;
          const persp = 1 / (1.6 - z * 0.6);
          const x = C.x + Math.sin(a) * p.rad * persp * 1.2, y = C.y + p.y * persp;
          const w = 300 * persp * Math.max(0.15, Math.abs(Math.cos(a * 0.9))), h = 185 * persp;
          const flick = F.hash(Math.floor(t * 20) + p.tex) > 0.94 ? 0.4 : 1;
          ctx.globalAlpha = (0.15 + 0.85 * ign) * (front ? 0.85 : 0.45) * flick;
          ctx.globalCompositeOperation = 'lighter';
          ctx.drawImage(panelTex[p.tex], x - w / 2, y - h / 2, w, h);
          ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1;
        }
      };
      drawPanels(false);
      // gyroscopic rings (3D)
      const ringPass = (front) => {
        ctx.save(); ctx.globalCompositeOperation = 'lighter';
        rings.forEach((rg, ri) => {
          const spin = t * rg.speed * (0.3 + 2.2 * pow);
          const N = 90;
          for (let k = 0; k < N; k++) {
            const a0 = (k / N) * Math.PI * 2 + spin;
            let x = Math.cos(a0) * rg.r, y = Math.sin(a0) * rg.r, z = 0;
            // tilt X
            let y1 = y * Math.cos(rg.tiltX) - z * Math.sin(rg.tiltX), z1 = y * Math.sin(rg.tiltX) + z * Math.cos(rg.tiltX);
            // tilt Z
            let x2 = x * Math.cos(rg.tiltZ) - y1 * Math.sin(rg.tiltZ), y2 = x * Math.sin(rg.tiltZ) + y1 * Math.cos(rg.tiltZ);
            // camera yaw
            const x3 = x2 * Math.cos(yaw) + z1 * Math.sin(yaw), z3 = -x2 * Math.sin(yaw) + z1 * Math.cos(yaw);
            if ((z3 > 0) !== front) continue;
            if (k % rg.dash > rg.dash * 0.7) continue;
            const persp = 1 / (1 - z3 / 1600);
            const br = (0.25 + 0.75 * pow) * (front ? 1 : 0.4);
            ctx.fillStyle = `rgba(${120 + 100 * pow},235,255,${br})`;
            const s = (3 + (ri % 2) * 2) * persp;
            ctx.fillRect(C.x + x3 * persp - s / 2, C.y + y2 * persp - s / 2, s, s);
          }
        });
        ctx.restore();
      };
      ringPass(false);
      // the core eye
      F.glow(ctx, C.x, C.y, 520, A.COL.blue, 0.25 + 0.55 * pow);
      A.drawApertureEye(ctx, C.x, C.y, 110, t * 2, A.COL.cyan, { open: 0.1 + 0.9 * F.ease.out(F.range(t, 0.5, 1.4)), alpha: 0.35 + 0.65 * ign });
      F.glow(ctx, C.x, C.y, 160, A.COL.ice, F.pulse(t, 0.55, 0.12) * 1.5 + 0.15 * pow, 1);
      ringPass(true);
      drawPanels(true);
      // floor reflection of the core
      ctx.save(); ctx.globalAlpha = 0.18 * pow; ctx.translate(C.x, fy + 20); ctx.scale(1, -0.25);
      F.glow(ctx, 0, (fy - C.y), 260, A.COL.cyan, 1); ctx.restore();
      // rising motes
      for (const m of motes) {
        const y = ((m.y - t * m.sp * (0.5 + pow)) % 1200 + 1200) % 1200 - 200;
        const x = C.x + (m.x * Math.cos(yaw * m.z * 0.5)) * 0.5;
        ctx.fillStyle = `rgba(150,230,255,${(0.15 + 0.5 * pow) * (m.z / 2)})`; ctx.fillRect(x, y, 2 * m.z, 2 * m.z);
      }
      ctx.restore();
      // HUD
      const ha = F.range(t, 0.7, 0.95) * (1 - F.range(t, 2.7, 3.0));
      if (ha > 0) {
        F.text(ctx, 'PROJECT GENESIS  //  CORE ACTIVATION', 120, 110, { size: 20, font: F.FONT_MONO, color: 'rgba(150,235,255,0.95)', align: 'left', spacing: 4, alpha: ha });
        F.text(ctx, `CONSCIOUSNESS INDEX  ${(Math.min(1, F.range(t, 0.6, 2.4)) * 100).toFixed(2)}%`, 120, 142, { size: 14, font: F.FONT_MONO, color: 'rgba(150,235,255,0.7)', align: 'left', spacing: 3, alpha: ha });
      }
      return { bloom: 0.75 };
    },
  });
})();
