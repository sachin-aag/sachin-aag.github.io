/* Theme, copy email, toast, scroll reveal, nav highlight, footer clock. Shared bits live on window.Site. */
(function () {
  'use strict';
  var root = document.documentElement;
  var reduced = matchMedia('(prefers-reduced-motion: reduce)');
  var isMac = /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent);
  var EMAIL = document.querySelector('.footer-mail').textContent;

  if (!isMac) document.querySelectorAll('[data-mod]').forEach(function (el) { el.textContent = 'Ctrl'; });

  /* Toast */
  var toastEl = document.getElementById('toast');
  var toastTimer;
  function toast(message) {
    toastEl.textContent = message;
    toastEl.classList.add('is-up');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toastEl.classList.remove('is-up'); }, 2800);
  }

  /* Copy email */
  var copies = 0;
  var copyLines = ['Copied. My inbox is bracing itself.', 'Copied again. I like the enthusiasm.', 'Still the same address, I promise.'];
  function copyEmail() {
    var write = navigator.clipboard ? navigator.clipboard.writeText(EMAIL) : Promise.reject();
    return write.then(function () {
      toast(copyLines[Math.min(copies++, copyLines.length - 1)]);
    }, function () {
      window.prompt('Copy my email address:', EMAIL);
    });
  }
  document.querySelectorAll('[data-copy]').forEach(function (button) { button.addEventListener('click', copyEmail); });

  /* Theme */
  var toggle = document.querySelector('.theme-toggle');
  var themeColor = document.querySelector('meta[name="theme-color"]');
  var systemDark = matchMedia('(prefers-color-scheme: dark)');
  var isDark = function () { return root.dataset.theme === 'dark'; };

  function applyTheme(theme) {
    root.dataset.theme = theme;
    themeColor.content = isDark() ? '#0A0B0F' : '#F6F5F0';
    toggle.setAttribute('aria-label', isDark() ? 'Switch to light theme' : 'Switch to dark theme');
    document.querySelector('[data-theme-hint]').textContent = isDark() ? 'On' : 'Off';
    document.dispatchEvent(new CustomEvent('themechange'));
  }
  function toggleTheme() {
    var next = isDark() ? 'light' : 'dark';
    try { localStorage.setItem('theme', next); } catch (e) { /* private mode: applies to this page only */ }
    if (reduced.matches || !document.startViewTransition) return applyTheme(next);
    var box = toggle.getBoundingClientRect();
    var x = box.left + box.width / 2, y = box.top + box.height / 2;
    var radius = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
    document.startViewTransition(function () { applyTheme(next); }).ready.then(function () {
      root.animate(
        { clipPath: ['circle(0 at ' + x + 'px ' + y + 'px)', 'circle(' + radius + 'px at ' + x + 'px ' + y + 'px)'] },
        { duration: 650, easing: 'cubic-bezier(.3, .7, .2, 1)', pseudoElement: '::view-transition-new(root)' }
      );
    }, function () { /* transition skipped; the theme is still applied */ });
  }
  applyTheme(root.dataset.theme);
  toggle.addEventListener('click', toggleTheme);
  systemDark.addEventListener('change', function (e) {
    var stored = null;
    try { stored = localStorage.getItem('theme'); } catch (err) { /* private mode */ }
    if (!stored) applyTheme(e.matches ? 'dark' : 'light');
  });

  /* Footer clock */
  var clock = document.querySelector('[data-clock]');
  var clockFormat = new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Berlin', hour: '2-digit', minute: '2-digit', second: '2-digit', timeZoneName: 'longOffset' });
  function clockLine(hour) {
    if (hour < 6) return 'I’m asleep, or one prompt away from it.';
    if (hour < 9) return 'Coffee first. Then agents.';
    if (hour < 18) return 'Probably building something. Interrupt me.';
    if (hour < 22) return 'Still building, with slightly worse variable names.';
    return 'Just one more commit.';
  }
  function tickClock() {
    var part = {};
    clockFormat.formatToParts(new Date()).forEach(function (p) { part[p.type] = p.value; });
    var h = Number(part.hour), m = Number(part.minute), s = Number(part.second);
    clock.querySelector('[data-clock-time]').textContent = part.hour + ':' + part.minute;
    clock.querySelector('[data-clock-zone]').textContent = /2/.test(part.timeZoneName) ? 'CEST' : 'CET';
    clock.querySelector('[data-clock-line]').textContent = clockLine(h);
    clock.querySelector('.hand-h').setAttribute('transform', 'rotate(' + (h % 12 * 30 + m / 2) + ' 22 22)');
    clock.querySelector('.hand-m').setAttribute('transform', 'rotate(' + m * 6 + ' 22 22)');
    clock.querySelector('.hand-s').setAttribute('transform', 'rotate(' + s * 6 + ' 22 22)');
  }
  tickClock();
  clock.hidden = false;
  setInterval(tickClock, 1000);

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

  window.Site = { reduced: reduced, toast: toast, copyEmail: copyEmail, toggleTheme: toggleTheme };
})();
