(function () {
  'use strict';

  var STORAGE_KEY = 'jm-portfolio-lang';
  var VALID_LANGS = ['pt', 'en'];
  var DEFAULT_EMAIL = 'eng.jomanoel@gmail.com';
  var COPY_RESET_MS = 2200;

  var activeLightboxTrigger = null;
  var syncLightboxCaption = null;
  var announceTimer = null;

  function getDict(lang) {
    var store = window.PORTFOLIO_I18N;
    if (!store || typeof store !== 'object') return null;
    var dict = store[lang];
    return dict && typeof dict === 'object' ? dict : null;
  }

  function t(key, lang) {
    if (!key) return null;
    var dict = getDict(lang || getCurrentLang());
    if (!dict || !Object.prototype.hasOwnProperty.call(dict, key)) {
      return null;
    }
    return dict[key];
  }

  function getCurrentLang() {
    return document.documentElement.dataset.lang === 'en' ? 'en' : 'pt';
  }

  function normalizeLang(value) {
    if (!value) return null;
    var code = String(value).toLowerCase().slice(0, 2);
    return VALID_LANGS.indexOf(code) !== -1 ? code : null;
  }

  function announce(message) {
    if (!message) return;
    var region = document.getElementById('status-announcer');
    if (!region) return;
    region.textContent = '';
    if (announceTimer) {
      window.clearTimeout(announceTimer);
    }
    announceTimer = window.setTimeout(function () {
      region.textContent = message;
    }, 20);
  }

  function resolveInitialLang() {
    try {
      var params = new URLSearchParams(window.location.search);
      var queryLang = normalizeLang(params.get('lang'));
      if (queryLang) return queryLang;
    } catch (_) {
      // Ignore URL parsing errors
    }

    try {
      var storedLang = normalizeLang(window.localStorage.getItem(STORAGE_KEY));
      if (storedLang) return storedLang;
    } catch (_) {
      // Ignore storage access errors
    }

    return 'pt';
  }

  function syncCopyButtonLabel(btn, lang) {
    var state = btn.getAttribute('data-copy-state');
    var key = 'hero.ctaCopy';
    if (state === 'done') {
      key = 'hero.ctaCopied';
    } else if (state === 'error') {
      key = 'hero.ctaCopyError';
    }
    var label = t(key, lang);
    if (label !== null) {
      btn.textContent = label;
    }
  }

  function setMetaContent(selector, value) {
    if (value === null) return;
    var meta = document.querySelector(selector);
    if (meta) {
      meta.setAttribute('content', value);
    }
  }

  function applyLang(lang, persist) {
    var safeLang = normalizeLang(lang) || 'pt';
    document.documentElement.dataset.lang = safeLang;
    document.documentElement.lang = safeLang === 'pt' ? 'pt-BR' : 'en';

    var langButtons = document.querySelectorAll('[data-set-lang]');
    langButtons.forEach(function (btn) {
      var isActive = btn.getAttribute('data-set-lang') === safeLang;
      btn.setAttribute('aria-pressed', isActive ? 'true' : 'false');
    });

    var dict = getDict(safeLang);
    if (dict) {
      var title = t('meta.title', safeLang);
      if (title !== null) {
        document.title = title;
      }

      var description = t('meta.description', safeLang);
      setMetaContent('meta[name="description"]', description);
      setMetaContent('meta[property="og:title"]', title);
      setMetaContent('meta[property="og:description"]', description);
      setMetaContent('meta[property="og:locale"]', safeLang === 'en' ? 'en_US' : 'pt_BR');

      var textNodes = document.querySelectorAll('[data-i18n-key]');
      textNodes.forEach(function (node) {
        var value = t(node.getAttribute('data-i18n-key'), safeLang);
        if (value !== null) {
          node.textContent = value;
        }
      });

      var ariaNodes = document.querySelectorAll('[data-i18n-aria]');
      ariaNodes.forEach(function (node) {
        var label = t(node.getAttribute('data-i18n-aria'), safeLang);
        if (label !== null) {
          node.setAttribute('aria-label', label);
        }
      });

      var altNodes = document.querySelectorAll('[data-i18n-alt]');
      altNodes.forEach(function (node) {
        var alt = t(node.getAttribute('data-i18n-alt'), safeLang);
        if (alt !== null) {
          node.setAttribute('alt', alt);
        }
      });

      var copyButtons = document.querySelectorAll('[data-copy-email]');
      copyButtons.forEach(function (btn) {
        syncCopyButtonLabel(btn, safeLang);
      });
    }

    if (activeLightboxTrigger && typeof syncLightboxCaption === 'function') {
      syncLightboxCaption(activeLightboxTrigger);
    }

    if (persist) {
      try {
        window.localStorage.setItem(STORAGE_KEY, safeLang);
      } catch (_) {
        // Ignore storage access errors
      }
      var langMsg =
        t('announce.langChanged', safeLang) ||
        (safeLang === 'pt'
          ? 'Idioma alterado para Português.'
          : 'Language switched to English.');
      announce(langMsg);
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
    var slots = document.querySelectorAll('.media-slot, .portrait-frame');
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

  function execCommandFallback(text) {
    return new Promise(function (resolve, reject) {
      var area = null;
      try {
        area = document.createElement('textarea');
        area.value = text;
        area.setAttribute('readonly', '');
        area.style.position = 'fixed';
        area.style.top = '-9999px';
        area.style.left = '-9999px';
        document.body.appendChild(area);
        area.focus();
        area.select();
        var copied = document.execCommand('copy');
        document.body.removeChild(area);
        area = null;
        if (copied) {
          resolve();
        } else {
          reject(new Error('Copy command returned false'));
        }
      } catch (err) {
        if (area && area.parentNode) {
          area.parentNode.removeChild(area);
        }
        reject(err);
      }
    });
  }

  function copyText(text) {
    if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
      return navigator.clipboard.writeText(text).catch(function () {
        return execCommandFallback(text);
      });
    }
    return execCommandFallback(text);
  }

  function initCopyEmail() {
    var buttons = document.querySelectorAll('[data-copy-email]');
    if (!buttons.length) return;

    buttons.forEach(function (btn) {
      var resetTimer = null;

      function scheduleReset() {
        if (resetTimer) {
          window.clearTimeout(resetTimer);
        }
        resetTimer = window.setTimeout(function () {
          btn.removeAttribute('data-copy-state');
          syncCopyButtonLabel(btn, getCurrentLang());
          resetTimer = null;
        }, COPY_RESET_MS);
      }

      btn.addEventListener('click', function () {
        var email = btn.getAttribute('data-copy-email') || DEFAULT_EMAIL;

        copyText(email)
          .then(function () {
            btn.setAttribute('data-copy-state', 'done');
            var lang = getCurrentLang();
            syncCopyButtonLabel(btn, lang);
            var msg =
              t('announce.emailCopied', lang) ||
              (lang === 'pt'
                ? 'E-mail copiado: ' + email
                : 'Email copied: ' + email);
            announce(msg);
            scheduleReset();
          })
          .catch(function () {
            btn.setAttribute('data-copy-state', 'error');
            var lang = getCurrentLang();
            syncCopyButtonLabel(btn, lang);
            var msg =
              t('announce.emailCopyError', lang) ||
              (lang === 'pt'
                ? 'Falha ao copiar. E-mail: ' + email
                : 'Copy failed. Email: ' + email);
            announce(msg);
            scheduleReset();
          });
      });
    });
  }

  function initPrintButtons() {
    var buttons = document.querySelectorAll('[data-print], [data-print-dossier]');
    buttons.forEach(function (btn) {
      btn.addEventListener('click', function () {
        window.print();
      });
    });
  }

  function initCncTabs() {
    var tabs = Array.prototype.slice.call(document.querySelectorAll('[data-cnc-tab]'));
    var panels = Array.prototype.slice.call(document.querySelectorAll('[data-cnc-panel]'));
    if (!tabs.length || !panels.length) return;

    function activateTab(targetKey, shouldFocus) {
      tabs.forEach(function (tab) {
        var isActive = tab.getAttribute('data-cnc-tab') === targetKey;
        tab.setAttribute('aria-selected', isActive ? 'true' : 'false');
        tab.setAttribute('tabindex', isActive ? '0' : '-1');
        if (isActive && shouldFocus) {
          tab.focus();
        }
      });

      panels.forEach(function (panel) {
        var isActive = panel.getAttribute('data-cnc-panel') === targetKey;
        panel.classList.toggle('is-tab-active', isActive);
      });
    }

    tabs.forEach(function (tab, index) {
      tab.addEventListener('click', function () {
        activateTab(tab.getAttribute('data-cnc-tab'), false);
      });

      tab.addEventListener('keydown', function (event) {
        var nextIndex = null;

        if (event.key === 'ArrowRight') {
          nextIndex = (index + 1) % tabs.length;
        } else if (event.key === 'ArrowLeft') {
          nextIndex = (index - 1 + tabs.length) % tabs.length;
        } else if (event.key === 'Home') {
          nextIndex = 0;
        } else if (event.key === 'End') {
          nextIndex = tabs.length - 1;
        }

        if (nextIndex !== null) {
          event.preventDefault();
          activateTab(tabs[nextIndex].getAttribute('data-cnc-tab'), true);
        }
      });
    });
  }

  function initLightbox() {
    var dialog = document.getElementById('lightbox-dialog');
    var stage = document.getElementById('lightbox-stage');
    var image = document.getElementById('lightbox-image');
    var caption = document.getElementById('lightbox-caption');
    var counter = document.getElementById('lightbox-counter');
    var prevBtn = dialog ? dialog.querySelector('[data-lightbox-prev]') : null;
    var nextBtn = dialog ? dialog.querySelector('[data-lightbox-next]') : null;
    var closeBtn = dialog ? dialog.querySelector('[data-lightbox-close]') : null;
    var triggers = Array.prototype.slice.call(document.querySelectorAll('[data-lightbox-src]'));

    if (!dialog || !image || !caption || !triggers.length) return;

    var activeIndex = 0;
    var openerTrigger = null;

    function updateCaption(trigger) {
      if (!trigger) return;
      var lang = getCurrentLang();
      var captionKey = trigger.getAttribute('data-lightbox-caption-key');
      var localizedCaption = t(captionKey, lang);
      caption.textContent = localizedCaption !== null ? localizedCaption : '';

      var altKey = trigger.getAttribute('data-lightbox-alt-key');
      var localizedAlt = t(altKey, lang);
      if (localizedAlt === null) {
        var thumb = trigger.querySelector('img');
        localizedAlt = thumb ? thumb.getAttribute('alt') || '' : '';
      }
      image.alt = localizedAlt;
    }

    syncLightboxCaption = updateCaption;

    function showSlide(index) {
      var safeIdx = (index + triggers.length) % triggers.length;
      var trigger = triggers[safeIdx];
      var src = trigger.getAttribute('data-lightbox-src');
      if (!src) return;

      activeIndex = safeIdx;
      activeLightboxTrigger = trigger;

      var kind = trigger.getAttribute('data-lightbox-kind') || 'bench';
      if (stage) {
        stage.setAttribute('data-kind', kind);
      }

      image.src = src;
      updateCaption(trigger);

      if (counter) {
        var sep = t('lightbox.counterSep', getCurrentLang()) || '/';
        counter.textContent = (safeIdx + 1) + ' ' + sep + ' ' + triggers.length;
      }
    }

    function openLightbox(trigger) {
      var idx = triggers.indexOf(trigger);
      openerTrigger = trigger;
      showSlide(idx === -1 ? 0 : idx);
      document.documentElement.classList.add('is-lightbox-open');

      if (typeof dialog.showModal === 'function') {
        if (!dialog.open) {
          dialog.showModal();
        }
      } else {
        dialog.setAttribute('open', '');
      }

      if (closeBtn) {
        closeBtn.focus();
      }
    }

    function resetAndRestoreFocus() {
      document.documentElement.classList.remove('is-lightbox-open');
      image.removeAttribute('src');
      image.alt = '';
      activeLightboxTrigger = null;

      if (openerTrigger && typeof openerTrigger.focus === 'function') {
        openerTrigger.focus();
      }
      openerTrigger = null;
    }

    function closeLightbox() {
      if (typeof dialog.close === 'function' && dialog.open) {
        dialog.close();
      } else {
        dialog.removeAttribute('open');
        resetAndRestoreFocus();
      }
    }

    triggers.forEach(function (trigger) {
      trigger.addEventListener('click', function () {
        openLightbox(trigger);
      });
    });

    if (prevBtn) {
      prevBtn.addEventListener('click', function () {
        showSlide(activeIndex - 1);
      });
    }

    if (nextBtn) {
      nextBtn.addEventListener('click', function () {
        showSlide(activeIndex + 1);
      });
    }

    if (closeBtn) {
      closeBtn.addEventListener('click', closeLightbox);
    }

    dialog.addEventListener('click', function (event) {
      if (event.target === dialog) {
        closeLightbox();
      }
    });

    dialog.addEventListener('close', resetAndRestoreFocus);

    document.addEventListener('keydown', function (event) {
      if (!dialog.open) return;

      if (event.key === 'ArrowLeft') {
        event.preventDefault();
        showSlide(activeIndex - 1);
      } else if (event.key === 'ArrowRight') {
        event.preventDefault();
        showSlide(activeIndex + 1);
      } else if (event.key === 'Escape' && typeof dialog.showModal !== 'function') {
        event.preventDefault();
        closeLightbox();
      }
    });
  }

  function initScrollSpy() {
    var desktopLinks = Array.prototype.slice.call(
      document.querySelectorAll('.header-link[data-nav-target]')
    );
    var pillLinks = Array.prototype.slice.call(
      document.querySelectorAll('.pill-link[data-nav-target]')
    );
    var allLinks = desktopLinks.concat(pillLinks);

    if (!allLinks.length) return;

    var targets = [
      { id: 'experiencia', desktop: 'experiencia', mobile: 'experiencia' },
      { id: 'prj-01', desktop: 'projetos', mobile: 'prj-01' },
      { id: 'secondary-grid', desktop: 'projetos', mobile: 'projetos' },
      { id: 'apoio', desktop: 'apoio', mobile: 'apoio' },
      { id: 'escopo', desktop: 'escopo', mobile: 'escopo' }
    ].map(function (item) {
      return {
        id: item.id,
        desktop: item.desktop,
        mobile: item.mobile,
        el: document.getElementById(item.id)
      };
    }).filter(function (item) {
      return Boolean(item.el);
    });

    if (!targets.length) return;

    function isElementVisible(el) {
      if (!el || el.hidden) return false;
      var style = window.getComputedStyle(el);
      return style.display !== 'none' && style.visibility !== 'hidden';
    }

    function applyActive(group, targetKey) {
      group.forEach(function (link) {
        var isActive = link.getAttribute('data-nav-target') === targetKey;
        link.classList.toggle('is-active', isActive);
        if (isActive) {
          link.setAttribute('aria-current', 'true');
        } else {
          link.removeAttribute('aria-current');
        }
      });
    }

    function setActive(desktopKey, mobileKey) {
      applyActive(desktopLinks, desktopKey);
      applyActive(pillLinks, mobileKey);
    }

    function mapClickToState(targetKey) {
      if (targetKey === 'experiencia') return { desktop: 'experiencia', mobile: 'experiencia' };
      if (targetKey === 'prj-01') return { desktop: 'projetos', mobile: 'prj-01' };
      if (targetKey === 'projetos') return { desktop: 'projetos', mobile: 'projetos' };
      if (targetKey === 'apoio') return { desktop: 'apoio', mobile: 'apoio' };
      if (targetKey === 'escopo') return { desktop: 'escopo', mobile: 'escopo' };
      return { desktop: targetKey, mobile: targetKey };
    }

    var ratios = {};
    var clickedState = null;
    var clickGuardTimer = null;

    function clearClickGuard() {
      clickedState = null;
      if (clickGuardTimer) {
        window.clearTimeout(clickGuardTimer);
        clickGuardTimer = null;
      }
    }

    function updateActive() {
      var visibleTargets = targets.filter(function (item) {
        return isElementVisible(item.el);
      });
      if (!visibleTargets.length) return;

      if (clickedState) {
        setActive(clickedState.desktop, clickedState.mobile);
        return;
      }

      var doc = document.documentElement;
      if (window.scrollY < 48) {
        setActive(visibleTargets[0].desktop, visibleTargets[0].mobile);
        return;
      }

      var header = document.querySelector('.site-header');
      var headerHeight = header ? header.getBoundingClientRect().height : 56;
      var probeY = Math.max(headerHeight + 48, window.innerHeight * 0.28);

      if (window.scrollY + window.innerHeight >= doc.scrollHeight - 24) {
        var last = visibleTargets[visibleTargets.length - 1];
        var prev = visibleTargets.length > 1 ? visibleTargets[visibleTargets.length - 2] : null;
        var prevInTopBand =
          prev &&
          prev.el.getBoundingClientRect().top >= headerHeight - 8 &&
          prev.el.getBoundingClientRect().top <= probeY;
        var lastCrossedProbe = last.el.getBoundingClientRect().top <= probeY;
        if (prevInTopBand && !lastCrossedProbe) {
          setActive(prev.desktop, prev.mobile);
        } else {
          setActive(last.desktop, last.mobile);
        }
        return;
      }

      var chosen = null;
      visibleTargets.forEach(function (item) {
        var rect = item.el.getBoundingClientRect();
        if (rect.top <= probeY) {
          chosen = item;
        }
      });

      if (!chosen) {
        var bestRatio = 0;
        visibleTargets.forEach(function (item) {
          var ratio = ratios[item.id] || 0;
          if (ratio > bestRatio) {
            bestRatio = ratio;
            chosen = item;
          }
        });
      }

      if (chosen) {
        setActive(chosen.desktop, chosen.mobile);
      }
    }

    allLinks.forEach(function (link) {
      link.addEventListener('click', function () {
        var state = mapClickToState(link.getAttribute('data-nav-target') || '');
        clickedState = state;
        if (clickGuardTimer) {
          window.clearTimeout(clickGuardTimer);
        }
        clickGuardTimer = window.setTimeout(clearClickGuard, 1000);
        setActive(state.desktop, state.mobile);
      });
    });

    window.addEventListener('wheel', clearClickGuard, { passive: true });
    window.addEventListener('touchmove', clearClickGuard, { passive: true });
    window.addEventListener('keydown', function (event) {
      if (
        event.key === 'ArrowDown' ||
        event.key === 'ArrowUp' ||
        event.key === 'PageDown' ||
        event.key === 'PageUp' ||
        event.key === 'Home' ||
        event.key === 'End' ||
        event.key === ' '
      ) {
        clearClickGuard();
      }
    });

    if ('IntersectionObserver' in window) {
      var observer = new IntersectionObserver(
        function (entries) {
          entries.forEach(function (entry) {
            if (entry.target.id) {
              ratios[entry.target.id] = entry.isIntersecting ? entry.intersectionRatio : 0;
            }
          });
          updateActive();
        },
        {
          rootMargin: '-12% 0px -30% 0px',
          threshold: [0, 0.15, 0.35, 0.6]
        }
      );

      targets.forEach(function (item) {
        observer.observe(item.el);
      });
    }

    var ticking = false;
    function scheduleUpdate() {
      if (ticking) return;
      ticking = true;
      window.requestAnimationFrame(function () {
        updateActive();
        ticking = false;
      });
    }

    window.addEventListener('scroll', scheduleUpdate, { passive: true });
    window.addEventListener('resize', scheduleUpdate, { passive: true });
    updateActive();
  }

  function init() {
    initLangToggle();
    initMediaSlots();
    initCopyEmail();
    initPrintButtons();
    initCncTabs();
    initLightbox();
    initScrollSpy();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
