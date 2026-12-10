'use strict';

var assert = require('assert');
var fs = require('fs');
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

/* Minimal DOM mock with event listeners for modal hygiene and interactions */
var modalRootAttrs = { 'data-owner': '' };
var modalListeners = {};
var docListeners = {};

var modalRootEl = {
  innerHTML: '',
  getAttribute: function (k) {
    return Object.prototype.hasOwnProperty.call(modalRootAttrs, k) ? modalRootAttrs[k] : null;
  },
  setAttribute: function (k, v) {
    modalRootAttrs[k] = String(v);
  },
  addEventListener: function (evt, fn) {
    if (!modalListeners[evt]) modalListeners[evt] = [];
    modalListeners[evt].push(fn);
  },
  dispatch: function (evt, evObj) {
    var list = modalListeners[evt] || [];
    for (var i = 0; i < list.length; i++) {
      list[i](evObj);
    }
  }
};

global.document = {
  getElementById: function (id) {
    if (id === 'extra-modal-root') return modalRootEl;
    return null;
  },
  addEventListener: function (evt, fn) {
    if (!docListeners[evt]) docListeners[evt] = [];
    docListeners[evt].push(fn);
  }
};

/* Load core modules in exact browser order */
require(path.join(__dirname, '..', 'js', 'utils.js'));
require(path.join(__dirname, '..', 'js', 'dice.js'));
require(path.join(__dirname, '..', 'js', 'state.js'));

var DND = global.DND;
DND.state.load();

/* Spies for sync and uiDice */
var syncCalls = [];
DND.sync = {
  publishCharacterUpdate: function (charId, immediate) {
    syncCalls.push({ charId: charId, immediate: immediate });
  }
};

var quickRollCalls = [];
DND.uiDice = {
  quickRoll: function (formula, label, rollerName) {
    var rollRes = DND.dice.rollFormula(formula, { label: label, roller: rollerName });
    quickRollCalls.push({
      formula: formula,
      label: label,
      rollerName: rollerName,
      result: rollRes
    });
    return rollRes;
  }
};

require(path.join(__dirname, '..', 'js', 'ui-spellbook.js'));

var sb = DND.uiSpellbook;

function makeMockElement(tagName, attrs, value) {
  var attrMap = attrs || {};
  return {
    tagName: tagName,
    id: attrMap.id || '',
    value: value !== undefined ? value : '',
    parentNode: modalRootEl,
    getAttribute: function (k) {
      return Object.prototype.hasOwnProperty.call(attrMap, k) ? attrMap[k] : null;
    }
  };
}

function findSpell(id) {
  for (var i = 0; i < sb.SPELLS_55E.length; i++) {
    if (sb.SPELLS_55E[i].id === id) return sb.SPELLS_55E[i];
  }
  return null;
}

