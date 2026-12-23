/* Home page toys: the desk, the telemetry pipeline and the 3,000-dot crowd. */
(function () {
  'use strict';
  var Site = window.Site;
  var reduced = Site.reduced;
  var css = function (name) { return getComputedStyle(document.documentElement).getPropertyValue(name).trim(); };
  var clamp = function (v, lo, hi) { return Math.max(lo, Math.min(hi, v)); };
  function whenVisible(el, change) {
    new IntersectionObserver(function (entries) { change(entries[entries.length - 1].isIntersecting); }).observe(el);
  }
  function fitCanvas(canvas) {
    var ratio = Math.min(devicePixelRatio || 1, 2);
    var w = canvas.clientWidth, h = canvas.clientHeight;
    canvas.width = Math.round(w * ratio);
    canvas.height = Math.round(h * ratio);
    var ctx = canvas.getContext('2d');
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    return { ctx: ctx, w: w, h: h };
  }

  /* ---------- Desk: drag, throw, flip ---------- */
  (function () {
    var hero = document.querySelector('.hero');
    var tidy = document.querySelector('[data-tidy]');
    var rest = { 'stamp-ai': -7, 'stamp-crew': 9, 'stamp-pat': 4, 'stamp-tag': -5 };
    var top = 1;
    var running = false;

    var stamps = Array.from(document.querySelectorAll('.stamp')).map(function (el) {
      return { el: el, x: 0, y: 0, vx: 0, vy: 0, r: rest[el.classList[1]], home: rest[el.classList[1]], held: false, goingHome: false, moved: false, awake: false };
    });

    function draw(s) {
      s.el.style.setProperty('--x', s.x + 'px');
      s.el.style.setProperty('--y', s.y + 'px');
      s.el.style.setProperty('--r', s.r + 'deg');
      s.el.style.setProperty('--lift', s.held ? 1.06 : 1);
    }
    function bounds(s) {
      var pad = 8, left = 0, y = 0;
      for (var el = s.el; el && el !== hero; el = el.offsetParent) { left += el.offsetLeft; y += el.offsetTop; }
      return { x0: pad - left, x1: hero.clientWidth - pad - left - s.el.offsetWidth, y0: pad - y, y1: hero.clientHeight - pad - y - s.el.offsetHeight };
    }
    function step() {
      var busy = false;
      stamps.forEach(function (s) {
        if (!s.awake) return;
        if (s.held) {
          s.vx += (s.tx - s.x) * .22; s.vy += (s.ty - s.y) * .22;
          s.vx *= .62; s.vy *= .62;
          s.r += (clamp(s.home + s.vx * 1.1, -28, 28) - s.r) * .16;
        } else if (s.goingHome) {
          s.vx = (s.vx - s.x * .09) * .78; s.vy = (s.vy - s.y * .09) * .78;
          s.r += (s.home - s.r) * .12;
        } else {
          s.vx *= .93; s.vy *= .93;
          s.r += (s.home + clamp(s.vx * .5, -16, 16) - s.r) * .1;
        }
        s.x += s.vx; s.y += s.vy;
        if (!s.goingHome) {
          var b = s.bounds;
          if (s.x < b.x0 || s.x > b.x1) { s.x = clamp(s.x, b.x0, b.x1); s.vx *= -.55; }
          if (s.y < b.y0 || s.y > b.y1) { s.y = clamp(s.y, b.y0, b.y1); s.vy *= -.55; }
        }
        draw(s);
        var still = Math.abs(s.vx) + Math.abs(s.vy) < .08 && Math.abs(s.r - s.home) < .1;
        if (still && !s.held) {
          s.awake = false;
          if (s.goingHome) { s.x = s.y = 0; s.goingHome = false; draw(s); }
        } else busy = true;
      });
      running = busy;
      if (busy) requestAnimationFrame(step);
    }
    function wake(s) {
      s.awake = true;
      s.bounds = bounds(s);
      if (!running) { running = true; requestAnimationFrame(step); }
    }

    stamps.forEach(function (s) {
      var el = s.el, startX, startY, fromX, fromY, dragged = false;
      draw(s);
      el.addEventListener('pointerdown', function (e) {
        if (e.button) return;
        el.setPointerCapture(e.pointerId);
        startX = e.clientX; startY = e.clientY; fromX = s.x; fromY = s.y;
        s.tx = s.x; s.ty = s.y;
        dragged = false; s.held = true; s.goingHome = false;
        el.style.zIndex = ++top;
        el.classList.add('is-held');
        wake(s);
      });
      el.addEventListener('pointermove', function (e) {
        if (s.held) {
          var dx = e.clientX - startX, dy = e.clientY - startY;
          if (Math.hypot(dx, dy) > 5) { dragged = true; tidy.hidden = false; }
          s.tx = fromX + dx; s.ty = fromY + dy;
        } else if (e.pointerType === 'mouse' && !reduced.matches) {
          var box = el.getBoundingClientRect();
          el.style.setProperty('--ty', ((e.clientX - box.left) / box.width - .5) * 26 + 'deg');
          el.style.setProperty('--tx', ((e.clientY - box.top) / box.height - .5) * -26 + 'deg');
        }
      });
      function release() {
        s.held = false;
        el.classList.remove('is-held');
        var speed = Math.hypot(s.vx, s.vy), limit = reduced.matches ? 0 : 26;
        if (speed > limit) { s.vx *= limit / speed; s.vy *= limit / speed; }
      }
      el.addEventListener('pointerup', release);
      el.addEventListener('pointercancel', release);
      el.addEventListener('pointerleave', function () {
        el.style.setProperty('--tx', '0deg');
        el.style.setProperty('--ty', '0deg');
      });
      el.addEventListener('dragstart', function (e) { e.preventDefault(); });
      el.addEventListener('click', function (e) {
        if (dragged && e.detail) { dragged = false; return; }
        var flipped = el.getAttribute('aria-pressed') !== 'true';
        el.setAttribute('aria-pressed', String(flipped));
        said.textContent = flipped ? el.dataset.back : '';
      });
      el.addEventListener('keydown', function (e) {
        var by = { ArrowLeft: [-24, 0], ArrowRight: [24, 0], ArrowUp: [0, -24], ArrowDown: [0, 24] }[e.key];
        if (!by) return;
        e.preventDefault();
        var b = bounds(s);
        s.x = clamp(s.x + by[0], b.x0, b.x1); s.y = clamp(s.y + by[1], b.y0, b.y1);
        el.style.zIndex = ++top;
        tidy.hidden = false;
        draw(s);
      });
    });

    var said = document.createElement('p');
    said.className = 'visually-hidden';
    said.setAttribute('role', 'status');
    document.querySelector('.desk').append(said);

    tidy.addEventListener('click', function () {
      stamps.forEach(function (s) {
        s.el.setAttribute('aria-pressed', 'false');
        if (reduced.matches) { s.x = s.y = 0; draw(s); return; }
        s.goingHome = true;
        wake(s);
      });
      tidy.hidden = true;
      stamps[0].el.focus({ preventScroll: true });
    });
    window.addEventListener('resize', function () {
      stamps.forEach(function (s) {
        if (!s.x && !s.y) return;
        var b = bounds(s);
        s.x = clamp(s.x, b.x0, b.x1); s.y = clamp(s.y, b.y0, b.y1);
        draw(s);
      });
    });

    /* The big keycaps follow the real keyboard. */
    var caps = { mod: document.querySelector('[data-cap="mod"]'), k: document.querySelector('[data-cap="k"]') };
    function press(e, down) {
      if (e.key === 'Meta' || e.key === 'Control') caps.mod.classList.toggle('is-down', down);
      if (e.key.toLowerCase() === 'k') caps.k.classList.toggle('is-down', down);
      /* macOS sends no keyup for K while Command is held. */
      if (!down && e.key === 'Meta') caps.k.classList.remove('is-down');
    }
    document.addEventListener('keydown', function (e) { press(e, true); });
    document.addEventListener('keyup', function (e) { press(e, false); });
    window.addEventListener('blur', function () { caps.mod.classList.remove('is-down'); caps.k.classList.remove('is-down'); });
  })();

  /* ---------- Pipeline: every dot is a fixed number of rows ---------- */
  (function () {
    var ROWS_PER_SECOND = 20e9 / 86400;
    var TRAVEL = 6, BUS = 2.4;
    var pipe = document.querySelector('[data-pipe]');
    var canvas = pipe.querySelector('canvas');
    var say = pipe.querySelector('[data-pipe-say]');
    var lines = {
      1000: 'About 231 dots a second. This is the honest one.',
      10000: 'Real-time dots go straight through. Batch dots wait for the bus.',
      100000: 'Two dots a second. Almost relaxing. Don’t be fooled.'
    };
    var rows = 10000, view, visible = false, frame;
    var noise = function (i, k) { var v = Math.sin(i * 12.9898 + k * 78.233) * 43758.5453; return v - Math.floor(v); };

    function measure() {
      var svg = Array.from(pipe.querySelectorAll('svg')).find(function (s) { return s.getBoundingClientRect().width; });
      var box = svg.viewBox.baseVal;
      var fit = fitCanvas(canvas);
      var scale = fit.w / box.width;
      var routes = {};
      svg.querySelectorAll('.route').forEach(function (path) {
        var total = path.getTotalLength(), points = [];
        for (var i = 0; i <= 240; i++) {
          var p = path.getPointAtLength(total * i / 240);
          points.push([(p.x - box.x) * scale, (p.y - box.y) * scale]);
        }
        routes[path.dataset.route] = points;
      });
      var nodes = Array.from(svg.querySelectorAll('.face')).map(function (r) {
        var n = function (a) { return Number(r.getAttribute(a)); };
        return [(n('x') - box.x) * scale, (n('y') - box.y) * scale, (n('x') + n('width') - box.x) * scale, (n('y') + n('height') - box.y) * scale];
      });
      /* Batch dots queue inside the third node, Databricks. */
      var hub = nodes[2], cx = (hub[0] + hub[2]) / 2, cy = (hub[1] + hub[3]) / 2, stop = 0, nearest = Infinity;
      routes.batch.forEach(function (p, i) {
        var d = Math.hypot(p[0] - cx, p[1] - cy);
        if (d < nearest) { nearest = d; stop = i / 240; }
      });
      view = { stop: stop, ctx: fit.ctx, w: fit.w, h: fit.h, routes: routes, nodes: nodes };
    }
    function paint(now) {
      var ctx = view.ctx, rate = ROWS_PER_SECOND / rows;
      var size = rows === 1000 ? 1.5 : rows === 10000 ? 2.6 : 5;
      var spread = rows === 100000 ? 0 : 7;
      ctx.clearRect(0, 0, view.w, view.h);
      ctx.fillStyle = css('--accent');
      ctx.beginPath();
      for (var i = Math.ceil((now - TRAVEL - BUS - 1) * rate); i <= now * rate; i++) {
        var age = now - i / rate, batch = i % 2 === 0;
        if (batch) {
          var arrives = i / rate + TRAVEL * view.stop;
          var leaves = Math.ceil(arrives / BUS) * BUS + noise(i, 3) * .35;
          if (now > arrives) age = now < leaves ? TRAVEL * view.stop : TRAVEL * view.stop + now - leaves;
        }
        var t = age / TRAVEL;
        if (t < 0 || t >= 1) continue;
        var p = view.routes[batch ? 'batch' : 'live'][Math.floor(t * 240)];
        var x = p[0] + (noise(i, 1) - .5) * spread, y = p[1] + (noise(i, 2) - .5) * spread * 1.6;
        if (view.nodes.some(function (n) { return x > n[0] - 1 && x < n[2] + 1 && y > n[1] - 1 && y < n[3] + 1; })) continue;
        ctx.moveTo(x + size, y);
        ctx.arc(x, y, size, 0, 7);
      }
      ctx.fill();
    }
    function loop() {
      cancelAnimationFrame(frame);
      if (!visible) return;
      paint(1000 + performance.now() / 1000);
      if (!reduced.matches) frame = requestAnimationFrame(loop);
    }
    canvas.hidden = false;
    pipe.querySelector('fieldset').hidden = false;
    new ResizeObserver(function () { measure(); if (visible) loop(); }).observe(canvas);
    whenVisible(pipe, function (on) { visible = on; if (view) loop(); });
    document.addEventListener('themechange', function () { if (view) loop(); });
    pipe.addEventListener('change', function (e) {
      rows = Number(e.target.value);
      say.textContent = lines[rows];
      loop();
    });

    var ticker = document.querySelector('.ticker');
    if (reduced.matches) return;
    document.querySelector('[data-ticker-label]').textContent = 'since you got here';
    var tickerOn = false;
    whenVisible(ticker, function (on) { tickerOn = on; });
    setInterval(function () {
      if (tickerOn) ticker.textContent = Math.round(performance.now() / 1000 * ROWS_PER_SECOND).toLocaleString('en-US');
    }, 90);
  })();

  /* ---------- Crowd: 3,000 dots on springs ---------- */
  (function () {
    var N = 3000;
    var figure = document.querySelector('[data-crowd]');
    var canvas = figure.querySelector('canvas');
    var modes = figure.querySelectorAll('[data-mode]');
    var x = new Float32Array(N), y = new Float32Array(N), vx = new Float32Array(N), vy = new Float32Array(N), tx = new Float32Array(N), ty = new Float32Array(N);
    var view, mode = 'grid', visible = false, running = false, placed = false;
    var mouse = { x: -999, y: -999 };

    function put(i, px, py) { tx[i] = px; ty[i] = py; }
    var layouts = {
      grid: function (w, h) {
        var cols = w > h ? 100 : 50, count = N / cols;
        for (var i = 0; i < N; i++) put(i, (i % cols + .5) * w / cols, (Math.floor(i / cols) + .5) * h / count);
      },
      teams: function (w, h) {
        var cols = w > h ? 10 : 4, count = w > h ? 3 : 6, teams = cols * count, each = N / teams;
        var gap = Math.min(w / cols, h / count) * .4 / Math.sqrt(each);
        for (var i = 0; i < N; i++) {
          var team = i % teams, seat = Math.floor(i / teams), angle = seat * 2.39996, r = Math.sqrt(seat + .5) * gap;
          put(i, (team % cols + .5) * w / cols + Math.cos(angle) * r, (Math.floor(team / cols) + .5) * h / count + Math.sin(angle) * r);
        }
      },
      word: function (w, h) {
        var lines = w > h ? ['CREATORS'] : ['CREA', 'TORS'];
        var off = document.createElement('canvas');
        off.width = Math.round(w); off.height = Math.round(h);
        var ctx = off.getContext('2d', { willReadFrequently: true });
        ctx.font = '800 100px "Plus Jakarta Sans", sans-serif';
        var widest = Math.max.apply(null, lines.map(function (l) { return ctx.measureText(l).width; }));
        var size = Math.min(w * .96 / widest * 100, h / lines.length * 1.25);
        ctx.font = '800 ' + size + 'px "Plus Jakarta Sans", sans-serif';
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        lines.forEach(function (l, i) { ctx.fillText(l, w / 2, (i + .54) * h / lines.length); });
        var data = ctx.getImageData(0, 0, off.width, off.height).data, area = 0, a;
        for (a = 3; a < data.length; a += 4) if (data[a] > 128) area++;
        /* Walk a lattice fine enough to give at least N points, then drop the surplus evenly. */
        var points = [], pitch = Math.sqrt(area / N);
        while (points.length < N && pitch > .5) {
          points = [];
          for (var py = pitch / 2; py < off.height; py += pitch) for (var px = pitch / 2; px < off.width; px += pitch) if (data[(Math.floor(py) * off.width + Math.floor(px)) * 4 + 3] > 128) points.push([px, py]);
          pitch *= .985;
        }
        for (var i = 0; i < N; i++) { var p = points[Math.floor(i * points.length / N)]; put(i, p[0], p[1]); }
      }
    };

    function paint() {
      var ctx = view.ctx, r = view.r, hot = [];
      ctx.clearRect(0, 0, view.w, view.h);
      ctx.fillStyle = css('--accent');
      ctx.beginPath();
      for (var i = 0; i < N; i++) {
        if (Math.abs(vx[i]) + Math.abs(vy[i]) > 1.1) { hot.push(i); continue; }
        ctx.moveTo(x[i] + r, y[i]); ctx.arc(x[i], y[i], r, 0, 7);
      }
      ctx.fill();
      ctx.fillStyle = css('--hot');
      ctx.beginPath();
      hot.forEach(function (i) { ctx.moveTo(x[i] + r * 1.25, y[i]); ctx.arc(x[i], y[i], r * 1.25, 0, 7); });
      ctx.fill();
    }
    function loop() {
      var energy = 0, reach = view.reach;
      for (var i = 0; i < N; i++) {
        var ax = (tx[i] - x[i]) * .045, ay = (ty[i] - y[i]) * .045;
        var dx = x[i] - mouse.x, dy = y[i] - mouse.y, d = Math.sqrt(dx * dx + dy * dy);
        if (d < reach && d > .01) { var push = (1 - d / reach) * 3.2 / d; ax += dx * push; ay += dy * push; }
        vx[i] = (vx[i] + ax) * .84; vy[i] = (vy[i] + ay) * .84;
        x[i] += vx[i]; y[i] += vy[i];
        energy += Math.abs(vx[i]) + Math.abs(vy[i]);
      }
      paint();
      running = visible && energy > 12;
      if (running) requestAnimationFrame(loop);
    }
    function wake() {
      if (!view) return;
      if (reduced.matches) { x.set(tx); y.set(ty); vx.fill(0); vy.fill(0); paint(); return; }
      if (!running && visible) { running = true; requestAnimationFrame(loop); }
    }
    function arrange(next) {
      mode = next;
      modes.forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.mode === mode)); });
      layouts[mode](view.w, view.h);
      wake();
    }
    function burst(cx, cy, force) {
      if (reduced.matches) return;
      for (var i = 0; i < N; i++) {
        var dx = x[i] - cx, dy = y[i] - cy, d = Math.sqrt(dx * dx + dy * dy) + 8;
        var kick = force * Math.exp(-d / (view.reach * 2.2));
        vx[i] += dx / d * kick; vy[i] += dy / d * kick;
      }
      wake();
    }

    figure.querySelectorAll('svg').forEach(function (s) { s.remove(); });
    canvas.hidden = false;
    figure.querySelector('.crowd-modes').hidden = false;
    figure.querySelector('.crowd-tip').hidden = reduced.matches;
    new ResizeObserver(function () {
      view = fitCanvas(canvas);
      view.r = Math.max(1.6, view.w / (view.w > view.h ? 430 : 220));
      view.reach = clamp(view.w * .085, 44, 90);
      layouts[mode](view.w, view.h);
      if (!placed) { x.set(tx); y.set(ty); placed = true; }
      paint();
      wake();
    }).observe(canvas);
    whenVisible(canvas, function (on) { visible = on; if (on) wake(); });
    document.addEventListener('themechange', function () { if (view) paint(); });

    canvas.addEventListener('pointermove', function (e) { mouse.x = e.offsetX; mouse.y = e.offsetY; wake(); });
    ['pointerleave', 'pointerup', 'pointercancel'].forEach(function (type) {
      canvas.addEventListener(type, function (e) {
        if (type === 'pointerup' && e.pointerType === 'mouse') return;
        mouse.x = mouse.y = -999; wake();
      });
    });
    canvas.addEventListener('pointerdown', function (e) { burst(e.offsetX, e.offsetY, 34); });
    modes.forEach(function (b) { b.addEventListener('click', function () { arrange(b.dataset.mode); }); });

    Site.wave = function () {
      figure.scrollIntoView({ block: 'center' });
      figure.setAttribute('tabindex', '-1');
      figure.focus({ preventScroll: true });
      setTimeout(function () {
        burst(view.w / 2, view.h / 2, 70);
        setTimeout(function () { arrange('word'); }, reduced.matches ? 0 : 500);
      }, reduced.matches ? 0 : 900);
    };
  })();
})();
