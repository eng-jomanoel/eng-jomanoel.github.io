/* ==========================================================================
   Interface da Gaveta de Dados (Rolador + Histórico em Tempo Real)
   ========================================================================== */
(function (root) {
  'use strict';

  var DND = root.DND = root.DND || {};
  var utils = DND.utils;
  var dice = DND.dice;
  var stateMod = DND.state;

  var uiState = {
    isOpen: false,
    modValue: 0,
    mode: 'normal', // 'normal' | 'adv' | 'dis'
    secret: false,
    customFormula: '1d20'
  };

  function toggleDrawer(forceOpen) {
    uiState.isOpen = forceOpen !== undefined ? Boolean(forceOpen) : !uiState.isOpen;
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
      render();
    }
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

  function render() {
    var drawer = document.getElementById('dice-drawer');
    if (!drawer) return;

    var isDm = stateMod.data.settings.role === 'dm';
    var modLabel = utils.formatMod(uiState.modValue);

    var html = '' +
      '<div class="card-header">' +
        '<h3 class="card-title">&#127922; Dados</h3>' +
        '<button type="button" class="btn btn-xs btn-ghost" data-dice-action="close">Fechar</button>' +
      '</div>' +
      '<div class="dice-grid">' +
        '<button type="button" class="die-btn" data-die="4">d4</button>' +
        '<button type="button" class="die-btn" data-die="6">d6</button>' +
        '<button type="button" class="die-btn" data-die="8">d8</button>' +
        '<button type="button" class="die-btn" data-die="10">d10</button>' +
        '<button type="button" class="die-btn" data-die="12">d12</button>' +
        '<button type="button" class="die-btn" data-die="20">d20</button>' +
        '<button type="button" class="die-btn" data-die="100">d100</button>' +
        '<button type="button" class="die-btn" data-dice-action="clear-mod">Mod ' + utils.escapeHtml(modLabel) + '</button>' +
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
            (uiState.secret ? '&#128274; Rolagem Secreta (só DM)' : '&#128065; Rolagem Pública') +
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

    html += '<div class="dice-feed">';
    var log = stateMod.data.diceLog || [];
    if (log.length === 0) {
      html += '<p class="muted" style="text-align:center; padding:16px 0;">Nenhuma rolagem ainda. Clique em qualquer dado, atributo, perícia ou ataque!</p>';
    } else {
      for (var i = 0; i < log.length; i++) {
        var r = log[i];
        var cls = 'roll-item';
        if (r.isCrit) cls += ' is-crit';
        else if (r.isFumble) cls += ' is-fumble';

        var badges = '';
        if (r.isCrit) badges += '<span class="badge badge-heal">CRÍTICO!</span> ';
        if (r.isFumble) badges += '<span class="badge badge-danger">FALHA 1</span> ';
        if (r.secret) badges += '<span class="badge badge-gold">SECRETO</span> ';

        html += '' +
          '<div class="' + cls + '">' +
            '<div class="row-between">' +
              '<strong>' + utils.escapeHtml(r.roller) + '</strong>' +
              '<span class="roll-meta">' + utils.escapeHtml(utils.formatTime(r.ts)) + '</span>' +
            '</div>' +
            '<div class="row-between" style="margin-top:2px;">' +
              '<div>' +
                '<div>' + utils.escapeHtml(r.label) + '</div>' +
                '<div class="roll-meta">' + utils.escapeHtml(r.formula) + ' &rarr; ' + utils.escapeHtml(formatRollDetail(r)) + '</div>' +
                (badges ? '<div style="margin-top:3px;">' + badges + '</div>' : '') +
              '</div>' +
              '<div class="roll-total">' + r.total + '</div>' +
            '</div>' +
          '</div>';
      }
    }
    html += '</div>';

    drawer.innerHTML = html;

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
    var drawer = document.getElementById('dice-drawer');
    if (!drawer) return;

    drawer.addEventListener('click', function (ev) {
      var target = ev.target;
      while (target && target !== drawer && !target.getAttribute('data-die') && !target.getAttribute('data-dice-action') && !target.getAttribute('data-dice-mode')) {
        target = target.parentNode;
      }
      if (!target || target === drawer) return;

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
      }
    });

    stateMod.on('dice', function () {
      if (uiState.isOpen) {
        render();
      }
    });
  }

  DND.uiDice = {
    bindEvents: bindEvents,
    render: render,
    toggleDrawer: toggleDrawer,
    quickRoll: quickRoll,
    isOpen: function () { return uiState.isOpen; }
  };
})(typeof window !== 'undefined' ? window : global);