function runTests() {
  /* 1. API contract */
  assert.strictEqual(typeof sb, 'object', 'DND.uiSpellbook deve existir');
  assert.strictEqual(typeof sb.open, 'function', 'open deve ser funcao');
  assert.strictEqual(typeof sb.close, 'function', 'close deve ser funcao');
  assert.strictEqual(typeof sb.bindEvents, 'function', 'bindEvents deve ser funcao');
  assert.ok(Array.isArray(sb.SPELLS_55E), 'SPELLS_55E deve ser array');
  assert.strictEqual(typeof sb.filterSpells, 'function', 'filterSpells deve ser funcao');
  assert.strictEqual(typeof sb.computeUpcastFormula, 'function', 'computeUpcastFormula deve ser funcao');
  assert.strictEqual(typeof sb.addSpellToCharacter, 'function', 'addSpellToCharacter deve ser funcao');

  /* 2. Curated 36+ spells schema, circles 0..5, staples, and dice formula validity */
  assert.ok(sb.SPELLS_55E.length >= 36, 'SPELLS_55E deve ter ao menos 36 magias (atual: ' + sb.SPELLS_55E.length + ')');

  var validRollKinds = { damage: true, heal: true, utility: true };
  var validSaveAbs = { '': true, 'for': true, des: true, con: true, 'int': true, sab: true, car: true };
  var seenIds = {};
  var seenNames = {};
  var seenLevels = { 0: 0, 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };

  var i, lv;
  for (i = 0; i < sb.SPELLS_55E.length; i++) {
    var sp = sb.SPELLS_55E[i];
    assert.ok(typeof sp.id === 'string' && sp.id.length > 0, 'Magia precisa de id');
    assert.ok(!seenIds[sp.id], 'id duplicado: ' + sp.id);
    seenIds[sp.id] = true;

    assert.ok(typeof sp.name === 'string' && sp.name.length > 0, 'Magia precisa de name');
    assert.ok(!seenNames[sp.name], 'name duplicado: ' + sp.name);
    seenNames[sp.name] = true;

    assert.ok(typeof sp.level === 'number' && sp.level >= 0 && sp.level <= 5, 'level deve estar entre 0 e 5 para ' + sp.id);
    seenLevels[sp.level] += 1;

    assert.ok(typeof sp.school === 'string' && sp.school.length > 0, 'school obrigatorio em ' + sp.id);
    assert.ok(typeof sp.castingTime === 'string' && sp.castingTime.length > 0, 'castingTime obrigatorio em ' + sp.id);
    assert.ok(typeof sp.range === 'string' && sp.range.length > 0, 'range obrigatorio em ' + sp.id);
    assert.ok(typeof sp.duration === 'string' && sp.duration.length > 0, 'duration obrigatorio em ' + sp.id);
    assert.strictEqual(typeof sp.concentration, 'boolean', 'concentration deve ser boolean em ' + sp.id);
    assert.strictEqual(typeof sp.ritual, 'boolean', 'ritual deve ser boolean em ' + sp.id);
    assert.ok(Array.isArray(sp.classes) && sp.classes.length > 0, 'classes deve ser array nao vazio em ' + sp.id);
    assert.strictEqual(typeof sp.formula, 'string', 'formula deve ser string em ' + sp.id);
    assert.strictEqual(typeof sp.upcastPerLevel, 'string', 'upcastPerLevel deve ser string em ' + sp.id);
    assert.ok(validRollKinds[sp.rollKind], 'rollKind invalido em ' + sp.id + ': ' + sp.rollKind);
    assert.ok(validSaveAbs[sp.saveAb], 'saveAb invalido em ' + sp.id + ': ' + sp.saveAb);
    assert.ok(typeof sp.desc === 'string' && sp.desc.length > 10, 'desc obrigatorio em ' + sp.id);

    if (sp.formula) {
      var baseRoll = DND.dice.rollFormula(sp.formula);
      assert.ok(baseRoll && !baseRoll.error, 'Formula base invalida em ' + sp.id + ': ' + sp.formula);
      if (sp.level >= 1 && sp.upcastPerLevel) {
        for (lv = sp.level; lv <= 9; lv++) {
          var upF = sb.computeUpcastFormula(sp, lv);
          var upRoll = DND.dice.rollFormula(upF);
          assert.ok(upRoll && !upRoll.error, 'Formula upcast invalida em ' + sp.id + ' nv ' + lv + ': ' + upF);
        }
      }
    }
  }

  for (lv = 0; lv <= 5; lv++) {
    assert.ok(seenLevels[lv] >= 3, 'Deve haver magias no circulo ' + lv);
  }

  var requiredStaples = [
    'Raio de Fogo', 'Chama Sagrada', 'Rajada Mística', 'Orientação', 'Mãos Mágicas', 'Raio de Gelo',
    'Escudo Arcano', 'Mísseis Mágicos', 'Curar Ferimentos', 'Palavra Curativa', 'Bênção',
    'Marca do Caçador', 'Sono', 'Onda Trovejante', 'Detectar Magia', 'Armadura Arcana',
    'Passos Nebulosos', 'Imobilizar Pessoa', 'Invisibilidade', 'Arma Espiritual', 'Teia',
    'Despedaçar', 'Restauração Menor', 'Bola de Fogo', 'Relâmpago', 'Contramágica',
    'Dissipar Magia', 'Voar', 'Velocidade', 'Revivificar', 'Espíritos Guardiões',
    'Porta Dimensional', 'Polimorfia', 'Muralha de Fogo', 'Banimento', 'Escudo de Fogo',
    'Cone de Frio', 'Curar Ferimentos em Massa', 'Passo Distante'
  ];
  for (i = 0; i < requiredStaples.length; i++) {
    assert.ok(seenNames[requiredStaples[i]], 'Magia essencial ausente: ' + requiredStaples[i]);
  }

  /* 3. filterSpells tests (accent-tolerant, level, school, class, concentration, ritual) */
  assert.strictEqual(sb.filterSpells('', {}).length, sb.SPELLS_55E.length, 'Sem filtros deve retornar todas as magias');

  var cantrips = sb.filterSpells('', { level: 0 });
  assert.ok(cantrips.length >= 6, 'Filtro level 0 deve retornar truques');
  for (i = 0; i < cantrips.length; i++) {
    assert.strictEqual(cantrips[i].level, 0);
  }

  var lvl3 = sb.filterSpells('', { level: '3' });
  assert.ok(lvl3.length >= 8, 'Filtro level "3" deve funcionar com string');
  for (i = 0; i < lvl3.length; i++) {
    assert.strictEqual(lvl3[i].level, 3);
  }

  var byAccent1 = sb.filterSpells('bencao', {});
  assert.ok(byAccent1.some(function (s) { return s.id === 'bencao'; }), 'Busca sem acento "bencao" deve achar Bencao');

  var byAccent2 = sb.filterSpells('RELAMPAGO', {});
  assert.ok(byAccent2.some(function (s) { return s.id === 'relampago'; }), 'Busca caixa alta sem acento deve achar Relampago');

  var byAccent3 = sb.filterSpells('espiritos guardioes', {});
  assert.ok(byAccent3.some(function (s) { return s.id === 'espiritos_guardioes'; }), 'Busca multi-termo sem acento deve achar Espiritos Guardioes');

  var bySchool = sb.filterSpells('', { school: 'abjuracao' });
  assert.ok(bySchool.length >= 5, 'Filtro por escola sem acento deve funcionar');
  for (i = 0; i < bySchool.length; i++) {
    assert.strictEqual(bySchool[i].school, 'Abjuração');
  }

  var byCls = sb.filterSpells('', { cls: 'clerigo', onlyConc: true });
  assert.ok(byCls.length >= 3, 'Filtro combinado classe + concentracao deve retornar resultados');
  for (i = 0; i < byCls.length; i++) {
    assert.strictEqual(byCls[i].concentration, true);
    assert.ok(byCls[i].classes.indexOf('Clérigo') !== -1);
  }

  var rituals = sb.filterSpells('', { onlyRitual: true });
  assert.ok(rituals.length >= 1, 'Filtro onlyRitual deve retornar magias rituais');
  for (i = 0; i < rituals.length; i++) {
    assert.strictEqual(rituals[i].ritual, true);
  }

  /* 4. computeUpcastFormula tests + DND.dice.rollFormula parsing */
  var fireball = findSpell('bola_de_fogo');
  assert.strictEqual(sb.computeUpcastFormula(fireball, 3), '8d6', 'Bola de Fogo nv3 = 8d6');
  assert.strictEqual(sb.computeUpcastFormula(fireball, 2), '8d6', 'Cast abaixo do nivel base retorna base');
  assert.strictEqual(sb.computeUpcastFormula(fireball, 5), '10d6', 'Bola de Fogo nv5 = 10d6');
  var fbRoll = DND.dice.rollFormula(sb.computeUpcastFormula(fireball, 5));
  assert.ok(!fbRoll.error && fbRoll.total >= 10 && fbRoll.total <= 60, 'Roll de 10d6 deve ser valido');

  var cure = findSpell('curar_ferimentos');
  assert.strictEqual(sb.computeUpcastFormula(cure, 1), '2d8', 'Curar Ferimentos nv1 = 2d8');
  assert.strictEqual(sb.computeUpcastFormula(cure, 3), '6d8', 'Curar Ferimentos nv3 = 6d8');
  var cureRoll = DND.dice.rollFormula(sb.computeUpcastFormula(cure, 3));
  assert.ok(!cureRoll.error && cureRoll.total >= 6 && cureRoll.total <= 48, 'Roll de 6d8 deve ser valido');

  var mm = findSpell('misseis_magicos');
  assert.strictEqual(sb.computeUpcastFormula(mm, 1), '3d4+3', 'Misseis Magicos nv1 = 3d4+3');
  assert.strictEqual(sb.computeUpcastFormula(mm, 3), '5d4+5', 'Misseis Magicos nv3 = 5d4+5');
  var mmRoll = DND.dice.rollFormula(sb.computeUpcastFormula(mm, 3));
  assert.ok(!mmRoll.error && mmRoll.total >= 10 && mmRoll.total <= 25, 'Roll de 5d4+5 deve ser valido');

  var firebolt = findSpell('raio_de_fogo');
  assert.strictEqual(sb.computeUpcastFormula(firebolt, 5), '1d10', 'Truque nao faz upcast por espaco');

  var shield = findSpell('escudo_arcano');
  assert.strictEqual(sb.computeUpcastFormula(shield, 3), '', 'Magia sem formula retorna string vazia');

  var mixedSpell = { level: 1, formula: '2d8', upcastPerLevel: '1d6' };
  assert.strictEqual(sb.computeUpcastFormula(mixedSpell, 3), '2d8+2d6', 'Dados de lados distintos combinam corretamente');
  var mixRoll = DND.dice.rollFormula(sb.computeUpcastFormula(mixedSpell, 3));
  assert.ok(!mixRoll.error && mixRoll.total >= 4 && mixRoll.total <= 28, 'Roll de 2d8+2d6 deve ser valido');

  /* 5. addSpellToCharacter + deduplication + save & sync */
  var lyra = DND.state.getCharacterById('char_exemplo_2');
  assert.ok(lyra, 'Personagem seed Lyra deve existir');
  var origLen = lyra.features.length;
  var prevUpdatedAt = lyra.updatedAt;
  syncCalls = [];

  /* Lyra already starts with Misseis Magicos in seed features */
  var dupSeed = sb.addSpellToCharacter(mm, lyra);
  assert.strictEqual(dupSeed.added, false, 'Nao deve duplicar magia ja existente na ficha');
  assert.strictEqual(dupSeed.duplicate, true, 'Deve sinalizar duplicate=true');
  assert.strictEqual(lyra.features.length, origLen, 'features.length nao deve mudar em duplicata');
  assert.strictEqual(syncCalls.length, 0, 'Nao deve publicar sync em duplicata');

  /* Add Bola de Fogo to Lyra */
  var addRes = sb.addSpellToCharacter(fireball, lyra);
  assert.strictEqual(addRes.added, true, 'Deve adicionar Bola de Fogo');
  assert.strictEqual(addRes.duplicate, false);
  assert.strictEqual(lyra.features.length, origLen + 1);
  assert.strictEqual(addRes.feature.name, 'Bola de Fogo');
  assert.ok(addRes.feature.category.indexOf('3º Círculo') !== -1, 'Categoria deve indicar 3o Circulo');
  assert.ok(addRes.feature.description.indexOf('8d6') !== -1, 'Descricao deve conter formula');
  assert.ok(lyra.updatedAt >= prevUpdatedAt, 'updatedAt deve ser atualizado');
  assert.strictEqual(syncCalls.length, 1, 'Deve chamar publishCharacterUpdate');
  assert.strictEqual(syncCalls[0].charId, lyra.id);
  assert.strictEqual(syncCalls[0].immediate, true);

  /* Second add of Bola de Fogo is blocked */
  var dupRes = sb.addSpellToCharacter(fireball, lyra);
  assert.strictEqual(dupRes.added, false, 'Segunda adicao da mesma magia deve ser bloqueada');
  assert.strictEqual(dupRes.duplicate, true);
  assert.strictEqual(lyra.features.length, origLen + 1);
  assert.strictEqual(syncCalls.length, 1);

  /* 6. Modal open, character targeting, CD/Attack display, bindEvents upcast roll & concentration */
  DND.state.data.settings.activeTab = lyra.id;
  sb.bindEvents();
  sb.open();

  assert.strictEqual(modalRootEl.getAttribute('data-owner'), 'spellbook', 'open deve definir data-owner="spellbook"');
  assert.ok(modalRootEl.innerHTML.indexOf('modal-backdrop') !== -1, 'Deve renderizar modal-backdrop');
  assert.ok(modalRootEl.innerHTML.indexOf('modal-box-wide') !== -1, 'Deve renderizar modal-box-wide');
  assert.ok(modalRootEl.innerHTML.indexOf('CD Magia:') !== -1, 'Deve exibir CD Magia do personagem');
  assert.ok(modalRootEl.innerHTML.indexOf('Ataque Mágico:') !== -1, 'Deve exibir Ataque Magico do personagem');
  assert.ok(modalRootEl.innerHTML.indexOf('Bola de Fogo') !== -1, 'Deve renderizar lista de magias');
  assert.ok(modalRootEl.innerHTML.indexOf('Nível de Conjuração') !== -1, 'Deve renderizar seletor de upcast');

  /* Change Bola de Fogo upcast to 5th circle and click Rolar */
  modalRootEl.dispatch('change', {
    target: makeMockElement('SELECT', { 'data-sb-upcast': 'bola_de_fogo' }, '5')
  });
  quickRollCalls = [];
  modalRootEl.dispatch('click', {
    target: makeMockElement('BUTTON', { 'data-sb-roll': 'bola_de_fogo' })
  });
  assert.strictEqual(quickRollCalls.length, 1, 'Clique em Rolar deve chamar DND.uiDice.quickRoll');
  assert.strictEqual(quickRollCalls[0].formula, '10d6', 'Rolagem upcast de Bola de Fogo nv5 deve usar 10d6');
  assert.strictEqual(quickRollCalls[0].rollerName, lyra.name);

  /* Click Concentrar on Velocidade */
  syncCalls = [];
  modalRootEl.dispatch('click', {
    target: makeMockElement('BUTTON', { 'data-sb-conc': 'velocidade' })
  });
  assert.strictEqual(lyra.concentration.active, true, 'Concentrar deve ativar concentration.active');
  assert.strictEqual(lyra.concentration.spell, 'Velocidade', 'Concentrar deve gravar nome da magia');
  assert.strictEqual(syncCalls.length, 1, 'Concentrar deve sincronizar personagem');
  assert.strictEqual(syncCalls[0].charId, lyra.id);
  assert.strictEqual(syncCalls[0].immediate, true);

  /* 7. Modal #extra-modal-root + data-owner="spellbook" hygiene */
  modalRootEl.setAttribute('data-owner', 'tables');
  modalRootEl.innerHTML = '<div id="other-modal">Outro Modal</div>';
  sb.close();
  assert.strictEqual(modalRootEl.getAttribute('data-owner'), 'tables', 'close nao deve limpar modal de outro owner');
  assert.strictEqual(modalRootEl.innerHTML, '<div id="other-modal">Outro Modal</div>', 'HTML de outro modal deve ficar intacto');

  sb.open();
  assert.strictEqual(modalRootEl.getAttribute('data-owner'), 'spellbook');
  sb.close();
  assert.strictEqual(modalRootEl.getAttribute('data-owner'), '', 'close deve limpar data-owner quando owner e spellbook');
  assert.strictEqual(modalRootEl.innerHTML, '', 'close deve limpar innerHTML quando owner e spellbook');

  /* 8. Safari 12.1 / ES2017 static syntax check */
  var src = fs.readFileSync(path.join(__dirname, '..', 'js', 'ui-spellbook.js'), 'utf8');
  var bannedPatterns = [
    { name: 'optional chaining', re: new RegExp('\\?' + '\\.') },
    { name: 'nullish coalescing', re: new RegExp('\\?' + '\\?') },
    { name: 'replace-all', re: new RegExp('\\.replace' + 'All\\s*\\(') },
    { name: 'array-at', re: new RegExp('\\.' + 'at\\s*\\(') },
    { name: 'obj-has-own', re: new RegExp('Object\\.has' + 'Own\\b') },
    { name: 'obj-from-entries', re: new RegExp('Object\\.from' + 'Entries\\b') },
    { name: 'structured-clone', re: new RegExp('\\bstructured' + 'Clone\\b') },
    { name: 'random-uuid', re: new RegExp('\\brandom' + 'UUID\\b') },
    { name: 'abort-signal', re: new RegExp('\\bAbort' + 'Signal\\b') },
    { name: 'arrow function', re: new RegExp('=' + '>') },
    { name: 'template literal', re: new RegExp(String.fromCharCode(96)) },
    { name: 'c-o-n-s-t keyword', re: new RegExp('\\bco' + 'nst\\b') },
    { name: 'l-e-t keyword', re: new RegExp('\\bl' + 'et\\b') },
    { name: 'i-m-p-o-r-t keyword', re: new RegExp('\\bim' + 'port\\b') },
    { name: 'e-x-p-o-r-t keyword', re: new RegExp('\\bex' + 'port\\b') }
  ];
  for (i = 0; i < bannedPatterns.length; i++) {
    assert.strictEqual(
      bannedPatterns[i].re.test(src),
      false,
      'Token proibido para Safari 12.1 encontrado em js/ui-spellbook.js: ' + bannedPatterns[i].name
    );
  }

  console.log(
    'ALL SPELLBOOK TESTS PASSED (' +
    sb.SPELLS_55E.length + ' spells, filterSpells, computeUpcastFormula, addSpellToCharacter dedup, quickRoll, concentration, modal hygiene, Safari 12.1 check).'
  );
}

runTests();
