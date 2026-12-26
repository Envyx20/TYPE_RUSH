(function () {
  'use strict';
  var TR = (window.TR = window.TR || {});
  var ctx = null;
  var enabled = true;

  function ac() {
    if (!ctx) {
      var AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
    }
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  }

  function tone(freq, dur, type, vol, when) {
    var c = ac();
    if (!c) return;
    var t = c.currentTime + (when || 0);
    var osc = c.createOscillator();
    var gain = c.createGain();
    osc.type = type || 'sine';
    osc.frequency.setValueAtTime(freq, t);
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.exponentialRampToValueAtTime(vol || 0.08, t + 0.005);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(gain).connect(c.destination);
    osc.start(t);
    osc.stop(t + dur + 0.02);
  }

  function click() {
    var c = ac();
    if (!c) return;
    var t = c.currentTime;
    var len = Math.floor(c.sampleRate * 0.02);
    var buf = c.createBuffer(1, len, c.sampleRate);
    var data = buf.getChannelData(0);
    for (var i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3);
    var src = c.createBufferSource();
    src.buffer = buf;
    var filter = c.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 2400 + Math.random() * 600;
    filter.Q.value = 0.9;
    var gain = c.createGain();
    gain.gain.value = 0.35;
    src.connect(filter).connect(gain).connect(c.destination);
    src.start(t);
  }

  var api = {
    setEnabled: function (on) {
      enabled = !!on;
    },
    isEnabled: function () {
      return enabled;
    },
    key: function () {
      if (enabled) click();
    },
    error: function () {
      if (enabled) tone(150, 0.09, 'square', 0.05);
    },
    tick: function () {
      if (enabled) tone(660, 0.12, 'triangle', 0.09);
    },
    go: function () {
      if (enabled) tone(990, 0.22, 'triangle', 0.1);
    },
    finish: function () {
      if (!enabled) return;
      tone(523.25, 0.16, 'triangle', 0.08, 0);
      tone(659.25, 0.16, 'triangle', 0.08, 0.1);
      tone(783.99, 0.16, 'triangle', 0.08, 0.2);
      tone(1046.5, 0.35, 'triangle', 0.09, 0.3);
    },
    toggleBlip: function () {
      tone(880, 0.08, 'sine', 0.06);
    }
  };

  TR.sound = api;
})();
