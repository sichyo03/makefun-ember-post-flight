'use strict';
/* Touchdown grading and crash causes, always with the numbers shown.
   Landing banks the sortie score; crashing loses every unbanked point. */
(function (EP) {
  /* Grade S/A/B/C from touchdown sink rate and centreline offset. */
  EP.gradeTouchdown = function (verticalFpm, centrelineOffsetM, speedKt) {
    var sink = Math.abs(verticalFpm);
    if (sink <= 220 && centrelineOffsetM <= 18 && speedKt <= 125) return 'S';
    if (sink <= 380 && centrelineOffsetM <= 45) return 'A';
    if (sink <= 560 && centrelineOffsetM <= 90) return 'B';
    return 'C';
  };
  EP.landingBonusForGrade = function (grade) {
    return grade === 'S' ? 500 : grade === 'A' ? 320 : grade === 'B' ? 180 : 80;
  };

  /* Called the moment altitude reaches the ground. */
  EP.resolveTouchdown = function (s) {
    var runwayDistM = EP.distanceMetres(s.x, s.y, 0, 0);
    var alignNorth = Math.abs(EP.headingDelta(s.headingDeg, 0));
    var alignSouth = Math.abs(EP.headingDelta(s.headingDeg, 180));
    var alignmentDeg = Math.min(alignNorth, alignSouth);
    var centrelineOffsetM = Math.abs(s.x); /* runway runs north-south at x=0 */
    var onRunway = runwayDistM < 950 && centrelineOffsetM < 130 && alignmentDeg < 38;
    var gentleEnough = s.verticalFpm >= -720 && s.speedKt <= 152;

    if (onRunway && gentleEnough && !s.stalled) {
      EP.bankScoreOnLanding(s, centrelineOffsetM, alignmentDeg);
    } else if (onRunway && s.stalled) {
      EP.resolveCrash(s, 'Stalled onto the runway at ' + Math.round(s.speedKt) +
        ' kt (stall is ' + EP.STALL_KT + ' kt) — the wing quit over the numbers.');
    } else if (onRunway && !gentleEnough) {
      EP.resolveCrash(s, 'Slammed in at ' + Math.round(Math.abs(s.verticalFpm)) +
        ' fpm and ' + Math.round(s.speedKt) + ' kt — gear folded on the runway.');
    } else if (s.engineOut || s.fuel <= 0) {
      EP.resolveCrash(s, 'Fuel empty, engine out — forced down ' +
        EP.formatNumber(runwayDistM) + ' m from the runway at ' +
        Math.round(s.speedKt) + ' kt.');
    } else if (s.stalled) {
      EP.resolveCrash(s, 'Stall-spin into the island at ' + Math.round(s.speedKt) +
        ' kt, sinking ' + Math.round(Math.abs(s.verticalFpm)) + ' fpm.');
    } else {
      EP.applyTerrainScrapeDamage(s);
      EP.resolveCrash(s, 'Flew into terrain ' + EP.formatNumber(runwayDistM) +
        ' m from the runway, hull at ' + Math.round(s.hull) + '%.');
    }
  };

  /* Banking score on landing: grade bonus added, stars awarded, saved. */
  EP.bankScoreOnLanding = function (s, centrelineOffsetM, alignmentDeg) {
    var grade = EP.gradeTouchdown(s.verticalFpm, centrelineOffsetM, s.speedKt);
    var bonus = EP.landingBonusForGrade(grade);
    var banked = s.sortieScore + bonus;
    s.totalBanked += banked;
    var stars = EP.starsForBankedScore(s.mission, banked);
    if (stars > s.stars[s.missionIndex]) s.stars[s.missionIndex] = stars;
    if (banked > s.best[s.missionIndex]) s.best[s.missionIndex] = banked;
    s.debrief = {
      grade: grade, bonus: bonus, banked: banked,
      touchdownFpm: Math.round(Math.abs(s.verticalFpm)),
      centrelineOffsetM: Math.round(centrelineOffsetM),
      alignmentDeg: Math.round(alignmentDeg),
      touchdownSpeedKt: Math.round(s.speedKt),
      fuelLeft: Math.round(s.fuel), hullLeft: Math.round(s.hull),
      ringsClean: s.ringCleanCount, ringsTotal: s.ringTotalCount,
      dropsDone: s.dropsDone, stars: stars, totalBanked: s.totalBanked,
      campaignWon: s.stars.every(function (v) { return v > 0; })
    };
    s.screen = 'debrief';
    EP.audio.playLandingThud(grade);
    EP.saveProgress(s);
  };

  /* Crash: sortie score is lost, cause is named with its numbers. */
  EP.resolveCrash = function (s, cause) {
    s.crash = {
      cause: cause, lostScore: s.sortieScore,
      speedKt: Math.round(s.speedKt), fuelLeft: Math.round(s.fuel),
      hullLeft: Math.round(Math.max(0, s.hull)),
      ringsClean: s.ringCleanCount, ringsTotal: s.ringTotalCount
    };
    s.screen = 'crash';
    EP.audio.playCrashNoise();
  };
})(window.EMBER_POST);
