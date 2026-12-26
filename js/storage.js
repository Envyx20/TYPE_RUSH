(function () {
  'use strict';
  var TR = (window.TR = window.TR || {});

  var HISTORY_KEY = 'typerush.history.v1';
  var SETTINGS_KEY = 'typerush.settings.v1';
  var MAX_HISTORY = 200;

  var DEFAULT_SETTINGS = {
    difficulty: 'medium',
    duration: 30,
    sound: true,
    theme: 'dark',
    countdown: true,
    customText: ''
  };

  function read(key, fallback) {
    try {
      var raw = window.localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch (e) {
      return fallback;
    }
  }

  function write(key, value) {
    try {
      window.localStorage.setItem(key, JSON.stringify(value));
      return true;
    } catch (e) {
      return false;
    }
  }

  function getSettings() {
    var saved = read(SETTINGS_KEY, {}) || {};
    var s = {};
    for (var k in DEFAULT_SETTINGS) s[k] = saved[k] !== undefined ? saved[k] : DEFAULT_SETTINGS[k];
    if ([15, 30, 60, 120].indexOf(Number(s.duration)) === -1) s.duration = 30;
    s.duration = Number(s.duration);
    if (['easy', 'medium', 'hard', 'custom'].indexOf(s.difficulty) === -1) s.difficulty = 'medium';
    if (s.theme !== 'light') s.theme = 'dark';
    return s;
  }

  function saveSettings(patch) {
    var s = getSettings();
    for (var k in patch) s[k] = patch[k];
    write(SETTINGS_KEY, s);
    return s;
  }

  function getHistory() {
    var h = read(HISTORY_KEY, []);
    if (!Array.isArray(h)) return [];
    return h.filter(function (r) {
      return r && typeof r.wpm === 'number' && typeof r.accuracy === 'number';
    });
  }

  function addResult(result) {
    var h = getHistory();
    h.unshift(result);
    if (h.length > MAX_HISTORY) h.length = MAX_HISTORY;
    if (!write(HISTORY_KEY, h)) {
      for (var i = 10; i < h.length; i++) delete h[i].samples;
      write(HISTORY_KEY, h);
    }
    return h;
  }

  function clearHistory() {
    try {
      window.localStorage.removeItem(HISTORY_KEY);
    } catch (e) {}
  }

  TR.storage = {
    getSettings: getSettings,
    saveSettings: saveSettings,
    getHistory: getHistory,
    addResult: addResult,
    clearHistory: clearHistory
  };
})();
