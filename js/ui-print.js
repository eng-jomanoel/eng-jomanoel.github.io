/* ==========================================================================
   Ficha Imprimivel / PDF e Folha do Mestre (Grupo) — Grimorio da Mesa
   Compativel com Safari 12.1 / iOS 12 e Node para testes
   ========================================================================== */
(function (root) {
  'use strict';

  var DND = root.DND = root.DND || {};

  var FALLBACK_ABILITIES = [
    { key: 'for', label: 'FOR', full: 'For\u00e7a' },
    { key: 'des', label: 'DES', full: 'Destreza' },
    { key: 'con', label: 'CON', full: 'Constitui\u00e7\u00e3o' },
    { key: 'int', label: 'INT', full: 'Intelig\u00eancia' },
    { key: 'sab', label: 'SAB', full: 'Sabedoria' },
    { key: 'car', label: 'CAR', full: 'Carisma' }
  ];

  var FALLBACK_SKILLS = [
    { key: 'acrobacia', label: 'Acrobacia', ab: 'des' },
    { key: 'arcanismo', label: 'Arcanismo', ab: 'int' },
    { key: 'atletismo', label: 'Atletismo', ab: 'for' },
    { key: 'atuacao', label: 'Atua\u00e7\u00e3o', ab: 'car' },
    { key: 'enganacao', label: 'Engana\u00e7\u00e3o', ab: 'car' },
    { key: 'furtividade', label: 'Furtividade', ab: 'des' },
    { key: 'historia', label: 'Hist\u00f3ria', ab: 'int' },
    { key: 'intimidacao', label: 'Intimida\u00e7\u00e3o', ab: 'car' },
    { key: 'intuicao', label: 'Intui\u00e7\u00e3o', ab: 'sab' },
    { key: 'investigacao', label: 'Investiga\u00e7\u00e3o', ab: 'int' },
    { key: 'lidar_animais', label: 'Lidar com Animais', ab: 'sab' },
    { key: 'medicina', label: 'Medicina', ab: 'sab' },
    { key: 'natureza', label: 'Natureza', ab: 'int' },
    { key: 'percepcao', label: 'Percep\u00e7\u00e3o', ab: 'sab' },
    { key: 'persuasao', label: 'Persuas\u00e3o', ab: 'car' },
    { key: 'prestidigitacao', label: 'Prestidigita\u00e7\u00e3o', ab: 'des' },
    { key: 'religiao', label: 'Religi\u00e3o', ab: 'int' },
    { key: 'sobrevivencia', label: 'Sobreviv\u00eancia', ab: 'sab' }
  ];

  var uiState = {
    isOpen: false,
    selectedCharId: ''
  };

  var eventsBound = false;

  function getUtils() {
    if (DND.utils) return DND.utils;
    return {
      escapeHtml: function (str) {
        if (str === null || str === undefined) return '';
        return String(str)
          .replace(/&/g, '&amp;')
          .replace(/</g, '&lt;')
          .replace(/>/g, '&gt;')
          .replace(/"/g, '&quot;')
          .replace(/'/g, '&#39;');
      },
      toInt: function (val, fallback) {
        var n = parseInt(val, 10);
        return isNaN(n) ? (fallback !== undefined ? fallback : 0) : n;
      },
      mod: function (score) {
        var n = parseInt(score, 10);
        if (isNaN(n)) n = 10;
        return Math.floor((n - 10) / 2);
      },
      formatMod: function (n) {
        var num = parseInt(n, 10);
        if (isNaN(num)) num = 0;
        return (num >= 0 ? '+' : '') + String(num);
      },
      profBonus: function (level) {
        var lvl = Math.max(1, parseInt(level, 10) || 1);
        return Math.floor((lvl - 1) / 4) + 2;
      },
      showToast: function () {}
    };
  }

  function getStateMod() {
    return DND.state || null;
  }

  function getAbilitiesList() {
    var st = getStateMod();
    return (st && Array.isArray(st.ABILITIES) && st.ABILITIES.length > 0) ? st.ABILITIES : FALLBACK_ABILITIES;
  }

  function getSkillsList() {
    var st = getStateMod();
    return (st && Array.isArray(st.SKILLS) && st.SKILLS.length > 0) ? st.SKILLS : FALLBACK_SKILLS;
  }

  function getCurrentRole() {
    var st = getStateMod();
    if (st && st.data && st.data.settings && st.data.settings.role === 'dm') {
      return 'dm';
    }
    return 'player';
  }

  function getCharactersList() {
    var st = getStateMod();
    if (st && st.data && Array.isArray(st.data.characters)) {
      return st.data.characters;
    }
    return [];
  }

  function findCharById(charId) {
    if (!charId) return null;
    var list = getCharactersList();
    for (var i = 0; i < list.length; i++) {
      if (list[i] && list[i].id === charId) {
        return list[i];
      }
    }
    return null;
  }

  function resolveDefaultCharId(explicitCharId) {
    if (explicitCharId && findCharById(explicitCharId)) {
      return explicitCharId;
    }
    var st = getStateMod();
    var settings = st && st.data && st.data.settings ? st.data.settings : null;
    if (settings && settings.activeTab && findCharById(settings.activeTab)) {
      return settings.activeTab;
    }
    if (settings && settings.myCharId && findCharById(settings.myCharId)) {
      return settings.myCharId;
    }
    var list = getCharactersList();
    if (list.length > 0 && list[0] && list[0].id) {
      return list[0].id;
    }
    return '';
  }

  function pad2(n) {
    var num = getUtils().toInt(n, 0);
    if (num < 0) num = 0;
    return num < 10 ? ('0' + num) : String(num);
  }

  function slugifyFilename(str, fallback) {
    var s = String(str || '').toLowerCase()
      .replace(/[\u00e0\u00e1\u00e2\u00e3\u00e4]/g, 'a')
      .replace(/[\u00e8\u00e9\u00ea\u00eb]/g, 'e')
      .replace(/[\u00ec\u00ed\u00ee\u00ef]/g, 'i')
      .replace(/[\u00f2\u00f3\u00f4\u00f5\u00f6]/g, 'o')
      .replace(/[\u00f9\u00fa\u00fb\u00fc]/g, 'u')
      .replace(/\u00e7/g, 'c')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '');
    return s || (fallback || 'documento');
  }

  function safeCharObject(raw) {
    var utils = getUtils();
    var ch = raw && typeof raw === 'object' ? raw : {};
    var abilities = ch.abilities && typeof ch.abilities === 'object' ? ch.abilities : {};
    var saves = ch.saves && typeof ch.saves === 'object' ? ch.saves : {};
    var skills = ch.skills && typeof ch.skills === 'object' ? ch.skills : {};
    var currency = ch.currency && typeof ch.currency === 'object' ? ch.currency : {};
    var deathSaves = ch.deathSaves && typeof ch.deathSaves === 'object' ? ch.deathSaves : {};
    var concentration = ch.concentration && typeof ch.concentration === 'object' ? ch.concentration : {};

    return {
      id: ch.id || '',
      name: ch.name || 'Personagem sem Nome',
      playerName: ch.playerName || '',
      className: ch.className || 'Aventureiro',
      species: ch.species || 'Humano',
      background: ch.background || '',
      level: Math.max(1, utils.toInt(ch.level, 1)),
      xp: Math.max(0, utils.toInt(ch.xp, 0)),
      profOverride: ch.profOverride !== undefined ? ch.profOverride : null,
      heroicInspiration: Boolean(ch.heroicInspiration),
      spellAbility: ch.spellAbility || '',
      hp: utils.toInt(ch.hp, 0),
      hpMax: Math.max(1, utils.toInt(ch.hpMax, 1)),
      hpTemp: Math.max(0, utils.toInt(ch.hpTemp, 0)),
      ac: utils.toInt(ch.ac, 10),
      initBonus: utils.toInt(ch.initBonus, 0),
      speed: ch.speed || '9 m',
      hitDice: ch.hitDice || (Math.max(1, utils.toInt(ch.level, 1)) + 'd8'),
      hitDiceUsed: Math.max(0, utils.toInt(ch.hitDiceUsed, 0)),
      deathSaves: {
        ok: Math.max(0, Math.min(3, utils.toInt(deathSaves.ok, 0))),
        fail: Math.max(0, Math.min(3, utils.toInt(deathSaves.fail, 0)))
      },
      exhaustion: Math.max(0, utils.toInt(ch.exhaustion, 0)),
      conditions: Array.isArray(ch.conditions) ? ch.conditions : [],
      concentration: {
        active: Boolean(concentration.active),
        spell: concentration.spell || ''
      },
      abilities: {
        for: abilities.for !== undefined ? utils.toInt(abilities.for, 10) : 10,
        des: abilities.des !== undefined ? utils.toInt(abilities.des, 10) : 10,
        con: abilities.con !== undefined ? utils.toInt(abilities.con, 10) : 10,
        int: abilities.int !== undefined ? utils.toInt(abilities.int, 10) : 10,
        sab: abilities.sab !== undefined ? utils.toInt(abilities.sab, 10) : 10,
        car: abilities.car !== undefined ? utils.toInt(abilities.car, 10) : 10
      },
      saves: saves,
      skills: skills,
      attacks: Array.isArray(ch.attacks) ? ch.attacks : [],
      spellSlots: ch.spellSlots && typeof ch.spellSlots === 'object' ? ch.spellSlots : {},
      features: Array.isArray(ch.features) ? ch.features : [],
      currency: {
        pc: Math.max(0, utils.toInt(currency.pc, 0)),
        pp: Math.max(0, utils.toInt(currency.pp, 0)),
        pe: Math.max(0, utils.toInt(currency.pe, 0)),
        po: Math.max(0, utils.toInt(currency.po, 0)),
        pl: Math.max(0, utils.toInt(currency.pl, 0))
      },
      inventory: Array.isArray(ch.inventory) ? ch.inventory : [],
      proficiencies: ch.proficiencies || '',
      languages: ch.languages !== undefined ? String(ch.languages) : '',
      notes: ch.notes || ''
    };
  }

  function calcProfBonus(ch) {
    var st = getStateMod();
    if (st && typeof st.getProfBonus === 'function') {
      return st.getProfBonus(ch);
    }
    var utils = getUtils();
    if (ch.profOverride !== null && ch.profOverride !== undefined && ch.profOverride !== '') {
      return utils.toInt(ch.profOverride, 2);
    }
    return utils.profBonus(ch.level);
  }

  function calcSaveTotal(ch, abKey) {
    var st = getStateMod();
    if (st && typeof st.getSaveTotal === 'function') {
      return st.getSaveTotal(ch, abKey);
    }
    var utils = getUtils();
    var score = ch.abilities && ch.abilities[abKey] !== undefined ? ch.abilities[abKey] : 10;
    var base = utils.mod(score);
    var prof = ch.saves && ch.saves[abKey] ? calcProfBonus(ch) : 0;
    var exh = utils.toInt(ch.exhaustion, 0) * -2;
    return base + prof + exh;
  }

  function calcSkillTotal(ch, skillObj) {
    var st = getStateMod();
    if (st && typeof st.getSkillTotal === 'function') {
      return st.getSkillTotal(ch, skillObj);
    }
    var utils = getUtils();
    var score = ch.abilities && ch.abilities[skillObj.ab] !== undefined ? ch.abilities[skillObj.ab] : 10;
    var base = utils.mod(score);
    var rank = ch.skills && ch.skills[skillObj.key] ? utils.toInt(ch.skills[skillObj.key], 0) : 0;
    var prof = rank * calcProfBonus(ch);
    var exh = utils.toInt(ch.exhaustion, 0) * -2;
    return base + prof + exh;
  }

  function calcInitiativeTotal(ch) {
    var st = getStateMod();
    if (st && typeof st.getInitiativeTotal === 'function') {
      return st.getInitiativeTotal(ch);
    }
    var utils = getUtils();
    var desScore = ch.abilities && ch.abilities.des !== undefined ? ch.abilities.des : 10;
    return utils.mod(desScore) + utils.toInt(ch.initBonus, 0);
  }

  function findSkillByKey(skillKey) {
    var list = getSkillsList();
    for (var i = 0; i < list.length; i++) {
      if (list[i].key === skillKey) return list[i];
    }
    return null;
  }

  function calcPassiveSkill(ch, skillKey) {
    var st = getStateMod();
    if (skillKey === 'percepcao' && st && typeof st.getPassivePerception === 'function') {
      return st.getPassivePerception(ch);
    }
    var sk = findSkillByKey(skillKey);
    return 10 + (sk ? calcSkillTotal(ch, sk) : 0);
  }

  function resolveSpellAbility(ch) {
    var st = getStateMod();
    if (st && typeof st.detectDefaultSpellAbility === 'function') {
      return st.detectDefaultSpellAbility(ch);
    }
    if (ch.spellAbility) return ch.spellAbility;
    return 'int';
  }

  function getAbilityLabel(abKey) {
    var list = getAbilitiesList();
    for (var i = 0; i < list.length; i++) {
      if (list[i].key === abKey) return list[i].label;
    }
    return String(abKey || '').toUpperCase();
  }

  function calcSpellSaveDc(ch) {
    var st = getStateMod();
    if (st && typeof st.getSpellSaveDc === 'function') {
      return st.getSpellSaveDc(ch);
    }
    var utils = getUtils();
    var ab = resolveSpellAbility(ch);
    var score = ch.abilities && ch.abilities[ab] !== undefined ? ch.abilities[ab] : 10;
    return 8 + calcProfBonus(ch) + utils.mod(score);
  }

  function calcSpellAttackBonus(ch) {
    var st = getStateMod();
    if (st && typeof st.getSpellAttackBonus === 'function') {
      return st.getSpellAttackBonus(ch);
    }
    var utils = getUtils();
    var ab = resolveSpellAbility(ch);
    var score = ch.abilities && ch.abilities[ab] !== undefined ? ch.abilities[ab] : 10;
    return calcProfBonus(ch) + utils.mod(score);
  }

  function getSharedPrintCss() {
    return '' +
      '@page { size: A4; margin: 10mm; }\n' +
      '* { box-sizing: border-box; }\n' +
      'html, body { margin: 0; padding: 0; background-color: #ffffff; color: #111111; font-family: -apple-system, BlinkMacSystemFont, "Helvetica Neue", Arial, sans-serif; font-size: 11px; line-height: 1.35; }\n' +
      '.no-print { background-color: #f3f3f3; border-bottom: 1px solid #cccccc; padding: 10px 16px; text-align: right; }\n' +
      '.no-print-title { float: left; font-weight: 700; font-size: 13px; line-height: 30px; color: #222222; }\n' +
      '.no-print-btn { display: inline-block; padding: 6px 14px; font-size: 12px; font-weight: 700; color: #ffffff; background-color: #111111; border: 1px solid #111111; border-radius: 4px; cursor: pointer; }\n' +
      '.no-print:after { content: ""; display: table; clear: both; }\n' +
      '.sheet-wrap { max-width: 920px; margin: 12px auto; padding: 0 12px 16px 12px; }\n' +
      'h1, h2, h3 { margin: 0; font-family: Georgia, "Times New Roman", serif; color: #000000; }\n' +
      '.header-box { border: 2px solid #111111; border-radius: 4px; padding: 8px 10px; margin-bottom: 8px; }\n' +
      '.header-table { width: 100%; border-collapse: collapse; }\n' +
      '.header-table td { vertical-align: middle; padding: 0; }\n' +
      '.char-name { font-size: 20px; font-weight: 700; letter-spacing: 0.2px; }\n' +
      '.char-meta { font-size: 11px; color: #333333; margin-top: 2px; }\n' +
      '.header-right { text-align: right; white-space: nowrap; }\n' +
      '.pill { display: inline-block; border: 1px solid #222222; border-radius: 3px; padding: 2px 6px; font-size: 10px; font-weight: 700; margin-left: 4px; margin-bottom: 2px; background-color: #f7f7f7; }\n' +
      '.vitals-table { width: 100%; border-collapse: separate; border-spacing: 4px 0; margin: 0 -4px 8px -4px; }\n' +
      '.vital-cell { border: 1px solid #222222; border-radius: 4px; padding: 5px 4px; text-align: center; vertical-align: middle; width: 14.28%; }\n' +
      '.vital-label { font-size: 8.5px; text-transform: uppercase; letter-spacing: 0.4px; color: #444444; font-weight: 700; display: block; }\n' +
      '.vital-value { font-size: 14px; font-weight: 700; color: #000000; display: block; margin-top: 1px; }\n' +
      '.vital-sub { font-size: 9px; color: #444444; display: block; }\n' +
      '.status-bar { border: 1px solid #555555; background-color: #f5f5f5; border-radius: 3px; padding: 4px 8px; margin-bottom: 8px; font-size: 10px; }\n' +
      '.two-col { display: table; width: 100%; table-layout: fixed; }\n' +
      '.col-left { display: table-cell; width: 37%; vertical-align: top; padding-right: 8px; }\n' +
      '.col-right { display: table-cell; width: 63%; vertical-align: top; padding-left: 8px; }\n' +
      '.section { border: 1px solid #222222; border-radius: 4px; margin-bottom: 8px; page-break-inside: avoid; break-inside: avoid; }\n' +
      '.section-title { background-color: #ececec; border-bottom: 1px solid #222222; padding: 4px 8px; font-size: 11px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.5px; -webkit-print-color-adjust: exact; print-color-adjust: exact; }\n' +
      '.section-body { padding: 6px 8px; }\n' +
      'table.data-table { width: 100%; border-collapse: collapse; font-size: 10px; }\n' +
      'table.data-table th, table.data-table td { border-bottom: 1px solid #cccccc; padding: 3px 4px; text-align: left; vertical-align: top; }\n' +
      'table.data-table th { font-size: 9px; text-transform: uppercase; color: #333333; background-color: #f6f6f6; border-bottom: 1px solid #888888; -webkit-print-color-adjust: exact; print-color-adjust: exact; }\n' +
      'table.data-table tr:last-child td { border-bottom: none; }\n' +
      '.num { text-align: right; white-space: nowrap; font-variant-numeric: tabular-nums; }\n' +
      '.center { text-align: center; }\n' +
      '.marker { display: inline-block; width: 13px; text-align: center; font-weight: 700; }\n' +
      '.muted { color: #555555; font-size: 9.5px; }\n' +
      '.legend { font-size: 8.5px; color: #555555; margin-top: 4px; border-top: 1px dotted #bbbbbb; padding-top: 3px; }\n' +
      '.slot-box { display: inline-block; border: 1px solid #444444; border-radius: 3px; padding: 3px 6px; margin-right: 4px; margin-bottom: 4px; font-size: 10px; }\n' +
      '.feat-item { border-bottom: 1px dotted #cccccc; padding: 4px 0; }\n' +
      '.feat-item:last-child { border-bottom: none; padding-bottom: 0; }\n' +
      '.feat-item:first-child { padding-top: 0; }\n' +
      '.feat-head { font-weight: 700; font-size: 10.5px; }\n' +
      '.feat-meta { font-size: 9px; color: #444444; font-weight: 400; margin-left: 4px; }\n' +
      '.feat-desc { font-size: 9.5px; color: #222222; margin-top: 2px; white-space: pre-wrap; }\n' +
      '.coin-strip { margin-bottom: 6px; padding-bottom: 4px; border-bottom: 1px solid #dddddd; font-size: 10px; }\n' +
      '.coin-tag { display: inline-block; border: 1px solid #555555; border-radius: 3px; padding: 1px 6px; margin-right: 4px; font-weight: 700; }\n' +
      '.notes-box { white-space: pre-wrap; font-size: 10px; min-height: 28px; }\n' +
      '.kv-line { margin-bottom: 4px; font-size: 10px; }\n' +
      '.kv-line:last-child { margin-bottom: 0; }\n' +
      '.doc-footer { text-align: center; font-size: 8.5px; color: #666666; margin-top: 6px; }\n' +
      '.dm-wrap { max-width: 1000px; margin: 10px auto; padding: 0 10px 14px 10px; }\n' +
      '.clock-pips { font-size: 12px; letter-spacing: 1px; white-space: nowrap; }\n' +
      '@media print {\n' +
      '  .no-print { display: none !important; }\n' +
      '  .sheet-wrap, .dm-wrap { max-width: none; margin: 0; padding: 0; }\n' +
      '  body { background-color: #ffffff; color: #000000; }\n' +
      '  .section { page-break-inside: avoid; break-inside: avoid; }\n' +
      '  table.data-table tr { page-break-inside: avoid; break-inside: avoid; }\n' +
      '}\n';
  }

  function formatSlotsPips(used, max) {
    var m = Math.max(0, max);
    var u = Math.max(0, Math.min(m, used));
    var out = '';
    for (var i = 0; i < m; i++) {
      out += i < u ? '\u25cf' : '\u25cb';
    }
    return out;
  }

  function buildPrintableSheetHtml(charObj) {
    var utils = getUtils();
    var esc = utils.escapeHtml;
    var ch = safeCharObject(charObj);
    var abilities = getAbilitiesList();
    var skills = getSkillsList();

    var profBonus = calcProfBonus(ch);
    var initTotal = calcInitiativeTotal(ch);
    var passivePerc = calcPassiveSkill(ch, 'percepcao');
    var passiveInv = calcPassiveSkill(ch, 'investigacao');
    var passiveInt = calcPassiveSkill(ch, 'intuicao');
    var spellAbKey = resolveSpellAbility(ch);
    var spellAbLabel = getAbilityLabel(spellAbKey);
    var spellDc = calcSpellSaveDc(ch);
    var spellAtk = calcSpellAttackBonus(ch);

    // Header metadata
    var metaParts = [];
    metaParts.push(esc(ch.className));
    metaParts.push(esc(ch.species));
    if (ch.background) {
      metaParts.push('Antecedente: ' + esc(ch.background));
    }
    if (ch.playerName) {
      metaParts.push('Jogador: ' + esc(ch.playerName));
    }

    var hdAvail = Math.max(0, ch.level - ch.hitDiceUsed);
    var hpDisplay = String(ch.hp) + ' / ' + String(ch.hpMax);
    var hpTempSub = ch.hpTemp > 0 ? ('+' + ch.hpTemp + ' temp') : 'PV Atual / M\u00e1x';

    // Optional status bar (conditions, exhaustion, concentration, death saves)
    var statusParts = [];
    if (ch.conditions.length > 0) {
      var condEsc = [];
      for (var ci = 0; ci < ch.conditions.length; ci++) {
        condEsc.push(esc(ch.conditions[ci]));
      }
      statusParts.push('<strong>Condi\u00e7\u00f5es:</strong> ' + condEsc.join(', '));
    }
    if (ch.exhaustion > 0) {
      statusParts.push('<strong>Exaust\u00e3o:</strong> N\u00edvel ' + ch.exhaustion + ' (' + (ch.exhaustion * -2) + ' em d20)');
    }
    if (ch.concentration && ch.concentration.active) {
      var concLabel = ch.concentration.spell ? esc(ch.concentration.spell) : 'Ativa';
      statusParts.push('<strong>Concentra\u00e7\u00e3o:</strong> ' + concLabel);
    }
    if (ch.deathSaves.ok > 0 || ch.deathSaves.fail > 0) {
      statusParts.push('<strong>Testes contra Morte:</strong> ' + ch.deathSaves.ok + ' sucesso(s) / ' + ch.deathSaves.fail + ' falha(s)');
    }
    var statusHtml = statusParts.length > 0
      ? ('<div class="status-bar">' + statusParts.join(' &nbsp;|&nbsp; ') + '</div>')
      : '';

    // Abilities + Saves rows
    var abRowsHtml = '';
    for (var ai = 0; ai < abilities.length; ai++) {
      var ab = abilities[ai];
      var score = ch.abilities[ab.key] !== undefined ? ch.abilities[ab.key] : 10;
      var abMod = utils.mod(score);
      var saveProf = Boolean(ch.saves && ch.saves[ab.key]);
      var saveMarker = saveProf ? '\u25cf' : '\u25cb';
      var saveTotal = calcSaveTotal(ch, ab.key);
      abRowsHtml += '' +
        '<tr>' +
          '<td><strong>' + esc(ab.label) + '</strong> <span class="muted">' + esc(ab.full) + '</span></td>' +
          '<td class="center">' + esc(score) + '</td>' +
          '<td class="num"><strong>' + esc(utils.formatMod(abMod)) + '</strong></td>' +
          '<td class="num"><span class="marker">' + saveMarker + '</span> ' + esc(utils.formatMod(saveTotal)) + '</td>' +
        '</tr>';
    }

    // All 18 PT-BR Skills
    var skillRowsHtml = '';
    for (var si = 0; si < skills.length; si++) {
      var sk = skills[si];
      var rank = ch.skills && ch.skills[sk.key] ? utils.toInt(ch.skills[sk.key], 0) : 0;
      var skMarker = rank >= 2 ? '\u25c8' : (rank === 1 ? '\u25cf' : '\u25cb');
      var skTotal = calcSkillTotal(ch, sk);
      skillRowsHtml += '' +
        '<tr>' +
          '<td class="center" style="width:18px;"><span class="marker">' + skMarker + '</span></td>' +
          '<td>' + esc(sk.label) + ' <span class="muted">(' + esc(getAbilityLabel(sk.ab)) + ')</span></td>' +
          '<td class="num"><strong>' + esc(utils.formatMod(skTotal)) + '</strong></td>' +
        '</tr>';
    }

    // Attacks & Weapon Masteries
    var atkHtml = '';
    if (ch.attacks.length === 0) {
      atkHtml = '<div class="muted">Nenhum ataque registrado.</div>';
    } else {
      atkHtml = '' +
        '<table class="data-table">' +
          '<thead><tr>' +
            '<th>Ataque / Arma</th>' +
            '<th class="center">B\u00f4nus</th>' +
            '<th>Dano</th>' +
            '<th>Maestria (5.5e)</th>' +
            '<th>Notas</th>' +
          '</tr></thead><tbody>';
      for (var ati = 0; ati < ch.attacks.length; ati++) {
        var atk = ch.attacks[ati] || {};
        atkHtml += '' +
          '<tr>' +
            '<td><strong>' + esc(atk.name || 'Ataque') + '</strong></td>' +
            '<td class="center"><strong>' + esc(atk.bonus || '-') + '</strong></td>' +
            '<td>' + esc(atk.damage || '-') + '</td>' +
            '<td>' + esc(atk.mastery || '-') + '</td>' +
            '<td class="muted">' + esc(atk.notes || '') + '</td>' +
          '</tr>';
      }
      atkHtml += '</tbody></table>';
    }

    // Spell Slots Summary
    var slotsHtml = '';
    var hasAnySlots = false;
    var slotsBoxes = '';
    for (var lvl = 1; lvl <= 9; lvl++) {
      var key = String(lvl);
      var sl = ch.spellSlots[key];
      if (sl && utils.toInt(sl.max, 0) > 0) {
        hasAnySlots = true;
        var sMax = utils.toInt(sl.max, 0);
        var sUsed = Math.max(0, Math.min(sMax, utils.toInt(sl.used, 0)));
        var sAvail = sMax - sUsed;
        slotsBoxes += '<span class="slot-box"><strong>' + lvl + '\u00ba:</strong> ' + sAvail + '/' + sMax + ' <span class="muted">' + formatSlotsPips(sUsed, sMax) + '</span></span>';
      }
    }
    if (ch.spellSlots.pact && utils.toInt(ch.spellSlots.pact.max, 0) > 0) {
      hasAnySlots = true;
      var pMax = utils.toInt(ch.spellSlots.pact.max, 0);
      var pUsed = Math.max(0, Math.min(pMax, utils.toInt(ch.spellSlots.pact.used, 0)));
      var pLvl = Math.max(1, utils.toInt(ch.spellSlots.pact.level, 1));
      var pAvail = pMax - pUsed;
      slotsBoxes += '<span class="slot-box"><strong>Pacto (' + pLvl + '\u00ba):</strong> ' + pAvail + '/' + pMax + ' <span class="muted">' + formatSlotsPips(pUsed, pMax) + '</span></span>';
    }
    slotsHtml = '' +
      '<div class="kv-line">' +
        '<strong>Atributo:</strong> ' + esc(spellAbLabel) +
        ' &nbsp;|&nbsp; <strong>CD de Magia:</strong> ' + esc(spellDc) +
        ' &nbsp;|&nbsp; <strong>Ataque M\u00e1gico:</strong> ' + esc(utils.formatMod(spellAtk)) +
      '</div>' +
      (hasAnySlots
        ? ('<div>' + slotsBoxes + '</div>')
        : '<div class="muted">Sem espa\u00e7os de magia configurados.</div>');

    // Features & Spells List
    var featHtml = '';
    if (ch.features.length === 0) {
      featHtml = '<div class="muted">Nenhuma habilidade ou magia registrada.</div>';
    } else {
      for (var fi = 0; fi < ch.features.length; fi++) {
        var ft = ch.features[fi] || {};
        var ftMetaParts = [];
        if (ft.category) ftMetaParts.push(esc(ft.category));
        var fMax = utils.toInt(ft.maxUses, 0);
        if (fMax > 0) {
          ftMetaParts.push('Usos: ' + utils.toInt(ft.uses, 0) + '/' + fMax);
        }
        if (ft.recharge) ftMetaParts.push(esc(ft.recharge));
        featHtml += '' +
          '<div class="feat-item">' +
            '<div class="feat-head">' +
              esc(ft.name || 'Habilidade') +
              (ftMetaParts.length > 0 ? ('<span class="feat-meta">[' + ftMetaParts.join(' &bull; ') + ']</span>') : '') +
            '</div>' +
            (ft.description ? ('<div class="feat-desc">' + esc(ft.description) + '</div>') : '') +
          '</div>';
      }
    }

    // Currency + Inventory
    var coinHtml = '' +
      '<div class="coin-strip">' +
        '<span class="coin-tag">PL: ' + ch.currency.pl + '</span>' +
        '<span class="coin-tag">PO: ' + ch.currency.po + '</span>' +
        '<span class="coin-tag">PE: ' + ch.currency.pe + '</span>' +
        '<span class="coin-tag">PP: ' + ch.currency.pp + '</span>' +
        '<span class="coin-tag">PC: ' + ch.currency.pc + '</span>' +
      '</div>';

    var invHtml = '';
    if (ch.inventory.length === 0) {
      invHtml = '<div class="muted">Invent\u00e1rio vazio.</div>';
    } else {
      invHtml = '' +
        '<table class="data-table">' +
          '<thead><tr>' +
            '<th>Item</th>' +
            '<th class="center">Qtd</th>' +
            '<th>Categoria</th>' +
            '<th class="center">Sint.</th>' +
            '<th>Notas</th>' +
          '</tr></thead><tbody>';
      for (var ii = 0; ii < ch.inventory.length; ii++) {
        var item = ch.inventory[ii] || {};
        invHtml += '' +
          '<tr>' +
            '<td><strong>' + esc(item.name || 'Item') + '</strong></td>' +
            '<td class="center">' + utils.toInt(item.qty, 1) + '</td>' +
            '<td>' + esc(item.tag || '-') + '</td>' +
            '<td class="center">' + (item.attuned ? '\u2605' : '-') + '</td>' +
            '<td class="muted">' + esc(item.notes || '') + '</td>' +
          '</tr>';
      }
      invHtml += '</tbody></table>';
    }

    var profText = ch.proficiencies ? esc(ch.proficiencies) : '<span class="muted">Nenhuma profici\u00eancia informada.</span>';
    var langText = ch.languages ? esc(ch.languages) : '<span class="muted">Nenhum idioma informado.</span>';
    var notesText = ch.notes ? esc(ch.notes) : '<span class="muted">Sem anota\u00e7\u00f5es.</span>';

    return '' +
      '<!DOCTYPE html>\n' +
      '<html lang="pt-BR">\n' +
      '<head>\n' +
        '<meta charset="utf-8">\n' +
        '<meta name="viewport" content="width=device-width, initial-scale=1.0">\n' +
        '<title>Ficha \u2014 ' + esc(ch.name) + ' | Grim\u00f3rio da Mesa</title>\n' +
        '<style>\n' + getSharedPrintCss() + '</style>\n' +
      '</head>\n' +
      '<body>\n' +
        '<div class="no-print">' +
          '<span class="no-print-title">Ficha de Personagem \u2014 Grim\u00f3rio da Mesa (D&amp;D 5.5e)</span>' +
          '<button type="button" class="no-print-btn" onclick="window.print()">Imprimir / Salvar PDF</button>' +
        '</div>\n' +
        '<div class="sheet-wrap">\n' +
          '<div class="header-box">' +
            '<table class="header-table"><tr>' +
              '<td>' +
                '<h1 class="char-name">' + esc(ch.name) + '</h1>' +
                '<div class="char-meta">' + metaParts.join(' &bull; ') + '</div>' +
              '</td>' +
              '<td class="header-right">' +
                '<span class="pill">N\u00edvel ' + ch.level + '</span>' +
                '<span class="pill">XP: ' + ch.xp + '</span>' +
                '<span class="pill">Prof.: ' + esc(utils.formatMod(profBonus)) + '</span>' +
                (ch.heroicInspiration ? '<span class="pill">\u2605 Inspira\u00e7\u00e3o Heroica</span>' : '') +
              '</td>' +
            '</tr></table>' +
          '</div>\n' +

          '<table class="vitals-table"><tr>' +
            '<td class="vital-cell">' +
              '<span class="vital-label">Pontos de Vida</span>' +
              '<span class="vital-value">' + esc(hpDisplay) + '</span>' +
              '<span class="vital-sub">' + esc(hpTempSub) + '</span>' +
            '</td>' +
            '<td class="vital-cell">' +
              '<span class="vital-label">CA</span>' +
              '<span class="vital-value">' + esc(ch.ac) + '</span>' +
              '<span class="vital-sub">Classe Armadura</span>' +
            '</td>' +
            '<td class="vital-cell">' +
              '<span class="vital-label">Iniciativa</span>' +
              '<span class="vital-value">' + esc(utils.formatMod(initTotal)) + '</span>' +
              '<span class="vital-sub">DES + B\u00f4nus</span>' +
            '</td>' +
            '<td class="vital-cell">' +
              '<span class="vital-label">Deslocamento</span>' +
              '<span class="vital-value">' + esc(ch.speed) + '</span>' +
              '<span class="vital-sub">Movimento</span>' +
            '</td>' +
            '<td class="vital-cell">' +
              '<span class="vital-label">Dados de Vida</span>' +
              '<span class="vital-value">' + esc(ch.hitDice) + '</span>' +
              '<span class="vital-sub">Disp.: ' + hdAvail + '/' + ch.level + '</span>' +
            '</td>' +
            '<td class="vital-cell">' +
              '<span class="vital-label">Perc. Passiva</span>' +
              '<span class="vital-value">' + esc(passivePerc) + '</span>' +
              '<span class="vital-sub">Inv ' + esc(passiveInv) + ' &bull; Int ' + esc(passiveInt) + '</span>' +
            '</td>' +
            '<td class="vital-cell">' +
              '<span class="vital-label">Magia (' + esc(spellAbLabel) + ')</span>' +
              '<span class="vital-value">CD ' + esc(spellDc) + '</span>' +
              '<span class="vital-sub">Atq. ' + esc(utils.formatMod(spellAtk)) + '</span>' +
            '</td>' +
          '</tr></table>\n' +

          statusHtml + '\n' +

          '<div class="two-col">\n' +
            '<div class="col-left">\n' +
              '<div class="section">' +
                '<div class="section-title">Atributos &amp; Salvaguardas</div>' +
                '<div class="section-body">' +
                  '<table class="data-table">' +
                    '<thead><tr><th>Atributo</th><th class="center">Val.</th><th class="num">Mod</th><th class="num">Salv.</th></tr></thead>' +
                    '<tbody>' + abRowsHtml + '</tbody>' +
                  '</table>' +
                '</div>' +
              '</div>\n' +

              '<div class="section">' +
                '<div class="section-title">Per\u00edcias (D&amp;D 5.5e)</div>' +
                '<div class="section-body">' +
                  '<table class="data-table">' +
                    '<thead><tr><th class="center">P.</th><th>Per\u00edcia</th><th class="num">Total</th></tr></thead>' +
                    '<tbody>' + skillRowsHtml + '</tbody>' +
                  '</table>' +
                  '<div class="legend">\u25cb Sem prof. &nbsp; \u25cf Proficiente &nbsp; \u25c8 Especializa\u00e7\u00e3o</div>' +
                '</div>' +
              '</div>\n' +
            '</div>\n' +

            '<div class="col-right">\n' +
              '<div class="section">' +
                '<div class="section-title">Ataques &amp; Maestrias de Arma</div>' +
                '<div class="section-body">' + atkHtml + '</div>' +
              '</div>\n' +

              '<div class="section">' +
                '<div class="section-title">Conjura\u00e7\u00e3o &amp; Espa\u00e7os de Magia</div>' +
                '<div class="section-body">' + slotsHtml + '</div>' +
              '</div>\n' +

              '<div class="section">' +
                '<div class="section-title">Habilidades, Talentos &amp; Magias</div>' +
                '<div class="section-body">' + featHtml + '</div>' +
              '</div>\n' +

              '<div class="section">' +
                '<div class="section-title">Moedas &amp; Invent\u00e1rio</div>' +
                '<div class="section-body">' + coinHtml + invHtml + '</div>' +
              '</div>\n' +

              '<div class="section">' +
                '<div class="section-title">Profici\u00eancias &amp; Idiomas</div>' +
                '<div class="section-body">' +
                  '<div class="kv-line"><strong>Profici\u00eancias:</strong> ' + profText + '</div>' +
                  '<div class="kv-line"><strong>Idiomas:</strong> ' + langText + '</div>' +
                '</div>' +
              '</div>\n' +

              '<div class="section">' +
                '<div class="section-title">Anota\u00e7\u00f5es</div>' +
                '<div class="section-body"><div class="notes-box">' + notesText + '</div></div>' +
              '</div>\n' +
            '</div>\n' +
          '</div>\n' +

          '<div class="doc-footer">Grim\u00f3rio da Mesa &mdash; Ficha D&amp;D 5.5e (2024)</div>\n' +
        '</div>\n' +
      '</body>\n' +
      '</html>';
  }

  function buildPrintableDmCheatSheetHtml(stateData) {
    var utils = getUtils();
    var esc = utils.escapeHtml;
    var st = getStateMod();
    var data = stateData && typeof stateData === 'object'
      ? stateData
      : (st && st.data ? st.data : {});

    var wt = data.worldTime && typeof data.worldTime === 'object' ? data.worldTime : {};
    var day = Math.max(1, utils.toInt(wt.day, 1));
    var hourStr = pad2(wt.hour !== undefined ? wt.hour : 9);
    var minStr = pad2(wt.minute !== undefined ? wt.minute : 0);
    var weather = wt.weather || 'C\u00e9u limpo';
    var location = wt.location || 'Local n\u00e3o informado';
    var moonPhase = wt.moonPhase || '';

    var chars = Array.isArray(data.characters) ? data.characters : [];
    var clocks = Array.isArray(data.clocks) ? data.clocks : [];

    var partyRowsHtml = '';
    if (chars.length === 0) {
      partyRowsHtml = '<tr><td colspan="10" class="muted center">Nenhum personagem registrado no grupo.</td></tr>';
    } else {
      for (var i = 0; i < chars.length; i++) {
        var ch = safeCharObject(chars[i]);
        var pPerc = calcPassiveSkill(ch, 'percepcao');
        var pInv = calcPassiveSkill(ch, 'investigacao');
        var pInt = calcPassiveSkill(ch, 'intuicao');
        var hpCell = String(ch.hp) + '/' + String(ch.hpMax) + (ch.hpTemp > 0 ? (' (+' + ch.hpTemp + ')') : '');

        var condItems = [];
        for (var c = 0; c < ch.conditions.length; c++) {
          condItems.push(esc(ch.conditions[c]));
        }
        if (ch.exhaustion > 0) {
          condItems.push('Exaust\u00e3o ' + ch.exhaustion);
        }
        if (ch.concentration && ch.concentration.active) {
          condItems.push('Conc.: ' + esc(ch.concentration.spell || 'Ativa'));
        }
        var condCell = condItems.length > 0 ? condItems.join(', ') : '<span class="muted">-</span>';
        var langCell = ch.languages ? esc(ch.languages) : '<span class="muted">-</span>';

        partyRowsHtml += '' +
          '<tr>' +
            '<td><strong>' + esc(ch.name) + '</strong>' + (ch.playerName ? ('<div class="muted">' + esc(ch.playerName) + '</div>') : '') + '</td>' +
            '<td>' + esc(ch.className) + '<div class="muted">' + esc(ch.species) + '</div></td>' +
            '<td class="center"><strong>' + ch.level + '</strong></td>' +
            '<td class="center">' + esc(hpCell) + '</td>' +
            '<td class="center"><strong>' + esc(ch.ac) + '</strong></td>' +
            '<td class="center"><strong>' + esc(pPerc) + '</strong></td>' +
            '<td class="center">' + esc(pInv) + '</td>' +
            '<td class="center">' + esc(pInt) + '</td>' +
            '<td>' + langCell + '</td>' +
            '<td>' + condCell + '</td>' +
          '</tr>';
      }
    }

    var clocksHtml = '';
    if (clocks.length === 0) {
      clocksHtml = '<div class="muted">Nenhum rel\u00f3gio de progresso ativo.</div>';
    } else {
      clocksHtml = '' +
        '<table class="data-table">' +
          '<thead><tr>' +
            '<th>Rel\u00f3gio</th>' +
            '<th>Tipo</th>' +
            '<th class="center">Visibilidade</th>' +
            '<th class="center">Progresso</th>' +
            '<th>Notas do Mestre</th>' +
          '</tr></thead><tbody>';
      for (var ci = 0; ci < clocks.length; ci++) {
        var clk = clocks[ci] || {};
        var segs = Math.max(1, utils.toInt(clk.segments, 6));
        var filled = Math.max(0, Math.min(segs, utils.toInt(clk.filled, 0)));
        var kindLabel = clk.kind === 'opportunity' ? 'Oportunidade' : 'Amea\u00e7a';
        var visLabel = clk.visibleToPlayers === false ? 'Oculto (DM)' : 'P\u00fablico';
        var pips = formatSlotsPips(filled, segs);
        clocksHtml += '' +
          '<tr>' +
            '<td><strong>' + esc(clk.title || 'Rel\u00f3gio') + '</strong></td>' +
            '<td>' + esc(kindLabel) + '</td>' +
            '<td class="center">' + esc(visLabel) + '</td>' +
            '<td class="center"><span class="clock-pips">' + pips + '</span> <span class="muted">(' + filled + '/' + segs + ')</span></td>' +
            '<td class="muted">' + esc(clk.notes || '-') + '</td>' +
          '</tr>';
      }
      clocksHtml += '</tbody></table>';
    }

    return '' +
      '<!DOCTYPE html>\n' +
      '<html lang="pt-BR">\n' +
      '<head>\n' +
        '<meta charset="utf-8">\n' +
        '<meta name="viewport" content="width=device-width, initial-scale=1.0">\n' +
        '<title>Folha do Mestre \u2014 Dia ' + day + ' | Grim\u00f3rio da Mesa</title>\n' +
        '<style>\n' + getSharedPrintCss() + '</style>\n' +
      '</head>\n' +
      '<body>\n' +
        '<div class="no-print">' +
          '<span class="no-print-title">Folha do Mestre (Resumo do Grupo) \u2014 Grim\u00f3rio da Mesa</span>' +
          '<button type="button" class="no-print-btn" onclick="window.print()">Imprimir / Salvar PDF</button>' +
        '</div>\n' +
        '<div class="dm-wrap">\n' +
          '<div class="header-box">' +
            '<table class="header-table"><tr>' +
              '<td>' +
                '<h1 class="char-name">Folha do Mestre \u2014 Resumo do Grupo</h1>' +
                '<div class="char-meta">' +
                  '<strong>Tempo de Mundo:</strong> Dia ' + day + ' \u2022 ' + hourStr + ':' + minStr +
                  ' &nbsp;|&nbsp; <strong>Local:</strong> ' + esc(location) +
                  ' &nbsp;|&nbsp; <strong>Clima:</strong> ' + esc(weather) +
                  (moonPhase ? (' &nbsp;|&nbsp; <strong>Lua:</strong> ' + esc(moonPhase)) : '') +
                '</div>' +
              '</td>' +
              '<td class="header-right">' +
                '<span class="pill">Dia ' + day + ' \u2022 ' + hourStr + ':' + minStr + '</span>' +
                '<span class="pill">Grupo: ' + chars.length + ' PJ(s)</span>' +
              '</td>' +
            '</tr></table>' +
          '</div>\n' +

          '<div class="section">' +
            '<div class="section-title">Tabela Comparativa do Grupo</div>' +
            '<div class="section-body">' +
              '<table class="data-table">' +
                '<thead><tr>' +
                  '<th>Personagem</th>' +
                  '<th>Classe / Esp\u00e9cie</th>' +
                  '<th class="center">N\u00edvel</th>' +
                  '<th class="center">PV</th>' +
                  '<th class="center">CA</th>' +
                  '<th class="center">Perc. Pass.</th>' +
                  '<th class="center">Inv. Pass.</th>' +
                  '<th class="center">Int. Pass.</th>' +
                  '<th>Idiomas</th>' +
                  '<th>Condi\u00e7\u00f5es</th>' +
                '</tr></thead>' +
                '<tbody>' + partyRowsHtml + '</tbody>' +
              '</table>' +
            '</div>' +
          '</div>\n' +

          '<div class="section">' +
            '<div class="section-title">Rel\u00f3gios de Progresso Ativos</div>' +
            '<div class="section-body">' + clocksHtml + '</div>' +
          '</div>\n' +

          '<div class="doc-footer">Grim\u00f3rio da Mesa &mdash; Folha Compacta do Mestre (1 P\u00e1gina)</div>\n' +
        '</div>\n' +
      '</body>\n' +
      '</html>';
  }

  function downloadHtmlFile(htmlStr, filename) {
    var utils = getUtils();
    if (typeof document === 'undefined' || typeof Blob === 'undefined' || typeof URL === 'undefined' || !URL.createObjectURL) {
      utils.showToast('Download de arquivo HTML n\u00e3o suportado neste navegador.');
      return false;
    }
    try {
      var blob = new Blob([htmlStr], { type: 'text/html;charset=utf-8' });
      var url = URL.createObjectURL(blob);
      var a = document.createElement('a');
      a.href = url;
      a.download = filename;
      a.style.display = 'none';
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      setTimeout(function () {
        if (URL.revokeObjectURL) {
          URL.revokeObjectURL(url);
        }
      }, 1500);
      utils.showToast('Arquivo ' + filename + ' baixado!');
      return true;
    } catch (e) {
      utils.showToast('Erro ao baixar arquivo HTML.');
      return false;
    }
  }

  function openPrintWindow(htmlStr, fallbackFilename) {
    var utils = getUtils();
    var win = null;
    try {
      if (typeof window !== 'undefined' && typeof window.open === 'function') {
        win = window.open('', '_blank');
      } else if (typeof root !== 'undefined' && typeof root.open === 'function') {
        win = root.open('', '_blank');
      }
    } catch (e) {
      win = null;
    }

    if (!win || !win.document) {
      utils.showToast('Pop-up bloqueado no navegador. Baixando arquivo .html como alternativa...');
      downloadHtmlFile(htmlStr, fallbackFilename);
      return false;
    }

    try {
      win.document.open();
      win.document.write(htmlStr);
      win.document.close();
      if (typeof win.focus === 'function') {
        win.focus();
      }
      if (typeof win.print === 'function') {
        win.print();
      }
      return true;
    } catch (e2) {
      utils.showToast('N\u00e3o foi poss\u00edvel abrir a impress\u00e3o. Baixando arquivo .html...');
      downloadHtmlFile(htmlStr, fallbackFilename);
      return false;
    }
  }

  function handlePrintSelectedSheet(downloadOnly) {
    var utils = getUtils();
    var ch = findCharById(uiState.selectedCharId);
    if (!ch) {
      var list = getCharactersList();
      ch = list.length > 0 ? list[0] : null;
    }
    if (!ch) {
      utils.showToast('Nenhum personagem dispon\u00edvel para imprimir.');
      return;
    }
    var htmlStr = buildPrintableSheetHtml(ch);
    var filename = 'ficha-' + slugifyFilename(ch.name, 'personagem') + '.html';
    if (downloadOnly) {
      downloadHtmlFile(htmlStr, filename);
    } else {
      openPrintWindow(htmlStr, filename);
    }
  }

  function handlePrintDmCheatSheet(downloadOnly) {
    if (getCurrentRole() !== 'dm') return;
    var st = getStateMod();
    var data = st && st.data ? st.data : {};
    var utils = getUtils();
    var day = data.worldTime ? Math.max(1, utils.toInt(data.worldTime.day, 1)) : 1;
    var htmlStr = buildPrintableDmCheatSheetHtml(data);
    var filename = 'folha-do-mestre-dia-' + day + '.html';
    if (downloadOnly) {
      downloadHtmlFile(htmlStr, filename);
    } else {
      openPrintWindow(htmlStr, filename);
    }
  }

  function render() {
    if (typeof document === 'undefined') return;
    var rootEl = document.getElementById('extra-modal-root');
    if (!rootEl) return;

    if (!uiState.isOpen) {
      if (rootEl.getAttribute('data-owner') === 'print') {
        rootEl.innerHTML = '';
        rootEl.setAttribute('data-owner', '');
      }
      return;
    }

    rootEl.setAttribute('data-owner', 'print');
    var utils = getUtils();
    var esc = utils.escapeHtml;
    var chars = getCharactersList();
    var isDm = getCurrentRole() === 'dm';

    if (!findCharById(uiState.selectedCharId)) {
      uiState.selectedCharId = resolveDefaultCharId('');
    }
    var selectedChar = findCharById(uiState.selectedCharId);

    var optionsHtml = '';
    if (chars.length === 0) {
      optionsHtml = '<option value="">(Nenhum personagem)</option>';
    } else {
      for (var i = 0; i < chars.length; i++) {
        var c = chars[i];
        if (!c) continue;
        var selAttr = c.id === uiState.selectedCharId ? ' selected' : '';
        optionsHtml += '<option value="' + esc(c.id) + '"' + selAttr + '>' +
          esc(c.name || 'Personagem') + ' \u2014 ' + esc(c.className || 'Aventureiro') + ' (Nv. ' + utils.toInt(c.level, 1) + ')' +
        '</option>';
      }
    }

    var previewBadges = '';
    if (selectedChar) {
      var safeCh = safeCharObject(selectedChar);
      previewBadges = '' +
        '<div class="row-wrap" style="margin-top:8px;margin-bottom:8px;">' +
          '<span class="badge">PV ' + safeCh.hp + '/' + safeCh.hpMax + '</span>' +
          '<span class="badge">CA ' + safeCh.ac + '</span>' +
          '<span class="badge">Perc. Passiva ' + calcPassiveSkill(safeCh, 'percepcao') + '</span>' +
          '<span class="badge">CD Magia ' + calcSpellSaveDc(safeCh) + '</span>' +
        '</div>';
    }

    var dmSectionHtml = '';
    if (isDm) {
      var st = getStateMod();
      var wt = st && st.data && st.data.worldTime ? st.data.worldTime : {};
      var day = Math.max(1, utils.toInt(wt.day, 1));
      var clocksCount = st && st.data && Array.isArray(st.data.clocks) ? st.data.clocks.length : 0;
      dmSectionHtml = '' +
        '<div class="card" style="background-color:var(--bg-elevated);margin-bottom:10px;">' +
          '<div class="row-between" style="margin-bottom:6px;">' +
            '<strong>&#128203; Folha do Mestre (Grupo em 1 P\u00e1gina)</strong>' +
            '<span class="badge badge-gold">Dia ' + day + ' &bull; ' + chars.length + ' PJ(s) &bull; ' + clocksCount + ' rel\u00f3gio(s)</span>' +
          '</div>' +
          '<p class="muted" style="margin-top:0;margin-bottom:8px;">Resumo compacto com Tempo de Mundo, tabela comparativa do grupo (PV, CA, Percep\u00e7\u00e3o/Investiga\u00e7\u00e3o/Intui\u00e7\u00e3o passivas, idiomas, condi\u00e7\u00f5es) e Rel\u00f3gios de Progresso.</p>' +
          '<div class="row-wrap">' +
            '<button type="button" class="btn btn-primary" data-print-action="print-dm" style="margin-right:6px;margin-bottom:4px;">&#128203; Imprimir Folha do DM (Grupo)</button>' +
            '<button type="button" class="btn btn-ghost" data-print-action="download-dm" style="margin-bottom:4px;">&#128229; Baixar Folha do DM (.html)</button>' +
          '</div>' +
        '</div>';
    }

    var disabledAttr = selectedChar ? '' : ' disabled';

    rootEl.innerHTML = '' +
      '<div class="modal-backdrop" id="extra-modal-backdrop">' +
        '<div class="modal-box" role="dialog" aria-modal="true" aria-label="Imprimir / PDF">' +
          '<div class="modal-header">' +
            '<h3 class="card-title">&#128424; Imprimir / PDF</h3>' +
            '<button type="button" class="btn btn-xs btn-ghost" data-print-close="1">&#10005;</button>' +
          '</div>' +

          '<div class="card" style="background-color:var(--bg-elevated);margin-bottom:10px;">' +
            '<label class="field-label" for="print-char-select">Ficha de Personagem</label>' +
            '<div class="field-group">' +
              '<select id="print-char-select">' + optionsHtml + '</select>' +
            '</div>' +
            previewBadges +
            '<div class="row-wrap">' +
              '<button type="button" class="btn btn-primary" data-print-action="print-sheet"' + disabledAttr + ' style="margin-right:6px;margin-bottom:4px;">&#128424; Imprimir / PDF (Ficha)</button>' +
              '<button type="button" class="btn btn-ghost" data-print-action="download-sheet"' + disabledAttr + ' style="margin-bottom:4px;">&#128229; Baixar Ficha (.html)</button>' +
            '</div>' +
          '</div>' +

          dmSectionHtml +

          '<p class="muted" style="margin-top:0;margin-bottom:10px;">Dica iPad / Safari: na janela de impress\u00e3o use &ldquo;Salvar como PDF&rdquo;. Se o pop-up for bloqueado, o arquivo <code>.html</code> ser\u00e1 baixado automaticamente.</p>' +

          '<div class="row-wrap" style="justify-content:flex-end;">' +
            '<button type="button" class="btn btn-ghost" data-print-close="1">Fechar</button>' +
          '</div>' +
        '</div>' +
      '</div>';
  }

  function open(charId) {
    uiState.isOpen = true;
    uiState.selectedCharId = resolveDefaultCharId(charId);
    render();
  }

  function close() {
    uiState.isOpen = false;
    if (typeof document === 'undefined') return;
    var rootEl = document.getElementById('extra-modal-root');
    if (!rootEl) return;
    if (rootEl.getAttribute('data-owner') === 'print') {
      rootEl.innerHTML = '';
      rootEl.setAttribute('data-owner', '');
    }
  }

  function bindEvents() {
    if (eventsBound || typeof document === 'undefined') return;
    eventsBound = true;

    var rootEl = document.getElementById('extra-modal-root');
    if (rootEl) {
      rootEl.addEventListener('click', function (ev) {
        if (rootEl.getAttribute('data-owner') !== 'print') return;

        if (ev.target && ev.target.id === 'extra-modal-backdrop') {
          close();
          return;
        }

        var t = ev.target;
        while (
          t &&
          t !== rootEl &&
          !(t.getAttribute && (
            t.getAttribute('data-print-close') !== null ||
            t.getAttribute('data-print-action') !== null
          ))
        ) {
          t = t.parentNode;
        }
        if (!t || t === rootEl || !t.getAttribute) return;

        if (t.getAttribute('data-print-close')) {
          close();
          return;
        }

        var action = t.getAttribute('data-print-action');
        if (action === 'print-sheet') {
          handlePrintSelectedSheet(false);
        } else if (action === 'download-sheet') {
          handlePrintSelectedSheet(true);
        } else if (action === 'print-dm') {
          handlePrintDmCheatSheet(false);
        } else if (action === 'download-dm') {
          handlePrintDmCheatSheet(true);
        }
      });

      rootEl.addEventListener('change', function (ev) {
        if (rootEl.getAttribute('data-owner') !== 'print') return;
        if (ev.target && ev.target.id === 'print-char-select') {
          uiState.selectedCharId = ev.target.value || '';
          render();
        }
      });
    }

    document.addEventListener('keydown', function (ev) {
      if (!ev || !uiState.isOpen) return;
      var key = ev.key || '';
      var code = ev.keyCode || 0;
      if (key === 'Escape' || key === 'Esc' || code === 27) {
        var modalRoot = document.getElementById('extra-modal-root');
        if (modalRoot && modalRoot.getAttribute('data-owner') === 'print') {
          close();
        }
      }
    });
  }

  DND.uiPrint = {
    open: open,
    close: close,
    bindEvents: bindEvents,
    buildPrintableSheetHtml: buildPrintableSheetHtml,
    buildPrintableDmCheatSheetHtml: buildPrintableDmCheatSheetHtml
  };
})(typeof window !== 'undefined' ? window : global);
