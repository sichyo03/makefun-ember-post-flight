'use strict';
/* HUD and lit instrument panel. Big type (>=28 px) so it survives being
   shrunk to thumbnail size: altitude, speed, heading, fuel, hull,
   throttle, objective, clean speed window, compass strip, minimap. */
(function (EP) {
  function panel(ctx, x, y, w, h, s) {
    ctx.fillStyle = s.highContrast ? 'rgba(0,0,0,0.92)' : 'rgba(14,12,30,0.62)';
    ctx.strokeStyle = s.highContrast ? '#ffe600' : 'rgba(255,205,130,0.55)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x + 10, y); ctx.arcTo(x + w, y, x + w, y + h, 10);
    ctx.arcTo(x + w, y + h, x, y + h, 10); ctx.arcTo(x, y + h, x, y, 10);
    ctx.arcTo(x, y, x + w, y, 10); ctx.closePath();
    ctx.fill(); ctx.stroke();
  }
  function text(ctx, str, x, y, size, color, align, weight) {
    ctx.font = (weight || 'bold') + ' ' + size + 'px "Trebuchet MS", Verdana, sans-serif';
    ctx.textAlign = align || 'left'; ctx.fillStyle = color;
    ctx.fillText(str, x, y);
  }
  function bar(ctx, x, y, w, h, frac, color, s) {
    ctx.fillStyle = 'rgba(255,255,255,0.16)';
    ctx.fillRect(x, y, w, h);
    ctx.fillStyle = color;
    ctx.fillRect(x, y, w * EP.clamp(frac, 0, 1), h);
    ctx.strokeStyle = s.highContrast ? '#ffffff' : 'rgba(255,255,255,0.4)';
    ctx.lineWidth = 1.4; ctx.strokeRect(x, y, w, h);
  }
  function pad3(n) { return ('00' + Math.round(n)).slice(-3); }

  EP.drawCompassStrip = function (ctx, s) {
    var cx = 640, y = 82, w = 430;
    panel(ctx, cx - w / 2, y - 4, w, 40, s);
    ctx.save();
    ctx.beginPath(); ctx.rect(cx - w / 2 + 4, y - 2, w - 8, 36); ctx.clip();
    for (var d = -60; d <= 60; d += 10) {
      var hdg = EP.wrapHeading(Math.round((s.headingDeg + d) / 10) * 10);
      var x = cx + EP.headingDelta(hdg, s.headingDeg) * 3.4;
      var major = hdg % 30 === 0;
      ctx.strokeStyle = '#ffd9a0'; ctx.lineWidth = major ? 3 : 1.6;
      ctx.beginPath(); ctx.moveTo(x, y + 2); ctx.lineTo(x, y + (major ? 14 : 9));
      ctx.stroke();
      if (major) {
        var label = hdg === 0 ? 'N' : hdg === 90 ? 'E' : hdg === 180 ? 'S'
          : hdg === 270 ? 'W' : pad3(hdg);
        text(ctx, label, x, y + 32, 19, '#ffe9c4', 'center');
      }
    }
    ctx.restore();
    ctx.fillStyle = '#5dff9d';
    ctx.beginPath();
    ctx.moveTo(cx - 9, y - 4); ctx.lineTo(cx + 9, y - 4); ctx.lineTo(cx, y + 8);
    ctx.closePath(); ctx.fill();
  };

  /* Speed-window indicator: green CLEAN zone 90-140 kt with live needle. */
  EP.drawSpeedWindowIndicator = function (ctx, s) {
    var x = 425, y = 128, w = 430, h = 26;
    var lo = 50, hi = 215;
    function sx(kt) { return x + (kt - lo) / (hi - lo) * w; }
    panel(ctx, x - 8, y - 6, w + 16, h + 30, s);
    ctx.fillStyle = 'rgba(255,90,77,0.5)';
    ctx.fillRect(x, y, sx(EP.STALL_KT) - x, h);
    ctx.fillStyle = 'rgba(255,196,77,0.45)';
    ctx.fillRect(sx(EP.STALL_KT), y, sx(EP.CLEAN_MIN_KT) - sx(EP.STALL_KT), h);
    ctx.fillStyle = '#2fae5f';
    ctx.fillRect(sx(EP.CLEAN_MIN_KT), y, sx(EP.CLEAN_MAX_KT) - sx(EP.CLEAN_MIN_KT), h);
    ctx.fillStyle = 'rgba(255,196,77,0.45)';
    ctx.fillRect(sx(EP.CLEAN_MAX_KT), y, sx(EP.OVERSPEED_KT) - sx(EP.CLEAN_MAX_KT), h);
    ctx.fillStyle = 'rgba(255,90,77,0.55)';
    ctx.fillRect(sx(EP.OVERSPEED_KT), y, x + w - sx(EP.OVERSPEED_KT), h);
    var clean = EP.ringPassIsClean(s.speedKt);
    var nx = sx(EP.clamp(s.speedKt, lo, hi));
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.moveTo(nx - 8, y - 4); ctx.lineTo(nx + 8, y - 4); ctx.lineTo(nx, y + 8);
    ctx.closePath(); ctx.fill();
    ctx.fillRect(nx - 1.6, y, 3.2, h);
    ctx.save();
    ctx.shadowColor = 'rgba(0,0,0,0.75)'; ctx.shadowBlur = 5;
    text(ctx, clean ? 'CLEAN 90-140' : 'CLEAN ZONE 90-140',
      (sx(EP.CLEAN_MIN_KT) + sx(EP.CLEAN_MAX_KT)) / 2 + 12, y + 20, 17,
      clean ? '#ffffff' : '#dfffe9', 'center');
    ctx.restore();
    text(ctx, 'STALL', sx(56), y + 20, 13, '#ffd2cc', 'center');
  };

  EP.drawFlightHud = function (ctx, s) {
    var ink = s.highContrast ? '#ffffff' : '#fff6e0';
    var dim = s.highContrast ? '#ffe600' : '#ffd9a0';
    var obj = EP.currentObjective(s);
    var pos = EP.objectiveScreenPos(s);

    /* Top-left: the three numbers a pilot flies by. */
    panel(ctx, 16, 14, 348, 128, s);
    text(ctx, 'ALT FT', 34, 58, 26, dim);
    text(ctx, EP.formatNumber(s.altFt), 150, 60, 40, ink);
    text(ctx, 'SPD KT', 34, 106, 26, dim);
    text(ctx, String(Math.round(s.speedKt)), 150, 108, 40,
      s.stalled ? '#ff6a5e' : EP.ringPassIsClean(s.speedKt) ? '#5dff9d' : ink);
    text(ctx, 'HDG', 262, 58, 26, dim);
    text(ctx, pad3(s.headingDeg) + '°', 256, 108, 38, ink);

    /* Top-centre objective banner. */
    panel(ctx, 386, 14, 508, 58, s);
    var bannerText;
    if (obj.type === 'ring') {
      bannerText = '◎ ' + obj.label + '  CLEAN +300 · +6 FUEL';
    } else if (obj.type === 'drop') {
      bannerText = '▣ ' + obj.label + '  SPACE = DROP CRATE';
    } else if (obj.type === 'rescue') {
      bannerText = '✦ LIGHTHOUSE PASS  LOW + SLOW';
    } else {
      bannerText = '▼ LAND TO BANK ' + EP.formatNumber(s.sortieScore) + ' PTS';
    }
    text(ctx, bannerText, 640, 53, 28, ink, 'center');
    EP.drawCompassStrip(ctx, s);
    EP.drawSpeedWindowIndicator(ctx, s);

    /* Objective direction arrow chip. */
    var arrow = pos.diffDeg < -12 ? '◀◀' : pos.diffDeg > 12 ? '▶▶' : '▲';
    panel(ctx, 386, 196, 508, 40, s);
    text(ctx, arrow + '  ' + obj.label + '  ' + EP.formatNumber(pos.distM) +
      ' m  ·  BRG ' + pad3(pos.bearingDeg) + '°', 640, 225, 24, dim, 'center');

    /* Top-right: fuel, hull, throttle, wind. */
    panel(ctx, 916, 14, 348, 196, s);
    var fuelCol = s.fuel < 25 ? '#ff5a4d' : s.fuel < 45 ? '#ffc44d' : '#5dff9d';
    text(ctx, 'FUEL', 934, 52, 27, dim);
    text(ctx, String(Math.round(s.fuel)), 1246, 54, 36, fuelCol, 'right');
    bar(ctx, 934, 62, 312, 15, s.fuel / 100, fuelCol, s);
    var hullCol = s.hull < 50 ? '#ff5a4d' : s.hull < 75 ? '#ffc44d' : '#7fd4ff';
    text(ctx, 'HULL', 934, 106, 27, dim);
    text(ctx, Math.round(s.hull) + '%', 1246, 108, 36, hullCol, 'right');
    bar(ctx, 934, 116, 312, 15, s.hull / 100, hullCol, s);
    text(ctx, 'THR', 934, 160, 24, dim);
    bar(ctx, 1000, 142, 150, 17, s.throttle, '#ffb35c', s);
    text(ctx, Math.round(s.throttle * 100) + '%', 1162, 160, 24, ink);
    var cross = s.crosswindKt || 0;
    text(ctx, 'WIND ' + Math.round(s.windNowKt || s.windKt) + ' KT · XWIND ' +
      Math.abs(cross) + ' KT' + (cross > 1 ? ' R' : cross < -1 ? ' L' : ''),
      934, 194, 22, dim);

    /* Stall / overspeed warnings. */
    if (s.stalled && (s.timeSec % 0.7) < 0.48) {
      panel(ctx, 470, 252, 340, 52, s);
      text(ctx, '⚠ STALL — NOSE DOWN', 640, 289, 31, '#ff6a5e', 'center');
    } else if (s.overspeed) {
      panel(ctx, 480, 252, 320, 52, s);
      text(ctx, 'OVERSPEED ' + Math.round(s.speedKt) + ' KT', 640, 289, 29,
        '#ffc44d', 'center');
    }

    /* Toast message. */
    if (s.message && s.timeSec < s.messageUntil) {
      panel(ctx, 290, 566, 700, 44, s);
      text(ctx, s.message, 640, 597, 26, '#b8ffd2', 'center');
    }

    EP.drawPushOrLandBanner(ctx, s);
    if (s.paused) {
      ctx.fillStyle = 'rgba(8,6,20,0.55)'; ctx.fillRect(0, 0, 1280, 692);
      text(ctx, 'PAUSED', 640, 330, 64, ink, 'center');
      text(ctx, 'P / Esc to resume · R restart sortie · H help', 640, 382, 27,
        dim, 'center');
    }
    if (s.helpOpen) EP.drawHelpOverlay(ctx, s);
  };

  /* The push-vs-land decision, impossible to miss below 25 fuel. */
  EP.drawPushOrLandBanner = function (ctx, s) {
    if (!s.pushOrLandDecision) return;
    var flash = (s.timeSec % 1.2) < 0.85;
    ctx.fillStyle = flash ? 'rgba(122,26,18,0.88)' : 'rgba(80,18,14,0.88)';
    ctx.strokeStyle = '#ffc44d'; ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(150, 622); ctx.arcTo(1130, 622, 1130, 680, 12);
    ctx.arcTo(1130, 680, 150, 680, 12); ctx.arcTo(150, 680, 150, 622, 12);
    ctx.arcTo(150, 622, 1130, 622, 12); ctx.closePath();
    ctx.fill(); ctx.stroke();
    text(ctx, 'FUEL ' + Math.round(s.fuel) + ' — LAND TO BANK ' +
      EP.formatNumber(s.sortieScore) + ' PTS  or  PUSH: NEXT RING +6 FUEL',
      640, 659, 27, '#ffe9c4', 'center');
  };

  function drawDial(ctx, x, y, r, label, frac, digital, needleCol) {
    ctx.save();
    ctx.shadowColor = 'rgba(255,180,80,0.55)'; ctx.shadowBlur = 14;
    ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fillStyle = '#191426'; ctx.fill();
    ctx.shadowBlur = 0;
    ctx.strokeStyle = '#c9a86a'; ctx.lineWidth = 3.4; ctx.stroke();
    for (var i = 0; i <= 10; i++) {
      var a = Math.PI * 0.75 + i / 10 * Math.PI * 1.5;
      ctx.strokeStyle = '#ffd9a0'; ctx.lineWidth = i % 5 === 0 ? 3 : 1.6;
      ctx.beginPath();
      ctx.moveTo(x + Math.cos(a) * (r - 9), y + Math.sin(a) * (r - 9));
      ctx.lineTo(x + Math.cos(a) * (r - 3), y + Math.sin(a) * (r - 3));
      ctx.stroke();
    }
    var na = Math.PI * 0.75 + EP.clamp(frac, 0, 1) * Math.PI * 1.5;
    ctx.strokeStyle = needleCol; ctx.lineWidth = 4.4; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(x, y);
    ctx.lineTo(x + Math.cos(na) * (r - 13), y + Math.sin(na) * (r - 13));
    ctx.stroke();
    ctx.beginPath(); ctx.arc(x, y, 5.5, 0, Math.PI * 2);
    ctx.fillStyle = '#e8dcc0'; ctx.fill();
    text(ctx, label, x, y + r - 7, 14, '#ffd9a0', 'center');
    text(ctx, digital, x, y + 21, 18, '#aef2c0', 'center');
    ctx.restore();
  }

  EP.drawMinimap = function (ctx, s, x, y, w, h) {
    ctx.fillStyle = '#14263e'; ctx.fillRect(x, y, w, h);
    ctx.strokeStyle = '#c9a86a'; ctx.lineWidth = 2.4; ctx.strokeRect(x, y, w, h);
    function mx(wx) { return x + w / 2 + wx / 11500 * w; }
    function my(wy) { return y + h / 2 - wy / 11500 * h; }
    ctx.beginPath();
    ctx.ellipse(mx(0), my(0), w * 0.27, h * 0.26, -0.2, 0, Math.PI * 2);
    ctx.fillStyle = '#3f7a48'; ctx.fill();
    ctx.strokeStyle = '#f4f1e6'; ctx.lineWidth = 3.4;
    ctx.beginPath(); ctx.moveTo(mx(0), my(-700)); ctx.lineTo(mx(0), my(700));
    ctx.stroke();
    ctx.fillStyle = '#ffd977';
    ctx.fillRect(mx(-1500) - 3, my(200) - 3, 6, 6);
    ctx.fillStyle = '#ffeeb0';
    ctx.beginPath(); ctx.arc(mx(2600), my(1500), 4.5, 0, Math.PI * 2); ctx.fill();
    var obj = EP.currentObjective(s);
    ctx.fillStyle = '#5dff9d';
    ctx.beginPath(); ctx.arc(mx(obj.x), my(obj.y), 6, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#5dff9d'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(mx(obj.x), my(obj.y), 10, 0, Math.PI * 2); ctx.stroke();
    var px = mx(s.x), py = my(s.y), ha = EP.degToRad(s.headingDeg);
    ctx.fillStyle = '#ffffff';
    ctx.save(); ctx.translate(px, py); ctx.rotate(ha);
    ctx.beginPath();
    ctx.moveTo(0, -10); ctx.lineTo(6.5, 8); ctx.lineTo(0, 4); ctx.lineTo(-6.5, 8);
    ctx.closePath(); ctx.fill(); ctx.restore();
    text(ctx, 'MAP', x + 8, y + 20, 15, '#ffd9a0');
  };

  /* Lit instrument panel strip along the bottom of the frame. */
  EP.drawInstrumentPanel = function (ctx, s) {
    var grad = ctx.createLinearGradient(0, 692, 0, 800);
    grad.addColorStop(0, '#3a2c33'); grad.addColorStop(0.14, '#2a2030');
    grad.addColorStop(1, '#171222');
    ctx.fillStyle = grad; ctx.fillRect(0, 692, 1280, 108);
    ctx.fillStyle = '#c9a86a'; ctx.fillRect(0, 692, 1280, 3);
    ctx.fillStyle = 'rgba(255,220,170,0.5)';
    for (var rivet = 0; rivet < 16; rivet++) {
      ctx.beginPath();
      ctx.arc(28 + rivet * 80, 702, 2.6, 0, Math.PI * 2); ctx.fill();
    }
    drawDial(ctx, 108, 748, 46, 'ALT FT', s.altFt / 6500,
      EP.formatNumber(s.altFt), '#ffb35c');
    drawDial(ctx, 232, 748, 46, 'SPD KT', s.speedKt / 220,
      String(Math.round(s.speedKt)),
      EP.ringPassIsClean(s.speedKt) ? '#5dff9d' : '#ffb35c');
    drawDial(ctx, 356, 748, 46, 'HDG', s.headingDeg / 360,
      pad3(s.headingDeg) + '°', '#7fd4ff');
    /* Artificial horizon ball. */
    ctx.save();
    ctx.beginPath(); ctx.arc(480, 748, 46, 0, Math.PI * 2); ctx.clip();
    ctx.translate(480, 748); ctx.rotate(EP.degToRad(-s.bankDeg) * 0.8);
    ctx.fillStyle = '#4d7fa8'; ctx.fillRect(-52, -52 + s.pitchDeg * 1.6, 104, 52);
    ctx.fillStyle = '#7a5230'; ctx.fillRect(-52, s.pitchDeg * 1.6, 104, 52);
    ctx.restore();
    ctx.beginPath(); ctx.arc(480, 748, 46, 0, Math.PI * 2);
    ctx.strokeStyle = '#c9a86a'; ctx.lineWidth = 3.4; ctx.stroke();
    ctx.strokeStyle = '#ffe600'; ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(448, 748); ctx.lineTo(468, 748);
    ctx.moveTo(492, 748); ctx.lineTo(512, 748);
    ctx.stroke();
    text(ctx, 'ATT', 480, 784, 15, '#ffd9a0', 'center');

    text(ctx, 'EMBER POST', 700, 728, 27, '#ffd9a0', 'center');
    text(ctx, 'SORTIE ' + EP.formatNumber(s.sortieScore) + ' PTS', 700, 760, 30,
      '#ffffff', 'center');
    text(ctx, 'BANKED ' + EP.formatNumber(s.totalBanked) + '  ·  ' +
      s.mission.verb, 700, 788, 19, '#cbb8e8', 'center');
    EP.drawMinimap(ctx, s, 892, 704, 368, 88);
  };

  EP.drawHelpOverlay = function (ctx, s) {
    ctx.fillStyle = 'rgba(8,6,20,0.78)'; ctx.fillRect(0, 0, 1280, 692);
    panel(ctx, 290, 120, 700, 470, s);
    text(ctx, 'HOW TO FLY THE POST', 640, 176, 38, '#ffe9c4', 'center');
    var lines = [
      'W / S — throttle up / down        A / D — bank left / right',
      '↑ / ↓ — climb / descend           Mouse — steer (move to bank+pitch)',
      'SPACE — drop cargo crate          P / Esc — pause    R — restart',
      'M — mute    H — this help',
      '',
      'Rings: pass at 90-140 kt for CLEAN x2 (+300, +6 fuel).',
      'Outside the window pays less. Clipping a ring costs 8 hull.',
      'Stall below 62 kt. Overspeed shake above 190 kt.',
      'Fuel under 25: land to BANK your sortie score, or push',
      'for the next ring. Crash and the sortie score is lost.',
      'Land gently on the runway, centred, for grade S.'
    ];
    for (var i = 0; i < lines.length; i++) {
      text(ctx, lines[i], 640, 224 + i * 33, 24, '#fff6e0', 'center', 'normal');
    }
  };
})(window.EMBER_POST);
