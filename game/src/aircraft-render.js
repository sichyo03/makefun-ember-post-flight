'use strict';
/* The mail plane, drawn large in chase view: fuselage, wings, tail,
   spinning prop blur, canopy glint, mail sacks, nav lights, smoke. */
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
  function roundRect(ctx, x, y, w, h, r, fill) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath(); ctx.fillStyle = fill; ctx.fill();
  }

  EP.drawMailPlaneChaseView = function (ctx, s) {
    var shakeX = (Math.random() - 0.5) * s.shakePx;
    var shakeY = (Math.random() - 0.5) * s.shakePx;
    if (s.staged) { shakeX = 0; shakeY = 0; }
    var bobY = s.staged ? 0 : Math.sin(s.timeSec * 2.1) * 4;
    var cx = 452 + shakeX, cy = 528 + bobY + shakeY;

    /* Smoke trail behind the tail when the hull is hurt. */
    for (var i = 0; i < s.particles.length; i++) {
      var p = s.particles[i];
      ellipse(ctx, cx - 190 + p.x, cy - 6 + p.y, p.size, p.size * 0.72,
        'rgba(52,48,58,' + (0.42 * p.life).toFixed(3) + ')');
    }
    /* Soft shadow racing over the island below. */
    ellipse(ctx, cx + 30, 676, 190, 20, 'rgba(16,12,30,0.28)');

    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(EP.degToRad(s.bankDeg) * 0.85);
    ctx.rotate(EP.degToRad(-s.pitchDeg) * 0.35);

    /* Far wing, darker, reaching up-right. */
    poly(ctx, [[6, -14], [128, -76], [172, -62], [52, 2]], '#a83c34');
    poly(ctx, [[128, -76], [172, -62], [150, -44], [112, -56]], '#f0e3c8');

    /* Tail fin and stabiliser. */
    poly(ctx, [[-168, -16], [-196, -88], [-158, -92], [-128, -22]], '#c94f42');
    poly(ctx, [[-188, -70], [-162, -72], [-146, -34], [-168, -30]], '#f4ead2');
    ctx.fillStyle = '#7c2d28';
    ctx.font = 'bold 19px "Trebuchet MS", Verdana, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('EP', -166, -52);
    poly(ctx, [[-196, 2], [-118, -4], [-104, 16], [-182, 24]], '#b8453a');

    /* Fuselage with dusk gradient and red cheatline. */
    var body = ctx.createLinearGradient(0, -58, 0, 44);
    body.addColorStop(0, '#fdf3da'); body.addColorStop(0.55, '#f2d9ae');
    body.addColorStop(1, '#c98d5f');
    ctx.beginPath();
    ctx.moveTo(-196, -6);
    ctx.bezierCurveTo(-150, -34, -60, -44, 40, -42);
    ctx.bezierCurveTo(128, -40, 184, -30, 196, -14);
    ctx.bezierCurveTo(184, 8, 120, 26, 30, 32);
    ctx.bezierCurveTo(-70, 38, -160, 26, -196, -6);
    ctx.closePath(); ctx.fillStyle = body; ctx.fill();
    ctx.save(); ctx.clip();
    ctx.fillStyle = '#c94f42'; ctx.fillRect(-200, 8, 400, 13);
    ctx.fillStyle = 'rgba(255,255,255,0.35)'; ctx.fillRect(-200, -40, 400, 9);
    ctx.restore();

    /* Envelope emblem on the flank — this is a mail plane. */
    roundRect(ctx, -96, -30, 74, 46, 6, '#fffaf0');
    ctx.strokeStyle = '#c94f42'; ctx.lineWidth = 3.4;
    ctx.strokeRect(-96, -30, 74, 46);
    ctx.beginPath();
    ctx.moveTo(-96, -30); ctx.lineTo(-59, 2); ctx.lineTo(-22, -30);
    ctx.stroke();
    ctx.fillStyle = '#7c2d28';
    ctx.font = 'bold 21px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillText('POST', 118, 2);

    /* Mail sacks lashed behind the canopy. */
    ellipse(ctx, -118, -34, 30, 21, '#b08954');
    ellipse(ctx, -86, -42, 26, 19, '#c39a63');
    ctx.strokeStyle = '#7d5c33'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(-118, -54); ctx.lineTo(-118, -16); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-86, -60); ctx.lineTo(-86, -26); ctx.stroke();

    /* Canopy with sunset glint and pilot silhouette. */
    var glass = ctx.createLinearGradient(20, -72, 110, -30);
    glass.addColorStop(0, '#bfe6f2'); glass.addColorStop(0.5, '#4d7fa8');
    glass.addColorStop(1, '#274a6e');
    ctx.beginPath();
    ctx.moveTo(8, -38);
    ctx.bezierCurveTo(26, -74, 78, -80, 112, -58);
    ctx.bezierCurveTo(126, -48, 124, -38, 108, -36);
    ctx.closePath(); ctx.fillStyle = glass; ctx.fill();
    ellipse(ctx, 66, -52, 13, 15, '#22344c');       /* pilot head */
    ellipse(ctx, 66, -34, 17, 10, '#31465e');       /* shoulders */
    ctx.strokeStyle = 'rgba(255,255,255,0.85)'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(34, -66); ctx.lineTo(66, -70); ctx.stroke();
    ctx.strokeStyle = '#8a5a3a'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(66, -76); ctx.lineTo(66, -38); ctx.stroke();

    /* Near wing sweeping toward the viewer, red tip, green nav light. */
    poly(ctx, [[38, 16], [-58, 104], [-196, 92], [-52, 2]], '#d95f4b');
    poly(ctx, [[-58, 104], [-196, 92], [-168, 66], [-44, 76]], '#f0e3c8');
    ctx.strokeStyle = 'rgba(124,45,40,0.55)'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(6, 26); ctx.lineTo(-96, 92); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-28, 16); ctx.lineTo(-140, 84); ctx.stroke();
    var blink = (s.timeSec % 1.1) < 0.62;
    ellipse(ctx, -192, 90, 7, 7, blink ? '#ff5a4d' : '#8a332b');
    ellipse(ctx, -192, 90, 15, 15, blink ? 'rgba(255,90,77,0.3)' : 'rgba(255,90,77,0)');
    ellipse(ctx, 168, -60, 6.5, 6.5, blink ? '#4dff88' : '#2b7a4a');
    ellipse(ctx, 168, -60, 14, 14, blink ? 'rgba(77,255,136,0.3)' : 'rgba(77,255,136,0)');
    ellipse(ctx, -198, -2, 5, 5, blink ? '#ffffff' : '#9a9484');

    /* Fixed gear with spats. */
    ctx.strokeStyle = '#5a4632'; ctx.lineWidth = 7;
    ctx.beginPath(); ctx.moveTo(58, 30); ctx.lineTo(72, 72); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-38, 34); ctx.lineTo(-28, 70); ctx.stroke();
    ellipse(ctx, 76, 80, 21, 21, '#2c2c34');
    ellipse(ctx, 76, 80, 9, 9, '#c9c2ae');
    ellipse(ctx, -24, 78, 18, 18, '#2c2c34');
    ellipse(ctx, -24, 78, 8, 8, '#c9c2ae');

    /* Crate slung under the belly on cargo sorties, before release. */
    var obj = EP.currentObjective(s);
    if (obj.type === 'drop' && !s.crate && s.screen === 'fly') {
      roundRect(ctx, 8, 44, 52, 40, 5, '#a9763f');
      ctx.strokeStyle = '#6e4a24'; ctx.lineWidth = 3.4;
      ctx.strokeRect(8, 44, 52, 40);
      ctx.beginPath();
      ctx.moveTo(8, 44); ctx.lineTo(60, 84); ctx.moveTo(60, 44); ctx.lineTo(8, 84);
      ctx.stroke();
    }

    /* Engine cowling, spinner and spinning prop blur. */
    ellipse(ctx, 188, -13, 24, 30, '#b8453a');
    ellipse(ctx, 202, -13, 13, 15, '#7c2d28');
    ctx.save();
    ctx.translate(214, -13);
    ellipse(ctx, 0, 0, 13, 86, 'rgba(240,230,210,0.20)');
    ctx.strokeStyle = 'rgba(60,44,34,0.75)'; ctx.lineWidth = 7;
    ctx.lineCap = 'round';
    for (var b = 0; b < 2; b++) {
      var a = s.propAngle + b * Math.PI;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * 8, Math.sin(a) * 12);
      ctx.lineTo(Math.cos(a) * 11, Math.sin(a) * 82);
      ctx.stroke();
    }
    ctx.strokeStyle = 'rgba(255,240,210,0.5)'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.ellipse(0, 0, 13, 86, 0, -0.7, 0.7); ctx.stroke();
    ctx.restore();
    ellipse(ctx, 214, -13, 8, 10, '#e8dcc0');

    ctx.restore();
  };

  /* Released crate under a small canopy, falling toward the village zone. */
  EP.drawFallingCargoCrate = function (ctx, s) {
    if (!s.crate) return;
    var x = 612 + EP.clamp(EP.headingDelta(
      EP.bearingTo(s.x, s.y, s.crate.x, s.crate.y), s.headingDeg), -20, 20) * 6;
    var y = EP.clamp(648 - s.crate.altFt * 0.3, 300, 640);
    if (s.staged) { x = 862; y = 468; }
    ctx.save();
    ctx.fillStyle = '#e8e0cc';
    ctx.beginPath(); ctx.ellipse(x, y - 34, 44, 17, 0, Math.PI, 0); ctx.fill();
    ctx.fillStyle = '#c94f42';
    ctx.beginPath(); ctx.ellipse(x, y - 34, 22, 17, 0, Math.PI, 0); ctx.fill();
    ctx.strokeStyle = 'rgba(40,32,28,0.8)'; ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(x - 42, y - 32); ctx.lineTo(x - 16, y);
    ctx.moveTo(x + 42, y - 32); ctx.lineTo(x + 16, y);
    ctx.moveTo(x, y - 48); ctx.lineTo(x, y);
    ctx.stroke();
    roundRect(ctx, x - 24, y, 48, 38, 4, '#a9763f');
    ctx.strokeStyle = '#6e4a24'; ctx.lineWidth = 3;
    ctx.strokeRect(x - 24, y, 48, 38);
    ctx.beginPath();
    ctx.moveTo(x - 24, y); ctx.lineTo(x + 24, y + 38);
    ctx.moveTo(x + 24, y); ctx.lineTo(x - 24, y + 38);
    ctx.stroke();
    ctx.restore();
  };
})(window.EMBER_POST);
