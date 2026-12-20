(function () {
  'use strict';

  var STORAGE_KEY = 'portfolio_lang';
  var VALID_LANGS = ['pt', 'en'];

  function normalizeLang(value) {
    if (!value) return null;
    var code = String(value).toLowerCase().slice(0, 2);
    return VALID_LANGS.indexOf(code) !== -1 ? code : null;
  }

  function resolveInitialLang() {
    try {
      var params = new URLSearchParams(window.location.search);
      var queryLang = normalizeLang(params.get('lang'));
      if (queryLang) return queryLang;
    } catch (_) {
      // Ignore URL parsing issues
    }

    try {
      var savedLang = normalizeLang(window.localStorage.getItem(STORAGE_KEY));
      if (savedLang) return savedLang;
    } catch (_) {
      // Ignore storage restrictions
    }

    return 'pt';
  }

  function applyLang(lang, persist) {
    var safeLang = normalizeLang(lang) || 'pt';
    document.documentElement.dataset.lang = safeLang;
    document.documentElement.lang = safeLang === 'pt' ? 'pt-BR' : 'en';

    var buttons = document.querySelectorAll('[data-set-lang]');
    buttons.forEach(function (btn) {
      var active = btn.getAttribute('data-set-lang') === safeLang;
      btn.setAttribute('aria-pressed', active ? 'true' : 'false');
    });

    if (persist) {
      try {
        window.localStorage.setItem(STORAGE_KEY, safeLang);
      } catch (_) {
        // Ignore storage restrictions
      }
    }
  }

  function initLangToggle() {
    applyLang(resolveInitialLang(), false);

    var buttons = document.querySelectorAll('[data-set-lang]');
    buttons.forEach(function (btn) {
      btn.addEventListener('click', function () {
        applyLang(btn.getAttribute('data-set-lang'), true);
      });
    });
  }

  function initMediaSlots() {
    var slots = document.querySelectorAll('.media-slot');
    slots.forEach(function (slot) {
      var img = slot.querySelector('img');
      if (!img) return;

      function markLoaded() {
        slot.classList.remove('is-missing');
        slot.classList.add('is-loaded');
      }

      function markMissing() {
        slot.classList.remove('is-loaded');
        slot.classList.add('is-missing');
      }

      if (img.complete) {
        if (img.naturalWidth > 0) {
          markLoaded();
        } else {
          markMissing();
        }
      }

      img.addEventListener('load', markLoaded);
      img.addEventListener('error', markMissing);
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', function () {
      initLangToggle();
      initMediaSlots();
    });
  } else {
    initLangToggle();
    initMediaSlots();
  }
})();
