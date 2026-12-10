/* ==========================================================================
   Inicialização do App, Navegação por Abas, Tema & Modal da Sala Online
   ========================================================================== */
(function (root) {
  'use strict';

  var DND = root.DND = root.DND || {};
  var utils = DND.utils;
  var stateMod = DND.state;
  var sync = DND.sync;

  var roomModalOpen = false;
  var pendingInviteCode = '';
  var _initialized = false;
  var debouncedSaveDisplayName = utils.debounce(function () {
    stateMod.save();
  }, 300);

  function getQueryParam(name) {
    var search = window.location.search || '';
    if (!search) return '';
    var re = new RegExp('[?&]' + name + '=([^&#]*)', 'i');
    var m = re.exec(search);
    if (!m) return '';
    var rawVal = m[1].replace(/\+/g, ' ');
    try {
      return decodeURIComponent(rawVal);
    } catch (e) {
      return rawVal;
    }
  }

  function applyTheme(theme) {
    var t = theme === 'light' ? 'light' : 'dark';
    document.documentElement.setAttribute('data-theme', t);
    var icon = document.getElementById('theme-icon');
    if (icon) {
      icon.innerHTML = t === 'dark' ? '&#9728;' : '&#127769;';
    }
    var metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) {
      metaTheme.setAttribute('content', t === 'dark' ? '#1E1B18' : '#F4ECD8');
    }
  }

  function toggleTheme() {
    var next = stateMod.data.settings.theme === 'dark' ? 'light' : 'dark';
    stateMod.data.settings.theme = next;
    stateMod.save();
    applyTheme(next);
  }

  function renderTabs() {
    var bar = document.getElementById('tab-bar');
    if (!bar) return;

    var settings = stateMod.data.settings;
    var chars = stateMod.data.characters || [];
    var html = '';

    if (settings.role === 'dm') {
      var dmActive = settings.activeTab === 'dm' ? ' is-active' : '';
      html += '<button type="button" class="tab-btn tab-btn-dm' + dmActive + '" data-tab-id="dm">&#128737; Mestre</button>';
    }

    var mapActive = settings.activeTab === 'map' ? ' is-active' : '';
    html += '<button type="button" class="tab-btn' + mapActive + '" data-tab-id="map">&#128506; Mapa</button>';

    var activeCombatCharId = '';
    var combat = stateMod.data.combat;
    if (combat && Array.isArray(combat.entries) && combat.entries.length > 0 && combat.activeIndex >= 0 && combat.activeIndex < combat.entries.length) {
      var curTurn = combat.entries[combat.activeIndex];
      if (curTurn && curTurn.charId) activeCombatCharId = curTurn.charId;
    }

    for (var i = 0; i < chars.length; i++) {
      var ch = chars[i];
      var isAct = settings.activeTab === ch.id ? ' is-active' : '';
      var isTurn = activeCombatCharId === ch.id;
      html += '' +
        '<button type="button" class="tab-btn' + isAct + '" data-tab-id="' + utils.escapeHtml(ch.id) + '">' +
          (isTurn ? '<span class="tab-turn-dot" title="Turno ativo no combate">&#9876;</span>' : '') +
          '<span id="tab-name-' + utils.escapeHtml(ch.id) + '">' + utils.escapeHtml(ch.name || 'Personagem') + '</span>' +
          '<span id="tab-hp-' + utils.escapeHtml(ch.id) + '" class="tab-hp-mini">' + ch.hp + '/' + ch.hpMax + '</span>' +
        '</button>';
    }

    html += '<button type="button" class="tab-btn tab-btn-add" data-tab-add="1">+ Personagem</button>';
    bar.innerHTML = html;
  }

  function renderMainView(skipIfFocused) {
    if (skipIfFocused) {
      var main = document.getElementById('app-main');
      var act = document.activeElement;
      if (main && act && main.contains(act) && (act.tagName === 'INPUT' || act.tagName === 'TEXTAREA' || act.tagName === 'SELECT')) {
        return; // não interrompe digitação no iPad/celular
      }
      if (stateMod.data.settings.activeTab === 'map' && DND.uiMap && DND.uiMap.isInteracting && DND.uiMap.isInteracting()) {
        return; // não interrompe arraste ou desenho ativo no mapa
      }
    }

    if (stateMod.data.settings.activeTab === 'dm' && stateMod.data.settings.role === 'dm') {
      DND.uiDm.render();
    } else if (stateMod.data.settings.activeTab === 'map') {
      if (DND.uiMap) DND.uiMap.render();
    } else {
      DND.uiSheet.render();
    }
  }

  function updateRoomStatusPill() {
    var btn = document.getElementById('btn-room-sync');
    var label = document.getElementById('room-status-label');
    if (!btn || !label) return;

    var info = sync.getStatusInfo();
    btn.className = 'pill-btn status-' + info.status;

    if (info.status === 'connected') {
      var count = info.peers.length + 1;
      label.textContent = info.roomCode + ' (' + count + ')';
    } else if (info.status === 'connecting') {
      label.textContent = 'Conectando...';
    } else if (info.status === 'reconnecting') {
      label.textContent = 'Reconectando...';
    } else {
      label.textContent = info.roomCode ? (info.roomCode + ' (Desconectado)') : 'Sala Online';
    }

    if (roomModalOpen) {
      var act = document.activeElement;
      var isTypingInRoomModal = act && (act.id === 'modal-display-name' || act.id === 'modal-join-code');
      if (!isTypingInRoomModal) {
        renderRoomModal();
      }
    }
  }

  function buildInviteLink(code) {
    var base = window.location.href.split('?')[0].split('#')[0];
    return base + '?sala=' + encodeURIComponent(code);
  }

  function renderRoomModal() {
    var rootEl = document.getElementById('modal-root');
    if (!rootEl) return;

    if (!roomModalOpen) {
      rootEl.innerHTML = '';
      return;
    }

    var info = sync.getStatusInfo();
    var settings = stateMod.data.settings;
    var brokers = DND.MqttLite.DEFAULT_BROKERS;
    var brokerOpts = '';
    for (var b = 0; b < brokers.length; b++) {
      var sel = b === (settings.brokerIndex || 0) ? ' selected' : '';
      brokerOpts += '<option value="' + b + '"' + sel + '>' + utils.escapeHtml(brokers[b].name) + '</option>';
    }

    var peersHtml = '';
    if (info.peers.length === 0) {
      peersHtml = '<span class="muted">Nenhum outro aparelho conectado no momento.</span>';
    } else {
      for (var p = 0; p < info.peers.length; p++) {
        var peer = info.peers[p];
        peersHtml += '<span class="badge">' + utils.escapeHtml(peer.name) + ' (' + (peer.role === 'dm' ? 'Mestre' : 'Jogador') + ')</span> ';
      }
    }

    var activeCode = info.roomCode;
    var statusText = info.status === 'connected'
      ? 'Conectado via ' + info.broker.name
      : (info.status === 'connecting' || info.status === 'reconnecting'
        ? 'Conectando em ' + info.broker.name + '...'
        : 'Desconectado (modo local)');

    var html = '' +
      '<div class="modal-backdrop" id="room-modal-backdrop">' +
        '<div class="modal-box" role="dialog" aria-modal="true" aria-label="Sala Online">' +
          '<div class="modal-header">' +
            '<h3 class="card-title">&#127760; Sala Online</h3>' +
            '<button type="button" class="btn btn-xs btn-ghost" data-modal-action="close">&#10005;</button>' +
          '</div>' +

          '<div class="field-group">' +
            '<span class="field-label">Seu Papel nesta Aba</span>' +
            '<div class="row-wrap">' +
              '<button type="button" class="btn btn-sm btn-ghost ' + (settings.role === 'dm' ? 'is-active' : '') + '" data-modal-role="dm">&#128737; Sou o Mestre</button>' +
              '<button type="button" class="btn btn-sm btn-ghost ' + (settings.role === 'player' ? 'is-active' : '') + '" data-modal-role="player">&#129497; Sou Jogador</button>' +
            '</div>' +
          '</div>' +

          '<div class="field-group">' +
            '<label class="field-label">Seu Nome na Mesa</label>' +
            '<input id="modal-display-name" type="text" value="' + utils.escapeHtml(settings.displayName) + '" placeholder="Ex: Mestre ou Nome do Jogador">' +
          '</div>';

    if (activeCode) {
      var inviteUrl = buildInviteLink(activeCode);
      html += '' +
        '<div class="card" style="background-color:var(--bg-elevated);">' +
          '<div class="row-between">' +
            '<span class="badge badge-gold">Código da Sala</span>' +
            '<span class="muted">' + utils.escapeHtml(statusText) + '</span>' +
          '</div>' +
          '<div class="room-code-display">' + utils.escapeHtml(activeCode) + '</div>' +
          '<div class="row-wrap" style="justify-content:center; margin-bottom:8px;">' +
            '<button type="button" class="btn btn-sm btn-primary" data-modal-action="copy-code">Copiar Código</button>' +
            '<button type="button" class="btn btn-sm" data-modal-action="copy-link">Copiar Link de Convite</button>' +
            (settings.role === 'dm' ? '<button type="button" class="btn btn-sm btn-heal" data-modal-action="force-sync">Reenviar Tudo</button>' : '') +
            '<button type="button" class="btn btn-sm btn-danger" data-modal-action="leave-room">Sair da Sala</button>' +
          '</div>' +
          '<div class="muted" style="font-size:12px; word-break:break-all;">Link: ' + utils.escapeHtml(inviteUrl) + '</div>' +
          '<div style="margin-top:8px;">' +
            '<span class="field-label">Outros Conectados</span>' +
            '<div>' + peersHtml + '</div>' +
          '</div>' +
        '</div>';
    } else {
      html += '' +
        '<div class="card" style="background-color:var(--bg-elevated);">' +
          '<div class="field-group">' +
            '<strong style="display:block; margin-bottom:6px;">Para o Mestre:</strong>' +
            '<button type="button" class="btn btn-primary" style="width:100%;" data-modal-action="create-room">Criar Nova Sala e Gerar Código</button>' +
          '</div>' +
          '<div style="border-top:1px solid var(--border-color); padding-top:10px; margin-top:10px;">' +
            '<strong style="display:block; margin-bottom:6px;">Para Jogadores (Entrar em uma Sala):</strong>' +
            '<div class="row-wrap">' +
              '<input id="modal-join-code" type="text" value="' + utils.escapeHtml(pendingInviteCode) + '" placeholder="Código (ex: K7M9XP)" style="flex:1 1 130px; text-transform:uppercase;">' +
              '<button type="button" class="btn btn-primary" data-modal-action="join-room">Entrar</button>' +
            '</div>' +
          '</div>' +
        '</div>';
    }

    html += '' +
          '<div class="field-group">' +
            '<label class="field-label">Servidor da Sala (caso algum esteja lento)</label>' +
            '<select id="modal-broker-select">' + brokerOpts + '</select>' +
          '</div>' +
          '<p class="muted" style="font-size:12px;">Nota: A sincronização usa servidores públicos gratuitos para conectar a mesa sem precisar de servidor próprio. Evite colocar senhas ou dados pessoais reais nas fichas.</p>' +
        '</div>' +
      '</div>';

    rootEl.innerHTML = html;
  }

  function openRoomModal() {
    roomModalOpen = true;
    renderRoomModal();
  }

  function closeRoomModal() {
    roomModalOpen = false;
    renderRoomModal();
  }

  function createBlankCharacter() {
    var ch = stateMod.createDefaultCharacter({
      name: 'Personagem ' + (stateMod.data.characters.length + 1)
    });
    stateMod.data.characters.push(ch);
    stateMod.data.settings.activeTab = ch.id;
    stateMod.save();
    sync.publishCharacterAdd(ch);
    stateMod.emit('change', { source: 'char_add' });
  }

  function addNewCharacter() {
    if (DND.uiCharWizard && DND.uiCharWizard.open) {
      DND.uiCharWizard.open();
      return;
    }
    createBlankCharacter();
  }

  function bindGlobalEvents() {
    var themeBtn = document.getElementById('btn-theme-toggle');
    if (themeBtn) {
      themeBtn.addEventListener('click', toggleTheme);
    }

    var diceBtn = document.getElementById('btn-dice-toggle');
    if (diceBtn) {
      diceBtn.addEventListener('click', function () {
        DND.uiDice.toggleDrawer();
      });
    }

    var compBtn = document.getElementById('btn-compendium');
    if (compBtn) {
      compBtn.addEventListener('click', function () {
        if (DND.uiCompendium) DND.uiCompendium.open();
      });
    }

    var refBtn = document.getElementById('btn-reference');
    if (refBtn) {
      refBtn.addEventListener('click', function () {
        if (DND.uiReference) DND.uiReference.open();
      });
    }

    var jrnBtn = document.getElementById('btn-journal');
    if (jrnBtn) {
      jrnBtn.addEventListener('click', function () {
        if (DND.uiJournal) DND.uiJournal.open();
      });
    }

    var sndBtn = document.getElementById('btn-sound');
    if (sndBtn) {
      sndBtn.addEventListener('click', function () {
        if (DND.uiSound) DND.uiSound.open();
      });
    }

    var roomBtn = document.getElementById('btn-room-sync');
    if (roomBtn) {
      roomBtn.addEventListener('click', openRoomModal);
    }

    var tabBar = document.getElementById('tab-bar');
    if (tabBar) {
      tabBar.addEventListener('click', function (ev) {
        var t = ev.target;
        while (t && t !== tabBar && !t.getAttribute('data-tab-id') && !t.getAttribute('data-tab-add')) {
          t = t.parentNode;
        }
        if (!t || t === tabBar) return;

        if (t.getAttribute('data-tab-add')) {
          addNewCharacter();
          return;
        }
        var tabId = t.getAttribute('data-tab-id');
        if (tabId) {
          stateMod.data.settings.activeTab = tabId;
          stateMod.save();
          renderTabs();
          renderMainView(false);
        }
      });
    }

    var modalRoot = document.getElementById('modal-root');
    if (modalRoot) {
      modalRoot.addEventListener('click', function (ev) {
        if (ev.target && ev.target.id === 'room-modal-backdrop') {
          closeRoomModal();
          return;
        }
        var t = ev.target;
        while (t && t !== modalRoot && !t.getAttribute('data-modal-action') && !t.getAttribute('data-modal-role')) {
          t = t.parentNode;
        }
        if (!t || t === modalRoot) return;

        var nameInput = document.getElementById('modal-display-name');
        if (nameInput && nameInput.value.trim()) {
          stateMod.data.settings.displayName = nameInput.value.trim();
          stateMod.save();
        }

        var roleChoice = t.getAttribute('data-modal-role');
        if (roleChoice) {
          stateMod.data.settings.role = roleChoice;
          if (roleChoice === 'dm') {
            stateMod.data.settings.activeTab = 'dm';
          } else if (stateMod.data.settings.activeTab === 'dm') {
            stateMod.data.settings.activeTab = stateMod.data.characters[0] ? stateMod.data.characters[0].id : '';
          }
          stateMod.save();
          if (sync.sendPresence) {
            sync.sendPresence();
          }
          renderTabs();
          renderMainView(false);
          renderRoomModal();
          return;
        }

        var action = t.getAttribute('data-modal-action');
        if (action === 'close') {
          closeRoomModal();
        } else if (action === 'create-room') {
          var code = sync.createRoom();
          utils.showToast('Sala criada: ' + code);
          renderTabs();
          renderMainView(false);
          renderRoomModal();
        } else if (action === 'join-room') {
          var codeEl = document.getElementById('modal-join-code');
          var rawCode = codeEl ? codeEl.value : '';
          var cleaned = sync.cleanRoomCode(rawCode);
          if (!cleaned) {
            utils.showToast('Digite um código de sala válido.');
            return;
          }
          pendingInviteCode = '';
          sync.joinRoom(cleaned, stateMod.data.settings.displayName);
          utils.showToast('Entrando na sala ' + cleaned + '...');
          renderTabs();
          renderMainView(false);
          renderRoomModal();
        } else if (action === 'leave-room') {
          sync.leaveRoom();
          renderRoomModal();
        } else if (action === 'force-sync') {
          sync.broadcastFullSync();
          utils.showToast('Estado da mesa reenviado!');
        } else if (action === 'copy-code') {
          utils.copyText(stateMod.data.settings.roomCode).then(function (ok) {
            utils.showToast(ok ? 'Código copiado!' : 'Copie manualmente o código.');
          });
        } else if (action === 'copy-link') {
          utils.copyText(buildInviteLink(stateMod.data.settings.roomCode)).then(function (ok) {
            utils.showToast(ok ? 'Link de convite copiado!' : 'Copie manualmente o link.');
          });
        }
      });

      modalRoot.addEventListener('change', function (ev) {
        if (ev.target && ev.target.id === 'modal-broker-select') {
          sync.switchBroker(ev.target.value);
          utils.showToast('Trocando servidor da sala...');
        }
      });

      modalRoot.addEventListener('input', function (ev) {
        if (ev.target && ev.target.id === 'modal-display-name') {
          stateMod.data.settings.displayName = ev.target.value;
          debouncedSaveDisplayName();
        }
      });
    }

    stateMod.on('change', function (info) {
      var src = info && info.source ? info.source : '';
      var isRemote = src.indexOf('remote_') === 0;
      renderTabs();
      renderMainView(isRemote);
    });

    stateMod.on('sync_status', updateRoomStatusPill);

    document.addEventListener('keydown', function (ev) {
      if (ev && (ev.key === 'Escape' || ev.keyCode === 27)) {
        if (roomModalOpen) closeRoomModal();
        if (DND.uiCompendium) DND.uiCompendium.close();
        if (DND.uiReference) DND.uiReference.close();
        if (DND.uiJournal) DND.uiJournal.close();
        if (DND.uiSound) DND.uiSound.close();
        if (DND.uiLevelUp) DND.uiLevelUp.close();
        if (DND.uiCharWizard) DND.uiCharWizard.close();
        if (DND.uiDmTools) DND.uiDmTools.closeHandoutPopup();
      }
    });
  }

  function init() {
    if (_initialized) return;
    _initialized = true;

    stateMod.load();
    applyTheme(stateMod.data.settings.theme);

    DND.uiDice.bindEvents();
    if (DND.uiCompendium) DND.uiCompendium.bindEvents();
    if (DND.uiReference) DND.uiReference.bindEvents();
    if (DND.uiJournal) DND.uiJournal.bindEvents();
    if (DND.uiSound) DND.uiSound.bindEvents();
    if (DND.uiLevelUp) DND.uiLevelUp.bindEvents();
    if (DND.uiCharWizard) DND.uiCharWizard.bindEvents();
    if (DND.uiDmTools) DND.uiDmTools.bindEvents();
    if (DND.uiMap) DND.uiMap.bindEvents();
    DND.uiSheet.bindEvents();
    DND.uiDm.bindEvents();
    bindGlobalEvents();

    renderTabs();
    renderMainView(false);
    updateRoomStatusPill();

    // Suporte a link direto ?sala=CODIGO e Modo TV (?tv=1)
    var salaParam = sync.cleanRoomCode(getQueryParam('sala'));
    var isTvMode = getQueryParam('tv') === '1';

    if (isTvMode && DND.uiMap) {
      stateMod.data.settings.activeTab = 'map';
      if (salaParam) {
        stateMod.data.settings.role = 'player';
        if (!stateMod.data.settings.displayName || stateMod.data.settings.displayName === 'Mestre') {
          stateMod.data.settings.displayName = 'TV da Mesa';
        }
        stateMod.save();
        sync.connectRoom(salaParam);
      } else if (stateMod.data.settings.roomCode) {
        sync.connectRoom(stateMod.data.settings.roomCode);
      }
      renderTabs();
      DND.uiMap.setTvMode(true);
    } else if (salaParam) {
      pendingInviteCode = salaParam;
      if (stateMod.data.settings.roomCode === salaParam) {
        sync.connectRoom(salaParam);
      } else {
        stateMod.data.settings.role = 'player';
        if (stateMod.data.settings.activeTab === 'dm') {
          stateMod.data.settings.activeTab = stateMod.data.characters[0] ? stateMod.data.characters[0].id : '';
        }
        stateMod.save();
        renderTabs();
        renderMainView(false);
        openRoomModal();
      }
    } else if (stateMod.data.settings.roomCode) {
      sync.connectRoom(stateMod.data.settings.roomCode);
    }
  }

  DND.app = {
    init: init,
    addNewCharacter: addNewCharacter,
    createBlankCharacter: createBlankCharacter,
    openRoomModal: openRoomModal
  };

  if (typeof document !== 'undefined') {
    if (document.getElementById('app-main') && document.getElementById('tab-bar')) {
      init();
    } else if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', init);
    } else {
      init();
    }
  }
})(typeof window !== 'undefined' ? window : global);
