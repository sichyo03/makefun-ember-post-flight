'use strict';
/* The heart of EMBER POST: every ring pays fuel, every mistake costs hull,
   and below 25 fuel the pilot must choose — push on, or land and bank. */
(function (EP) {
  EP.RING_FUEL_REWARD = 6;
  EP.RING_CLIP_HULL_DAMAGE = 8;
  EP.TERRAIN_SCRAPE_HULL_DAMAGE = 20;
  EP.LOW_FUEL_DECISION_LINE = 25;

  /* Fuel burn follows the throttle lever; empty tanks kill the engine. */
  EP.burnFuelAndCheckDecisions = function (s, dt) {
    if (s.fuel > 0) {
      s.fuel = Math.max(0, s.fuel - (0.07 + s.throttle * 0.52) * dt);
      if (s.fuel <= 0 && !s.engineOut) {
        s.engineOut = true;
        EP.showMessage(s, 'ENGINE OUT — GLIDE TO THE RUNWAY', 5);
        EP.audio.playStallWarningBeep();
      }
    }
    s.pushOrLandDecision = s.fuel < EP.LOW_FUEL_DECISION_LINE && s.screen === 'fly';
  };

  /* Ring clean-window check: 90-140 kt is CLEAN and pays double. */
  EP.ringPassIsClean = function (speedKt) {
    return speedKt >= EP.CLEAN_MIN_KT && speedKt <= EP.CLEAN_MAX_KT;
  };

  EP.awardCleanOrScruffyRingPass = function (s, objective) {
    var clean = EP.ringPassIsClean(s.speedKt);
    s.ringTotalCount++;
    if (clean) {
      s.ringCleanCount++;
      s.sortieScore += 300;
      s.fuel = Math.min(100, s.fuel + EP.RING_FUEL_REWARD);
      if (s.fuel > 0) s.engineOut = false;
      EP.showMessage(s, objective.label + ' CLEAN x2  +300 PTS  +' +
        EP.RING_FUEL_REWARD + ' FUEL', 3);
    } else {
      s.sortieScore += 120;
      s.fuel = Math.min(100, s.fuel + 2);
      EP.showMessage(s, objective.label + ' THROUGH AT ' + Math.round(s.speedKt) +
        ' KT — OUTSIDE 90-140, +120 PTS', 3);
    }
    EP.audio.playRingChime(clean);
    s.objectiveIndex++;
  };

  /* Clipping the ring edge: hull damage, no fuel, objective still advances. */
  EP.applyRingClipDamage = function (s, objective) {
    s.ringTotalCount++;
    s.hull = Math.max(0, s.hull - EP.RING_CLIP_HULL_DAMAGE);
    EP.showMessage(s, 'CLIPPED ' + objective.label + '  -' +
      EP.RING_CLIP_HULL_DAMAGE + ' HULL', 3);
    EP.audio.playHullScrapeNoise();
    s.objectiveIndex++;
  };

  EP.applyTerrainScrapeDamage = function (s) {
    s.hull = Math.max(0, s.hull - EP.TERRAIN_SCRAPE_HULL_DAMAGE);
    EP.showMessage(s, 'TERRAIN SCRAPE  -' + EP.TERRAIN_SCRAPE_HULL_DAMAGE + ' HULL', 3);
  };

  /* Objective progress: ring windows, lighthouse pass, landing prompt. */
  EP.checkObjectiveProgress = function (s) {
    var obj = EP.currentObjective(s);
    if (!obj || s.screen !== 'fly') return;
    var dist = EP.distanceMetres(s.x, s.y, obj.x, obj.y);
    s.objectiveDistanceM = dist;
    s.objectiveBearingDeg = EP.bearingTo(s.x, s.y, obj.x, obj.y);
    if (obj.type === 'ring') {
      var altOffFt = Math.abs(s.altFt - obj.altFt);
      if (dist < 400 && altOffFt <= 470) {
        EP.awardCleanOrScruffyRingPass(s, obj);
      } else if (dist < 330 && altOffFt > 470 && altOffFt <= 720) {
        EP.applyRingClipDamage(s, obj);
      }
    } else if (obj.type === 'rescue') {
      if (dist < 620) {
        if (s.altFt <= 480 && s.speedKt <= 118) {
          s.sortieScore += 450;
          EP.showMessage(s, 'KEEPER PICKED UP — LOW PASS AT ' +
            Math.round(s.speedKt) + ' KT  +450 PTS', 4);
          EP.audio.playRingChime(true);
          s.objectiveIndex++;
        } else if (!s.rescueHintShown) {
          s.rescueHintShown = true;
          EP.showMessage(s, 'TOO ' + (s.altFt > 480 ? 'HIGH' : 'FAST') +
            ' FOR PICKUP — NEED <480 FT AND <118 KT', 4);
        }
      }
    }
  };

  /* Cargo crate physics: inherits airspeed, falls under gravity, drifts. */
  EP.releaseCargoCrate = function (s) {
    var obj = EP.currentObjective(s);
    if (!obj || obj.type !== 'drop' || s.crate) return false;
    var hdg = EP.degToRad(s.headingDeg);
    s.crate = { x: s.x, y: s.y, altFt: s.altFt,
      vx: Math.sin(hdg) * s.speedKt * 0.5144,
      vy: Math.cos(hdg) * s.speedKt * 0.5144, fallFpm: 0 };
    EP.audio.playCargoReleaseClunk();
    EP.showMessage(s, 'CRATE AWAY — ' + obj.label, 2.5);
    return true;
  };

  EP.updateFallingCrate = function (s, dt) {
    if (!s.crate) return;
    var c = s.crate;
    c.fallFpm = Math.min(4200, c.fallFpm + 2600 * dt);
    c.altFt -= c.fallFpm / 60 * dt;
    c.vx *= (1 - 0.35 * dt); c.vy *= (1 - 0.35 * dt);
    c.x += c.vx * dt; c.y += c.vy * dt;
    if (c.altFt <= 0) {
      var obj = EP.currentObjective(s);
      var missM = EP.distanceMetres(c.x, c.y, obj.x, obj.y);
      var pts = missM < 150 ? 350 : missM < 350 ? 240 : missM < 700 ? 130 : 40;
      s.sortieScore += pts;
      s.dropsDone++;
      EP.showMessage(s, 'CRATE LANDED ' + Math.round(missM) + ' M FROM ZONE  +' +
        pts + ' PTS', 4);
      EP.audio.playCargoLandingThud();
      s.crate = null;
      s.objectiveIndex++;
    }
  };

  /* Smoke trail once the hull is hurt; thicker as damage grows. */
  EP.updateSmokeTrail = function (s, dt) {
    if (s.hull < 50 && Math.random() < dt * 26) {
      s.particles.push({ x: 0, y: 0, life: 1, size: 8 + Math.random() * 14,
        drift: 60 + Math.random() * 70 });
    }
    for (var i = s.particles.length - 1; i >= 0; i--) {
      var p = s.particles[i];
      p.life -= dt * 0.55; p.x -= p.drift * dt; p.y -= 26 * dt; p.size += 22 * dt;
      if (p.life <= 0) s.particles.splice(i, 1);
    }
  };
})(window.EMBER_POST);
