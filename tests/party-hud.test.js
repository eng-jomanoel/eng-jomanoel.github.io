/* ==========================================================================
   Testes unitários — Grupo & Viagem 5.5e (js/ui-party-hud.js)
   Execução: node tests/party-hud.test.js
   ========================================================================== */
'use strict';

var assert = require('assert');
var path = require('path');

// Mock simples de localStorage em memória para testar persistência no Node
var memStorage = {};
global.localStorage = {
  getItem: function (key) {
    return Object.prototype.hasOwnProperty.call(memStorage, key) ? memStorage[key] : null;
  },
  setItem: function (key, val) {
    memStorage[key] = String(val);
  },
  removeItem: function (key) {
    delete memStorage[key];
  },
  clear: function () {
    memStorage = {};
  }
};

require(path.resolve(__dirname, '..', 'js', 'utils.js'));
require(path.resolve(__dirname, '..', 'js', 'state.js'));
require(path.resolve(__dirname, '..', 'js', 'ui-party-hud.js'));

var DND = global.DND;
var stateMod = DND.state;
var partyHud = DND.uiPartyHud;

function totalCopper(coins) {
  return (coins.pl || 0) * 1000 +
    (coins.po || 0) * 100 +
    (coins.pe || 0) * 50 +
    (coins.pp || 0) * 10 +
    (coins.pc || 0);
}

var passed = 0;
function test(name, fn) {
  fn();
  passed += 1;
  console.log('  OK - ' + name);
}

console.log('Executando testes de DND.uiPartyHud...');

test('exporta toda a API pública esperada', function () {
  assert.strictEqual(typeof partyHud.open, 'function');
  assert.strictEqual(typeof partyHud.close, 'function');
  assert.strictEqual(typeof partyHud.bindEvents, 'function');
  assert.strictEqual(typeof partyHud.getPartySummary, 'function');
  assert.strictEqual(typeof partyHud.splitCoinsAmongParty, 'function');
  assert.strictEqual(typeof partyHud.getTravelState, 'function');
  assert.strictEqual(typeof partyHud.saveTravelState, 'function');
});

test('getPartySummary calcula passivas, capacidade de carga 5.5e, itens, idiomas e destaques', function () {
  var warrior = stateMod.createDefaultCharacter({
    id: 'pc_1',
    name: 'Kaelen',
    className: 'Guerreiro',
    level: 5, // prof +3
    hp: 42,
    hpMax: 44,
    ac: 18,
    speed: '9 m',
    heroicInspiration: true,
    abilities: { 'for': 16, des: 12, con: 16, 'int': 10, sab: 14, car: 8 },
    inventory: [
      { id: 'i1', name: 'Cota de Malha', qty: 1 },
      { id: 'i2', name: 'Poção de Cura', qty: 3 }
    ],
    languages: 'Comum, Anão'
  });
  warrior.skills.percepcao = 1; // SAB +2 + prof +3 = +5 -> Passiva 15
  warrior.skills.intuicao = 1;  // SAB +2 + prof +3 = +5 -> Passiva 15

  var wizard = stateMod.createDefaultCharacter({
    id: 'pc_2',
    name: 'Lyra',
    className: 'Maga',
    level: 5, // prof +3
    hp: 28,
    hpMax: 30,
    ac: 14,
    speed: '9 m',
    heroicInspiration: false,
    abilities: { 'for': 15, des: 14, con: 14, 'int': 18, sab: 12, car: 10 },
    inventory: [
      { id: 'i3', name: 'Grimório', qty: 1 }
    ],
    languages: 'comum, Élfico, Dracônico'
  });
  wizard.skills.investigacao = 2; // INT +4 + expertise +6 = +10 -> Passiva 20
  wizard.skills.percepcao = 0;    // SAB +1 -> Passiva 11
  wizard.skills.intuicao = 0;     // SAB +1 -> Passiva 11

  var rogue = stateMod.createDefaultCharacter({
    id: 'pc_3',
    name: 'Vex',
    className: 'Ladina',
    level: 5, // prof +3
    hp: 30,
    hpMax: 35,
    ac: 16,
    speed: '9 m',
    exhaustion: 1, // 5.5e: -2 em testes d20
    abilities: { 'for': 8, des: 18, con: 12, 'int': 12, sab: 14, car: 14 },
    inventory: [],
    languages: 'Comum, Gíria de Ladrões'
  });
  rogue.skills.percepcao = 2; // SAB +2 + expertise +6 - exh 2 = +6 -> Passiva 16

  var summary = partyHud.getPartySummary([warrior, wizard, rogue]);

  assert.strictEqual(summary.members.length, 3);
  assert.strictEqual(summary.totalHp, 100);
  assert.strictEqual(summary.totalHpMax, 109);

  // Kaelen
  assert.strictEqual(summary.members[0].passivePerception, 15);
  assert.strictEqual(summary.members[0].passiveInvestigation, 10);
  assert.strictEqual(summary.members[0].passiveInsight, 15);
  assert.strictEqual(summary.members[0].carryCapacityKg, 120); // 16 * 7.5
  assert.strictEqual(summary.members[0].itemCount, 4); // 1 + 3
  assert.strictEqual(summary.members[0].heroicInspiration, true);
  assert.strictEqual(summary.members[0].isTopPerception, false);
  assert.strictEqual(summary.members[0].isTopInsight, true);

  // Lyra (FOR 15 -> 112.5 kg)
  assert.strictEqual(summary.members[1].passivePerception, 11);
  assert.strictEqual(summary.members[1].passiveInvestigation, 20);
  assert.strictEqual(summary.members[1].passiveInsight, 11);
  assert.strictEqual(summary.members[1].carryCapacityKg, 112.5); // 15 * 7.5
  assert.strictEqual(summary.members[1].itemCount, 1);
  assert.strictEqual(summary.members[1].isTopInvestigation, true);

  // Vex (com Exaustão 1 -> -2)
  assert.strictEqual(summary.members[2].passivePerception, 16);
  assert.strictEqual(summary.members[2].carryCapacityKg, 60); // 8 * 7.5
  assert.strictEqual(summary.members[2].itemCount, 0);
  assert.strictEqual(summary.members[2].isTopPerception, true);

  // Maiores passivas e idiomas únicos (sem duplicar "Comum"/"comum")
  assert.deepStrictEqual(summary.highestPassives, {
    perception: 16,
    investigation: 20,
    insight: 15
  });
  assert.deepStrictEqual(summary.languages, ['Comum', 'Anão', 'Élfico', 'Dracônico', 'Gíria de Ladrões']);
  assert.strictEqual(summary.totalCarryCapacityKg, 292.5);
});

