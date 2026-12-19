'use strict';
/* EMBER POST flight model: energy, stall, overspeed, wind drift, banking turns. */
window.EMBER_POST = window.EMBER_POST || {};
(function (EP) {
  EP.CLEAN_MIN_KT = 90;          /* clean ring-pass speed window, low edge */
  EP.CLEAN_MAX_KT = 140;         /* clean ring-pass speed window, high edge */
  EP.STALL_KT = 62;              /* below this the wing lets go */
  EP.OVERSPEED_KT = 190;         /* above this the airframe complains */

  EP.clamp = function (v, lo, hi) { return v < lo ? lo : (v > hi ? hi : v); };
  EP.lerp = function (a, b, t) { return a + (b - a) * t; };
  EP.degToRad = function (d) { return d * Math.PI / 180; };
  EP.wrapHeading = function (h) { h %= 360; return h < 0 ? h + 360 : h; };
  /* Signed smallest difference a-b in degrees, -180..180. */
  EP.headingDelta = function (a, b) {
    var d = EP.wrapHeading(a - b);
    return d > 180 ? d - 360 : d;
  };
  EP.bearingTo = function (fromX, fromY, toX, toY) {
    return EP.wrapHeading(Math.atan2(toX - fromX, toY - fromY) * 180 / Math.PI);
  };
  EP.distanceMetres = function (x1, y1, x2, y2) {
    var dx = x2 - x1, dy = y2 - y1;
    return Math.sqrt(dx * dx + dy * dy);
  };
  EP.formatNumber = function (n) {
    return String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  };

  /* Fresh flight state for one sortie. Runway sits at world origin, heading 000. */
  EP.newFlightState = function (missionIndex, saved) {
    var m = EP.MISSIONS[missionIndex];
    return {
      screen: 'fly', missionIndex: missionIndex, mission: m,
      x: m.startX, y: m.startY, altFt: m.startAltFt,
      speedKt: m.startSpeedKt, throttle: m.startThrottle,
      headingDeg: m.startHeadingDeg, bankDeg: 0, pitchDeg: 0,
      verticalFpm: 0, fuel: m.startFuel, hull: 100,
      sortieScore: 0, ringCleanCount: 0, ringTotalCount: 0, dropsDone: 0,
      objectiveIndex: 0, objectives: EP.buildObjectives(m),
      crate: null, particles: [], timeSec: 0, propAngle: 0,
      stalled: false, overspeed: false, engineOut: false,
      shakePx: 0, message: '', messageUntil: 0, banner: '',
      paused: false, helpOpen: false, staged: false,
      windKt: m.windKt, windFromDeg: m.windFromDeg,
      debrief: null, crash: null,
      stars: saved.stars.slice(), best: saved.best.slice(),
      totalBanked: saved.totalBanked,
      highContrast: saved.highContrast, reducedShake: saved.reducedShake,
      muted: saved.muted, clickZones: []
    };
  };

  /* One physics tick. input: {throttleDelta, bankTarget, pitchTarget}. */
  EP.stepFlightModel = function (s, input, dt) {
    s.timeSec += dt;
    s.propAngle += dt * (6 + s.throttle * 46);

    /* Throttle discipline: W/S move the lever, speed chases it with lag. */
    if (!s.engineOut) {
      s.throttle = EP.clamp(s.throttle + input.throttleDelta * dt * 0.55, 0, 1);
    } else {
      s.throttle = 0;
    }
    var leverSpeedKt = 55 + 155 * s.throttle;
    s.speedKt += (leverSpeedKt - s.speedKt) * Math.min(1, dt * 0.45);

    /* Energy trade: climbing bleeds speed, diving buys it back. */
    s.speedKt -= Math.sin(EP.degToRad(s.pitchDeg)) * 30 * dt;
    s.speedKt = EP.clamp(s.speedKt, 38, 215);

    /* Stall handling: below 62 kt the nose drops whether you ask or not. */
    s.stalled = s.speedKt < EP.STALL_KT;
    var pitchTarget = input.pitchTarget;
    if (s.stalled) pitchTarget = -14;
    s.pitchDeg = EP.lerp(s.pitchDeg, pitchTarget, Math.min(1, dt * 2.6));

    /* Banking turns the plane; slower flight turns tighter. */
    s.bankDeg = EP.lerp(s.bankDeg, input.bankTarget, Math.min(1, dt * 3.2));
    var turnRateDegPerSec = s.bankDeg * 0.62 * EP.clamp(120 / s.speedKt, 0.55, 1.7);
    s.headingDeg = EP.wrapHeading(s.headingDeg + turnRateDegPerSec * dt);

    /* Vertical speed from pitch and airspeed (1 kt = 101.3 ft/min). */
    s.verticalFpm = Math.sin(EP.degToRad(s.pitchDeg)) * s.speedKt * 101.3;
    if (s.stalled) s.verticalFpm -= 950;
    s.altFt += s.verticalFpm / 60 * dt;
    if (s.altFt > 6500) { s.altFt = 6500; }

    /* Forward motion over the archipelago plus wind drift and gusts. */
    var speedMs = s.speedKt * 0.5144;
    var hdg = EP.degToRad(s.headingDeg);
    s.x += Math.sin(hdg) * speedMs * dt;
    s.y += Math.cos(hdg) * speedMs * dt;
    var gustKt = Math.sin(s.timeSec * 0.9 + s.missionIndex * 2.1) * s.mission.gustKt;
    var windNowKt = Math.max(0, s.windKt + gustKt);
    s.windNowKt = windNowKt;
    var windToward = EP.degToRad(EP.wrapHeading(s.windFromDeg + 180));
    s.x += Math.sin(windToward) * windNowKt * 0.5144 * 0.35 * dt;
    s.y += Math.cos(windToward) * windNowKt * 0.5144 * 0.35 * dt;
    /* Crosswind component across the nose, for the HUD readout. */
    s.crosswindKt = Math.round(Math.sin(EP.degToRad(
      EP.headingDelta(s.windFromDeg, s.headingDeg))) * windNowKt);

    /* Airframe shake: stall and overspeed both talk through the stick. */
    s.overspeed = s.speedKt > EP.OVERSPEED_KT;
    var shake = 0;
    if (s.stalled) shake = 7;
    else if (s.overspeed) shake = 4;
    if (s.mission.storm) shake += 1.6;
    s.shakePx = s.reducedShake ? shake * 0.15 : shake;

    EP.burnFuelAndCheckDecisions(s, dt);
    EP.updateFallingCrate(s, dt);
    EP.updateSmokeTrail(s, dt);
    EP.checkObjectiveProgress(s);
    if (s.altFt <= 0 && s.screen === 'fly') {
      s.altFt = 0;
      EP.resolveTouchdown(s);
    }
    if (s.hull <= 0 && s.screen === 'fly') {
      EP.resolveCrash(s, 'Hull gave out at ' + Math.round(s.altFt) +
        ' ft — the mail plane came apart before the ground arrived.');
    }
  };

  EP.showMessage = function (s, text, seconds) {
    s.message = text;
    s.messageUntil = s.timeSec + (seconds || 3);
  };
})(window.EMBER_POST);
