/* ==========================================================================
   Grupo & Viagem 5.5e — Resumo do Grupo, Ordem de Marcha, Vigília & Tesouro
   Compatível com Safari 12.1 / iOS 12 e Node para testes unitários
   ========================================================================== */
(function (root) {
  'use strict';

  var DND = root.DND = root.DND || {};
  var utils = DND.utils;
  var stateMod = DND.state;

  var TRAVEL_STORAGE_KEY = 'dnd55_party_travel_v1';

  var PACE_OPTIONS = [
    { key: 'slow', label: 'Lento — Furtivo' },
    { key: 'normal', label: 'Normal' },
    { key: 'fast', label: 'Rápido — -5 Perc. Passiva' }
  ];

  var LIGHT_OPTIONS = [
    { key: 'torch', label: 'Tocha 6m/12m' },
    { key: 'lantern', label: 'Lanterna' },
    { key: 'light_spell', label: 'Magia Luz' },
    { key: 'darkvision', label: 'Visão no Escuro' },
    { key: 'darkness', label: 'Escuridão' }
  ];

  var MARCH_POSITIONS = [
    { key: 'vanguard', label: 'Vanguarda' },
    { key: 'center', label: 'Centro' },
    { key: 'rearguard', label: 'Retaguarda' }
  ];

  var WATCH_SHIFT_LABELS = [
    '1º Turno',
    '2º Turno',
    '3º Turno',
    '4º Turno'
  ];

  var COIN_DEFS = [
    { key: 'pl', label: 'PL', name: 'Platina' },
    { key: 'po', label: 'PO', name: 'Ouro' },
    { key: 'pe', label: 'PE', name: 'Electro' },
    { key: 'pp', label: 'PP', name: 'Prata' },
    { key: 'pc', label: 'PC', name: 'Cobre' }
  ];

  var uiState = {
    isOpen: false,
    tab: 'summary', // 'summary' | 'travel' | 'coins'
    coins: { pl: 0, po: 0, pe: 0, pp: 0, pc: 0 },
    selectedCharIds: {},
    eventsBound: false
  };

  function getSkillDef(skillKey, fallbackAb) {
    var skills = (stateMod && stateMod.SKILLS) ? stateMod.SKILLS : [];
    for (var i = 0; i < skills.length; i++) {
      if (skills[i].key === skillKey) {
        return skills[i];
      }
    }
    return { key: skillKey, label: skillKey, ab: fallbackAb };
  }

  function computeSkillTotal(charObj, skillKey, fallbackAb) {
    var skillDef = getSkillDef(skillKey, fallbackAb);
    if (stateMod && typeof stateMod.getSkillTotal === 'function') {
      return stateMod.getSkillTotal(charObj, skillDef);
    }
    var score = charObj && charObj.abilities && charObj.abilities[skillDef.ab] !== undefined
      ? charObj.abilities[skillDef.ab]
      : 10;
    var base = utils.mod(score);
    var rank = charObj && charObj.skills && charObj.skills[skillDef.key]
      ? utils.toInt(charObj.skills[skillDef.key], 0)
      : 0;
    var prof = rank * utils.profBonus(charObj ? charObj.level : 1);
    var exh = utils.toInt(charObj ? charObj.exhaustion : 0, 0) * -2;
    return base + prof + exh;
  }

  function parseLanguages(langStr) {
    var raw = String(langStr || '');
    if (!raw.trim()) return [];
    var parts = raw.split(/[,;/\n]+/);
    var out = [];
    var seen = {};
    for (var i = 0; i < parts.length; i++) {
      var item = parts[i].trim();
      if (!item) continue;
      var norm = item.toLowerCase();
      if (!Object.prototype.hasOwnProperty.call(seen, norm)) {
        seen[norm] = true;
        out.push(item);
      }
    }
    return out;
  }

  function countInventoryItems(inventory) {
    if (!Array.isArray(inventory)) return 0;
    var total = 0;
    for (var i = 0; i < inventory.length; i++) {
      var it = inventory[i];
      if (!it) continue;
      var q = it.qty !== undefined && it.qty !== null && it.qty !== ''
        ? Math.max(0, utils.toInt(it.qty, 1))
        : 1;
      total += q;
    }
    return total;
  }

  function formatKg(val) {
    var num = typeof val === 'number' && !isNaN(val) ? val : 0;
    if (Math.floor(num) === num) {
      return String(num) + ' kg';
    }
    return String(num).replace('.', ',') + ' kg';
  }

  function formatCoinsText(coinsObj) {
    var c = coinsObj || {};
    var parts = [];
    for (var i = 0; i < COIN_DEFS.length; i++) {
      var k = COIN_DEFS[i].key;
      var v = Math.max(0, utils.toInt(c[k], 0));
      if (v > 0) {
        parts.push(v + ' ' + COIN_DEFS[i].label);
      }
    }
    return parts.length > 0 ? parts.join(', ') : '0 PC';
  }

  function hasAnyCoins(coinsObj) {
    if (!coinsObj) return false;
    for (var i = 0; i < COIN_DEFS.length; i++) {
      if (Math.max(0, utils.toInt(coinsObj[COIN_DEFS[i].key], 0)) > 0) {
        return true;
      }
    }
    return false;
  }

  /**
   * Calcula o resumo tático do grupo (passivas, carga 5.5e, idiomas e destaques).
   */
  function getPartySummary(characters) {
    var list = Array.isArray(characters)
      ? characters
      : (stateMod && stateMod.data && Array.isArray(stateMod.data.characters) ? stateMod.data.characters : []);

    var members = [];
    var langSeen = {};
    var uniqueLanguages = [];
    var maxPerc = null;
    var maxInv = null;
    var maxIns = null;
    var totalCarry = 0;
    var totalHp = 0;
    var totalHpMax = 0;

    var i;
    for (i = 0; i < list.length; i++) {
      var ch = list[i];
      if (!ch) continue;

      var forScore = ch.abilities && ch.abilities['for'] !== undefined
        ? Math.max(0, utils.toInt(ch.abilities['for'], 10))
        : 10;
      var carryKg = Math.round(forScore * 7.5 * 10) / 10;

      var percTotal = computeSkillTotal(ch, 'percepcao', 'sab');
      var invTotal = computeSkillTotal(ch, 'investigacao', 'int');
      var insTotal = computeSkillTotal(ch, 'intuicao', 'sab');

      var passivePerception = 10 + percTotal;
      var passiveInvestigation = 10 + invTotal;
      var passiveInsight = 10 + insTotal;

      if (maxPerc === null || passivePerception > maxPerc) maxPerc = passivePerception;
      if (maxInv === null || passiveInvestigation > maxInv) maxInv = passiveInvestigation;
      if (maxIns === null || passiveInsight > maxIns) maxIns = passiveInsight;

      var hp = Math.max(0, utils.toInt(ch.hp, 0));
      var hpMax = Math.max(1, utils.toInt(ch.hpMax, 1));
      var hpTemp = Math.max(0, utils.toInt(ch.hpTemp, 0));
      totalHp += hp;
      totalHpMax += hpMax;
      totalCarry = Math.round((totalCarry + carryKg) * 10) / 10;

      var charLangs = parseLanguages(ch.languages);
      for (var l = 0; l < charLangs.length; l++) {
        var normL = charLangs[l].toLowerCase();
        if (!Object.prototype.hasOwnProperty.call(langSeen, normL)) {
          langSeen[normL] = true;
          uniqueLanguages.push(charLangs[l]);
        }
      }

      var invArr = Array.isArray(ch.inventory) ? ch.inventory : [];
      members.push({
        id: ch.id || '',
        name: ch.name || 'Personagem',
        className: ch.className || '',
        level: Math.max(1, utils.toInt(ch.level, 1)),
        hp: hp,
        hpMax: hpMax,
        hpTemp: hpTemp,
        ac: utils.toInt(ch.ac, 10),
        speed: ch.speed || '9 m',
        heroicInspiration: Boolean(ch.heroicInspiration),
        passivePerception: passivePerception,
        passiveInvestigation: passiveInvestigation,
        passiveInsight: passiveInsight,
        strScore: forScore,
        carryCapacityKg: carryKg,
        itemCount: countInventoryItems(invArr),
        uniqueItemCount: invArr.length,
        languages: String(ch.languages || ''),
        languagesList: charLangs,
        exhaustion: Math.max(0, utils.toInt(ch.exhaustion, 0)),
        conditions: Array.isArray(ch.conditions) ? ch.conditions.slice() : [],
        isTopPerception: false,
        isTopInvestigation: false,
        isTopInsight: false
      });
    }

    for (i = 0; i < members.length; i++) {
      members[i].isTopPerception = maxPerc !== null && members[i].passivePerception === maxPerc;
      members[i].isTopInvestigation = maxInv !== null && members[i].passiveInvestigation === maxInv;
      members[i].isTopInsight = maxIns !== null && members[i].passiveInsight === maxIns;
    }

    return {
      members: members,
      highestPassives: {
        perception: maxPerc,
        investigation: maxInv,
        insight: maxIns
      },
      languages: uniqueLanguages,
      totalCarryCapacityKg: totalCarry,
      totalHp: totalHp,
      totalHpMax: totalHpMax
    };
  }

  /**
   * Divide moedas entre N personagens convertendo sobras para baixo quando exato
   * (1 PL = 10 PO, 1 PO = 10 PP, 1 PE = 5 PP, 1 PP = 10 PC).
   */
  function splitCoinsAmongParty(coinsObj, count) {
    var src = coinsObj || {};
    var pl = Math.max(0, utils.toInt(src.pl, 0));
    var po = Math.max(0, utils.toInt(src.po, 0));
    var pe = Math.max(0, utils.toInt(src.pe, 0));
    var pp = Math.max(0, utils.toInt(src.pp, 0));
    var pc = Math.max(0, utils.toInt(src.pc, 0));

    var n = utils.toInt(count, 0);
    if (n <= 0) {
      return {
        perChar: { pl: 0, po: 0, pe: 0, pp: 0, pc: 0 },
        remainder: { pl: pl, po: po, pe: pe, pp: pp, pc: pc }
      };
    }

    var perPl = Math.floor(pl / n);
    var remPl = pl % n;

    var totalPo = po + remPl * 10;
    var perPo = Math.floor(totalPo / n);
    var remPo = totalPo % n;

    var perPe = Math.floor(pe / n);
    var remPe = pe % n;

    var totalPp = pp + remPo * 10 + remPe * 5;
    var perPp = Math.floor(totalPp / n);
    var remPp = totalPp % n;

    var totalPc = pc + remPp * 10;
    var perPc = Math.floor(totalPc / n);
    var remPc = totalPc % n;

    return {
      perChar: {
        pl: perPl,
        po: perPo,
        pe: perPe,
        pp: perPp,
        pc: perPc
      },
      remainder: {
        pl: 0,
        po: 0,
        pe: 0,
        pp: 0,
        pc: remPc
      }
    };
  }

  function isValidKey(list, key) {
    for (var i = 0; i < list.length; i++) {
      if (list[i].key === key) return true;
    }
    return false;
  }

  function createDefaultTravelState() {
    return {
      pace: 'normal',
      lightSource: 'torch',
      marchingOrder: {},
      watchShifts: ['', '', '', '']
    };
  }

  function normalizeTravelState(raw) {
    var def = createDefaultTravelState();
    if (!raw || typeof raw !== 'object') return def;

    var pace = isValidKey(PACE_OPTIONS, raw.pace) ? raw.pace : def.pace;
    var lightSource = isValidKey(LIGHT_OPTIONS, raw.lightSource) ? raw.lightSource : def.lightSource;

    var order = {};
    if (raw.marchingOrder && typeof raw.marchingOrder === 'object') {
      var k;
      for (k in raw.marchingOrder) {
        if (Object.prototype.hasOwnProperty.call(raw.marchingOrder, k)) {
          var pos = raw.marchingOrder[k];
          order[k] = isValidKey(MARCH_POSITIONS, pos) ? pos : 'center';
        }
      }
    }

    var shifts = ['', '', '', ''];
    if (Array.isArray(raw.watchShifts)) {
      for (var i = 0; i < 4; i++) {
        shifts[i] = raw.watchShifts[i] ? String(raw.watchShifts[i]) : '';
      }
    }

    return {
      pace: pace,
      lightSource: lightSource,
      marchingOrder: order,
      watchShifts: shifts
    };
  }

  function getTravelState() {
    var raw = utils.lsGet(TRAVEL_STORAGE_KEY, '');
    if (!raw) {
      return createDefaultTravelState();
    }
    try {
      var parsed = JSON.parse(raw);
      return normalizeTravelState(parsed);
    } catch (e) {
      return createDefaultTravelState();
    }
  }

  function saveTravelState(travelObj) {
    var normalized = normalizeTravelState(travelObj);
    utils.lsSet(TRAVEL_STORAGE_KEY, JSON.stringify(normalized));
    return normalized;
  }

  function ensureSelectedDefaults() {
    var chars = (stateMod && stateMod.data && Array.isArray(stateMod.data.characters))
      ? stateMod.data.characters
      : [];
    for (var i = 0; i < chars.length; i++) {
      var id = chars[i].id;
      if (id && !Object.prototype.hasOwnProperty.call(uiState.selectedCharIds, id)) {
        uiState.selectedCharIds[id] = true;
      }
    }
  }

  function getSelectedCharacters() {
    var chars = (stateMod && stateMod.data && Array.isArray(stateMod.data.characters))
      ? stateMod.data.characters
      : [];
    var out = [];
    for (var i = 0; i < chars.length; i++) {
      var ch = chars[i];
      if (!ch || !ch.id) continue;
      if (uiState.selectedCharIds[ch.id] !== false) {
        out.push(ch);
      }
    }
    return out;
  }

  function open(tabName) {
    if (tabName === 'summary' || tabName === 'travel' || tabName === 'coins') {
      uiState.tab = tabName;
    }
    uiState.isOpen = true;
    ensureSelectedDefaults();
    render();
  }

  function close() {
    uiState.isOpen = false;
    if (typeof document === 'undefined') return;
    var rootEl = document.getElementById('extra-modal-root');
    if (rootEl && rootEl.getAttribute('data-owner') === 'partyhud') {
      rootEl.innerHTML = '';
      rootEl.setAttribute('data-owner', '');
    }
  }

  function renderSummaryTab() {
    var chars = (stateMod && stateMod.data && Array.isArray(stateMod.data.characters))
      ? stateMod.data.characters
      : [];
    var summary = getPartySummary(chars);

    if (summary.members.length === 0) {
      return '<p class="muted" style="text-align:center; padding:16px 0;">Nenhum personagem cadastrado no grupo ainda.</p>';
    }

    var langHtml = '';
    if (summary.languages.length === 0) {
      langHtml = '<span class="muted">Nenhum idioma registrado.</span>';
    } else {
      for (var l = 0; l < summary.languages.length; l++) {
        langHtml += '<span class="badge">' + utils.escapeHtml(summary.languages[l]) + '</span>';
      }
    }

    var html = '' +
      '<div class="card" style="background-color:var(--bg-elevated);">' +
        '<div class="row-wrap" style="margin-bottom:8px;">' +
          '<span class="badge">Membros: ' + summary.members.length + '</span>' +
          '<span class="badge badge-heal">PV Grupo: ' + summary.totalHp + ' / ' + summary.totalHpMax + '</span>' +
          '<span class="badge badge-gold">Maior Perc. Passiva: ' + summary.highestPassives.perception + '</span>' +
          '<span class="badge badge-arcane">Maior Inv. Passiva: ' + summary.highestPassives.investigation + '</span>' +
          '<span class="badge badge-heal">Maior Int. Passiva: ' + summary.highestPassives.insight + '</span>' +
          '<span class="badge">Carga Total: ' + utils.escapeHtml(formatKg(summary.totalCarryCapacityKg)) + '</span>' +
        '</div>' +
        '<div class="field-label">Idiomas Falados pelo Grupo</div>' +
        '<div class="row-wrap">' + langHtml + '</div>' +
      '</div>';

    for (var i = 0; i < summary.members.length; i++) {
      var m = summary.members[i];
      var hpRatio = m.hpMax > 0 ? (m.hp / m.hpMax) : 0;
      var hpBadgeCls = hpRatio <= 0.25 ? 'badge-danger' : (hpRatio <= 0.6 ? 'badge-gold' : 'badge-heal');
      var hpText = m.hp + '/' + m.hpMax + (m.hpTemp > 0 ? (' (+' + m.hpTemp + ')') : '');

      var condBadges = '';
      if (m.exhaustion > 0) {
        condBadges += '<span class="badge badge-danger">Exaustão ' + m.exhaustion + '</span>';
      }
      for (var c = 0; c < m.conditions.length; c++) {
        condBadges += '<span class="badge badge-danger">' + utils.escapeHtml(m.conditions[c]) + '</span>';
      }

      var itemLabel = m.itemCount === 1 ? '1 item' : (m.itemCount + ' itens');

      html += '' +
        '<div class="card" style="background-color:var(--bg-elevated); margin-bottom:8px;">' +
          '<div class="row-between" style="flex-wrap:wrap; margin-bottom:6px;">' +
            '<div>' +
              '<strong>' + utils.escapeHtml(m.name) + '</strong> ' +
              '<span class="muted">' + utils.escapeHtml(m.className) + ' &bull; Nv. ' + m.level + '</span> ' +
              (m.heroicInspiration ? '<span class="badge badge-gold">&#9733; Inspiração Heroica</span>' : '') +
            '</div>' +
            '<div class="row-wrap">' +
              '<span class="badge ' + hpBadgeCls + '">PV ' + utils.escapeHtml(hpText) + '</span>' +
              '<span class="badge">CA ' + m.ac + '</span>' +
              '<span class="badge">Desl. ' + utils.escapeHtml(m.speed) + '</span>' +
            '</div>' +
          '</div>' +
          '<div class="row-wrap" style="margin-bottom:6px;">' +
            '<span class="badge ' + (m.isTopPerception ? 'badge-gold' : '') + '">Perc. Passiva: ' + m.passivePerception + (m.isTopPerception ? ' &#9733;' : '') + '</span>' +
            '<span class="badge ' + (m.isTopInvestigation ? 'badge-arcane' : '') + '">Inv. Passiva: ' + m.passiveInvestigation + (m.isTopInvestigation ? ' &#9733;' : '') + '</span>' +
            '<span class="badge ' + (m.isTopInsight ? 'badge-heal' : '') + '">Int. Passiva: ' + m.passiveInsight + (m.isTopInsight ? ' &#9733;' : '') + '</span>' +
          '</div>' +
          '<div class="row-between" style="flex-wrap:wrap;">' +
            '<span class="muted">Carga 5.5e: <strong>' + utils.escapeHtml(formatKg(m.carryCapacityKg)) + '</strong> (FOR ' + m.strScore + ') &bull; ' + utils.escapeHtml(itemLabel) + '</span>' +
            '<span class="muted">Idiomas: ' + utils.escapeHtml(m.languages || 'Nenhum') + '</span>' +
          '</div>' +
          (condBadges ? '<div class="row-wrap" style="margin-top:6px;">' + condBadges + '</div>' : '') +
        '</div>';
    }

    return html;
  }

  function renderTravelTab() {
    var chars = (stateMod && stateMod.data && Array.isArray(stateMod.data.characters))
      ? stateMod.data.characters
      : [];
    var travel = getTravelState();

    var paceOpts = '';
    var i;
    for (i = 0; i < PACE_OPTIONS.length; i++) {
      paceOpts += '<option value="' + PACE_OPTIONS[i].key + '"' + (travel.pace === PACE_OPTIONS[i].key ? ' selected' : '') + '>' + utils.escapeHtml(PACE_OPTIONS[i].label) + '</option>';
    }

    var lightOpts = '';
    for (i = 0; i < LIGHT_OPTIONS.length; i++) {
      lightOpts += '<option value="' + LIGHT_OPTIONS[i].key + '"' + (travel.lightSource === LIGHT_OPTIONS[i].key ? ' selected' : '') + '>' + utils.escapeHtml(LIGHT_OPTIONS[i].label) + '</option>';
    }

    var groups = { vanguard: [], center: [], rearguard: [] };
    var marchRowsHtml = '';
    for (i = 0; i < chars.length; i++) {
      var ch = chars[i];
      var pos = travel.marchingOrder[ch.id] || 'center';
      if (!groups[pos]) pos = 'center';
      groups[pos].push(ch.name);

      var posBtns = '';
      for (var p = 0; p < MARCH_POSITIONS.length; p++) {
        var mp = MARCH_POSITIONS[p];
        posBtns += '<button type="button" class="btn btn-xs btn-ghost ' + (pos === mp.key ? 'is-active' : '') + '" data-ph-march-char="' + utils.escapeHtml(ch.id) + '" data-ph-march-pos="' + mp.key + '">' + utils.escapeHtml(mp.label) + '</button>';
      }

      marchRowsHtml += '' +
        '<div class="row-between ref-row" style="flex-wrap:wrap;">' +
          '<div><strong>' + utils.escapeHtml(ch.name) + '</strong> <span class="muted">(CA ' + utils.toInt(ch.ac, 10) + ')</span></div>' +
          '<div class="row-wrap">' + posBtns + '</div>' +
        '</div>';
    }
    if (chars.length === 0) {
      marchRowsHtml = '<p class="muted">Nenhum personagem disponível para ordenar.</p>';
    }

    var watchHtml = '';
    for (var s = 0; s < 4; s++) {
      var assignedId = travel.watchShifts[s] || '';
      var assignedChar = assignedId && stateMod ? stateMod.getCharacterById(assignedId) : null;
      var charOpts = '<option value="">Ninguém</option>';
      for (var c = 0; c < chars.length; c++) {
        charOpts += '<option value="' + utils.escapeHtml(chars[c].id) + '"' + (assignedId === chars[c].id ? ' selected' : '') + '>' + utils.escapeHtml(chars[c].name) + '</option>';
      }

      var ppVal = assignedChar ? (10 + computeSkillTotal(assignedChar, 'percepcao', 'sab')) : null;
      var percMod = assignedChar ? computeSkillTotal(assignedChar, 'percepcao', 'sab') : 0;

      watchHtml += '' +
        '<div class="row-between ref-row" style="flex-wrap:wrap;">' +
          '<div style="min-width:84px; font-weight:700;">' + utils.escapeHtml(WATCH_SHIFT_LABELS[s]) + '</div>' +
          '<div style="flex:1 1 170px; margin:3px 6px;">' +
            '<select data-ph-watch-shift="' + s + '">' + charOpts + '</select>' +
          '</div>' +
          '<div class="row-wrap">' +
            (assignedChar
              ? '<span class="badge badge-gold">Perc. Passiva: ' + ppVal + '</span>'
              : '<span class="badge">Sem vigia</span>') +
            '<button type="button" class="btn btn-xs btn-primary" data-ph-watch-roll="' + s + '"' + (assignedChar ? '' : ' disabled') + '>' +
              '&#127922; Rolar Percepção' + (assignedChar ? (' (' + utils.formatMod(percMod) + ')') : '') +
            '</button>' +
          '</div>' +
        '</div>';
    }

    var fastNotice = travel.pace === 'fast'
      ? '<div class="muted" style="margin-top:8px; color:var(--accent-warn, var(--accent-primary));">&#9888; Ritmo Rápido aplica -5 na Percepção Passiva durante a marcha.</div>'
      : '';

    return '' +
      '<div class="card" style="background-color:var(--bg-elevated);">' +
        '<div class="grid-2">' +
          '<div>' +
            '<label class="field-label" for="ph-travel-pace">Ritmo de Viagem</label>' +
            '<select id="ph-travel-pace">' + paceOpts + '</select>' +
          '</div>' +
          '<div>' +
            '<label class="field-label" for="ph-travel-light">Fonte de Luz</label>' +
            '<select id="ph-travel-light">' + lightOpts + '</select>' +
          '</div>' +
        '</div>' +
        fastNotice +
      '</div>' +

      '<div class="card" style="background-color:var(--bg-elevated);">' +
        '<h4 style="margin-bottom:8px; color:var(--accent-primary);">&#128099; Ordem de Marcha</h4>' +
        '<div class="row-wrap" style="margin-bottom:8px;">' +
          '<span class="badge badge-gold">Vanguarda: ' + utils.escapeHtml(groups.vanguard.length ? groups.vanguard.join(', ') : '—') + '</span>' +
          '<span class="badge">Centro: ' + utils.escapeHtml(groups.center.length ? groups.center.join(', ') : '—') + '</span>' +
          '<span class="badge badge-arcane">Retaguarda: ' + utils.escapeHtml(groups.rearguard.length ? groups.rearguard.join(', ') : '—') + '</span>' +
        '</div>' +
        marchRowsHtml +
      '</div>' +

      '<div class="card" style="background-color:var(--bg-elevated);">' +
        '<h4 style="margin-bottom:8px; color:var(--accent-primary);">&#127769; Turnos de Vigília (Acampamento)</h4>' +
        watchHtml +
      '</div>';
  }

  function renderCoinPreviewHtml() {
    var selected = getSelectedCharacters();
    var split = splitCoinsAmongParty(uiState.coins, selected.length);
    var perStr = formatCoinsText(split.perChar);
    var remStr = hasAnyCoins(split.remainder) ? formatCoinsText(split.remainder) : 'Nenhuma';
    var canDistribute = selected.length > 0 && hasAnyCoins(split.perChar);

    return '' +
      '<div class="row-between" style="flex-wrap:wrap; margin-bottom:6px;">' +
        '<span>Cada personagem (' + selected.length + ') recebe:</span>' +
        '<strong style="color:var(--accent-primary);">' + utils.escapeHtml(perStr) + '</strong>' +
      '</div>' +
      '<div class="row-between" style="flex-wrap:wrap; margin-bottom:10px;">' +
        '<span class="muted">Sobra indivisível:</span>' +
        '<span class="muted"><strong>' + utils.escapeHtml(remStr) + '</strong></span>' +
      '</div>' +
      '<button type="button" class="btn btn-primary" style="width:100%;" data-ph-coins-distribute="1"' + (canDistribute ? '' : ' disabled') + '>' +
        '&#128176; Distribuir para o Grupo' +
      '</button>';
  }

  function updateCoinPreview() {
    if (typeof document === 'undefined') return;
    var previewEl = document.getElementById('ph-coin-preview');
    if (previewEl) {
      previewEl.innerHTML = renderCoinPreviewHtml();
    }
  }

  function renderCoinsTab() {
    ensureSelectedDefaults();
    var chars = (stateMod && stateMod.data && Array.isArray(stateMod.data.characters))
      ? stateMod.data.characters
      : [];

    var inputsHtml = '';
    var i;
    for (i = 0; i < COIN_DEFS.length; i++) {
      var cd = COIN_DEFS[i];
      var val = Math.max(0, utils.toInt(uiState.coins[cd.key], 0));
      inputsHtml += '' +
        '<div style="text-align:center;">' +
          '<label class="field-label" for="ph-coin-' + cd.key + '">' + cd.label + '</label>' +
          '<input id="ph-coin-' + cd.key + '" data-ph-coin-input="' + cd.key + '" type="number" min="0" step="1" value="' + val + '" style="text-align:center; font-weight:700;">' +
        '</div>';
    }

    var charsHtml = '';
    for (i = 0; i < chars.length; i++) {
      var ch = chars[i];
      var isChecked = uiState.selectedCharIds[ch.id] !== false;
      var curPo = ch.currency ? utils.toInt(ch.currency.po, 0) : 0;
      charsHtml += '' +
        '<label style="display:flex; align-items:center; justify-content:space-between; padding:6px 4px; border-bottom:1px solid var(--border-color); cursor:pointer;">' +
          '<span style="display:inline-flex; align-items:center;">' +
            '<input type="checkbox" data-ph-coin-char="' + utils.escapeHtml(ch.id) + '"' + (isChecked ? ' checked' : '') + ' style="width:18px; height:18px; padding:0; margin:0 8px 0 0; -webkit-appearance:checkbox; appearance:checkbox; flex-shrink:0;">' +
            '<strong>' + utils.escapeHtml(ch.name) + '</strong>' +
          '</span>' +
          '<span class="muted">Atual: ' + curPo + ' PO</span>' +
        '</label>';
    }
    if (chars.length === 0) {
      charsHtml = '<p class="muted">Nenhum personagem disponível para receber moedas.</p>';
    }

    return '' +
      '<div class="card" style="background-color:var(--bg-elevated);">' +
        '<h4 style="margin-bottom:8px; color:var(--accent-primary);">&#129689; Moedas Encontradas</h4>' +
        '<div style="display:grid; grid-template-columns:repeat(5, 1fr); grid-gap:8px;">' +
          inputsHtml +
        '</div>' +
      '</div>' +

      '<div class="card" style="background-color:var(--bg-elevated);">' +
        '<div class="row-between" style="flex-wrap:wrap; margin-bottom:6px;">' +
          '<h4 style="color:var(--accent-primary);">Participantes da Divisão</h4>' +
          '<div class="row-wrap">' +
            '<button type="button" class="btn btn-xs btn-ghost" data-ph-coins-all="1">Todos</button>' +
            '<button type="button" class="btn btn-xs btn-ghost" data-ph-coins-none="1">Nenhum</button>' +
          '</div>' +
        '</div>' +
        charsHtml +
      '</div>' +

      '<div class="card" id="ph-coin-preview" style="background-color:var(--bg-elevated);">' +
        renderCoinPreviewHtml() +
      '</div>';
  }

  function distributeCoins() {
    var selected = getSelectedCharacters();
    if (selected.length === 0) {
      utils.showToast('Selecione ao menos um personagem.');
      return;
    }
    if (!hasAnyCoins(uiState.coins)) {
      utils.showToast('Informe ao menos uma moeda para dividir.');
      return;
    }

    var split = splitCoinsAmongParty(uiState.coins, selected.length);
    if (!hasAnyCoins(split.perChar)) {
      utils.showToast('Valor insuficiente para dividir entre ' + selected.length + ' personagens (sobra: ' + formatCoinsText(split.remainder) + ').');
      return;
    }

    var totalStr = formatCoinsText(uiState.coins);
    var perStr = formatCoinsText(split.perChar);
    var remStr = hasAnyCoins(split.remainder) ? formatCoinsText(split.remainder) : '';
    var names = [];

    var i;
    for (i = 0; i < selected.length; i++) {
      var ch = selected[i];
      names.push(ch.name);
      stateMod.addCoinsToCharacter(ch, split.perChar);
    }

    stateMod.save();

    if (DND.sync && typeof DND.sync.publishCharacterUpdate === 'function') {
      for (i = 0; i < selected.length; i++) {
        DND.sync.publishCharacterUpdate(selected[i].id, true);
      }
    }

    var chatText = 'Divisão de tesouro (' + totalStr + '): ' + perStr + ' para cada (' + names.join(', ') + ').' +
      (remStr ? (' Sobra: ' + remStr + '.') : '');

    if (stateMod && typeof stateMod.addChatMessage === 'function') {
      var isDm = stateMod.data && stateMod.data.settings && stateMod.data.settings.role === 'dm';
      var senderName = (stateMod.data && stateMod.data.settings && stateMod.data.settings.displayName) || (isDm ? 'Mestre' : 'Jogador');
      var chatObj = {
        id: utils.uid('chat'),
        ts: Date.now(),
        senderId: '',
        senderName: senderName,
        senderRole: isDm ? 'dm' : 'player',
        target: 'all',
        targetName: 'Todos',
        text: chatText
      };
      stateMod.addChatMessage(chatObj);
      if (DND.sync && typeof DND.sync.publishChatMessage === 'function') {
        DND.sync.publishChatMessage(chatObj);
      }
    }

    uiState.coins = { pl: 0, po: 0, pe: 0, pp: 0, pc: 0 };
    utils.showToast('Tesouro distribuído: ' + perStr + ' para cada!' + (remStr ? (' (Sobra: ' + remStr + ')') : ''));
    stateMod.emit('change', { source: 'party_coin_split' });
    render();
  }

  function render() {
    if (typeof document === 'undefined') return;
    var rootEl = document.getElementById('extra-modal-root');
    if (!rootEl) return;

    if (!uiState.isOpen) {
      if (rootEl.getAttribute('data-owner') === 'partyhud') {
        rootEl.innerHTML = '';
        rootEl.setAttribute('data-owner', '');
      }
      return;
    }

    rootEl.setAttribute('data-owner', 'partyhud');

    var tabs = [
      { key: 'summary', label: 'Resumo do Grupo' },
      { key: 'travel', label: 'Marcha & Vigília' },
      { key: 'coins', label: 'Dividir Tesouro (Moedas)' }
    ];
    var tabsHtml = '';
    for (var i = 0; i < tabs.length; i++) {
      tabsHtml += '<button type="button" class="btn btn-xs btn-ghost ' + (uiState.tab === tabs[i].key ? 'is-active' : '') + '" data-ph-tab="' + tabs[i].key + '">' + utils.escapeHtml(tabs[i].label) + '</button>';
    }

    var bodyHtml = '';
    if (uiState.tab === 'summary') {
      bodyHtml = renderSummaryTab();
    } else if (uiState.tab === 'travel') {
      bodyHtml = renderTravelTab();
    } else {
      bodyHtml = renderCoinsTab();
    }

    rootEl.innerHTML = '' +
      '<div class="modal-backdrop" id="extra-modal-backdrop">' +
        '<div class="modal-box modal-box-wide" role="dialog" aria-modal="true" aria-label="Grupo e Viagem 5.5e">' +
          '<div class="modal-header">' +
            '<div>' +
              '<h3 class="card-title">&#128737; Grupo &amp; Viagem 5.5e</h3>' +
              '<span class="muted">Passivas, carga, marcha, vigília e partilha de moedas</span>' +
            '</div>' +
            '<button type="button" class="btn btn-xs btn-ghost" data-partyhud-close="1">&#10005;</button>' +
          '</div>' +
          '<div class="row-wrap" style="margin-bottom:10px;">' + tabsHtml + '</div>' +
          '<div class="compendium-results" style="max-height:62vh;">' + bodyHtml + '</div>' +
        '</div>' +
      '</div>';
  }

  function bindEvents() {
    if (uiState.eventsBound || typeof document === 'undefined') return;
    var rootEl = document.getElementById('extra-modal-root');
    if (!rootEl) return;
    uiState.eventsBound = true;

    rootEl.addEventListener('click', function (ev) {
      if (rootEl.getAttribute('data-owner') !== 'partyhud') return;

      if (ev.target && ev.target.id === 'extra-modal-backdrop') {
        close();
        return;
      }

      var t = ev.target;
      while (t && t !== rootEl && t.tagName !== 'BUTTON') {
        t = t.parentNode;
      }
      if (!t || t.tagName !== 'BUTTON') return;

      if (t.getAttribute('data-partyhud-close')) {
        close();
        return;
      }

      var tab = t.getAttribute('data-ph-tab');
      if (tab) {
        uiState.tab = tab;
        render();
        return;
      }

      var marchChar = t.getAttribute('data-ph-march-char');
      var marchPos = t.getAttribute('data-ph-march-pos');
      if (marchChar && marchPos) {
        var travel = getTravelState();
        travel.marchingOrder[marchChar] = marchPos;
        saveTravelState(travel);
        render();
        return;
      }

      var watchRollIdx = t.getAttribute('data-ph-watch-roll');
      if (watchRollIdx !== null && watchRollIdx !== '') {
        var shiftIdx = utils.toInt(watchRollIdx, -1);
        var tr = getTravelState();
        var cid = shiftIdx >= 0 && shiftIdx < 4 ? tr.watchShifts[shiftIdx] : '';
        var ch = cid && stateMod ? stateMod.getCharacterById(cid) : null;
        if (!ch) return;
        var pMod = computeSkillTotal(ch, 'percepcao', 'sab');
        var formula = '1d20' + (pMod === 0 ? '' : (pMod > 0 ? '+' + pMod : String(pMod)));
        var label = 'Percepção (Vigília - ' + WATCH_SHIFT_LABELS[shiftIdx] + ')';
        if (DND.uiDice && typeof DND.uiDice.quickRoll === 'function') {
          DND.uiDice.quickRoll(formula, label, ch.name);
        } else {
          utils.showToast(ch.name + ': ' + label + ' (' + formula + ')');
        }
        return;
      }

      if (t.getAttribute('data-ph-coins-all')) {
        var allChars = (stateMod && stateMod.data && Array.isArray(stateMod.data.characters)) ? stateMod.data.characters : [];
        for (var a = 0; a < allChars.length; a++) {
          uiState.selectedCharIds[allChars[a].id] = true;
        }
        render();
        return;
      }

      if (t.getAttribute('data-ph-coins-none')) {
        var noneChars = (stateMod && stateMod.data && Array.isArray(stateMod.data.characters)) ? stateMod.data.characters : [];
        for (var n = 0; n < noneChars.length; n++) {
          uiState.selectedCharIds[noneChars[n].id] = false;
        }
        render();
        return;
      }

      if (t.getAttribute('data-ph-coins-distribute')) {
        distributeCoins();
      }
    });

    rootEl.addEventListener('change', function (ev) {
      if (rootEl.getAttribute('data-owner') !== 'partyhud') return;
      var target = ev.target;
      if (!target) return;

      if (target.id === 'ph-travel-pace') {
        var trPace = getTravelState();
        trPace.pace = target.value;
        saveTravelState(trPace);
        render();
        return;
      }

      if (target.id === 'ph-travel-light') {
        var trLight = getTravelState();
        trLight.lightSource = target.value;
        saveTravelState(trLight);
        render();
        return;
      }

      var shiftAttr = target.getAttribute('data-ph-watch-shift');
      if (shiftAttr !== null && shiftAttr !== '') {
        var idx = utils.toInt(shiftAttr, -1);
        if (idx >= 0 && idx < 4) {
          var trShift = getTravelState();
          trShift.watchShifts[idx] = target.value || '';
          saveTravelState(trShift);
          render();
        }
        return;
      }

      var coinCharId = target.getAttribute('data-ph-coin-char');
      if (coinCharId) {
        uiState.selectedCharIds[coinCharId] = Boolean(target.checked);
        updateCoinPreview();
      }
    });

    rootEl.addEventListener('input', function (ev) {
      if (rootEl.getAttribute('data-owner') !== 'partyhud') return;
      var target = ev.target;
      if (!target) return;
      var coinKey = target.getAttribute('data-ph-coin-input');
      if (coinKey && Object.prototype.hasOwnProperty.call(uiState.coins, coinKey)) {
        uiState.coins[coinKey] = Math.max(0, utils.toInt(target.value, 0));
        updateCoinPreview();
      }
    });

    if (stateMod && typeof stateMod.on === 'function') {
      stateMod.on('change', function () {
        var el = document.getElementById('extra-modal-root');
        if (uiState.isOpen && uiState.tab !== 'coins' && el && el.getAttribute('data-owner') === 'partyhud') {
          render();
        }
      });
    }
  }

  DND.uiPartyHud = {
    open: open,
    close: close,
    bindEvents: bindEvents,
    getPartySummary: getPartySummary,
    splitCoinsAmongParty: splitCoinsAmongParty,
    getTravelState: getTravelState,
    saveTravelState: saveTravelState
  };
})(typeof window !== 'undefined' ? window : global);
