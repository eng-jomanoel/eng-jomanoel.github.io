/* ==========================================================================
   Interface da Gaveta de Dados (Rolador + Histórico em Tempo Real)
   ========================================================================== */
(function (root) {
  'use strict';

  var DND = root.DND = root.DND || {};
  var utils = DND.utils;
  var dice = DND.dice;
  var stateMod = DND.state;

  var CHAT_LAST_READ_KEY = 'dnd55_chat_last_read_v1';

  var uiState = {
    isOpen: false,
    subTab: 'dice', // 'dice' | 'chat'
    unreadChat: 0,
    lastReadChatTs: 0,
    firstUnreadTs: 0,
    modValue: 0,
    mode: 'normal', // 'normal' | 'adv' | 'dis'
    secret: false,
    customFormula: '1d20',
    chatTarget: 'all',
    chatDraft: ''
  };

  function getLatestChatTs() {
    var log = stateMod.data.chatLog || [];
    var maxTs = 0;
    for (var i = 0; i < log.length; i++) {
      if (log[i] && log[i].ts > maxTs) {
        maxTs = log[i].ts;
      }
    }
    return maxTs;
  }

  function updateToggleBtnBadge() {
    var btn = document.getElementById('btn-dice-toggle');
    if (!btn) return;
    if (uiState.unreadChat > 0 && (!uiState.isOpen || uiState.subTab !== 'chat')) {
      btn.classList.add('has-chat-unread');
      btn.innerHTML = '<span>&#128172;</span> <span class="btn-label-hide-sm">Chat</span> <span class="badge badge-danger">' + uiState.unreadChat + '</span>';
    } else {
      btn.classList.remove('has-chat-unread');
      btn.innerHTML = '<span>&#127922;</span> <span class="btn-label-hide-sm">Dados</span>';
    }
  }

  function markChatRead() {
    var nowTs = Math.max(Date.now(), getLatestChatTs());
    uiState.unreadChat = 0;
    uiState.lastReadChatTs = nowTs;
    utils.lsSet(CHAT_LAST_READ_KEY, String(nowTs));
    updateToggleBtnBadge();
  }

  function showChatNotification(msgObj, extraCount) {
    if (typeof document === 'undefined') return;
    var rootEl = document.getElementById('toast-root');
    if (!rootEl) return;

    var existing = rootEl.querySelectorAll('.chat-notif-toast');
    for (var i = 0; i < existing.length; i++) {
      if (existing[i].parentNode) existing[i].parentNode.removeChild(existing[i]);
    }

    var el = document.createElement('div');
    el.className = 'toast-msg chat-notif-toast';
    el.setAttribute('role', 'button');
    el.setAttribute('tabindex', '0');

    if (extraCount && extraCount > 0) {
      el.innerHTML = '&#128172; ' + extraCount + (extraCount === 1 ? ' mensagem anterior carregada no chat' : ' mensagens anteriores carregadas no chat') + ' <span class="chat-notif-hint">&mdash; tocar para ver</span>';
    } else if (msgObj) {
      var isWhisper = msgObj.target && msgObj.target !== 'all';
      var rawText = String(msgObj.text || '');
      var preview = rawText.length > 64 ? rawText.slice(0, 64) + '...' : rawText;
      var sender = utils.escapeHtml(msgObj.senderName || 'Mesa');
      el.innerHTML = (isWhisper ? '&#128274; Sussurro de ' : '&#128172; ') + '<strong>' + sender + '</strong>: ' + utils.escapeHtml(preview) + ' <span class="chat-notif-hint">&bull; Abrir</span>';
    } else {
      return;
    }

    var timer = setTimeout(function () {
      if (el.parentNode) el.parentNode.removeChild(el);
    }, 5500);

    function handleActivate() {
      clearTimeout(timer);
      if (el.parentNode) el.parentNode.removeChild(el);
      openChat();
    }

    el.addEventListener('click', handleActivate);
    el.addEventListener('keydown', function (ev) {
      if (ev && (ev.key === 'Enter' || ev.key === ' ' || ev.keyCode === 13 || ev.keyCode === 32)) {
        ev.preventDefault();
        handleActivate();
      }
    });

    rootEl.appendChild(el);
  }

  function isDrawerInputFocused() {
    var active = document.activeElement;
    if (!active) return false;
    return active.id === 'chat-message-input' || active.id === 'dice-formula-input';
  }

  function openChat() {
    uiState.subTab = 'chat';
    uiState.isOpen = true;
    var drawer = document.getElementById('dice-drawer');
    var btn = document.getElementById('btn-dice-toggle');
    if (drawer) drawer.classList.remove('is-closed');
    if (btn) btn.classList.add('is-active');
    markChatRead();
    render();
    var feed = document.getElementById('chat-feed');
    if (feed) feed.scrollTop = feed.scrollHeight;
  }

  function toggleDrawer(forceOpen) {
    var wasOpen = uiState.isOpen;
    uiState.isOpen = forceOpen !== undefined ? Boolean(forceOpen) : !uiState.isOpen;
    if (!wasOpen && uiState.isOpen && uiState.unreadChat > 0) {
      uiState.subTab = 'chat';
    }
    var drawer = document.getElementById('dice-drawer');
    var btn = document.getElementById('btn-dice-toggle');
    if (drawer) {
      if (uiState.isOpen) {
        drawer.classList.remove('is-closed');
      } else {
        drawer.classList.add('is-closed');
      }
    }
    if (btn) {
      if (uiState.isOpen) {
        btn.classList.add('is-active');
      } else {
        btn.classList.remove('is-active');
      }
    }
    if (uiState.isOpen) {
      if (uiState.subTab === 'chat') {
        markChatRead();
      }
      render();
    } else {
      uiState.firstUnreadTs = 0;
    }
    updateToggleBtnBadge();
  }

  function executeRoll(formula, label, rollerName, overrideMode) {
    var mode = overrideMode || uiState.mode;
    var isDm = stateMod.data.settings.role === 'dm';
    var isSecret = isDm && uiState.secret;
    var roller = rollerName || stateMod.data.settings.displayName || (isDm ? 'Mestre' : 'Jogador');

    var res = dice.rollFormula(formula, {
      mode: mode,
      label: label || formula,
      roller: roller,
      secret: isSecret
    });

    if (res.error) {
      utils.showToast(res.error);
      return null;
    }

    stateMod.addDiceRoll(res);
    if (DND.sound) {
      DND.sound.playAuto(res.isCrit ? 'crit' : (res.isFumble ? 'alert' : 'dice'));
    }
    if (!res.secret && DND.sync) {
      DND.sync.publishDiceRoll(res);
    }
    if (!uiState.isOpen) {
      utils.showToast(res.roller + ' (' + res.label + '): ' + res.total);
    }
    return res;
  }

  function quickRoll(formula, label, rollerName, mode) {
    return executeRoll(formula, label, rollerName, mode || uiState.mode);
  }

  function formatRollDetail(rollObj) {
    if (!rollObj.rolls || rollObj.rolls.length === 0) return '';
    var parts = [];
    for (var i = 0; i < rollObj.rolls.length; i++) {
      var r = rollObj.rolls[i];
      var prefix = r.sign < 0 ? '-' : (i > 0 ? '+' : '');
      parts.push(prefix + r.expr + '[' + r.values.join(', ') + ']');
    }
    return parts.join(' ');
  }

  function resolveTargetLabel(targetKey) {
    if (!targetKey || targetKey === 'all') return 'Todos';
    if (targetKey === 'dm') return 'Mestre';
    var ch = stateMod.getCharacterById(targetKey);
    return ch ? ch.name : 'Jogador';
  }

  function renderChatFeedItemsHtml() {
    var log = stateMod.data.chatLog || [];
    if (log.length === 0) {
      return '<p class="muted" style="text-align:center; padding:18px 0;">Nenhuma mensagem ainda. Use o chat público ou envie um &#128274; sussurro privado.</p>';
    }
    var out = '';
    var dividerInserted = false;
    for (var i = 0; i < log.length; i++) {
      var m = log[i];
      if (!dividerInserted && uiState.firstUnreadTs > 0 && (m.ts || 0) >= uiState.firstUnreadTs) {
        out += '<div class="chat-unread-divider">Novas mensagens</div>';
        dividerInserted = true;
      }
      var isWhisper = m.target && m.target !== 'all';
      var tgtLabel = m.targetName || resolveTargetLabel(m.target);
      out += '' +
        '<div class="chat-msg' + (isWhisper ? ' is-whisper' : '') + (m.senderRole === 'dm' ? ' is-dm-msg' : '') + '">' +
          '<div class="row-between">' +
            '<strong>' + utils.escapeHtml(m.senderName || 'Mesa') + (m.senderRole === 'dm' ? ' <span class="badge badge-gold">Mestre</span>' : '') + '</strong>' +
            '<span class="roll-meta">' + utils.escapeHtml(utils.formatTime(m.ts)) + '</span>' +
          '</div>' +
          (isWhisper ? '<div class="chat-whisper-tag">&#128274; Sussurro para ' + utils.escapeHtml(tgtLabel) + '</div>' : '') +
          '<div class="chat-msg-body">' + utils.escapeHtml(m.text) + '</div>' +
        '</div>';
    }
    return out;
  }

  function renderDiceFeedItemsHtml() {
    var log = stateMod.data.diceLog || [];
    if (log.length === 0) {
      return '<p class="muted" style="text-align:center; padding:16px 0;">Nenhuma rolagem ainda. Clique em qualquer dado, atributo, perícia ou ataque!</p>';
    }
    var out = '';
    for (var i = 0; i < log.length; i++) {
      var r = log[i];
      var cls = 'roll-item';
      if (r.isCrit) cls += ' is-crit';
      else if (r.isFumble) cls += ' is-fumble';

      var badges = '';
      if (r.isCrit) badges += '<span class="badge badge-heal">CRÍTICO!</span> ';
      if (r.isFumble) badges += '<span class="badge badge-danger">FALHA 1</span> ';
      if (r.secret) badges += '<span class="badge badge-gold">SECRETO</span> ';

      var detail = formatRollDetail(r);
      var metaLine = utils.escapeHtml(r.formula) + (detail ? (' &rarr; ' + utils.escapeHtml(detail)) : '');
      var totalStr = r.total !== undefined && r.total !== null ? String(r.total) : '';

      out += '' +
        '<div class="' + cls + '">' +
          '<div class="row-between">' +
            '<strong>' + utils.escapeHtml(r.roller) + '</strong>' +
            '<span class="roll-meta">' + utils.escapeHtml(utils.formatTime(r.ts)) + '</span>' +
          '</div>' +
          '<div class="row-between" style="margin-top:2px;">' +
            '<div>' +
              '<div>' + utils.escapeHtml(r.label) + '</div>' +
              '<div class="roll-meta">' + metaLine + '</div>' +
              (badges ? '<div style="margin-top:3px;">' + badges + '</div>' : '') +
            '</div>' +
            '<div class="roll-total">' + utils.escapeHtml(totalStr) + '</div>' +
          '</div>' +
        '</div>';
    }
    return out;
  }

  function renderChatTabHtml(isDm) {
    var chars = stateMod.data.characters || [];

    var html = '<div class="row-between" style="margin-bottom:6px;">' +
      '<span class="muted">Chat da Mesa &amp; Sussurros</span>' +
      '<button type="button" class="btn btn-xs btn-ghost" data-dice-action="clear-chat">Limpar</button>' +
    '</div>';

    html += '<div id="chat-feed" class="dice-feed chat-feed">' + renderChatFeedItemsHtml() + '</div>';

    html += '<form id="chat-send-form" class="chat-form">' +
      '<select id="chat-target-select" style="width:100%; margin-bottom:6px;">' +
        '<option value="all"' + (uiState.chatTarget === 'all' ? ' selected' : '') + '>&#128172; Todos na mesa (Público)</option>';
    if (!isDm) {
      html += '<option value="dm"' + (uiState.chatTarget === 'dm' ? ' selected' : '') + '>&#128274; Sussurro para o Mestre</option>';
    }
    for (var c = 0; c < chars.length; c++) {
      var ch = chars[c];
      html += '<option value="' + utils.escapeHtml(ch.id) + '"' + (uiState.chatTarget === ch.id ? ' selected' : '') + '>&#128274; Sussurro: ' + utils.escapeHtml(ch.name) + '</option>';
    }
    html += '</select>' +
      '<div class="row-wrap">' +
        '<input id="chat-message-input" type="text" value="' + utils.escapeHtml(uiState.chatDraft) + '" placeholder="Mensagem ou sussurro..." style="flex:1 1 150px; min-width:120px;">' +
        '<button type="submit" class="btn btn-sm btn-primary">Enviar</button>' +
      '</div>' +
    '</form>';
    return html;
  }

  function render() {
    var drawer = document.getElementById('dice-drawer');
    if (!drawer) return;

    var isDm = stateMod.data.settings.role === 'dm';
    var modLabel = utils.formatMod(uiState.modValue);
    var unreadBadge = uiState.unreadChat > 0 && uiState.subTab !== 'chat'
      ? ' <span class="badge badge-danger">' + uiState.unreadChat + '</span>'
      : '';

    var html = '' +
      '<div class="card-header">' +
        '<div class="row-wrap">' +
          '<button type="button" class="btn btn-xs ' + (uiState.subTab === 'dice' ? 'btn-primary' : 'btn-ghost') + '" data-dice-subtab="dice">&#127922; Dados</button>' +
          '<button type="button" class="btn btn-xs ' + (uiState.subTab === 'chat' ? 'btn-primary' : 'btn-ghost') + '" data-dice-subtab="chat">&#128172; Chat' + unreadBadge + '</button>' +
        '</div>' +
        '<button type="button" class="btn btn-xs btn-ghost" data-dice-action="close">Fechar</button>' +
      '</div>';

    if (uiState.subTab === 'chat') {
      html += renderChatTabHtml(isDm);
      drawer.innerHTML = html;

      var feed = document.getElementById('chat-feed');
      if (feed) feed.scrollTop = feed.scrollHeight;

      var targetSel = document.getElementById('chat-target-select');
      if (targetSel) {
        targetSel.addEventListener('change', function () {
          uiState.chatTarget = targetSel.value || 'all';
        });
      }
      var chatInput = document.getElementById('chat-message-input');
      if (chatInput) {
        chatInput.addEventListener('input', function () {
          uiState.chatDraft = chatInput.value;
        });
      }
      var chatForm = document.getElementById('chat-send-form');
      if (chatForm) {
        chatForm.addEventListener('submit', function (ev) {
          ev.preventDefault();
          var inp = document.getElementById('chat-message-input');
          var sel = document.getElementById('chat-target-select');
          var txt = inp ? String(inp.value || '').trim() : '';
          if (!txt) return;
          var target = sel ? sel.value : (uiState.chatTarget || 'all');
          uiState.chatTarget = target;
          var senderName = stateMod.data.settings.displayName || (isDm ? 'Mestre' : 'Jogador');
          var chatObj = {
            id: utils.uid('chat'),
            ts: Date.now(),
            senderId: '',
            senderName: senderName,
            senderRole: stateMod.data.settings.role,
            target: target,
            targetName: resolveTargetLabel(target),
            text: txt
          };
          uiState.chatDraft = '';
          stateMod.addChatMessage(chatObj);
          if (DND.sync && DND.sync.publishChatMessage) {
            DND.sync.publishChatMessage(chatObj);
          }
          render();
          var nextInp = document.getElementById('chat-message-input');
          if (nextInp) nextInp.focus();
        });
      }
      return;
    }

    html += '' +
      '<div class="dice-grid">' +
        '<button type="button" class="die-btn" data-die="4">d4</button>' +
        '<button type="button" class="die-btn" data-die="6">d6</button>' +
        '<button type="button" class="die-btn" data-die="8">d8</button>' +
        '<button type="button" class="die-btn" data-die="10">d10</button>' +
        '<button type="button" class="die-btn" data-die="12">d12</button>' +
        '<button type="button" class="die-btn" data-die="20">d20</button>' +
        '<button type="button" class="die-btn" data-die="100">d100</button>' +
        '<button type="button" class="die-btn" data-dice-action="clear-mod" title="Toque para zerar modificador">Mod ' + utils.escapeHtml(modLabel) + '</button>' +
      '</div>' +
      '<div class="row-wrap" style="margin-bottom:8px;">' +
        '<button type="button" class="btn btn-xs" data-dice-action="mod-dec">-1 Mod</button>' +
        '<button type="button" class="btn btn-xs" data-dice-action="mod-inc">+1 Mod</button>' +
        '<button type="button" class="btn btn-xs btn-ghost ' + (uiState.mode === 'normal' ? 'is-active' : '') + '" data-dice-mode="normal">Normal</button>' +
        '<button type="button" class="btn btn-xs btn-ghost ' + (uiState.mode === 'adv' ? 'is-active' : '') + '" data-dice-mode="adv">Vant.</button>' +
        '<button type="button" class="btn btn-xs btn-ghost ' + (uiState.mode === 'dis' ? 'is-active' : '') + '" data-dice-mode="dis">Desv.</button>' +
      '</div>' +
      '<form id="dice-custom-form" class="row-wrap" style="margin-bottom:8px;">' +
        '<input id="dice-formula-input" type="text" value="' + utils.escapeHtml(uiState.customFormula) + '" placeholder="ex: 2d6+4" style="flex:1 1 130px; min-width:110px;">' +
        '<button type="submit" class="btn btn-sm btn-primary">Rolar</button>' +
      '</form>';

    if (isDm) {
      html += '' +
        '<div class="row-between" style="margin-bottom:8px;">' +
          '<button type="button" class="btn btn-xs btn-ghost ' + (uiState.secret ? 'is-active' : '') + '" data-dice-action="toggle-secret">' +
            (uiState.secret ? '&#128274; Rolagem Secreta (só Mestre)' : '&#128065; Rolagem Pública') +
          '</button>' +
          '<button type="button" class="btn btn-xs btn-ghost" data-dice-action="clear-log">Limpar</button>' +
        '</div>';
    } else {
      html += '' +
        '<div class="row-between" style="margin-bottom:8px;">' +
          '<span class="muted">Histórico da mesa</span>' +
          '<button type="button" class="btn btn-xs btn-ghost" data-dice-action="clear-log">Limpar</button>' +
        '</div>';
    }

    html += '<div id="dice-feed" class="dice-feed">' + renderDiceFeedItemsHtml() + '</div>';

    drawer.innerHTML = html;

    var formulaInp = document.getElementById('dice-formula-input');
    if (formulaInp) {
      formulaInp.addEventListener('input', function () {
        uiState.customFormula = formulaInp.value;
      });
    }

    var form = document.getElementById('dice-custom-form');
    if (form) {
      form.addEventListener('submit', function (ev) {
        ev.preventDefault();
        var input = document.getElementById('dice-formula-input');
        if (input) {
          uiState.customFormula = input.value;
          executeRoll(input.value, input.value);
        }
      });
    }
  }

  function bindEvents() {
    var savedReadTs = parseInt(utils.lsGet(CHAT_LAST_READ_KEY, '0'), 10);
    uiState.lastReadChatTs = isNaN(savedReadTs) ? 0 : savedReadTs;
    var initLog = stateMod.data.chatLog || [];
    var initUnread = 0;
    var initFirstTs = 0;
    for (var ci = 0; ci < initLog.length; ci++) {
      var cm = initLog[ci];
      if (cm && (cm.ts || 0) > uiState.lastReadChatTs) {
        initUnread += 1;
        if (!initFirstTs || (cm.ts || 0) < initFirstTs) {
          initFirstTs = cm.ts || 0;
        }
      }
    }
    uiState.unreadChat = initUnread;
    uiState.firstUnreadTs = initFirstTs;
    updateToggleBtnBadge();

    var drawer = document.getElementById('dice-drawer');
    if (!drawer) return;

    drawer.addEventListener('click', function (ev) {
      var target = ev.target;
      while (target && target !== drawer && !target.getAttribute('data-die') && !target.getAttribute('data-dice-action') && !target.getAttribute('data-dice-mode') && !target.getAttribute('data-dice-subtab')) {
        target = target.parentNode;
      }
      if (!target || target === drawer) return;

      var subtab = target.getAttribute('data-dice-subtab');
      if (subtab) {
        uiState.subTab = subtab;
        if (subtab === 'chat') {
          markChatRead();
        } else {
          uiState.firstUnreadTs = 0;
          updateToggleBtnBadge();
        }
        render();
        return;
      }

      var dieSides = target.getAttribute('data-die');
      if (dieSides) {
        var modStr = uiState.modValue === 0 ? '' : (uiState.modValue > 0 ? '+' + uiState.modValue : String(uiState.modValue));
        executeRoll('1d' + dieSides + modStr, '1d' + dieSides + modStr);
        return;
      }

      var mode = target.getAttribute('data-dice-mode');
      if (mode) {
        uiState.mode = mode;
        render();
        return;
      }

      var action = target.getAttribute('data-dice-action');
      if (action === 'close') {
        toggleDrawer(false);
      } else if (action === 'mod-inc') {
        uiState.modValue += 1;
        render();
      } else if (action === 'mod-dec') {
        uiState.modValue -= 1;
        render();
      } else if (action === 'clear-mod') {
        uiState.modValue = 0;
        render();
      } else if (action === 'toggle-secret') {
        uiState.secret = !uiState.secret;
        render();
      } else if (action === 'clear-log') {
        stateMod.data.diceLog = [];
        stateMod.save();
        render();
      } else if (action === 'clear-chat') {
        stateMod.data.chatLog = [];
        uiState.firstUnreadTs = 0;
        markChatRead();
        stateMod.save();
        render();
      }
    });

    stateMod.on('dice', function () {
      if (uiState.isOpen && uiState.subTab === 'dice') {
        if (isDrawerInputFocused()) {
          var dFeed = document.getElementById('dice-feed');
          if (dFeed) dFeed.innerHTML = renderDiceFeedItemsHtml();
        } else {
          render();
        }
      }
    });

    stateMod.on('chat', function (msgObj) {
      if (msgObj && msgObj.isRemote) {
        if (!uiState.isOpen || uiState.subTab !== 'chat') {
          var msgTs = msgObj.ts || Date.now();
          if (!uiState.firstUnreadTs || msgTs < uiState.firstUnreadTs) {
            uiState.firstUnreadTs = msgTs;
          }
          uiState.unreadChat += 1;
          updateToggleBtnBadge();
          if (uiState.isOpen && !isDrawerInputFocused()) {
            render();
          }
          if (DND.sound) {
            DND.sound.playAuto('chat');
          }
          showChatNotification(msgObj, 0);
        } else {
          markChatRead();
          var cFeed = document.getElementById('chat-feed');
          if (cFeed) {
            cFeed.innerHTML = renderChatFeedItemsHtml();
            cFeed.scrollTop = cFeed.scrollHeight;
          } else {
            render();
          }
        }
      } else {
        uiState.firstUnreadTs = 0;
        markChatRead();
      }
    });

    stateMod.on('chat_history', function (info) {
      var count = info && info.count ? info.count : 0;
      if (count <= 0) return;
      if (!uiState.isOpen || uiState.subTab !== 'chat') {
        var log = stateMod.data.chatLog || [];
        var earliestUnread = uiState.firstUnreadTs;
        for (var i = 0; i < log.length; i++) {
          var m = log[i];
          if (m && (m.ts || 0) > uiState.lastReadChatTs) {
            if (!earliestUnread || m.ts < earliestUnread) {
              earliestUnread = m.ts;
            }
          }
        }
        if (!earliestUnread && info.latest && info.latest.ts) {
          earliestUnread = info.latest.ts;
        }
        uiState.firstUnreadTs = earliestUnread;
        uiState.unreadChat += count;
        updateToggleBtnBadge();
        if (uiState.isOpen && !isDrawerInputFocused()) {
          render();
        }
        if (DND.sound) {
          DND.sound.playAuto('chat');
        }
        showChatNotification(info.latest || null, count);
      } else {
        markChatRead();
        if (isDrawerInputFocused()) {
          var hFeed = document.getElementById('chat-feed');
          if (hFeed) {
            hFeed.innerHTML = renderChatFeedItemsHtml();
            hFeed.scrollTop = hFeed.scrollHeight;
          }
        } else {
          render();
        }
      }
    });

    stateMod.on('change', function () {
      if (uiState.isOpen && !isDrawerInputFocused()) {
        render();
      }
    });
  }

  DND.uiDice = {
    bindEvents: bindEvents,
    toggleDrawer: toggleDrawer,
    openChat: openChat,
    quickRoll: quickRoll
  };
})(typeof window !== 'undefined' ? window : global);
