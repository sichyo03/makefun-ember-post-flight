'use strict';
/* All sound is synthesized with WebAudio — no audio files, works offline.
   Engine hum follows the throttle; wind rises with airspeed. */
(function (EP) {
  var ctx = null, engineOsc = null, engineGain = null, windGain = null;
  EP.audio = { muted: false };

  function ensureContext() {
    if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return true; }
    try {
      var AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return false;
      ctx = new AC();
      engineOsc = ctx.createOscillator();
      engineOsc.type = 'sawtooth';
      engineGain = ctx.createGain(); engineGain.gain.value = 0;
      var engineFilter = ctx.createBiquadFilter();
      engineFilter.type = 'lowpass'; engineFilter.frequency.value = 420;
      engineOsc.connect(engineFilter); engineFilter.connect(engineGain);
      engineGain.connect(ctx.destination);
      engineOsc.start();
      var noiseLen = ctx.sampleRate * 2;
      var buffer = ctx.createBuffer(1, noiseLen, ctx.sampleRate);
      var data = buffer.getChannelData(0);
      for (var i = 0; i < noiseLen; i++) data[i] = Math.random() * 2 - 1;
      var windSrc = ctx.createBufferSource();
      windSrc.buffer = buffer; windSrc.loop = true;
      var windFilter = ctx.createBiquadFilter();
      windFilter.type = 'bandpass'; windFilter.frequency.value = 900;
      windGain = ctx.createGain(); windGain.gain.value = 0;
      windSrc.connect(windFilter); windFilter.connect(windGain);
      windGain.connect(ctx.destination);
      windSrc.start();
      return true;
    } catch (e) { return false; }
  }

  EP.audio.startEngineHumOnFirstInput = function () { ensureContext(); };

  EP.audio.updateEngineHumPitch = function (throttle, speedKt, engineOut) {
    if (!ctx || !engineOsc) return;
    var t = ctx.currentTime;
    engineOsc.frequency.setTargetAtTime(52 + throttle * 88, t, 0.08);
    engineGain.gain.setTargetAtTime(
      EP.audio.muted || engineOut ? 0 : 0.018 + throttle * 0.05, t, 0.1);
    windGain.gain.setTargetAtTime(
      EP.audio.muted ? 0 : Math.max(0, (speedKt - 70)) * 0.00035, t, 0.15);
  };

  function tone(freq, durSec, type, vol, slideTo) {
    if (!ensureContext() || EP.audio.muted) return;
    var o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type || 'sine'; o.frequency.value = freq;
    if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, ctx.currentTime + durSec);
    g.gain.setValueAtTime(vol || 0.12, ctx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + durSec);
    o.connect(g); g.connect(ctx.destination);
    o.start(); o.stop(ctx.currentTime + durSec);
  }

  EP.audio.playRingChime = function (clean) {
    tone(clean ? 880 : 587, 0.35, 'sine', 0.14);
    if (clean) setTimeout(function () { tone(1318, 0.4, 'sine', 0.12); }, 90);
  };
  EP.audio.playLandingThud = function (grade) {
    tone(grade === 'S' ? 196 : 130, 0.5, 'triangle', 0.22, 55);
    if (grade === 'S') setTimeout(function () { tone(784, 0.45, 'sine', 0.12); }, 160);
  };
  EP.audio.playCargoLandingThud = function () { tone(110, 0.35, 'triangle', 0.16, 50); };
  EP.audio.playCargoReleaseClunk = function () { tone(240, 0.16, 'square', 0.07, 120); };
  EP.audio.playHullScrapeNoise = function () { tone(320, 0.3, 'sawtooth', 0.08, 90); };
  EP.audio.playStallWarningBeep = function () { tone(1046, 0.22, 'square', 0.06); };
  EP.audio.playCrashNoise = function () { tone(160, 0.9, 'sawtooth', 0.2, 36); };
  EP.audio.toggleMute = function () {
    EP.audio.muted = !EP.audio.muted;
    return EP.audio.muted;
  };
})(window.EMBER_POST);
