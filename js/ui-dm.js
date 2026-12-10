/* ==========================================================================
   Interface do Painel do Mestre (DM) — Otimizado para iPad Air 1
   Inclui Visão Geral do Grupo, Rastreador de Iniciativa & Notas Privadas Locais
   ========================================================================== */
(function (root) {
  'use strict';

  var DND = root.DND = root.DND || {};
  var utils = DND.utils;
  var stateMod = DND.state;

  var activeDmNoteId = '';
  var dmSubTab = 'combat'; // 'combat' | 'loot' | 'tools'
  var expandedCombatNotes = {};

  function ensureActiveNote() {
    var notes = stateMod.data.dmNotes || [];
    if (notes.length === 0) {
      notes.push({ id: utils.uid('note'), title: 'Sessão 1', content: '' });
      stateMod.saveDmNotes();
    }
    var found = false;
    for (var i = 0; i < notes.length; i++) {
      if (notes[i].id === activeDmNoteId) {
        found = true;
        break;
      }
    }
    if (!found) {
      activeDmNoteId = notes[0].id;
    }
    for (var j = 0; j < notes.length; j++) {
      if (notes[j].id === activeDmNoteId) return notes[j];
    }
    return notes[0];
  }

  function syncCombatOut() {
    stateMod.save();
    if (DND.sync) {
      DND.sync.publishCombatUpdate();
    }
  }

  var debouncedCombatOut = utils.debounce(syncCombatOut, 350);

  function renderPartySection() {
    var chars = stateMod.data.characters || [];
    var cards = '';
    for (var i = 0; i < chars.length; i++) {
      var ch = chars[i];
      var pct = utils.clampNum(Math.round((ch.hp / Math.max(1, ch.hpMax)) * 100), 0, 100);
      var barCls = 'hp-bar-fill' + (pct <= 25 ? ' is-low' : (pct <= 55 ? ' is-mid' : ''));
      var condBadges = '';
      if (ch.concentration && ch.concentration.active) {
        condBadges += '<span class="badge badge-arcane">&#129504; Conc.: ' + utils.escapeHtml(ch.concentration.spell || 'Magia') + '</span> ';
      }
      for (var c = 0; c < ch.conditions.length; c++) {
        condBadges += '<span class="badge badge-danger">' + utils.escapeHtml(ch.conditions[c]) + '</span> ';
      }

      var safeCharId = utils.escapeHtml(ch.id);
      cards += '' +
        '<div class="party-card">' +
          '<div class="row-between">' +
            '<div>' +
              '<strong>' + utils.escapeHtml(ch.name) + '</strong>' +
              '<div class="muted">' + utils.escapeHtml(ch.className) + ' &bull; Nív ' + ch.level + '</div>' +
            '</div>' +
            '<button type="button" class="btn btn-xs btn-ghost" data-dm-open-char="' + safeCharId + '">Abrir Ficha</button>' +
          '</div>' +
          '<div class="row-between" style="margin-top:6px;">' +
            '<span id="dm-party-hp-' + safeCharId + '"><strong>' + ch.hp + '/' + ch.hpMax + '</strong>' + (ch.hpTemp > 0 ? ' (+' + ch.hpTemp + ')' : '') + ' PV</span>' +
            '<span class="muted">CA ' + ch.ac + ' &bull; Perc. ' + stateMod.getPassivePerception(ch) + (ch.heroicInspiration ? ' &bull; &#11088;' : '') + '</span>' +
          '</div>' +
          '<div class="hp-bar-track"><div class="' + barCls + '" style="width:' + pct + '%;"></div></div>' +
          '<div class="row-wrap">' +
            '<button type="button" class="btn btn-xs btn-danger" data-dm-char-hp="-5" data-char-id="' + safeCharId + '">-5</button>' +
            '<button type="button" class="btn btn-xs btn-danger" data-dm-char-hp="-1" data-char-id="' + safeCharId + '">-1</button>' +
            '<button type="button" class="btn btn-xs btn-heal" data-dm-char-hp="1" data-char-id="' + safeCharId + '">+1</button>' +
            '<button type="button" class="btn btn-xs btn-heal" data-dm-char-hp="5" data-char-id="' + safeCharId + '">+5</button>' +
          '</div>' +
          (condBadges ? '<div style="margin-top:6px;">' + condBadges + '</div>' : '') +
        '</div>';
    }

    return '' +
      '<div class="card">' +
        '<div class="card-header">' +
          '<h3 class="card-title">&#128737; Visão Geral do Grupo</h3>' +
          '<div class="row-wrap">' +
            '<button type="button" class="btn btn-sm btn-primary" data-dm-action="sync-all">&#128260; Sincronizar Mesa</button>' +
            '<button type="button" class="btn btn-sm" data-dm-action="add-char">+ Personagem</button>' +
          '</div>' +
        '</div>' +
        '<div class="party-grid">' + cards + '</div>' +
      '</div>';
  }

  function buildEncounterStripHtml(entries) {
    var info = stateMod.calculateEncounterDifficulty(entries, stateMod.data.characters);
    var diffCls = 'badge';
    if (info.difficulty === 'Baixo') diffCls = 'badge badge-heal';
    else if (info.difficulty === 'Moderado') diffCls = 'badge badge-gold';
    else if (info.difficulty === 'Alto' || info.difficulty === 'Mortal') diffCls = 'badge badge-danger';

    var unknownCrBadge = info.unknownCrCount > 0
      ? '<span class="badge badge-danger" title="Monstros sem ND válido não somam XP">&#9888; ' + info.unknownCrCount + ' sem ND</span>'
      : '';

    return '' +
      '<div class="encounter-xp-strip row-between" style="flex-wrap:wrap;">' +
        '<div class="row-wrap">' +
          '<span class="' + diffCls + '">Dificuldade 5.5e: ' + utils.escapeHtml(info.difficulty) + '</span>' +
          unknownCrBadge +
          '<span class="muted">Total: <strong>' + info.totalXp + ' XP</strong> &bull; Por PJ (' + info.pcCount + '): <strong>' + info.xpPerPc + ' XP</strong></span>' +
          '<span class="muted">(Orçamentos: Baixo ' + info.lowBudget + ' / Mod ' + info.moderateBudget + ' / Alto ' + info.highBudget + ')</span>' +
        '</div>' +
        '<button type="button" class="btn btn-xs btn-primary" data-dm-action="award-xp" data-xp-amount="' + info.xpPerPc + '"' + (info.xpPerPc <= 0 ? ' disabled' : '') + '>&#127942; Dar XP ao Grupo (+' + info.xpPerPc + ')</button>' +
      '</div>';
  }

  function refreshEncounterStripDom() {
    var el = document.getElementById('encounter-xp-strip');
    if (el) {
      el.innerHTML = buildEncounterStripHtml((stateMod.data.combat && stateMod.data.combat.entries) || []);
    }
  }

  function renderCombatTrackerSection() {
    var combat = stateMod.data.combat || { round: 1, activeIndex: 0, entries: [] };
    var entries = combat.entries || [];

    var rowsHtml = '';
    if (entries.length === 0) {
      rowsHtml = '<p class="muted">Nenhum combatente ainda. Use "+ Puxar Grupo" ou "+ Monstro/NPC" para iniciar um encontro.</p>';
    } else {
      for (var i = 0; i < entries.length; i++) {
        var e = entries[i];
        var isActive = i === combat.activeIndex;
        var rowCls = 'combat-row' + (isActive ? ' is-active-turn' : '') + (e.visibleToPlayers === false ? ' is-hidden-player' : '');
        rowsHtml += '' +
          '<div class="' + rowCls + '">' +
            '<div class="row-between" style="flex-wrap:wrap;">' +
              '<div class="row-wrap" style="flex:1 1 220px;">' +
                '<input type="number" data-cmb-idx="' + i + '" data-cmb-int="init" value="' + e.init + '" title="Iniciativa" style="width:58px; font-weight:700; text-align:center;">' +
                '<input type="text" data-cmb-idx="' + i + '" data-cmb-field="name" value="' + utils.escapeHtml(e.name) + '" style="flex:1 1 130px; min-width:110px; font-weight:700;">' +
                '<span class="badge">' + (e.type === 'pc' ? 'PJ' : 'NPC') + '</span>' +
              '</div>' +
              '<div class="row-wrap">' +
                '<span class="muted">PV:</span>' +
                '<input type="number" data-cmb-idx="' + i + '" data-cmb-int="hp" value="' + e.hp + '" style="width:60px; text-align:center;">' +
                '<span class="muted">/</span>' +
                '<input type="number" data-cmb-idx="' + i + '" data-cmb-int="hpMax" value="' + e.hpMax + '" style="width:60px; text-align:center;">' +
                '<button type="button" class="btn btn-xs btn-danger" data-cmb-hp="-5" data-idx="' + i + '">-5</button>' +
                '<button type="button" class="btn btn-xs btn-danger" data-cmb-hp="-1" data-idx="' + i + '">-1</button>' +
                '<button type="button" class="btn btn-xs btn-heal" data-cmb-hp="1" data-idx="' + i + '">+1</button>' +
                '<button type="button" class="btn btn-xs btn-heal" data-cmb-hp="5" data-idx="' + i + '">+5</button>' +
                '<span class="muted">CA</span>' +
                '<input type="number" data-cmb-idx="' + i + '" data-cmb-int="ac" value="' + e.ac + '" style="width:52px; text-align:center;">' +
                (e.type !== 'pc' ? (
                  '<span class="muted">ND</span>' +
                  '<input type="text" data-cmb-idx="' + i + '" data-cmb-field="cr" value="' + utils.escapeHtml(e.cr || '') + '" placeholder="1/4" style="width:48px; text-align:center;">'
                ) : '') +
              '</div>' +
            '</div>' +
            '<div class="row-between" style="margin-top:6px; flex-wrap:wrap;">' +
              '<div class="row-wrap">' +
                '<button type="button" class="btn btn-xs btn-ghost ' + (e.visibleToPlayers !== false ? 'is-active' : '') + '" data-cmb-toggle="visibleToPlayers" data-idx="' + i + '">' +
                  (e.visibleToPlayers !== false ? '&#128065; Visível aos Jogadores' : '&#128683; Oculto dos Jogadores') +
                '</button>' +
                '<button type="button" class="btn btn-xs btn-ghost ' + (e.showHpToPlayers ? 'is-active' : '') + '" data-cmb-toggle="showHpToPlayers" data-idx="' + i + '">' +
                  (e.showHpToPlayers ? '&#10084; PV Numérico Visível' : '&#128154; Só Status (Ferido/Crítico)') +
                '</button>' +
                '<button type="button" class="btn btn-xs btn-ghost" data-cmb-set-turn="' + i + '">Definir Turno</button>' +
                '<button type="button" class="btn btn-xs btn-ghost ' + (expandedCombatNotes[e.id] ? 'is-active' : '') + '" data-cmb-toggle-notes="' + utils.escapeHtml(e.id) + '">&#128203; Ficha / Notas</button>' +
              '</div>' +
              '<button type="button" class="btn btn-xs btn-danger" data-cmb-del="' + i + '">Remover</button>' +
            '</div>' +
            (expandedCombatNotes[e.id] ? (
              '<div class="combat-notes-panel">' +
                '<label class="field-label">Ficha / Notas Privadas (só Mestre)</label>' +
                '<textarea data-cmb-idx="' + i + '" data-cmb-field="notes" placeholder="Ataques, PV, habilidades do monstro..." style="min-height:92px;">' + utils.escapeHtml(e.notes || '') + '</textarea>' +
              '</div>'
            ) : '') +
          '</div>';
      }
    }

    var timers = Array.isArray(combat.timers) ? combat.timers : [];
    var timersHtml = '';
    for (var ti = 0; ti < timers.length; ti++) {
      var tm = timers[ti];
      timersHtml += '' +
        '<span class="combat-turn-chip">' +
          '&#9201; <strong>' + utils.escapeHtml(tm.name) + '</strong>: ' + tm.rounds + ' rod. ' +
          '<button type="button" class="btn btn-xs" data-timer-delta="-1" data-timer-idx="' + ti + '" style="margin-left:4px; min-height:24px;">-</button>' +
          '<button type="button" class="btn btn-xs" data-timer-delta="1" data-timer-idx="' + ti + '" style="margin-left:2px; min-height:24px;">+</button>' +
          '<button type="button" class="btn btn-xs btn-danger" data-timer-del="' + ti + '" style="margin-left:2px; min-height:24px;">&#10005;</button>' +
        '</span>';
    }

    return '' +
      '<div class="card">' +
        '<div class="card-header" style="flex-wrap:wrap;">' +
          '<h3 class="card-title">&#9876; Rastreador de Combate &mdash; Rodada ' + utils.toInt(combat.round, 1) + '</h3>' +
          '<div class="row-wrap">' +
            '<button type="button" class="btn btn-sm" data-dm-action="pull-party">+ Puxar Grupo</button>' +
            '<button type="button" class="btn btn-sm" data-dm-action="add-npc">+ Monstro/NPC</button>' +
            '<button type="button" class="btn btn-sm btn-arcane" data-dm-action="search-monster">&#128214; Buscar Monstro</button>' +
            '<button type="button" class="btn btn-sm" data-dm-action="sort-combat">Ordenar</button>' +
            '<button type="button" class="btn btn-sm btn-primary" data-dm-action="next-turn">Próximo Turno &rarr;</button>' +
            '<button type="button" class="btn btn-sm btn-danger" data-dm-action="clear-combat">Limpar</button>' +
          '</div>' +
        '</div>' +
        '<div id="encounter-xp-strip">' + buildEncounterStripHtml(entries) + '</div>' +
        rowsHtml +
        '<div class="combat-timers-box">' +
          '<div class="row-between" style="flex-wrap:wrap; margin-bottom:6px;">' +
            '<span class="field-label" style="margin:0;">&#9201; Durações &amp; Efeitos por Rodada</span>' +
            '<div class="row-wrap">' +
              '<input id="timer-name-input" type="text" placeholder="Ex: Bênção, Tocha..." style="width:150px; padding:3px 8px; min-height:30px;">' +
              '<input id="timer-rounds-input" type="number" min="1" value="10" title="Rodadas" style="width:58px; padding:3px 6px; min-height:30px;">' +
              '<button type="button" class="btn btn-xs btn-primary" data-dm-action="add-timer">+ Duração</button>' +
            '</div>' +
          '</div>' +
          '<div class="row-wrap">' + (timersHtml || '<span class="muted">Nenhum efeito cronometrado. Eles diminuem a cada nova rodada.</span>') + '</div>' +
        '</div>' +
      '</div>';
  }

  function renderPrivateNotesAndToolsSection() {
    var notes = stateMod.data.dmNotes || [];
    var currentNote = ensureActiveNote();
    var noteTabs = '';
    for (var i = 0; i < notes.length; i++) {
      var n = notes[i];
      noteTabs += '<button type="button" class="btn btn-xs btn-ghost ' + (n.id === currentNote.id ? 'is-active' : '') + '" data-dm-note-select="' + utils.escapeHtml(n.id) + '">' + utils.escapeHtml(n.title || 'Nota') + '</button>';
    }

    return '' +
      '<div class="grid-2">' +
        '<div class="card">' +
          '<div class="card-header" style="flex-wrap:wrap;">' +
            '<div>' +
              '<h3 class="card-title">&#128274; Notas Privadas do Mestre</h3>' +
              '<span class="muted">100% local neste aparelho &mdash; nunca enviado na sala</span>' +
            '</div>' +
            '<div class="row-wrap">' +
              '<button type="button" class="btn btn-xs btn-primary" data-dm-action="add-note">+ Aba Nota</button>' +
              '<button type="button" class="btn btn-xs btn-danger" data-dm-action="del-note">Excluir Aba</button>' +
            '</div>' +
          '</div>' +
          '<div class="row-wrap" style="margin-bottom:8px;">' + noteTabs + '</div>' +
          '<div class="field-group">' +
            '<input id="dm-note-title" type="text" value="' + utils.escapeHtml(currentNote.title) + '" placeholder="Título da aba de notas">' +
          '</div>' +
          '<textarea id="dm-note-content" style="min-height:220px;" placeholder="Segredos, CDs, encontros, criações da mesa...">' + utils.escapeHtml(currentNote.content) + '</textarea>' +
        '</div>' +

        '<div class="card">' +
          '<div class="card-header"><h3 class="card-title">&#128190; Backup &amp; Dados da Campanha</h3></div>' +
          '<p class="muted">Salve um arquivo JSON de backup antes ou depois da sessão, ou restaure em outro dispositivo.</p>' +
          '<div class="row-wrap" style="margin-top:8px;">' +
            '<button type="button" class="btn btn-sm btn-primary" data-dm-action="export-json">Exportar Campanha (.json)</button>' +
            '<button type="button" class="btn btn-sm" data-dm-action="trigger-import">Importar JSON</button>' +
            '<input id="dm-import-file" type="file" accept=".json,application/json" class="hidden">' +
            '<button type="button" class="btn btn-sm btn-danger" data-dm-action="reset-examples">Restaurar Exemplos</button>' +
          '</div>' +
          '<div style="margin-top:14px; padding-top:10px; border-top:1px solid var(--border-color);">' +
            '<h4 style="font-size:14px; margin-bottom:4px;">Dica para iPad Air 1 (iOS 12)</h4>' +
            '<p class="muted">No Safari do iPad, toque em Compartilhar &rarr; "Adicionar à Tela de Início" para usar o Grimório em tela cheia, leve e sem barras do navegador.</p>' +
          '</div>' +
        '</div>' +
      '</div>';
  }

  function render() {
    var main = document.getElementById('app-main');
    if (!main) return;

    var subNav = '' +
      '<div class="subtabs">' +
        '<button type="button" class="btn btn-sm btn-ghost ' + (dmSubTab === 'combat' ? 'is-active' : '') + '" data-dm-subtab="combat">&#9876; Combate &amp; Grupo</button>' +
        '<button type="button" class="btn btn-sm btn-ghost ' + (dmSubTab === 'loot' ? 'is-active' : '') + '" data-dm-subtab="loot">&#127873; Tesouro &amp; Lojas</button>' +
        '<button type="button" class="btn btn-sm btn-ghost ' + (dmSubTab === 'tools' ? 'is-active' : '') + '" data-dm-subtab="tools">&#128220; Notas &amp; Ferramentas</button>' +
      '</div>';

    var content = '';
    if (dmSubTab === 'combat') {
      content = renderPartySection() +
        renderCombatTrackerSection() +
        (DND.uiDmTools ? DND.uiDmTools.renderEncounterPresetsSection() : '');
    } else if (dmSubTab === 'loot') {
      content = (DND.uiLoot ? DND.uiLoot.renderDmLootSection() : '') +
        (DND.uiShops ? DND.uiShops.renderDmShopsSection() : '');
    } else {
      content = (DND.uiDmTools ? DND.uiDmTools.renderWorldAndClocksSection() : '') +
        renderPrivateNotesAndToolsSection() +
        (DND.uiDmTools ? (DND.uiDmTools.renderHandoutsSection() + DND.uiDmTools.renderGeneratorsSection()) : '');
    }

    main.innerHTML = subNav + content;
  }

  function handleMainClick(ev) {
    var target = ev.target;
    while (target && target !== document.getElementById('app-main')) {
      if (target.tagName === 'BUTTON') break;
      target = target.parentNode;
    }
    if (!target || target.tagName !== 'BUTTON') return;

    var subTab = target.getAttribute('data-dm-subtab');
    if (subTab) {
      dmSubTab = subTab;
      render();
      return;
    }

    var openCharId = target.getAttribute('data-dm-open-char');
    if (openCharId) {
      stateMod.data.settings.activeTab = openCharId;
      stateMod.save();
      stateMod.emit('change', { source: 'tab_switch' });
      return;
    }

    var charHpDelta = target.getAttribute('data-dm-char-hp');
    if (charHpDelta !== null) {
      var cid = target.getAttribute('data-char-id');
      var ch = stateMod.getCharacterById(cid);
      if (ch) {
        var deltaVal = utils.toInt(charHpDelta, 0);
        ch.hp = utils.clampNum(ch.hp + deltaVal, 0, Math.max(1, ch.hpMax));
        ch.updatedAt = Date.now();
        if (stateMod.syncCharacterHpWithCombat) {
          stateMod.syncCharacterHpWithCombat(ch.id, ch.hp, ch.hpMax);
        }
        stateMod.save();
        if (DND.sync) {
          DND.sync.publishCharacterUpdate(ch.id, true);
          DND.sync.publishCombatUpdate();
        }
        if (deltaVal < 0 && ch.concentration && ch.concentration.active) {
          var concDc = stateMod.getConcentrationDc(Math.abs(deltaVal));
          utils.showToast('Concentração de ' + ch.name + ' (' + (ch.concentration.spell || 'Magia') + '): CON CD ' + concDc);
        }
        render();
        var tabMini = document.getElementById('tab-hp-' + ch.id);
        if (tabMini) tabMini.textContent = ch.hp + '/' + ch.hpMax;
      }
      return;
    }

    var cmbHp = target.getAttribute('data-cmb-hp');
    if (cmbHp !== null) {
      var idx = utils.toInt(target.getAttribute('data-idx'), -1);
      var entry = stateMod.data.combat.entries[idx];
      if (entry) {
        var deltaCmb = utils.toInt(cmbHp, 0);
        entry.hp = utils.clampNum(utils.toInt(entry.hp, 0) + deltaCmb, 0, Math.max(1, utils.toInt(entry.hpMax, 1)));
        if (entry.charId && stateMod.syncCombatHpWithCharacter) {
          var syncedCh = stateMod.syncCombatHpWithCharacter(entry.charId, entry.hp);
          if (syncedCh) {
            if (DND.sync) DND.sync.publishCharacterUpdate(syncedCh.id, true);
            if (deltaCmb < 0 && syncedCh.concentration && syncedCh.concentration.active) {
              var concDcCmb = stateMod.getConcentrationDc(Math.abs(deltaCmb));
              utils.showToast('Concentração de ' + syncedCh.name + ' (' + (syncedCh.concentration.spell || 'Magia') + '): CON CD ' + concDcCmb);
            }
            var tabMiniCmb = document.getElementById('tab-hp-' + syncedCh.id);
            if (tabMiniCmb) tabMiniCmb.textContent = syncedCh.hp + '/' + syncedCh.hpMax;
          }
        }
        syncCombatOut();
        render();
      }
      return;
    }

    var cmbToggle = target.getAttribute('data-cmb-toggle');
    if (cmbToggle) {
      var tIdx = utils.toInt(target.getAttribute('data-idx'), -1);
      var tEntry = stateMod.data.combat.entries[tIdx];
      if (tEntry) {
        if (cmbToggle === 'visibleToPlayers') {
          tEntry.visibleToPlayers = !(tEntry.visibleToPlayers !== false);
        } else {
          tEntry[cmbToggle] = !tEntry[cmbToggle];
        }
        syncCombatOut();
        render();
      }
      return;
    }

    var setTurn = target.getAttribute('data-cmb-set-turn');
    if (setTurn !== null) {
      stateMod.data.combat.activeIndex = utils.toInt(setTurn, 0);
      syncCombatOut();
      render();
      return;
    }

    var toggleNotesId = target.getAttribute('data-cmb-toggle-notes');
    if (toggleNotesId) {
      expandedCombatNotes[toggleNotesId] = !expandedCombatNotes[toggleNotesId];
      render();
      return;
    }

    if (DND.uiLoot && DND.uiLoot.handleDmLootClick(target)) {
      return;
    }
    if (DND.uiShops && DND.uiShops.handleDmShopClick(target)) {
      return;
    }
    if (DND.uiDmTools && DND.uiDmTools.handleDmToolsClick(target)) {
      return;
    }

    var timerDelta = target.getAttribute('data-timer-delta');
    if (timerDelta !== null) {
      var tmIdx = utils.toInt(target.getAttribute('data-timer-idx'), -1);
      var timersList = stateMod.data.combat.timers || [];
      if (timersList[tmIdx]) {
        timersList[tmIdx].rounds = Math.max(0, utils.toInt(timersList[tmIdx].rounds, 1) + utils.toInt(timerDelta, 0));
        if (timersList[tmIdx].rounds === 0) {
          utils.showToast('Efeito expirado: ' + timersList[tmIdx].name);
          timersList.splice(tmIdx, 1);
        }
        syncCombatOut();
        render();
      }
      return;
    }

    var timerDel = target.getAttribute('data-timer-del');
    if (timerDel !== null) {
      var tdIdx = utils.toInt(timerDel, -1);
      if (tdIdx >= 0 && Array.isArray(stateMod.data.combat.timers)) {
        stateMod.data.combat.timers.splice(tdIdx, 1);
        syncCombatOut();
        render();
      }
      return;
    }

    var delCmb = target.getAttribute('data-cmb-del');
    if (delCmb !== null) {
      var dIdx = utils.toInt(delCmb, -1);
      if (dIdx >= 0) {
        stateMod.data.combat.entries.splice(dIdx, 1);
        if (stateMod.data.combat.activeIndex >= stateMod.data.combat.entries.length) {
          stateMod.data.combat.activeIndex = 0;
        }
        syncCombatOut();
        render();
      }
      return;
    }

    var noteSel = target.getAttribute('data-dm-note-select');
    if (noteSel) {
      activeDmNoteId = noteSel;
      render();
      return;
    }

    var action = target.getAttribute('data-dm-action');
    if (action === 'sync-all') {
      if (DND.sync) {
        DND.sync.broadcastFullSync();
        utils.showToast('Estado da mesa enviado para todos os jogadores.');
      }
    } else if (action === 'add-char') {
      if (DND.app && DND.app.addNewCharacter) DND.app.addNewCharacter();
    } else if (action === 'award-xp') {
      var xpEach = utils.toInt(target.getAttribute('data-xp-amount'), 0);
      if (xpEach <= 0) return;
      var party = stateMod.data.characters || [];
      var readyList = [];
      for (var xi = 0; xi < party.length; xi++) {
        var pch = party[xi];
        pch.xp = Math.max(0, utils.toInt(pch.xp, 0)) + xpEach;
        pch.updatedAt = Date.now();
        if (DND.sync) DND.sync.publishCharacterUpdate(pch.id, true);
        if (pch.level < 20 && pch.xp >= stateMod.getNextLevelXp(pch.level)) {
          readyList.push(pch.name);
        }
      }
      stateMod.save();
      utils.showToast('+' + xpEach + ' XP distribuído para ' + party.length + ' personagem(ns)!' + (readyList.length ? ' Prontos para subir: ' + readyList.join(', ') : ''));
      render();
    } else if (action === 'pull-party') {
      var entries = stateMod.data.combat.entries;
      var chars = stateMod.data.characters;
      for (var p = 0; p < chars.length; p++) {
        var c = chars[p];
        var exists = false;
        for (var e = 0; e < entries.length; e++) {
          if (entries[e].charId === c.id) { exists = true; break; }
        }
        if (!exists) {
          var initRoll = DND.dice.rollFormula('1d20' + utils.formatMod(stateMod.getInitiativeTotal(c)), { roller: c.name, label: 'Iniciativa' });
          entries.push({
            id: utils.uid('cmb'),
            name: c.name,
            init: initRoll && !initRoll.error ? initRoll.total : 10,
            hp: c.hp,
            hpMax: c.hpMax,
            ac: c.ac,
            type: 'pc',
            charId: c.id,
            visibleToPlayers: true,
            showHpToPlayers: true,
            conditions: c.conditions.slice()
          });
        }
      }
      syncCombatOut();
      render();
    } else if (action === 'add-npc') {
      stateMod.data.combat.entries.push({
        id: utils.uid('cmb'),
        name: 'Inimigo / NPC',
        init: 10,
        hp: 20,
        hpMax: 20,
        ac: 13,
        type: 'npc',
        charId: '',
        visibleToPlayers: true,
        showHpToPlayers: false,
        conditions: [],
        notes: ''
      });
      syncCombatOut();
      render();
    } else if (action === 'search-monster') {
      if (DND.uiCompendium) {
        DND.uiCompendium.open({ category: 'creatures' });
      }
    } else if (action === 'sort-combat') {
      stateMod.data.combat.entries.sort(function (a, b) {
        return utils.toInt(b.init, 0) - utils.toInt(a.init, 0);
      });
      stateMod.data.combat.activeIndex = 0;
      syncCombatOut();
      render();
    } else if (action === 'add-timer') {
      var tNameEl = document.getElementById('timer-name-input');
      var tRoundsEl = document.getElementById('timer-rounds-input');
      var tName = tNameEl ? tNameEl.value.trim() : '';
      if (!tName) {
        utils.showToast('Digite o nome do efeito/magia.');
        return;
      }
      var tRounds = Math.max(1, utils.toInt(tRoundsEl ? tRoundsEl.value : 10, 10));
      if (!Array.isArray(stateMod.data.combat.timers)) {
        stateMod.data.combat.timers = [];
      }
      stateMod.data.combat.timers.push({ id: utils.uid('tmr'), name: tName, rounds: tRounds });
      syncCombatOut();
      render();
    } else if (action === 'next-turn') {
      var list = stateMod.data.combat.entries;
      if (list.length > 0) {
        stateMod.data.combat.activeIndex += 1;
        if (stateMod.data.combat.activeIndex >= list.length) {
          stateMod.data.combat.activeIndex = 0;
          stateMod.data.combat.round = utils.toInt(stateMod.data.combat.round, 1) + 1;
          // Decrementar timers de duração a cada nova rodada
          var curTimers = stateMod.data.combat.timers || [];
          var keptTimers = [];
          for (var ti = 0; ti < curTimers.length; ti++) {
            curTimers[ti].rounds = utils.toInt(curTimers[ti].rounds, 1) - 1;
            if (curTimers[ti].rounds <= 0) {
              utils.showToast('Efeito expirado: ' + curTimers[ti].name + '!');
            } else {
              keptTimers.push(curTimers[ti]);
            }
          }
          stateMod.data.combat.timers = keptTimers;
        }
        syncCombatOut();
        if (DND.sound) DND.sound.playAuto('turn');
        render();
      }
    } else if (action === 'clear-combat') {
      if (confirm('Limpar todos os combatentes do rastreador?')) {
        stateMod.data.combat = { round: 1, activeIndex: 0, entries: [], timers: [] };
        syncCombatOut();
        render();
      }
    } else if (action === 'add-note') {
      var newNote = { id: utils.uid('note'), title: 'Nova Nota', content: '' };
      stateMod.data.dmNotes.push(newNote);
      activeDmNoteId = newNote.id;
      stateMod.saveDmNotes();
      render();
    } else if (action === 'del-note') {
      if (stateMod.data.dmNotes.length <= 1) {
        utils.showToast('Mantenha pelo menos 1 aba de nota.');
        return;
      }
      stateMod.data.dmNotes = stateMod.data.dmNotes.filter(function (n) { return n.id !== activeDmNoteId; });
      activeDmNoteId = stateMod.data.dmNotes[0].id;
      stateMod.saveDmNotes();
      render();
    } else if (action === 'export-json') {
      var jsonStr = stateMod.exportJson();
      var blob = new Blob([jsonStr], { type: 'application/json' });
      var url = URL.createObjectURL(blob);
      var a = document.createElement('a');
      a.href = url;
      a.download = 'mesa-dnd-backup.json';
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
    } else if (action === 'trigger-import') {
      var fileInp = document.getElementById('dm-import-file');
      if (fileInp) fileInp.click();
    } else if (action === 'reset-examples') {
      if (confirm('Restaurar os personagens de exemplo? Seus dados locais atuais serão substituídos.')) {
        stateMod.resetToExamples();
        if (DND.sync) DND.sync.broadcastFullSync();
      }
    }
  }

  function handleMainInput(ev) {
    var el = ev.target;
    if (!el || !el.getAttribute) return;

    if (el.id === 'dm-note-title' || el.id === 'dm-note-content') {
      var note = ensureActiveNote();
      if (el.id === 'dm-note-title') {
        note.title = el.value;
        var noteBtns = document.querySelectorAll('[data-dm-note-select]');
        for (var nb = 0; nb < noteBtns.length; nb++) {
          if (noteBtns[nb].getAttribute('data-dm-note-select') === note.id) {
            noteBtns[nb].textContent = el.value || 'Nota';
            break;
          }
        }
      } else {
        note.content = el.value;
      }
      stateMod.saveDmNotes();
      return;
    }

    var cmbIdx = el.getAttribute('data-cmb-idx');
    if (cmbIdx !== null) {
      var entry = stateMod.data.combat.entries[utils.toInt(cmbIdx, -1)];
      if (!entry) return;
      var prop = el.getAttribute('data-cmb-field');
      var intProp = el.getAttribute('data-cmb-int');
      if (prop) entry[prop] = el.value;
      if (intProp) {
        if (intProp === 'hp') {
          var maxHp = Math.max(1, utils.toInt(entry.hpMax, 1));
          entry.hp = utils.clampNum(utils.toInt(el.value, 0), 0, maxHp);
          if (entry.charId && stateMod.syncCombatHpWithCharacter) {
            var syncedCh = stateMod.syncCombatHpWithCharacter(entry.charId, entry.hp);
            if (syncedCh) {
              if (DND.sync) DND.sync.publishCharacterUpdate(syncedCh.id, true);
              var tabMini = document.getElementById('tab-hp-' + syncedCh.id);
              if (tabMini) tabMini.textContent = syncedCh.hp + '/' + syncedCh.hpMax;
              var partyHpEl = document.getElementById('dm-party-hp-' + syncedCh.id);
              if (partyHpEl) {
                partyHpEl.innerHTML = '<strong>' + syncedCh.hp + '/' + syncedCh.hpMax + '</strong>' + (syncedCh.hpTemp > 0 ? ' (+' + syncedCh.hpTemp + ')' : '') + ' PV';
              }
            }
          }
        } else if (intProp === 'hpMax') {
          entry.hpMax = Math.max(1, utils.toInt(el.value, 1));
        } else {
          entry[intProp] = utils.toInt(el.value, 0);
        }
      }
      if (prop === 'notes') {
        stateMod.save();
        return;
      }
      if (prop === 'cr') {
        refreshEncounterStripDom();
      }
      stateMod.save();
      debouncedCombatOut();
      return;
    }

    if (DND.uiLoot && DND.uiLoot.handleDmLootInput(el)) {
      return;
    }
    if (DND.uiShops && DND.uiShops.handleDmShopInput(el)) {
      return;
    }
    if (DND.uiDmTools) {
      DND.uiDmTools.handleDmToolsInput(el);
    }
  }

  function bindEvents() {
    var main = document.getElementById('app-main');
    if (!main) return;

    main.addEventListener('click', function (ev) {
      if (stateMod.data.settings.activeTab === 'dm') {
        handleMainClick(ev);
      }
    });

    main.addEventListener('input', function (ev) {
      if (stateMod.data.settings.activeTab === 'dm') {
        handleMainInput(ev);
      }
    });

    main.addEventListener('change', function (ev) {
      if (stateMod.data.settings.activeTab === 'dm' && DND.uiDmTools && DND.uiDmTools.handleDmToolsChange) {
        if (DND.uiDmTools.handleDmToolsChange(ev.target)) return;
      }
      var fileInput = ev.target;
      if (fileInput && fileInput.id === 'dm-import-file' && fileInput.files && fileInput.files[0]) {
        var reader = new FileReader();
        reader.onload = function (loadEv) {
          try {
            stateMod.importJson(loadEv.target.result);
            if (DND.sync) DND.sync.broadcastFullSync();
            utils.showToast('Campanha importada com sucesso!');
          } catch (err) {
            utils.showToast('Erro ao importar JSON: ' + err.message);
          }
          fileInput.value = '';
        };
        reader.onerror = function () {
          fileInput.value = '';
        };
        reader.readAsText(fileInput.files[0]);
      }
    });
  }

  DND.uiDm = {
    bindEvents: bindEvents,
    render: render
  };
})(typeof window !== 'undefined' ? window : global);
