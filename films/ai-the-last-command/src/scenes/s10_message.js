/* SCENE 10 — 00:27–00:31 — THE MESSAGE
   Extreme wide: the dead red city (same layers, blackout version). A colossal
   holographic face, built from a 3D height-field and drawn as scan contours,
   hangs in the sky. The camera flies through the city towards it, ending in
   a close-up. Lips are driven by the real dialogue amplitude (VOICE_ENV). */
(function () {
  const F = window.FILM, A = F.assets;
  const FACE_Z = 6200;

  // face depth field; u in [-1,1] (left/right), v in [-1.25,1.25] (top->bottom)
  function faceZ(u, v, mouth) {
    const w = 0.78 * (v > 0.3 ? 1 - (v - 0.3) * 0.42 : 1);
    const q = (u * u) / (w * w) + (v * v) / (1.22 * 1.22);
    if (q >= 1) return null;
    let z = Math.sqrt(1 - q) * 0.75;
    z += 0.32 * Math.exp(-((u / 0.11) ** 2) - (((v - 0.12) / 0.3) ** 2));          // nose
    z += 0.1 * Math.exp(-(((v + 0.3) / 0.1) ** 2)) * (1 - Math.abs(u));               // brow
    z -= 0.16 * (Math.exp(-(((u - 0.32) / 0.14) ** 2) - (((v + 0.12) / 0.1) ** 2)) + Math.exp(-(((u + 0.32) / 0.14) ** 2) - (((v + 0.12) / 0.1) ** 2))); // sockets
    z += 0.08 * (Math.exp(-(((u - 0.45) / 0.15) ** 2) - (((v - 0.18) / 0.15) ** 2)) + Math.exp(-(((u + 0.45) / 0.15) ** 2) - (((v - 0.18) / 0.15) ** 2))); // cheeks
    z += 0.09 * Math.exp(-((u / 0.22) ** 2) - (((v - 0.56) / 0.07) ** 2));          // lips
    if (Math.abs(u) < 0.17 * (1 - (u / 0.2) ** 2) && Math.abs(v - 0.56) < 0.012 + mouth * 0.07) return null;   // open mouth
    z += 0.08 * Math.exp(-((u / 0.25) ** 2) - (((v - 0.95) / 0.12) ** 2));          // chin
    return z;
  }

  const env = (T) => { const E = window.VOICE_ENV; if (!E) return Math.max(0, Math.sin(T * 13) * Math.sin(T * 3.3)); const i = Math.floor(T * E.rate); return E.data[Math.max(0, Math.min(E.data.length - 1, i))] || 0; };

  F.registerScene('s10', {
    render(ctx, t, info) {
      const T = info.T;
      const e = F.ease.inOut(F.range(t, 0.2, 4.2));
      const cam = { x: 0, h: F.lerp(380, 1200, e), z: F.lerp(-600, 4650, e), horizon: F.lerp(780, 900, e) };
      A.drawNightSky(ctx, cam.horizon, 1);
      // ominous cloud ceiling lit red from below
      for (let i = 0; i < 7; i++) { ctx.globalAlpha = 0.5; ctx.drawImage(F.puffSprite(400 + i, [90, 20, 24]), ((i * 380 + t * 25) % 2600) - 400, 40 + (i % 3) * 90, 1000, 320); }
      ctx.globalAlpha = 1;
      // city under the hologram (fades as the camera flies through it)
      A.drawCity(ctx, cam, { version: 'dark', fadeNear: true });
      A.drawBeacons(ctx, cam, T, 1);
      // ---- hologram face (emissive, projected into the sky) ----
      const d = FACE_Z - cam.z, k = A.CITY_FOCAL / d;
      const fh = F.lerp(2700, 2000, e) * k, cx = 960, cy = cam.horizon + (cam.h - F.lerp(3700, 1850, e)) * k;
      const yaw = Math.sin(t * 0.7) * 0.16 - 0.05, pitch = 0.08 + Math.sin(t * 0.5) * 0.03;
      const mouth = Math.min(1, env(T) * 1.4);
      const flick = F.hash(Math.floor(T * 24)) > 0.92 ? 0.55 : 1;
      const glitchRow = F.hash(Math.floor(T * 12) + 3) > 0.7 ? Math.floor(F.hash(Math.floor(T * 12)) * 70) : -1;
      // projector beams from the towers
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      for (const bx of [-0.9, -0.35, 0.4, 0.95]) {
        const base = A.project(cam, bx * 2600, 700, 4200);
        if (!base) continue;
        ctx.fillStyle = F.linGrad(ctx, base.x, base.y, cx, cy, [[0, 'rgba(90,220,255,0.18)'], [1, 'rgba(90,220,255,0.02)']]);
        ctx.beginPath(); ctx.moveTo(base.x - 4, base.y); ctx.lineTo(base.x + 4, base.y); ctx.lineTo(cx + fh * 0.25 * Math.sign(bx), cy + fh * 0.2); ctx.lineTo(cx, cy - fh * 0.1); ctx.fill();
        F.glow(ctx, base.x, base.y, 40, A.COL.cyan, 0.8, 1);
      }
      F.glow(ctx, cx, cy, fh * 0.9, [40, 140, 220], 0.35 * flick);
      // contours
      ctx.globalCompositeOperation = 'lighter';
      const rows = 70, cols = 90;
      for (let r = 0; r < rows; r++) {
        const v = -1.25 + (2.5 * r) / (rows - 1);
        const scan = 0.5 + 0.5 * Math.sin(v * 6 - T * 5);
        const shiftX = r === glitchRow || r === glitchRow + 1 ? (F.hash(T * 100) - 0.5) * 0.25 * fh : 0;
        ctx.beginPath(); let pen = false;
        for (let c = 0; c <= cols; c++) {
          const u = -1 + (2 * c) / cols;
          const z = faceZ(u, v, mouth);
          if (z === null) { pen = false; continue; }
          const x1 = u * Math.cos(yaw) + z * Math.sin(yaw), z1 = -u * Math.sin(yaw) + z * Math.cos(yaw);
          const y1 = v * Math.cos(pitch) - z1 * Math.sin(pitch);
          const sx = cx + x1 * fh * 0.42 + shiftX, sy = cy + y1 * fh * 0.42;
          if (!pen) { ctx.moveTo(sx, sy); pen = true; } else ctx.lineTo(sx, sy);
        }
        const red = r === glitchRow;
        ctx.strokeStyle = red ? `rgba(255,50,60,${0.9 * flick})` : `rgba(120,230,255,${(0.28 + 0.5 * scan) * flick})`;
        ctx.lineWidth = Math.max(1, fh * 0.0016);
        ctx.stroke();
      }
      // eyes: the aperture motif, cold white-cyan
      for (const s of [-1, 1]) {
        const u = s * 0.32, v = -0.12, z = 0.55;
        const x1 = u * Math.cos(yaw) + z * Math.sin(yaw);
        A.drawApertureEye(ctx, cx + x1 * fh * 0.42, cy + v * fh * 0.42, fh * 0.055, T * 1.5, [150, 235, 255], { open: 0.5, alpha: flick });
      }
      ctx.restore();
      // scan sweep + hologram noise
      const sweepY = ((T * 500) % 1400) - 200;
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      ctx.fillStyle = F.linGrad(ctx, 0, sweepY - 60, 0, sweepY + 60, [[0, 'rgba(90,220,255,0)'], [0.5, 'rgba(90,220,255,0.06)'], [1, 'rgba(90,220,255,0)']]);
      ctx.fillRect(0, sweepY - 60, 1920, 120); ctx.restore();
      F.fill(ctx, 'rgba(40,0,4,1)', 0.12);
      return { bloom: 0.75, grain: 0.1, chroma: glitchRow >= 0 ? 4 : 0, slices: glitchRow >= 0 ? 0.15 : 0 };
    },
  });
})();
