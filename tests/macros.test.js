/* ==========================================================================
   Testes unitários — Macros de Rolagem Dinâmicos 5.5e (js/ui-macros.js)
   Execução: node tests/macros.test.js
   ========================================================================== */
'use strict';

var assert = require('assert');
var path = require('path');

/* Mock localStorage em memória */
var memStore = {};
global.localStorage = {
  getItem: function (key) {
    return Object.prototype.hasOwnProperty.call(memStore, key) ? memStore[key] : null;
  },
  setItem: function (key, val) {
    memStore[key] = String(val);
  },
  removeItem: function (key) {
    delete memStore[key];
  },
  clear: function () {
    memStore = {};
  }
};

/* Carregar módulos na ordem do navegador */
require(path.resolve(__dirname, '..', 'js', 'utils.js'));
require(path.resolve(__dirname, '..', 'js', 'dice.js'));
require(path.resolve(__dirname, '..', 'js', 'state.js'));
require(path.resolve(__dirname, '..', 'js', 'ui-dice.js'));
require(path.resolve(__dirname, '..', 'js', 'ui-macros.js'));

var DND = global.DND;
var stateMod = DND.state;
var diceMod = DND.dice;
var uiMacros = DND.uiMacros;

var passed = 0;
function test(name, fn) {
  fn();
  passed += 1;
  console.log('  OK - ' + name);
}

console.log('Executando testes de DND.uiMacros...');

test('exporta toda a API pública esperada e 6 STARTER_MACROS 5.5e', function () {
  assert.strictEqual(typeof uiMacros, 'object');
  assert.strictEqual(typeof uiMacros.open, 'function');
  assert.strictEqual(typeof uiMacros.close, 'function');
  assert.strictEqual(typeof uiMacros.bindEvents, 'function');
  assert.strictEqual(typeof uiMacros.getMacros, 'function');
  assert.strictEqual(typeof uiMacros.saveMacros, 'function');
  assert.strictEqual(typeof uiMacros.resolveMacroFormula, 'function');
  assert.strictEqual(typeof uiMacros.executeMacro, 'function');
  assert.ok(Array.isArray(uiMacros.STARTER_MACROS));
  assert.strictEqual(uiMacros.STARTER_MACROS.length, 6);

  assert.strictEqual(uiMacros.STARTER_MACROS[0].name, 'Ataque Corpo-a-Corpo (FOR)');
  assert.strictEqual(uiMacros.STARTER_MACROS[0].formula, '1d20+@for+@prof ; 1d8+@for');
  assert.strictEqual(uiMacros.STARTER_MACROS[1].name, 'Ataque à Distância (DES)');
  assert.strictEqual(uiMacros.STARTER_MACROS[1].formula, '1d20+@des+@prof ; 1d8+@des');
  assert.strictEqual(uiMacros.STARTER_MACROS[2].name, 'Ataque Mágico');
  assert.strictEqual(uiMacros.STARTER_MACROS[2].formula, '1d20+@satk');
  assert.strictEqual(uiMacros.STARTER_MACROS[3].name, 'Poção de Cura');
  assert.strictEqual(uiMacros.STARTER_MACROS[3].formula, '2d4+2');
  assert.strictEqual(uiMacros.STARTER_MACROS[4].name, 'Bola de Fogo');
  assert.strictEqual(uiMacros.STARTER_MACROS[4].formula, '8d6');
  assert.strictEqual(uiMacros.STARTER_MACROS[5].name, 'Bênção / Orientação');
  assert.strictEqual(uiMacros.STARTER_MACROS[5].formula, '1d4');
});

test('resolveMacroFormula substitui todas as variáveis com modificadores positivos', function () {
  var mage = stateMod.createDefaultCharacter({
    id: 'char_mage',
    name: 'Lyra Ventoluna',
    className: 'Maga',
    level: 5, // prof +3
    spellAbility: 'int',
    abilities: { 'for': 16, des: 14, con: 12, 'int': 18, sab: 10, car: 13 }
    // mods: for +3, des +2, con +1, int +4, sab 0, car +1
    // prof +3, lvl 5, dc 8+3+4=15, satk 3+4=7
  });

  assert.strictEqual(uiMacros.resolveMacroFormula('1d20+@for+@prof', mage), '1d20+3+3');
  assert.strictEqual(uiMacros.resolveMacroFormula('1d20+@DES+@PROF', mage), '1d20+2+3');
  assert.strictEqual(uiMacros.resolveMacroFormula('1d10+@con+@lvl', mage), '1d10+1+5');
  assert.strictEqual(uiMacros.resolveMacroFormula('1d20+@int+@sab+@car', mage), '1d20+4+0+1');
  assert.strictEqual(uiMacros.resolveMacroFormula('1d20+@satk', mage), '1d20+7');
  assert.strictEqual(uiMacros.resolveMacroFormula('@dc', mage), '15');

  // Todas as fórmulas resolvidas devem passar no motor DND.dice.rollFormula sem erro
  var r1 = diceMod.rollFormula(uiMacros.resolveMacroFormula('1d20+@for+@prof', mage));
  assert.ok(!r1.error, '1d20+3+3 deve rolar sem erro');
  assert.ok(r1.total >= 7 && r1.total <= 26);

  var r2 = diceMod.rollFormula(uiMacros.resolveMacroFormula('1d20+@satk', mage));
  assert.ok(!r2.error, '1d20+7 deve rolar sem erro');
  assert.ok(r2.total >= 8 && r2.total <= 27);
});

