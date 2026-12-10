/* ==========================================================================
   Modal de Mesa de Som & Ambiência (Web Audio)
   ========================================================================== */
(function (root) {
  'use strict';

  var DND = root.DND = root.DND || {};
  var sound = DND.sound;

  var isOpen = false;

  function open() {
    isOpen = true;
    render();
  }

  function close() {
    isOpen = false;
    render();
  }

  function render() {
    var rootEl = document.getElementById('extra-modal-root');
    if (!rootEl) return;
    if (!isOpen) {
      if (rootEl.getAttribute('data-owner') === 'sound') {
        rootEl.innerHTML = '';
        rootEl.setAttribute('data-owner', '');
      }
      return;
    }

    rootEl.setAttribute('data-owner', 'sound');
    var autoOn = sound.isSoundEnabled();
    var volPct = Math.round(sound.getVolume() * 100);

    var sfxList = [
      ['dice', '🎲 Dados'],
      ['sword', '⚔️ Espada'],
      ['fire', '🔥 Fogo / Explosão'],
      ['heal', '✨ Cura / Magia'],
      ['crit', '🏆 Crítico!'],
      ['turn', '🔔 Virar Turno'],
      ['alert', '⚠️ Alerta / Armadilha']
    ];
    var sfxHtml = '';
    for (var i = 0; i < sfxList.length; i++) {
      sfxHtml += '<button type="button" class="btn btn-sm" data-sfx-play="' + sfxList[i][0] + '">' + sfxList[i][1] + '</button>';
    }

    var ambList = [
      ['rain', '🌧️ Chuva'],
      ['fire', '🔥 Fogueira'],
      ['dungeon', '🌬️ Masmorra']
    ];
    var ambHtml = '';
    for (var j = 0; j < ambList.length; j++) {
      var active = sound.isAmbientActive(ambList[j][0]);
      ambHtml += '<button type="button" class="btn btn-sm btn-ghost ' + (active ? 'is-active' : '') + '" data-amb-toggle="' + ambList[j][0] + '">' + ambList[j][1] + '</button>';
    }

    rootEl.innerHTML = '' +
      '<div class="modal-backdrop" id="extra-modal-backdrop">' +
        '<div class="modal-box" role="dialog" aria-modal="true" aria-label="Mesa de Som">' +
          '<div class="modal-header">' +
            '<h3 class="card-title">&#128266; Mesa de Som &amp; Ambiência</h3>' +
            '<button type="button" class="btn btn-xs btn-ghost" data-snd-close="1">&#10005;</button>' +
          '</div>' +

          '<div class="row-between" style="margin-bottom:10px;">' +
            '<button type="button" class="btn btn-sm btn-ghost ' + (autoOn ? 'is-active' : '') + '" data-snd-auto="1">' +
              (autoOn ? '&#128266; Sons Automáticos: LIGADO' : '&#128263; Sons Automáticos: DESLIGADO') +
            '</button>' +
            '<span id="snd-vol-badge" class="badge">Vol: ' + volPct + '%</span>' +
          '</div>' +

          '<div class="field-group">' +
            '<label class="field-label">Volume Geral</label>' +
            '<input id="snd-volume-slider" type="range" min="0" max="100" value="' + volPct + '">' +
          '</div>' +

          '<div class="field-group">' +
            '<span class="field-label">Efeitos Sonoros (1 Toque)</span>' +
            '<div class="row-wrap">' + sfxHtml + '</div>' +
          '</div>' +

          '<div class="field-group">' +
            '<div class="row-between" style="margin-bottom:4px;">' +
              '<span class="field-label" style="margin:0;">Ambiência Contínua</span>' +
              '<button type="button" class="btn btn-xs btn-danger" data-amb-stop-all="1">Silenciar Tudo</button>' +
            '</div>' +
            '<div class="row-wrap">' + ambHtml + '</div>' +
          '</div>' +
          '<p class="muted" style="font-size:12px;">Áudio gerado em tempo real no navegador (zero downloads de MP3).</p>' +
        '</div>' +
      '</div>';
  }

  function bindEvents() {
    var rootEl = document.getElementById('extra-modal-root');
    if (!rootEl) return;

    rootEl.addEventListener('click', function (ev) {
      if (rootEl.getAttribute('data-owner') !== 'sound') return;
      if (ev.target && ev.target.id === 'extra-modal-backdrop') {
        close();
        return;
      }
      var t = ev.target;
      while (t && t !== rootEl && t.tagName !== 'BUTTON') {
        t = t.parentNode;
      }
      if (!t || t.tagName !== 'BUTTON') return;

      if (t.getAttribute('data-snd-close')) {
        close();
        return;
      }
      if (t.getAttribute('data-snd-auto')) {
        sound.setSoundEnabled(!sound.isSoundEnabled());
        if (sound.isSoundEnabled()) sound.playSfx('turn');
        render();
        return;
      }
      var sfx = t.getAttribute('data-sfx-play');
      if (sfx) {
        sound.playSfx(sfx);
        return;
      }
      var amb = t.getAttribute('data-amb-toggle');
      if (amb) {
        sound.toggleAmbient(amb);
        render();
        return;
      }
      if (t.getAttribute('data-amb-stop-all')) {
        sound.stopAllAmbients();
        render();
      }
    });

    rootEl.addEventListener('input', function (ev) {
      if (rootEl.getAttribute('data-owner') !== 'sound') return;
      if (ev.target && ev.target.id === 'snd-volume-slider') {
        var pct = parseInt(ev.target.value, 10);
        if (isNaN(pct)) pct = 0;
        sound.setVolume(pct / 100);
        var badge = document.getElementById('snd-vol-badge');
        if (badge) badge.textContent = 'Vol: ' + pct + '%';
      }
    });
  }

  DND.uiSound = {
    open: open,
    close: close,
    bindEvents: bindEvents
  };
})(typeof window !== 'undefined' ? window : global);
