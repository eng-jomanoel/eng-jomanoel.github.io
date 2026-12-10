/* ==========================================================================
   Assistente Interativo de Condições, Exaustão & Efeitos Mecânicos D&D 5.5e
   Compatível com Safari 12.1 / iOS 12 / iPad Air 1 e Node para testes
   ========================================================================== */
(function (root) {
  'use strict';

  var DND = root.DND = root.DND || {};
  var utils = DND.utils;
  var stateMod = DND.state;

  var CONDITIONS_RULES_55E = {
    'Agarrado': {
      name: 'Agarrado',
      icon: '✊',
      severity: 'med',
      bullets: [
        'Seu Deslocamento se torna 0 e não pode ser aumentado.',
        'Desvantagem em jogadas de ataque contra qualquer alvo que não seja quem o agarrou (regra 5.5e).',
        'Quem o agarrou pode arrastá-lo ou carregá-lo (cada metro custa o dobro, exceto se você for Miúdo ou 2+ tamanhos menor).',
        'Termina se quem o agarrou ficar Incapacitado ou se um efeito o afastar do alcance.'
      ],
      d20Penalty: 0,
      attackDisadv: false,
      incomingAdv: false,
      speedZero: true,
      autoFailStrDex: false
    },
    'Amedrontado': {
      name: 'Amedrontado',
      icon: '😱',
      severity: 'med',
      bullets: [
        'Desvantagem em testes de atributo e jogadas de ataque enquanto a fonte do medo estiver na sua linha de visão.',
        'Não pode se mover voluntariamente para mais perto da fonte do medo.'
      ],
      d20Penalty: 0,
      attackDisadv: true,
      incomingAdv: false,
      speedZero: false,
      autoFailStrDex: false
    },
    'Atordoado': {
      name: 'Atordoado',
      icon: '💫',
      severity: 'high',
      bullets: [
        'Você fica Incapacitado (sem Ações, Ações Bônus ou Reações; perde Concentração; Desvantagem na Iniciativa).',
        'Falha automaticamente em salvaguardas de Força (FOR) e Destreza (DES).',
        'Jogadas de ataque contra você têm Vantagem.',
        'Na 5.5e, Atordoado não zera automaticamente o deslocamento (diferente de Paralisado).'
      ],
      d20Penalty: 0,
      attackDisadv: false,
      incomingAdv: true,
      speedZero: false,
      autoFailStrDex: true
    },
    'Caído': {
      name: 'Caído',
      icon: '⬇️',
      severity: 'med',
      bullets: [
        'Movimento limitado: só pode rastejar (cada 1,5 m custa 3 m) ou gastar metade do deslocamento para levantar.',
        'Suas jogadas de ataque têm Desvantagem.',
        'Jogadas de ataque contra você têm Vantagem se o atacante estiver a até 1,5 m; caso contrário, têm Desvantagem.'
      ],
      d20Penalty: 0,
      attackDisadv: true,
      incomingAdv: true,
      speedZero: false,
      autoFailStrDex: false
    },
    'Cego': {
      name: 'Cego',
      icon: '🙈',
      severity: 'high',
      bullets: [
        'Não consegue enxergar e falha automaticamente em qualquer teste de atributo que dependa da visão.',
        'Suas jogadas de ataque têm Desvantagem.',
        'Jogadas de ataque contra você têm Vantagem.'
      ],
      d20Penalty: 0,
      attackDisadv: true,
      incomingAdv: true,
      speedZero: false,
      autoFailStrDex: false
    },
    'Enfeitiçado': {
      name: 'Enfeitiçado',
      icon: '💘',
      severity: 'med',
      bullets: [
        'Não pode atacar quem o enfeitiçou nem incluí-lo como alvo de habilidades ou efeitos mágicos nocivos.',
        'Quem o enfeitiçou tem Vantagem em qualquer teste de atributo para interagir socialmente com você.'
      ],
      d20Penalty: 0,
      attackDisadv: false,
      incomingAdv: false,
      speedZero: false,
      autoFailStrDex: false
    },
    'Envenenado': {
      name: 'Envenenado',
      icon: '☠️',
      severity: 'med',
      bullets: [
        'Desvantagem em todas as jogadas de ataque.',
        'Desvantagem em todos os testes de atributo (incluindo perícias e iniciativa).'
      ],
      d20Penalty: 0,
      attackDisadv: true,
      incomingAdv: false,
      speedZero: false,
      autoFailStrDex: false
    },
    'Impedido': {
      name: 'Impedido',
      icon: '⛓️',
      severity: 'high',
      bullets: [
        'Seu Deslocamento se torna 0 e não pode ser aumentado.',
        'Suas jogadas de ataque têm Desvantagem e jogadas de ataque contra você têm Vantagem.',
        'Desvantagem em salvaguardas de Destreza (DES).'
      ],
      d20Penalty: 0,
      attackDisadv: true,
      incomingAdv: true,
      speedZero: true,
      autoFailStrDex: false
    },
    'Incapacitado': {
      name: 'Incapacitado',
      icon: '🚫',
      severity: 'high',
      bullets: [
        'Não pode realizar nenhuma Ação, Ação Bônus ou Reação.',
        'Perde imediatamente a Concentração em magias e efeitos.',
        'Não consegue falar.',
        'Se rolar Iniciativa enquanto Incapacitado, tem Desvantagem no teste (regra 5.5e).'
      ],
      d20Penalty: 0,
      attackDisadv: false,
      incomingAdv: false,
      speedZero: false,
      autoFailStrDex: false
    },
    'Inconsciente': {
      name: 'Inconsciente',
      icon: '💤',
      severity: 'high',
      bullets: [
        'Fica Incapacitado e Caído, larga tudo o que segura e não tem percepção do ambiente.',
        'Seu Deslocamento se torna 0 e não pode ser aumentado.',
        'Falha automaticamente em salvaguardas de Força (FOR) e Destreza (DES).',
        'Ataques contra você têm Vantagem e qualquer acerto a até 1,5 m é um Acerto Crítico automático.'
      ],
      d20Penalty: 0,
      attackDisadv: false,
      incomingAdv: true,
      speedZero: true,
      autoFailStrDex: true
    },
    'Invisível': {
      name: 'Invisível',
      icon: '👻',
      severity: 'buff',
      bullets: [
        'Vantagem em testes de Iniciativa se estiver Invisível ao rolar (regra 5.5e).',
        'Não pode ser alvo de efeitos que exijam visão, exceto por criaturas capazes de vê-lo.',
        'Suas jogadas de ataque têm Vantagem e ataques contra você têm Desvantagem (contra quem não o vê).'
      ],
      d20Penalty: 0,
      attackDisadv: false,
      incomingAdv: false,
      speedZero: false,
      autoFailStrDex: false
    },
    'Paralisado': {
      name: 'Paralisado',
      icon: '⚡',
      severity: 'high',
      bullets: [
        'Fica Incapacitado e seu Deslocamento se torna 0 (não pode se mover nem falar).',
        'Falha automaticamente em salvaguardas de Força (FOR) e Destreza (DES).',
        'Jogadas de ataque contra você têm Vantagem.',
        'Qualquer ataque que o acerte a até 1,5 m é um Acerto Crítico automático.'
      ],
      d20Penalty: 0,
      attackDisadv: false,
      incomingAdv: true,
      speedZero: true,
      autoFailStrDex: true
    },
    'Petrificado': {
      name: 'Petrificado',
      icon: '🗿',
      severity: 'high',
      bullets: [
        'Transformado em substância sólida inanimada (peso multiplicado por 10) e para de envelhecer.',
        'Fica Incapacitado, sem percepção do ambiente e com Deslocamento 0.',
        'Falha automaticamente em salvaguardas de FOR e DES; ataques contra você têm Vantagem.',
        'Resistência a todo tipo de dano e imunidade à condição Envenenado (venenos e doenças ficam suspensos).'
      ],
      d20Penalty: 0,
      attackDisadv: false,
      incomingAdv: true,
      speedZero: true,
      autoFailStrDex: true
    },
    'Surdo': {
      name: 'Surdo',
      icon: '🔇',
      severity: 'med',
      bullets: [
        'Não consegue ouvir e falha automaticamente em qualquer teste de atributo que dependa da audição.'
      ],
      d20Penalty: 0,
      attackDisadv: false,
      incomingAdv: false,
      speedZero: false,
      autoFailStrDex: false
    }
  };

  var uiState = {
    isOpen: false,
    charId: '',
    search: '',
    filterMode: 'all' // 'all' | 'active' | 'high' | 'med' | 'buff'
  };

  var _boundRootEl = null;
  var _stateListenerBound = false;

  function normalizeSearchText(str) {
    var s = String(str || '').toLowerCase();
    if (typeof s.normalize === 'function') {
      s = s.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
    }
    return s.trim();
  }

  function formatMetersPt(val) {
    var absVal = Math.abs(val);
    var rounded = Math.round(absVal * 10) / 10;
    return String(rounded).replace('.', ',');
  }

  function cloneRule(rule) {
    return {
      name: rule.name,
      icon: rule.icon,
      severity: rule.severity,
      bullets: rule.bullets ? rule.bullets.slice() : [],
      d20Penalty: rule.d20Penalty || 0,
      attackDisadv: Boolean(rule.attackDisadv),
      incomingAdv: Boolean(rule.incomingAdv),
      speedZero: Boolean(rule.speedZero),
      autoFailStrDex: Boolean(rule.autoFailStrDex)
    };
  }

  function getActiveConditionSummary(charObj) {
    var exh = utils.clampNum(utils.toInt(charObj && charObj.exhaustion, 0), 0, 6);
    var rawConds = (charObj && Array.isArray(charObj.conditions)) ? charObj.conditions : [];
    var seen = {};
    var activeDetails = [];
    var d20Penalty = exh > 0 ? (-2 * exh) : 0;
    var speedPenaltyMeters = exh > 0 ? (-1.5 * exh) : 0;

    var speedZeroNames = [];
    var attackDisadvNames = [];
    var incomingAdvNames = [];
    var autoFailNames = [];
    var hasAutoCritMelee = false;
    var hasIncapacitated = false;
    var hasInvisible = false;

    for (var i = 0; i < rawConds.length; i++) {
      var name = String(rawConds[i] || '').trim();
      if (!name || seen[name]) continue;
      seen[name] = true;

      var detail;
      if (Object.prototype.hasOwnProperty.call(CONDITIONS_RULES_55E, name)) {
        detail = cloneRule(CONDITIONS_RULES_55E[name]);
      } else {
        detail = {
          name: name,
          icon: '⚠️',
          severity: 'med',
          bullets: ['Condição customizada ativa na ficha.'],
          d20Penalty: 0,
          attackDisadv: false,
          incomingAdv: false,
          speedZero: false,
          autoFailStrDex: false,
          isCustom: true
        };
      }

      activeDetails.push(detail);
      if (detail.d20Penalty) {
        d20Penalty += utils.toInt(detail.d20Penalty, 0);
      }
      if (detail.speedZero) speedZeroNames.push(detail.name);
      if (detail.attackDisadv) attackDisadvNames.push(detail.name);
      if (detail.incomingAdv) incomingAdvNames.push(detail.name);
      if (detail.autoFailStrDex) autoFailNames.push(detail.name);
      if (detail.name === 'Inconsciente' || detail.name === 'Paralisado') {
        hasAutoCritMelee = true;
      }
      if (detail.name === 'Incapacitado' || detail.name === 'Atordoado' ||
          detail.name === 'Inconsciente' || detail.name === 'Paralisado' ||
          detail.name === 'Petrificado') {
        hasIncapacitated = true;
      }
      if (detail.name === 'Invisível') {
        hasInvisible = true;
      }
    }

    var alerts = [];
    if (exh >= 6) {
      alerts.push(
        'Exaustão Nível 6: ' + d20Penalty + ' em d20, -' + formatMetersPt(speedPenaltyMeters) + ' m deslocamento (MORTE pela regra 5.5e)'
      );
    } else if (exh > 0) {
      alerts.push(
        'Exaustão Nível ' + exh + ': ' + (-2 * exh) + ' em d20, -' + formatMetersPt(speedPenaltyMeters) + ' m deslocamento'
      );
    }

    if (speedZeroNames.length > 0) {
      alerts.push('Velocidade = 0 (' + speedZeroNames.join(', ') + ')');
    }
    if (attackDisadvNames.length > 0) {
      alerts.push('Ataques com Desvantagem (' + attackDisadvNames.join(', ') + ')');
    }
    if (incomingAdvNames.length > 0) {
      alerts.push('Inimigos têm Vantagem contra você (' + incomingAdvNames.join(', ') + ')');
    }
    if (autoFailNames.length > 0) {
      alerts.push('Falha automática em salvaguardas de FOR e DES (' + autoFailNames.join(', ') + ')');
    }
    if (hasAutoCritMelee) {
      alerts.push('Acertos corpo a corpo a até 1,5 m são Críticos automáticos');
    }
    if (hasIncapacitated) {
      alerts.push('Incapacitado: sem Ações/Ações Bônus/Reações e perde Concentração');
    }
    if (hasInvisible) {
      alerts.push('Invisível (Buff): Vantagem na Iniciativa e ataques; ataques contra têm Desvantagem');
    }

    return {
      count: activeDetails.length,
      exhaustion: exh,
      d20Penalty: d20Penalty === 0 ? 0 : d20Penalty,
      speedPenaltyMeters: speedPenaltyMeters === 0 ? 0 : speedPenaltyMeters,
      alerts: alerts,
      activeDetails: activeDetails
    };
  }

  function mirrorConditionsToCombat(charObj) {
    if (!charObj || !stateMod || !stateMod.data || !stateMod.data.combat) return false;
    var entries = stateMod.data.combat.entries;
    if (!Array.isArray(entries)) return false;
    var mirrored = false;
    for (var i = 0; i < entries.length; i++) {
      var entry = entries[i];
      if (entry && entry.charId === charObj.id) {
        entry.conditions = Array.isArray(charObj.conditions) ? charObj.conditions.slice() : [];
        mirrored = true;
      }
    }
    return mirrored;
  }

  function syncCombatIfAvailable() {
    if (DND.sync && typeof DND.sync.syncCombat === 'function') {
      DND.sync.syncCombat();
    } else if (DND.sync && typeof DND.sync.publishCombatUpdate === 'function') {
      DND.sync.publishCombatUpdate();
    }
  }

  function toggleConditionOnCharacter(charId, condName) {
    if (!stateMod || typeof stateMod.getCharacterById !== 'function') return null;
    var ch = stateMod.getCharacterById(charId);
    var cleanName = String(condName || '').trim();
    if (!ch || !cleanName) return null;

    if (!Array.isArray(ch.conditions)) {
      ch.conditions = [];
    }

    var idx = ch.conditions.indexOf(cleanName);
    var isActive;
    if (idx === -1) {
      ch.conditions.push(cleanName);
      isActive = true;
    } else {
      ch.conditions.splice(idx, 1);
      isActive = false;
    }

    ch.updatedAt = Date.now();
    var combatMirrored = mirrorConditionsToCombat(ch);
    stateMod.save();

    if (DND.sync && typeof DND.sync.publishCharacterUpdate === 'function') {
      DND.sync.publishCharacterUpdate(ch.id, true);
    }
    if (combatMirrored) {
      syncCombatIfAvailable();
    }

    stateMod.emit('change', { source: 'conditions_toggle', charId: ch.id, condition: cleanName, active: isActive });
    return {
      active: isActive,
      condition: cleanName,
      charId: ch.id,
      conditions: ch.conditions.slice(),
      combatMirrored: combatMirrored
    };
  }

  function adjustExhaustionOnCharacter(charId, delta) {
    if (!stateMod || typeof stateMod.getCharacterById !== 'function') return null;
    var ch = stateMod.getCharacterById(charId);
    if (!ch) return null;
    var current = utils.clampNum(utils.toInt(ch.exhaustion, 0), 0, 6);
    var next = utils.clampNum(current + utils.toInt(delta, 0), 0, 6);
    if (next === current) return ch.exhaustion;

    ch.exhaustion = next;
    ch.updatedAt = Date.now();
    stateMod.save();
    if (DND.sync && typeof DND.sync.publishCharacterUpdate === 'function') {
      DND.sync.publishCharacterUpdate(ch.id, true);
    }
    if (next >= 6) {
      utils.showToast('Atenção: ' + ch.name + ' atingiu Exaustão Nível 6 (Morte na 5.5e)!');
    }
    stateMod.emit('change', { source: 'conditions_exhaustion', charId: ch.id, exhaustion: next });
    return next;
  }

  function clearConditionsOnCharacter(charId) {
    if (!stateMod || typeof stateMod.getCharacterById !== 'function') return false;
    var ch = stateMod.getCharacterById(charId);
    if (!ch || !Array.isArray(ch.conditions) || ch.conditions.length === 0) return false;

    ch.conditions = [];
    ch.updatedAt = Date.now();
    var combatMirrored = mirrorConditionsToCombat(ch);
    stateMod.save();
    if (DND.sync && typeof DND.sync.publishCharacterUpdate === 'function') {
      DND.sync.publishCharacterUpdate(ch.id, true);
    }
    if (combatMirrored) {
      syncCombatIfAvailable();
    }
    stateMod.emit('change', { source: 'conditions_clear', charId: ch.id });
    return true;
  }

  function resolveDefaultCharId(preferredId) {
    var chars = (stateMod && stateMod.data && Array.isArray(stateMod.data.characters))
      ? stateMod.data.characters
      : [];
    if (preferredId && stateMod.getCharacterById(preferredId)) {
      return preferredId;
    }
    var settings = (stateMod && stateMod.data && stateMod.data.settings) ? stateMod.data.settings : {};
    if (settings.activeTab && stateMod.getCharacterById(settings.activeTab)) {
      return settings.activeTab;
    }
    if (settings.myCharId && stateMod.getCharacterById(settings.myCharId)) {
      return settings.myCharId;
    }
    return chars.length > 0 ? chars[0].id : '';
  }

  function getOrderedConditionNames() {
    var base = (stateMod && Array.isArray(stateMod.CONDITIONS_55E))
      ? stateMod.CONDITIONS_55E.slice()
      : [];
    var k;
    for (k in CONDITIONS_RULES_55E) {
      if (Object.prototype.hasOwnProperty.call(CONDITIONS_RULES_55E, k) && base.indexOf(k) === -1) {
        base.push(k);
      }
    }
    return base;
  }

  function getSeverityLabel(sev) {
    if (sev === 'high') return 'Alta';
    if (sev === 'buff') return 'Buff';
    return 'Média';
  }

  function getSeverityBadgeClass(sev) {
    if (sev === 'high') return 'badge badge-danger';
    if (sev === 'buff') return 'badge badge-heal';
    return 'badge badge-gold';
  }

  function buildConditionCardsHtml(ch) {
    var activeList = (ch && Array.isArray(ch.conditions)) ? ch.conditions : [];
    var names = getOrderedConditionNames();
    var q = normalizeSearchText(uiState.search);
    var cards = '';
    var shownCount = 0;

    for (var i = 0; i < names.length; i++) {
      var condName = names[i];
      var rule = CONDITIONS_RULES_55E[condName];
      if (!rule) continue;
      var isActive = activeList.indexOf(condName) !== -1;

      if (uiState.filterMode === 'active' && !isActive) continue;
      if (uiState.filterMode === 'high' && rule.severity !== 'high') continue;
      if (uiState.filterMode === 'med' && rule.severity !== 'med') continue;
      if (uiState.filterMode === 'buff' && rule.severity !== 'buff') continue;

      if (q) {
        var haystack = normalizeSearchText(rule.name + ' ' + rule.bullets.join(' '));
        if (haystack.indexOf(q) === -1) continue;
      }

      shownCount += 1;

      var tagsHtml = '';
      if (rule.speedZero) tagsHtml += '<span class="badge badge-danger">Desloc. 0</span>';
      if (rule.attackDisadv) tagsHtml += '<span class="badge badge-gold">Ataque Desv.</span>';
      if (rule.incomingAdv) tagsHtml += '<span class="badge badge-danger">Inimigos Vant.</span>';
      if (rule.autoFailStrDex) tagsHtml += '<span class="badge badge-danger">Falha FOR/DES</span>';
      if (rule.severity === 'buff') tagsHtml += '<span class="badge badge-heal">Efeito Positivo</span>';

      var bulletsHtml = '';
      for (var b = 0; b < rule.bullets.length; b++) {
        bulletsHtml += '<li style="margin-bottom:3px;">' + utils.escapeHtml(rule.bullets[b]) + '</li>';
      }

      var cardBorder = isActive
        ? (rule.severity === 'buff' ? 'var(--accent-heal)' : 'var(--accent-danger)')
        : 'var(--border-color)';
      var cardBg = isActive
        ? (rule.severity === 'buff' ? 'var(--accent-heal-bg)' : 'var(--accent-danger-bg)')
        : 'var(--bg-elevated)';
      var btnCls = isActive
        ? (rule.severity === 'buff' ? 'btn btn-xs btn-heal' : 'btn btn-xs btn-danger')
        : 'btn btn-xs btn-ghost';
      var btnLabel = isActive ? '✓ Ativa — Remover' : '+ Ativar';

      cards += '' +
        '<div class="card" style="margin-bottom:0; background-color:' + cardBg + '; border-color:' + cardBorder + '; padding:10px;">' +
          '<div class="row-between" style="align-items:flex-start; margin-bottom:6px;">' +
            '<div style="min-width:0; padding-right:8px;">' +
              '<div style="font-weight:700; font-size:15px;">' +
                utils.escapeHtml(rule.icon) + ' ' + utils.escapeHtml(rule.name) +
                ' <span class="' + getSeverityBadgeClass(rule.severity) + '" style="margin-left:4px; vertical-align:middle;">' + utils.escapeHtml(getSeverityLabel(rule.severity)) + '</span>' +
              '</div>' +
            '</div>' +
            '<button type="button" class="' + btnCls + '" data-cond-toggle="' + utils.escapeHtml(rule.name) + '"' + (!ch ? ' disabled' : '') + '>' +
              btnLabel +
            '</button>' +
          '</div>' +
          (tagsHtml ? '<div class="row-wrap" style="margin-bottom:6px;">' + tagsHtml + '</div>' : '') +
          '<ul style="margin:0; padding-left:18px; font-size:13px; color:var(--text-main);">' +
            bulletsHtml +
          '</ul>' +
        '</div>';
    }

    if (shownCount === 0) {
      return '<div class="card" style="background-color:var(--bg-elevated); text-align:center;">' +
        '<p class="muted" style="margin-bottom:6px;">Nenhuma condição encontrada para o filtro atual.</p>' +
        '<button type="button" class="btn btn-xs btn-ghost" data-cond-clear-search="1">Limpar busca</button>' +
      '</div>';
    }

    return '<div class="grid-2">' + cards + '</div>';
  }

  function render() {
    if (typeof document === 'undefined') return;
    var rootEl = document.getElementById('extra-modal-root');
    if (!rootEl) return;

    if (!uiState.isOpen) {
      if (rootEl.getAttribute('data-owner') === 'conditions') {
        rootEl.innerHTML = '';
        rootEl.setAttribute('data-owner', '');
      }
      return;
    }

    rootEl.setAttribute('data-owner', 'conditions');

    uiState.charId = resolveDefaultCharId(uiState.charId);
    var ch = uiState.charId ? stateMod.getCharacterById(uiState.charId) : null;
    var chars = (stateMod && stateMod.data && Array.isArray(stateMod.data.characters))
      ? stateMod.data.characters
      : [];
    var summary = getActiveConditionSummary(ch);

    var charOpts = '';
    if (chars.length === 0) {
      charOpts = '<option value="">(Nenhum personagem na mesa)</option>';
    } else {
      for (var ci = 0; ci < chars.length; ci++) {
        var cItem = chars[ci];
        var sel = cItem.id === uiState.charId ? ' selected' : '';
        charOpts += '<option value="' + utils.escapeHtml(cItem.id) + '"' + sel + '>' +
          utils.escapeHtml(cItem.name) + ' (' + utils.escapeHtml(cItem.className || 'PJ') + ' • Nív ' + utils.toInt(cItem.level, 1) + ')' +
        '</option>';
      }
    }

    var alertsHtml = '';
    if (summary.alerts.length > 0) {
      var alertItems = '';
      for (var ai = 0; ai < summary.alerts.length; ai++) {
        var alertTxt = summary.alerts[ai];
        var isBuffAlert = alertTxt.indexOf('Invisível (Buff)') === 0;
        var aCls = isBuffAlert ? 'badge badge-heal' : 'badge badge-danger';
        alertItems += '<span class="' + aCls + '" style="white-space:normal; line-height:1.35;">' + utils.escapeHtml(alertTxt) + '</span>';
      }
      alertsHtml = '' +
        '<div class="card" style="background-color:var(--accent-warn-bg); border-color:var(--accent-warn); padding:10px; margin-bottom:10px;">' +
          '<div class="row-between" style="margin-bottom:6px; flex-wrap:wrap;">' +
            '<strong>&#9888; Efeitos Mecânicos Ativos (' + (summary.count + (summary.exhaustion > 0 ? 1 : 0)) + ')</strong>' +
            (summary.count > 0
              ? '<button type="button" class="btn btn-xs btn-danger" data-cond-clear-all="1">Limpar Condições</button>'
              : '') +
          '</div>' +
          '<div class="row-wrap">' + alertItems + '</div>' +
        '</div>';
    } else {
      alertsHtml = '' +
        '<div class="card" style="background-color:var(--bg-elevated); padding:8px 10px; margin-bottom:10px;">' +
          '<span class="muted">&#10003; Nenhuma condição ou nível de exaustão ativo' + (ch ? (' em ' + utils.escapeHtml(ch.name)) : '') + '.</span>' +
        '</div>';
    }

    var exh = summary.exhaustion;
    var exhInfo = exh === 0
      ? 'Sem penalidade (5.5e: cada nível aplica -2 em d20 e -1,5 m deslocamento; nível 6 = morte).'
      : (exh >= 6
        ? 'NÍVEL 6 — MORTE! (-12 em d20, -9 m deslocamento; Descanso Longo reduz 1 nível).'
        : ('Penalidade atual: ' + (-2 * exh) + ' em todos os testes de d20 e -' + formatMetersPt(1.5 * exh) + ' m no deslocamento.'));

    var filters = [
      { key: 'all', label: 'Todas (14)' },
      { key: 'active', label: 'Ativas (' + summary.count + ')' },
      { key: 'high', label: 'Alta' },
      { key: 'med', label: 'Média' },
      { key: 'buff', label: 'Buff' }
    ];
    var filterHtml = '';
    for (var fi = 0; fi < filters.length; fi++) {
      var fl = filters[fi];
      filterHtml += '<button type="button" class="btn btn-xs btn-ghost ' + (uiState.filterMode === fl.key ? 'is-active' : '') + '" data-cond-filter="' + fl.key + '">' + utils.escapeHtml(fl.label) + '</button>';
    }

    rootEl.innerHTML = '' +
      '<div class="modal-backdrop" id="extra-modal-backdrop">' +
        '<div class="modal-box modal-box-wide" role="dialog" aria-modal="true" aria-label="Condições e Exaustão 5.5e" style="max-height:90vh; overflow-y:auto; -webkit-overflow-scrolling:touch;">' +
          '<div class="modal-header">' +
            '<h3 class="card-title">&#9889; Condições &amp; Exaustão 5.5e</h3>' +
            '<button type="button" class="btn btn-xs btn-ghost" data-cond-close="1">&#10005;</button>' +
          '</div>' +

          '<div class="grid-2" style="margin-bottom:10px;">' +
            '<div class="card" style="margin-bottom:0; background-color:var(--bg-elevated); padding:10px;">' +
              '<label class="field-label" for="cond-char-select">Personagem Alvo</label>' +
              '<select id="cond-char-select">' + charOpts + '</select>' +
            '</div>' +
            '<div class="card" style="margin-bottom:0; background-color:var(--bg-elevated); padding:10px;">' +
              '<div class="row-between" style="margin-bottom:4px;">' +
                '<span class="field-label" style="margin:0;">Exaustão 5.5e (0–6)</span>' +
                '<span class="' + (exh >= 6 ? 'badge badge-danger' : (exh > 0 ? 'badge badge-gold' : 'badge')) + '">Nível ' + exh + ' / 6</span>' +
              '</div>' +
              '<div class="row-between" style="flex-wrap:wrap;">' +
                '<div class="row-wrap">' +
                  '<button type="button" class="btn btn-sm btn-heal" data-cond-exh-delta="-1"' + (!ch || exh <= 0 ? ' disabled' : '') + '>-1 Exaustão</button>' +
                  '<button type="button" class="btn btn-sm btn-danger" data-cond-exh-delta="1"' + (!ch || exh >= 6 ? ' disabled' : '') + '>+1 Exaustão</button>' +
                '</div>' +
              '</div>' +
              '<div class="muted" style="margin-top:6px;">' + utils.escapeHtml(exhInfo) + '</div>' +
            '</div>' +
          '</div>' +

          alertsHtml +

          '<div class="row-between" style="flex-wrap:wrap; margin-bottom:10px;">' +
            '<div style="flex:1 1 220px; margin-right:8px; margin-bottom:6px;">' +
              '<input id="cond-search-input" type="text" value="' + utils.escapeHtml(uiState.search) + '" placeholder="Buscar condição ou efeito (ex: desvantagem, crítico, FOR)...">' +
            '</div>' +
            '<div class="row-wrap" style="margin-bottom:6px;">' + filterHtml + '</div>' +
          '</div>' +

          '<div id="cond-cards-container">' +
            buildConditionCardsHtml(ch) +
          '</div>' +
        '</div>' +
      '</div>';
  }

  function open(charId) {
    uiState.charId = resolveDefaultCharId(charId);
    uiState.isOpen = true;
    render();
  }

  function close() {
    uiState.isOpen = false;
    if (typeof document === 'undefined') return;
    var rootEl = document.getElementById('extra-modal-root');
    if (rootEl && rootEl.getAttribute('data-owner') === 'conditions') {
      rootEl.innerHTML = '';
      rootEl.setAttribute('data-owner', '');
    }
  }

  function bindEvents() {
    if (typeof document === 'undefined') return;
    var rootEl = document.getElementById('extra-modal-root');
    if (!rootEl) return;

    if (_boundRootEl !== rootEl) {
      _boundRootEl = rootEl;

      rootEl.addEventListener('click', function (ev) {
        if (rootEl.getAttribute('data-owner') !== 'conditions') return;

        if (ev.target && ev.target.id === 'extra-modal-backdrop') {
          close();
          return;
        }

        var t = ev.target;
        while (t && t !== rootEl && t.tagName !== 'BUTTON') {
          t = t.parentNode;
        }
        if (!t || t.tagName !== 'BUTTON') return;

        if (t.getAttribute('data-cond-close')) {
          close();
          return;
        }

        var toggleName = t.getAttribute('data-cond-toggle');
        if (toggleName !== null) {
          var res = toggleConditionOnCharacter(uiState.charId, toggleName);
          if (res) {
            render();
          }
          return;
        }

        var exhDelta = t.getAttribute('data-cond-exh-delta');
        if (exhDelta !== null) {
          adjustExhaustionOnCharacter(uiState.charId, utils.toInt(exhDelta, 0));
          render();
          return;
        }

        var filterKey = t.getAttribute('data-cond-filter');
        if (filterKey) {
          uiState.filterMode = filterKey;
          render();
          return;
        }

        if (t.getAttribute('data-cond-clear-all')) {
          clearConditionsOnCharacter(uiState.charId);
          render();
          return;
        }

        if (t.getAttribute('data-cond-clear-search')) {
          uiState.search = '';
          uiState.filterMode = 'all';
          render();
          var sEl = document.getElementById('cond-search-input');
          if (sEl && sEl.focus) sEl.focus();
          return;
        }
      });

      rootEl.addEventListener('change', function (ev) {
        if (rootEl.getAttribute('data-owner') !== 'conditions') return;
        if (ev.target && ev.target.id === 'cond-char-select') {
          uiState.charId = ev.target.value;
          render();
        }
      });

      rootEl.addEventListener('input', function (ev) {
        if (rootEl.getAttribute('data-owner') !== 'conditions') return;
        if (ev.target && ev.target.id === 'cond-search-input') {
          uiState.search = ev.target.value;
          var cardsWrap = document.getElementById('cond-cards-container');
          if (cardsWrap) {
            var ch = uiState.charId ? stateMod.getCharacterById(uiState.charId) : null;
            cardsWrap.innerHTML = buildConditionCardsHtml(ch);
          }
        }
      });
    }

    if (!_stateListenerBound && stateMod && typeof stateMod.on === 'function') {
      _stateListenerBound = true;
      stateMod.on('change', function (payload) {
        if (!uiState.isOpen) return;
        if (payload && (payload.source === 'conditions_toggle' ||
            payload.source === 'conditions_exhaustion' ||
            payload.source === 'conditions_clear')) {
          return;
        }
        var activeEl = document.activeElement;
        if (activeEl && activeEl.id === 'cond-search-input') return;
        var el = document.getElementById('extra-modal-root');
        if (el && el.getAttribute('data-owner') === 'conditions') {
          render();
        }
      });
    }
  }

  DND.uiConditions = {
    open: open,
    close: close,
    bindEvents: bindEvents,
    CONDITIONS_RULES_55E: CONDITIONS_RULES_55E,
    getActiveConditionSummary: getActiveConditionSummary,
    toggleConditionOnCharacter: toggleConditionOnCharacter
  };
})(typeof window !== 'undefined' ? window : global);
