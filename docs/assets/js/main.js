(function () {
  'use strict';
  var root = document.documentElement;
  var reduced = matchMedia('(prefers-reduced-motion: reduce)');

  /* Theme */
  var toggle = document.querySelector('.theme-toggle');
  var themeColor = document.querySelector('meta[name="theme-color"]');
  var systemDark = matchMedia('(prefers-color-scheme: dark)');

  function storedTheme() {
    try { return localStorage.getItem('theme'); } catch (e) { return null; }
  }
  function applyTheme(theme) {
    root.dataset.theme = theme;
    themeColor.content = theme === 'dark' ? '#0A0B0F' : '#F6F5F0';
    toggle.setAttribute('aria-label', theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme');
  }
  applyTheme(root.dataset.theme);
  toggle.addEventListener('click', function () {
    var next = root.dataset.theme === 'dark' ? 'light' : 'dark';
    applyTheme(next);
    try { localStorage.setItem('theme', next); } catch (e) { /* private mode: applies to this page only */ }
  });
  systemDark.addEventListener('change', function (e) {
    if (!storedTheme()) applyTheme(e.matches ? 'dark' : 'light');
  });

  /* Copy email */
  var status = document.getElementById('status');
  document.querySelectorAll('[data-copy]').forEach(function (button) {
    var timer;
    button.addEventListener('click', function () {
      var text = button.dataset.copy;
      var write = navigator.clipboard ? navigator.clipboard.writeText(text) : Promise.reject();
      write.then(function () {
        button.classList.add('is-copied');
        status.textContent = 'Email address copied';
        clearTimeout(timer);
        timer = setTimeout(function () {
          button.classList.remove('is-copied');
          status.textContent = '';
        }, 2200);
      }, function () {
        window.prompt('Copy this email address:', text);
      });
    });
  });

  if (!('IntersectionObserver' in window)) {
    root.classList.remove('js');
    return;
  }

  /* Scroll reveal */
  var reveal = new IntersectionObserver(function (entries) {
    entries.forEach(function (entry) {
      if (!entry.isIntersecting) return;
      entry.target.classList.add('is-in');
      reveal.unobserve(entry.target);
    });
  }, { rootMargin: '0px 0px -8% 0px' });
  document.querySelectorAll('[data-reveal]').forEach(function (el) { reveal.observe(el); });

  /* Active nav section */
  var sections = document.querySelectorAll('[data-section]');
  if (sections.length) {
    var visible = {};
    var spy = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) { visible[entry.target.id] = entry.isIntersecting; });
      document.querySelectorAll('[data-nav]').forEach(function (link) {
        if (visible[link.dataset.nav]) link.setAttribute('aria-current', 'true');
        else link.removeAttribute('aria-current');
      });
    }, { rootMargin: '-45% 0px -54% 0px' });
    sections.forEach(function (section) { spy.observe(section); });
  }

  /* Rows-since-you-arrived ticker: 20B rows / 86,400 s */
  var ticker = document.querySelector('.ticker');
  if (ticker && !reduced.matches) {
    var rate = Number(ticker.dataset.rate);
    var start = performance.now();
    var onScreen = true;
    var last = 0;
    document.querySelector('[data-ticker-label]').textContent = 'since you arrived';
    new IntersectionObserver(function (entries) {
      onScreen = entries[0].isIntersecting;
      if (onScreen) requestAnimationFrame(tick);
    }).observe(ticker);
    var tick = function (now) {
      if (!onScreen) return;
      if (now - last > 80) {
        last = now;
        ticker.textContent = Math.max(0, Math.round((now - start) / 1000 * rate)).toLocaleString('en-US');
      }
      requestAnimationFrame(tick);
    };
  }
})();
