'use strict';
/* Six sorties, 36 rings, three mission verbs: ring runs, cargo drops,
   a storm rescue at the lighthouse, and a precision dusk landing. */
(function (EP) {
  EP.MISSIONS = [
    { name: 'First Post', verb: 'RING RUN', rings: 6, drops: 0, storm: false,
      windKt: 6, gustKt: 2, windFromDeg: 300, startX: -900, startY: -3400,
      startAltFt: 1240, startSpeedKt: 118, startThrottle: 0.42, startHeadingDeg: 42,
      startFuel: 78, starScores: [900, 1600, 2300],
      brief: 'Six rings over the home island. Clean 90-140 kt pays double.' },
    { name: 'Village Parcels', verb: 'CARGO DROP', rings: 4, drops: 3, storm: false,
      windKt: 18, gustKt: 4, windFromDeg: 250, startX: -1400, startY: -3200,
      startAltFt: 1050, startSpeedKt: 104, startThrottle: 0.34, startHeadingDeg: 35,
      startFuel: 82, starScores: [1000, 1800, 2600],
      brief: 'Four rings, then three crates on the lit village. 18 kt crosswind.' },
    { name: 'Ember Circuit', verb: 'RING RUN', rings: 8, drops: 0, storm: false,
      windKt: 12, gustKt: 5, windFromDeg: 20, startX: 600, startY: -3800,
      startAltFt: 1500, startSpeedKt: 126, startThrottle: 0.48, startHeadingDeg: 355,
      startFuel: 72, starScores: [1200, 2100, 3000],
      brief: 'Eight rings around the volcano. Fast is not clean.' },
    { name: 'Harbour Crates', verb: 'CARGO DROP', rings: 4, drops: 3, storm: false,
      windKt: 22, gustKt: 6, windFromDeg: 110, startX: 1800, startY: -3000,
      startAltFt: 980, startSpeedKt: 98, startThrottle: 0.3, startHeadingDeg: 330,
      startFuel: 80, starScores: [1100, 1900, 2700],
      brief: 'Harbour crates in gusting crosswind. Low, slow drops score best.' },
    { name: 'Lighthouse Rescue', verb: 'STORM RESCUE', rings: 6, drops: 0, storm: true,
      rescue: true, windKt: 28, gustKt: 9, windFromDeg: 200,
      startX: -2000, startY: -3600, startAltFt: 900, startSpeedKt: 102,
      startThrottle: 0.33, startHeadingDeg: 48, startFuel: 58,
      starScores: [1300, 2200, 3100],
      brief: 'Rain, 28 kt wind, keeper waiting. Pass low and slow, get home.' },
    { name: 'Last Light Landing', verb: 'DUSK FINAL', rings: 8, drops: 0, storm: false,
      windKt: 16, gustKt: 5, windFromDeg: 270, startX: -600, startY: -4200,
      startAltFt: 1700, startSpeedKt: 122, startThrottle: 0.44, startHeadingDeg: 20,
      startFuel: 66, starScores: [1400, 2400, 3400],
      brief: 'Eight rings into the sunset, precision landing. Bank it all.' }
  ];
  /* Total rings across the campaign: 6+4+8+4+6+8 = 36. */
  EP.TOTAL_RINGS = EP.MISSIONS.reduce(function (sum, m) { return sum + m.rings; }, 0);

  /* Deterministic objective course per sortie: rings climb and turn,
     drops sit over the village, rescue at the lighthouse, always land last. */
  EP.buildObjectives = function (m) {
    var objectives = [];
    var turns = [0, -28, 34, -40, 22, -18, 38, -30];
    var alts = [1240, 1420, 1080, 1560, 1180, 1380, 990, 1280];
    var x = m.startX, y = m.startY, heading = m.startHeadingDeg;
    var ringNo = 0, dropNo = 0;
    var totalSteps = m.rings + m.drops;
    for (var i = 0; i < totalSteps; i++) {
      var isDrop = m.drops > 0 && (i === 2 || i === 4 || i === 6) && dropNo < m.drops;
      heading = EP.wrapHeading(heading + turns[i % turns.length]);
      var leg = isDrop ? 1900 : 2300;
      x += Math.sin(EP.degToRad(heading)) * leg;
      y += Math.cos(EP.degToRad(heading)) * leg;
      if (isDrop) {
        dropNo++;
        objectives.push({ type: 'drop', x: x, y: y, altFt: 0,
          label: 'DROP ' + dropNo + '/' + m.drops, no: dropNo, of: m.drops });
      } else {
        ringNo++;
        objectives.push({ type: 'ring', x: x, y: y, altFt: alts[i % alts.length],
          label: 'RING ' + ringNo + '/' + m.rings, no: ringNo, of: m.rings });
      }
    }
    if (m.rescue) {
      objectives.push({ type: 'rescue', x: 2600, y: 1500, altFt: 320,
        label: 'LIGHTHOUSE PASS', no: 1, of: 1 });
    }
    objectives.push({ type: 'land', x: 0, y: 0, altFt: 0,
      label: 'LAND TO BANK', no: 1, of: 1 });
    return objectives;
  };

  EP.currentObjective = function (s) {
    return s.objectives[Math.min(s.objectiveIndex, s.objectives.length - 1)];
  };

  /* Stars earned by a banked score, against the sortie thresholds. */
  EP.starsForBankedScore = function (mission, banked) {
    var stars = 0;
    for (var i = 0; i < mission.starScores.length; i++) {
      if (banked >= mission.starScores[i]) stars = i + 1;
    }
    return stars;
  };
})(window.EMBER_POST);
