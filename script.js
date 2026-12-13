/* Language switch and motion for the record page.

   Both languages are in the markup; html[lang] decides which one shows.
   ?lang=en / ?lang=ar wins (used when rendering the PDF), then the last
   choice, then Arabic.

   Motion is additive. Nothing here is needed to read the page: the inline
   script in <head> only sets html.js, and every reveal has a fallback, so
   with this file blocked the page renders complete. */
(function () {
  var KEY = 'iz-record-lang';
  var root = document.documentElement;
  var buttons = document.querySelectorAll('[data-lang]');
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
  var asPrint = window.matchMedia('print');
  var titles = {
    ar: 'إبراهيم زين (Ibrahim Zein) — سجل الأعمال',
    en: 'Ibrahim Zein — Record of work'
  };

  function read() {
    var m = /[?&]lang=(ar|en)\b/.exec(window.location.search);
    if (m) return m[1];
    try {
      var saved = window.localStorage.getItem(KEY);
      if (saved === 'ar' || saved === 'en') return saved;
    } catch (e) {}
    return 'ar';
  }

  function set(lang, remember) {
    root.setAttribute('lang', lang);
    root.setAttribute('dir', lang === 'ar' ? 'rtl' : 'ltr');
    document.title = titles[lang];
    for (var i = 0; i < buttons.length; i++) {
      buttons[i].setAttribute('aria-pressed', String(buttons[i].getAttribute('data-lang') === lang));
    }
    if (remember) {
      try { window.localStorage.setItem(KEY, lang); } catch (e) {}
    }
  }

  /* ---- language switch: cross-fade, then swap, keeping the reader's place ---- */
  var switching = false;

  function apply(lang) {
    if (lang === root.getAttribute('lang')) return;
    if (reduce.matches || asPrint.matches || switching) { set(lang, true); return; }
    switching = true;
    var y = window.pageYOffset;
    root.classList.add('switching');
    window.setTimeout(function () {
      set(lang, true);
      window.scrollTo(0, y);
      window.setTimeout(function () {
        root.classList.remove('switching');
        switching = false;
      }, 40);
    }, 150);
    /* the page must never be left faded out */
    window.setTimeout(function () {
      root.classList.remove('switching');
      switching = false;
    }, 900);
  }

  for (var i = 0; i < buttons.length; i++) {
    buttons[i].addEventListener('click', function () {
      apply(this.getAttribute('data-lang'));
    });
  }

  var printBtn = document.querySelector('.print-btn');
  if (printBtn) {
    printBtn.addEventListener('click', function () { window.print(); });
  }

  set(read(), false);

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
