/* ==========================================================================
   Assistente de Subida de Nível (5.5e) & Descanso Curto com Dados de Vida
   ========================================================================== */
(function (root) {
  'use strict';

  var DND = root.DND = root.DND || {};
  var utils = DND.utils;
  var stateMod = DND.state;

  var uiState = {
    mode: '', // '' | 'levelup' | 'shortrest'
    charId: '',
    hpMethod: 'avg', // 'avg' | 'roll'
    rolledHpVal: null,
    asi1: '',
    asi2: '',
    featName: '',
    featDesc: ''
  };

  function openLevelUp(charId) {
    var ch = stateMod.getCharacterById(charId);
    if (!ch) return;
    uiState.mode = 'levelup';
    uiState.charId = ch.id;
    uiState.hpMethod = 'avg';
    uiState.rolledHpVal = null;
    uiState.asi1 = '';
    uiState.asi2 = '';
    uiState.featName = '';
    uiState.featDesc = '';
    render();
  }

  function openShortRest(charId) {
    var ch = stateMod.getCharacterById(charId);
    if (!ch) return;
    uiState.mode = 'shortrest';
    uiState.charId = ch.id;
    render();
  }

  function close() {
    uiState.mode = '';
    render();
  }

  function render() {
    var rootEl = document.getElementById('extra-modal-root');
    if (!rootEl) return;
    if (!uiState.mode) {
      var owner = rootEl.getAttribute('data-owner');
      if (owner === 'levelup' || owner === 'shortrest') {
        rootEl.innerHTML = '';
        rootEl.setAttribute('data-owner', '');
      }
      return;
    }

    var ch = stateMod.getCharacterById(uiState.charId);
    if (!ch) {
      close();
      return;
    }

    var dieSides = stateMod.parseHitDieSides(ch.hitDice);
    var conMod = utils.mod(ch.abilities.con);

    if (uiState.mode === 'shortrest') {
      rootEl.setAttribute('data-owner', 'shortrest');
      var avail = Math.max(0, utils.toInt(ch.level, 1) - utils.toInt(ch.hitDiceUsed, 0));

      rootEl.innerHTML = '' +
        '<div class="modal-backdrop" id="extra-modal-backdrop">' +
          '<div class="modal-box" role="dialog" aria-modal="true" aria-label="Descanso Curto">' +
            '<div class="modal-header">' +
              '<h3 class="card-title">&#9978; Descanso Curto &mdash; ' + utils.escapeHtml(ch.name) + '</h3>' +
              '<button type="button" class="btn btn-xs btn-ghost" data-lvl-close="1">&#10005;</button>' +
            '</div>' +
            '<div class="card" style="background-color:var(--bg-elevated);">' +
              '<div class="row-between" style="margin-bottom:6px;">' +
                '<span>PV Atual: <strong>' + ch.hp + ' / ' + ch.hpMax + '</strong></span>' +
                '<span class="badge badge-gold">Dados de Vida: ' + avail + ' / ' + ch.level + ' (d' + dieSides + ')</span>' +
              '</div>' +
              '<button type="button" class="btn btn-primary" style="width:100%;" data-rest-spend-hd="1"' + (avail <= 0 || ch.hp >= ch.hpMax ? ' disabled' : '') + '>' +
                '&#127922; Gastar 1 Dado de Vida (1d' + dieSides + ' ' + utils.formatMod(conMod) + ' CON)' +
              '</button>' +
            '</div>' +
            '<p class="muted">Também restaura habilidades de Descanso Curto e espaços de magia de Pacto.</p>' +
            '<div class="row-wrap" style="justify-content:flex-end;">' +
              '<button type="button" class="btn btn-heal" data-rest-finish="1">Concluir Descanso Curto</button>' +
            '</div>' +
          '</div>' +
        '</div>';
      return;
    }

    // Mode: levelup
    rootEl.setAttribute('data-owner', 'levelup');
    var oldLevel = utils.clampNum(utils.toInt(ch.level, 1), 1, 30);
    var nextLevel = utils.clampNum(oldLevel + 1, 2, 30);
    var curProf = stateMod.getProfBonus(ch);
    var nextProf = stateMod.getProfBonus({ level: nextLevel, profOverride: ch.profOverride });
    var conDelta = (uiState.asi1 === 'con' ? 1 : 0) + (uiState.asi2 === 'con' ? 1 : 0);
    var newConScore = Math.min(30, utils.toInt(ch.abilities.con, 10) + conDelta);
    var newConMod = utils.mod(newConScore);
    var retroHp = Math.max(0, newConMod - conMod) * oldLevel;
    var avgBase = Math.floor(dieSides / 2) + 1;
    var avgTotal = Math.max(1, avgBase + newConMod) + retroHp;
    var rollTotal = uiState.rolledHpVal !== null ? (Math.max(1, uiState.rolledHpVal + newConMod) + retroHp) : null;
    var isAsiLevel = nextLevel === 4 || nextLevel === 8 || nextLevel === 12 || nextLevel === 16 || nextLevel === 19;

    var abOpts = '<option value="">(Nenhum)</option>';
    for (var i = 0; i < stateMod.ABILITIES.length; i++) {
      var ab = stateMod.ABILITIES[i];
      abOpts += '<option value="' + ab.key + '">' + ab.full + ' (' + ch.abilities[ab.key] + ')</option>';
    }

    rootEl.innerHTML = '' +
      '<div class="modal-backdrop" id="extra-modal-backdrop">' +
        '<div class="modal-box" role="dialog" aria-modal="true" aria-label="Subir de Nível">' +
          '<div class="modal-header">' +
            '<h3 class="card-title">&#11014; Subir de Nível &mdash; ' + utils.escapeHtml(ch.name) + '</h3>' +
            '<button type="button" class="btn btn-xs btn-ghost" data-lvl-close="1">&#10005;</button>' +
          '</div>' +

          '<div class="row-wrap" style="margin-bottom:10px;">' +
            '<span class="badge badge-gold">Nível ' + ch.level + ' &rarr; ' + nextLevel + '</span>' +
            '<span class="badge">Proficiência: ' + utils.formatMod(curProf) + ' &rarr; ' + utils.formatMod(nextProf) + '</span>' +
            '<span class="badge">Dado de Vida: d' + dieSides + '</span>' +
          '</div>' +

          '<div class="card" style="background-color:var(--bg-elevated);">' +
            '<label class="field-label">Ganho de PV Máximo' + (retroHp > 0 ? ' (inclui +' + retroHp + ' retroativo de CON)' : '') + '</label>' +
            '<div class="row-wrap">' +
              '<button type="button" class="btn btn-sm btn-ghost ' + (uiState.hpMethod === 'avg' ? 'is-active' : '') + '" data-lvl-hp="avg">Média Fixa (+' + avgTotal + ' PV)</button>' +
              '<button type="button" class="btn btn-sm btn-ghost ' + (uiState.hpMethod === 'roll' ? 'is-active' : '') + '" data-lvl-hp="roll">' +
                (rollTotal !== null ? ('Rolado: +' + rollTotal + ' PV') : ('Rolar 1d' + dieSides + ' ' + utils.formatMod(newConMod))) +
              '</button>' +
            '</div>' +
          '</div>' +

          '<div class="card" style="background-color:var(--bg-elevated);">' +
            '<label class="field-label">Aumento de Atributo / Talento ' + (isAsiLevel ? '(Nível de Aumento de Atributo / Talento 5.5e!)' : '(opcional)') + '</label>' +
            '<div class="grid-2">' +
              '<select id="lvl-asi-1">' + abOpts + '</select>' +
              '<select id="lvl-asi-2">' + abOpts + '</select>' +
            '</div>' +
          '</div>' +

          '<div class="card" style="background-color:var(--bg-elevated);">' +
            '<label class="field-label">Nova Habilidade / Talento / Magia (opcional)</label>' +
            '<div class="field-group"><input id="lvl-feat-name" type="text" value="' + utils.escapeHtml(uiState.featName) + '" placeholder="Ex: Ataque Extra, Talento..."></div>' +
            '<textarea id="lvl-feat-desc" placeholder="Descrição..." style="min-height:54px;">' + utils.escapeHtml(uiState.featDesc) + '</textarea>' +
          '</div>' +

          '<div class="row-wrap" style="justify-content:flex-end;">' +
            '<button type="button" class="btn btn-ghost" data-lvl-close="1">Cancelar</button>' +
            '<button type="button" class="btn btn-primary" data-lvl-confirm="1">Confirmar Nível ' + nextLevel + '</button>' +
          '</div>' +
        '</div>' +
      '</div>';

    var a1 = document.getElementById('lvl-asi-1');
    var a2 = document.getElementById('lvl-asi-2');
    if (a1 && uiState.asi1) a1.value = uiState.asi1;
    if (a2 && uiState.asi2) a2.value = uiState.asi2;
  }

  function bindEvents() {
    var rootEl = document.getElementById('extra-modal-root');
    if (!rootEl) return;

    rootEl.addEventListener('click', function (ev) {
      var owner = rootEl.getAttribute('data-owner');
      if (owner !== 'levelup' && owner !== 'shortrest') return;

      if (ev.target && ev.target.id === 'extra-modal-backdrop') {
        close();
        return;
      }
      var t = ev.target;
      while (t && t !== rootEl && t.tagName !== 'BUTTON') {
        t = t.parentNode;
      }
      if (!t || t.tagName !== 'BUTTON') return;

      if (t.getAttribute('data-lvl-close')) {
        close();
        return;
      }

      var ch = stateMod.getCharacterById(uiState.charId);
      if (!ch) { close(); return; }

      if (owner === 'shortrest') {
        if (t.getAttribute('data-rest-spend-hd')) {
          var avail = Math.max(0, utils.toInt(ch.level, 1) - utils.toInt(ch.hitDiceUsed, 0));
          if (avail <= 0) return;
          var sides = stateMod.parseHitDieSides(ch.hitDice);
          var conM = utils.mod(ch.abilities.con);
          var res = DND.uiDice.quickRoll('1d' + sides + (conM === 0 ? '' : (conM > 0 ? '+' + conM : String(conM))), 'Dado de Vida (Descanso)', ch.name);
          var heal = res && !res.error ? Math.max(1, res.total) : 1;
          ch.hitDiceUsed = utils.toInt(ch.hitDiceUsed, 0) + 1;
          ch.hp = Math.min(Math.max(1, ch.hpMax), ch.hp + heal);
          ch.updatedAt = Date.now();
          stateMod.syncCharacterHpWithCombat(ch.id, ch.hp, ch.hpMax);
          stateMod.save();
          if (DND.sync) DND.sync.publishCharacterUpdate(ch.id, true);
          if (DND.sound) DND.sound.playAuto('heal');
          render();
          stateMod.emit('change', { source: 'short_rest_hd' });
          return;
        }
        if (t.getAttribute('data-rest-finish')) {
          for (var sf = 0; sf < ch.features.length; sf++) {
            if (String(ch.features[sf].recharge || '').toLowerCase().indexOf('curto') !== -1) {
              ch.features[sf].uses = ch.features[sf].maxUses;
            }
          }
          if (ch.spellSlots && ch.spellSlots.pact) ch.spellSlots.pact.used = 0;
          ch.updatedAt = Date.now();
          stateMod.save();
          if (DND.sync) DND.sync.publishCharacterUpdate(ch.id, true);
          utils.showToast('Descanso Curto concluído para ' + ch.name + '!');
          close();
          stateMod.emit('change', { source: 'short_rest_done' });
        }
        return;
      }

      // Level Up events
      var hpChoice = t.getAttribute('data-lvl-hp');
      if (hpChoice) {
        uiState.hpMethod = hpChoice;
        if (hpChoice === 'roll' && uiState.rolledHpVal === null) {
          var s = stateMod.parseHitDieSides(ch.hitDice);
          var r = DND.uiDice.quickRoll('1d' + s, 'PV de Subida de Nível', ch.name);
          uiState.rolledHpVal = r && !r.error ? r.total : (Math.floor(s / 2) + 1);
        }
        render();
        return;
      }

      if (t.getAttribute('data-lvl-confirm')) {
        var oldLvl = utils.clampNum(utils.toInt(ch.level, 1), 1, 30);
        var nextLvl = utils.clampNum(oldLvl + 1, 2, 30);
        var dieS = stateMod.parseHitDieSides(ch.hitDice);
        var oldConMod = utils.mod(ch.abilities.con);

        var a1 = document.getElementById('lvl-asi-1');
        var a2 = document.getElementById('lvl-asi-2');
        var fn = document.getElementById('lvl-feat-name');
        var fd = document.getElementById('lvl-feat-desc');

        // Aplica aumentos de atributo antes de calcular o ganho de PV (incl. retroativo de CON)
        if (a1 && a1.value && ch.abilities[a1.value] !== undefined) {
          ch.abilities[a1.value] = Math.min(30, ch.abilities[a1.value] + 1);
        }
        if (a2 && a2.value && ch.abilities[a2.value] !== undefined) {
          ch.abilities[a2.value] = Math.min(30, ch.abilities[a2.value] + 1);
        }

        var newConMod = utils.mod(ch.abilities.con);
        var baseHpGain = uiState.hpMethod === 'roll' && uiState.rolledHpVal !== null
          ? Math.max(1, uiState.rolledHpVal + newConMod)
          : Math.max(1, Math.floor(dieS / 2) + 1 + newConMod);
        var retroHpGain = Math.max(0, newConMod - oldConMod) * oldLvl;
        var hpGain = baseHpGain + retroHpGain;

        ch.level = nextLvl;
        ch.hitDice = nextLvl + 'd' + dieS;
        ch.hpMax = Math.max(1, utils.toInt(ch.hpMax, 10) + hpGain);
        ch.hp = Math.min(ch.hpMax, utils.toInt(ch.hp, 0) + hpGain);
        if (fn && fn.value.trim()) {
          ch.features.push({
            id: utils.uid('feat'),
            name: fn.value.trim(),
            category: 'Nível ' + nextLvl,
            uses: 0,
            maxUses: 0,
            recharge: 'Passivo / Ação',
            description: fd ? fd.value.trim() : ''
          });
        }

        ch.updatedAt = Date.now();
        stateMod.syncCharacterHpWithCombat(ch.id, ch.hp, ch.hpMax);
        stateMod.save();
        if (DND.sync) DND.sync.publishCharacterUpdate(ch.id, true);
        if (DND.sound) DND.sound.playAuto('crit');
        utils.showToast(ch.name + ' subiu para o Nível ' + nextLvl + ' (+' + hpGain + ' PV)!');
        close();
        stateMod.emit('change', { source: 'level_up' });
      }
    });

    rootEl.addEventListener('change', function (ev) {
      if (rootEl.getAttribute('data-owner') !== 'levelup') return;
      if (ev.target && ev.target.id === 'lvl-asi-1') {
        uiState.asi1 = ev.target.value;
        render();
      }
      if (ev.target && ev.target.id === 'lvl-asi-2') {
        uiState.asi2 = ev.target.value;
        render();
      }
    });

    rootEl.addEventListener('input', function (ev) {
      if (rootEl.getAttribute('data-owner') !== 'levelup') return;
      if (ev.target && ev.target.id === 'lvl-feat-name') uiState.featName = ev.target.value;
      if (ev.target && ev.target.id === 'lvl-feat-desc') uiState.featDesc = ev.target.value;
    });
  }

  DND.uiLevelUp = {
    openLevelUp: openLevelUp,
    openShortRest: openShortRest,
    close: close,
    bindEvents: bindEvents
  };
})(typeof window !== 'undefined' ? window : global);
