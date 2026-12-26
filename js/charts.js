(function () {
  'use strict';
  var TR = (window.TR = window.TR || {});
  var registry = [];

  function cssVar(name) {
    return getComputedStyle(document.documentElement).getPropertyValue(name).trim() || '#888';
  }

  function niceStep(range, ticks) {
    var raw = range / Math.max(1, ticks);
    var mag = Math.pow(10, Math.floor(Math.log10(raw)));
    var norm = raw / mag;
    var step = norm <= 1 ? 1 : norm <= 2 ? 2 : norm <= 2.5 ? 2.5 : norm <= 5 ? 5 : 10;
    return step * mag;
  }

  function Chart(el, opts) {
    this.el = el;
    this.opts = opts;
    this.hover = -1;
    el.innerHTML = '';
    el.classList.add('chart');

    var self = this;
    var series = opts.series || [];
    var n = series.length ? series[0].data.length : 0;

    if (series.length > 1) {
      var legend = document.createElement('div');
      legend.className = 'chart-legend';
      series.forEach(function (s) {
        var item = document.createElement('span');
        item.className = 'chart-legend-item';
        item.innerHTML =
          '<i class="swatch' +
          (s.dashed ? ' dashed' : '') +
          '" style="--c: var(' +
          s.colorVar +
          ')"></i>' +
          s.name;
        legend.appendChild(item);
      });
      el.appendChild(legend);
    }

    var wrap = document.createElement('div');
    wrap.className = 'chart-canvas-wrap';
    el.appendChild(wrap);
    this.wrap = wrap;

    if (!n) {
      var empty = document.createElement('div');
      empty.className = 'chart-empty';
      empty.textContent = opts.empty || 'No data yet';
      wrap.appendChild(empty);
      return;
    }

    var canvas = document.createElement('canvas');
    canvas.setAttribute('role', 'img');
    canvas.setAttribute('aria-label', opts.ariaLabel || 'Chart');
    wrap.appendChild(canvas);
    this.canvas = canvas;

    var tip = document.createElement('div');
    tip.className = 'chart-tip';
    wrap.appendChild(tip);
    this.tip = tip;

    function move(clientX) {
      var r = canvas.getBoundingClientRect();
      var x = clientX - r.left;
      var g = self.geom;
      if (!g) return;
      var i = n === 1 ? 0 : Math.round(((x - g.left) / g.w) * (n - 1));
      i = Math.max(0, Math.min(n - 1, i));
      if (i !== self.hover) {
        self.hover = i;
        self.draw();
      }
    }
    canvas.addEventListener('mousemove', function (e) {
      move(e.clientX);
    });
    canvas.addEventListener(
      'touchstart',
      function (e) {
        if (e.touches[0]) move(e.touches[0].clientX);
      },
      { passive: true }
    );
    canvas.addEventListener(
      'touchmove',
      function (e) {
        if (e.touches[0]) move(e.touches[0].clientX);
      },
      { passive: true }
    );
    canvas.addEventListener('mouseleave', function () {
      self.hover = -1;
      self.draw();
    });

    if (window.ResizeObserver) {
      this.ro = new ResizeObserver(function () {
        self.draw();
      });
      this.ro.observe(wrap);
    }
    this.draw();
  }

  Chart.prototype.destroy = function () {
    if (this.ro) this.ro.disconnect();
  };

  Chart.prototype.draw = function () {
    var canvas = this.canvas;
    if (!canvas) return;
    var opts = this.opts;
    var series = opts.series;
    var n = series[0].data.length;
    var width = this.wrap.clientWidth;
    var height = this.wrap.clientHeight;
    if (!width || !height) return;
    var dpr = window.devicePixelRatio || 1;
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    canvas.style.width = width + 'px';
    canvas.style.height = height + 'px';
    var c = canvas.getContext('2d');
    c.setTransform(dpr, 0, 0, dpr, 0, 0);
    c.clearRect(0, 0, width, height);

    var textColor = cssVar('--chart-text');
    var gridColor = cssVar('--chart-grid');
    var surface = cssVar('--chart-surface');
    var font = '500 11px "Chakra Petch", system-ui, sans-serif';

    var maxV = -Infinity,
      minV = Infinity;
    series.forEach(function (s) {
      s.data.forEach(function (v) {
        if (v > maxV) maxV = v;
        if (v < minV) minV = v;
      });
    });
    var yMin = opts.yMin !== undefined ? opts.yMin : 0;
    if (typeof yMin === 'function') yMin = yMin(minV, maxV);
    var yMax = opts.yMax !== undefined ? opts.yMax : maxV * 1.12;
    if (yMax <= yMin) yMax = yMin + 10;
    var step = niceStep(yMax - yMin, height < 200 ? 3 : 4);
    yMax = opts.yMax !== undefined ? yMax : Math.ceil(yMax / step) * step;

    var left = 38,
      right = 14,
      top = 12,
      bottom = 26;
    var w = width - left - right;
    var h = height - top - bottom;
    this.geom = { left: left, w: w };

    function X(i) {
      return n === 1 ? left + w / 2 : left + (i / (n - 1)) * w;
    }
    function Y(v) {
      return top + h - ((v - yMin) / (yMax - yMin)) * h;
    }

    c.font = font;
    c.textBaseline = 'middle';
    c.textAlign = 'right';
    c.lineWidth = 1;
    for (var v = yMin; v <= yMax + 1e-9; v += step) {
      var y = Math.round(Y(v)) + 0.5;
      c.strokeStyle = gridColor;
      c.beginPath();
      c.moveTo(left, y);
      c.lineTo(left + w, y);
      c.stroke();
      c.fillStyle = textColor;
      c.fillText(String(Math.round(v * 10) / 10), left - 8, y);
    }

    c.textAlign = 'center';
    c.textBaseline = 'top';
    var maxTicks = Math.max(2, Math.floor(w / 70));
    var every = Math.max(1, Math.ceil(n / maxTicks));
    for (var i = 0; i < n; i += every) {
      c.fillStyle = textColor;
      c.fillText(opts.xLabel ? opts.xLabel(i, true) : String(i + 1), X(i), top + h + 8);
    }

    series.forEach(function (s) {
      var color = cssVar(s.colorVar);
      c.strokeStyle = color;
      c.lineWidth = 2;
      c.lineJoin = 'round';
      c.lineCap = 'round';
      c.setLineDash(s.dashed ? [5, 4] : []);
      if (n > 1) {
        c.beginPath();
        s.data.forEach(function (v, i) {
          if (i === 0) c.moveTo(X(i), Y(v));
          else c.lineTo(X(i), Y(v));
        });
        c.stroke();
      }
      c.setLineDash([]);
      if ((!s.dashed && n <= 40) || n === 1) {
        s.data.forEach(function (v, i) {
          c.beginPath();
          c.arc(X(i), Y(v), 4, 0, Math.PI * 2);
          c.fillStyle = color;
          c.fill();
          c.lineWidth = 2;
          c.strokeStyle = surface;
          c.stroke();
        });
      }
    });

    var hi = this.hover;
    if (hi >= 0 && hi < n) {
      var hx = Math.round(X(hi)) + 0.5;
      c.strokeStyle = textColor;
      c.globalAlpha = 0.5;
      c.lineWidth = 1;
      c.beginPath();
      c.moveTo(hx, top);
      c.lineTo(hx, top + h);
      c.stroke();
      c.globalAlpha = 1;
      series.forEach(function (s) {
        c.beginPath();
        c.arc(X(hi), Y(s.data[hi]), 5, 0, Math.PI * 2);
        c.fillStyle = cssVar(s.colorVar);
        c.fill();
        c.lineWidth = 2;
        c.strokeStyle = surface;
        c.stroke();
      });
      var dec = opts.decimals || 0;
      var html = '<strong>' + (opts.xLabel ? opts.xLabel(hi, false) : '#' + (hi + 1)) + '</strong>';
      series.forEach(function (s) {
        html +=
          '<span><i class="swatch' +
          (s.dashed ? ' dashed' : '') +
          '" style="--c: var(' +
          s.colorVar +
          ')"></i>' +
          s.name +
          ' <b>' +
          s.data[hi].toFixed(dec) +
          (opts.unit || '') +
          '</b></span>';
      });
      if (opts.extra) {
        var ex = opts.extra(hi);
        if (ex) html += '<span class="muted">' + ex + '</span>';
      }
      this.tip.innerHTML = html;
      this.tip.classList.add('show');
      var tw = this.tip.offsetWidth;
      var tx = X(hi) + 12;
      if (tx + tw > width) tx = X(hi) - tw - 12;
      this.tip.style.transform = 'translate(' + Math.max(0, tx) + 'px, ' + top + 'px)';
    } else {
      this.tip.classList.remove('show');
    }
  };

  function line(el, opts) {
    registry = registry.filter(function (ch) {
      if (ch.el === el) {
        ch.destroy();
        return false;
      }
      return document.body.contains(ch.el);
    });
    var ch = new Chart(el, opts);
    registry.push(ch);
    return ch;
  }

  function refreshAll() {
    registry.forEach(function (ch) {
      ch.draw();
    });
  }

  TR.charts = { line: line, refreshAll: refreshAll };
})();