test('resolveMacroFormula limpa sinais duplos com modificadores negativos (FOR 8 -> 1d20-1)', function () {
  var weakChar = stateMod.createDefaultCharacter({
    id: 'char_weak',
    name: 'Pip Frágil',
    className: 'Mago',
    level: 1, // prof +2
    spellAbility: 'int',
    abilities: { 'for': 8, des: 6, con: 9, 'int': 4, sab: 10, car: 7 }
    // mods: for -1, des -2, con -1, int -3, sab 0, car -2
    // satk = 2 + (-3) = -1, dc = 8 + 2 + (-3) = 7
  });

  // Caso principal: FOR 8 -> 1d20+@for vira 1d20-1 e rola perfeitamente
  var f1 = uiMacros.resolveMacroFormula('1d20+@for', weakChar);
  assert.strictEqual(f1, '1d20-1');
  var roll1 = diceMod.rollFormula(f1);
  assert.ok(!roll1.error, '1d20-1 deve passar em DND.dice.rollFormula sem erro');
  assert.ok(roll1.total >= 0 && roll1.total <= 19);

  // Sinais duplos: ++, +-, --, espaços extras
  assert.strictEqual(uiMacros.resolveMacroFormula('1d20 + @for + @prof', weakChar), '1d20-1+2');
  assert.strictEqual(uiMacros.resolveMacroFormula('1d20++@prof', weakChar), '1d20+2');
  assert.strictEqual(uiMacros.resolveMacroFormula('1d20-@for', weakChar), '1d20+1');
  assert.strictEqual(uiMacros.resolveMacroFormula('1d20+@des+@car', weakChar), '1d20-2-2');
  assert.strictEqual(uiMacros.resolveMacroFormula('1d20+@satk', weakChar), '1d20-1');
  assert.strictEqual(uiMacros.resolveMacroFormula('1d8+@for', weakChar), '1d8-1');

  // Todas passam no DND.dice.rollFormula
  var formulas = [
    uiMacros.resolveMacroFormula('1d20 + @for + @prof', weakChar),
    uiMacros.resolveMacroFormula('1d20++@prof', weakChar),
    uiMacros.resolveMacroFormula('1d20-@for', weakChar),
    uiMacros.resolveMacroFormula('1d20+@des+@car', weakChar),
    uiMacros.resolveMacroFormula('1d20+@satk', weakChar),
    uiMacros.resolveMacroFormula('1d8+@for', weakChar)
  ];
  for (var i = 0; i < formulas.length; i++) {
    var r = diceMod.rollFormula(formulas[i]);
    assert.ok(!r.error, 'Fórmula "' + formulas[i] + '" não deve dar erro: ' + r.error);
  }
});

test('resolveMacroFormula lida com multi-passo ";" e personagem nulo ou profOverride', function () {
  var hero = stateMod.createDefaultCharacter({
    id: 'char_hero',
    name: 'Kaelen',
    level: 3,
    profOverride: 4,
    abilities: { 'for': 8, des: 16, con: 14, 'int': 10, sab: 12, car: 8 }
  });

  var resolvedMulti = uiMacros.resolveMacroFormula('1d20+@for+@prof ; 1d8+@for', hero);
  assert.strictEqual(resolvedMulti, '1d20-1+4 ; 1d8-1');

  var resolvedLabeled = uiMacros.resolveMacroFormula('Ataque: 1d20+@des+@prof ; Dano: 1d8+@des', hero);
  assert.strictEqual(resolvedLabeled, 'Ataque: 1d20+3+4 ; Dano: 1d8+3');

  // Personagem nulo usa valores neutros (mod 0, prof 2, lvl 1, dc 10, satk 2)
  assert.strictEqual(uiMacros.resolveMacroFormula('1d20+@for+@prof', null), '1d20+0+2');
  assert.strictEqual(uiMacros.resolveMacroFormula('1d10+@lvl', null), '1d10+1');
  assert.strictEqual(uiMacros.resolveMacroFormula('@dc', null), '10');
});

