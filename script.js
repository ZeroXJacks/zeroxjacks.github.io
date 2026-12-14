/* Motion and the print button for the record page.

   Each language is a real page now: Arabic at /, English at /en/, and the
   switcher in the header is a plain link between them, so the language
   works with this file blocked. Nothing here is needed to read the page:
   the inline script in <head> only sets html.js, and every reveal has a
   fallback, so with this file blocked the page renders complete. */
(function () {
  var root = document.documentElement;
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
  var asPrint = window.matchMedia('print');

  var printBtn = document.querySelector('.print-btn');
  if (printBtn) {
    printBtn.addEventListener('click', function () { window.print(); });
  }

  /* ---- theme ----
     The head script has already set data-theme from storage or the system.
     This only flips it, remembers the choice, and keeps the button honest:
     the label is the mode you would switch to. */
  var themeBtn = document.querySelector('.theme-btn');
  function paintTheme() {
    var dark = root.getAttribute('data-theme') !== 'light';
    if (themeBtn) {
      var next = themeBtn.getAttribute(dark ? 'data-light' : 'data-dark');
      var span = themeBtn.querySelector('span');
      if (span) span.textContent = next;
      themeBtn.setAttribute('aria-label', (themeBtn.getAttribute(dark ? 'data-light' : 'data-dark')) || next);
      themeBtn.setAttribute('aria-pressed', dark ? 'true' : 'false');
      themeBtn.setAttribute('title', dark ? 'Light mode' : 'Dark mode');
    }
    var meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', dark ? '#14120D' : '#F2EEE4');
  }
  if (themeBtn) {
    themeBtn.addEventListener('click', function () {
      var dark = root.getAttribute('data-theme') !== 'light';
      root.setAttribute('data-theme', dark ? 'light' : 'dark');
      try { localStorage.setItem('iz-theme', dark ? 'light' : 'dark'); } catch (e) {}
      paintTheme();
    });
  }
  paintTheme();

  /* ---- motion ---- */
  var calm = reduce.matches || !('IntersectionObserver' in window);
  var armed = false;
  var nums = document.querySelectorAll('.stat b');

  for (var n = 0; n < nums.length; n++) {
    nums[n].setAttribute('data-n', nums[n].textContent.replace(/[^0-9]/g, ''));
  }

  function settleNumbers() {
    for (var k = 0; k < nums.length; k++) {
      if (nums[k].getAttribute('data-n')) nums[k].textContent = nums[k].getAttribute('data-n');
    }
  }

  function revealAll() {
    var els = document.querySelectorAll('.rise');
    for (var j = 0; j < els.length; j++) els[j].classList.add('in');
  }

  function countUp(b) {
    if (b.getAttribute('data-counted')) return;
    b.setAttribute('data-counted', '1');
    var target = parseInt(b.getAttribute('data-n'), 10);
    if (isNaN(target)) return;
    if (calm || asPrint.matches) { b.textContent = String(target); return; }
    var dur = 620;
    var t0 = Date.now();
    function tick() {
      var p = Math.min(1, (Date.now() - t0) / dur);
      var e = 1 - Math.pow(1 - p, 3);
      b.textContent = String(Math.round(target * e));
      if (p < 1) window.setTimeout(tick, 16);
      else b.textContent = String(target);
    }
    tick();
    /* whatever happens to the frames, the number lands */
    window.setTimeout(function () { b.textContent = String(target); }, dur + 250);
  }

  function countAll() {
    for (var k = 0; k < nums.length; k++) countUp(nums[k]);
  }

  /* printing must show the settled page, whatever the screen was doing */
  window.addEventListener('beforeprint', function () {
    revealAll();
    settleNumbers();
  });

  try {
    if (calm) {
      revealAll();
      settleNumbers();
      armed = true;
    } else {
      var head = document.querySelectorAll('.masthead .rise');
      for (var h = 0; h < head.length; h++) {
        head[h].style.setProperty('--d', (h * 70) + 'ms');
      }
      window.requestAnimationFrame(function () {
        for (var h2 = 0; h2 < head.length; h2++) head[h2].classList.add('in');
      });

      /* rows rise as they arrive, staggered inside their month */
      var months = document.querySelectorAll('ol.rows');
      var io = new IntersectionObserver(function (entries) {
        for (var e = 0; e < entries.length; e++) {
          if (entries[e].isIntersecting) {
            entries[e].target.classList.add('in');
            io.unobserve(entries[e].target);
          }
        }
      }, { rootMargin: '0px 0px -6% 0px', threshold: 0 });

      for (var m = 0; m < months.length; m++) {
        var rows = months[m].children;
        for (var r = 0; r < rows.length; r++) {
          rows[r].style.setProperty('--d', (Math.min(r, 7) * 45) + 'ms');
          io.observe(rows[r]);
        }
      }

      /* the counters run once, when the stat row is first in view */
      var statRow = document.querySelector('.stats');
      if (statRow) {
        var io2 = new IntersectionObserver(function (entries) {
          if (entries[0].isIntersecting) {
            io2.disconnect();
            window.setTimeout(countAll, 280);
          }
        }, { threshold: 0.4 });
        io2.observe(statRow);
      }

      /* month headings: mark the one that has pinned under the header */
      var heads = document.querySelectorAll('.mhead');
      var siteHead = document.querySelector('.site-head');
      var queued = false;

      function pin() {
        queued = false;
        var top = (siteHead ? siteHead.offsetHeight : 58) - 1;
        for (var q = 0; q < heads.length; q++) {
          var box = heads[q].getBoundingClientRect();
          var stuck = Math.abs(box.top - top) < 1.5;
          if (stuck !== heads[q].classList.contains('pinned')) {
            heads[q].classList.toggle('pinned', stuck);
          }
        }
      }

      function onScroll() {
        if (queued) return;
        queued = true;
        window.requestAnimationFrame(pin);
      }

      window.addEventListener('scroll', onScroll, { passive: true });
      window.addEventListener('resize', onScroll);
      pin();
      armed = true;
    }
  } catch (e) {
    revealAll();
    settleNumbers();
  }

  /* last resort: if the reveal machinery never armed, show everything */
  window.setTimeout(function () { if (!armed) revealAll(); }, 2000);
})();
