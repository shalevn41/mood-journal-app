/* The moon: a small lit sphere with seas and craters, drawn on a canvas. It turns slowly between twinkling stars,
   and its light moves gently to the phase it is given (0 = dark, 1 = full).
   A new phase also gives it a little push, so it turns while a number is being filled in.
   window.Moon.create({ phase, from, size, slow }) returns { el, to(phase) }; { still: true } gives one drawing, for the PDF.
   Only moons that are on the screen are drawn, and with "reduce motion" on they stand still. */
(function () {
  'use strict';
  var TW = 512, TH = 256, tex = null, moons = [], running = false, last = 0;
  var still = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : { matches: false };

  /* height and brightness maps of the surface; the seed is fixed, so it is always the same moon */
  function makeTexture() {
    var seed = 9137, H = new Float32Array(TW * TH), A = new Float32Array(TW * TH), grid = [], i, x, y, n;
    function rnd() { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }
    for (i = 0; i < 4096; i++) grid.push(rnd());
    function noise(px, py, period) {
      var a = Math.floor(px), b = Math.floor(py), u = px - a, v = py - b;
      u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v);
      function at(m, k) { return grid[((((m % period) + period) % period) * 57 + (k & 63) * 131) & 4095]; }
      return (at(a, b) * (1 - u) + at(a + 1, b) * u) * (1 - v) + (at(a, b + 1) * (1 - u) + at(a + 1, b + 1) * u) * v;
    }
    for (y = 0; y < TH; y++) for (x = 0; x < TW; x++) {
      var f = 0, amp = 0.5, p = 6;
      for (var o = 0; o < 5; o++) { f += amp * noise(x / TW * p, y / TH * p / 2 + o * 7, p); amp *= 0.5; p *= 2; }
      n = y * TW + x;
      var sea = Math.max(0, Math.min(1, (f - 0.47) * 7));
      A[n] = 1 - 0.23 * sea - 0.1 * (f - 0.5);
      H[n] = f * 0.5 - sea * 0.05;
    }
    for (i = 0; i < 190; i++) {
      var lat = Math.asin(rnd() * 2 - 1), lon = rnd() * 6.2832, R = 0.016 + 0.12 * Math.pow(rnd(), 4);
      var cy = (lat / Math.PI + 0.5) * TH, ry = R * 1.5 / Math.PI * TH, rx = ry / Math.max(0.15, Math.cos(lat)), cx = lon / 6.2832 * TW, rays = rnd() > 0.9;
      for (y = Math.max(0, Math.floor(cy - ry)); y <= Math.min(TH - 1, cy + ry); y++) for (x = Math.floor(cx - rx); x <= cx + rx; x++) {
        var d = Math.hypot((x - cx) / rx, (y - cy) / ry) * 1.5;
        if (d > 1.5) continue;
        n = y * TW + ((x % TW) + TW) % TW;
        H[n] += R * (d < 1 ? (d * d - 1) * 1.5 + 0.35 * d * d : 0.35 * Math.max(0, 1 - (d - 1) * 2));
        A[n] += d < 1 ? -0.07 : (rays ? 0.16 : 0.06) * Math.max(0, 1 - (d - 1) * 2);
      }
    }
    tex = { H: H, A: A };
  }

  function isLight() {
    var t = document.documentElement.getAttribute('data-theme');
    return t ? t === 'light' : !(window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches);
  }

  function create(opts) {
    var N = opts.size || 320, R = N * 0.4, points = [], stars = [], x, y;
    var el = document.createElement('canvas');
    el.className = 'moon';
    el.width = el.height = N;
    el.setAttribute('aria-hidden', 'true');
    if (!tex) makeTexture();
    var g = el.getContext('2d'), img = g.createImageData(N, N);
    for (y = 0; y < N; y++) for (x = 0; x < N; x++) {
      var X = (x + 0.5 - N / 2) / R, Y = (y + 0.5 - N / 2) / R, q = X * X + Y * Y;
      if (q > 1.03) continue;
      var edge = Math.min(1, (1 - Math.sqrt(q)) * R + 0.5);
      if (edge <= 0) continue;
      var Z = Math.sqrt(Math.max(0, 1 - q)), tx = X * 0.97 - Y * 0.24, ty = X * 0.24 + Y * 0.97; /* the axis leans a little */
      points.push([(y * N + x) * 4, X, Z, Math.atan2(tx, Z) / 6.2832 * TW, Math.min(TH - 1, Math.max(0, Math.floor((Math.asin(Math.max(-1, Math.min(1, ty))) / Math.PI + 0.5) * TH))), edge]);
    }
    for (x = 0; x < 13; x++) {
      var an = x * 2.4 + 0.5, dist = N * (0.43 + 0.06 * ((x * 7) % 5) / 4);
      stars.push([N / 2 + Math.cos(an) * dist, N / 2 + Math.sin(an) * dist, (0.7 + (x % 3) * 0.55) * N / 300, x * 1.7]);
    }
    var cur = opts.from == null || still.matches ? opts.phase : opts.from, goal = opts.phase, drawnAs = '', spin = 0, spinGoal = 0;

    function draw(t) {
      var light = !opts.still && isLight(), a = Math.PI * cur, lx = Math.sin(a), lz = -Math.cos(a), turn = (((t * 0.0045 + spin) % TW) + TW) % TW;
      var D = img.data, H = tex.H, A = tex.A, dark = light ? [150, 170, 208] : [66, 92, 146];
      D.fill(0);
      for (var i = 0; i < points.length; i++) {
        var p = points[i], row = p[4], u = Math.floor(p[3] + turn + TW * 2) % TW, n = row * TW + u, k = p[0];
        var hx = H[row * TW + (u + 1) % TW] - H[row * TW + (u + TW - 1) % TW];
        var hy = H[Math.min(TH - 1, row + 1) * TW + u] - H[Math.max(0, row - 1) * TW + u];
        var lit = Math.sqrt(Math.max(0, Math.min(1, ((p[1] - hx * 3.2) * lx + p[2] * lz) * 1.5 + 0.06)));
        var al = A[n] - (hy + hx) * 0.9 * (1 - lit * 0.4), rim = 0.8 + 0.2 * p[2], shade = (0.78 + 0.3 * al) * (1 - lit) * rim, sun = al * lit * rim;
        D[k] = dark[0] * shade + 255 * sun;
        D[k + 1] = dark[1] * shade + 220 * sun;
        D[k + 2] = dark[2] * shade + 188 * sun;
        D[k + 3] = 255 * p[5];
      }
      g.putImageData(img, 0, 0);
      g.globalCompositeOperation = 'destination-over';
      var halo = g.createRadialGradient(N / 2, N / 2, R * 0.92, N / 2, N / 2, N * 0.5);
      halo.addColorStop(0, (light ? 'rgba(232,154,95,' : 'rgba(255,211,176,') + (0.22 + 0.05 * Math.sin(t * 0.0007)).toFixed(3) + ')');
      halo.addColorStop(1, 'rgba(255,211,176,0)');
      g.fillStyle = halo;
      g.fillRect(0, 0, N, N);
      g.globalCompositeOperation = 'source-over';
      g.fillStyle = light ? '#7488B8' : '#EDF2FB';
      stars.forEach(function (s) {
        g.globalAlpha = 0.35 + 0.6 * Math.pow(0.5 + 0.5 * Math.sin(t * 0.0011 + s[3]), 2);
        g.beginPath(); g.arc(s[0], s[1], s[2], 0, 7); g.fill();
      });
      g.globalAlpha = 1;
    }

    var m = {
      el: el, seen: false,
      visible: function () { return el.isConnected && el.getClientRects().length > 0; },
      tick: function (t, dt) {
        if (still.matches) {
          cur = goal;
          var key = cur + '|' + isLight();
          if (key !== drawnAs) { drawnAs = key; draw(0); }
          return;
        }
        var left = goal - cur;
        cur = Math.abs(left) < 0.001 ? goal : cur + left * (1 - Math.exp(-dt / (opts.slow || 420)));
        spin += (spinGoal - spin) * (1 - Math.exp(-dt / 520));
        draw(t);
      }
    };
    draw(0);
    if (opts.still) return { el: el };
    moons.push(m);
    start();
    return { el: el, to: function (phase) { spinGoal += (phase - goal) * TW * 0.45; goal = phase; start(); } };
  }

  function start() { if (!running) { running = true; last = 0; requestAnimationFrame(loop); } }
  /* about 26 drawings a second. A moon that was removed from the page is forgotten; with no moon on the screen the loop rests. */
  function loop(t) {
    if (t - last >= 38) {
      var dt = last ? Math.min(80, t - last) : 16, any = false;
      last = t;
      moons = moons.filter(function (m) { if (m.el.isConnected) { m.seen = true; return true; } return !m.seen; });
      moons.forEach(function (m) { if (m.visible()) { any = true; m.tick(t, dt); } });
      if (!any) { running = false; return; }
    }
    requestAnimationFrame(loop);
  }

  window.Moon = { create: create, wake: start };
})();
