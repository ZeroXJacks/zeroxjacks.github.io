/* Language switch for the record page.
   Both languages are in the markup; html[lang] decides which one shows.
   ?lang=en / ?lang=ar wins (used when rendering the PDF), then the last
   choice, then Arabic. */
(function () {
  var KEY = 'iz-record-lang';
  var root = document.documentElement;
  var buttons = document.querySelectorAll('[data-lang]');
  var titles = {
    ar: 'إبراهيم زين | سجل الأعمال',
    en: 'Ibrahim Zein | Record of work'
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

  for (var i = 0; i < buttons.length; i++) {
    buttons[i].addEventListener('click', function () {
      set(this.getAttribute('data-lang'), true);
    });
  }

  var printBtn = document.querySelector('.print-btn');
  if (printBtn) {
    printBtn.addEventListener('click', function () { window.print(); });
  }

  set(read(), false);
})();
