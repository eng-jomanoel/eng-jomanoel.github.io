/* ==========================================================================
   Testes unitários — Condições & Exaustão 5.5e (js/ui-conditions.js)
   Execução: node tests/conditions.test.js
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
require(path.resolve(__dirname, '..', 'js', 'ui-conditions.js'));

var DND = global.DND;
var stateMod = DND.state;
var uiCond = DND.uiConditions;

function createMockElement(id, tagName) {
  var attrs = {};
  var listeners = {};
  return {
    id: id || '',
    tagName: (tagName || 'DIV').toUpperCase(),
    innerHTML: '',
    value: '',
    parentNode: null,
    getAttribute: function (name) {
      return Object.prototype.hasOwnProperty.call(attrs, name) ? attrs[name] : null;
    },
    setAttribute: function (name, val) {
      attrs[name] = String(val);
    },
    addEventListener: function (type, fn) {
      if (!listeners[type]) listeners[type] = [];
      listeners[type].push(fn);
    },
    dispatch: function (type, ev) {
      var list = listeners[type] || [];
      for (var i = 0; i < list.length; i++) {
        list[i](ev);
      }
    }
  };
}

var passed = 0;
function test(name, fn) {
  fn();
  passed += 1;
  console.log('  OK - ' + name);
}

console.log('Executando testes de DND.uiConditions...');

test('exporta toda a API pública esperada', function () {
  assert.strictEqual(typeof uiCond.open, 'function');
  assert.strictEqual(typeof uiCond.close, 'function');
  assert.strictEqual(typeof uiCond.bindEvents, 'function');
  assert.strictEqual(typeof uiCond.CONDITIONS_RULES_55E, 'object');
  assert.strictEqual(typeof uiCond.getActiveConditionSummary, 'function');
  assert.strictEqual(typeof uiCond.toggleConditionOnCharacter, 'function');
});

test('CONDITIONS_RULES_55E cobre todas as 14 condições de stateMod.CONDITIONS_55E com schema completo', function () {
  var list = stateMod.CONDITIONS_55E;
  assert.strictEqual(list.length, 14);

  var validSeverity = { high: true, med: true, buff: true };
  for (var i = 0; i < list.length; i++) {
    var condName = list[i];
    var rule = uiCond.CONDITIONS_RULES_55E[condName];
    assert.ok(rule, 'Falta regra para condição: ' + condName);
    assert.strictEqual(rule.name, condName);
    assert.strictEqual(typeof rule.icon, 'string');
    assert.ok(rule.icon.length > 0, 'Icone vazio em: ' + condName);
    assert.ok(validSeverity[rule.severity], 'Severidade inválida em ' + condName + ': ' + rule.severity);
    assert.ok(Array.isArray(rule.bullets) && rule.bullets.length >= 1, 'Bullets ausentes em: ' + condName);
    assert.strictEqual(typeof rule.d20Penalty, 'number');
    assert.strictEqual(typeof rule.attackDisadv, 'boolean');
    assert.strictEqual(typeof rule.incomingAdv, 'boolean');
    assert.strictEqual(typeof rule.speedZero, 'boolean');
    assert.strictEqual(typeof rule.autoFailStrDex, 'boolean');
  }

  // Checagens mecânicas específicas da 5.5e (2024)
  assert.strictEqual(uiCond.CONDITIONS_RULES_55E['Agarrado'].speedZero, true);
  assert.strictEqual(uiCond.CONDITIONS_RULES_55E['Impedido'].speedZero, true);
  assert.strictEqual(uiCond.CONDITIONS_RULES_55E['Atordoado'].speedZero, false);
  assert.strictEqual(uiCond.CONDITIONS_RULES_55E['Atordoado'].autoFailStrDex, true);
  assert.strictEqual(uiCond.CONDITIONS_RULES_55E['Paralisado'].speedZero, true);
  assert.strictEqual(uiCond.CONDITIONS_RULES_55E['Paralisado'].autoFailStrDex, true);
  assert.strictEqual(uiCond.CONDITIONS_RULES_55E['Inconsciente'].incomingAdv, true);
  assert.strictEqual(uiCond.CONDITIONS_RULES_55E['Cego'].attackDisadv, true);
  assert.strictEqual(uiCond.CONDITIONS_RULES_55E['Envenenado'].attackDisadv, true);
  assert.strictEqual(uiCond.CONDITIONS_RULES_55E['Invisível'].severity, 'buff');
});

test('getActiveConditionSummary trata personagem sem condições ou nulo sem retornar -0', function () {
  var emptySummary = uiCond.getActiveConditionSummary(null);
  assert.strictEqual(emptySummary.count, 0);
  assert.strictEqual(emptySummary.exhaustion, 0);
  assert.strictEqual(Object.is(emptySummary.d20Penalty, 0), true);
  assert.strictEqual(Object.is(emptySummary.speedPenaltyMeters, 0), true);
  assert.deepStrictEqual(emptySummary.alerts, []);
  assert.deepStrictEqual(emptySummary.activeDetails, []);

  var cleanChar = stateMod.createDefaultCharacter({ name: 'Limpo', conditions: [], exhaustion: 0 });
  var cleanSummary = uiCond.getActiveConditionSummary(cleanChar);
  assert.strictEqual(cleanSummary.count, 0);
  assert.strictEqual(cleanSummary.alerts.length, 0);
});

test('getActiveConditionSummary calcula penalidades de Exaustão 5.5e (-2/nível d20, -1,5m/nível, morte no 6)', function () {
  var ch1 = stateMod.createDefaultCharacter({ name: 'Exausto 1', exhaustion: 1 });
  var s1 = uiCond.getActiveConditionSummary(ch1);
  assert.strictEqual(s1.exhaustion, 1);
  assert.strictEqual(s1.d20Penalty, -2);
  assert.strictEqual(s1.speedPenaltyMeters, -1.5);
  assert.ok(s1.alerts.some(function (a) {
    return a.indexOf('Exaustão Nível 1') !== -1 && a.indexOf('-2 em d20') !== -1 && a.indexOf('-1,5 m') !== -1;
  }));

  var ch3 = stateMod.createDefaultCharacter({ name: 'Exausto 3', exhaustion: 3 });
  var s3 = uiCond.getActiveConditionSummary(ch3);
  assert.strictEqual(s3.exhaustion, 3);
  assert.strictEqual(s3.d20Penalty, -6);
  assert.strictEqual(s3.speedPenaltyMeters, -4.5);
  assert.ok(s3.alerts.some(function (a) {
    return a.indexOf('Exaustão Nível 3') !== -1 && a.indexOf('-6 em d20') !== -1 && a.indexOf('-4,5 m') !== -1;
  }));

  var chDead = stateMod.createDefaultCharacter({ name: 'Exausto 8', exhaustion: 8 });
  var sDead = uiCond.getActiveConditionSummary(chDead);
  assert.strictEqual(sDead.exhaustion, 6);
  assert.strictEqual(sDead.d20Penalty, -12);
  assert.strictEqual(sDead.speedPenaltyMeters, -9);
  assert.ok(sDead.alerts.some(function (a) {
    return a.indexOf('Exaustão Nível 6') !== -1 && a.indexOf('MORTE') !== -1;
  }));
});

test('getActiveConditionSummary agrega alertas de múltiplas condições e condições customizadas', function () {
  var ch = stateMod.createDefaultCharacter({
    name: 'Herói Debilitado',
    exhaustion: 2,
    conditions: ['Paralisado', 'Envenenado', 'Paralisado', 'Invisível', 'Marcado (Custom)']
  });
  var sum = uiCond.getActiveConditionSummary(ch);
  assert.strictEqual(sum.count, 4); // duplicata removida
  assert.strictEqual(sum.exhaustion, 2);
  assert.strictEqual(sum.d20Penalty, -4);
  assert.strictEqual(sum.speedPenaltyMeters, -3);
  assert.strictEqual(sum.activeDetails.length, 4);

  var joined = sum.alerts.join(' | ');
  assert.ok(joined.indexOf('Exaustão Nível 2: -4 em d20, -3 m deslocamento') !== -1);
  assert.ok(joined.indexOf('Velocidade = 0') !== -1);
  assert.ok(joined.indexOf('Ataques com Desvantagem') !== -1);
  assert.ok(joined.indexOf('Inimigos têm Vantagem') !== -1);
  assert.ok(joined.indexOf('Falha automática em salvaguardas de FOR e DES') !== -1);
  assert.ok(joined.indexOf('Críticos automáticos') !== -1);
  assert.ok(joined.indexOf('Invisível (Buff)') !== -1);
});

test('toggleConditionOnCharacter adiciona/remove condição, atualiza updatedAt, salva, sincroniza e espelha no combate', function () {
  global.localStorage.clear();
  var pc = stateMod.createDefaultCharacter({
    id: 'pc_cond_1',
    name: 'Kaelen',
    conditions: [],
    updatedAt: 100
  });
  var npc = {
    id: 'cmb_npc_1',
    name: 'Goblin',
    type: 'npc',
    charId: '',
    conditions: ['Caído']
  };
  var pcCombat = {
    id: 'cmb_pc_1',
    name: 'Kaelen',
    type: 'pc',
    charId: 'pc_cond_1',
    conditions: []
  };

  stateMod.data.characters = [pc];
  stateMod.data.combat = { round: 1, activeIndex: 0, entries: [pcCombat, npc], timers: [] };

  var syncCalls = [];
  var combatSyncCount = 0;
  var origSync = DND.sync;
  DND.sync = {
    publishCharacterUpdate: function (id, immediate) {
      syncCalls.push({ id: id, immediate: immediate });
    },
    syncCombat: function () {
      combatSyncCount += 1;
    }
  };

  try {
    // Ativar 'Envenenado'
    var resAdd = uiCond.toggleConditionOnCharacter('pc_cond_1', 'Envenenado');
    assert.ok(resAdd);
    assert.strictEqual(resAdd.active, true);
    assert.strictEqual(resAdd.combatMirrored, true);
    assert.deepStrictEqual(pc.conditions, ['Envenenado']);
    assert.deepStrictEqual(pcCombat.conditions, ['Envenenado']);
    assert.deepStrictEqual(npc.conditions, ['Caído']);
    assert.ok(pc.updatedAt > 100);
    assert.strictEqual(syncCalls.length, 1);
    assert.strictEqual(syncCalls[0].id, 'pc_cond_1');
    assert.strictEqual(syncCalls[0].immediate, true);
    assert.strictEqual(combatSyncCount, 1);

    // Verifica persistência em localStorage
    var savedRaw = global.localStorage.getItem('dnd55_mesa_state_v1');
    assert.ok(savedRaw && savedRaw.indexOf('Envenenado') !== -1);

    // Remover 'Envenenado'
    var resRem = uiCond.toggleConditionOnCharacter('pc_cond_1', 'Envenenado');
    assert.ok(resRem);
    assert.strictEqual(resRem.active, false);
    assert.deepStrictEqual(pc.conditions, []);
    assert.deepStrictEqual(pcCombat.conditions, []);
    assert.strictEqual(syncCalls.length, 2);
    assert.strictEqual(combatSyncCount, 2);

    // Fallback para publishCombatUpdate quando syncCombat não existe
    var pubCombatCount = 0;
    DND.sync = {
      publishCharacterUpdate: function () {},
      publishCombatUpdate: function () { pubCombatCount += 1; }
    };
    uiCond.toggleConditionOnCharacter('pc_cond_1', 'Cego');
    assert.strictEqual(pubCombatCount, 1);
    assert.deepStrictEqual(pcCombat.conditions, ['Cego']);

    // Entradas inválidas retornam null com segurança
    assert.strictEqual(uiCond.toggleConditionOnCharacter('inexistente', 'Cego'), null);
    assert.strictEqual(uiCond.toggleConditionOnCharacter('pc_cond_1', '   '), null);
  } finally {
    DND.sync = origSync;
  }
});

test('modal respeita higiene de #extra-modal-root e data-owner="conditions" e escapa XSS', function () {
  var modalRoot = createMockElement('extra-modal-root', 'DIV');
  var cardsContainer = createMockElement('cond-cards-container', 'DIV');
  var origDoc = global.document;

  global.document = {
    activeElement: null,
    getElementById: function (id) {
      if (id === 'extra-modal-root') return modalRoot;
      if (id === 'cond-cards-container') return cardsContainer;
      return null;
    }
  };

  try {
    var xssChar = stateMod.createDefaultCharacter({
      id: 'pc_xss',
      name: '<b>Invasor</b><img src=x onerror=alert(1)>',
      className: 'Ladino <script>bad()</script>',
      conditions: ['Caído', '<svg onload=evil()>'],
      exhaustion: 2
    });
    stateMod.data.characters = [xssChar];
    stateMod.data.settings.activeTab = 'pc_xss';

    uiCond.bindEvents();
    uiCond.open();

    assert.strictEqual(modalRoot.getAttribute('data-owner'), 'conditions');
    assert.ok(modalRoot.innerHTML.indexOf('Condições &amp; Exaustão 5.5e') !== -1);
    assert.ok(modalRoot.innerHTML.indexOf('Exaustão Nível 2: -4 em d20, -3 m deslocamento') !== -1);
    assert.ok(modalRoot.innerHTML.indexOf('data-cond-toggle="Paralisado"') !== -1);
    assert.ok(modalRoot.innerHTML.indexOf('data-cond-exh-delta="1"') !== -1);

    // Verifica que XSS foi escapado
    assert.strictEqual(modalRoot.innerHTML.indexOf('<script>bad()</script>'), -1);
    assert.strictEqual(modalRoot.innerHTML.indexOf('<img src=x onerror=alert(1)>'), -1);
    assert.strictEqual(modalRoot.innerHTML.indexOf('<svg onload=evil()>'), -1);
    assert.ok(modalRoot.innerHTML.indexOf('&lt;b&gt;Invasor&lt;/b&gt;') !== -1);

    // Simula clique em botão +1 Exaustão via delegated event
    var exhBtn = createMockElement('', 'BUTTON');
    exhBtn.setAttribute('data-cond-exh-delta', '1');
    exhBtn.parentNode = modalRoot;
    modalRoot.dispatch('click', { target: exhBtn });
    assert.strictEqual(xssChar.exhaustion, 3);
    assert.ok(modalRoot.innerHTML.indexOf('Exaustão Nível 3: -6 em d20, -4,5 m deslocamento') !== -1);

    // Simula busca via input (atualiza apenas cardsContainer)
    var searchInp = createMockElement('cond-search-input', 'INPUT');
    searchInp.value = 'paralisado';
    modalRoot.dispatch('input', { target: searchInp });
    assert.ok(cardsContainer.innerHTML.indexOf('Paralisado') !== -1);
    assert.strictEqual(cardsContainer.innerHTML.indexOf('data-cond-toggle="Surdo"'), -1);

    // Higiene: outro modal assume o #extra-modal-root; close() de conditions NÃO pode limpar!
    modalRoot.setAttribute('data-owner', 'levelup');
    modalRoot.innerHTML = '<div id="other-modal">Outro Modal</div>';
    uiCond.close();
    assert.strictEqual(modalRoot.getAttribute('data-owner'), 'levelup');
    assert.strictEqual(modalRoot.innerHTML, '<div id="other-modal">Outro Modal</div>');

    // Quando data-owner é 'conditions', close() limpa corretamente
    uiCond.open('pc_xss');
    assert.strictEqual(modalRoot.getAttribute('data-owner'), 'conditions');
    uiCond.close();
    assert.strictEqual(modalRoot.getAttribute('data-owner'), '');
    assert.strictEqual(modalRoot.innerHTML, '');
  } finally {
    global.document = origDoc;
  }
});

console.log('Todos os ' + passed + ' testes de DND.uiConditions passaram com sucesso!');
