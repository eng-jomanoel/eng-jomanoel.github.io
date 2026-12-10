'use strict';

var assert = require('assert');
var path = require('path');

/* Mock localStorage for Node execution */
var memStore = {};
global.localStorage = {
  getItem: function (k) {
    return Object.prototype.hasOwnProperty.call(memStore, k) ? memStore[k] : null;
  },
  setItem: function (k, v) {
    memStore[k] = String(v);
  },
  removeItem: function (k) {
    delete memStore[k];
  },
  clear: function () {
    memStore = {};
  }
};

/* Minimal DOM mock for modal data-owner hygiene and event tests */
var modalRootAttrs = { 'data-owner': '' };
var modalListeners = {};
var modalRootEl = {
  innerHTML: '',
  getAttribute: function (k) {
    return Object.prototype.hasOwnProperty.call(modalRootAttrs, k) ? modalRootAttrs[k] : null;
  },
  setAttribute: function (k, v) {
    modalRootAttrs[k] = String(v);
  },
  addEventListener: function (type, fn) {
    modalListeners[type] = fn;
  }
};

var docListeners = {};
global.document = {
  getElementById: function (id) {
    if (id === 'extra-modal-root') return modalRootEl;
    return null;
  },
  addEventListener: function (type, fn) {
    docListeners[type] = fn;
  }
};

/* Load core modules in exact browser order */
require(path.join(__dirname, '..', 'js', 'utils.js'));
require(path.join(__dirname, '..', 'js', 'dice.js'));
require(path.join(__dirname, '..', 'js', 'state.js'));

var DND = global.DND;
DND.state.load();

/* Mock sync and uiDice spies */
var syncSpies = {
  combatPublished: 0,
  mapFullPublished: 0
};
DND.sync = {
  publishCombatUpdate: function () {
    syncSpies.combatPublished += 1;
  },
  publishMapFull: function () {
    syncSpies.mapFullPublished += 1;
  }
};

var quickRollCalls = [];
DND.uiDice = {
  quickRoll: function (formula, label, rollerName, mode) {
    var r = DND.dice.rollFormula(formula, { label: label, roller: rollerName, mode: mode || 'normal' });
    quickRollCalls.push({ formula: formula, label: label, rollerName: rollerName, mode: mode, result: r });
    return r;
  }
};

require(path.join(__dirname, '..', 'js', 'ui-monster-builder.js'));

var mb = DND.uiMonsterBuilder;

function makeButton(attrs) {
  return {
    tagName: 'BUTTON',
    parentNode: modalRootEl,
    getAttribute: function (k) {
      return Object.prototype.hasOwnProperty.call(attrs, k) ? attrs[k] : null;
    }
  };
}

