/* Step-through demos and the command palette. Runs on every page; nothing leaves the browser. */
(function () {
  'use strict';
  var Site = window.Site;

  /* ---------- Step-through demos ---------- */
  function setupDemo(root, options) {
    var steps = Number(root.dataset.steps);
    var step = 0;
    var timer = null;
    var $ = function (sel) { return root.querySelector(sel); };
    var $$ = function (sel) { return Array.from(root.querySelectorAll(sel)); };
    var play = $('[data-play]');
    var playIcons = { pause: play.innerHTML, play: '<svg class="icon" width="18" height="18" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round" aria-hidden="true"><path d="M6.5 4.2v11.6L15.5 10Z"/></svg>' };
    var sw = $('[data-switch]');
    var chart = $('[data-charted]');
    var line = $('.cite-line path');
    var live = $('[data-say]') || $('.talk');

    function drawLine() {
      if (!line) return;
      var claim = $('.claim.is-hot'), source = $('.source.is-hot');
      if (!claim || !source) { line.removeAttribute('d'); return; }
      var a = claim.getBoundingClientRect(), b = source.getBoundingClientRect(), o = $('.cite-grid').getBoundingClientRect();
      var x1 = a.right - o.left + 2, y1 = a.top + a.height / 2 - o.top, x2 = b.left - o.left - 2, y2 = b.top + b.height / 2 - o.top, mid = (x1 + x2) / 2;
      line.setAttribute('d', 'M' + x1 + ' ' + y1 + 'C' + mid + ' ' + y1 + ' ' + mid + ' ' + y2 + ' ' + x2 + ' ' + y2);
      if (Site.reduced.matches) return;
      var length = line.getTotalLength();
      line.style.strokeDasharray = length;
      line.animate({ strokeDashoffset: [length, 0] }, { duration: 420, easing: 'ease-out' });
    }

    function show(next) {
      step = (next + steps) % steps;
      root.dataset.step = step;
      $$('[data-from]').forEach(function (el) {
        var on = step >= Number(el.dataset.from) && (!el.dataset.to || step <= Number(el.dataset.to));
        el.classList.toggle('is-off', !on);
      });
      $$('[data-go]').forEach(function (b) {
        if (Number(b.dataset.go) === step) b.setAttribute('aria-current', 'step'); else b.removeAttribute('aria-current');
      });
      $$('[data-on]').forEach(function (el, i) {
        var on = el.dataset.on.split(' ').indexOf(String(step)) > -1;
        el.classList.toggle('is-on', on);
        if (on) root.style.setProperty('--at', i);
      });
      $$('[data-claim]').forEach(function (el) { el.classList.toggle('is-hot', Number(el.dataset.claim) === step); });
      $$('[data-source]').forEach(function (el) {
        el.classList.toggle('is-hot', Number(el.dataset.source) === step);
        el.classList.toggle('is-found', Number(el.dataset.source) <= step);
      });
      if (sw) sw.setAttribute('aria-checked', String(step > 0));
      if (chart) chart.classList.toggle('is-empty', step < steps - 1);
      $('[data-next-label]').textContent = step === steps - 1 ? 'Again' : 'Next';
      drawLine();
    }
    function stop() {
      clearInterval(timer);
      timer = null;
      play.innerHTML = playIcons.play;
      play.setAttribute('aria-label', 'Play');
    }
    function start() {
      if (step === steps - 1) show(0);
      play.innerHTML = playIcons.pause;
      play.setAttribute('aria-label', 'Pause');
      timer = setInterval(function () {
        show(step + 1);
        if (step === steps - 1) stop();
      }, 2400);
    }
    function user(next) {
      stop();
      live.setAttribute('aria-live', 'polite');
      show(next);
    }

    root.addEventListener('click', function (e) {
      var go = e.target.closest('[data-go]'), claim = e.target.closest('[data-claim]');
      if (go) user(Number(go.dataset.go));
      else if (claim) user(Number(claim.dataset.claim));
      else if (e.target.closest('[data-next]')) user(step + 1);
      else if (e.target.closest('[data-switch]')) user(step > 0 ? 0 : steps - 1);
      else if (e.target.closest('[data-play]')) { if (timer) stop(); else start(); }
    });
    var resize = new ResizeObserver(drawLine);
    resize.observe(root);

    show(0);
    if (options.autoplay) {
      play.hidden = false;
      stop();
      var seen = new IntersectionObserver(function (entries) {
        if (!entries[0].isIntersecting) return;
        seen.disconnect();
        if (step === 0 && !timer) start();
      }, { threshold: .55 });
      if (!Site.reduced.matches) seen.observe(root);
    }
    return {
      next: function () { user(step + 1); },
      prev: function () { if (step > 0) user(step - 1); },
      destroy: function () { stop(); resize.disconnect(); }
    };
  }
  document.querySelectorAll('main [data-demo]').forEach(function (el) { setupDemo(el, { autoplay: true }); });

  /* ---------- Other scenes ---------- */
  function setupTldr(root) {
    var TOTAL = 15000;
    var items = Array.from(root.querySelectorAll('li'));
    var left = root.querySelector('[data-left]'), bar = root.querySelector('s');
    var began = performance.now(), frame;
    function draw(elapsed) {
      var t = Math.min(elapsed, TOTAL);
      left.textContent = Math.ceil((TOTAL - t) / 1000);
      bar.style.transform = 'scaleX(' + t / TOTAL + ')';
      items.forEach(function (li, i) { li.classList.toggle('is-off', t < i * TOTAL / items.length); });
    }
    function tick(now) {
      draw(now - began);
      if (now - began < TOTAL) frame = requestAnimationFrame(tick);
    }
    function finish() { cancelAnimationFrame(frame); draw(TOTAL); }
    if (Site.reduced.matches) finish(); else tick(began);
    return { next: finish, prev: function () {}, destroy: function () { cancelAnimationFrame(frame); } };
  }
  function setupCity(root) {
    function draw() {
      root.querySelectorAll('[data-tz]').forEach(function (el) {
        el.textContent = new Date().toLocaleTimeString('en-GB', { timeZone: el.dataset.tz, hour: '2-digit', minute: '2-digit' });
      });
    }
    draw();
    var timer = setInterval(draw, 5000);
    return { next: function () {}, prev: function () {}, destroy: function () { clearInterval(timer); } };
  }
  var sceneSetup = { loop: setupDemo, cite: setupDemo, tldr: setupTldr, city: setupCity };

  /* ---------- Palette ---------- */
  var dialog = document.getElementById('palette');
  var inner = dialog.querySelector('.palette-in');
  var input = document.getElementById('palette-q');
  var list = document.getElementById('palette-list');
  var options = Array.from(list.querySelectorAll('[role="option"]'));
  var glow = dialog.querySelector('.palette-glow');
  var none = dialog.querySelector('.palette-none');
  var sceneBody = dialog.querySelector('[data-scene-body]');
  var sceneTitle = dialog.querySelector('[data-scene-title]');
  var active = null, scene = null, afterClose = null;

  function shown() { return options.filter(function (o) { return !o.hidden; }); }
  function select(option) {
    if (active) active.setAttribute('aria-selected', 'false');
    active = option || null;
    glow.style.opacity = active ? 1 : 0;
    if (!active) { input.removeAttribute('aria-activedescendant'); return; }
    active.setAttribute('aria-selected', 'true');
    input.setAttribute('aria-activedescendant', active.id);
    var y = 0;
    for (var el = active; el && el !== glow.offsetParent; el = el.offsetParent) y += el.offsetTop;
    glow.style.transform = 'translateY(' + y + 'px)';
    glow.style.height = active.offsetHeight + 'px';
    active.scrollIntoView({ block: 'nearest' });
  }
  function move(by) {
    var all = shown();
    if (all.length) select(all[(all.indexOf(active) + by + all.length) % all.length]);
  }
  function filter() {
    var query = input.value.trim().toLowerCase();
    var words = query.split(/\s+/);
    options.forEach(function (o) {
      if (o.dataset.secret) {
        o.hidden = query.length < 3 || !(o.dataset.secret + ' ' + o.textContent.toLowerCase()).includes(query);
        return;
      }
      var text = (o.textContent + ' ' + o.dataset.words).toLowerCase();
      o.hidden = !words.every(function (w) { return text.includes(w); });
    });
    list.querySelectorAll('[role="group"]').forEach(function (g) { g.hidden = !g.querySelector('[role="option"]:not([hidden])'); });
    var all = shown();
    none.hidden = all.length > 0;
    list.hidden = !all.length;
    select(all[0]);
  }

  function endScene() {
    if (scene) scene.destroy();
    scene = null;
    inner.dataset.view = 'list';
  }
  function openScene(name) {
    var template = document.getElementById('scene-' + name);
    endScene();
    sceneTitle.textContent = template.dataset.title;
    sceneBody.replaceChildren(template.content.cloneNode(true));
    sceneBody.scrollTop = 0;
    dialog.querySelector('.foot-steps').hidden = !sceneBody.querySelector('[data-demo]');
    inner.dataset.view = 'scene';
    scene = sceneSetup[name](sceneBody.firstElementChild, {});
    sceneTitle.focus({ preventScroll: true });
  }
  function back() {
    endScene();
    input.focus();
  }

  function open() {
    if (dialog.open) return;
    endScene();
    input.value = '';
    dialog.classList.remove('is-closing');
    dialog.showModal();
    filter();
    input.focus();
  }
  function close(then) {
    if (!dialog.open || dialog.classList.contains('is-closing')) return;
    afterClose = then || null;
    dialog.classList.add('is-closing');
    setTimeout(function () { dialog.close(); }, Site.reduced.matches ? 0 : 140);
  }
  dialog.addEventListener('close', function () {
    dialog.classList.remove('is-closing');
    endScene();
    var then = afterClose;
    afterClose = null;
    if (then) then();
  });

  function follow(href) {
    var url = new URL(href, location.href);
    var target = url.pathname === location.pathname && url.hash && document.querySelector(url.hash);
    if (target) {
      history.pushState(null, '', url.hash);
      target.scrollIntoView();
      target.setAttribute('tabindex', '-1');
      target.focus({ preventScroll: true });
    } else {
      location.href = url.href;
    }
  }
  var runs = {
    copy: function () { Site.copyEmail(); },
    theme: function () { Site.toggleTheme(); },
    wave: function (option) {
      if (Site.wave) Site.wave();
      else follow(option.dataset.href);
    }
  };
  function choose(option) {
    if (!option) return;
    if (option.dataset.scene) return openScene(option.dataset.scene);
    close(function () {
      if (option.dataset.run) runs[option.dataset.run](option);
      else follow(option.dataset.href);
    });
  }

  input.addEventListener('input', filter);
  list.addEventListener('click', function (e) { choose(e.target.closest('[role="option"]')); });
  list.addEventListener('pointermove', function (e) {
    var option = e.target.closest('[role="option"]');
    if (option && option !== active) select(option);
  });
  dialog.addEventListener('click', function (e) {
    if (e.target === dialog || e.target.closest('[data-close]')) close();
    else if (e.target.closest('[data-back]')) back();
    else if (e.target.closest('[data-scene-copy]')) close(Site.copyEmail);
  });
  dialog.addEventListener('cancel', function (e) {
    e.preventDefault();
    if (scene) back(); else close();
  });
  dialog.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') {
      e.preventDefault();
      if (scene) back(); else close();
      return;
    }
    if (scene) {
      var onControl = e.target.closest('button, a');
      if (e.key === 'ArrowRight' || (e.key === 'Enter' && !onControl)) { e.preventDefault(); scene.next(); }
      else if (e.key === 'ArrowLeft') { e.preventDefault(); scene.prev(); }
      return;
    }
    if (e.target !== input) return;
    if (e.key === 'ArrowDown') { e.preventDefault(); move(1); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); move(-1); }
    else if (e.key === 'Enter' && !e.isComposing) { e.preventDefault(); choose(active); }
  });
  document.addEventListener('keydown', function (e) {
    if ((e.metaKey || e.ctrlKey) && !e.shiftKey && !e.altKey && e.key.toLowerCase() === 'k') {
      e.preventDefault();
      if (dialog.open) close(); else open();
    }
  });
  document.querySelectorAll('[data-open-palette]').forEach(function (button) { button.addEventListener('click', open); });
})();
