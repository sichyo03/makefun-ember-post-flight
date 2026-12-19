'use strict';
/* Keyboard and mouse controls. W/S throttle, A/D bank, arrows pitch,
   mouse position steers bank and pitch, Space drops cargo. */
(function (EP) {
  EP.input = {
    keys: {}, mouseX: 640, mouseY: 400, mouseSteerActive: false,
    onKeyPress: null, onClickZone: null
  };

  EP.attachInputControls = function (canvas) {
    window.addEventListener('keydown', function (ev) {
      var key = ev.key.toLowerCase();
      EP.input.keys[key] = true;
      if ([' ', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].indexOf(key) >= 0) {
        ev.preventDefault();
      }
      EP.audio.startEngineHumOnFirstInput();
      if (EP.input.onKeyPress) EP.input.onKeyPress(key, ev);
    });
    window.addEventListener('keyup', function (ev) {
      EP.input.keys[ev.key.toLowerCase()] = false;
    });
    canvas.addEventListener('mousemove', function (ev) {
      var rect = canvas.getBoundingClientRect();
      EP.input.mouseX = (ev.clientX - rect.left) / rect.width * 1280;
      EP.input.mouseY = (ev.clientY - rect.top) / rect.height * 800;
      EP.input.mouseSteerActive = true;
    });
    canvas.addEventListener('click', function (ev) {
      var rect = canvas.getBoundingClientRect();
      var x = (ev.clientX - rect.left) / rect.width * 1280;
      var y = (ev.clientY - rect.top) / rect.height * 800;
      EP.audio.startEngineHumOnFirstInput();
      if (EP.input.onClickZone) EP.input.onClickZone(x, y);
    });
    canvas.addEventListener('touchstart', function (ev) {
      EP.audio.startEngineHumOnFirstInput();
      var t = ev.touches[0], rect = canvas.getBoundingClientRect();
      var x = (t.clientX - rect.left) / rect.width * 1280;
      var y = (t.clientY - rect.top) / rect.height * 800;
      if (EP.input.onClickZone) EP.input.onClickZone(x, y);
    }, { passive: true });
  };

  /* Translate held keys / mouse position into flight control targets. */
  EP.readFlightInput = function () {
    var k = EP.input.keys;
    var throttleDelta = 0;
    if (k['w']) throttleDelta += 1;
    if (k['s']) throttleDelta -= 1;
    var bankTarget = 0, pitchTarget = 0, keyboardUsed = false;
    if (k['a'] || k['arrowleft']) { bankTarget -= 38; keyboardUsed = true; }
    if (k['d'] || k['arrowright']) { bankTarget += 38; keyboardUsed = true; }
    if (k['arrowup']) { pitchTarget += 11; keyboardUsed = true; }
    if (k['arrowdown']) { pitchTarget -= 12; keyboardUsed = true; }
    if (!keyboardUsed && EP.input.mouseSteerActive) {
      bankTarget = EP.clamp((EP.input.mouseX - 640) / 640, -1, 1) * 40;
      pitchTarget = EP.clamp((400 - EP.input.mouseY) / 400, -1, 1) * 12;
    }
    return { throttleDelta: throttleDelta, bankTarget: bankTarget,
      pitchTarget: pitchTarget };
  };
})(window.EMBER_POST);
