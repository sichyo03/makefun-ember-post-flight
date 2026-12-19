'use strict';
/* EMBER POST main loop and screens: sortie select, flight, debrief, crash.
   Deterministic staged scenes via ?scene=cover|cargo|storm|debrief exist
   so screenshots are real renders of the running game. */
(function (EP) {
  var canvas = document.getElementById('sky');
  var ctx = canvas.getContext('2d');

  EP.loadProgress = function () {
    var fallback = { stars: [0, 0, 0, 0, 0, 0], best: [0, 0, 0, 0, 0, 0],
      totalBanked: 0, highContrast: false, reducedShake: false, muted: false };
    try {
      var raw = window.localStorage.getItem('ember-post-progress-v1');
      if (!raw) return fallback;
      var parsed = JSON.parse(raw);
      for (var key in fallback) {
        if (parsed[key] === undefined) parsed[key] = fallback[key];
      }
      return parsed;
    } catch (e) { return fallback; }
  };
  EP.saveProgress = function (s) {
    try {
      window.localStorage.setItem('ember-post-progress-v1', JSON.stringify({
        stars: s.stars, best: s.best, totalBanked: s.totalBanked,
        highContrast: s.highContrast, reducedShake: s.reducedShake,
        muted: EP.audio.muted
      }));
    } catch (e) { /* private mode: progress simply stays in memory */ }
  };

  var saved = EP.loadProgress();
  EP.audio.muted = !!saved.muted;
  var view = null;

  function menuView() {
    var backdrop = EP.newFlightState(0, saved);
    backdrop.screen = 'menu';
    backdrop.bankDeg = -16; backdrop.altFt = 1240; backdrop.speedKt = 118;
    backdrop.headingDeg = 42; backdrop.fuel = 63; backdrop.hull = 92;
    backdrop.objectiveIndex = 0; backdrop.staged = true;
    backdrop.clickZones = [];
    return backdrop;
  }
  function startSortie(index) {
    saved.stars = view.stars; saved.best = view.best;
    saved.totalBanked = view.totalBanked;
    saved.highContrast = view.highContrast;
    saved.reducedShake = view.reducedShake;
    view = EP.newFlightState(index, saved);
    EP.showMessage(view, view.mission.name.toUpperCase() + ' — ' +
      view.mission.brief, 6);
  }

  /* --- deterministic staged scenes for screenshots (real renders) --- */
  function stagedFlight(missionIndex, patch) {
    var s = EP.newFlightState(missionIndex, saved);
    s.staged = true; s.timeSec = 12.4;
    for (var key in patch) s[key] = patch[key];
    return s;
  }
  function placeObjectiveAhead(s, index, distM, altFt) {
    s.objectiveIndex = index;
    var obj = s.objectives[index];
    var hdg = EP.degToRad(s.headingDeg);
    obj.x = s.x + Math.sin(hdg) * distM;
    obj.y = s.y + Math.cos(hdg) * distM;
    if (altFt !== undefined) obj.altFt = altFt;
  }
  function buildStagedScene(name) {
    if (name === 'cover') {
      var cover = stagedFlight(0, { altFt: 1240, speedKt: 118, headingDeg: 42,
        fuel: 63, hull: 92, throttle: 0.42, bankDeg: -19, pitchDeg: 2,
        sortieScore: 1240, windNowKt: 6, crosswindKt: -4,
        pushOrLandDecision: false });
      placeObjectiveAhead(cover, 3, 1500, 1240);
      return cover;
    }
    if (name === 'cargo') {
      var cargo = stagedFlight(1, { altFt: 980, speedKt: 96, headingDeg: 35,
        fuel: 54, hull: 88, throttle: 0.3, bankDeg: 11, pitchDeg: -2,
        sortieScore: 860, dropsDone: 1, windNowKt: 18, crosswindKt: 18,
        pushOrLandDecision: false });
      placeObjectiveAhead(cargo, 4, 1700, 0);
      /* Swing the drop zone toward the lit village on the right. */
      var dropObj = cargo.objectives[4];
      var dropBearing = EP.degToRad(cargo.headingDeg + 18);
      dropObj.x = cargo.x + Math.sin(dropBearing) * 1700;
      dropObj.y = cargo.y + Math.cos(dropBearing) * 1700;
      cargo.crate = { x: cargo.x, y: cargo.y, altFt: 420,
        vx: 30, vy: 40, fallFpm: 2100 };
      return cargo;
    }
    if (name === 'storm') {
      var storm = stagedFlight(4, { altFt: 760, speedKt: 104, headingDeg: 48,
        fuel: 19, hull: 38, throttle: 0.36, bankDeg: -15, pitchDeg: 1,
        sortieScore: 1240, windNowKt: 28, crosswindKt: -19,
        pushOrLandDecision: true });
      placeObjectiveAhead(storm, 3, 1450, 900);
      for (var i = 0; i < 12; i++) {
        storm.particles.push({ x: -i * 21, y: -i * 5, life: 1 - i * 0.06,
          size: 11 + i * 1.9, drift: 80 });
      }
      return storm;
    }
    if (name === 'debrief') {
      var done = stagedFlight(5, { altFt: 0, speedKt: 104, headingDeg: 4,
        fuel: 34, hull: 96, throttle: 0.12, bankDeg: 0, pitchDeg: 0,
        sortieScore: 2360, totalBanked: 12480, windNowKt: 16,
        crosswindKt: 14, pushOrLandDecision: false });
      done.stars = [3, 2, 3, 2, 2, 3];
      done.best = [2480, 2210, 3150, 2380, 2690, 2860];
      done.screen = 'debrief';
      done.debrief = { grade: 'S', bonus: 500, banked: 2860,
        touchdownFpm: 148, centrelineOffsetM: 9, alignmentDeg: 4,
        touchdownSpeedKt: 104, fuelLeft: 34, hullLeft: 96,
        ringsClean: 7, ringsTotal: 8, dropsDone: 0, stars: 3,
        totalBanked: 12480, campaignWon: true };
      return done;
    }
    return null;
  }

  /* --- screen drawing helpers --- */
  function text(str, x, y, size, color, align, weight) {
    ctx.font = (weight || 'bold') + ' ' + size +
      'px "Trebuchet MS", Verdana, sans-serif';
    ctx.textAlign = align || 'left'; ctx.fillStyle = color;
    ctx.fillText(str, x, y);
  }
  function card(x, y, w, h, fill, stroke) {
    ctx.fillStyle = fill; ctx.strokeStyle = stroke; ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(x + 12, y); ctx.arcTo(x + w, y, x + w, y + h, 12);
    ctx.arcTo(x + w, y + h, x, y + h, 12); ctx.arcTo(x, y + h, x, y, 12);
    ctx.arcTo(x, y, x + w, y, 12); ctx.closePath();
    ctx.fill(); ctx.stroke();
  }
  function starRow(x, y, earned, size) {
    for (var i = 0; i < 3; i++) {
      text(i < earned ? '★' : '☆', x + i * (size + 6), y, size,
        i < earned ? '#ffd24d' : 'rgba(255,255,255,0.4)');
    }
  }
  function button(s, x, y, w, h, label, action, active) {
    card(x, y, w, h, active ? 'rgba(47,174,95,0.85)' : 'rgba(20,16,40,0.82)',
      active ? '#5dff9d' : 'rgba(255,205,130,0.7)');
    text(label, x + w / 2, y + h / 2 + 9, 23, '#ffffff', 'center');
    s.clickZones.push({ x: x, y: y, w: w, h: h, action: action });
  }

  function drawMenuScreen(s) {
    EP.drawDuskWorld(ctx, s);
    EP.drawMailPlaneChaseView(ctx, s);
    ctx.fillStyle = 'rgba(10,8,26,0.42)'; ctx.fillRect(0, 0, 1280, 800);
    s.clickZones = [];
    text('EMBER POST', 640, 86, 72, '#ffe9c4', 'center');
    text('Last mail plane of the dusk archipelago — rings pay fuel, ' +
      'landing banks the score.', 640, 126, 25, '#ffd9a0', 'center', 'normal');
    text('BANKED ' + EP.formatNumber(s.totalBanked) + ' PTS · ' +
      EP.TOTAL_RINGS + ' RINGS · 6 SORTIES', 640, 160, 23, '#b8ffd2', 'center');
    for (var i = 0; i < 6; i++) {
      var m = EP.MISSIONS[i];
      var col = i % 3, row = Math.floor(i / 3);
      var x = 56 + col * 400, y = 188 + row * 196, w = 368, h = 172;
      card(x, y, w, h, 'rgba(18,14,38,0.88)',
        m.storm ? '#7fd4ff' : 'rgba(255,205,130,0.75)');
      text((i + 1) + '. ' + m.name, x + 22, y + 42, 30, '#ffffff');
      text(m.verb + ' · ' + m.rings + ' RINGS' +
        (m.drops ? ' · ' + m.drops + ' DROPS'
          : ' · WIND ' + m.windKt + ' KT'), x + 22, y + 76, 19, '#ffd9a0');
      ctx.font = '19px "Trebuchet MS", Verdana, sans-serif';
      ctx.fillStyle = '#e6dcf5'; ctx.textAlign = 'left';
      wrapText(m.brief, x + 22, y + 104, w - 44, 23, 2);
      starRow(x + 22, y + h - 14, s.stars[i], 26);
      if (s.best[i] > 0) {
        text('BEST ' + EP.formatNumber(s.best[i]), x + w - 22, y + h - 16, 20,
          '#b8ffd2', 'right');
      }
      s.clickZones.push({ x: x, y: y, w: w, h: h, action: 'sortie-' + i });
    }
    button(s, 56, 596, 368, 52,
      (s.highContrast ? '✓ ' : '') + 'HIGH-CONTRAST HUD [C]',
      'toggle-contrast', s.highContrast);
    button(s, 456, 596, 368, 52,
      (s.reducedShake ? '✓ ' : '') + 'REDUCED SHAKE [V]',
      'toggle-shake', s.reducedShake);
    button(s, 856, 596, 368, 52,
      (EP.audio.muted ? '✓ ' : '') + 'MUTE SOUND [M]',
      'toggle-mute', EP.audio.muted);
    text('Click a sortie or press 1-6 · W/S throttle · A/D bank · ' +
      '↑/↓ pitch · mouse steers · SPACE drop · H help',
      640, 678, 23, '#ffe9c4', 'center');
    EP.drawInstrumentPanel(ctx, s);
  }
  function wrapText(str, x, y, maxW, lineH, maxLines) {
    var words = str.split(' '), line = '', lines = 0;
    for (var i = 0; i < words.length; i++) {
      var test = line ? line + ' ' + words[i] : words[i];
      if (ctx.measureText(test).width > maxW && line) {
        ctx.fillText(line, x, y + lines * lineH);
        lines++; line = words[i];
        if (lines >= maxLines) return;
      } else line = test;
    }
    if (line && lines < maxLines) ctx.fillText(line, x, y + lines * lineH);
  }

  function drawDebriefScreen(s) {
    EP.drawDuskWorld(ctx, s);
    EP.drawMailPlaneChaseView(ctx, s);
    ctx.fillStyle = 'rgba(10,8,26,0.5)'; ctx.fillRect(0, 0, 1280, 800);
    s.clickZones = [];
    var d = s.debrief;
    card(48, 54, 560, 560, 'rgba(18,14,38,0.92)', 'rgba(255,205,130,0.8)');
    text('SORTIE DEBRIEF', 328, 116, 36, '#ffd9a0', 'center');
    text(s.mission.name.toUpperCase() + ' · ' + s.mission.verb, 328, 152, 23,
      '#cbb8e8', 'center');
    text(d.grade, 180, 330, 190, d.grade === 'S' ? '#ffd24d' : '#ffffff', 'center');
    text('LANDING GRADE', 180, 368, 21, '#ffd9a0', 'center');
    starRow(292, 300, d.stars, 44);
    var rows = [
      ['Touchdown sink', d.touchdownFpm + ' fpm'],
      ['Centreline offset', d.centrelineOffsetM + ' m'],
      ['Touchdown speed', d.touchdownSpeedKt + ' kt'],
      ['Rings clean', d.ringsClean + ' / ' + d.ringsTotal],
      ['Fuel / hull left', d.fuelLeft + ' / ' + d.hullLeft + '%'],
      ['Landing bonus', '+' + d.bonus + ' pts'],
      ['BANKED THIS SORTIE', EP.formatNumber(d.banked) + ' pts'],
      ['TOTAL BANKED', EP.formatNumber(d.totalBanked) + ' pts']
    ];
    for (var i = 0; i < rows.length; i++) {
      var y = 408 + i * 24;
      text(rows[i][0], 92, y, 22, '#e6dcf5', 'left', 'normal');
      text(rows[i][1], 564, y, 22, i >= 6 ? '#b8ffd2' : '#ffffff', 'right');
    }
    if (d.campaignWon) {
      text('★ ALL SIX SORTIES FLOWN — POST DELIVERED ★', 328, 600,
        21, '#ffd24d', 'center');
    }
    /* Right: the six-sortie board with stars. */
    card(640, 54, 592, 560, 'rgba(18,14,38,0.92)', 'rgba(255,205,130,0.8)');
    text('THE DUSK ROUND — 6 SORTIES · 36 RINGS', 936, 116, 25, '#ffd9a0', 'center');
    for (var j = 0; j < 6; j++) {
      var m = EP.MISSIONS[j];
      var yy = 168 + j * 66;
      if (j === s.missionIndex) {
        card(668, yy - 34, 536, 56, 'rgba(47,174,95,0.28)', '#5dff9d');
      }
      text((j + 1) + '. ' + m.name, 692, yy - 4, 26, '#ffffff');
      text(m.verb, 692, yy + 20, 16, '#ffd9a0');
      starRow(1010, yy, s.stars[j], 28);
      text(s.best[j] ? EP.formatNumber(s.best[j]) : '—', 1180, yy, 22,
        '#b8ffd2', 'right');
    }
    button(s, 640, 634, 284, 54, 'NEXT SORTIE ▶', 'next-sortie', false);
    button(s, 948, 634, 284, 54, 'SORTIE BOARD', 'menu', false);
    EP.drawInstrumentPanel(ctx, s);
  }

  function drawCrashScreen(s) {
    EP.drawDuskWorld(ctx, s);
    ctx.fillStyle = 'rgba(26,8,14,0.55)'; ctx.fillRect(0, 0, 1280, 800);
    s.clickZones = [];
    var c = s.crash;
    card(240, 130, 800, 430, 'rgba(24,12,26,0.94)', '#ff8a7a');
    text('THE POST DID NOT GET THROUGH', 640, 206, 40, '#ffb3a6', 'center');
    ctx.font = '25px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillStyle = '#fff0e8'; ctx.textAlign = 'center';
    wrapText(c.cause, 640, 262, 680, 34, 3);
    text('Sortie score lost: ' + EP.formatNumber(c.lostScore) + ' pts', 640, 392,
      30, '#ffd24d', 'center');
    text('Speed ' + c.speedKt + ' kt · Fuel ' + c.fuelLeft + ' · Hull ' +
      c.hullLeft + '% · Rings clean ' + c.ringsClean + '/' + c.ringsTotal,
      640, 438, 24, '#e6dcf5', 'center');
    text('Banked total is safe: ' + EP.formatNumber(s.totalBanked) + ' pts',
      640, 478, 24, '#b8ffd2', 'center');
    button(s, 330, 584, 290, 56, 'FLY IT AGAIN [R]', 'retry', false);
    button(s, 660, 584, 290, 56, 'SORTIE BOARD', 'menu', false);
    EP.drawInstrumentPanel(ctx, s);
  }

  function drawFlightScreen(s) {
    ctx.save();
    if (s.shakePx > 0 && !s.staged) {
      ctx.translate((Math.random() - 0.5) * s.shakePx,
        (Math.random() - 0.5) * s.shakePx);
    }
    EP.drawDuskWorld(ctx, s);
    EP.drawGlowingTargetRing(ctx, s);
    EP.drawDropTargetReticle(ctx, s);
    EP.drawFallingCargoCrate(ctx, s);
    EP.drawMailPlaneChaseView(ctx, s);
    ctx.restore();
    EP.drawFlightHud(ctx, s);
    EP.drawInstrumentPanel(ctx, s);
  }

  /* --- interaction --- */
  function handleAction(action) {
    if (action.indexOf('sortie-') === 0) {
      startSortie(parseInt(action.slice(7), 10));
    } else if (action === 'toggle-contrast') {
      view.highContrast = !view.highContrast; EP.saveProgress(view);
    } else if (action === 'toggle-shake') {
      view.reducedShake = !view.reducedShake; EP.saveProgress(view);
    } else if (action === 'toggle-mute') {
      EP.audio.toggleMute(); EP.saveProgress(view);
    } else if (action === 'menu') {
      saved.stars = view.stars; saved.best = view.best;
      saved.totalBanked = view.totalBanked;
      saved.highContrast = view.highContrast;
      saved.reducedShake = view.reducedShake;
      view = menuView();
    } else if (action === 'next-sortie') {
      startSortie((view.missionIndex + 1) % 6);
    } else if (action === 'retry') {
      startSortie(view.missionIndex);
    }
  }
  EP.input.onClickZone = function (x, y) {
    var zones = view.clickZones || [];
    for (var i = 0; i < zones.length; i++) {
      var z = zones[i];
      if (x >= z.x && x <= z.x + z.w && y >= z.y && y <= z.y + z.h) {
        handleAction(z.action);
        return;
      }
    }
  };
  EP.input.onKeyPress = function (key) {
    if (view.screen === 'menu') {
      if (key >= '1' && key <= '6') startSortie(parseInt(key, 10) - 1);
      else if (key === 'c') handleAction('toggle-contrast');
      else if (key === 'v') handleAction('toggle-shake');
      else if (key === 'm') handleAction('toggle-mute');
      return;
    }
    if (view.screen === 'debrief') {
      if (key === 'enter' || key === ' ') handleAction('next-sortie');
      else if (key === 'escape') handleAction('menu');
      return;
    }
    if (view.screen === 'crash') {
      if (key === 'r' || key === 'enter') handleAction('retry');
      else if (key === 'escape') handleAction('menu');
      return;
    }
    if (key === 'p' || key === 'escape') view.paused = !view.paused;
    else if (key === 'h') view.helpOpen = !view.helpOpen;
    else if (key === 'r') startSortie(view.missionIndex);
    else if (key === 'm') handleAction('toggle-mute');
    else if (key === ' ') EP.releaseCargoCrate(view);
  };

  /* --- boot --- */
  var sceneParam = null;
  try {
    sceneParam = new URLSearchParams(window.location.search).get('scene');
  } catch (e) { sceneParam = null; }
  view = (sceneParam && buildStagedScene(sceneParam)) || menuView();
  EP.attachInputControls(canvas);
  EP.debugState = function () {
    return { screen: view.screen, mission: view.mission.name,
      altFt: Math.round(view.altFt), speedKt: Math.round(view.speedKt),
      fuel: Math.round(view.fuel), hull: Math.round(view.hull),
      sortieScore: view.sortieScore, objectiveIndex: view.objectiveIndex,
      totalRings: EP.TOTAL_RINGS };
  };

  var lastMs = performance.now(), stallBeepAt = 0;
  function frame(nowMs) {
    var dt = Math.min(0.033, (nowMs - lastMs) / 1000);
    lastMs = nowMs;
    if (view.screen === 'fly' && !view.paused && !view.staged) {
      EP.stepFlightModel(view, EP.readFlightInput(), dt);
      if (view.stalled && view.timeSec - stallBeepAt > 0.9) {
        stallBeepAt = view.timeSec;
        EP.audio.playStallWarningBeep();
      }
    } else if (view.staged) {
      view.propAngle += dt * 24;
    }
    EP.audio.updateEngineHumPitch(view.throttle, view.speedKt, view.engineOut);
    if (view.screen === 'menu') drawMenuScreen(view);
    else if (view.screen === 'debrief') drawDebriefScreen(view);
    else if (view.screen === 'crash') drawCrashScreen(view);
    else drawFlightScreen(view);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
})(window.EMBER_POST);
