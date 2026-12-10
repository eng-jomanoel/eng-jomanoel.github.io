/* ==========================================================================
   Bestiário Custom & Criador de Monstros D&D 5.5e
   Compatível com Safari 12.1 / iOS 12 (iPad Air 1) e Node para testes
   ========================================================================== */
(function (root) {
  'use strict';

  var DND = root.DND = root.DND || {};
  var utils = DND.utils;
  var stateMod = DND.state;

  var STORAGE_KEY = 'dnd55_custom_monsters_v1';

  var TOKEN_COLORS = [
    '#C2413B',
    '#D93829',
    '#3E8E63',
    '#8E5AD7',
    '#C89B3C',
    '#4B9CE2',
    '#6E5A4F',
    '#8E8E93'
  ];

  var ABILITY_DEFS = [
    { key: 'for', label: 'FOR', full: 'Força' },
    { key: 'des', label: 'DES', full: 'Destreza' },
    { key: 'con', label: 'CON', full: 'Constituição' },
    { key: 'int', label: 'INT', full: 'Inteligência' },
    { key: 'sab', label: 'SAB', full: 'Sabedoria' },
    { key: 'car', label: 'CAR', full: 'Carisma' }
  ];

  var CR_ORDER = [
    '0', '1/8', '1/4', '1/2',
    '1', '2', '3', '4', '5',
    '6', '7', '8', '9', '10',
    '11', '12', '13', '14', '15',
    '16', '17', '18', '19', '20'
  ];

  /* Baselines recomendados 5.5e (ND 0 a 20) */
  var CR_BASELINES = {
    '0':   { ac: 12, hpMax: 4,   atkBonus: 2,  saveDc: 11, dmgFormula: '1d4' },
    '1/8': { ac: 13, hpMax: 9,   atkBonus: 3,  saveDc: 11, dmgFormula: '1d6+1' },
    '1/4': { ac: 13, hpMax: 15,  atkBonus: 4,  saveDc: 12, dmgFormula: '1d6+2' },
    '1/2': { ac: 13, hpMax: 24,  atkBonus: 4,  saveDc: 12, dmgFormula: '1d8+2' },
    '1':   { ac: 13, hpMax: 33,  atkBonus: 5,  saveDc: 13, dmgFormula: '2d6+3' },
    '2':   { ac: 14, hpMax: 52,  atkBonus: 5,  saveDc: 13, dmgFormula: '2d8+3' },
    '3':   { ac: 14, hpMax: 72,  atkBonus: 6,  saveDc: 14, dmgFormula: '3d6+4' },
    '4':   { ac: 15, hpMax: 90,  atkBonus: 6,  saveDc: 14, dmgFormula: '3d8+4' },
    '5':   { ac: 15, hpMax: 110, atkBonus: 7,  saveDc: 15, dmgFormula: '4d8+4' },
    '6':   { ac: 15, hpMax: 130, atkBonus: 7,  saveDc: 15, dmgFormula: '4d10+4' },
    '7':   { ac: 16, hpMax: 148, atkBonus: 7,  saveDc: 15, dmgFormula: '5d8+5' },
    '8':   { ac: 16, hpMax: 165, atkBonus: 8,  saveDc: 16, dmgFormula: '5d10+5' },
    '9':   { ac: 16, hpMax: 185, atkBonus: 8,  saveDc: 16, dmgFormula: '6d8+5' },
    '10':  { ac: 17, hpMax: 200, atkBonus: 8,  saveDc: 16, dmgFormula: '6d10+5' },
    '11':  { ac: 17, hpMax: 215, atkBonus: 9,  saveDc: 17, dmgFormula: '7d8+6' },
    '12':  { ac: 17, hpMax: 230, atkBonus: 9,  saveDc: 17, dmgFormula: '7d10+6' },
    '13':  { ac: 18, hpMax: 250, atkBonus: 9,  saveDc: 18, dmgFormula: '8d8+6' },
    '14':  { ac: 18, hpMax: 265, atkBonus: 10, saveDc: 18, dmgFormula: '8d10+6' },
    '15':  { ac: 18, hpMax: 285, atkBonus: 10, saveDc: 18, dmgFormula: '9d8+7' },
    '16':  { ac: 18, hpMax: 300, atkBonus: 10, saveDc: 18, dmgFormula: '9d10+7' },
    '17':  { ac: 19, hpMax: 320, atkBonus: 11, saveDc: 19, dmgFormula: '10d8+7' },
    '18':  { ac: 19, hpMax: 340, atkBonus: 11, saveDc: 19, dmgFormula: '10d10+7' },
    '19':  { ac: 19, hpMax: 360, atkBonus: 11, saveDc: 19, dmgFormula: '11d10+7' },
    '20':  { ac: 20, hpMax: 380, atkBonus: 12, saveDc: 20, dmgFormula: '12d10+8' }
  };

  var STARTER_MONSTERS = [
    {
      id: 'mon_goblin_batedor',
      name: 'Goblin Batedor',
      sizeType: 'Pequeno Humanoide (Goblinóide)',
      cr: '1/4',
      ac: 15,
      hpMax: 10,
      speed: '9 m',
      abilities: { for: 8, des: 14, con: 10, int: 10, sab: 8, car: 8 },
      traits: 'Fuga Ágil: Pode usar Desengajar ou Esconder como Ação Bônus em cada turno.\nVisão no Escuro 18 m. Perícias: Furtividade +6.',
      actions: [
        { name: 'Cimitarra', atkBonus: 4, damage: '1d6+2', notes: 'Corpo-a-corpo (1,5 m), dano cortante.' },
        { name: 'Arco Curto', atkBonus: 4, damage: '1d6+2', notes: 'Distância (24/96 m), dano perfurante.' }
      ],
      color: '#3E8E63'
    },
    {
      id: 'mon_esqueleto_guardiao',
      name: 'Esqueleto Guardião',
      sizeType: 'Médio Morto-Vivo',
      cr: '1/4',
      ac: 13,
      hpMax: 13,
      speed: '9 m',
      abilities: { for: 10, des: 14, con: 15, int: 6, sab: 8, car: 5 },
      traits: 'Vulnerabilidade a dano contundente.\nImune a dano de veneno e às condições Envenenado e Exaustão.\nVisão no Escuro 18 m.',
      actions: [
        { name: 'Espada Curta', atkBonus: 4, damage: '1d6+2', notes: 'Corpo-a-corpo (1,5 m), dano perfurante.' },
        { name: 'Arco Curto', atkBonus: 4, damage: '1d6+2', notes: 'Distância (24/96 m), dano perfurante.' }
      ],
      color: '#8E8E93'
    },
    {
      id: 'mon_orc_saqueador',
      name: 'Orc Saqueador',
      sizeType: 'Médio Humanoide',
      cr: '1/2',
      ac: 13,
      hpMax: 15,
      speed: '9 m',
      abilities: { for: 16, des: 12, con: 16, int: 7, sab: 11, car: 10 },
      traits: 'Ímpeto Agressivo: Ação Bônus para mover até seu deslocamento em direção a um inimigo visível.\nVisão no Escuro 18 m. Intimidação +2.',
      actions: [
        { name: 'Machado Grande', atkBonus: 5, damage: '1d12+3', notes: 'Corpo-a-corpo (1,5 m), dano cortante.' },
        { name: 'Azagaia', atkBonus: 5, damage: '1d6+3', notes: 'Corpo-a-corpo ou arremesso (9/36 m), dano perfurante.' }
      ],
      color: '#C2413B'
    },
    {
      id: 'mon_lobo_atroz',
      name: 'Lobo Atroz',
      sizeType: 'Grande Fera',
      cr: '1',
      ac: 14,
      hpMax: 37,
      speed: '15 m',
      abilities: { for: 17, des: 15, con: 15, int: 3, sab: 12, car: 7 },
      traits: 'Táticas de Matilha: Vantagem em jogadas de ataque contra uma criatura se ao menos um aliado não incapacitado estiver a 1,5 m dela.\nSentidos Aguçados: Vantagem em Percepção (audição e olfato).',
      actions: [
        { name: 'Mordida', atkBonus: 5, damage: '2d6+3', notes: 'Corpo-a-corpo (1,5 m), perfurante. Alvo Grande ou menor faz salvaguarda de FOR CD 13 ou cai Caído.' }
      ],
      color: '#6E5A4F'
    },
    {
      id: 'mon_cultista_fanatico',
      name: 'Cultista Fanático',
      sizeType: 'Médio Humanoide',
      cr: '2',
      ac: 13,
      hpMax: 33,
      speed: '9 m',
      abilities: { for: 11, des: 14, con: 12, int: 10, sab: 13, car: 14 },
      traits: 'Devoção Sombria: Vantagem em salvaguardas contra Enfeitiçado ou Amedrontado.\nConjuração (CD 11, +3): Chama Sagrada, Comando, Imobilizar Pessoa, Arma Espiritual.',
      actions: [
        { name: 'Adaga Ritualística (Ataque Múltiplo 2x)', atkBonus: 4, damage: '1d4+2', notes: 'Corpo-a-corpo (1,5 m) ou arremesso (6/18 m), perfurante.' },
        { name: 'Infundir Ferimentos', atkBonus: 3, damage: '3d10', notes: 'Ataque mágico corpo-a-corpo, dano necrótico.' }
      ],
      color: '#8E5AD7'
    },
    {
      id: 'mon_dragao_vermelho_jovem',
      name: 'Dragão Vermelho Jovem',
      sizeType: 'Grande Dragão',
      cr: '10',
      ac: 18,
      hpMax: 178,
      speed: '12 m, Voo 24 m, Escalada 12 m',
      abilities: { for: 23, des: 10, con: 21, int: 14, sab: 11, car: 19 },
      traits: 'Imunidade a Fogo. Percepção às Cegas 9 m, Visão no Escuro 36 m.\nAtaque Múltiplo: Realiza três ataques (1 Mordida e 2 Garras).',
      actions: [
        { name: 'Mordida', atkBonus: 10, damage: '2d10+6+1d6', notes: 'Corpo-a-corpo (3 m), perfurante + fogo.' },
        { name: 'Garra', atkBonus: 10, damage: '2d6+6', notes: 'Corpo-a-corpo (1,5 m), cortante.' },
        { name: 'Sopro de Fogo (Recarga 5-6)', atkBonus: '', damage: '16d6', notes: 'Cone de 9 m, salvaguarda de DES CD 17 (metade no sucesso), fogo.' }
      ],
      color: '#D93829'
    }
  ];

  var uiState = {
    isOpen: false,
    searchQuery: '',
    selectedId: '',
    mode: 'view', /* 'view' | 'edit' */
    draft: null,
    isNewDraft: false,
    lastRollText: ''
  };

  var eventsBound = false;

  function isDmRole() {
    return Boolean(stateMod && stateMod.data && stateMod.data.settings && stateMod.data.settings.role === 'dm');
  }

  function normalizeCr(crStr) {
    if (crStr === null || crStr === undefined) return '1';
    var key = String(crStr).trim().replace(',', '.');
    if (!key) return '1';
    if (key === '0.125') return '1/8';
    if (key === '0.25') return '1/4';
    if (key === '0.5') return '1/2';
    if (Object.prototype.hasOwnProperty.call(CR_BASELINES, key)) {
      return key;
    }
    var num = parseFloat(key);
    if (!isNaN(num)) {
      if (num <= 0) return '0';
      if (num <= 0.125) return '1/8';
      if (num <= 0.25) return '1/4';
      if (num <= 0.5) return '1/2';
      var clamped = utils.clampNum(Math.round(num), 1, 20);
      return String(clamped);
    }
    return '1';
  }

  function estimateStatsForCr(crStr) {
    var cr = normalizeCr(crStr);
    var base = CR_BASELINES[cr] || CR_BASELINES['1'];
    var xp = (stateMod && typeof stateMod.crToXp === 'function') ? stateMod.crToXp(cr) : 0;
    return {
      cr: cr,
      xp: xp,
      ac: base.ac,
      hpMax: base.hpMax,
      atkBonus: base.atkBonus,
      saveDc: base.saveDc,
      dmgFormula: base.dmgFormula
    };
  }

  function normalizeAtkBonus(val) {
    if (val === null || val === undefined) return '';
    var s = String(val).trim();
    if (s === '') return '';
    var n = parseInt(s, 10);
    return isNaN(n) ? '' : n;
  }

  function normalizeAction(raw) {
    var r = raw && typeof raw === 'object' ? raw : {};
    return {
      name: String(r.name || 'Ataque').trim() || 'Ataque',
      atkBonus: normalizeAtkBonus(r.atkBonus),
      damage: String(r.damage || '').trim(),
      notes: String(r.notes || '').trim()
    };
  }

  function normalizeMonster(raw) {
    var r = raw && typeof raw === 'object' ? raw : {};
    var ab = r.abilities && typeof r.abilities === 'object' ? r.abilities : {};
    var normalizedAbilities = {
      for: utils.clampNum(utils.toInt(ab.for, 10), 1, 30),
      des: utils.clampNum(utils.toInt(ab.des, 10), 1, 30),
      con: utils.clampNum(utils.toInt(ab.con, 10), 1, 30),
      int: utils.clampNum(utils.toInt(ab.int, 10), 1, 30),
      sab: utils.clampNum(utils.toInt(ab.sab, 10), 1, 30),
      car: utils.clampNum(utils.toInt(ab.car, 10), 1, 30)
    };
    var rawActions = Array.isArray(r.actions) ? r.actions : [];
    var actions = [];
    for (var i = 0; i < rawActions.length; i++) {
      if (rawActions[i] && typeof rawActions[i] === 'object') {
        actions.push(normalizeAction(rawActions[i]));
      }
    }
    return {
      id: r.id ? String(r.id) : utils.uid('mon'),
      name: String(r.name || 'Criatura Custom').trim() || 'Criatura Custom',
      sizeType: String(r.sizeType || 'Médio Monstruosidade').trim() || 'Médio Monstruosidade',
      cr: normalizeCr(r.cr !== undefined ? r.cr : '1'),
      ac: utils.clampNum(utils.toInt(r.ac, 13), 1, 30),
      hpMax: Math.max(1, utils.toInt(r.hpMax, 15)),
      speed: String(r.speed || '9 m').trim() || '9 m',
      abilities: normalizedAbilities,
      traits: String(r.traits || ''),
      actions: actions,
      color: String(r.color || '#C2413B').trim() || '#C2413B'
    };
  }

  function getStarterClone() {
    var out = [];
    for (var i = 0; i < STARTER_MONSTERS.length; i++) {
      out.push(normalizeMonster(utils.deepClone(STARTER_MONSTERS[i])));
    }
    return out;
  }

  function saveMonsters(list) {
    var safeList = Array.isArray(list) ? list : [];
    var clean = [];
    for (var i = 0; i < safeList.length; i++) {
      if (safeList[i] && typeof safeList[i] === 'object') {
        clean.push(normalizeMonster(safeList[i]));
      }
    }
    return utils.lsSet(STORAGE_KEY, JSON.stringify(clean));
  }

  function getMonsters() {
    var raw = utils.lsGet(STORAGE_KEY, null);
    if (raw === null || raw === '') {
      var seeded = getStarterClone();
      saveMonsters(seeded);
      return seeded;
    }
    try {
      var parsed = JSON.parse(raw);
      if (!Array.isArray(parsed)) {
        var fallback = getStarterClone();
        saveMonsters(fallback);
        return fallback;
      }
      var out = [];
      for (var i = 0; i < parsed.length; i++) {
        if (parsed[i] && typeof parsed[i] === 'object') {
          out.push(normalizeMonster(parsed[i]));
        }
      }
      return out;
    } catch (e) {
      var recovered = getStarterClone();
      saveMonsters(recovered);
      return recovered;
    }
  }

  function findMonsterById(monsters, id) {
    if (!id) return null;
    for (var i = 0; i < monsters.length; i++) {
      if (monsters[i].id === id) return monsters[i];
    }
    return null;
  }

  function createNewMonsterTemplate(crStr) {
    var est = estimateStatsForCr(crStr || '1');
    return normalizeMonster({
      id: utils.uid('mon'),
      name: 'Novo Monstro',
      sizeType: 'Médio Monstruosidade',
      cr: est.cr,
      ac: est.ac,
      hpMax: est.hpMax,
      speed: '9 m',
      abilities: { for: 14, des: 12, con: 14, int: 8, sab: 10, car: 8 },
      traits: 'CD de Salvaguardas sugerida: ' + est.saveDc + '.',
      actions: [
        {
          name: 'Ataque Principal',
          atkBonus: est.atkBonus,
          damage: est.dmgFormula,
          notes: 'Corpo-a-corpo (1,5 m).'
        }
      ],
      color: '#C2413B'
    });
  }

  function formatSignedBonus(val) {
    var n = utils.toInt(val, 0);
    return (n >= 0 ? '+' : '') + String(n);
  }

  function buildD20Formula(bonus) {
    var n = utils.toInt(bonus, 0);
    if (n === 0) return '1d20';
    return '1d20' + (n > 0 ? '+' + n : String(n));
  }

  function buildMonsterNotesSummary(monster) {
    var m = normalizeMonster(monster);
    var parts = [];
    if (m.sizeType) parts.push(m.sizeType);
    if (m.speed) parts.push('Desloc. ' + m.speed);
    if (m.actions && m.actions.length > 0) {
      var actSummaries = [];
      for (var i = 0; i < m.actions.length; i++) {
        var a = m.actions[i];
        var seg = a.name;
        if (a.atkBonus !== '' && a.atkBonus !== null && a.atkBonus !== undefined) {
          seg += ' (' + formatSignedBonus(a.atkBonus) + (a.damage ? ', ' + a.damage : '') + ')';
        } else if (a.damage) {
          seg += ' (' + a.damage + ')';
        }
        actSummaries.push(seg);
      }
      parts.push('Ações: ' + actSummaries.join('; '));
    }
    if (m.traits) {
      var compactTraits = String(m.traits).replace(/\r?\n/g, ' ').trim();
      if (compactTraits.length > 160) {
        compactTraits = compactTraits.slice(0, 157) + '...';
      }
      parts.push(compactTraits);
    }
    return parts.join(' | ');
  }

  function createCombatEntryFromMonster(monster) {
    if (!monster || typeof monster !== 'object') return null;
    var m = normalizeMonster(monster);
    var initBonus = utils.mod(m.abilities.des);
    var initVal = Math.floor(Math.random() * 20) + 1 + initBonus;
    if (DND.dice && typeof DND.dice.rollFormula === 'function') {
      var r = DND.dice.rollFormula(buildD20Formula(initBonus), {
        roller: m.name,
        label: 'Iniciativa'
      });
      if (r && !r.error) {
        initVal = r.total;
      }
    }
    return {
      id: utils.uid('cmb'),
      name: m.name,
      init: initVal,
      hp: m.hpMax,
      hpMax: m.hpMax,
      ac: m.ac,
      cr: m.cr,
      type: 'npc',
      charId: '',
      visibleToPlayers: true,
      showHpToPlayers: false,
      conditions: [],
      notes: buildMonsterNotesSummary(m)
    };
  }

  function inferTokenSize(sizeType) {
    var s = String(sizeType || '').toLowerCase();
    if (s.indexOf('enorme') !== -1 || s.indexOf('imenso') !== -1 || s.indexOf('colossal') !== -1 || s.indexOf('huge') !== -1 || s.indexOf('gargantuan') !== -1) {
      return 3;
    }
    if (s.indexOf('grande') !== -1 || s.indexOf('large') !== -1) {
      return 2;
    }
    return 1;
  }

  function pickFreeMapPosition(mapObj, tokenSize) {
    var cols = mapObj ? Math.max(1, utils.toInt(mapObj.cols, 18)) : 18;
    var rows = mapObj ? Math.max(1, utils.toInt(mapObj.rows, 12)) : 12;
    var sz = utils.clampNum(utils.toInt(tokenSize, 1), 1, 3);
    var maxX = Math.max(0, cols - sz);
    var maxY = Math.max(0, rows - sz);
    var startX = utils.clampNum(Math.floor(cols / 2), 0, maxX);
    var startY = utils.clampNum(Math.floor(rows / 2), 0, maxY);

    var tokens = mapObj && Array.isArray(mapObj.tokens) ? mapObj.tokens : [];
    var occupied = {};
    for (var i = 0; i < tokens.length; i++) {
      var tk = tokens[i];
      if (!tk) continue;
      occupied[utils.toInt(tk.x, 0) + ',' + utils.toInt(tk.y, 0)] = true;
    }

    if (!occupied[startX + ',' + startY]) {
      return { x: startX, y: startY };
    }

    var maxRadius = Math.max(cols, rows);
    for (var rad = 1; rad <= maxRadius; rad++) {
      for (var dy = -rad; dy <= rad; dy++) {
        for (var dx = -rad; dx <= rad; dx++) {
          if (Math.abs(dx) !== rad && Math.abs(dy) !== rad) continue;
          var cx = startX + dx;
          var cy = startY + dy;
          if (cx < 0 || cy < 0 || cx > maxX || cy > maxY) continue;
          if (!occupied[cx + ',' + cy]) {
            return { x: cx, y: cy };
          }
        }
      }
    }

    return { x: startX, y: startY };
  }

  function createMapTokenFromMonster(monster, map) {
    if (!monster || typeof monster !== 'object') return null;
    var m = normalizeMonster(monster);
    var targetMap = map || (stateMod && typeof stateMod.getActiveScene === 'function' ? stateMod.getActiveScene() : null);
    var size = inferTokenSize(m.sizeType);
    var pos = pickFreeMapPosition(targetMap, size);
    return {
      id: utils.uid('tok'),
      name: m.name,
      charId: '',
      type: 'npc',
      x: pos.x,
      y: pos.y,
      size: size,
      color: m.color || '#C2413B',
      avatar: '',
      auraMeters: 0,
      visibleToPlayers: true
    };
  }

  function sendMonsterToCombat(monster) {
    if (!isDmRole() || !monster) return null;
    if (!stateMod.data.combat) {
      stateMod.data.combat = { round: 1, activeIndex: 0, entries: [], timers: [] };
    }
    if (!Array.isArray(stateMod.data.combat.entries)) {
      stateMod.data.combat.entries = [];
    }
    var entry = createCombatEntryFromMonster(monster);
    if (!entry) return null;
    stateMod.data.combat.entries.push(entry);
    stateMod.save();
    if (DND.sync && typeof DND.sync.publishCombatUpdate === 'function') {
      DND.sync.publishCombatUpdate();
    }
    stateMod.emit('change', { source: 'monster_builder_combat' });
    utils.showToast(entry.name + ' (ND ' + entry.cr + ') enviado ao Combate!');
    return entry;
  }

  function placeMonsterOnMap(monster) {
    if (!isDmRole() || !monster) return null;
    var scene = stateMod && typeof stateMod.getActiveScene === 'function' ? stateMod.getActiveScene() : stateMod.data.map;
    if (!scene) return null;
    if (!Array.isArray(scene.tokens)) {
      scene.tokens = [];
    }
    var token = createMapTokenFromMonster(monster, scene);
    if (!token) return null;
    scene.tokens.push(token);
    stateMod.save();
    if (DND.sync && typeof DND.sync.publishMapFull === 'function') {
      DND.sync.publishMapFull();
    }
    stateMod.emit('map_redraw', { source: 'monster_builder_map' });
    stateMod.emit('change', { source: 'monster_builder_map' });
    utils.showToast(token.name + ' colocado no Mapa (' + (token.x + 1) + ', ' + (token.y + 1) + ')!');
    return token;
  }

  function performQuickRoll(formula, label, rollerName, forceMode) {
    var cleanFormula = String(formula || '').trim();
    if (!cleanFormula) return null;
    var res = null;
    if (DND.uiDice && typeof DND.uiDice.quickRoll === 'function') {
      res = DND.uiDice.quickRoll(cleanFormula, label, rollerName, forceMode);
    } else if (DND.dice && typeof DND.dice.rollFormula === 'function') {
      res = DND.dice.rollFormula(cleanFormula, {
        label: label,
        roller: rollerName,
        mode: forceMode || 'normal'
      });
      if (res && !res.error && stateMod && typeof stateMod.addDiceRoll === 'function') {
        stateMod.addDiceRoll(res);
      }
    }
    if (res && !res.error) {
      uiState.lastRollText = rollerName + ' — ' + label + ' (' + res.formula + '): ' + res.total +
        (res.isCrit ? ' [CRÍTICO!]' : (res.isFumble ? ' [FALHA 1]' : ''));
      var banner = typeof document !== 'undefined' ? document.getElementById('mb-last-roll-banner') : null;
      if (banner) {
        banner.textContent = uiState.lastRollText;
        banner.classList.remove('hidden');
      }
    }
    return res;
  }

  function filterMonsters(monsters, query) {
    var q = String(query || '').trim().toLowerCase();
    if (!q) return monsters;
    var out = [];
    for (var i = 0; i < monsters.length; i++) {
      var m = monsters[i];
      var hay = (m.name + ' ' + m.sizeType + ' nd ' + m.cr + ' ' + m.traits).toLowerCase();
      if (hay.indexOf(q) !== -1) {
        out.push(m);
      }
    }
    return out;
  }

  function open(monsterId) {
    var list = getMonsters();
    if (monsterId && findMonsterById(list, monsterId)) {
      uiState.selectedId = monsterId;
    } else if (!findMonsterById(list, uiState.selectedId)) {
      uiState.selectedId = list.length > 0 ? list[0].id : '';
    }
    uiState.mode = 'view';
    uiState.draft = null;
    uiState.isNewDraft = false;
    uiState.isOpen = true;
    render();
  }

  function close() {
    uiState.isOpen = false;
    uiState.mode = 'view';
    uiState.draft = null;
    uiState.isNewDraft = false;
    if (typeof document === 'undefined') return;
    var rootEl = document.getElementById('extra-modal-root');
    if (rootEl && rootEl.getAttribute('data-owner') === 'monsters') {
      rootEl.innerHTML = '';
      rootEl.setAttribute('data-owner', '');
    }
  }

  function renderMonsterListItems(monsters, selectedId) {
    if (monsters.length === 0) {
      return '<div class="entry-card" style="text-align:center; padding:14px;">' +
        '<span class="muted">Nenhum monstro encontrado.</span>' +
      '</div>';
    }
    var html = '';
    for (var i = 0; i < monsters.length; i++) {
      var m = monsters[i];
      var isSel = m.id === selectedId;
      var borderStyle = isSel ? 'border-color:var(--accent-primary); background-color:var(--accent-primary-bg);' : '';
      html += '' +
        '<button type="button" class="entry-card" data-mb-select="' + utils.escapeHtml(m.id) + '" style="display:block; width:100%; text-align:left; cursor:pointer; ' + borderStyle + '">' +
          '<div class="row-between" style="margin-bottom:4px;">' +
            '<strong style="display:inline-flex; align-items:center;">' +
              '<span style="display:inline-block; width:10px; height:10px; border-radius:50%; margin-right:6px; background-color:' + utils.escapeHtml(m.color) + ';"></span>' +
              utils.escapeHtml(m.name) +
            '</strong>' +
            '<span class="badge badge-gold">ND ' + utils.escapeHtml(m.cr) + '</span>' +
          '</div>' +
          '<div class="row-wrap">' +
            '<span class="muted" style="font-size:12px;">' + utils.escapeHtml(m.sizeType) + '</span>' +
          '</div>' +
          '<div class="row-wrap" style="margin-top:4px;">' +
            '<span class="badge">CA ' + m.ac + '</span>' +
            '<span class="badge">PV ' + m.hpMax + '</span>' +
          '</div>' +
        '</button>';
    }
    return html;
  }

  function renderStatblockView(monster, isDm) {
    if (!monster) {
      return '' +
        '<div class="card" style="background-color:var(--bg-elevated); text-align:center; padding:24px 12px;">' +
          '<p class="muted">Nenhum monstro selecionado.</p>' +
          '<div class="row-wrap" style="justify-content:center; margin-top:8px;">' +
            '<button type="button" class="btn btn-sm btn-primary" data-mb-new="1">+ Novo Monstro</button>' +
            '<button type="button" class="btn btn-sm btn-ghost" data-mb-restore-starters="1">Restaurar Bestiário Padrão</button>' +
          '</div>' +
        '</div>';
    }

    var xp = (stateMod && typeof stateMod.crToXp === 'function') ? stateMod.crToXp(monster.cr) : 0;
    var initMod = utils.mod(monster.abilities.des);
    var abHtml = '';
    var i;
    for (i = 0; i < ABILITY_DEFS.length; i++) {
      var ab = ABILITY_DEFS[i];
      var score = monster.abilities[ab.key];
      var modVal = utils.mod(score);
      abHtml += '' +
        '<div class="ability-card" style="padding:6px 4px;">' +
          '<div class="ability-name">' + ab.label + '</div>' +
          '<button type="button" class="ability-mod-btn" data-mb-roll-ab="' + ab.key + '" title="Rolar teste de ' + ab.full + '" style="font-size:16px; padding:3px;">' +
            utils.escapeHtml(utils.formatMod(modVal)) +
          '</button>' +
          '<div class="muted" style="font-size:12px;">' + score + '</div>' +
        '</div>';
    }

    var actionsHtml = '';
    if (!monster.actions || monster.actions.length === 0) {
      actionsHtml = '<div class="muted" style="font-size:13px;">Nenhuma ação cadastrada.</div>';
    } else {
      for (i = 0; i < monster.actions.length; i++) {
        var act = monster.actions[i];
        var hasAtk = act.atkBonus !== '' && act.atkBonus !== null && act.atkBonus !== undefined;
        var hasDmg = Boolean(act.damage);
        actionsHtml += '' +
          '<div class="entry-card" style="background-color:var(--bg-card);">' +
            '<div class="row-between" style="flex-wrap:wrap; margin-bottom:4px;">' +
              '<strong>' + utils.escapeHtml(act.name) + '</strong>' +
              '<div class="row-wrap">' +
                (hasAtk
                  ? '<button type="button" class="btn btn-xs btn-primary" data-mb-roll-atk="' + i + '">&#127919; Ataque ' + utils.escapeHtml(formatSignedBonus(act.atkBonus)) + '</button>'
                  : '') +
                (hasDmg
                  ? '<button type="button" class="btn btn-xs btn-danger" data-mb-roll-dmg="' + i + '">&#128165; Dano ' + utils.escapeHtml(act.damage) + '</button>'
                  : '') +
              '</div>' +
            '</div>' +
            (act.notes ? '<div class="muted" style="font-size:12px;">' + utils.escapeHtml(act.notes) + '</div>' : '') +
          '</div>';
      }
    }

    var traitsHtml = '';
    if (monster.traits && monster.traits.trim()) {
      traitsHtml = '' +
        '<div style="margin-bottom:10px;">' +
          '<div class="field-label">Traços &amp; Habilidades</div>' +
          '<div class="compendium-detail" style="margin-top:4px;">' + utils.escapeHtml(monster.traits) + '</div>' +
        '</div>';
    }

    var dmActionsHtml = '';
    if (isDm) {
      dmActionsHtml = '' +
        '<button type="button" class="btn btn-sm btn-primary" data-mb-send-combat="1">&#9876; Enviar ao Combate</button>' +
        '<button type="button" class="btn btn-sm btn-heal" data-mb-place-map="1">&#128506; Colocar no Mapa</button>';
    }

    return '' +
      '<div class="card" style="background-color:var(--bg-elevated); margin-bottom:0;">' +
        '<div class="row-between" style="flex-wrap:wrap; border-bottom:2px solid var(--accent-primary); padding-bottom:8px; margin-bottom:10px;">' +
          '<div>' +
            '<h4 style="font-size:18px; display:inline-flex; align-items:center;">' +
              '<span style="display:inline-block; width:12px; height:12px; border-radius:50%; margin-right:7px; background-color:' + utils.escapeHtml(monster.color) + ';"></span>' +
              utils.escapeHtml(monster.name) +
            '</h4>' +
            '<div class="muted" style="font-style:italic;">' + utils.escapeHtml(monster.sizeType) + '</div>' +
          '</div>' +
          '<div class="row-wrap">' +
            '<span class="badge badge-gold">ND ' + utils.escapeHtml(monster.cr) + ' (' + xp + ' XP)</span>' +
          '</div>' +
        '</div>' +

        '<div class="row-wrap" style="margin-bottom:10px;">' +
          '<span class="badge">CA <strong>' + monster.ac + '</strong></span>' +
          '<span class="badge">PV <strong>' + monster.hpMax + '</strong></span>' +
          '<span class="badge">Desloc. <strong>' + utils.escapeHtml(monster.speed) + '</strong></span>' +
          '<button type="button" class="btn btn-xs btn-arcane" data-mb-roll-init="1">&#127922; Iniciativa ' + utils.escapeHtml(utils.formatMod(initMod)) + '</button>' +
        '</div>' +

        '<div id="mb-last-roll-banner" class="spell-stats-strip' + (uiState.lastRollText ? '' : ' hidden') + '" style="border-color:var(--accent-primary); font-size:13px; font-weight:600;">' +
          utils.escapeHtml(uiState.lastRollText) +
        '</div>' +

        '<div class="row-wrap" style="margin-bottom:10px;">' +
          dmActionsHtml +
          '<button type="button" class="btn btn-xs btn-ghost" data-mb-edit="1">&#9998; Editar</button>' +
          '<button type="button" class="btn btn-xs btn-ghost" data-mb-duplicate="1">&#128203; Duplicar</button>' +
          '<button type="button" class="btn btn-xs btn-danger" data-mb-delete="1">&#128465; Excluir</button>' +
        '</div>' +

        '<div class="wizard-ab-grid" style="margin-bottom:10px;">' + abHtml + '</div>' +

        traitsHtml +

        '<div>' +
          '<div class="field-label" style="margin-bottom:6px;">Ações (1 toque para rolar)</div>' +
          actionsHtml +
        '</div>' +
      '</div>';
  }

  function renderEditorView(draft) {
    if (!draft) return '';
    var crOptions = '';
    var i;
    for (i = 0; i < CR_ORDER.length; i++) {
      var crVal = CR_ORDER[i];
      var xpVal = (stateMod && typeof stateMod.crToXp === 'function') ? stateMod.crToXp(crVal) : 0;
      crOptions += '<option value="' + crVal + '"' + (draft.cr === crVal ? ' selected' : '') + '>ND ' + crVal + ' (' + xpVal + ' XP)</option>';
    }

    var abInputsHtml = '';
    for (i = 0; i < ABILITY_DEFS.length; i++) {
      var ab = ABILITY_DEFS[i];
      var sc = draft.abilities[ab.key];
      abInputsHtml += '' +
        '<div class="wizard-ab-cell">' +
          '<label for="mb-ed-ab-' + ab.key + '">' + ab.label + '</label>' +
          '<input id="mb-ed-ab-' + ab.key + '" type="number" min="1" max="30" data-mb-ab-input="' + ab.key + '" value="' + sc + '">' +
          '<span id="mb-ab-mod-' + ab.key + '" class="badge">' + utils.escapeHtml(utils.formatMod(utils.mod(sc))) + '</span>' +
        '</div>';
    }

    var swatchesHtml = '';
    for (i = 0; i < TOKEN_COLORS.length; i++) {
      var c = TOKEN_COLORS[i];
      swatchesHtml += '<button type="button" class="color-swatch' + (draft.color === c ? ' is-active' : '') + '" data-mb-color="' + c + '" style="background-color:' + c + ';" title="Cor ' + c + '"></button>';
    }

    var actsEditorHtml = '';
    for (i = 0; i < draft.actions.length; i++) {
      var act = draft.actions[i];
      var atkStr = (act.atkBonus !== '' && act.atkBonus !== null && act.atkBonus !== undefined) ? String(act.atkBonus) : '';
      actsEditorHtml += '' +
        '<div class="entry-card" style="background-color:var(--bg-card);">' +
          '<div class="row-between" style="margin-bottom:6px;">' +
            '<span class="field-label" style="margin-bottom:0;">Ação #' + (i + 1) + '</span>' +
            '<button type="button" class="btn btn-xs btn-danger" data-mb-remove-action="' + i + '">Remover</button>' +
          '</div>' +
          '<div class="grid-3" style="margin-bottom:6px;">' +
            '<div>' +
              '<label class="field-label">Nome</label>' +
              '<input type="text" data-mb-act-idx="' + i + '" data-mb-act-field="name" value="' + utils.escapeHtml(act.name) + '" placeholder="Ex: Espada Longa">' +
            '</div>' +
            '<div>' +
              '<label class="field-label">Bônus Atq (vazio = CD)</label>' +
              '<input type="number" data-mb-act-idx="' + i + '" data-mb-act-field="atkBonus" value="' + utils.escapeHtml(atkStr) + '" placeholder="Ex: 5">' +
            '</div>' +
            '<div>' +
              '<label class="field-label">Dano (fórmula)</label>' +
              '<input type="text" data-mb-act-idx="' + i + '" data-mb-act-field="damage" value="' + utils.escapeHtml(act.damage) + '" placeholder="Ex: 2d6+3">' +
            '</div>' +
          '</div>' +
          '<div>' +
            '<label class="field-label">Notas / Efeito</label>' +
            '<input type="text" data-mb-act-idx="' + i + '" data-mb-act-field="notes" value="' + utils.escapeHtml(act.notes) + '" placeholder="Alcance, tipo de dano, salvaguarda...">' +
          '</div>' +
        '</div>';
    }

    var estPreview = estimateStatsForCr(draft.cr);

    return '' +
      '<div class="card" style="background-color:var(--bg-elevated); margin-bottom:0;">' +
        '<div class="row-between" style="flex-wrap:wrap; margin-bottom:10px; border-bottom:1px solid var(--border-color); padding-bottom:8px;">' +
          '<strong>' + (uiState.isNewDraft ? 'Criar Novo Monstro 5.5e' : 'Editar Monstro') + '</strong>' +
          '<div class="row-wrap">' +
            '<button type="button" class="btn btn-xs btn-ghost" data-mb-cancel-edit="1">Cancelar</button>' +
            '<button type="button" class="btn btn-sm btn-primary" data-mb-save="1">&#128190; Salvar Monstro</button>' +
          '</div>' +
        '</div>' +

        '<div class="grid-2" style="margin-bottom:8px;">' +
          '<div>' +
            '<label class="field-label" for="mb-ed-name">Nome da Criatura</label>' +
            '<input id="mb-ed-name" type="text" data-mb-field="name" value="' + utils.escapeHtml(draft.name) + '" placeholder="Ex: Cavaleiro das Cinzas">' +
          '</div>' +
          '<div>' +
            '<label class="field-label" for="mb-ed-sizetype">Tamanho &amp; Tipo</label>' +
            '<input id="mb-ed-sizetype" type="text" data-mb-field="sizeType" value="' + utils.escapeHtml(draft.sizeType) + '" placeholder="Ex: Médio Humanoide, Grande Dragão">' +
          '</div>' +
        '</div>' +

        '<div class="entry-card" style="background-color:var(--bg-card); margin-bottom:10px;">' +
          '<div class="row-wrap" style="align-items:flex-end;">' +
            '<div style="flex:1 1 160px; min-width:140px;">' +
              '<label class="field-label" for="mb-ed-cr">Nível de Desafio (ND)</label>' +
              '<select id="mb-ed-cr" data-mb-field="cr">' + crOptions + '</select>' +
            '</div>' +
            '<button type="button" class="btn btn-sm btn-arcane" data-mb-autofill-cr="1">&#9889; Auto-preencher por ND</button>' +
          '</div>' +
          '<div class="muted" style="font-size:12px; margin-top:6px;">' +
            'Sugestão 5.5e p/ ND ' + utils.escapeHtml(estPreview.cr) + ': CA ' + estPreview.ac + ' • PV ' + estPreview.hpMax + ' • Atq +' + estPreview.atkBonus + ' • CD ' + estPreview.saveDc + ' • Dano ' + utils.escapeHtml(estPreview.dmgFormula) +
          '</div>' +
        '</div>' +

        '<div class="grid-3" style="margin-bottom:10px;">' +
          '<div>' +
            '<label class="field-label" for="mb-ed-ac">CA</label>' +
            '<input id="mb-ed-ac" type="number" min="1" max="30" data-mb-field="ac" value="' + draft.ac + '">' +
          '</div>' +
          '<div>' +
            '<label class="field-label" for="mb-ed-hp">PV Máximos</label>' +
            '<input id="mb-ed-hp" type="number" min="1" max="9999" data-mb-field="hpMax" value="' + draft.hpMax + '">' +
          '</div>' +
          '<div>' +
            '<label class="field-label" for="mb-ed-speed">Deslocamento</label>' +
            '<input id="mb-ed-speed" type="text" data-mb-field="speed" value="' + utils.escapeHtml(draft.speed) + '" placeholder="9 m">' +
          '</div>' +
        '</div>' +

        '<div class="field-group">' +
          '<label class="field-label">Cor do Token no Mapa</label>' +
          '<div class="row-wrap">' + swatchesHtml + '</div>' +
        '</div>' +

        '<div class="field-group">' +
          '<label class="field-label">Atributos</label>' +
          '<div class="wizard-ab-grid">' + abInputsHtml + '</div>' +
        '</div>' +

        '<div class="field-group">' +
          '<label class="field-label" for="mb-ed-traits">Traços, Sentidos, Imunidades &amp; Habilidades</label>' +
          '<textarea id="mb-ed-traits" data-mb-field="traits" placeholder="Visão no Escuro 18 m, Resistências, Traços especiais...">' + utils.escapeHtml(draft.traits) + '</textarea>' +
        '</div>' +

        '<div class="field-group">' +
          '<div class="row-between" style="margin-bottom:6px;">' +
            '<label class="field-label" style="margin-bottom:0;">Ações &amp; Ataques</label>' +
            '<button type="button" class="btn btn-xs btn-ghost" data-mb-add-action="1">+ Adicionar Ação</button>' +
          '</div>' +
          actsEditorHtml +
        '</div>' +

        '<div class="row-wrap" style="justify-content:flex-end;">' +
          '<button type="button" class="btn btn-sm btn-ghost" data-mb-cancel-edit="1">Cancelar</button>' +
          '<button type="button" class="btn btn-sm btn-primary" data-mb-save="1">&#128190; Salvar Monstro</button>' +
        '</div>' +
      '</div>';
  }

  function render() {
    if (typeof document === 'undefined') return;
    var rootEl = document.getElementById('extra-modal-root');
    if (!rootEl) return;

    if (!uiState.isOpen) {
      if (rootEl.getAttribute('data-owner') === 'monsters') {
        rootEl.innerHTML = '';
        rootEl.setAttribute('data-owner', '');
      }
      return;
    }

    rootEl.setAttribute('data-owner', 'monsters');
    var isDm = isDmRole();
    var monsters = getMonsters();
    var filtered = filterMonsters(monsters, uiState.searchQuery);
    var selected = findMonsterById(monsters, uiState.selectedId);
    if (!selected && monsters.length > 0) {
      selected = monsters[0];
      uiState.selectedId = selected.id;
    }

    var rightPanelHtml = uiState.mode === 'edit' && uiState.draft
      ? renderEditorView(uiState.draft)
      : renderStatblockView(selected, isDm);

    rootEl.innerHTML = '' +
      '<div class="modal-backdrop" id="extra-modal-backdrop">' +
        '<div class="modal-box modal-box-wide" role="dialog" aria-modal="true" aria-label="Bestiário e Criador de Monstros 5.5e">' +
          '<div class="modal-header">' +
            '<h3 class="card-title">&#128009; Bestiário &amp; Criador de Monstros 5.5e</h3>' +
            '<div class="row-wrap">' +
              '<button type="button" class="btn btn-xs btn-primary" data-mb-new="1">+ Novo Monstro</button>' +
              '<button type="button" class="btn btn-xs btn-ghost" data-mb-close="1">&#10005;</button>' +
            '</div>' +
          '</div>' +
          '<div class="grid-2">' +
            '<div>' +
              '<div class="field-group">' +
                '<input id="mb-search-input" type="text" value="' + utils.escapeHtml(uiState.searchQuery) + '" placeholder="Filtrar por nome, tipo ou ND...">' +
              '</div>' +
              '<div id="mb-monster-list" class="compendium-results">' +
                renderMonsterListItems(filtered, uiState.selectedId) +
              '</div>' +
            '</div>' +
            '<div>' +
              rightPanelHtml +
            '</div>' +
          '</div>' +
        '</div>' +
      '</div>';
  }

  function applyCrAutofillToDraft() {
    if (!uiState.draft) return;
    var est = estimateStatsForCr(uiState.draft.cr);
    uiState.draft.cr = est.cr;
    uiState.draft.ac = est.ac;
    uiState.draft.hpMax = est.hpMax;
    if (!Array.isArray(uiState.draft.actions) || uiState.draft.actions.length === 0) {
      uiState.draft.actions = [
        {
          name: 'Ataque Principal',
          atkBonus: est.atkBonus,
          damage: est.dmgFormula,
          notes: 'CD de Salvaguarda sugerida: ' + est.saveDc + '.'
        }
      ];
    } else {
      uiState.draft.actions[0].atkBonus = est.atkBonus;
      uiState.draft.actions[0].damage = est.dmgFormula;
    }
    if (!uiState.draft.traits || !uiState.draft.traits.trim()) {
      uiState.draft.traits = 'CD de Salvaguardas sugerida (5.5e): ' + est.saveDc + '.';
    }
    utils.showToast('Atributos preenchidos para ND ' + est.cr + ' (CA ' + est.ac + ', PV ' + est.hpMax + ', Atq +' + est.atkBonus + ', CD ' + est.saveDc + ').');
    render();
  }

  function saveDraftMonster() {
    if (!uiState.draft) return;
    var clean = normalizeMonster(uiState.draft);
    var list = getMonsters();
    var replaced = false;
    for (var i = 0; i < list.length; i++) {
      if (list[i].id === clean.id) {
        list[i] = clean;
        replaced = true;
        break;
      }
    }
    if (!replaced) {
      list.unshift(clean);
    }
    saveMonsters(list);
    uiState.selectedId = clean.id;
    uiState.mode = 'view';
    uiState.draft = null;
    uiState.isNewDraft = false;
    utils.showToast('Monstro "' + clean.name + '" salvo no Bestiário!');
    render();
  }

  function duplicateSelectedMonster() {
    var list = getMonsters();
    var orig = findMonsterById(list, uiState.selectedId);
    if (!orig) return;
    var copy = normalizeMonster(utils.deepClone(orig));
    copy.id = utils.uid('mon');
    copy.name = orig.name + ' (Cópia)';
    list.unshift(copy);
    saveMonsters(list);
    uiState.selectedId = copy.id;
    uiState.mode = 'view';
    utils.showToast('Monstro duplicado: ' + copy.name);
    render();
  }

  function deleteSelectedMonster() {
    var list = getMonsters();
    var target = findMonsterById(list, uiState.selectedId);
    if (!target) return;
    var next = [];
    for (var i = 0; i < list.length; i++) {
      if (list[i].id !== target.id) {
        next.push(list[i]);
      }
    }
    saveMonsters(next);
    uiState.selectedId = next.length > 0 ? next[0].id : '';
    uiState.mode = 'view';
    uiState.draft = null;
    utils.showToast('Monstro "' + target.name + '" removido.');
    render();
  }

  function bindEvents() {
    if (typeof document === 'undefined' || eventsBound) return;
    var rootEl = document.getElementById('extra-modal-root');
    if (!rootEl) return;
    eventsBound = true;

    rootEl.addEventListener('click', function (ev) {
      if (rootEl.getAttribute('data-owner') !== 'monsters') return;

      if (ev.target && ev.target.id === 'extra-modal-backdrop') {
        close();
        return;
      }

      var t = ev.target;
      while (t && t !== rootEl && t.tagName !== 'BUTTON') {
        t = t.parentNode;
      }
      if (!t || t.tagName !== 'BUTTON') return;

      if (t.getAttribute('data-mb-close')) {
        close();
        return;
      }

      var selId = t.getAttribute('data-mb-select');
      if (selId) {
        uiState.selectedId = selId;
        uiState.mode = 'view';
        uiState.draft = null;
        uiState.isNewDraft = false;
        uiState.lastRollText = '';
        render();
        return;
      }

      if (t.getAttribute('data-mb-new')) {
        uiState.draft = createNewMonsterTemplate('1');
        uiState.isNewDraft = true;
        uiState.mode = 'edit';
        render();
        return;
      }

      if (t.getAttribute('data-mb-restore-starters')) {
        var starters = getStarterClone();
        saveMonsters(starters);
        uiState.selectedId = starters[0] ? starters[0].id : '';
        uiState.mode = 'view';
        utils.showToast('Bestiário padrão restaurado!');
        render();
        return;
      }

      if (t.getAttribute('data-mb-edit')) {
        var curEdit = findMonsterById(getMonsters(), uiState.selectedId);
        if (!curEdit) return;
        uiState.draft = normalizeMonster(utils.deepClone(curEdit));
        uiState.isNewDraft = false;
        uiState.mode = 'edit';
        render();
        return;
      }

      if (t.getAttribute('data-mb-cancel-edit')) {
        uiState.mode = 'view';
        uiState.draft = null;
        uiState.isNewDraft = false;
        render();
        return;
      }

      if (t.getAttribute('data-mb-save')) {
        saveDraftMonster();
        return;
      }

      if (t.getAttribute('data-mb-autofill-cr')) {
        applyCrAutofillToDraft();
        return;
      }

      var colorVal = t.getAttribute('data-mb-color');
      if (colorVal && uiState.draft) {
        uiState.draft.color = colorVal;
        render();
        return;
      }

      if (t.getAttribute('data-mb-add-action') && uiState.draft) {
        var est = estimateStatsForCr(uiState.draft.cr);
        uiState.draft.actions.push({
          name: 'Nova Ação',
          atkBonus: est.atkBonus,
          damage: est.dmgFormula,
          notes: ''
        });
        render();
        return;
      }

      var rmAct = t.getAttribute('data-mb-remove-action');
      if (rmAct !== null && uiState.draft) {
        var rmIdx = utils.toInt(rmAct, -1);
        if (rmIdx >= 0 && rmIdx < uiState.draft.actions.length) {
          uiState.draft.actions.splice(rmIdx, 1);
          render();
        }
        return;
      }

      if (t.getAttribute('data-mb-duplicate')) {
        duplicateSelectedMonster();
        return;
      }

      if (t.getAttribute('data-mb-delete')) {
        deleteSelectedMonster();
        return;
      }

      var activeMon = findMonsterById(getMonsters(), uiState.selectedId);
      if (!activeMon) return;

      if (t.getAttribute('data-mb-send-combat')) {
        sendMonsterToCombat(activeMon);
        return;
      }

      if (t.getAttribute('data-mb-place-map')) {
        placeMonsterOnMap(activeMon);
        return;
      }

      if (t.getAttribute('data-mb-roll-init')) {
        var initMod = utils.mod(activeMon.abilities.des);
        performQuickRoll(buildD20Formula(initMod), 'Iniciativa', activeMon.name);
        return;
      }

      var abKey = t.getAttribute('data-mb-roll-ab');
      if (abKey && Object.prototype.hasOwnProperty.call(activeMon.abilities, abKey)) {
        var abMod = utils.mod(activeMon.abilities[abKey]);
        performQuickRoll(buildD20Formula(abMod), 'Teste de ' + abKey.toUpperCase(), activeMon.name);
        return;
      }

      var atkIdxStr = t.getAttribute('data-mb-roll-atk');
      if (atkIdxStr !== null) {
        var aIdx = utils.toInt(atkIdxStr, -1);
        var atkAct = activeMon.actions[aIdx];
        if (atkAct && atkAct.atkBonus !== '' && atkAct.atkBonus !== null && atkAct.atkBonus !== undefined) {
          performQuickRoll(buildD20Formula(atkAct.atkBonus), 'Ataque: ' + atkAct.name, activeMon.name);
        }
        return;
      }

      var dmgIdxStr = t.getAttribute('data-mb-roll-dmg');
      if (dmgIdxStr !== null) {
        var dIdx = utils.toInt(dmgIdxStr, -1);
        var dmgAct = activeMon.actions[dIdx];
        if (dmgAct && dmgAct.damage) {
          performQuickRoll(dmgAct.damage, 'Dano: ' + dmgAct.name, activeMon.name, 'normal');
        }
      }
    });

    function handleDraftFieldUpdate(el) {
      if (!el || !uiState.draft) return;
      var field = el.getAttribute('data-mb-field');
      if (field) {
        if (field === 'ac') {
          uiState.draft.ac = utils.clampNum(utils.toInt(el.value, 10), 1, 30);
        } else if (field === 'hpMax') {
          uiState.draft.hpMax = Math.max(1, utils.toInt(el.value, 1));
        } else if (field === 'cr') {
          var nextCr = normalizeCr(el.value);
          if (uiState.draft.cr !== nextCr) {
            uiState.draft.cr = nextCr;
            render();
          }
        } else {
          uiState.draft[field] = el.value;
        }
        return;
      }

      var abKey = el.getAttribute('data-mb-ab-input');
      if (abKey && Object.prototype.hasOwnProperty.call(uiState.draft.abilities, abKey)) {
        var sc = utils.clampNum(utils.toInt(el.value, 10), 1, 30);
        uiState.draft.abilities[abKey] = sc;
        var modBadge = document.getElementById('mb-ab-mod-' + abKey);
        if (modBadge) {
          modBadge.textContent = utils.formatMod(utils.mod(sc));
        }
        return;
      }

      var actIdxStr = el.getAttribute('data-mb-act-idx');
      var actField = el.getAttribute('data-mb-act-field');
      if (actIdxStr !== null && actField) {
        var idx = utils.toInt(actIdxStr, -1);
        if (idx >= 0 && idx < uiState.draft.actions.length) {
          if (actField === 'atkBonus') {
            uiState.draft.actions[idx].atkBonus = normalizeAtkBonus(el.value);
          } else {
            uiState.draft.actions[idx][actField] = el.value;
          }
        }
      }
    }

    rootEl.addEventListener('input', function (ev) {
      if (rootEl.getAttribute('data-owner') !== 'monsters') return;
      var el = ev.target;
      if (!el) return;
      if (el.id === 'mb-search-input') {
        uiState.searchQuery = el.value;
        var listEl = document.getElementById('mb-monster-list');
        if (listEl) {
          var filtered = filterMonsters(getMonsters(), uiState.searchQuery);
          listEl.innerHTML = renderMonsterListItems(filtered, uiState.selectedId);
        }
        return;
      }
      handleDraftFieldUpdate(el);
    });

    rootEl.addEventListener('change', function (ev) {
      if (rootEl.getAttribute('data-owner') !== 'monsters') return;
      handleDraftFieldUpdate(ev.target);
    });

    document.addEventListener('keydown', function (ev) {
      if (!uiState.isOpen) return;
      if (rootEl.getAttribute('data-owner') !== 'monsters') return;
      if (ev.key === 'Escape' || ev.keyCode === 27) {
        close();
      }
    });
  }

  DND.uiMonsterBuilder = {
    open: open,
    close: close,
    bindEvents: bindEvents,
    getMonsters: getMonsters,
    saveMonsters: saveMonsters,
    estimateStatsForCr: estimateStatsForCr,
    createCombatEntryFromMonster: createCombatEntryFromMonster,
    createMapTokenFromMonster: createMapTokenFromMonster,
    sendMonsterToCombat: sendMonsterToCombat,
    placeMonsterOnMap: placeMonsterOnMap,
    STARTER_MONSTERS: STARTER_MONSTERS
  };
})(typeof window !== 'undefined' ? window : global);