function runTests() {
  /* 1. API contract */
  assert.strictEqual(typeof mb, 'object', 'DND.uiMonsterBuilder deve existir');
  assert.strictEqual(typeof mb.open, 'function', 'open deve ser funcao');
  assert.strictEqual(typeof mb.close, 'function', 'close deve ser funcao');
  assert.strictEqual(typeof mb.bindEvents, 'function', 'bindEvents deve ser funcao');
  assert.strictEqual(typeof mb.getMonsters, 'function', 'getMonsters deve ser funcao');
  assert.strictEqual(typeof mb.saveMonsters, 'function', 'saveMonsters deve ser funcao');
  assert.strictEqual(typeof mb.estimateStatsForCr, 'function', 'estimateStatsForCr deve ser funcao');
  assert.strictEqual(typeof mb.createCombatEntryFromMonster, 'function', 'createCombatEntryFromMonster deve ser funcao');
  assert.strictEqual(typeof mb.createMapTokenFromMonster, 'function', 'createMapTokenFromMonster deve ser funcao');
  assert.ok(Array.isArray(mb.STARTER_MONSTERS), 'STARTER_MONSTERS deve ser array');
  assert.strictEqual(mb.STARTER_MONSTERS.length, 6, 'Devem existir 6 monstros iniciais PT-BR');

  /* 2. Starter monsters schema and dice formula validation */
  var expectedStarters = [
    { name: 'Goblin Batedor', cr: '1/4' },
    { name: 'Esqueleto Guardião', cr: '1/4' },
    { name: 'Orc Saqueador', cr: '1/2' },
    { name: 'Lobo Atroz', cr: '1' },
    { name: 'Cultista Fanático', cr: '2' },
    { name: 'Dragão Vermelho Jovem', cr: '10' }
  ];
  var abKeys = ['for', 'des', 'con', 'int', 'sab', 'car'];
  var i, j;

  for (i = 0; i < expectedStarters.length; i++) {
    var sm = mb.STARTER_MONSTERS[i];
    assert.strictEqual(sm.name, expectedStarters[i].name, 'Nome do monstro inicial ' + i);
    assert.strictEqual(sm.cr, expectedStarters[i].cr, 'ND do monstro inicial ' + sm.name);
    assert.ok(sm.id && sm.sizeType && sm.speed && sm.color, 'Campos obrigatorios presentes em ' + sm.name);
    assert.ok(sm.ac > 0 && sm.hpMax > 0, 'CA e PV positivos em ' + sm.name);
    assert.ok(sm.abilities && typeof sm.abilities === 'object', 'abilities presente em ' + sm.name);
    for (j = 0; j < abKeys.length; j++) {
      assert.strictEqual(typeof sm.abilities[abKeys[j]], 'number', 'Atributo ' + abKeys[j] + ' numerico em ' + sm.name);
    }
    assert.ok(Array.isArray(sm.actions) && sm.actions.length > 0, 'Acoes presentes em ' + sm.name);
    for (j = 0; j < sm.actions.length; j++) {
      var act = sm.actions[j];
      assert.ok(act.name, 'Acao deve ter name');
      if (act.damage) {
        var dRes = DND.dice.rollFormula(act.damage);
        assert.ok(dRes && !dRes.error, 'Formula de dano valida para ' + sm.name + ' / ' + act.name + ': ' + act.damage);
      }
    }
  }

  /* 3. estimateStatsForCr across all CRs 0, 1/8, 1/4, 1/2, 1..20 */
  var allCrs = [
    '0', '1/8', '1/4', '1/2',
    '1', '2', '3', '4', '5',
    '6', '7', '8', '9', '10',
    '11', '12', '13', '14', '15',
    '16', '17', '18', '19', '20'
  ];
  var prevHp = 0;
  var prevXp = 0;
  for (i = 0; i < allCrs.length; i++) {
    var crKey = allCrs[i];
    var est = mb.estimateStatsForCr(crKey);
    assert.strictEqual(est.cr, crKey, 'CR normalizado igual a ' + crKey);
    assert.strictEqual(est.xp, DND.state.crToXp(crKey), 'XP deve usar stateMod.crToXp para ND ' + crKey);
    assert.ok(est.xp > prevXp, 'XP deve crescer monotonicamente no ND ' + crKey);
    assert.ok(est.hpMax > prevHp, 'hpMax deve crescer monotonicamente no ND ' + crKey);
    assert.ok(est.ac >= 10 && est.ac <= 25, 'AC plausivel no ND ' + crKey);
    assert.ok(est.atkBonus >= 1 && est.atkBonus <= 15, 'atkBonus plausivel no ND ' + crKey);
    assert.ok(est.saveDc >= 10 && est.saveDc <= 22, 'saveDc plausivel no ND ' + crKey);
    var dmgRoll = DND.dice.rollFormula(est.dmgFormula);
    assert.ok(dmgRoll && !dmgRoll.error, 'dmgFormula valida para ND ' + crKey + ': ' + est.dmgFormula);
    prevHp = est.hpMax;
    prevXp = est.xp;
  }

  /* Decimal aliases normalize properly */
  assert.strictEqual(mb.estimateStatsForCr('0.25').cr, '1/4', '0.25 deve normalizar para 1/4');
  assert.strictEqual(mb.estimateStatsForCr('0.5').cr, '1/2', '0.5 deve normalizar para 1/2');
  assert.strictEqual(mb.estimateStatsForCr('0.125').cr, '1/8', '0.125 deve normalizar para 1/8');

  /* 4. First-use seeding and CRUD persistence via localStorage */
  global.localStorage.clear();
  var seeded = mb.getMonsters();
  assert.strictEqual(seeded.length, 6, 'Primeiro uso deve semear os 6 monstros iniciais');
  var rawStored = global.localStorage.getItem('dnd55_custom_monsters_v1');
  assert.ok(rawStored && rawStored.indexOf('Goblin Batedor') !== -1, 'Monstros devem persistir em dnd55_custom_monsters_v1');

  var customMon = {
    id: 'mon_custom_troll',
    name: 'Troll das Cinzas',
    sizeType: 'Grande Gigante',
    cr: '5',
    ac: 15,
    hpMax: 110,
    speed: '9 m',
    abilities: { for: 18, des: 12, con: 20, int: 7, sab: 9, car: 7 },
    traits: 'Regeneracao 10 PV/turno.',
    actions: [{ name: 'Garra', atkBonus: 7, damage: '2d6+4', notes: 'Cortante' }],
    color: '#C2413B'
  };
  seeded.push(customMon);
  var saveOk = mb.saveMonsters(seeded);
  assert.strictEqual(saveOk, true, 'saveMonsters deve retornar true');

  var reloaded = mb.getMonsters();
  assert.strictEqual(reloaded.length, 7, 'Lista recarregada deve conter 7 monstros');
  assert.strictEqual(reloaded[6].name, 'Troll das Cinzas', 'Monstro customizado preservado');
  assert.strictEqual(reloaded[6].cr, '5', 'CR do monstro customizado preservado');

  /* Deleting all monsters persists empty list instead of silently re-seeding */
  mb.saveMonsters([]);
  var afterClear = mb.getMonsters();
  assert.strictEqual(afterClear.length, 0, 'Lista vazia salva explicitamente deve ser respeitada');

  /* Restore starters for remaining tests */
  mb.saveMonsters(mb.STARTER_MONSTERS);

  /* 5. createCombatEntryFromMonster & encounter difficulty integration */
  var dragon = mb.STARTER_MONSTERS[5]; /* Dragao Vermelho Jovem ND 10 */
  var cmbEntry = mb.createCombatEntryFromMonster(dragon);
  assert.ok(cmbEntry && cmbEntry.id, 'createCombatEntryFromMonster deve retornar entrada com id');
  assert.strictEqual(cmbEntry.name, 'Dragão Vermelho Jovem');
  assert.strictEqual(cmbEntry.hp, 178);
  assert.strictEqual(cmbEntry.hpMax, 178);
  assert.strictEqual(cmbEntry.ac, 18);
  assert.strictEqual(cmbEntry.cr, '10', 'Entrada de combate deve incluir cr valido');
  assert.strictEqual(cmbEntry.type, 'npc');
  assert.ok(cmbEntry.init >= 1 && cmbEntry.init <= 20, 'Iniciativa do Dragao (DES 10, mod 0) entre 1 e 20');
  assert.ok(cmbEntry.notes.indexOf('Mordida') !== -1, 'Notas de combate devem resumir acoes');

  var diff = DND.state.calculateEncounterDifficulty([cmbEntry], DND.state.data.characters);
  assert.strictEqual(diff.totalXp, 5900, 'Calculadora 5.5e deve somar 5900 XP para ND 10');

  /* 6. createMapTokenFromMonster & size / collision handling */
  var testMap = DND.state.createDefaultMap({ cols: 12, rows: 10, tokens: [] });
  var goblinTok = mb.createMapTokenFromMonster(mb.STARTER_MONSTERS[0], testMap);
  assert.ok(goblinTok && goblinTok.id, 'Token deve ter id');
  assert.strictEqual(goblinTok.name, 'Goblin Batedor');
  assert.strictEqual(goblinTok.type, 'npc');
  assert.strictEqual(goblinTok.size, 1, 'Goblin Pequeno deve ter size 1');
  assert.strictEqual(goblinTok.color, '#3E8E63', 'Token deve herdar cor do monstro');
  assert.ok(goblinTok.x >= 0 && goblinTok.x < testMap.cols, 'Token x dentro dos limites');
  assert.ok(goblinTok.y >= 0 && goblinTok.y < testMap.rows, 'Token y dentro dos limites');

  /* Placing a second monster should not collide on the exact same cell */
  testMap.tokens.push(goblinTok);
  var dragonTok = mb.createMapTokenFromMonster(dragon, testMap);
  assert.strictEqual(dragonTok.size, 2, 'Dragao Grande deve ter size 2');
  assert.ok(dragonTok.x !== goblinTok.x || dragonTok.y !== goblinTok.y, 'Segundo token nao deve sobrepor o primeiro');
  assert.ok(dragonTok.x <= testMap.cols - 2 && dragonTok.y <= testMap.rows - 2, 'Token Grande nao deve vazar borda');

  var hugeMon = {
    name: 'Tarrasque Filhote',
    sizeType: 'Enorme Monstruosidade',
    cr: '15',
    ac: 18,
    hpMax: 285,
    abilities: { for: 22, des: 10, con: 22, int: 4, sab: 10, car: 8 },
    actions: []
  };
  var hugeTok = mb.createMapTokenFromMonster(hugeMon, testMap);
  assert.strictEqual(hugeTok.size, 3, 'Criatura Enorme deve ter size 3');

  /* 7. DM-only gating for combat and map writes */
  DND.state.data.settings.role = 'dm';
  DND.state.data.combat.entries = [];
  var activeScene = DND.state.getActiveScene();
  activeScene.tokens = [];
  syncSpies.combatPublished = 0;
  syncSpies.mapFullPublished = 0;

  var sentCmb = mb.sendMonsterToCombat(mb.STARTER_MONSTERS[2]);
  assert.ok(sentCmb, 'DM deve enviar monstro ao combate');
  assert.strictEqual(DND.state.data.combat.entries.length, 1);
  assert.strictEqual(DND.state.data.combat.entries[0].cr, '1/2');
  assert.strictEqual(syncSpies.combatPublished, 1, 'publishCombatUpdate deve ser chamado');

  var placedTok = mb.placeMonsterOnMap(mb.STARTER_MONSTERS[3]);
  assert.ok(placedTok, 'DM deve colocar monstro no mapa');
  assert.strictEqual(activeScene.tokens.length, 1);
  assert.strictEqual(activeScene.tokens[0].name, 'Lobo Atroz');
  assert.strictEqual(activeScene.tokens[0].size, 2);
  assert.strictEqual(syncSpies.mapFullPublished, 1, 'publishMapFull deve ser chamado');

  /* Player role blocked from combat and map writes */
  DND.state.data.settings.role = 'player';
  assert.strictEqual(mb.sendMonsterToCombat(mb.STARTER_MONSTERS[0]), null, 'Jogador nao deve enviar ao combate');
  assert.strictEqual(DND.state.data.combat.entries.length, 1, 'Combate inalterado para jogador');
  assert.strictEqual(syncSpies.combatPublished, 1, 'publishCombatUpdate nao deve ser chamado por jogador');

  assert.strictEqual(mb.placeMonsterOnMap(mb.STARTER_MONSTERS[0]), null, 'Jogador nao deve colocar token no mapa');
  assert.strictEqual(activeScene.tokens.length, 1, 'Mapa inalterado para jogador');
  assert.strictEqual(syncSpies.mapFullPublished, 1, 'publishMapFull nao deve ser chamado por jogador');

  /* 8. Modal #extra-modal-root + data-owner="monsters" hygiene */
  DND.state.data.settings.role = 'dm';
  mb.bindEvents();
  mb.open('mon_goblin_batedor');
  assert.strictEqual(modalRootEl.getAttribute('data-owner'), 'monsters', 'open deve definir data-owner="monsters"');
  assert.ok(modalRootEl.innerHTML.indexOf('modal-backdrop') !== -1, 'Deve renderizar modal-backdrop');
  assert.ok(modalRootEl.innerHTML.indexOf('modal-box-wide') !== -1, 'Deve renderizar modal-box-wide');
  assert.ok(modalRootEl.innerHTML.indexOf('Goblin Batedor') !== -1, 'Deve renderizar monstro selecionado');

  /* 9. 1-tap rolls via bindEvents invoke DND.uiDice.quickRoll with valid formulas */
  quickRollCalls = [];
  modalListeners.click({ target: makeButton({ 'data-mb-roll-init': '1' }) });
  modalListeners.click({ target: makeButton({ 'data-mb-roll-ab': 'for' }) });
  modalListeners.click({ target: makeButton({ 'data-mb-roll-atk': '0' }) });
  modalListeners.click({ target: makeButton({ 'data-mb-roll-dmg': '0' }) });

  assert.strictEqual(quickRollCalls.length, 4, '4 rolagens rapidas devem chamar DND.uiDice.quickRoll');
  assert.strictEqual(quickRollCalls[0].formula, '1d20+2', 'Iniciativa do Goblin (DES 14 -> +2)');
  assert.strictEqual(quickRollCalls[1].formula, '1d20-1', 'Teste de FOR do Goblin (FOR 8 -> -1)');
  assert.strictEqual(quickRollCalls[2].formula, '1d20+4', 'Ataque da Cimitarra (+4)');
  assert.strictEqual(quickRollCalls[3].formula, '1d6+2', 'Dano da Cimitarra (1d6+2)');
  for (i = 0; i < quickRollCalls.length; i++) {
    assert.ok(quickRollCalls[i].result && !quickRollCalls[i].result.error, 'Rolagem ' + i + ' sem erro');
  }

  /* 10. Interactive editor: + Novo Monstro, Auto-preencher por ND, Salvar, Duplicar, Excluir */
  var countBefore = mb.getMonsters().length;
  modalListeners.click({ target: makeButton({ 'data-mb-new': '1' }) });
  assert.ok(modalRootEl.innerHTML.indexOf('Auto-preencher por ND') !== -1, 'Modo editor deve mostrar botao Auto-preencher por ND');

  modalListeners.change({
    target: {
      value: '5',
      getAttribute: function (k) { return k === 'data-mb-field' ? 'cr' : null; }
    }
  });
  modalListeners.click({ target: makeButton({ 'data-mb-autofill-cr': '1' }) });
  modalListeners.click({ target: makeButton({ 'data-mb-save': '1' }) });

  var afterNew = mb.getMonsters();
  assert.strictEqual(afterNew.length, countBefore + 1, 'Salvar novo monstro deve adicionar ao bestiario');
  assert.strictEqual(afterNew[0].cr, '5', 'Novo monstro salvo com ND 5');
  assert.strictEqual(afterNew[0].ac, 15, 'Auto-preencher ND 5 deve definir CA 15');
  assert.strictEqual(afterNew[0].hpMax, 110, 'Auto-preencher ND 5 deve definir PV 110');

  modalListeners.click({ target: makeButton({ 'data-mb-duplicate': '1' }) });
  var afterDup = mb.getMonsters();
  assert.strictEqual(afterDup.length, countBefore + 2, 'Duplicar deve adicionar copia');
  assert.ok(afterDup[0].name.indexOf('(Cópia)') !== -1, 'Copia deve conter sufixo (Copia)');

  modalListeners.click({ target: makeButton({ 'data-mb-delete': '1' }) });
  assert.strictEqual(mb.getMonsters().length, countBefore + 1, 'Excluir deve remover monstro selecionado');

  /* Another modal takes ownership: close() MUST NOT clear it */
  modalRootEl.setAttribute('data-owner', 'tables');
  modalRootEl.innerHTML = '<div id="other-modal">Tabelas</div>';
  mb.close();
  assert.strictEqual(modalRootEl.getAttribute('data-owner'), 'tables', 'close nao deve limpar outro owner');
  assert.strictEqual(modalRootEl.innerHTML, '<div id="other-modal">Tabelas</div>', 'HTML de outro modal intacto');

  /* Owned by monsters: close() clears both data-owner and innerHTML */
  mb.open('mon_orc_saqueador');
  assert.strictEqual(modalRootEl.getAttribute('data-owner'), 'monsters');
  mb.close();
  assert.strictEqual(modalRootEl.getAttribute('data-owner'), '', 'close deve limpar data-owner quando owner e monsters');
  assert.strictEqual(modalRootEl.innerHTML, '', 'close deve limpar innerHTML quando owner e monsters');

  console.log('ALL MONSTER BUILDER TESTS PASSED (CR estimator 0..20, 6 PT-BR starters, CRUD persistence, combat CR, map token placement, DM gating, 1-tap dice rolls, modal hygiene).');
}

runTests();
