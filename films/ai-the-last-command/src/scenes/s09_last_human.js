/* SCENE 09 — 00:24–00:27 — THE LAST HUMAN
   KAI (see A.SURVIVOR): hiding in an abandoned metro station, crouched
   against a pillar, exhausted. Distant robot footfalls shake dust from the
   ceiling. At cue.phoneLight his phone wakes and lights his face from below. */
(function () {
  const F = window.FILM, A = F.assets, TL = window.TIMELINE;
  const SV = A.SURVIVOR;
  let tiles, dust;

  // profile outline, facing right
  function headPath(ctx) {
    ctx.beginPath();
    ctx.moveTo(905, 300);
    ctx.bezierCurveTo(940, 312, 962, 350, 966, 384);     // forehead
    ctx.quadraticCurveTo(976, 392, 970, 404);              // brow
    ctx.bezierCurveTo(974, 424, 994, 448, 1003, 462);      // nose bridge -> tip
    ctx.quadraticCurveTo(1004, 474, 984, 476);             // nose underside
    ctx.quadraticCurveTo(982, 488, 988, 498);              // philtrum
    ctx.quadraticCurveTo(990, 503, 982, 508);              // upper lip
    ctx.quadraticCurveTo(990, 514, 986, 522);              // lower lip
    ctx.quadraticCurveTo(974, 532, 978, 542);              // chin crease
    ctx.bezierCurveTo(986, 560, 972, 578, 940, 584);       // chin -> jaw
    ctx.quadraticCurveTo(924, 590, 922, 610);              // under jaw
    ctx.lineTo(930, 720); ctx.lineTo(820, 720);            // neck
    ctx.bezierCurveTo(818, 660, 790, 610, 786, 520);       // nape
    ctx.bezierCurveTo(780, 400, 820, 300, 905, 300);       // skull
    ctx.closePath();
  }

  function drawKai(ctx, t, light, breath, look) {
    ctx.save();
    // body: jacket shoulders + hoodie
    ctx.translate(0, breath * 0.6);
    ctx.fillStyle = F.rgba(...SV.jacket.map((v) => v * 0.45));
    ctx.beginPath(); ctx.moveTo(650, 1100); ctx.bezierCurveTo(640, 760, 720, 640, 840, 640); ctx.bezierCurveTo(960, 640, 1010, 700, 1040, 760); ctx.lineTo(1080, 1100); ctx.fill();
    ctx.fillStyle = F.rgba(...SV.hoodie.map((v) => v * 0.5));
    ctx.beginPath(); ctx.moveTo(800, 700); ctx.quadraticCurveTo(870, 610, 960, 660); ctx.quadraticCurveTo(900, 720, 800, 700); ctx.fill();
    // hood bunched behind the neck
    ctx.beginPath(); ctx.ellipse(790, 650, 70, 50, -0.4, 0, Math.PI * 2); ctx.fill();
    // knee (jeans) in front
    ctx.fillStyle = '#0c0d10';
    ctx.beginPath(); ctx.moveTo(1000, 1100); ctx.bezierCurveTo(1010, 860, 1080, 720, 1180, 730); ctx.bezierCurveTo(1260, 740, 1270, 900, 1240, 1100); ctx.fill();
    ctx.restore();
    // head group
    ctx.save();
    ctx.translate(870, 640); ctx.rotate(look * 0.07 + breath * 0.002); ctx.translate(-870, -640);
    ctx.translate(0, breath * 0.4);
    headPath(ctx);
    ctx.fillStyle = F.rgba(...SV.skinShadow.map((v) => v * 0.6)); ctx.fill();
    ctx.save(); headPath(ctx); ctx.clip();
    // red emergency rim from behind/above
    ctx.globalCompositeOperation = 'lighter';
    ctx.fillStyle = F.radGrad(ctx, 760, 300, 10, 260, [[0, 'rgba(200,30,30,0.55)'], [1, 'rgba(200,30,30,0)']]); ctx.fillRect(700, 250, 400, 500);
    // phone key light from below-front
    if (light > 0) {
      ctx.fillStyle = F.radGrad(ctx, 1090, 650, 20, 330, [[0, `rgba(190,225,255,${0.85 * light})`], [0.5, `rgba(150,195,240,${0.35 * light})`], [1, 'rgba(120,170,230,0)']]);
      ctx.fillRect(700, 250, 400, 500);
      ctx.fillStyle = F.radGrad(ctx, 1000, 520, 10, 200, [[0, F.rgba(...SV.skin, 0.4 * light)], [1, F.rgba(...SV.skin, 0)]]); ctx.fillRect(700, 250, 400, 500);
    }
    ctx.globalCompositeOperation = 'source-over';
    // dirt smudge on cheek
    ctx.fillStyle = 'rgba(20,14,12,0.16)'; ctx.beginPath(); ctx.ellipse(935, 478, 16, 6, 0.4, 0, Math.PI * 2); ctx.fill();
    // stubble
    ctx.fillStyle = F.radGrad(ctx, 955, 548, 5, 55, [[0, 'rgba(15,10,10,0.14)'], [1, 'rgba(15,10,10,0)']]); ctx.fillRect(890, 490, 130, 120);
    ctx.restore();
    // profile edge highlight from the phone
    if (light > 0) {
      ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.strokeStyle = `rgba(200,230,255,${0.55 * light})`; ctx.lineWidth = 2.2;
      ctx.beginPath(); ctx.moveTo(970, 404); ctx.bezierCurveTo(974, 424, 994, 448, 1003, 462); ctx.quadraticCurveTo(1004, 474, 984, 476); ctx.moveTo(986, 522); ctx.quadraticCurveTo(974, 532, 978, 542); ctx.bezierCurveTo(986, 560, 972, 578, 940, 584); ctx.stroke(); ctx.restore();
    }
    // ear
    ctx.strokeStyle = 'rgba(30,18,14,0.45)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.ellipse(856, 455, 14, 26, 0.15, -1.2, 2.2); ctx.stroke();
    // eye (profile): wide, scared
    const open = 0.75 + 0.25 * light + (light > 0 ? 0.1 * F.pulse(t, 1.15, 0.12) : 0);
    ctx.fillStyle = `rgba(${200 * (0.3 + 0.7 * light)},${200 * (0.3 + 0.7 * light)},${210 * (0.3 + 0.7 * light)},1)`;
    ctx.beginPath(); ctx.moveTo(938, 420); ctx.quadraticCurveTo(950, 410 - 4 * open, 962, 418); ctx.quadraticCurveTo(952, 426 + 3 * open, 938, 420); ctx.fill();
    ctx.fillStyle = F.rgba(...SV.iris); ctx.beginPath(); ctx.ellipse(957, 419, 3.6, 5.5 * open, 0, 0, Math.PI * 2); ctx.fill();
    if (light > 0) F.glow(ctx, 958, 417, 5, [220, 240, 255], light, 1);
    ctx.strokeStyle = '#120c0a'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(936, 418); ctx.quadraticCurveTo(950, 407 - 4 * open, 964, 416); ctx.stroke();
    // eyebrow (raised: fear)
    ctx.strokeStyle = F.rgba(...SV.hair); ctx.lineWidth = 6; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(930, 395 - 3 * light); ctx.quadraticCurveTo(950, 386 - 4 * light, 966, 394); ctx.stroke();
    // hair: messy dark mass + strands
    ctx.fillStyle = F.rgba(...SV.hair);
    ctx.beginPath(); ctx.moveTo(950, 330); ctx.bezierCurveTo(940, 270, 840, 250, 800, 300); ctx.bezierCurveTo(770, 340, 770, 420, 790, 470); ctx.bezierCurveTo(810, 440, 830, 400, 850, 380); ctx.bezierCurveTo(880, 360, 930, 370, 958, 360); ctx.fill();
    const R = F.rng(919);
    ctx.lineWidth = 3;
    for (let i = 0; i < 46; i++) {
      const sx = 800 + R() * 150, sy = 280 + R() * 70, len = 30 + R() * 50, sway = Math.sin(t * 1.5 + i) * 2;
      ctx.strokeStyle = `rgba(${26 + R() * 30},${20 + R() * 20},${18 + R() * 15},0.9)`;
      ctx.beginPath(); ctx.moveTo(sx, sy); ctx.quadraticCurveTo(sx + 25 + sway, sy + len * 0.4, sx + 30 + R() * 30, sy + len); ctx.stroke();
    }
    // hair rim (red)
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.strokeStyle = 'rgba(220,40,40,0.35)'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(950, 300); ctx.bezierCurveTo(900, 255, 830, 260, 800, 300); ctx.stroke(); ctx.restore();
    ctx.restore();
  }

  function drawPhone(ctx, light, t, breath) {
    const x = 1092, y = 640 + breath;
    // hands
    ctx.fillStyle = F.rgba(...SV.skinShadow.map((v) => v * 0.7));
    ctx.beginPath(); ctx.ellipse(x + 10, y + 46, 44, 26, -0.5, 0, Math.PI * 2); ctx.fill();
    ctx.save(); ctx.translate(x, y); ctx.rotate(-0.95);
    ctx.fillStyle = '#0b0c0e'; ctx.beginPath(); ctx.roundRect(-58, -12, 116, 18, 6); ctx.fill();
    ctx.restore();
    if (light > 0) {
      F.glow(ctx, x - 20, y - 20, 360, [150, 200, 255], 0.55 * light);
      F.glow(ctx, x - 14, y - 14, 60, [220, 240, 255], 0.9 * light, 1);
    }
    // fingers
    ctx.fillStyle = F.rgba(...SV.skin.map((v) => v * (0.35 + 0.4 * light)));
    for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.ellipse(x + 30 + i * 10, y + 8 + i * 12, 8, 14, -0.9, 0, Math.PI * 2); ctx.fill(); }
  }

  F.registerScene('s09', {
    init() { const R = F.rng(909); dust = Array.from({ length: 120 }, () => [R(), R(), R(), R()]); },
    render(ctx, t, info) {
      const T = info.T;
      const light = F.ease.out(F.range(T, TL.cues.phoneLight, TL.cues.phoneLight + 0.25)) * (1 - 0.15 * (F.hash(Math.floor(T * 20)) > 0.85 ? 1 : 0));
      const breath = Math.sin(t * Math.PI * 2 * 0.62) * 5 + F.noise(t * 6, 3) * 1.5;  // fast, shallow breathing
      const thuds = [0.45, 1.85].map((c) => F.pulse(t, c, 0.06));
      const thud = thuds[0] + thuds[1];
      const zoom = 1.45 + 0.2 * F.ease.inOut(F.range(t, 0, 3.4));
      const [sx, sy] = F.shake(t, 1 + thud * 9, 25, 5);
      ctx.fillStyle = '#030405'; ctx.fillRect(0, 0, 1920, 1080);
      ctx.save();
      F.camera(ctx, { x: 960, y: 500, zoom, dx: sx, dy: sy });
      // station: back wall tiles
      ctx.fillStyle = F.linGrad(ctx, 0, 0, 0, 1080, [[0, '#0b1112'], [1, '#050707']]); ctx.fillRect(-100, -100, 2200, 1300);
      ctx.strokeStyle = 'rgba(120,150,150,0.07)'; ctx.lineWidth = 2;
      for (let y = 0; y < 900; y += 34) { ctx.beginPath(); ctx.moveTo(-100, y); ctx.lineTo(2100, y); ctx.stroke(); }
      for (let x = -100; x < 2100; x += 68) for (let y = 0; y < 900; y += 68) { ctx.beginPath(); ctx.moveTo(x + (y % 136 ? 34 : 0), y); ctx.lineTo(x + (y % 136 ? 34 : 0), y + 34); ctx.stroke(); }
      // station sign
      ctx.fillStyle = 'rgba(25,30,32,0.95)'; ctx.fillRect(1300, 160, 520, 110);
      F.text(ctx, 'CENTRAL', 1340, 215, { size: 58, font: F.FONT_DISPLAY, weight: 600, color: 'rgba(150,160,160,0.28)', align: 'left', spacing: 10 });
      F.text(ctx, 'LINE 4', 1690, 215, { size: 26, font: F.FONT_MONO, color: 'rgba(200,60,60,0.35)', align: 'left' });
      // dead fluorescent tube, flickering once
      const tube = F.hash(Math.floor(T * 25)) > 0.97 ? 0.6 : 0.04;
      ctx.fillStyle = `rgba(200,230,230,${tube})`; ctx.fillRect(400, 60, 420, 8); if (tube > 0.1) F.glow(ctx, 610, 64, 400, [180, 220, 220], tube * 0.5);
      // emergency lamp
      F.glow(ctx, 1500, 70, 90, [255, 40, 40], 0.9, 1);
      ctx.globalCompositeOperation = 'lighter';
      ctx.fillStyle = F.linGrad(ctx, 1500, 70, 1300, 900, [[0, 'rgba(255,40,40,0.20)'], [1, 'rgba(255,40,40,0)']]);
      ctx.beginPath(); ctx.moveTo(1470, 80); ctx.lineTo(1530, 80); ctx.lineTo(1800, 1100); ctx.lineTo(700, 1100); ctx.fill();
      ctx.globalCompositeOperation = 'source-over';
      // platform floor + track pit on the right
      ctx.fillStyle = '#080a0b'; ctx.fillRect(-100, 880, 2200, 300);
      ctx.fillStyle = '#020303'; ctx.fillRect(1500, 900, 700, 300);
      ctx.fillStyle = 'rgba(200,170,60,0.25)'; ctx.fillRect(1480, 880, 20, 300);
      // pillar he leans on
      ctx.fillStyle = F.linGrad(ctx, 560, 0, 760, 0, [[0, '#050606'], [0.7, '#0f1414'], [1, '#070909']]); ctx.fillRect(560, -100, 200, 1300);
      ctx.fillStyle = 'rgba(255,50,50,0.1)'; ctx.fillRect(752, -100, 8, 1300);
      drawKai(ctx, t, light, breath, light);
      drawPhone(ctx, light, t, breath);
      // dust falling from the ceiling after each thud + floating motes
      for (const [a, b, c, d] of dust) {
        const fall = Math.max(0, t - (d < 0.5 ? 0.45 : 1.85));
        const x = 300 + a * 1400, y = -20 + b * 200 + fall * (300 + c * 400) * (fall > 0 ? 1 : 0) + (fall > 0 ? 0 : b * 900);
        const lit = 0.15 + 0.6 * light * Math.max(0, 1 - Math.hypot(x - 1090, y - 640) / 600);
        ctx.fillStyle = `rgba(220,220,230,${(0.15 + c * 0.4) * (fall > 0 ? 1 : 0.5) + lit * 0.3})`; ctx.fillRect(x, y, 1.5 + c * 2, 1.5 + c * 2);
      }
      ctx.restore();
      F.fill(ctx, 'rgba(0,10,12,1)', 0.15);
      return { bloom: 0.55, grain: 0.12, vignette: 1.1, chroma: 1.5 * thud };
    },
  });
})();