test('getPartySummary lida com grupo vazio', function () {
  var empty = partyHud.getPartySummary([]);
  assert.deepStrictEqual(empty.members, []);
  assert.deepStrictEqual(empty.languages, []);
  assert.deepStrictEqual(empty.highestPassives, {
    perception: null,
    investigation: null,
    insight: null
  });
  assert.strictEqual(empty.totalCarryCapacityKg, 0);
});

test('splitCoinsAmongParty divide valores exatos sem sobra', function () {
  var res = partyHud.splitCoinsAmongParty({ pl: 4, po: 20, pe: 2, pp: 10, pc: 8 }, 2);
  assert.deepStrictEqual(res.perChar, { pl: 2, po: 10, pe: 1, pp: 5, pc: 4 });
  assert.deepStrictEqual(res.remainder, { pl: 0, po: 0, pe: 0, pp: 0, pc: 0 });
});

test('splitCoinsAmongParty converte sobras para baixo (10 PO / 4 = 2 PO + 5 PP)', function () {
  var res = partyHud.splitCoinsAmongParty({ pl: 0, po: 10, pe: 0, pp: 0, pc: 0 }, 4);
  assert.deepStrictEqual(res.perChar, { pl: 0, po: 2, pe: 0, pp: 5, pc: 0 });
  assert.deepStrictEqual(res.remainder, { pl: 0, po: 0, pe: 0, pp: 0, pc: 0 });

  var resPl = partyHud.splitCoinsAmongParty({ pl: 1, po: 0, pe: 0, pp: 0, pc: 0 }, 2);
  assert.deepStrictEqual(resPl.perChar, { pl: 0, po: 5, pe: 0, pp: 0, pc: 0 });
  assert.deepStrictEqual(resPl.remainder, { pl: 0, po: 0, pe: 0, pp: 0, pc: 0 });

  var resPe = partyHud.splitCoinsAmongParty({ pl: 0, po: 0, pe: 3, pp: 0, pc: 0 }, 2);
  assert.deepStrictEqual(resPe.perChar, { pl: 0, po: 0, pe: 1, pp: 2, pc: 5 });
  assert.deepStrictEqual(resPe.remainder, { pl: 0, po: 0, pe: 0, pp: 0, pc: 0 });
});

