'use strict';
/* Layered dusk archipelago: gradient sky, sun path on the sea, island with
   beach, fields, river, lit village, volcano and a perspective runway.
   Storm sorties shift the palette and add rain plus a lighthouse beam. */
(function (EP) {
  function poly(ctx, pts, fill) {
    ctx.beginPath();
    ctx.moveTo(pts[0][0], pts[0][1]);
    for (var i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
    ctx.closePath(); ctx.fillStyle = fill; ctx.fill();
  }
  function ellipse(ctx, x, y, rx, ry, fill) {
    ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
    ctx.fillStyle = fill; ctx.fill();
  }
  /* Deterministic pseudo-random from an integer seed, stable per frame. */
  function seeded(n) { var v = Math.sin(n * 127.1) * 43758.5453; return v - Math.floor(v); }

  EP.objectiveScreenPos = function (s) {
    var obj = EP.currentObjective(s);
    var bearing = EP.bearingTo(s.x, s.y, obj.x, obj.y);
    var diff = EP.headingDelta(bearing, s.headingDeg);
    var dist = Math.max(120, EP.distanceMetres(s.x, s.y, obj.x, obj.y));
    return {
      x: EP.clamp(640 + diff * 13, 150, 1130),
      y: EP.clamp(335 - (obj.altFt - s.altFt) * 0.22 + s.pitchDeg * 5, 130, 560),
      distM: dist, bearingDeg: bearing, diffDeg: diff,
      radius: EP.clamp(150000 / dist, 58, 205)
    };
  };

  function drawCloud(ctx, x, y, scale, lit, shade) {
    ellipse(ctx, x, y, 92 * scale, 24 * scale, shade);
    ellipse(ctx, x - 48 * scale, y + 7 * scale, 58 * scale, 18 * scale, shade);
    ellipse(ctx, x + 52 * scale, y + 6 * scale, 64 * scale, 19 * scale, shade);
    ellipse(ctx, x - 10 * scale, y - 13 * scale, 56 * scale, 20 * scale, lit);
    ellipse(ctx, x + 34 * scale, y - 8 * scale, 42 * scale, 16 * scale, lit);
  }

  function drawVillage(ctx, baseX, baseY, scale, storm) {
    for (var i = 0; i < 16; i++) {
      var hx = baseX + (seeded(i * 3 + 1) - 0.5) * 300 * scale;
      var hy = baseY + (seeded(i * 3 + 2) - 0.5) * 52 * scale;
      var hw = (20 + seeded(i * 3 + 3) * 16) * scale;
      var hh = (15 + seeded(i * 7) * 12) * scale;
      ctx.fillStyle = storm ? '#3a3f52' : '#5d4356';
      ctx.fillRect(hx - hw / 2, hy - hh, hw, hh);
      poly(ctx, [[hx - hw / 2 - 3, hy - hh], [hx + hw / 2 + 3, hy - hh],
        [hx, hy - hh - 11 * scale]], storm ? '#262b3d' : '#8a3b34');
      ctx.fillStyle = '#ffd977';
      ctx.fillRect(hx - hw / 4, hy - hh * 0.62, 4.5 * scale, 5.5 * scale);
      ctx.fillRect(hx + hw / 6, hy - hh * 0.62, 4.5 * scale, 5.5 * scale);
    }
    /* Church tower with a lit clock face anchors the village. */
    ctx.fillStyle = storm ? '#454b61' : '#6e5060';
    ctx.fillRect(baseX - 9 * scale, baseY - 74 * scale, 18 * scale, 74 * scale);
    poly(ctx, [[baseX - 13 * scale, baseY - 74 * scale],
      [baseX + 13 * scale, baseY - 74 * scale],
      [baseX, baseY - 104 * scale]], '#7c3530');
    ellipse(ctx, baseX, baseY - 58 * scale, 6 * scale, 6 * scale, '#ffe9a8');
  }

  function drawRunway(ctx, cx, horizonY, storm) {
    var farY = horizonY + 118, nearY = 692;
    var farHalf = 34, nearHalf = 118;
    /* Apron grass shoulder, then asphalt trapezoid. */
    poly(ctx, [[cx - nearHalf - 26, nearY], [cx + nearHalf + 26, nearY],
      [cx + farHalf + 14, farY], [cx - farHalf - 14, farY]],
      storm ? '#2e4a3c' : '#4a7a45');
    poly(ctx, [[cx - nearHalf, nearY], [cx + nearHalf, nearY],
      [cx + farHalf, farY], [cx - farHalf, farY]],
      storm ? '#2c3038' : '#3a3d47');
    /* Threshold piano keys at the far end. */
    ctx.fillStyle = '#f4f1e6';
    for (var k = -2; k <= 2; k++) {
      var tx = cx + k * 12;
      poly(ctx, [[tx - 3.4, farY + 26], [tx + 3.4, farY + 26],
        [tx + 2.2, farY + 6], [tx - 2.2, farY + 6]], '#f4f1e6');
    }
    /* Converging centreline dashes. */
    for (var i = 0; i < 6; i++) {
      var t0 = i / 6, t1 = t0 + 0.075;
      var y0 = farY + 34 + (nearY - farY - 40) * t0 * t0;
      var y1 = farY + 34 + (nearY - farY - 40) * t1 * t1;
      var w0 = 2 + 7 * t0;
      poly(ctx, [[cx - w0 / 2, y1], [cx + w0 / 2, y1],
        [cx + w0 / 3, y0], [cx - w0 / 3, y0]], '#f7f3e2');
    }
    /* Amber edge lights marching toward the pilot. */
    for (var j = 0; j <= 7; j++) {
      var t = j / 7;
      var ey = farY + (nearY - farY) * t * t;
      var ex = farHalf + (nearHalf - farHalf) * t;
      var r = 2.2 + 3.4 * t;
      ellipse(ctx, cx - ex - 7, ey, r, r, '#ffbe55');
      ellipse(ctx, cx + ex + 7, ey, r, r, '#ffbe55');
      ellipse(ctx, cx - ex - 7, ey, r * 2.1, r * 2.1, 'rgba(255,180,70,0.16)');
      ellipse(ctx, cx + ex + 7, ey, r * 2.1, r * 2.1, 'rgba(255,180,70,0.16)');
    }
  }

  function drawLighthouse(ctx, x, baseY, s) {
    poly(ctx, [[x - 52, baseY + 26], [x + 58, baseY + 26], [x + 30, baseY - 8],
      [x - 28, baseY - 8]], '#2e3444');
    for (var i = 0; i < 4; i++) {
      var w0 = 17 - i * 2.2, y0 = baseY - i * 34;
      poly(ctx, [[x - w0, y0], [x + w0, y0], [x + w0 - 2.2, y0 - 34],
        [x - w0 + 2.2, y0 - 34]], i % 2 ? '#c94f42' : '#efe6d4');
    }
    ctx.fillStyle = '#232733';
    ctx.fillRect(x - 13, baseY - 152, 26, 18);
    ellipse(ctx, x, baseY - 143, 8, 8, '#ffeeb0');
    poly(ctx, [[x - 16, baseY - 152], [x + 16, baseY - 152], [x, baseY - 172]], '#232733');
    if (s.mission.storm) {
      var sweep = Math.sin(s.timeSec * 0.55) * 0.5;
      var beam = ctx.createLinearGradient(x, baseY - 143, x - 560, baseY - 143 + sweep * 240);
      beam.addColorStop(0, 'rgba(255,238,170,0.5)');
      beam.addColorStop(1, 'rgba(255,238,170,0)');
      poly(ctx, [[x, baseY - 150], [x - 580, baseY - 210 + sweep * 260],
        [x - 580, baseY - 60 + sweep * 260], [x, baseY - 136]], beam);
    }
  }

  EP.drawDuskWorld = function (ctx, s) {
    var W = 1280, storm = s.mission.storm;
    var horizonY = 428 + s.pitchDeg * 5;
    var par = EP.clamp(-EP.headingDelta(s.headingDeg, 42) * 2.2, -80, 80);

    var sky = ctx.createLinearGradient(0, 0, 0, horizonY + 60);
    if (storm) {
      sky.addColorStop(0, '#232b42'); sky.addColorStop(0.55, '#3d4a63');
      sky.addColorStop(1, '#7a6a72');
    } else {
      sky.addColorStop(0, '#2c2150'); sky.addColorStop(0.42, '#6e3560');
      sky.addColorStop(0.74, '#c65d4e'); sky.addColorStop(1, '#f2a65a');
    }
    ctx.fillStyle = sky; ctx.fillRect(0, 0, W, horizonY + 60);

    /* Early stars up top, sun low over the sea. */
    ctx.fillStyle = 'rgba(255,244,214,0.8)';
    for (var st = 0; st < 46; st++) {
      var sx = seeded(st * 5) * W, sy = seeded(st * 5 + 1) * 170;
      ctx.fillRect(sx, sy, seeded(st) > 0.7 ? 2.4 : 1.4, 1.4);
    }
    var sunX = 300 + par * 1.4, sunY = horizonY - 46;
    var glow = ctx.createRadialGradient(sunX, sunY, 8, sunX, sunY, 190);
    glow.addColorStop(0, storm ? 'rgba(220,210,190,0.5)' : 'rgba(255,205,120,0.85)');
    glow.addColorStop(1, 'rgba(255,180,90,0)');
    ctx.fillStyle = glow; ctx.fillRect(sunX - 200, sunY - 200, 400, 400);
    ellipse(ctx, sunX, sunY, storm ? 34 : 44, storm ? 34 : 44,
      storm ? '#cfc4ae' : '#ffd98a');

    var cloudLit = storm ? '#6a7690' : '#f2a07a';
    var cloudShade = storm ? '#454f66' : '#93506e';
    drawCloud(ctx, 210 + par * 1.8, 128, 1.15, cloudLit, cloudShade);
    drawCloud(ctx, 640 + par * 1.6, 86, 0.9, cloudLit, cloudShade);
    drawCloud(ctx, 1020 + par * 1.8, 150, 1.3, cloudLit, cloudShade);
    drawCloud(ctx, 430 + par * 1.5, 215, 0.7, cloudLit, cloudShade);
    drawCloud(ctx, 1180 + par * 1.5, 262, 0.8, cloudLit, cloudShade);

    /* Volcano and far ridge silhouettes. */
    var vx = 985 + par;
    poly(ctx, [[vx - 250, horizonY + 8], [vx - 60, horizonY - 178],
      [vx - 18, horizonY - 196], [vx + 26, horizonY - 196],
      [vx + 95, horizonY - 150], [vx + 265, horizonY + 8]],
      storm ? '#333c50' : '#5b3a5e');
    ellipse(ctx, vx + 4, horizonY - 194, 24, 7, storm ? '#8a7a72' : '#ff9a52');
    poly(ctx, [[vx - 60, horizonY - 178], [vx - 18, horizonY - 196],
      [vx - 6, horizonY - 150], [vx - 38, horizonY - 128]],
      storm ? '#454f66' : '#7a4a68');
    for (var puff = 0; puff < 4; puff++) {
      ellipse(ctx, vx + 12 + puff * 26, horizonY - 212 - puff * 17,
        17 + puff * 7, 10 + puff * 4, 'rgba(230,205,205,0.35)');
    }
    poly(ctx, [[-40, horizonY + 8], [120 + par, horizonY - 105],
      [300 + par, horizonY - 58], [470 + par, horizonY + 8]],
      storm ? '#2c3549' : '#4c3158');

    /* Sea with the sun's light path. */
    var sea = ctx.createLinearGradient(0, horizonY, 0, 700);
    if (storm) { sea.addColorStop(0, '#3d5468'); sea.addColorStop(1, '#22384c'); }
    else { sea.addColorStop(0, '#8a5570'); sea.addColorStop(0.35, '#4e4a78');
      sea.addColorStop(1, '#26355e'); }
    ctx.fillStyle = sea; ctx.fillRect(0, horizonY, W, 700 - horizonY);
    for (var gl = 0; gl < 26; gl++) {
      var gy = horizonY + 12 + gl * 9.5;
      var gw = 26 + gl * 7 + seeded(gl * 9) * 40;
      ctx.fillStyle = storm ? 'rgba(210,205,190,0.18)' : 'rgba(255,196,110,0.4)';
      ctx.fillRect(sunX - gw / 2 + (seeded(gl * 3) - 0.5) * 46, gy, gw, 2.6);
    }
    ctx.strokeStyle = 'rgba(220,230,255,0.13)'; ctx.lineWidth = 1.6;
    for (var wv = 0; wv < 18; wv++) {
      var wy = horizonY + 26 + wv * 14;
      ctx.beginPath();
      ctx.moveTo(seeded(wv * 7) * 900, wy);
      ctx.lineTo(seeded(wv * 7) * 900 + 90 + seeded(wv) * 130, wy);
      ctx.stroke();
    }

    /* Home island: beach rim, green top, field patchwork, river. */
    var ix = 615 + par * 0.45, iy = 618;
    ellipse(ctx, ix, iy + 16, 545, 118, storm ? '#6a6a5e' : '#e8c184');
    ellipse(ctx, ix, iy, 525, 108, storm ? '#33523f' : '#4f8348');
    var fieldCols = storm ? ['#3c5c46', '#2f4c3a', '#55663f', '#42583c']
      : ['#63a04e', '#86b958', '#d9bc5c', '#4c8a42', '#97c465', '#b5a04e'];
    for (var f = 0; f < 13; f++) {
      var fx = ix - 430 + seeded(f * 11) * 760;
      var fy = iy - 62 + seeded(f * 11 + 1) * 105;
      var fw = 90 + seeded(f * 11 + 2) * 130, fh = 22 + seeded(f * 11 + 3) * 30;
      poly(ctx, [[fx, fy], [fx + fw, fy - 7], [fx + fw - 16, fy + fh],
        [fx - 12, fy + fh]], fieldCols[f % fieldCols.length]);
    }
    ctx.strokeStyle = storm ? '#5d7d94' : '#7fc4c9'; ctx.lineWidth = 9;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(ix - 330, iy - 78);
    ctx.bezierCurveTo(ix - 190, iy - 30, ix - 260, iy + 38, ix - 120, iy + 88);
    ctx.stroke();
    /* Palm clusters along the beach. */
    ctx.strokeStyle = storm ? '#24402f' : '#2f6b3a'; ctx.lineWidth = 3;
    for (var palm = 0; palm < 12; palm++) {
      var px = ix - 470 + palm * 82 + seeded(palm * 13) * 30;
      var py = iy + 62 + Math.sin(palm * 1.7) * 22;
      ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(px + 5, py - 26); ctx.stroke();
      for (var fr = 0; fr < 5; fr++) {
        var ang = -2.6 + fr * 0.55;
        ctx.beginPath(); ctx.moveTo(px + 5, py - 26);
        ctx.lineTo(px + 5 + Math.cos(ang) * 19, py - 26 + Math.sin(ang) * 12);
        ctx.stroke();
      }
    }

    drawVillage(ctx, ix - 265, iy + 6, 1, storm);
    drawVillage(ctx, ix + 330, iy + 34, 0.72, storm);
    drawRunway(ctx, ix + 128, horizonY, storm);
    drawLighthouse(ctx, 1092 + par * 0.3, 592, s);

    if (storm) {
      ctx.strokeStyle = 'rgba(200,220,245,0.4)'; ctx.lineWidth = 1.6;
      ctx.beginPath();
      for (var rain = 0; rain < 130; rain++) {
        var rx = (seeded(rain * 17) * 1400 + s.timeSec * 260) % 1400 - 60;
        var ry = (seeded(rain * 17 + 1) * 820 + s.timeSec * 620) % 820;
        ctx.moveTo(rx, ry); ctx.lineTo(rx - 9, ry + 24);
      }
      ctx.stroke();
    }
  };

  /* Glowing target ring with triangle markers — shape as well as colour,
     so it reads for colour-blind pilots and at thumbnail size. */
  EP.drawGlowingTargetRing = function (ctx, s) {
    var obj = EP.currentObjective(s);
    if (obj.type !== 'ring') return;
    var pos = EP.objectiveScreenPos(s);
    var clean = EP.ringPassIsClean(s.speedKt);
    var ringCol = clean ? '#5dff9d' : '#ffc44d';
    var pulse = 1 + Math.sin(s.timeSec * 4) * 0.03;
    var r = pos.radius * pulse;
    ctx.save();
    ctx.shadowColor = ringCol; ctx.shadowBlur = 26;
    ctx.strokeStyle = ringCol; ctx.lineWidth = 11;
    ctx.beginPath(); ctx.ellipse(pos.x, pos.y, r, r * 0.94, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.shadowBlur = 0;
    ctx.strokeStyle = 'rgba(255,255,255,0.85)'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.ellipse(pos.x, pos.y, r - 9, (r - 9) * 0.94, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = ringCol;
    for (var i = 0; i < 8; i++) {
      var a = i * Math.PI / 4 + s.timeSec * 0.35;
      var tx = pos.x + Math.cos(a) * (r + 20), ty = pos.y + Math.sin(a) * (r + 20) * 0.94;
      ctx.save(); ctx.translate(tx, ty); ctx.rotate(a + Math.PI / 2);
      ctx.beginPath(); ctx.moveTo(0, -13); ctx.lineTo(10, 9); ctx.lineTo(-10, 9);
      ctx.closePath(); ctx.fill(); ctx.restore();
    }
    ctx.font = 'bold 25px "Trebuchet MS", Verdana, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(10,8,24,0.55)';
    var label = obj.label + '  ' + EP.formatNumber(pos.distM) + ' m';
    ctx.fillRect(pos.x - 118, pos.y + r - 52, 236, 36);
    ctx.fillStyle = '#ffffff';
    ctx.fillText(label, pos.x, pos.y + r - 26);
    ctx.restore();
  };

  /* Drop-zone reticle over the village target. */
  EP.drawDropTargetReticle = function (ctx, s) {
    var obj = EP.currentObjective(s);
    if (obj.type !== 'drop') return;
    var pos = EP.objectiveScreenPos(s);
    var tx = EP.clamp(pos.x, 240, 1040), ty = 612;
    ctx.save();
    ctx.strokeStyle = '#5dff9d'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.ellipse(tx, ty, 86, 26, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.ellipse(tx, ty, 44, 14, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(tx - 112, ty); ctx.lineTo(tx - 58, ty);
    ctx.moveTo(tx + 58, ty); ctx.lineTo(tx + 112, ty);
    ctx.moveTo(tx, ty - 44); ctx.lineTo(tx, ty - 18);
    ctx.stroke();
    ctx.font = 'bold 24px "Trebuchet MS", Verdana, sans-serif';
    ctx.textAlign = 'center'; ctx.fillStyle = '#ffffff';
    ctx.fillStyle = 'rgba(10,8,24,0.55)'; ctx.fillRect(tx - 150, ty + 34, 300, 36);
    ctx.fillStyle = '#b8ffd2';
    ctx.fillText(obj.label + ' ZONE  ' + EP.formatNumber(pos.distM) + ' m  [SPACE]',
      tx, ty + 60);
    ctx.restore();
  };
})(window.EMBER_POST);
