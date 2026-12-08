/* SCENE 01 — 00:00–00:03 — THE WORLD OF TOMORROW
   Orbit -> exponential push into a glowing megacity -> punch through cloud
   deck -> descending dolly over the living night city (2.5D parallax). */
(function () {
  const F = window.FILM, A = F.assets;
  let earth, traffic, ships;
  const TARGET = { x: 1010, y: 742 };           // megacity on the Earth texture (screen space)

  function bakeEarth() {
    // visible cap of the planet: centre (960, 2350), radius 1800 -> horizon at y≈550
    const c = F.canvas(1920, 1080, Math.min(3, F.S * 2)), x = c.ctx, R = F.rng(7);
    const cx = 960, cy = 2350, r = 1800;
    x.save(); x.beginPath(); x.arc(cx, cy, r, 0, Math.PI * 2); x.clip();
    x.fillStyle = F.linGrad(x, 0, 550, 0, 1080, [[0, '#0b1830'], [0.3, '#050b18'], [1, '#02050c']]);
    x.fillRect(0, 0, 1920, 1080);
    // continents (very dark, night side)
    for (let i = 0; i < 70; i++) {
      const px = R() * 1920, py = 560 + Math.pow(R(), 0.7) * 520, rr = 40 + R() * 220;
      x.fillStyle = F.radGrad(x, px, py, 0, rr, [[0, 'rgba(22,30,30,0.55)'], [1, 'rgba(22,30,30,0)']]);
      x.beginPath(); x.ellipse(px, py, rr * 1.8, rr * 0.45 * (0.4 + (py - 550) / 530), 0, 0, Math.PI * 2); x.fill();
    }
    // city lights: clusters + the megacity
    const clusters = [[TARGET.x, TARGET.y, 1.0, 900]];
    for (let i = 0; i < 26; i++) clusters.push([R() * 1920, 600 + R() * 470, 0.25 + R() * 0.5, 150 + R() * 300]);
    for (const [px, py, s, n] of clusters) {
      const flat = 0.35 + (py - 550) / 900;
      for (let k = 0; k < n; k++) {
        const a = R() * Math.PI * 2, d = Math.pow(R(), 1.8) * 140 * s;
        const lx = px + Math.cos(a) * d * 1.8, ly = py + Math.sin(a) * d * flat;
        const b = R();
        x.fillStyle = b < 0.75 ? `rgba(255,${180 + R() * 50},${110 + R() * 50},${0.35 + R() * 0.6})` : `rgba(150,220,255,${0.5 + R() * 0.5})`;
        const sz = 0.6 + R() * 1.4; x.fillRect(lx, ly, sz, sz * flat * 1.5);
      }
      x.globalCompositeOperation = 'lighter';
      x.fillStyle = F.radGrad(x, px, py, 0, 120 * s, [[0, `rgba(255,190,120,${0.35 * s})`], [1, 'rgba(255,190,120,0)']]);
      x.beginPath(); x.ellipse(px, py, 220 * s, 120 * s * flat, 0, 0, Math.PI * 2); x.fill();
      x.globalCompositeOperation = 'source-over';
    }
    // highways connecting clusters
    x.strokeStyle = 'rgba(255,190,120,0.18)'; x.lineWidth = 0.8;
    for (let i = 1; i < clusters.length; i++) { const [a, b] = [clusters[i], clusters[(i * 7) % clusters.length]]; x.beginPath(); x.moveTo(a[0], a[1]); x.quadraticCurveTo((a[0] + b[0]) / 2, (a[1] + b[1]) / 2 - 30, b[0], b[1]); x.stroke(); }
    // moonlit cloud swirls
    for (let i = 0; i < 60; i++) {
      const px = R() * 1920, py = 560 + R() * 520, rr = 30 + R() * 120;
      x.fillStyle = F.radGrad(x, px, py, 0, rr, [[0, 'rgba(120,150,200,0.10)'], [1, 'rgba(120,150,200,0)']]);
      x.beginPath(); x.ellipse(px, py, rr * 2.5, rr * 0.4, (R() - 0.5) * 0.3, 0, Math.PI * 2); x.fill();
    }
    x.restore();
    // atmosphere limb
    x.globalCompositeOperation = 'lighter';
    for (const [w, a] of [[70, 0.18], [28, 0.35], [8, 0.7]]) {
      x.strokeStyle = `rgba(80,170,255,${a})`; x.lineWidth = w;
      x.beginPath(); x.arc(cx, cy, r + w * 0.15, Math.PI * 1.08, Math.PI * 1.92); x.stroke();
    }
    // sunrise rim on the right
    x.strokeStyle = x.createLinearGradient(1100, 0, 1920, 0);
    x.strokeStyle.addColorStop(0, 'rgba(255,200,140,0)'); x.strokeStyle.addColorStop(1, 'rgba(255,220,170,0.9)');
    x.lineWidth = 5; x.beginPath(); x.arc(cx, cy, r + 2, Math.PI * 1.55, Math.PI * 1.95); x.stroke();
    return c;
  }

  function drawShip(ctx, x, y, s, dir, t) {
    ctx.save(); ctx.translate(x, y); ctx.scale(s * dir, s);
    ctx.fillStyle = '#0a0f18';
    ctx.beginPath(); ctx.moveTo(60, 0); ctx.lineTo(-40, -12); ctx.lineTo(-60, -4); ctx.lineTo(-60, 6); ctx.lineTo(-40, 12); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#1a2434'; ctx.fillRect(-30, -20, 34, 6); ctx.fillRect(-30, 14, 34, 6);
    ctx.strokeStyle = 'rgba(140,200,255,0.4)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(58, 0); ctx.lineTo(-40, -11); ctx.stroke();
    ctx.restore();
    F.glow(ctx, x - 62 * s * dir, y, 40 * s, [120, 200, 255], 0.9);
    F.glow(ctx, x - 62 * s * dir, y, 12 * s, [255, 255, 255], 0.9, 1);
    if (Math.sin(t * 9) > 0.6) F.glow(ctx, x + 10 * s * dir, y - 14 * s, 8 * s, [255, 60, 60], 1, 1);
  }

  F.registerScene('s01', {
    init() {
      earth = bakeEarth();
      traffic = A.makeTraffic(11, 70, [700, 5000], [120, 900]);
      ships = [{ y: 300, s: 1.3, v: 520, x0: -200, dir: 1 }, { y: 180, s: 0.7, v: -300, x0: 1800, dir: -1 }, { y: 420, s: 2.2, v: 900, x0: -900, dir: 1 }];
    },
    render(ctx, t) {
      const fx = { bloom: 0.6 };
      /* ---------- PHASE A: orbit ---------- */
      if (t < 1.75) {
        const zp = F.ease.expoIn(F.range(t, 0.05, 1.7));
        const zoom = Math.exp(zp * Math.log(9));
        ctx.save();
        // stars drift slowly (far parallax)
        ctx.globalAlpha = 1 - F.range(t, 1.0, 1.5);
        ctx.drawImage(A.stars(), -200 - t * 30, -150 - t * 10, 2400, 1400);
        ctx.globalAlpha = 1;
        ctx.translate(TARGET.x, TARGET.y); ctx.scale(zoom, zoom); ctx.translate(-TARGET.x, -TARGET.y + t * 8);
        F.blit(ctx, earth, 0, 0, 1920, 1080);
        // megacity bloom pulse
        F.glow(ctx, TARGET.x, TARGET.y, 90, [255, 200, 140], 0.5 + 0.2 * Math.sin(t * 5));
        F.glow(ctx, TARGET.x, TARGET.y, 24, [160, 230, 255], 0.8);
        ctx.restore();
        // spacecraft crossing (foreground parallax)
        for (const sh of ships) {
          const sx = sh.x0 + sh.v * t * (1 + zp * 3);
          drawShip(ctx, sx, sh.y + zp * (sh.y - 540) * 2, sh.s * (1 + zp * 2), sh.dir, t);
        }
        // HUD caption
        const ca = F.range(t, 0.25, 0.45) * (1 - F.range(t, 1.15, 1.35));
        if (ca > 0) {
          const str = 'EARTH  ·  2049';
          const n = Math.floor(F.range(t, 0.25, 0.75) * str.length);
          F.text(ctx, str.slice(0, n), 120, 960, { size: 26, font: F.FONT_MONO, color: 'rgba(170,230,255,0.9)', align: 'left', spacing: 6, alpha: ca });
          ctx.fillStyle = `rgba(170,230,255,${0.6 * ca})`; ctx.fillRect(120, 990, 300 * F.range(t, 0.3, 0.8), 1.5);
          F.text(ctx, 'ORBITAL APPROACH — NEO-ARCOLOGY 7', 120, 1018, { size: 15, font: F.FONT_MONO, color: 'rgba(170,230,255,0.6)', align: 'left', spacing: 3, alpha: ca });
        }
      }
      /* ---------- PHASE B: the city ---------- */
      if (t > 1.3) {
        const u = F.range(t, 1.3, 3.6);
        const e = F.ease.inOut(u);
        const cam = { x: F.lerp(-260, 60, e), h: F.lerp(560, 330, e), z: F.lerp(-700, 260, F.ease.out(u)), horizon: F.lerp(640, 760, e) };
        ctx.save();
        ctx.globalAlpha = F.range(t, 1.3, 1.55);
        A.drawNightSky(ctx, cam.horizon, 0);
        // moonlit cloud bank high in the sky
        for (let i = 0; i < 6; i++) {
          const px = ((i * 397 - cam.x * 0.1 - t * 40) % 2600) - 300;
          ctx.globalAlpha = 0.35 * F.range(t, 1.3, 1.6);
          ctx.drawImage(F.puffSprite(30 + i, [90, 120, 170]), px, 80 + (i % 3) * 70, 900, 300);
        }
        ctx.globalAlpha = F.range(t, 1.3, 1.55);
        // searchlights
        ctx.globalCompositeOperation = 'lighter';
        for (let i = 0; i < 4; i++) {
          const bx = 300 + i * 450 - cam.x * 0.4, ang = Math.sin(t * 0.9 + i * 1.7) * 0.35 + (i - 1.5) * 0.08;
          ctx.save(); ctx.translate(bx, cam.horizon + 40); ctx.rotate(ang);
          ctx.fillStyle = F.linGrad(ctx, 0, 0, 0, -900, [[0, 'rgba(140,210,255,0.16)'], [1, 'rgba(140,210,255,0)']]);
          ctx.beginPath(); ctx.moveTo(-6, 0); ctx.lineTo(-70, -900); ctx.lineTo(70, -900); ctx.lineTo(6, 0); ctx.fill();
          ctx.restore();
        }
        ctx.globalCompositeOperation = 'source-over';
        A.drawCity(ctx, cam, { version: 'lit' });
        A.drawBillboards(ctx, cam, t, 1);
        A.drawBeacons(ctx, cam, t, 0.35);
        A.drawTraffic(ctx, cam, traffic, t, 1);
        // ground glow / street haze
        ctx.fillStyle = F.linGrad(ctx, 0, cam.horizon + 100, 0, 1080, [[0, 'rgba(30,60,110,0)'], [1, 'rgba(20,40,80,0.7)']]);
        ctx.fillRect(0, cam.horizon + 100, 1920, 1080);
        ctx.restore();
      }
      /* ---------- cloud punch-through (bridges A -> B) ---------- */
      const cp = F.range(t, 1.05, 1.9);
      if (cp > 0 && cp < 1) {
        const R = F.rng(5);
        for (let i = 0; i < 26; i++) {
          const ang = R() * Math.PI * 2, d0 = R() * 300, sp = 0.6 + R() * 1.2;
          const prog = Math.pow(cp, 1.4) * sp;
          const d = d0 + prog * 1600, sz = 300 + prog * 2200;
          const a = Math.sin(Math.min(1, cp * 1.1) * Math.PI) * 0.75;
          ctx.globalAlpha = a;
          ctx.drawImage(F.puffSprite(100 + i, [120, 150, 200]), 960 + Math.cos(ang) * d - sz / 2, 560 + Math.sin(ang) * d * 0.6 - sz / 2, sz, sz);
        }
        ctx.globalAlpha = 1;
        F.fill(ctx, 'rgba(120,160,215,1)', 0.35 * Math.pow(Math.sin(cp * Math.PI), 3));
      }
      // fast foreground wisps over the city
      if (t > 1.8) {
        for (let i = 0; i < 4; i++) {
          const px = 2200 - ((t - 1.8) * (900 + i * 400) + i * 600) % 3200;
          ctx.globalAlpha = 0.28;
          ctx.drawImage(F.puffSprite(60 + i, [120, 160, 220]), px, 120 + i * 220, 1100, 380);
        }
        ctx.globalAlpha = 1;
      }
      return fx;
    },
  });
})();
