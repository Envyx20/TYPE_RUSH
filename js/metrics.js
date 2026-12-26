(function () {
  'use strict';
  var TR = (window.TR = window.TR || {});

  function charCounts(target, typed) {
    var correct = 0;
    var n = Math.min(typed.length, target.length);
    for (var i = 0; i < n; i++) if (typed[i] === target[i]) correct++;
    return { correct: correct, incorrect: typed.length - correct, total: typed.length };
  }

  function wpm(chars, seconds) {
    if (!seconds || seconds <= 0) return 0;
    return chars / 5 / (seconds / 60);
  }

  function accuracy(correctKeys, totalKeys) {
    if (!totalKeys) return 0;
    return (correctKeys / totalKeys) * 100;
  }

  function round(n, d) {
    var p = Math.pow(10, d || 0);
    return Math.round(n * p) / p;
  }

  function summarize(history) {
    if (!history.length) return null;
    var best = history[0];
    var sumW = 0,
      sumA = 0,
      bestAcc = 0,
      time = 0;
    history.forEach(function (r) {
      if (r.wpm > best.wpm) best = r;
      sumW += r.wpm;
      sumA += r.accuracy;
      if (r.accuracy > bestAcc) bestAcc = r.accuracy;
      time += r.elapsed || 0;
    });
    return {
      count: history.length,
      best: best,
      bestWpm: best.wpm,
      avgWpm: sumW / history.length,
      avgAccuracy: sumA / history.length,
      bestAccuracy: bestAcc,
      totalTime: time,
      last: history[0]
    };
  }

  TR.metrics = {
    charCounts: charCounts,
    wpm: wpm,
    accuracy: accuracy,
    round: round,
    summarize: summarize
  };
})();