test('executeMacro executa macros multi-passo ";" (Ataque e Dano) com rótulos e modo corretos', function () {
  stateMod.data.diceLog = [];
  var calls = [];
  var origQuickRoll = DND.uiDice.quickRoll;
  DND.uiDice.quickRoll = function (formula, label, rollerName, mode) {
    calls.push({ formula: formula, label: label, rollerName: rollerName, mode: mode });
    var res = diceMod.rollFormula(formula, { mode: mode, label: label, roller: rollerName });
    stateMod.addDiceRoll(res);
    return res;
  };

  try {
    var fighter = stateMod.createDefaultCharacter({
      id: 'char_f1',
      name: 'Kaelen Forjaforte',
      level: 3, // prof +2
      abilities: { 'for': 16, des: 12, con: 16, 'int': 10, sab: 12, car: 8 }
    });

    var meleeMacro = {
      id: 'm_melee',
      name: 'Machado de Batalha',
      formula: '1d20+@for+@prof ; 1d8+@for',
      mode: 'adv',
      category: 'Ataque'
    };

    var exec = uiMacros.executeMacro(meleeMacro, fighter);
    assert.strictEqual(exec.errors.length, 0);
    assert.strictEqual(exec.results.length, 2);
    assert.strictEqual(calls.length, 2);

    // Passo 1: Ataque com vantagem
    assert.strictEqual(calls[0].formula, '1d20+3+2');
    assert.strictEqual(calls[0].label, 'Machado de Batalha (Ataque)');
    assert.strictEqual(calls[0].rollerName, 'Kaelen Forjaforte');
    assert.strictEqual(calls[0].mode, 'adv');
    assert.strictEqual(exec.results[0].rolls[0].values.length, 2); // 2d20 por vantagem

    // Passo 2: Dano sempre normal
    assert.strictEqual(calls[1].formula, '1d8+3');
    assert.strictEqual(calls[1].label, 'Machado de Batalha (Dano)');
    assert.strictEqual(calls[1].rollerName, 'Kaelen Forjaforte');
    assert.strictEqual(calls[1].mode, 'normal');

    assert.strictEqual(stateMod.data.diceLog.length, 2);

    // Multi-passo com modificador negativo (FOR 8)
    var weak = stateMod.createDefaultCharacter({
      id: 'char_w1',
      name: 'Tobi',
      level: 1,
      abilities: { 'for': 8, des: 10, con: 10, 'int': 10, sab: 10, car: 10 }
    });
    var weakExec = uiMacros.executeMacro({
      id: 'm_weak',
      name: 'Golpe Fraco',
      formula: '1d20+@for+@prof ; 1d6+@for',
      mode: 'normal'
    }, weak);
    assert.strictEqual(weakExec.errors.length, 0);
    assert.strictEqual(weakExec.results.length, 2);
    assert.strictEqual(weakExec.results[0].formula, '1d20-1+2');
    assert.strictEqual(weakExec.results[1].formula, '1d6-1');
  } finally {
    DND.uiDice.quickRoll = origQuickRoll;
  }
});

