/* ==========================================================================
   Interface da Ficha do Personagem (D&D 5.5e + Personalizado)
   Preserva o foco de inputs/textareas ao editar e sincroniza em tempo real.
   ========================================================================== */
(function (root) {
  'use strict';

  var DND = root.DND = root.DND || {};
  var utils = DND.utils;
  var stateMod = DND.state;

  var sheetSubTab = 'main'; // 'main' | 'combat' | 'bag'
  var pendingConcCheck = null; // { charId, dc, spell }
  var featCardMode = false;
  var featFilter = '';

  function getActiveCharacter() {
    var tabId = stateMod.data.settings.activeTab;
    return stateMod.getCharacterById(tabId);
  }

  function touchChar(ch, immediateSync) {
    ch.updatedAt = Date.now();
    if (stateMod.syncCharacterHpWithCombat) {
      stateMod.syncCharacterHpWithCombat(ch.id, ch.hp, ch.hpMax);
    }
    stateMod.save();
    if (DND.sync) {
      DND.sync.publishCharacterUpdate(ch.id, Boolean(immediateSync));
    }
  }

  function getExhaustionPenalty(ch) {
    return utils.toInt(ch && ch.exhaustion, 0) * -2;
  }

  function isConsumableItem(item) {
    if (!item || utils.toInt(item.qty, 0) <= 0) return false;
    var combined = (String(item.tag || '') + ' ' + String(item.name || '')).toLowerCase();
    var keywords = [
      'consum', 'poção', 'pocao', 'potion', 'elixir',
      'pergaminho', 'scroll', 'antídoto', 'antidoto',
      'ração', 'racao', 'munição', 'municao'
    ];
    for (var i = 0; i < keywords.length; i++) {
      if (combined.indexOf(keywords[i]) !== -1) return true;
    }
    return false;
  }

  function buildSlotPipsHtml(slotKey, slotObj) {
    var maxVal = utils.toInt(slotObj && slotObj.max, 0);
    var usedVal = utils.toInt(slotObj && slotObj.used, 0);
    var pips = '';
    for (var p = 1; p <= maxVal; p++) {
      pips += '<button type="button" class="pip-btn' + (p <= usedVal ? ' is-slot-used' : '') + '" data-slot-key="' + slotKey + '" data-slot-pip="' + p + '"></button>';
    }
    return pips || '<span class="muted">&mdash;</span>';
  }

  function filterFeaturesInPlace() {
    var listEl = document.getElementById('sheet-features-list');
    if (!listEl) return;
    var ch = getActiveCharacter();
    var q = featFilter.trim().toLowerCase();
    var items = listEl.querySelectorAll('[data-feat-item="1"]');
    var visibleCount = 0;
    for (var i = 0; i < items.length; i++) {
      var idx = utils.toInt(items[i].getAttribute('data-feat-idx'), -1);
      var ft = ch && ch.features && idx >= 0 ? ch.features[idx] : null;
      var match = true;
      if (q && ft) {
        var nameStr = String(ft.name || '').toLowerCase();
        var catStr = String(ft.category || '').toLowerCase();
        match = nameStr.indexOf(q) !== -1 || catStr.indexOf(q) !== -1;
      }
      if (match) {
        items[i].classList.remove('hidden');
        visibleCount += 1;
      } else {
        items[i].classList.add('hidden');
      }
    }
    var emptyEl = document.getElementById('sheet-feat-empty');
    if (emptyEl) {
      if (visibleCount === 0) emptyEl.classList.remove('hidden');
      else emptyEl.classList.add('hidden');
    }
  }

  function updateComputedReadouts(ch) {
    var profEl = document.getElementById('sheet-prof-val');
    if (profEl) {
      profEl.textContent = utils.formatMod(stateMod.getProfBonus(ch));
    }
    var initEl = document.getElementById('sheet-init-btn');
    if (initEl) {
      initEl.textContent = 'Iniciativa ' + utils.formatMod(stateMod.getInitiativeTotal(ch));
    }
    var passEl = document.getElementById('sheet-passive-perc');
    if (passEl) {
      passEl.textContent = String(stateMod.getPassivePerception(ch));
    }
    var nextXp = stateMod.getNextLevelXp(ch.level);
    var nextXpEl = document.getElementById('sheet-next-xp');
    if (nextXpEl) {
      nextXpEl.textContent = ch.level >= 20 ? 'MÁX' : String(nextXp);
    }
    var lvlBtn = document.getElementById('sheet-levelup-btn');
    if (lvlBtn) {
      var ready = ch.level < 20 && Math.max(0, utils.toInt(ch.xp, 0)) >= nextXp;
      if (ready) {
        lvlBtn.classList.add('btn-level-ready');
        lvlBtn.innerHTML = '&#11014; Subir Nível!';
      } else {
        lvlBtn.classList.remove('btn-level-ready');
        lvlBtn.innerHTML = '&#11014; Subir Nível';
      }
    }

    var spAb = stateMod.detectDefaultSpellAbility(ch);
    var spDcEl = document.getElementById('sheet-spell-dc');
    if (spDcEl) {
      spDcEl.textContent = String(stateMod.getSpellSaveDc(ch, spAb));
    }
    var spAtkBtn = document.getElementById('sheet-spell-atk-btn');
    if (spAtkBtn) {
      var spAtkVal = stateMod.getSpellAttackBonus(ch, spAb) + getExhaustionPenalty(ch);
      spAtkBtn.innerHTML = '&#127922; Ataque Mágico: ' + utils.formatMod(spAtkVal);
    }

    for (var i = 0; i < stateMod.ABILITIES.length; i++) {
      var ab = stateMod.ABILITIES[i];
      var abBtn = document.getElementById('ab-mod-' + ab.key);
      if (abBtn) {
        abBtn.textContent = utils.formatMod(utils.mod(ch.abilities[ab.key]));
      }
      var saveVal = document.getElementById('save-val-' + ab.key);
      if (saveVal) {
        saveVal.textContent = utils.formatMod(stateMod.getSaveTotal(ch, ab.key));
      }
    }

    for (var s = 0; s < stateMod.SKILLS.length; s++) {
      var sk = stateMod.SKILLS[s];
      var skEl = document.getElementById('skill-val-' + sk.key);
      if (skEl) {
        skEl.textContent = utils.formatMod(stateMod.getSkillTotal(ch, sk));
      }
    }

    // Atualizar barra de PV e badge na aba sem reconstruir inputs
    var hpReadout = document.getElementById('sheet-hp-readout');
    if (hpReadout) {
      hpReadout.textContent = ch.hp + ' / ' + ch.hpMax + (ch.hpTemp > 0 ? ' (+' + ch.hpTemp + ' temp)' : '');
    }
    var hpBar = document.getElementById('sheet-hp-bar');
    if (hpBar) {
      var pct = utils.clampNum(Math.round((ch.hp / Math.max(1, ch.hpMax)) * 100), 0, 100);
      hpBar.style.width = pct + '%';
      hpBar.className = 'hp-bar-fill' + (pct <= 25 ? ' is-low' : (pct <= 55 ? ' is-mid' : ''));
    }
    var tabMini = document.getElementById('tab-hp-' + ch.id);
    if (tabMini) {
      tabMini.textContent = ch.hp + '/' + ch.hpMax;
    }
  }

  function renderCombatBanner() {
    var combat = stateMod.data.combat;
    if (!combat || !combat.entries || combat.entries.length === 0) {
      return '';
    }
    var chips = '';
    for (var i = 0; i < combat.entries.length; i++) {
      var e = combat.entries[i];
      if (e.visibleToPlayers === false && stateMod.data.settings.role !== 'dm') continue;
      var activeCls = i === combat.activeIndex ? ' is-current' : '';
      var hpHint = '';
      if (e.showHpToPlayers && e.hp !== undefined) {
        hpHint = ' (' + e.hp + '/' + e.hpMax + ')';
      } else if (e.hpStatus) {
        hpHint = ' [' + e.hpStatus + ']';
      }
      chips += '<span class="combat-turn-chip' + activeCls + '">' +
        utils.escapeHtml(e.init) + ' &bull; ' + utils.escapeHtml(e.name + hpHint) +
      '</span>';
    }
    var timers = Array.isArray(combat.timers) ? combat.timers : [];
    var timersRow = '';
    if (timers.length > 0) {
      var tChips = '';
      for (var ti = 0; ti < timers.length; ti++) {
        tChips += '<span class="badge badge-gold">&#9201; ' + utils.escapeHtml(timers[ti].name) + ': ' + timers[ti].rounds + ' rod.</span> ';
      }
      timersRow = '<div class="row-wrap" style="margin-top:6px;">' + tChips + '</div>';
    }

    return '' +
      '<div class="combat-banner">' +
        '<div class="row-between" style="margin-bottom:6px;">' +
          '<strong>&#9876; Combate Ativo &mdash; Rodada ' + utils.toInt(combat.round, 1) + '</strong>' +
          '<span class="muted">Ordem de Iniciativa</span>' +
        '</div>' +
        '<div class="row-wrap">' + chips + '</div>' +
        timersRow +
      '</div>';
  }

  function renderHeaderCard(ch) {
    var prof = stateMod.getProfBonus(ch);
    var curXp = Math.max(0, utils.toInt(ch.xp, 0));
    var nextXp = stateMod.getNextLevelXp(ch.level);
    var canLevelUp = ch.level < 20 && curXp >= nextXp;
    var avHtml = ch.avatar
      ? '<img class="char-avatar-img" src="' + utils.escapeHtml(ch.avatar) + '" alt="Avatar">'
      : '<span class="char-avatar-placeholder">&#129497;</span>';
    return '' +
      '<div class="card">' +
        '<div class="row-between" style="flex-wrap:wrap; margin-bottom:8px;">' +
          '<div class="row-wrap">' +
            avHtml +
            '<button type="button" class="btn btn-xs" data-sheet-action="upload-avatar">&#128247; Foto do Token</button>' +
            '<input id="sheet-avatar-file" type="file" accept="image/*" class="hidden">' +
          '</div>' +
          '<div class="row-wrap">' +
            '<button type="button" class="btn btn-xs btn-ghost" data-sheet-action="export-char">&#128229; Exportar Ficha</button>' +
            '<button type="button" class="btn btn-xs btn-ghost" data-sheet-action="trigger-import-char">&#128228; Importar Ficha</button>' +
            '<input id="sheet-import-char-file" type="file" accept=".json,application/json" class="hidden">' +
          '</div>' +
        '</div>' +
        '<div class="grid-3">' +
          '<div class="field-group">' +
            '<label class="field-label">Personagem</label>' +
            '<input type="text" data-char-field="name" value="' + utils.escapeHtml(ch.name) + '">' +
          '</div>' +
          '<div class="field-group">' +
            '<label class="field-label">Classe &amp; Subclasse (livre/personalizado)</label>' +
            '<input type="text" data-char-field="className" value="' + utils.escapeHtml(ch.className) + '" placeholder="Ex: Guerreiro, Classe Personalizada...">' +
          '</div>' +
          '<div class="field-group">' +
            '<label class="field-label">Espécie (5.5e) &amp; Antecedente</label>' +
            '<div class="row-wrap">' +
              '<input type="text" data-char-field="species" value="' + utils.escapeHtml(ch.species) + '" placeholder="Espécie" style="flex:1 1 90px;">' +
              '<input type="text" data-char-field="background" value="' + utils.escapeHtml(ch.background) + '" placeholder="Antecedente" style="flex:1 1 90px;">' +
            '</div>' +
          '</div>' +
        '</div>' +
        '<div class="row-between" style="flex-wrap:wrap; margin-top:4px;">' +
          '<div class="row-wrap">' +
            '<span class="badge">Nível <input type="number" min="1" max="30" data-char-int="level" value="' + ch.level + '" style="width:54px; display:inline-block; padding:2px 6px; margin-left:4px;"></span>' +
            '<span class="badge badge-gold">Prof: <strong id="sheet-prof-val">' + utils.formatMod(prof) + '</strong></span>' +
            '<span class="badge">XP <input type="number" min="0" data-char-int="xp" value="' + curXp + '" style="width:74px; display:inline-block; padding:2px 6px; margin-left:4px;"> / <span id="sheet-next-xp">' + (ch.level >= 20 ? 'MÁX' : nextXp) + '</span></span>' +
            '<span class="badge">Jogador: <input type="text" data-char-field="playerName" value="' + utils.escapeHtml(ch.playerName) + '" placeholder="Nome" style="width:110px; display:inline-block; padding:2px 6px; margin-left:4px;"></span>' +
            '<button type="button" class="btn btn-sm btn-ghost ' + (ch.heroicInspiration ? 'is-active' : '') + '" data-sheet-action="toggle-inspiration">' +
              (ch.heroicInspiration ? '&#11088; Inspiração Heroica' : '&#9734; Inspiração') +
            '</button>' +
          '</div>' +
          '<div class="row-wrap">' +
            '<button type="button" id="sheet-levelup-btn" class="btn btn-sm btn-primary' + (canLevelUp ? ' btn-level-ready' : '') + '" data-sheet-action="level-up">' +
              (canLevelUp ? '&#11014; Subir Nível!' : '&#11014; Subir Nível') +
            '</button>' +
            '<button type="button" class="btn btn-sm btn-heal" data-sheet-action="short-rest">Descanso Curto</button>' +
            '<button type="button" class="btn btn-sm btn-arcane" data-sheet-action="long-rest">Descanso Longo</button>' +
            '<button type="button" class="btn btn-sm btn-danger" data-sheet-action="delete-char" title="Excluir personagem">Excluir</button>' +
          '</div>' +
        '</div>' +
      '</div>';
  }

  function renderCombatStrip(ch) {
    var pct = utils.clampNum(Math.round((ch.hp / Math.max(1, ch.hpMax)) * 100), 0, 100);
    var fillCls = 'hp-bar-fill' + (pct <= 25 ? ' is-low' : (pct <= 55 ? ' is-mid' : ''));
    var initTotal = stateMod.getInitiativeTotal(ch);

    var condHtml = '';
    var shownConds = stateMod.CONDITIONS_55E.slice();
    var c;
    for (c = 0; c < ch.conditions.length; c++) {
      if (shownConds.indexOf(ch.conditions[c]) === -1) {
        shownConds.push(ch.conditions[c]);
      }
    }
    for (c = 0; c < shownConds.length; c++) {
      var condName = shownConds[c];
      var active = ch.conditions.indexOf(condName) !== -1;
      condHtml += '<button type="button" class="chip-btn' + (active ? ' is-active' : '') + '" data-toggle-cond="' + utils.escapeHtml(condName) + '">' + utils.escapeHtml(condName) + '</button>';
    }

    var dsOk = '';
    var dsFail = '';
    for (var d = 1; d <= 3; d++) {
      dsOk += '<button type="button" class="pip-btn' + (ch.deathSaves.ok >= d ? ' is-ok' : '') + '" data-ds-type="ok" data-ds-val="' + d + '">&#10003;</button>';
      dsFail += '<button type="button" class="pip-btn' + (ch.deathSaves.fail >= d ? ' is-fail' : '') + '" data-ds-type="fail" data-ds-val="' + d + '">&#10005;</button>';
    }

    var conc = ch.concentration || { active: false, spell: '' };
    var concAlert = '';
    if (pendingConcCheck && pendingConcCheck.charId === ch.id) {
      concAlert = '' +
        '<div class="conc-alert-box">' +
          '<div><strong>&#9888; Teste de Concentração (' + utils.escapeHtml(pendingConcCheck.spell || 'Magia') + '):</strong> Salvaguarda de CON <strong>CD ' + pendingConcCheck.dc + '</strong></div>' +
          '<div class="row-wrap">' +
            '<button type="button" class="btn btn-xs btn-primary" data-sheet-action="roll-conc-check">Rolar CON (CD ' + pendingConcCheck.dc + ')</button>' +
            '<button type="button" class="btn btn-xs btn-heal" data-sheet-action="conc-keep">Mantive</button>' +
            '<button type="button" class="btn btn-xs btn-danger" data-sheet-action="conc-lose">Perdi</button>' +
          '</div>' +
        '</div>';
    }

    return '' +
      '<div class="card">' +
        concAlert +
        '<div class="grid-2">' +
          '<div>' +
            '<div class="row-between">' +
              '<span class="field-label" style="margin:0;">Pontos de Vida (PV)</span>' +
              '<span id="sheet-hp-readout" class="hp-big-readout">' + ch.hp + ' / ' + ch.hpMax + (ch.hpTemp > 0 ? ' (+' + ch.hpTemp + ' temp)' : '') + '</span>' +
            '</div>' +
            '<div class="hp-bar-track"><div id="sheet-hp-bar" class="' + fillCls + '" style="width:' + pct + '%;"></div></div>' +
            '<div class="hp-controls-row" style="margin-top:6px;">' +
              '<button type="button" class="btn btn-sm btn-danger" data-hp-delta="-5">-5</button>' +
              '<button type="button" class="btn btn-sm btn-danger" data-hp-delta="-1">-1</button>' +
              '<button type="button" class="btn btn-sm btn-heal" data-hp-delta="1">+1</button>' +
              '<button type="button" class="btn btn-sm btn-heal" data-hp-delta="5">+5</button>' +
              '<input id="sheet-hp-custom-amt" type="number" placeholder="Valor" style="width:74px;">' +
              '<button type="button" class="btn btn-sm btn-danger" data-sheet-action="apply-dmg">Dano</button>' +
              '<button type="button" class="btn btn-sm btn-heal" data-sheet-action="apply-heal">Cura</button>' +
            '</div>' +
            '<div class="grid-3" style="margin-top:8px;">' +
              '<div><label class="field-label">PV Atual</label><input type="number" data-char-int="hp" value="' + ch.hp + '"></div>' +
              '<div><label class="field-label">PV Máx</label><input type="number" min="1" data-char-int="hpMax" value="' + ch.hpMax + '"></div>' +
              '<div><label class="field-label">PV Temp</label><input type="number" min="0" data-char-int="hpTemp" value="' + ch.hpTemp + '"></div>' +
            '</div>' +
          '</div>' +

          '<div>' +
            '<div class="grid-3">' +
              '<div><label class="field-label">CA</label><input type="number" data-char-int="ac" value="' + ch.ac + '"></div>' +
              '<div><label class="field-label">Deslocamento</label><input type="text" data-char-field="speed" value="' + utils.escapeHtml(ch.speed) + '"></div>' +
              '<div><label class="field-label">Dados de Vida</label><input type="text" data-char-field="hitDice" value="' + utils.escapeHtml(ch.hitDice) + '"></div>' +
            '</div>' +
            '<div class="row-wrap" style="margin-top:8px;">' +
              '<button id="sheet-init-btn" type="button" class="btn btn-sm btn-primary" data-sheet-action="roll-init">Iniciativa ' + utils.formatMod(initTotal) + '</button>' +
              '<span class="badge">Bônus Iniciativa: <input type="number" data-char-int="initBonus" value="' + ch.initBonus + '" style="width:52px; display:inline-block; padding:2px 5px; margin-left:4px;"></span>' +
              '<span class="badge">Exaustão 5.5e (-2/nív): <input type="number" min="0" max="6" data-char-int="exhaustion" value="' + ch.exhaustion + '" style="width:48px; display:inline-block; padding:2px 5px; margin-left:4px;"></span>' +
            '</div>' +
            '<div class="row-between" style="margin-top:8px; flex-wrap:wrap;">' +
              '<div class="row-wrap"><span class="muted">Salvaguardas Morte:</span>' + dsOk + '<span style="margin:0 4px;">/</span>' + dsFail + '</div>' +
              '<button type="button" class="btn btn-xs btn-ghost" data-sheet-action="roll-death-save">Rolar Morte</button>' +
            '</div>' +
            '<div class="row-wrap" style="margin-top:8px;">' +
              '<button type="button" class="btn btn-xs btn-ghost ' + (conc.active ? 'is-active' : '') + '" data-sheet-action="toggle-conc">' +
                (conc.active ? '&#129504; Concentrando' : '&#129504; Concentração') +
              '</button>' +
              '<input type="text" data-conc-spell="1" value="' + utils.escapeHtml(conc.spell) + '" placeholder="Magia em concentração..." style="flex:1 1 150px; padding:3px 8px; min-height:30px;">' +
            '</div>' +
          '</div>' +
        '</div>' +

        '<div style="margin-top:10px; padding-top:8px; border-top:1px solid var(--border-color);">' +
          '<div class="row-between" style="margin-bottom:6px; flex-wrap:wrap;">' +
            '<span class="field-label" style="margin:0;">Condições Ativas</span>' +
            '<div class="row-wrap">' +
              '<input id="sheet-custom-cond" type="text" placeholder="Condição personalizada..." style="width:150px; padding:3px 8px; min-height:30px;">' +
              '<button type="button" class="btn btn-xs" data-sheet-action="add-custom-cond">+ Adicionar</button>' +
            '</div>' +
          '</div>' +
          '<div class="row-wrap">' + condHtml + '</div>' +
        '</div>' +
      '</div>';
  }

  function renderMainStatsSection(ch) {
    var abCards = '';
    for (var i = 0; i < stateMod.ABILITIES.length; i++) {
      var ab = stateMod.ABILITIES[i];
      var score = ch.abilities[ab.key];
      var m = utils.mod(score);
      abCards += '' +
        '<div class="ability-card">' +
          '<div class="ability-name">' + ab.label + '</div>' +
          '<button id="ab-mod-' + ab.key + '" type="button" class="ability-mod-btn" data-roll-ability="' + ab.key + '" title="Rolar teste de ' + ab.full + '">' + utils.formatMod(m) + '</button>' +
          '<input class="ability-score-input" type="number" min="1" max="30" data-char-ability="' + ab.key + '" value="' + score + '">' +
        '</div>';
    }

    var saveRows = '';
    for (var s = 0; s < stateMod.ABILITIES.length; s++) {
      var sav = stateMod.ABILITIES[s];
      var isProf = ch.saves[sav.key] ? 1 : 0;
      var sTot = stateMod.getSaveTotal(ch, sav.key);
      saveRows += '' +
        '<div class="skill-row">' +
          '<div class="skill-left">' +
            '<button type="button" class="prof-dot-btn' + (isProf ? ' prof-1' : '') + '" data-toggle-save="' + sav.key + '" title="Alternar proficiência">' + (isProf ? '&#9679;' : '') + '</button>' +
            '<button type="button" class="skill-roll-btn" data-roll-save="' + sav.key + '">' +
              '<span>' + sav.full + '</span>' +
              '<span id="save-val-' + sav.key + '" class="skill-mod-val">' + utils.formatMod(sTot) + '</span>' +
            '</button>' +
          '</div>' +
        '</div>';
    }

    var skillRows = '';
    for (var k = 0; k < stateMod.SKILLS.length; k++) {
      var sk = stateMod.SKILLS[k];
      var rank = utils.toInt(ch.skills[sk.key], 0);
      var skTot = stateMod.getSkillTotal(ch, sk);
      var symbol = rank === 2 ? '&#9672;' : (rank === 1 ? '&#9679;' : '');
      var rankCls = rank === 2 ? ' prof-2' : (rank === 1 ? ' prof-1' : '');
      skillRows += '' +
        '<div class="skill-row">' +
          '<div class="skill-left">' +
            '<button type="button" class="prof-dot-btn' + rankCls + '" data-cycle-skill="' + sk.key + '" title="Nenhum / Proficiente / Especialista">' + symbol + '</button>' +
            '<button type="button" class="skill-roll-btn" data-roll-skill="' + sk.key + '">' +
              '<span>' + sk.label + ' <span class="muted">(' + sk.ab.toUpperCase() + ')</span></span>' +
              '<span id="skill-val-' + sk.key + '" class="skill-mod-val">' + utils.formatMod(skTot) + '</span>' +
            '</button>' +
          '</div>' +
        '</div>';
    }

    return '' +
      '<div class="card">' +
        '<div class="card-header"><h3 class="card-title">Atributos</h3><span class="muted">Toque no modificador para rolar</span></div>' +
        '<div class="grid-6">' + abCards + '</div>' +
      '</div>' +
      '<div class="grid-2">' +
        '<div class="card">' +
          '<div class="card-header">' +
            '<h3 class="card-title">Salvaguardas</h3>' +
            '<span class="badge">Percepção Passiva: <strong id="sheet-passive-perc">' + stateMod.getPassivePerception(ch) + '</strong></span>' +
          '</div>' +
          saveRows +
          '<div style="margin-top:10px; padding-top:8px; border-top:1px solid var(--border-color);">' +
            '<label class="field-label">Bônus de Proficiência Personalizado (opcional)</label>' +
            '<input type="number" data-char-prof-override="1" value="' + (ch.profOverride !== null && ch.profOverride !== undefined ? ch.profOverride : '') + '" placeholder="Automático pela tabela de nível">' +
          '</div>' +
        '</div>' +
        '<div class="card">' +
          '<div class="card-header"><h3 class="card-title">Perícias</h3><span class="muted">&#9679; Prof. | &#9672; Espec.</span></div>' +
          skillRows +
        '</div>' +
      '</div>';
  }

  function renderCombatAndMagicSection(ch) {
    // Ataques & Maestrias de Arma (5.5e)
    var atkHtml = '';
    if (ch.attacks.length === 0) {
      atkHtml = '<p class="muted">Nenhum ataque cadastrado ainda.</p>';
    } else {
      for (var i = 0; i < ch.attacks.length; i++) {
        var atk = ch.attacks[i];
        atkHtml += '' +
          '<div class="entry-card">' +
            '<div class="entry-card-top">' +
              '<input type="text" data-arr="attacks" data-idx="' + i + '" data-prop="name" value="' + utils.escapeHtml(atk.name) + '" placeholder="Nome do ataque/magia" style="font-weight:700; flex:1 1 auto; margin-right:8px;">' +
              '<div class="row-wrap">' +
                '<button type="button" id="atk-hit-btn-' + i + '" class="btn btn-xs btn-primary" data-roll-atk-hit="' + i + '">Acerto ' + utils.escapeHtml(atk.bonus || '+0') + '</button>' +
                '<button type="button" id="atk-dmg-btn-' + i + '" class="btn btn-xs btn-danger" data-roll-atk-dmg="' + i + '">Dano ' + utils.escapeHtml(atk.damage || '1d6') + '</button>' +
                '<button type="button" class="btn btn-xs btn-ghost" data-del-arr="attacks" data-idx="' + i + '">&#10005;</button>' +
              '</div>' +
            '</div>' +
            '<div class="grid-3">' +
              '<div><label class="field-label">Bônus Acerto</label><input type="text" data-arr="attacks" data-idx="' + i + '" data-prop="bonus" value="' + utils.escapeHtml(atk.bonus) + '" placeholder="+5"></div>' +
              '<div><label class="field-label">Fórmula Dano</label><input type="text" data-arr="attacks" data-idx="' + i + '" data-prop="damage" value="' + utils.escapeHtml(atk.damage) + '" placeholder="1d8+3"></div>' +
              '<div><label class="field-label">Maestria 5.5e / Etiqueta</label><input type="text" data-arr="attacks" data-idx="' + i + '" data-prop="mastery" value="' + utils.escapeHtml(atk.mastery) + '" placeholder="Ex: Derrubar, Vexar..."></div>' +
            '</div>' +
            '<div style="margin-top:6px;"><input type="text" data-arr="attacks" data-idx="' + i + '" data-prop="notes" value="' + utils.escapeHtml(atk.notes) + '" placeholder="Notas (alcance, tipo de dano, efeito personalizado...)"></div>' +
          '</div>';
      }
    }

    // Espaços de Magia
    var slotsHtml = '';
    for (var lvl = 1; lvl <= 9; lvl++) {
      var key = String(lvl);
      var slot = ch.spellSlots[key] || { used: 0, max: 0 };
      slotsHtml += '' +
        '<div class="row-between" style="padding:4px 0; border-bottom:1px solid var(--border-color);">' +
          '<div class="row-wrap">' +
            '<strong style="min-width:54px;">' + lvl + 'º Cír.</strong>' +
            '<span class="muted">Máx:</span>' +
            '<input type="number" min="0" max="9" data-slot-max="' + key + '" value="' + slot.max + '" style="width:52px; padding:2px 6px;">' +
          '</div>' +
          '<div id="slot-pips-' + key + '" class="row-wrap">' + buildSlotPipsHtml(key, slot) + '</div>' +
        '</div>';
    }
    var pact = ch.spellSlots.pact || { used: 0, max: 0, level: 1 };
    slotsHtml += '' +
      '<div class="row-between" style="padding:6px 0 0 0;">' +
        '<div class="row-wrap">' +
          '<strong style="min-width:54px;">Pacto</strong>' +
          '<span class="muted">Nív:</span><input type="number" min="1" max="5" data-pact-level="1" value="' + (pact.level || 1) + '" style="width:46px; padding:2px 5px;">' +
          '<span class="muted">Máx:</span><input type="number" min="0" max="6" data-slot-max="pact" value="' + pact.max + '" style="width:46px; padding:2px 5px;">' +
        '</div>' +
        '<div id="slot-pips-pact" class="row-wrap">' + buildSlotPipsHtml('pact', pact) + '</div>' +
      '</div>';

    // Habilidades, Talentos, Magias & Recursos Personalizados
    var featHtml = '';
    var fFilterLow = featFilter.trim().toLowerCase();
    var visibleFeats = 0;
    if (ch.features.length === 0) {
      featHtml = '<p class="muted">Adicione habilidades de classe, Talentos de Origem, magias ou poderes personalizados.</p>';
    } else {
      var featItemsHtml = '';
      for (var f = 0; f < ch.features.length; f++) {
        var ft = ch.features[f];
        var isHidden = Boolean(
          fFilterLow &&
          String(ft.name || '').toLowerCase().indexOf(fFilterLow) === -1 &&
          String(ft.category || '').toLowerCase().indexOf(fFilterLow) === -1
        );
        if (!isHidden) visibleFeats += 1;
        var hideCls = isHidden ? ' hidden' : '';
        if (featCardMode) {
          featItemsHtml += '' +
            '<div class="spell-card' + hideCls + '" data-feat-item="1" data-feat-idx="' + f + '">' +
              '<div class="row-between" style="flex-wrap:wrap; margin-bottom:4px;">' +
                '<div><strong>' + utils.escapeHtml(ft.name) + '</strong> <span class="badge">' + utils.escapeHtml(ft.category || 'Personalizado') + '</span></div>' +
                '<div class="row-wrap">' +
                  (ft.maxUses > 0 ? '<span class="badge badge-gold">Usos: ' + ft.uses + '/' + ft.maxUses + '</span>' : '') +
                  '<button type="button" class="btn btn-xs btn-arcane" data-feat-cast="' + f + '">&#10024; Usar / Conjurar</button>' +
                '</div>' +
              '</div>' +
              (ft.recharge ? '<div class="muted" style="margin-bottom:4px;">Recarga: ' + utils.escapeHtml(ft.recharge) + '</div>' : '') +
              (ft.description ? '<div style="font-size:13px; white-space:pre-wrap;">' + utils.escapeHtml(ft.description) + '</div>' : '') +
            '</div>';
        } else {
          featItemsHtml += '' +
            '<div class="entry-card' + hideCls + '" data-feat-item="1" data-feat-idx="' + f + '">' +
              '<div class="entry-card-top">' +
                '<input type="text" data-arr="features" data-idx="' + f + '" data-prop="name" value="' + utils.escapeHtml(ft.name) + '" placeholder="Nome da habilidade/magia" style="font-weight:700; flex:1 1 auto; margin-right:8px;">' +
                '<button type="button" class="btn btn-xs btn-ghost" data-del-arr="features" data-idx="' + f + '">&#10005;</button>' +
              '</div>' +
              '<div class="row-wrap" style="margin-bottom:6px;">' +
                '<input type="text" data-arr="features" data-idx="' + f + '" data-prop="category" value="' + utils.escapeHtml(ft.category) + '" placeholder="Categoria (Classe, Magia, Personalizado)" style="width:150px;">' +
                '<span id="feat-uses-badge-' + f + '" class="badge">Usos: ' + ft.uses + '/' + ft.maxUses + '</span>' +
                '<button type="button" class="btn btn-xs" data-feat-use="-1" data-idx="' + f + '">-1</button>' +
                '<button type="button" class="btn btn-xs" data-feat-use="1" data-idx="' + f + '">+1</button>' +
                '<span class="muted">Máx:</span><input type="number" min="0" data-arr-int="features" data-idx="' + f + '" data-prop="maxUses" value="' + ft.maxUses + '" style="width:56px; padding:3px 6px;">' +
                '<input type="text" data-arr="features" data-idx="' + f + '" data-prop="recharge" value="' + utils.escapeHtml(ft.recharge) + '" placeholder="Recarga (Curto/Longo)" style="width:130px;">' +
              '</div>' +
              '<textarea data-arr="features" data-idx="' + f + '" data-prop="description" placeholder="Descrição / regras..." style="min-height:52px;">' + utils.escapeHtml(ft.description) + '</textarea>' +
            '</div>';
        }
      }
      featHtml = '<div id="sheet-features-list">' + featItemsHtml + '</div>' +
        '<p id="sheet-feat-empty" class="muted' + (visibleFeats > 0 ? ' hidden' : '') + '">Nenhuma habilidade/magia encontrada no filtro.</p>';
    }

    var spAb = stateMod.detectDefaultSpellAbility(ch);
    var spDc = stateMod.getSpellSaveDc(ch, spAb);
    var spAtk = stateMod.getSpellAttackBonus(ch, spAb) + getExhaustionPenalty(ch);
    var spAbOpts = '';
    for (var sa = 0; sa < stateMod.ABILITIES.length; sa++) {
      var abItem = stateMod.ABILITIES[sa];
      spAbOpts += '<option value="' + abItem.key + '"' + (spAb === abItem.key ? ' selected' : '') + '>' + abItem.label + '</option>';
    }

    return '' +
      '<div class="card">' +
        '<div class="card-header">' +
          '<h3 class="card-title">Ataques &amp; Maestrias de Arma</h3>' +
          '<button type="button" class="btn btn-sm btn-primary" data-sheet-action="add-attack">+ Ataque</button>' +
        '</div>' +
        atkHtml +
      '</div>' +
      '<div class="grid-2">' +
        '<div class="card">' +
          '<div class="card-header"><h3 class="card-title">Espaços de Magia</h3><span class="muted">Toque nos quadrados para gastar</span></div>' +
          '<div class="spell-stats-strip row-between" style="flex-wrap:wrap;">' +
            '<div class="row-wrap">' +
              '<span class="muted">Atributo:</span>' +
              '<select data-spell-ability="1" style="width:78px; padding:3px 6px; min-height:30px;">' + spAbOpts + '</select>' +
              '<span class="badge badge-gold">CD Magia: <strong id="sheet-spell-dc">' + spDc + '</strong></span>' +
            '</div>' +
            '<button type="button" id="sheet-spell-atk-btn" class="btn btn-xs btn-arcane" data-sheet-action="roll-spell-atk">&#127922; Ataque Mágico: ' + utils.formatMod(spAtk) + '</button>' +
          '</div>' +
          slotsHtml +
        '</div>' +
        '<div class="card">' +
          '<div class="card-header" style="flex-wrap:wrap;">' +
            '<h3 class="card-title">Habilidades, Magias &amp; Personalizado</h3>' +
            '<div class="row-wrap">' +
              '<button type="button" class="btn btn-xs btn-ghost ' + (featCardMode ? 'is-active' : '') + '" data-sheet-action="toggle-feat-mode">' + (featCardMode ? '&#9998; Editar' : '&#127183; Modo Cartas') + '</button>' +
              '<button type="button" class="btn btn-sm btn-primary" data-sheet-action="add-feature">+ Habilidade</button>' +
            '</div>' +
          '</div>' +
          (ch.features.length > 0 ? '<div class="field-group"><input id="sheet-feat-filter" type="text" value="' + utils.escapeHtml(featFilter) + '" placeholder="Filtrar magias/habilidades..."></div>' : '') +
          featHtml +
        '</div>' +
      '</div>';
  }

  function renderBagAndNotesSection(ch) {
    var invHtml = '';
    if (ch.inventory.length === 0) {
      invHtml = '<p class="muted">Mochila vazia. Adicione equipamentos, poções ou itens personalizados.</p>';
    } else {
      for (var i = 0; i < ch.inventory.length; i++) {
        var item = ch.inventory[i];
        var isConsumable = isConsumableItem(item);
        invHtml += '' +
          '<div class="entry-card">' +
            '<div class="entry-card-top">' +
              '<input type="text" data-arr="inventory" data-idx="' + i + '" data-prop="name" value="' + utils.escapeHtml(item.name) + '" placeholder="Nome do item" style="font-weight:700; flex:1 1 auto; margin-right:8px;">' +
              '<div class="row-wrap">' +
                (isConsumable ? '<button type="button" class="btn btn-xs btn-heal" data-inv-use="' + i + '">&#129514; Usar</button>' : '') +
                '<button type="button" class="btn btn-xs" data-inv-qty="-1" data-idx="' + i + '">-</button>' +
                '<span class="badge">x' + utils.toInt(item.qty, 1) + '</span>' +
                '<button type="button" class="btn btn-xs" data-inv-qty="1" data-idx="' + i + '">+</button>' +
                '<button type="button" class="btn btn-xs btn-ghost ' + (item.attuned ? 'is-active' : '') + '" data-inv-attune="' + i + '">' + (item.attuned ? 'Sintonizado' : 'Sintonizar') + '</button>' +
                '<button type="button" class="btn btn-xs btn-ghost" data-del-arr="inventory" data-idx="' + i + '">&#10005;</button>' +
              '</div>' +
            '</div>' +
            '<div class="grid-2">' +
              '<input type="text" data-arr="inventory" data-idx="' + i + '" data-prop="tag" value="' + utils.escapeHtml(item.tag) + '" placeholder="Tipo/Raridade (ex: Mágico Personalizado)">' +
              '<input type="text" data-arr="inventory" data-idx="' + i + '" data-prop="notes" value="' + utils.escapeHtml(item.notes) + '" placeholder="Efeito, peso, cargas...">' +
            '</div>' +
          '</div>';
      }
    }

    var cur = ch.currency || { pc: 0, pp: 0, pe: 0, po: 0, pl: 0 };
    return '' +
      '<div class="grid-2">' +
        '<div class="card">' +
          '<div class="card-header">' +
            '<h3 class="card-title">Inventário &amp; Itens Personalizados</h3>' +
            '<button type="button" class="btn btn-sm btn-primary" data-sheet-action="add-item">+ Item</button>' +
          '</div>' +
          '<div class="row-wrap" style="margin-bottom:10px;">' +
            '<span class="badge">PC <input type="number" min="0" data-currency="pc" value="' + cur.pc + '" style="width:54px; display:inline-block; padding:2px 5px; margin-left:3px;"></span>' +
            '<span class="badge">PP <input type="number" min="0" data-currency="pp" value="' + cur.pp + '" style="width:54px; display:inline-block; padding:2px 5px; margin-left:3px;"></span>' +
            '<span class="badge">PE <input type="number" min="0" data-currency="pe" value="' + cur.pe + '" style="width:54px; display:inline-block; padding:2px 5px; margin-left:3px;"></span>' +
            '<span class="badge badge-gold">PO <input type="number" min="0" data-currency="po" value="' + cur.po + '" style="width:60px; display:inline-block; padding:2px 5px; margin-left:3px;"></span>' +
            '<span class="badge">PL <input type="number" min="0" data-currency="pl" value="' + cur.pl + '" style="width:54px; display:inline-block; padding:2px 5px; margin-left:3px;"></span>' +
          '</div>' +
          invHtml +
        '</div>' +
        '<div class="card">' +
          '<div class="card-header"><h3 class="card-title">Anotações do Personagem</h3><span class="muted">Salvo automaticamente</span></div>' +
          '<textarea data-char-field="notes" placeholder="História, aliados, pistas da sessão, poderes especiais..." style="min-height:180px;">' + utils.escapeHtml(ch.notes) + '</textarea>' +
          '<div style="margin-top:12px; padding-top:10px; border-top:1px solid var(--border-color);">' +
            '<h4 style="font-size:14px; margin-bottom:6px;">Proficiências &amp; Idiomas</h4>' +
            '<div class="field-group">' +
              '<label class="field-label">Idiomas</label>' +
              '<input type="text" data-char-field="languages" value="' + utils.escapeHtml(ch.languages || '') + '" placeholder="Ex: Comum, Élfico, Anão">' +
            '</div>' +
            '<div class="field-group" style="margin-bottom:0;">' +
              '<label class="field-label">Armaduras, Armas &amp; Ferramentas</label>' +
              '<textarea data-char-field="proficiencies" placeholder="Armaduras leves, escudos, ferramentas de ladrão..." style="min-height:74px;">' + utils.escapeHtml(ch.proficiencies || '') + '</textarea>' +
            '</div>' +
          '</div>' +
        '</div>' +
      '</div>';
  }

  function render() {
    var main = document.getElementById('app-main');
    if (!main) return;
    var ch = getActiveCharacter();
    if (!ch) {
      main.innerHTML = '<div class="card"><p class="muted">Nenhum personagem selecionado. Clique em "+ Personagem" acima.</p></div>';
      return;
    }

    var html = '' +
      (DND.uiDmTools && DND.uiDmTools.renderPlayerWorldAndClocksBar ? DND.uiDmTools.renderPlayerWorldAndClocksBar() : '') +
      renderCombatBanner() +
      (DND.uiDmTools ? DND.uiDmTools.renderPlayerHandoutChips() : '') +
      (DND.uiLoot ? DND.uiLoot.renderPlayerLootBanner(ch) : '') +
      (DND.uiShops ? DND.uiShops.renderPlayerShopBanner(ch) : '') +
      renderHeaderCard(ch) +
      renderCombatStrip(ch) +
      '<div class="subtabs">' +
        '<button type="button" class="btn btn-sm btn-ghost ' + (sheetSubTab === 'main' ? 'is-active' : '') + '" data-subtab="main">&#128220; Atributos &amp; Perícias</button>' +
        '<button type="button" class="btn btn-sm btn-ghost ' + (sheetSubTab === 'combat' ? 'is-active' : '') + '" data-subtab="combat">&#9876; Ataques, Magias &amp; Habilidades</button>' +
        '<button type="button" class="btn btn-sm btn-ghost ' + (sheetSubTab === 'bag' ? 'is-active' : '') + '" data-subtab="bag">&#127890; Inventário &amp; Notas</button>' +
      '</div>';

    if (sheetSubTab === 'main') {
      html += renderMainStatsSection(ch);
    } else if (sheetSubTab === 'combat') {
      html += renderCombatAndMagicSection(ch);
    } else {
      html += renderBagAndNotesSection(ch);
    }

    main.innerHTML = html;

    var tabMini = document.getElementById('tab-hp-' + ch.id);
    if (tabMini) {
      tabMini.textContent = ch.hp + '/' + ch.hpMax;
    }
    var tabName = document.getElementById('tab-name-' + ch.id);
    if (tabName) {
      tabName.textContent = ch.name || 'Personagem';
    }
  }

  function handleMainClick(ev) {
    var ch = getActiveCharacter();
    if (!ch) return;

    var target = ev.target;
    while (target && target !== document.getElementById('app-main')) {
      if (target.tagName === 'BUTTON') break;
      target = target.parentNode;
    }
    if (!target || target.tagName !== 'BUTTON') return;

    var subtab = target.getAttribute('data-subtab');
    if (subtab) {
      sheetSubTab = subtab;
      render();
      return;
    }

    if (DND.uiLoot && DND.uiLoot.handlePlayerClaimClick(target, ch)) {
      return;
    }
    if (DND.uiShops && DND.uiShops.handlePlayerBuyClick(target, ch)) {
      return;
    }
    if (DND.uiDmTools && DND.uiDmTools.handlePlayerHandoutClick(target)) {
      return;
    }

    var hpDelta = target.getAttribute('data-hp-delta');
    if (hpDelta !== null) {
      var d = utils.toInt(hpDelta, 0);
      if (d < 0) {
        var remDmg = Math.abs(d);
        var totalDmg = remDmg;
        if (ch.hpTemp > 0) {
          var absorbed = Math.min(ch.hpTemp, remDmg);
          ch.hpTemp -= absorbed;
          remDmg -= absorbed;
        }
        ch.hp = Math.max(0, ch.hp - remDmg);
        if (totalDmg > 0 && ch.concentration && ch.concentration.active) {
          pendingConcCheck = {
            charId: ch.id,
            dc: stateMod.getConcentrationDc(totalDmg),
            spell: ch.concentration.spell || 'Magia'
          };
        }
      } else if (d > 0) {
        ch.hp = utils.clampNum(ch.hp + d, 0, Math.max(1, ch.hpMax));
      }
      touchChar(ch, true);
      render();
      return;
    }

    var cond = target.getAttribute('data-toggle-cond');
    if (cond !== null) {
      var idx = ch.conditions.indexOf(cond);
      if (idx === -1) ch.conditions.push(cond);
      else ch.conditions.splice(idx, 1);
      touchChar(ch, true);
      render();
      return;
    }

    var dsType = target.getAttribute('data-ds-type');
    if (dsType) {
      var val = utils.toInt(target.getAttribute('data-ds-val'), 1);
      ch.deathSaves[dsType] = ch.deathSaves[dsType] === val ? val - 1 : val;
      touchChar(ch, true);
      render();
      return;
    }

    var rollAb = target.getAttribute('data-roll-ability');
    if (rollAb) {
      var m = utils.mod(ch.abilities[rollAb]) + getExhaustionPenalty(ch);
      var formula = '1d20' + (m === 0 ? '' : (m > 0 ? '+' + m : String(m)));
      DND.uiDice.quickRoll(formula, 'Teste de ' + rollAb.toUpperCase(), ch.name);
      return;
    }

    var togSave = target.getAttribute('data-toggle-save');
    if (togSave) {
      ch.saves[togSave] = ch.saves[togSave] ? 0 : 1;
      touchChar(ch, true);
      render();
      return;
    }

    var rollSave = target.getAttribute('data-roll-save');
    if (rollSave) {
      var st = stateMod.getSaveTotal(ch, rollSave);
      DND.uiDice.quickRoll('1d20' + (st === 0 ? '' : (st > 0 ? '+' + st : String(st))), 'Salvaguarda ' + rollSave.toUpperCase(), ch.name);
      return;
    }

    var cycSkill = target.getAttribute('data-cycle-skill');
    if (cycSkill) {
      ch.skills[cycSkill] = (utils.toInt(ch.skills[cycSkill], 0) + 1) % 3;
      touchChar(ch, true);
      render();
      return;
    }

    var rollSkill = target.getAttribute('data-roll-skill');
    if (rollSkill) {
      var skObj = null;
      for (var i = 0; i < stateMod.SKILLS.length; i++) {
        if (stateMod.SKILLS[i].key === rollSkill) {
          skObj = stateMod.SKILLS[i];
          break;
        }
      }
      if (skObj) {
        var skTot = stateMod.getSkillTotal(ch, skObj);
        DND.uiDice.quickRoll('1d20' + (skTot === 0 ? '' : (skTot > 0 ? '+' + skTot : String(skTot))), skObj.label, ch.name);
      }
      return;
    }

    var atkHitIdx = target.getAttribute('data-roll-atk-hit');
    if (atkHitIdx !== null) {
      var atkH = ch.attacks[utils.toInt(atkHitIdx, 0)];
      if (atkH) {
        var b = String(atkH.bonus || '+0').trim();
        var exhPen = getExhaustionPenalty(ch);
        var atkFormula = '1d20';
        if (/^[+-]?\d+$/.test(b)) {
          var totalBonus = parseInt(b, 10) + exhPen;
          atkFormula += totalBonus === 0 ? '' : (totalBonus > 0 ? '+' + totalBonus : String(totalBonus));
        } else {
          if (b && b.charAt(0) !== '+' && b.charAt(0) !== '-') b = '+' + b;
          atkFormula += b + (exhPen < 0 ? String(exhPen) : '');
        }
        DND.uiDice.quickRoll(atkFormula, 'Acerto: ' + atkH.name, ch.name);
      }
      return;
    }

    var atkDmgIdx = target.getAttribute('data-roll-atk-dmg');
    if (atkDmgIdx !== null) {
      var atkD = ch.attacks[utils.toInt(atkDmgIdx, 0)];
      if (atkD) {
        DND.uiDice.quickRoll(atkD.damage || '1d6', 'Dano: ' + atkD.name, ch.name, 'normal');
      }
      return;
    }

    var slotKey = target.getAttribute('data-slot-key');
    if (slotKey) {
      var pip = utils.toInt(target.getAttribute('data-slot-pip'), 1);
      var slotObj = ch.spellSlots[slotKey];
      if (slotObj) {
        slotObj.used = slotObj.used === pip ? pip - 1 : pip;
        touchChar(ch, true);
        render();
      }
      return;
    }

    var featCast = target.getAttribute('data-feat-cast');
    if (featCast !== null) {
      var fcIdx = utils.toInt(featCast, -1);
      var ftCast = ch.features[fcIdx];
      if (ftCast) {
        if (utils.toInt(ftCast.maxUses, 0) > 0) {
          if (utils.toInt(ftCast.uses, 0) <= 0) {
            utils.showToast('Sem usos restantes de ' + ftCast.name + '.');
            return;
          }
          ftCast.uses -= 1;
          touchChar(ch, true);
        }
        var castEntry = {
          id: utils.uid('roll'),
          ts: Date.now(),
          roller: ch.name,
          label: 'Usou: ' + ftCast.name,
          formula: ftCast.category || 'Habilidade',
          mode: 'normal',
          rolls: [],
          total: '✨',
          isCrit: false,
          isFumble: false,
          secret: false
        };
        stateMod.addDiceRoll(castEntry);
        if (DND.sync) DND.sync.publishDiceRoll(castEntry);
        if (DND.sound) DND.sound.playAuto('heal');
        utils.showToast(ch.name + ' usou ' + ftCast.name + '!');
        render();
      }
      return;
    }

    var invUse = target.getAttribute('data-inv-use');
    if (invUse !== null) {
      var uIdx = utils.toInt(invUse, -1);
      var uItem = ch.inventory[uIdx];
      if (uItem && utils.toInt(uItem.qty, 0) > 0) {
        uItem.qty -= 1;
        var diceMatch = /(\d+d\d+(?:[+-]\d+)?)/i.exec(String(uItem.notes || ''));
        var lowName = (String(uItem.name || '') + ' ' + String(uItem.notes || '')).toLowerCase();
        var isHealItem = lowName.indexOf('cura') !== -1 || lowName.indexOf('healing') !== -1 || lowName.indexOf('pv') !== -1;

        if (diceMatch) {
          var uRoll = DND.uiDice.quickRoll(diceMatch[1], 'Usou: ' + uItem.name, ch.name, 'normal');
          if (uRoll && !uRoll.error && isHealItem) {
            ch.hp = Math.min(Math.max(1, ch.hpMax), ch.hp + Math.max(0, uRoll.total));
            if (DND.sound) DND.sound.playAuto('heal');
            utils.showToast(ch.name + ' recuperou ' + uRoll.total + ' PV com ' + uItem.name + '!');
          }
        } else {
          utils.showToast(ch.name + ' usou 1x ' + uItem.name + '.');
        }
        touchChar(ch, true);
        render();
      }
      return;
    }

    var featUse = target.getAttribute('data-feat-use');
    if (featUse !== null) {
      var fIdx = utils.toInt(target.getAttribute('data-idx'), 0);
      var ft = ch.features[fIdx];
      if (ft) {
        ft.uses = utils.clampNum(utils.toInt(ft.uses, 0) + utils.toInt(featUse, 0), 0, Math.max(0, utils.toInt(ft.maxUses, 0)));
        touchChar(ch, true);
        render();
      }
      return;
    }

    var invQty = target.getAttribute('data-inv-qty');
    if (invQty !== null) {
      var iIdx = utils.toInt(target.getAttribute('data-idx'), 0);
      var itm = ch.inventory[iIdx];
      if (itm) {
        itm.qty = Math.max(0, utils.toInt(itm.qty, 1) + utils.toInt(invQty, 0));
        touchChar(ch, true);
        render();
      }
      return;
    }

    var invAtt = target.getAttribute('data-inv-attune');
    if (invAtt !== null) {
      var aIdx = utils.toInt(invAtt, 0);
      if (ch.inventory[aIdx]) {
        ch.inventory[aIdx].attuned = !ch.inventory[aIdx].attuned;
        touchChar(ch, true);
        render();
      }
      return;
    }

    var delArr = target.getAttribute('data-del-arr');
    if (delArr && Array.isArray(ch[delArr])) {
      var dIdx = utils.toInt(target.getAttribute('data-idx'), -1);
      if (dIdx >= 0) {
        ch[delArr].splice(dIdx, 1);
        touchChar(ch, true);
        render();
      }
      return;
    }

    var action = target.getAttribute('data-sheet-action');
    if (action === 'toggle-inspiration') {
      ch.heroicInspiration = !ch.heroicInspiration;
      touchChar(ch, true);
      render();
    } else if (action === 'apply-dmg' || action === 'apply-heal') {
      var amtEl = document.getElementById('sheet-hp-custom-amt');
      var amt = Math.abs(utils.toInt(amtEl ? amtEl.value : 0, 0));
      if (amt > 0) {
        if (action === 'apply-dmg') {
          var rem = amt;
          if (ch.hpTemp > 0) {
            var absorbed = Math.min(ch.hpTemp, rem);
            ch.hpTemp -= absorbed;
            rem -= absorbed;
          }
          ch.hp = Math.max(0, ch.hp - rem);
          if (ch.concentration && ch.concentration.active) {
            pendingConcCheck = {
              charId: ch.id,
              dc: stateMod.getConcentrationDc(amt),
              spell: ch.concentration.spell || 'Magia'
            };
          }
        } else {
          ch.hp = Math.min(Math.max(1, ch.hpMax), ch.hp + amt);
        }
        touchChar(ch, true);
        render();
      }
    } else if (action === 'toggle-conc') {
      if (!ch.concentration) ch.concentration = { active: false, spell: '' };
      ch.concentration.active = !ch.concentration.active;
      if (!ch.concentration.active) pendingConcCheck = null;
      touchChar(ch, true);
      render();
    } else if (action === 'roll-conc-check') {
      var conSave = stateMod.getSaveTotal(ch, 'con');
      var dc = pendingConcCheck && pendingConcCheck.charId === ch.id ? pendingConcCheck.dc : 10;
      var cRoll = DND.uiDice.quickRoll('1d20' + (conSave === 0 ? '' : (conSave > 0 ? '+' + conSave : String(conSave))), 'Concentração (CD ' + dc + ')', ch.name);
      if (cRoll && !cRoll.error) {
        if (cRoll.total >= dc) {
          utils.showToast('Concentração mantida! (' + cRoll.total + ' vs CD ' + dc + ')');
          pendingConcCheck = null;
        } else {
          utils.showToast('Concentração perdida! (' + cRoll.total + ' vs CD ' + dc + ')');
          ch.concentration.active = false;
          pendingConcCheck = null;
          touchChar(ch, true);
        }
        render();
      }
    } else if (action === 'conc-keep') {
      pendingConcCheck = null;
      render();
    } else if (action === 'conc-lose') {
      if (ch.concentration) ch.concentration.active = false;
      pendingConcCheck = null;
      touchChar(ch, true);
      render();
    } else if (action === 'roll-init') {
      var initB = stateMod.getInitiativeTotal(ch);
      DND.uiDice.quickRoll('1d20' + (initB === 0 ? '' : (initB > 0 ? '+' + initB : String(initB))), 'Iniciativa', ch.name);
    } else if (action === 'roll-death-save') {
      var dsExh = getExhaustionPenalty(ch);
      var dsFormula = '1d20' + (dsExh < 0 ? String(dsExh) : '');
      var r = DND.uiDice.quickRoll(dsFormula, 'Salvaguarda contra a Morte', ch.name);
      if (r && !r.error) {
        if (r.isCrit) {
          ch.hp = Math.max(1, ch.hp);
          ch.deathSaves = { ok: 0, fail: 0 };
        } else if (r.isFumble) {
          ch.deathSaves.fail = Math.min(3, ch.deathSaves.fail + 2);
        } else if (r.total >= 10) {
          ch.deathSaves.ok = Math.min(3, ch.deathSaves.ok + 1);
        } else {
          ch.deathSaves.fail = Math.min(3, ch.deathSaves.fail + 1);
        }
        touchChar(ch, true);
        render();
      }
    } else if (action === 'add-custom-cond') {
      var condInp = document.getElementById('sheet-custom-cond');
      var txt = condInp ? condInp.value.trim() : '';
      if (txt && ch.conditions.indexOf(txt) === -1) {
        ch.conditions.push(txt);
        touchChar(ch, true);
        render();
      }
    } else if (action === 'level-up') {
      if (DND.uiLevelUp) DND.uiLevelUp.openLevelUp(ch.id);
    } else if (action === 'roll-spell-atk') {
      var atkB = stateMod.getSpellAttackBonus(ch) + getExhaustionPenalty(ch);
      DND.uiDice.quickRoll('1d20' + (atkB === 0 ? '' : (atkB > 0 ? '+' + atkB : String(atkB))), 'Ataque Mágico', ch.name);
    } else if (action === 'export-char') {
      var charJson = stateMod.exportCharacterJson(ch.id);
      if (!charJson) return;
      var cBlob = new Blob([charJson], { type: 'application/json' });
      var cUrl = URL.createObjectURL(cBlob);
      var cLink = document.createElement('a');
      cLink.href = cUrl;
      var slug = String(ch.name || 'ficha').toLowerCase().replace(/[^a-z0-9]+/g, '-');
      cLink.download = 'ficha-' + (slug || 'personagem') + '.json';
      document.body.appendChild(cLink);
      cLink.click();
      document.body.removeChild(cLink);
      setTimeout(function () { URL.revokeObjectURL(cUrl); }, 1000);
      utils.showToast('Ficha exportada: ' + ch.name);
    } else if (action === 'trigger-import-char') {
      var impFileInp = document.getElementById('sheet-import-char-file');
      if (impFileInp) impFileInp.click();
    } else if (action === 'toggle-feat-mode') {
      featCardMode = !featCardMode;
      render();
    } else if (action === 'short-rest') {
      if (DND.uiLevelUp) {
        DND.uiLevelUp.openShortRest(ch.id);
      }
    } else if (action === 'long-rest') {
      ch.hp = ch.hpMax;
      ch.hpTemp = 0;
      ch.deathSaves = { ok: 0, fail: 0 };
      ch.exhaustion = Math.max(0, utils.toInt(ch.exhaustion, 0) - 1);
      ch.hitDiceUsed = 0;
      if (!ch.concentration) ch.concentration = { active: false, spell: '' };
      ch.concentration.active = false;
      pendingConcCheck = null;
      for (var k in ch.spellSlots) {
        if (Object.prototype.hasOwnProperty.call(ch.spellSlots, k)) {
          ch.spellSlots[k].used = 0;
        }
      }
      for (var lf = 0; lf < ch.features.length; lf++) {
        ch.features[lf].uses = ch.features[lf].maxUses;
      }
      touchChar(ch, true);
      if (DND.sound) DND.sound.playAuto('heal');
      utils.showToast('Descanso Longo aplicado para ' + ch.name);
      render();
    } else if (action === 'upload-avatar') {
      var avFileInp = document.getElementById('sheet-avatar-file');
      if (avFileInp) avFileInp.click();
    } else if (action === 'add-attack') {
      ch.attacks.push({ id: utils.uid('atk'), name: 'Novo Ataque', bonus: '+3', damage: '1d6+1', mastery: '', notes: '' });
      touchChar(ch, true);
      render();
    } else if (action === 'add-feature') {
      ch.features.push({ id: utils.uid('feat'), name: 'Nova Habilidade', category: 'Personalizado', uses: 1, maxUses: 1, recharge: 'Descanso Longo', description: '' });
      touchChar(ch, true);
      render();
    } else if (action === 'add-item') {
      ch.inventory.push({ id: utils.uid('inv'), name: 'Novo Item', qty: 1, tag: 'Equipamento', attuned: false, notes: '' });
      touchChar(ch, true);
      render();
    } else if (action === 'delete-char') {
      if (stateMod.data.characters.length <= 1) {
        utils.showToast('Mantenha pelo menos 1 personagem na mesa.');
        return;
      }
      if (confirm('Excluir a ficha de "' + ch.name + '"?')) {
        var deletedId = ch.id;
        stateMod.data.characters = stateMod.data.characters.filter(function (c) { return c.id !== deletedId; });
        stateMod.data.settings.activeTab = stateMod.data.settings.role === 'dm'
          ? 'dm'
          : stateMod.data.characters[0].id;
        stateMod.save();
        if (DND.sync) DND.sync.publishCharacterDelete(deletedId);
        stateMod.emit('change', { source: 'local_delete' });
      }
    }
  }

  function handleMainInput(ev) {
    var ch = getActiveCharacter();
    if (!ch) return;
    var el = ev.target;
    if (!el || !el.getAttribute) return;

    var field = el.getAttribute('data-char-field');
    if (field) {
      ch[field] = el.value;
      if (field === 'name') {
        var tabLabel = document.getElementById('tab-name-' + ch.id);
        if (tabLabel) tabLabel.textContent = el.value || 'Sem Nome';
      }
      touchChar(ch, false);
      return;
    }

    var intField = el.getAttribute('data-char-int');
    if (intField) {
      ch[intField] = utils.toInt(el.value, intField === 'level' || intField === 'hpMax' ? 1 : 0);
      if (intField === 'level') ch.level = utils.clampNum(ch.level, 1, 30);
      if (intField === 'exhaustion') ch.exhaustion = utils.clampNum(ch.exhaustion, 0, 6);
      if (intField === 'hpMax') ch.hpMax = Math.max(1, ch.hpMax);
      if (intField === 'hp') ch.hp = Math.max(0, ch.hp);
      if (intField === 'hpTemp') ch.hpTemp = Math.max(0, ch.hpTemp);
      if (intField === 'xp') ch.xp = Math.max(0, ch.xp);
      updateComputedReadouts(ch);
      touchChar(ch, false);
      return;
    }

    var abKey = el.getAttribute('data-char-ability');
    if (abKey) {
      ch.abilities[abKey] = utils.clampNum(utils.toInt(el.value, 10), 1, 30);
      updateComputedReadouts(ch);
      touchChar(ch, false);
      return;
    }

    if (el.getAttribute('data-char-prof-override')) {
      ch.profOverride = el.value.trim() === '' ? null : utils.toInt(el.value, 2);
      updateComputedReadouts(ch);
      touchChar(ch, false);
      return;
    }

    var arrName = el.getAttribute('data-arr');
    if (arrName && Array.isArray(ch[arrName])) {
      var idx = utils.toInt(el.getAttribute('data-idx'), 0);
      var prop = el.getAttribute('data-prop');
      if (ch[arrName][idx]) {
        ch[arrName][idx][prop] = el.value;
        if (arrName === 'attacks') {
          if (prop === 'bonus') {
            var hitBtn = document.getElementById('atk-hit-btn-' + idx);
            if (hitBtn) hitBtn.textContent = 'Acerto ' + (el.value || '+0');
          } else if (prop === 'damage') {
            var dmgBtn = document.getElementById('atk-dmg-btn-' + idx);
            if (dmgBtn) dmgBtn.textContent = 'Dano ' + (el.value || '1d6');
          }
        }
        touchChar(ch, false);
      }
      return;
    }

    var arrIntName = el.getAttribute('data-arr-int');
    if (arrIntName && Array.isArray(ch[arrIntName])) {
      var iIdx = utils.toInt(el.getAttribute('data-idx'), 0);
      var iProp = el.getAttribute('data-prop');
      if (ch[arrIntName][iIdx]) {
        ch[arrIntName][iIdx][iProp] = Math.max(0, utils.toInt(el.value, 0));
        if (arrIntName === 'features' && iProp === 'maxUses') {
          if (ch.features[iIdx].uses > ch.features[iIdx].maxUses) {
            ch.features[iIdx].uses = ch.features[iIdx].maxUses;
          }
          var fBadge = document.getElementById('feat-uses-badge-' + iIdx);
          if (fBadge) {
            fBadge.textContent = 'Usos: ' + ch.features[iIdx].uses + '/' + ch.features[iIdx].maxUses;
          }
        }
        touchChar(ch, false);
      }
      return;
    }

    var curKey = el.getAttribute('data-currency');
    if (curKey) {
      ch.currency[curKey] = Math.max(0, utils.toInt(el.value, 0));
      touchChar(ch, false);
      return;
    }

    var slotMaxKey = el.getAttribute('data-slot-max');
    if (slotMaxKey) {
      var maxCap = slotMaxKey === 'pact' ? 6 : 9;
      var maxVal = utils.clampNum(utils.toInt(el.value, 0), 0, maxCap);
      if (!ch.spellSlots[slotMaxKey]) ch.spellSlots[slotMaxKey] = { used: 0, max: 0 };
      ch.spellSlots[slotMaxKey].max = maxVal;
      if (ch.spellSlots[slotMaxKey].used > maxVal) ch.spellSlots[slotMaxKey].used = maxVal;
      var pipsWrap = document.getElementById('slot-pips-' + slotMaxKey);
      if (pipsWrap) {
        pipsWrap.innerHTML = buildSlotPipsHtml(slotMaxKey, ch.spellSlots[slotMaxKey]);
      }
      touchChar(ch, false);
      return;
    }

    if (el.getAttribute('data-pact-level')) {
      ch.spellSlots.pact.level = utils.clampNum(utils.toInt(el.value, 1), 1, 5);
      touchChar(ch, false);
      return;
    }

    if (el.id === 'sheet-feat-filter') {
      featFilter = el.value;
      filterFeaturesInPlace();
      return;
    }

    if (el.getAttribute('data-conc-spell')) {
      if (!ch.concentration) ch.concentration = { active: false, spell: '' };
      ch.concentration.spell = el.value;
      if (el.value.trim() && !ch.concentration.active) {
        ch.concentration.active = true;
      }
      touchChar(ch, false);
    }
  }

  function bindEvents() {
    var main = document.getElementById('app-main');
    if (!main) return;
    main.addEventListener('click', function (ev) {
      var tab = stateMod.data.settings.activeTab;
      if (tab !== 'dm' && tab !== 'map') {
        handleMainClick(ev);
      }
    });
    main.addEventListener('input', function (ev) {
      var tab = stateMod.data.settings.activeTab;
      if (tab !== 'dm' && tab !== 'map') {
        handleMainInput(ev);
      }
    });
    main.addEventListener('change', function (ev) {
      var tab = stateMod.data.settings.activeTab;
      if (tab === 'dm' || tab === 'map') return;
      var el = ev.target;
      if (!el) return;
      if (el.getAttribute && el.getAttribute('data-spell-ability')) {
        var chSp = getActiveCharacter();
        if (chSp) {
          chSp.spellAbility = el.value;
          touchChar(chSp, true);
          render();
        }
        return;
      }
      if (el.id === 'sheet-import-char-file' && el.files && el.files[0]) {
        var reader = new FileReader();
        reader.onload = function (loadEv) {
          try {
            var impChar = stateMod.importCharacterJson(loadEv.target.result);
            if (DND.sync && impChar) DND.sync.publishCharacterAdd(impChar);
            utils.showToast('Ficha importada: ' + (impChar ? impChar.name : 'Personagem') + '!');
          } catch (err) {
            utils.showToast('Erro ao importar ficha: ' + err.message);
          }
        };
        reader.readAsText(el.files[0]);
        el.value = '';
        return;
      }
      if (el.id === 'sheet-avatar-file' && el.files && el.files[0]) {
        var ch = getActiveCharacter();
        var file = el.files[0];
        el.value = '';
        if (ch && DND.mapEngine && DND.uiMap) {
          DND.mapEngine.compressImageFile(file, 96, 0.72, true).then(function (dataUrl) {
            DND.uiMap.applyAvatarToCharacterAndTokens(ch.id, '', dataUrl);
            utils.showToast('Foto atualizada na ficha e no mapa!');
            render();
          }).catch(function (err) {
            utils.showToast('Erro na imagem: ' + err.message);
          });
        }
      }
    });
  }

  DND.uiSheet = {
    bindEvents: bindEvents,
    render: render
  };
})(typeof window !== 'undefined' ? window : global);
