(function () {
  'use strict';

  var STORAGE_KEY = 'portfolio_lang';
  var VALID_LANGS = ['pt', 'en'];
  var EMAIL_ADDRESS = 'eng.jomanoel@gmail.com';
  var TOAST_MESSAGE = 'REV 10.24 · HIBANA — Blue Rose';

  var TITLES = {
    pt: 'João Manoel Silva Cavalcante — Engenharia Mecânica',
    en: 'João Manoel Silva Cavalcante — Mechanical Engineering'
  };

  var activeLightboxTriggerRef = null;
  var updateActiveLightboxCaption = null;

  function getCurrentLang() {
    return document.documentElement.dataset.lang === 'en' ? 'en' : 'pt';
  }

  function normalizeLang(value) {
    if (!value) return null;
    var code = String(value).toLowerCase().slice(0, 2);
    return VALID_LANGS.indexOf(code) !== -1 ? code : null;
  }

  function announce(message) {
    var region = document.getElementById('status-announcer');
    if (!region) return;
    region.textContent = '';
    window.setTimeout(function () {
      region.textContent = message;
    }, 20);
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
    document.title = TITLES[safeLang];

    var buttons = document.querySelectorAll('[data-set-lang]');
    buttons.forEach(function (btn) {
      var active = btn.getAttribute('data-set-lang') === safeLang;
      btn.setAttribute('aria-pressed', active ? 'true' : 'false');
    });

    if (activeLightboxTriggerRef && typeof updateActiveLightboxCaption === 'function') {
      updateActiveLightboxCaption(activeLightboxTriggerRef);
    }

    if (persist) {
      try {
        window.localStorage.setItem(STORAGE_KEY, safeLang);
      } catch (_) {
        // Ignore storage restrictions
      }
      announce(safeLang === 'pt' ? 'Idioma alterado para Português.' : 'Language switched to English.');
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

  function fallbackExecCommand(text) {
    return new Promise(function (resolve, reject) {
      try {
        var area = document.createElement('textarea');
        area.value = text;
        area.setAttribute('readonly', '');
        area.style.position = 'fixed';
        area.style.top = '-9999px';
        area.style.left = '-9999px';
        document.body.appendChild(area);
        area.focus();
        area.select();
        var ok = document.execCommand('copy');
        document.body.removeChild(area);
        if (ok) {
          resolve();
        } else {
          reject(new Error('execCommand copy failed'));
        }
      } catch (err) {
        reject(err);
      }
    });
  }

  function copyText(text) {
    if (navigator.clipboard && window.isSecureContext) {
      return navigator.clipboard.writeText(text).catch(function () {
        return fallbackExecCommand(text);
      });
    }

    return fallbackExecCommand(text);
  }

  function initCopyEmail() {
    var buttons = document.querySelectorAll('[data-copy-email]');
    if (!buttons.length) return;

    buttons.forEach(function (btn) {
      var resetTimer = null;

      btn.addEventListener('click', function () {
        var email = btn.getAttribute('data-copy-email') || EMAIL_ADDRESS;

        copyText(email)
          .then(function () {
            btn.classList.remove('is-copy-failed');
            btn.classList.add('is-copied');
            announce(
              getCurrentLang() === 'pt'
                ? 'E-mail copiado: ' + email
                : 'Email copied: ' + email
            );

            if (resetTimer) {
              window.clearTimeout(resetTimer);
            }
            resetTimer = window.setTimeout(function () {
              btn.classList.remove('is-copied');
            }, 2200);
          })
          .catch(function () {
            btn.classList.remove('is-copied');
            btn.classList.add('is-copy-failed');
            announce(
              getCurrentLang() === 'pt'
                ? 'Não foi possível copiar automaticamente. E-mail: ' + email
                : 'Could not copy automatically. Email: ' + email
            );

            if (resetTimer) {
              window.clearTimeout(resetTimer);
            }
            resetTimer = window.setTimeout(function () {
              btn.classList.remove('is-copy-failed');
            }, 3400);
          });
      });
    });
  }

  function initPrintDossier() {
    var buttons = document.querySelectorAll('[data-print-dossier]');
    var detailsList = Array.prototype.slice.call(document.querySelectorAll('details.case-study'));
    var savedStates = null;

    function openAllDetails() {
      if (savedStates) return;
      savedStates = detailsList.map(function (el) {
        var wasOpen = el.open;
        el.open = true;
        return wasOpen;
      });
    }

    function restoreDetails() {
      if (!savedStates) return;
      detailsList.forEach(function (el, idx) {
        el.open = Boolean(savedStates[idx]);
      });
      savedStates = null;
    }

    window.addEventListener('beforeprint', openAllDetails);
    window.addEventListener('afterprint', restoreDetails);

    buttons.forEach(function (btn) {
      btn.addEventListener('click', function () {
        openAllDetails();
        window.print();
        window.setTimeout(restoreDetails, 350);
      });
    });
  }

  function initProjectFilters() {
    var pills = Array.prototype.slice.call(document.querySelectorAll('[data-filter]'));
    var cards = Array.prototype.slice.call(document.querySelectorAll('[data-categories]'));
    var countEl = document.getElementById('projects-count');
    var repoNote = document.getElementById('filter-repo-note');
    var repoCards = Array.prototype.slice.call(document.querySelectorAll('[data-repo-group]'));

    if (!pills.length || !cards.length) return;

    function padTwo(n) {
      return n < 10 ? '0' + n : String(n);
    }

    function applyFilter(filterKey) {
      var visibleCount = 0;

      pills.forEach(function (pill) {
        var active = pill.getAttribute('data-filter') === filterKey;
        pill.setAttribute('aria-pressed', active ? 'true' : 'false');
      });

      cards.forEach(function (card) {
        var cats = (card.getAttribute('data-categories') || '').split(/\s+/);
        var match = filterKey === 'all' || cats.indexOf(filterKey) !== -1;
        card.hidden = !match;
        if (match) {
          visibleCount += 1;
        }
      });

      repoCards.forEach(function (repoCard) {
        var group = repoCard.getAttribute('data-repo-group');
        var emphasize = filterKey === 'embedded' && group === 'embedded';
        repoCard.classList.toggle('is-filter-emphasized', emphasize);
      });

      if (repoNote) {
        repoNote.hidden = filterKey !== 'embedded';
      }

      if (countEl) {
        countEl.textContent = padTwo(visibleCount);
      }

      announce(
        getCurrentLang() === 'pt'
          ? visibleCount + ' projeto(s) exibido(s).'
          : visibleCount + ' project(s) shown.'
      );
    }

    pills.forEach(function (pill) {
      pill.addEventListener('click', function () {
        applyFilter(pill.getAttribute('data-filter') || 'all');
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
        var key = event.key;
        var nextIndex = null;

        if (key === 'ArrowRight' || key === 'ArrowDown') {
          nextIndex = (index + 1) % tabs.length;
        } else if (key === 'ArrowLeft' || key === 'ArrowUp') {
          nextIndex = (index - 1 + tabs.length) % tabs.length;
        } else if (key === 'Home') {
          nextIndex = 0;
        } else if (key === 'End') {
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
    var dialogImg = document.getElementById('lightbox-image');
    var dialogCaption = document.getElementById('lightbox-caption');
    var counterEl = document.getElementById('lightbox-counter');
    var prevBtn = dialog ? dialog.querySelector('[data-lightbox-prev]') : null;
    var nextBtn = dialog ? dialog.querySelector('[data-lightbox-next]') : null;
    var closeBtn = dialog ? dialog.querySelector('[data-lightbox-close]') : null;
    var triggers = Array.prototype.slice.call(document.querySelectorAll('[data-lightbox-src]'));

    if (!dialog || !dialogImg || !dialogCaption || !triggers.length) return;

    var activeIndex = 0;
    var openerTrigger = null;

    function updateCaption(trigger) {
      if (!trigger) return;
      var lang = getCurrentLang();
      var caption =
        lang === 'en'
          ? trigger.getAttribute('data-lightbox-caption-en')
          : trigger.getAttribute('data-lightbox-caption-pt');
      dialogCaption.textContent = caption || '';
    }

    updateActiveLightboxCaption = updateCaption;

    function showSlide(index) {
      var safeIdx = (index + triggers.length) % triggers.length;
      var trigger = triggers[safeIdx];
      var src = trigger.getAttribute('data-lightbox-src');
      if (!src) return;

      activeIndex = safeIdx;
      activeLightboxTriggerRef = trigger;
      dialogImg.src = src;
      dialogImg.alt = trigger.getAttribute('data-lightbox-alt') || '';
      dialog.setAttribute('data-kind', trigger.getAttribute('data-lightbox-kind') || 'photo');
      updateCaption(trigger);

      if (counterEl) {
        counterEl.textContent = (safeIdx + 1) + ' / ' + triggers.length;
      }
    }

    function openLightbox(trigger) {
      var idx = triggers.indexOf(trigger);
      openerTrigger = trigger;
      showSlide(idx === -1 ? 0 : idx);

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

    function closeLightbox() {
      if (typeof dialog.close === 'function' && dialog.open) {
        dialog.close();
      } else {
        dialog.removeAttribute('open');
        restoreFocus();
      }
    }

    function restoreFocus() {
      dialogImg.removeAttribute('src');
      dialogImg.alt = '';
      activeLightboxTriggerRef = null;
      if (openerTrigger && typeof openerTrigger.focus === 'function') {
        openerTrigger.focus();
      }
      openerTrigger = null;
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

    dialog.addEventListener('close', restoreFocus);

    document.addEventListener('keydown', function (event) {
      if (!dialog.open) return;

      if (event.key === 'ArrowLeft') {
        event.preventDefault();
        showSlide(activeIndex - 1);
      } else if (event.key === 'ArrowRight') {
        event.preventDefault();
        showSlide(activeIndex + 1);
      } else if (event.key === 'Escape' && typeof dialog.showModal !== 'function') {
        closeLightbox();
      }
    });
  }

  function initScrollSpy() {
    var sections = Array.prototype.slice.call(document.querySelectorAll('[data-section]'));
    var navLinks = Array.prototype.slice.call(document.querySelectorAll('[data-nav-target]'));
    var railLinks = Array.prototype.slice.call(document.querySelectorAll('.rail-nav-link[data-nav-target]'));
    var pillLinks = Array.prototype.slice.call(document.querySelectorAll('.pill-link[data-nav-target]'));
    if (!sections.length || !navLinks.length) return;

    function applyActiveToGroup(group, targetId) {
      group.forEach(function (link) {
        var isActive = link.getAttribute('data-nav-target') === targetId;
        link.classList.toggle('is-active', isActive);
        if (isActive) {
          link.setAttribute('aria-current', 'true');
        } else {
          link.removeAttribute('aria-current');
        }
      });
    }

    function mapToPillTarget(targetId) {
      if (targetId === 'sobre') return 'sobre';
      if (targetId === 'repositorios') return 'repositorios';
      if (targetId === 'escopo') return 'escopo';
      return 'prj-01';
    }

    function setActive(targetId) {
      applyActiveToGroup(railLinks, targetId);
      applyActiveToGroup(pillLinks, mapToPillTarget(targetId));
    }

    function isAtBottom() {
      var doc = document.documentElement;
      return window.scrollY + window.innerHeight >= doc.scrollHeight - 24;
    }

    var lastSectionId = sections[sections.length - 1].getAttribute('data-section');

    navLinks.forEach(function (link) {
      link.addEventListener('click', function () {
        setActive(link.getAttribute('data-nav-target'));
      });
    });

    if (!('IntersectionObserver' in window)) return;

    var visibleRatios = {};

    function pickActiveSection() {
      if (isAtBottom() && lastSectionId) {
        setActive(lastSectionId);
        return;
      }

      if (window.scrollY < 48) {
        setActive('sobre');
        return;
      }

      var bestId = null;
      var bestRatio = 0;

      sections.forEach(function (section) {
        if (section.hidden) return;
        var id = section.getAttribute('data-section');
        var ratio = visibleRatios[id] || 0;
        if (ratio > bestRatio) {
          bestRatio = ratio;
          bestId = id;
        }
      });

      if (bestId) {
        setActive(bestId);
      }
    }

    var observer = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          var id = entry.target.getAttribute('data-section');
          if (!id) return;
          visibleRatios[id] = entry.isIntersecting ? entry.intersectionRatio : 0;
        });

        pickActiveSection();
      },
      {
        rootMargin: '-12% 0px -30% 0px',
        threshold: [0.05, 0.25, 0.5, 0.75]
      }
    );

    sections.forEach(function (section) {
      observer.observe(section);
    });

    var scrollTicking = false;
    window.addEventListener(
      'scroll',
      function () {
        if (scrollTicking) return;
        scrollTicking = true;
        window.requestAnimationFrame(function () {
          pickActiveSection();
          scrollTicking = false;
        });
      },
      { passive: true }
    );
  }

  function initRevPulse() {
    var triggers = document.querySelectorAll('[data-rev-trigger]');
    var toast = document.getElementById('rose-toast');
    var pulseTimer = null;
    var toastTimer = null;
    var typedBuffer = '';
    var reducedMotionQuery = window.matchMedia
      ? window.matchMedia('(prefers-reduced-motion: reduce)')
      : null;

    function triggerBlueRose() {
      announce(TOAST_MESSAGE);

      if (toast) {
        toast.textContent = TOAST_MESSAGE;
        toast.classList.add('is-visible');
        if (toastTimer) {
          window.clearTimeout(toastTimer);
        }
        toastTimer = window.setTimeout(function () {
          toast.classList.remove('is-visible');
        }, 2400);
      }

      if (reducedMotionQuery && reducedMotionQuery.matches) {
        return;
      }

      document.body.classList.remove('is-rose-pulse');
      void document.body.offsetWidth;
      document.body.classList.add('is-rose-pulse');

      if (pulseTimer) {
        window.clearTimeout(pulseTimer);
      }
      pulseTimer = window.setTimeout(function () {
        document.body.classList.remove('is-rose-pulse');
      }, 900);
    }

    triggers.forEach(function (trigger) {
      trigger.addEventListener('click', triggerBlueRose);
    });

    document.addEventListener('keydown', function (event) {
      if (event.ctrlKey || event.metaKey || event.altKey) return;
      var target = event.target;
      if (target) {
        var tag = (target.tagName || '').toLowerCase();
        if (tag === 'input' || tag === 'textarea' || tag === 'select' || target.isContentEditable) {
          return;
        }
      }

      if (!event.key || event.key.length !== 1) return;
      typedBuffer = (typedBuffer + event.key.toLowerCase()).slice(-3);
      if (typedBuffer === 'ado') {
        typedBuffer = '';
        triggerBlueRose();
      }
    });
  }

  function init() {
    initLangToggle();
    initMediaSlots();
    initCopyEmail();
    initPrintDossier();
    initProjectFilters();
    initCncTabs();
    initLightbox();
    initScrollSpy();
    initRevPulse();
    console.log('%cBLUE ROSE // HIBANA · REV 10.24 — eng-jomanoel.github.io', 'color:#3b82f6;font-family:monospace;font-size:11px;');
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