test('CRUD, persistência em dnd55_macros_v1 e Export/Import JSON', function () {
  global.localStorage.clear();

  // Sem nada salvo -> retorna os 6 STARTER_MACROS clonados
  var initial = uiMacros.getMacros();
  assert.strictEqual(initial.length, 6);
  initial[0].name = 'Mutado em Memória';
  assert.strictEqual(uiMacros.STARTER_MACROS[0].name, 'Ataque Corpo-a-Corpo (FOR)');

  // Adicionar macro
  var added = uiMacros.addMacro({
    name: 'Golpe Divino',
    formula: '1d20+@for+@prof ; 1d8+@for+2d8',
    mode: 'adv',
    category: 'Ataque'
  });
  assert.ok(!added.error && added.macro && added.macro.id);
  var afterAdd = uiMacros.getMacros();
  assert.strictEqual(afterAdd.length, 7);
  assert.ok(global.localStorage.getItem('dnd55_macros_v1').indexOf('Golpe Divino') !== -1);

  // Remover macro
  assert.strictEqual(uiMacros.deleteMacro(added.macro.id), true);
  assert.strictEqual(uiMacros.deleteMacro('id_inexistente'), false);
  assert.strictEqual(uiMacros.getMacros().length, 6);

  // Salvar lista customizada e validar persistência
  var saved = uiMacros.saveMacros([
    { id: 'custom_1', name: 'Teste Custom', formula: '2d6+@for', mode: 'dis', category: 'Custom' },
    { id: 'invalid_empty', name: '', formula: '1d4' }
  ]);
  assert.strictEqual(saved.length, 1);
  assert.strictEqual(uiMacros.getMacros().length, 1);
  assert.strictEqual(uiMacros.getMacros()[0].mode, 'dis');

  // Exportar e importar JSON (merge e replace)
  var exportedStr = uiMacros.exportMacrosJson();
  var parsedExport = JSON.parse(exportedStr);
  assert.strictEqual(parsedExport.kind, 'dnd55_macros');
  assert.strictEqual(parsedExport.macros.length, 1);

  var mergeRes = uiMacros.importMacrosJson(exportedStr, false);
  assert.strictEqual(mergeRes.count, 1);
  assert.strictEqual(uiMacros.getMacros().length, 2);

  var replaceRes = uiMacros.importMacrosJson(JSON.stringify([
    { name: 'Furtivo', formula: '1d20+@des+@prof ; 1d6+@des+2d6', mode: 'normal', category: 'Ataque' }
  ]), true);
  assert.strictEqual(replaceRes.count, 1);
  assert.strictEqual(uiMacros.getMacros().length, 1);
  assert.strictEqual(uiMacros.getMacros()[0].name, 'Furtivo');

  var badImport = uiMacros.importMacrosJson('{json-quebrado', false);
  assert.ok(badImport.error);

  // JSON corrompido no localStorage volta para os 6 padrões
  global.localStorage.setItem('dnd55_macros_v1', '{corrompido');
  assert.strictEqual(uiMacros.getMacros().length, 6);
});

test('open e close respeitam higiene de data-owner="macros" em #extra-modal-root e prévia ao vivo', function () {
  global.localStorage.clear();

  var attrs = { 'data-owner': '' };
  var mockRoot = {
    innerHTML: '',
    getAttribute: function (k) {
      return Object.prototype.hasOwnProperty.call(attrs, k) ? attrs[k] : '';
    },
    setAttribute: function (k, v) {
      attrs[k] = String(v);
    },
    addEventListener: function () {}
  };

  global.document = {
    getElementById: function (id) {
      return id === 'extra-modal-root' ? mockRoot : null;
    }
  };

  try {
    var c1 = stateMod.createDefaultCharacter({
      id: 'char_a',
      name: 'Kaelen',
      level: 3,
      abilities: { 'for': 16, des: 12, con: 14, 'int': 10, sab: 12, car: 8 }
    });
    var c2 = stateMod.createDefaultCharacter({
      id: 'char_b',
      name: 'Lyra',
      className: 'Maga',
      level: 3,
      spellAbility: 'int',
      abilities: { 'for': 8, des: 14, con: 14, 'int': 17, sab: 12, car: 10 }
    });
    stateMod.data.characters = [c1, c2];
    stateMod.data.settings.activeTab = 'char_b';

    // open() deve selecionar o personagem da aba ativa (char_b / Lyra) e exibir prévia resolvida (FOR 8 -> 1d20-1+2 ; 1d8-1)
    uiMacros.open();
    assert.strictEqual(mockRoot.getAttribute('data-owner'), 'macros');
    assert.ok(mockRoot.innerHTML.indexOf('Macros de Rolagem 5.5e') !== -1);
    assert.ok(mockRoot.innerHTML.indexOf('1d20-1+2 ; 1d8-1') !== -1, 'Prévia ao vivo deve mostrar fórmula resolvida de Lyra');
    assert.ok(mockRoot.innerHTML.indexOf('1d20+5') !== -1, 'Prévia ao vivo deve mostrar @satk (+5) de Lyra');

    // Se outro modal assumir #extra-modal-root, close() de macros NÃO pode apagá-lo
    mockRoot.setAttribute('data-owner', 'reference');
    mockRoot.innerHTML = '<div id="other">Outro Modal</div>';
    uiMacros.close();
    assert.strictEqual(mockRoot.getAttribute('data-owner'), 'reference');
    assert.strictEqual(mockRoot.innerHTML, '<div id="other">Outro Modal</div>');

    // Quando macros é o dono, close() limpa #extra-modal-root e data-owner
    uiMacros.open('char_a');
    assert.strictEqual(mockRoot.getAttribute('data-owner'), 'macros');
    assert.ok(mockRoot.innerHTML.indexOf('1d20+3+2 ; 1d8+3') !== -1, 'Prévia ao vivo deve mostrar fórmula resolvida de Kaelen');
    uiMacros.close();
    assert.strictEqual(mockRoot.getAttribute('data-owner'), '');
    assert.strictEqual(mockRoot.innerHTML, '');
  } finally {
    delete global.document;
  }
});

console.log('Todos os ' + passed + ' testes passaram!');