test('splitCoinsAmongParty calcula sobra indivisível preservando valor total em PC', function () {
  var input = { pl: 0, po: 1, pe: 0, pp: 0, pc: 0 };
  var res = partyHud.splitCoinsAmongParty(input, 3);
  assert.deepStrictEqual(res.perChar, { pl: 0, po: 0, pe: 0, pp: 3, pc: 3 });
  assert.deepStrictEqual(res.remainder, { pl: 0, po: 0, pe: 0, pp: 0, pc: 1 });
  assert.strictEqual(totalCopper(res.perChar) * 3 + totalCopper(res.remainder), totalCopper(input));

  var mixed = { pl: 1, po: 5, pe: 1, pp: 3, pc: 7 };
  var resMixed = partyHud.splitCoinsAmongParty(mixed, 4);
  assert.strictEqual(totalCopper(resMixed.perChar) * 4 + totalCopper(resMixed.remainder), totalCopper(mixed));
  assert.ok(resMixed.remainder.pc >= 0 && resMixed.remainder.pc < 4);
});

test('splitCoinsAmongParty com count <= 0 devolve tudo em remainder', function () {
  var res = partyHud.splitCoinsAmongParty({ pl: 1, po: 5, pe: 0, pp: 2, pc: 3 }, 0);
  assert.deepStrictEqual(res.perChar, { pl: 0, po: 0, pe: 0, pp: 0, pc: 0 });
  assert.deepStrictEqual(res.remainder, { pl: 1, po: 5, pe: 0, pp: 2, pc: 3 });
});

test('getTravelState retorna padrões seguros e saveTravelState persiste em dnd55_party_travel_v1', function () {
  global.localStorage.clear();

  var def = partyHud.getTravelState();
  assert.deepStrictEqual(def, {
    pace: 'normal',
    lightSource: 'torch',
    marchingOrder: {},
    watchShifts: ['', '', '', '']
  });

  var saved = partyHud.saveTravelState({
    pace: 'fast',
    lightSource: 'darkvision',
    marchingOrder: { pc_1: 'vanguard', pc_2: 'rearguard', pc_3: 'invalid_pos' },
    watchShifts: ['pc_1', 'pc_2', '', 'pc_3']
  });

  assert.strictEqual(saved.pace, 'fast');
  assert.strictEqual(saved.lightSource, 'darkvision');
  assert.deepStrictEqual(saved.marchingOrder, {
    pc_1: 'vanguard',
    pc_2: 'rearguard',
    pc_3: 'center'
  });
  assert.deepStrictEqual(saved.watchShifts, ['pc_1', 'pc_2', '', 'pc_3']);

  var reloaded = partyHud.getTravelState();
  assert.deepStrictEqual(reloaded, saved);
  assert.ok(global.localStorage.getItem('dnd55_party_travel_v1'));

  // JSON corrompido volta para padrões
  global.localStorage.setItem('dnd55_party_travel_v1', '{json-invalido');
  var fallback = partyHud.getTravelState();
  assert.deepStrictEqual(fallback, def);
});

test('open e close respeitam data-owner="partyhud" em #extra-modal-root', function () {
  var attrs = {};
  var mockRoot = {
    innerHTML: '',
    getAttribute: function (k) { return attrs[k] || ''; },
    setAttribute: function (k, v) { attrs[k] = String(v); }
  };
  global.document = {
    getElementById: function (id) {
      return id === 'extra-modal-root' ? mockRoot : null;
    }
  };

  stateMod.data.characters = [
    stateMod.createDefaultCharacter({ id: 'c_test', name: 'Teste', abilities: { 'for': 14, des: 10, con: 10, 'int': 10, sab: 12, car: 10 } })
  ];

  partyHud.open('summary');
  assert.strictEqual(mockRoot.getAttribute('data-owner'), 'partyhud');
  assert.ok(mockRoot.innerHTML.indexOf('Grupo &amp; Viagem 5.5e') !== -1);

  // Outro modal assume #extra-modal-root; close() de partyhud não deve apagar conteúdo alheio
  mockRoot.setAttribute('data-owner', 'reference');
  mockRoot.innerHTML = '<div>Outro modal</div>';
  partyHud.close();
  assert.strictEqual(mockRoot.getAttribute('data-owner'), 'reference');
  assert.strictEqual(mockRoot.innerHTML, '<div>Outro modal</div>');

  // Quando partyhud é o dono, close() limpa o root
  partyHud.open('coins');
  assert.strictEqual(mockRoot.getAttribute('data-owner'), 'partyhud');
  partyHud.close();
  assert.strictEqual(mockRoot.getAttribute('data-owner'), '');
  assert.strictEqual(mockRoot.innerHTML, '');

  delete global.document;
});

console.log('Todos os ' + passed + ' testes passaram!');
