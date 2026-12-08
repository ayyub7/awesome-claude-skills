/* ==========================================================================
   SHARED ASSET LIBRARY — the film's visual identity.
   Every scene pulls from here so the city, robots, survivor and the AI's
   "aperture eye" stay identical from shot to shot.
     • City: 5 baked parallax layers (lit + blackout versions), same seed
       everywhere -> the S1 city is literally the city that dies in S6/S10.
     • Robot: one rig, two finishes (civil white ceramic / military gunmetal),
       same helmet, visor slit, twin aperture eyes and chest core.
     • AI aperture eye: the core (S2), the robot iris (S4), the reflection (S11)
       and the final eye (S12) are the same drawing in different colours.
   ========================================================================== */
(function () {
  const F = window.FILM;
  const A = (F.assets = {});

  /* ---------------- palette / identity bible ---------------- */
  A.COL = {
    cyan: [90, 220, 255], ice: [190, 240, 255], blue: [40, 120, 255],
    warm: [255, 196, 130], white: [255, 255, 255],
    red: [255, 36, 48], crimson: [190, 10, 24], orange: [255, 120, 40],
  };
  A.ROBOT = {
    civil: { light: '#f4f7fa', mid: '#c3ccd5', dark: '#68737e', joint: '#1d232a', visor: '#0b1016' },
    military: { light: '#5a6169', mid: '#2a2f35', dark: '#0e1013', joint: '#060708', visor: '#030304' },
  };
  A.SURVIVOR = {
    skin: [196, 146, 112], skinShadow: [92, 58, 44], hair: [26, 20, 18],
    hoodie: [58, 62, 68], jacket: [64, 70, 48], iris: [122, 84, 44],
    name: 'KAI — 24, dark tousled hair, olive field jacket over charcoal hoodie, dirt on left cheek, hazel-brown eyes',
  };

  /* ==========================================================================
     CITY — 5 baked parallax layers, lit + dark (blackout) variants
     ========================================================================== */
  const CITY_LAYERS = [
    { z: 5200, w: 3600, h: 560, n: 90, bw: [26, 70], bh: [70, 440], win: 1.6, haze: 0.72 },
    { z: 3600, w: 3600, h: 680, n: 66, bw: [36, 100], bh: [110, 600], win: 2.1, haze: 0.55 },
    { z: 2500, w: 3600, h: 800, n: 46, bw: [56, 140], bh: [150, 740], win: 2.7, haze: 0.38 },
    { z: 1700, w: 3600, h: 940, n: 32, bw: [84, 200], bh: [220, 900], win: 3.4, haze: 0.22 },
    { z: 1150, w: 3600, h: 1080, n: 20, bw: [130, 290], bh: [320, 1050], win: 4.2, haze: 0.1 },
  ];
  A.CITY_FOCAL = 1000;

  function drawBuilding(lit, dark, R, L, x, bw, bh) {
    const H = L.h, y = H - bh;
    const tone = 8 + R() * 10;
    // body
    for (const [ctx, isDark] of [[lit, false], [dark, true]]) {
      const top = isDark ? [tone * 0.6, tone * 0.5, tone * 0.7] : [tone + 4, tone + 10, tone + 26];
      const bot = isDark ? [3, 2, 4] : [4, 7, 16];
      ctx.fillStyle = F.linGrad(ctx, 0, y, 0, H, [[0, F.rgba(...top)], [1, F.rgba(...bot)]]);
      // setback tiers
      ctx.fillRect(x, y, bw, bh);
      // edge rim (cool city glow / red emergency glow)
      ctx.fillStyle = isDark ? 'rgba(120,10,14,0.35)' : 'rgba(110,190,255,0.22)';
      ctx.fillRect(x + bw - 2, y, 2, bh);
      ctx.fillStyle = isDark ? 'rgba(40,0,0,0.25)' : 'rgba(80,140,255,0.08)';
      ctx.fillRect(x, y, 2, bh);
    }
    // crown / spire
    const crown = R();
    let spireTop = y;
    if (crown < 0.35) {
      const sw = bw * (0.15 + R() * 0.2), sh = 20 + R() * bh * 0.25;
      for (const [ctx, isDark] of [[lit, false], [dark, true]]) {
        ctx.fillStyle = isDark ? '#060305' : '#0b1222';
        ctx.fillRect(x + bw / 2 - sw / 2, y - sh, sw, sh);
        ctx.fillRect(x + bw / 2 - 1, y - sh - 30 - R() * 40, 2, 40);
      }
      spireTop = y - sh - 60;
    } else if (crown < 0.6) {
      // stepped crown with light band
      const steps = 2 + ((R() * 3) | 0);
      for (let s = 0; s < steps; s++) {
        const sw = bw * (1 - (s + 1) * 0.22), sh = 14 + R() * 18;
        const sy = y - (s + 1) * sh;
        for (const [ctx, isDark] of [[lit, false], [dark, true]]) {
          ctx.fillStyle = isDark ? '#070406' : '#0c1426';
          ctx.fillRect(x + (bw - sw) / 2, sy, sw, sh);
          if (!isDark) { ctx.fillStyle = 'rgba(120,220,255,0.55)'; ctx.fillRect(x + (bw - sw) / 2, sy, sw, 1.5); }
        }
        spireTop = sy;
      }
    }
    // windows
    const ws = L.win, gap = ws * 0.75;
    const style = R();
    const warmish = R() < 0.55;
    const litP = 0.12 + R() * 0.4;
    for (let wy = y + ws * 2; wy < H - ws * 2; wy += ws + gap) {
      const rowOn = R() < 0.9;
      for (let wx = x + ws; wx < x + bw - ws * 1.5; wx += ws + gap * (style < 0.3 ? 0.4 : 1)) {
        const on = rowOn && R() < litP;
        if (on) {
          const v = R();
          lit.fillStyle = warmish
            ? (v < 0.7 ? `rgba(255,${190 + R() * 40},${120 + R() * 60},${0.55 + R() * 0.45})` : `rgba(200,230,255,${0.5 + R() * 0.4})`)
            : (v < 0.7 ? `rgba(${140 + R() * 60},${210 + R() * 40},255,${0.5 + R() * 0.45})` : `rgba(255,220,170,${0.6})`);
          lit.fillRect(wx, wy, ws * (style < 0.3 ? 1.6 : 1), ws * 0.8);
        }
        if (R() < 0.012) { dark.fillStyle = `rgba(255,${20 + R() * 30},30,${0.5 + R() * 0.4})`; dark.fillRect(wx, wy, ws, ws * 0.8); }
      }
    }
    // horizontal LED bands on some towers
    if (R() < 0.25) {
      const by = y + bh * (0.15 + R() * 0.5);
      lit.fillStyle = R() < 0.5 ? 'rgba(80,230,255,0.75)' : 'rgba(255,90,200,0.6)';
      lit.fillRect(x, by, bw, 2);
    }
    // beacon (stays alive in the blackout — red)
    const beacon = R() < 0.6 ? { x: x + bw / 2, y: spireTop - 2 } : null;
    return { x, y: Math.min(y, spireTop) - 6, w: bw, h: H - Math.min(y, spireTop) + 6, beacon, cx: x + bw / 2, top: y };
  }

  A.buildCity = () => {
    A.city = CITY_LAYERS.map((L, li) => {
      const R = F.rng(1000 + li * 77);
      const lit = F.canvas(L.w, L.h), dark = F.canvas(L.w, L.h);
      const buildings = [], billboards = [];
      // place buildings left->right with overlap
      let x = -20;
      const avg = L.w / L.n;
      const list = [];
      while (x < L.w) {
        const bw = F.lerp(L.bw[0], L.bw[1], R());
        let bh = F.lerp(L.bh[0], L.bh[1], Math.pow(R(), 1.6));
        // skyline massing: taller towards the centre (downtown)
        const dc = Math.min(1, Math.abs(x + bw / 2 - L.w / 2) / (L.w / 2));
        bh *= 0.55 + 0.75 * Math.pow(1 - dc, 1.5);
        list.push([x, bw, Math.min(bh, L.h - 10)]);
        x += avg * (0.45 + R() * 0.7);
      }
      // draw taller first? draw in random order so overlaps vary
      list.sort((a, b) => b[2] - a[2]);
      for (const [bx, bw, bh] of list) {
        const b = drawBuilding(lit.ctx, dark.ctx, R, L, bx, bw, bh);
        buildings.push(b);
        if (li >= 2 && R() < 0.22 && bh > L.h * 0.35) {
          billboards.push({ x: bx + bw * 0.1, y: L.h - bh * (0.45 + R() * 0.3), w: bw * 0.8, h: bw * 0.8 * (0.5 + R() * 0.5), hue: R(), seed: R() * 1000 });
        }
      }
      // atmospheric haze baked at the bottom of each layer
      for (const [ctx, col] of [[lit.ctx, [28, 52, 96]], [dark.ctx, [40, 4, 8]]]) {
        ctx.fillStyle = F.linGrad(ctx, 0, L.h * 0.25, 0, L.h, [[0, F.rgba(...col, 0)], [0.7, F.rgba(...col, L.haze * 0.6)], [1, F.rgba(...col, Math.min(1, L.haze + 0.35))]]);
        ctx.fillRect(0, 0, L.w, L.h);
      }
      return { ...L, lit, dark, buildings, billboards };
    });
  };

  /* project a world point (wx, wy up from ground, z) with camera {x,h,z,horizon} */
  A.project = (cam, wx, wy, z) => {
    const d = z - cam.z;
    if (d <= 1) return null;
    const k = A.CITY_FOCAL / d;
    return { x: F.W / 2 + (wx - cam.x) * k, y: (cam.horizon ?? 760) + (cam.h - wy) * k, k };
  };

  /* draw the layered city. opts.off(li, bi, b) -> 0..1 blackout amount per building */
  A.drawCity = (ctx, cam, opts = {}) => {
    const version = opts.version || 'lit';
    const horizon = cam.horizon ?? 760;
    for (let li = 0; li < A.city.length; li++) {
      const L = A.city[li];
      const d = L.z - cam.z;
      if (d <= 40) continue;
      const m = L.z / d;                    // natural size at cam.z = 0
      const k = A.CITY_FOCAL / d;
      const cx = F.W / 2 - cam.x * k;
      const gy = horizon + cam.h * k;       // ground line on screen
      const left = cx - (L.w * m) / 2, top = gy - L.h * m;
      if (left > F.W || left + L.w * m < 0) continue;
      const fa = opts.fadeNear ? F.clamp((d - 250) / 1100) : 1;
      if (fa <= 0) continue;
      ctx.globalAlpha = fa;
      ctx.drawImage(version === 'dark' ? L.dark : L.lit, left, top, L.w * m, L.h * m);
      ctx.globalAlpha = 1;
      if (opts.off && version === 'lit') {
        const S = F.S;
        for (let bi = 0; bi < L.buildings.length; bi++) {
          const b = L.buildings[bi];
          const f = opts.off(li, bi, b, left + b.cx * m, top + b.top * m);
          if (f <= 0) continue;
          ctx.globalAlpha = Math.min(1, f);
          ctx.drawImage(L.dark, b.x * S, b.y * S, b.w * S, b.h * S, left + b.x * m, top + b.y * m, b.w * m, b.h * m);
          ctx.globalAlpha = 1;
        }
      }
      if (opts.afterLayer) opts.afterLayer(li, { left, top, m, k, gy });
    }
  };

  /* red beacons for every building (alive in blackout, blinking) */
  A.drawBeacons = (ctx, cam, t, alpha = 1, onlyLayers) => {
    const horizon = cam.horizon ?? 760;
    A.city.forEach((L, li) => {
      if (onlyLayers && !onlyLayers.includes(li)) return;
      const d = L.z - cam.z; if (d <= 40) return;
      const m = L.z / d, k = A.CITY_FOCAL / d;
      const left = F.W / 2 - cam.x * k - (L.w * m) / 2, top = horizon + cam.h * k - L.h * m;
      L.buildings.forEach((b, bi) => {
        if (!b.beacon) return;
        const blink = 0.35 + 0.65 * Math.pow(0.5 + 0.5 * Math.sin(t * 3.1 + bi * 1.7 + li), 6);
        const x = left + b.beacon.x * m, y = top + b.beacon.y * m;
        if (x < -20 || x > F.W + 20) return;
        F.glow(ctx, x, y, (6 + li * 3) * m * 1.4, A.COL.red, alpha * blink, 1);
      });
    });
  };

  /* animated holographic billboards attached to the city layers */
  A.drawBillboards = (ctx, cam, t, alpha = 1) => {
    const horizon = cam.horizon ?? 760;
    A.city.forEach((L, li) => {
      if (!L.billboards.length) return;
      const d = L.z - cam.z; if (d <= 40) return;
      const m = L.z / d, k = A.CITY_FOCAL / d;
      const left = F.W / 2 - cam.x * k - (L.w * m) / 2, top = horizon + cam.h * k - L.h * m;
      for (const b of L.billboards) {
        const x = left + b.x * m, y = top + b.y * m, w = b.w * m, h = b.h * m;
        if (x > F.W || x + w < 0) continue;
        const flick = 0.75 + 0.25 * Math.sin(t * 20 + b.seed) * (F.hash(Math.floor(t * 12) + b.seed) > 0.9 ? 1 : 0.1);
        const col = b.hue < 0.5 ? [70, 220, 255] : b.hue < 0.8 ? [255, 70, 200] : [255, 200, 90];
        ctx.save();
        ctx.globalAlpha = alpha * 0.55 * flick;
        ctx.fillStyle = F.rgba(...col, 0.35);
        ctx.fillRect(x, y, w, h);
        ctx.globalCompositeOperation = 'lighter';
        ctx.strokeStyle = F.rgba(...col, 0.9); ctx.lineWidth = Math.max(1, 1.5 * m);
        ctx.strokeRect(x, y, w, h);
        // animated content: bars / sine
        ctx.beginPath();
        for (let i = 0; i <= 20; i++) {
          const px = x + (w * i) / 20, py = y + h * 0.5 + Math.sin(i * 0.8 + t * 4 + b.seed) * h * 0.28;
          i ? ctx.lineTo(px, py) : ctx.moveTo(px, py);
        }
        ctx.stroke();
        ctx.restore();
        F.glow(ctx, x + w / 2, y + h / 2, w * 0.9, col, alpha * 0.25 * flick);
      }
    });
  };

  /* city sky (night) */
  A.drawNightSky = (ctx, horizon, mood = 0) => {
    // mood 0 = living city (blue/cyan glow), 1 = blackout (black/crimson)
    const topC = F.mixColor([3, 6, 16], [2, 1, 3], mood);
    const midC = F.mixColor([10, 24, 58], [14, 3, 6], mood);
    const hzC = F.mixColor([40, 80, 140], [70, 8, 12], mood);
    ctx.fillStyle = F.linGrad(ctx, 0, 0, 0, horizon, [[0, F.rgba(...topC)], [0.6, F.rgba(...midC)], [1, F.rgba(...hzC)]]);
    ctx.fillRect(-50, -50, F.W + 100, horizon + 400);
  };

  /* flying vehicle lanes */
  A.makeTraffic = (seed, n, zr = [900, 4800], hr = [150, 900]) => {
    const R = F.rng(seed);
    return Array.from({ length: n }, () => ({
      z: F.lerp(zr[0], zr[1], R()), h: F.lerp(hr[0], hr[1], R()),
      x0: (R() - 0.5) * 6000, v: (R() < 0.5 ? -1 : 1) * (300 + R() * 700),
      warm: R() < 0.5, big: R() < 0.15,
    }));
  };
  A.drawTraffic = (ctx, cam, lanes, t, alpha = 1) => {
    for (const c of lanes) {
      const span = 7000;
      let wx = ((c.x0 + c.v * t + span * 10) % span) - span / 2 + cam.x;
      const p = A.project(cam, wx, c.h, c.z);
      if (!p || p.x < -100 || p.x > F.W + 100) continue;
      const s = p.k, dir = Math.sign(c.v);
      // light trail
      const len = Math.abs(c.v) * 0.12 * s;
      ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = alpha;
      ctx.strokeStyle = F.linGrad(ctx, p.x, p.y, p.x - dir * len, p.y, [[0, c.warm ? 'rgba(255,200,140,0.7)' : 'rgba(140,220,255,0.7)'], [1, 'rgba(0,0,0,0)']]);
      ctx.lineWidth = Math.max(1, 3 * s); ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.x - dir * len, p.y); ctx.stroke();
      ctx.restore();
      // body
      const bw = (c.big ? 70 : 34) * s, bh = (c.big ? 16 : 9) * s;
      ctx.fillStyle = `rgba(10,14,24,${alpha})`;
      ctx.beginPath(); ctx.ellipse(p.x, p.y, bw / 2, bh / 2, 0, 0, Math.PI * 2); ctx.fill();
      F.glow(ctx, p.x + dir * bw * 0.5, p.y, 14 * s + 3, [255, 245, 230], alpha * 0.9, 1);
      F.glow(ctx, p.x - dir * bw * 0.5, p.y, 9 * s + 2, [255, 40, 50], alpha * 0.8, 1);
    }
  };

  /* ==========================================================================
     ROBOT — one rig, side view (civil scenes) and front view (army)
     ========================================================================== */
  function capsule(ctx, x0, y0, x1, y1, w, pal, lightDir = -1) {
    const dx = x1 - x0, dy = y1 - y0, L = Math.hypot(dx, dy) || 1;
    const px = -dy / L, py = dx / L;
    const g = ctx.createLinearGradient(x0 + px * w * 0.5 * lightDir, y0 + py * w * 0.5 * lightDir, x0 - px * w * 0.5 * lightDir, y0 - py * w * 0.5 * lightDir);
    g.addColorStop(0, pal.light); g.addColorStop(0.45, pal.mid); g.addColorStop(1, pal.dark);
    ctx.strokeStyle = g; ctx.lineWidth = w; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke();
  }
  function joint(ctx, x, y, r, pal) {
    ctx.fillStyle = pal.joint; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.08)'; ctx.beginPath(); ctx.arc(x - r * 0.3, y - r * 0.3, r * 0.5, 0, Math.PI * 2); ctx.fill();
  }
  const limb = (x, y, a, len) => [x + Math.sin(a) * len, y + Math.cos(a) * len];

  /* walk pose generator — phase in cycles */
  A.walkPose = (phase, amt = 1, kind = 'walk') => {
    const p = phase * Math.PI * 2;
    const sw = (kind === 'march' ? 0.5 : 0.38) * amt;
    return {
      hipL: Math.sin(p) * sw, hipR: Math.sin(p + Math.PI) * sw,
      kneeL: Math.max(0, -Math.cos(p)) * 0.7 * amt + 0.05, kneeR: Math.max(0, -Math.cos(p + Math.PI)) * 0.7 * amt + 0.05,
      shL: -Math.sin(p) * sw * 0.8, shR: -Math.sin(p + Math.PI) * sw * 0.8,
      elL: -0.35, elR: -0.35,
      bob: Math.abs(Math.sin(p)) * -6 * amt, lean: 0.04 * amt, headTilt: 0,
    };
  };

  /* side view: origin = hip joint, facing +x (flip with scale(-1,1)), ~380 units tall */
  A.drawRobotSide = (ctx, x, y, s, pose, o = {}) => {
    const pal = A.ROBOT[o.variant || 'civil'];
    const eye = o.eye || A.COL.cyan, eyeA = o.eyeA ?? 1;
    ctx.save();
    ctx.translate(x, y + (pose.bob || 0) * s); ctx.scale(s * (o.facing || 1), s);
    const back = { light: pal.mid, mid: pal.dark, dark: pal.joint, joint: pal.joint };
    const T = 96, S2 = 92;
    // back leg + back arm (darker)
    const legs = [['R', back], ['L', pal]];
    const sh = [0 + Math.sin(pose.lean || 0) * -150, -150];
    const drawLeg = (side, P) => {
      const [kx, ky] = limb(0, 0, pose['hip' + side], T);
      const [fx, fy] = limb(kx, ky, pose['hip' + side] - pose['knee' + side], S2);
      capsule(ctx, 0, 0, kx, ky, 34, P); capsule(ctx, kx, ky, fx, fy, 27, P);
      joint(ctx, kx, ky, 11, P);
      ctx.fillStyle = P.mid; ctx.beginPath(); ctx.moveTo(fx - 14, fy - 6); ctx.lineTo(fx + 32, fy + 4); ctx.lineTo(fx + 30, fy + 14); ctx.lineTo(fx - 16, fy + 14); ctx.closePath(); ctx.fill();
    };
    const drawArm = (side, P) => {
      if (o.arms) return o.arms(ctx, side, P, sh, capsule, joint);
      const [ex, ey] = limb(sh[0], sh[1], pose['sh' + side], 78);
      const [hx, hy] = limb(ex, ey, pose['sh' + side] - pose['el' + side], 74);
      capsule(ctx, sh[0], sh[1], ex, ey, 25, P); capsule(ctx, ex, ey, hx, hy, 21, P);
      joint(ctx, ex, ey, 9, P);
      ctx.fillStyle = P.dark; ctx.beginPath(); ctx.arc(hx, hy + 4, 11, 0, Math.PI * 2); ctx.fill();
    };
    drawLeg('R', back); drawArm('R', back);
    // pelvis + abdomen
    ctx.save(); ctx.rotate(pose.lean || 0);
    ctx.fillStyle = pal.joint; ctx.fillRect(-20, -70, 40, 70);
    for (let i = 0; i < 4; i++) { ctx.fillStyle = i % 2 ? pal.dark : pal.mid; ctx.fillRect(-18, -66 + i * 14, 36, 9); }
    ctx.fillStyle = F.linGrad(ctx, -30, 0, 30, 0, [[0, pal.mid], [0.4, pal.light], [1, pal.dark]]);
    ctx.beginPath(); ctx.roundRect(-30, -12, 58, 30, 10); ctx.fill();
    // chest
    ctx.fillStyle = F.linGrad(ctx, -40, -170, 44, -90, [[0, pal.light], [0.55, pal.mid], [1, pal.dark]]);
    ctx.beginPath(); ctx.moveTo(-36, -170); ctx.quadraticCurveTo(-46, -120, -26, -76); ctx.lineTo(30, -76); ctx.quadraticCurveTo(52, -130, 38, -172); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,0.25)'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(-30, -128); ctx.lineTo(40, -124); ctx.stroke();
    // chest core (front edge)
    const coreCol = o.core || eye;
    ctx.fillStyle = F.rgba(...coreCol, 0.95 * eyeA); ctx.beginPath(); ctx.ellipse(40, -132, 4, 9, 0, 0, Math.PI * 2); ctx.fill();
    // neck + head
    ctx.save(); ctx.translate(4, -176); ctx.rotate(pose.headTilt || 0);
    ctx.fillStyle = pal.joint; ctx.fillRect(-9, -18, 18, 22);
    ctx.fillStyle = F.linGrad(ctx, -30, -70, 34, -10, [[0, pal.light], [0.6, pal.mid], [1, pal.dark]]);
    ctx.beginPath(); ctx.moveTo(-26, -20); ctx.bezierCurveTo(-34, -60, -10, -82, 12, -78); ctx.bezierCurveTo(36, -74, 40, -46, 36, -26); ctx.bezierCurveTo(32, -12, 10, -8, -8, -10); ctx.closePath(); ctx.fill();
    // visor slit
    ctx.fillStyle = pal.visor; ctx.beginPath(); ctx.roundRect(6, -56, 32, 13, 6); ctx.fill();
    ctx.restore();
    ctx.restore();
    // eye glow (world space)
    const ex = 4 + Math.cos(pose.lean || 0) * 30, ey = -176 - 50;
    ctx.fillStyle = F.rgba(...eye, eyeA); ctx.beginPath(); ctx.ellipse(ex + 2, ey + 1, 6, 3.5, 0, 0, Math.PI * 2); ctx.fill();
    F.glow(ctx, ex + 2, ey + 1, 36, eye, 0.9 * eyeA);
    F.glow(ctx, 44, -132, 26, coreCol, 0.6 * eyeA);
    drawLeg('L', pal); drawArm('L', pal);
    ctx.restore();
  };

  /* front view (army). x,y = feet centre on ground. ~400 units tall at s=1 */
  A.drawRobotFront = (ctx, x, y, s, o = {}) => {
    const pal = A.ROBOT[o.variant || 'military'];
    const eye = o.eye || A.COL.red, eyeA = o.eyeA ?? 1;
    const ph = (o.phase || 0) * Math.PI * 2, amt = o.walk ?? 0;
    const liftL = Math.max(0, Math.sin(ph)) * amt, liftR = Math.max(0, Math.sin(ph + Math.PI)) * amt;
    const bob = (Math.abs(Math.cos(ph)) - 1) * 8 * amt;
    ctx.save(); ctx.translate(x, y + bob * s); ctx.scale(s, s);
    const rim = o.rim || [255, 90, 40];
    // legs
    for (const [side, lift] of [[-1, liftL], [1, liftR]]) {
      const hx = side * 26, hy = -200, ky = -104 - lift * 34, fy = -6 - lift * 46;
      capsule(ctx, hx, hy, side * 30, ky, 36, pal, side);
      capsule(ctx, side * 30, ky, side * 28, fy, 30, pal, side);
      joint(ctx, side * 30, ky, 13, pal);
      ctx.fillStyle = pal.mid; ctx.beginPath(); ctx.roundRect(side * 28 - 22, fy - 4, 44, 14 + lift * -4, 5); ctx.fill();
    }
    // pelvis
    ctx.fillStyle = pal.joint; ctx.fillRect(-40, -232, 80, 42);
    for (let i = 0; i < 3; i++) { ctx.fillStyle = i % 2 ? pal.dark : pal.mid; ctx.fillRect(-28, -272 + i * 14, 56, 9); }
    // torso
    ctx.fillStyle = F.linGrad(ctx, -70, -380, 70, -270, [[0, pal.light], [0.5, pal.mid], [1, pal.dark]]);
    ctx.beginPath(); ctx.moveTo(-72, -372); ctx.lineTo(72, -372); ctx.quadraticCurveTo(66, -300, 34, -270); ctx.lineTo(-34, -270); ctx.quadraticCurveTo(-66, -300, -72, -372); ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,0.35)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(0, -370); ctx.lineTo(0, -300); ctx.stroke();
    // shoulder pads
    for (const side of [-1, 1]) {
      ctx.fillStyle = F.linGrad(ctx, side * 60, -400, side * 100, -340, [[0, pal.light], [1, pal.dark]]);
      ctx.beginPath(); ctx.ellipse(side * 84, -366, 30, 22, side * 0.2, 0, Math.PI * 2); ctx.fill();
      const sw = Math.sin(ph + (side > 0 ? 0 : Math.PI)) * 0.2 * amt;
      capsule(ctx, side * 90, -350, side * 100, -270 + sw * 30, 26, pal, side);
      capsule(ctx, side * 100, -270 + sw * 30, side * 96, -196 + sw * 50, 22, pal, side);
      ctx.fillStyle = pal.joint; ctx.beginPath(); ctx.arc(side * 96, -188 + sw * 50, 13, 0, Math.PI * 2); ctx.fill();
    }
    // chest core
    ctx.fillStyle = pal.joint; ctx.beginPath(); ctx.arc(0, -330, 15, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = F.rgba(...eye, 0.9 * eyeA); ctx.beginPath(); ctx.arc(0, -330, 8, 0, Math.PI * 2); ctx.fill();
    // neck/head
    ctx.fillStyle = pal.joint; ctx.fillRect(-12, -400, 24, 30);
    ctx.fillStyle = F.linGrad(ctx, -40, -470, 40, -390, [[0, pal.light], [0.55, pal.mid], [1, pal.dark]]);
    ctx.beginPath(); ctx.moveTo(-34, -400); ctx.bezierCurveTo(-44, -450, -24, -478, 0, -478); ctx.bezierCurveTo(24, -478, 44, -450, 34, -400); ctx.quadraticCurveTo(0, -386, -34, -400); ctx.fill();
    ctx.fillStyle = pal.visor; ctx.beginPath(); ctx.roundRect(-30, -446, 60, 15, 7); ctx.fill();
    // rim light (backlit by fires)
    ctx.globalCompositeOperation = 'lighter';
    ctx.strokeStyle = F.rgba(...rim, 0.35 * (o.rimA ?? 1)); ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(-72, -372); ctx.quadraticCurveTo(-66, -300, -34, -270); ctx.moveTo(72, -372); ctx.quadraticCurveTo(66, -300, 34, -270);
    ctx.moveTo(-34, -402); ctx.bezierCurveTo(-44, -450, -24, -478, 0, -478); ctx.stroke();
    ctx.globalCompositeOperation = 'source-over';
    ctx.restore();
    // eyes + core glows in world space
    const hy = y + (bob - 438) * s;
    for (const side of [-1, 1]) {
      ctx.fillStyle = F.rgba(...eye, eyeA); ctx.beginPath(); ctx.ellipse(x + side * 13 * s, hy, 7 * s, 3.2 * s, 0, 0, Math.PI * 2); ctx.fill();
      F.glow(ctx, x + side * 13 * s, hy, 34 * s, eye, 0.9 * eyeA);
    }
    F.glow(ctx, x, y + (bob - 330) * s, 40 * s, eye, 0.45 * eyeA);
  };

  /* cached front-view robot sprites for crowds (eyes off; add glows live) */
  A.crowdSprites = (variant = 'military', rim) => {
    const key = '_crowd' + variant;
    if (A[key]) return A[key];
    return (A[key] = [0, 0.25, 0.5, 0.75].map((ph) => {
      const c = F.canvas(260, 520, 1);
      A.drawRobotFront(c.ctx, 130, 510, 1, { variant, phase: ph, walk: 1, eyeA: 0, rim });
      return c;
    }));
  };

  /* ==========================================================================
     THE AI APERTURE EYE — the film's central motif
     ========================================================================== */
  A.drawApertureEye = (ctx, x, y, r, t, col, o = {}) => {
    const open = o.open ?? 1, a = o.alpha ?? 1, blades = o.blades || 7;
    ctx.save(); ctx.translate(x, y);
    // outer tick ring
    ctx.globalCompositeOperation = 'lighter';
    ctx.strokeStyle = F.rgba(...col, 0.55 * a); ctx.lineWidth = Math.max(1, r * 0.012);
    ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.stroke();
    ctx.save(); ctx.rotate(t * 0.25);
    for (let i = 0; i < 72; i++) {
      const ang = (i / 72) * Math.PI * 2, l = i % 6 === 0 ? 0.09 : 0.04;
      ctx.beginPath(); ctx.moveTo(Math.cos(ang) * r * 0.97, Math.sin(ang) * r * 0.97); ctx.lineTo(Math.cos(ang) * r * (0.97 - l), Math.sin(ang) * r * (0.97 - l)); ctx.stroke();
    }
    ctx.restore();
    // segmented middle ring (counter-rotating)
    ctx.save(); ctx.rotate(-t * 0.6);
    ctx.lineWidth = r * 0.06;
    for (let i = 0; i < 12; i++) {
      const s0 = (i / 12) * Math.PI * 2 + 0.05, s1 = s0 + (Math.PI * 2) / 12 - 0.1;
      ctx.strokeStyle = F.rgba(...col, (i % 3 === 0 ? 0.9 : 0.45) * a);
      ctx.beginPath(); ctx.arc(0, 0, r * 0.74, s0, s1); ctx.stroke();
    }
    ctx.restore();
    // inner ring
    ctx.lineWidth = r * 0.015; ctx.strokeStyle = F.rgba(...col, 0.8 * a);
    ctx.beginPath(); ctx.arc(0, 0, r * 0.58, 0, Math.PI * 2); ctx.stroke();
    ctx.globalCompositeOperation = 'source-over';
    // aperture blades (dark iris with a polygonal pupil)
    const pr = r * (0.12 + 0.26 * open);
    ctx.save(); ctx.rotate(t * 0.15 + (1 - open) * 1.2);
    ctx.fillStyle = `rgba(8,2,4,${0.92 * a})`;
    ctx.beginPath(); ctx.arc(0, 0, r * 0.56, 0, Math.PI * 2);
    for (let i = blades; i >= 0; i--) { const ang = (i / blades) * Math.PI * 2; ctx.lineTo(Math.cos(ang) * pr, Math.sin(ang) * pr); }
    ctx.fill('evenodd');
    ctx.strokeStyle = F.rgba(...col, 0.35 * a); ctx.lineWidth = Math.max(1, r * 0.008);
    for (let i = 0; i < blades; i++) {
      const ang = (i / blades) * Math.PI * 2, ang2 = ang + 0.9;
      ctx.beginPath(); ctx.moveTo(Math.cos(ang) * pr, Math.sin(ang) * pr); ctx.lineTo(Math.cos(ang2) * r * 0.56, Math.sin(ang2) * r * 0.56); ctx.stroke();
    }
    ctx.restore();
    // pupil light
    F.glow(ctx, 0, 0, pr * 2.6, col, 0.95 * a, 1);
    F.glow(ctx, 0, 0, pr * 0.9, [255, 255, 255], 0.55 * a, 1);
    F.glow(ctx, 0, 0, r * 2.2, col, 0.35 * a);
    ctx.restore();
  };

  /* starfield (cached) */
  A.stars = () => {
    if (A._stars) return A._stars;
    const c = F.canvas(2400, 1400, 1), x = c.ctx, R = F.rng(42);
    for (let i = 0; i < 2600; i++) {
      const b = Math.pow(R(), 3);
      x.fillStyle = `rgba(${200 + R() * 55},${210 + R() * 45},255,${0.15 + b * 0.85})`;
      const s = 0.6 + b * 1.6; x.fillRect(R() * 2400, R() * 1400, s, s);
    }
    // milky band
    for (let i = 0; i < 40; i++) {
      const px = R() * 2400, py = 300 + px * 0.25 + (R() - 0.5) * 300;
      const g = x.createRadialGradient(px, py, 0, px, py, 80 + R() * 160);
      g.addColorStop(0, 'rgba(120,150,220,0.05)'); g.addColorStop(1, 'rgba(0,0,0,0)');
      x.fillStyle = g; x.fillRect(0, 0, 2400, 1400);
    }
    return (A._stars = c);
  };

  A.init = () => { A.buildCity(); A.stars(); A.crowdSprites('military'); };
})();
