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

/* Minimal DOM mock for modal data-owner hygiene tests */
var modalRootAttrs = { 'data-owner': '' };
var modalRootEl = {
  innerHTML: '',
  getAttribute: function (k) {
    return Object.prototype.hasOwnProperty.call(modalRootAttrs, k) ? modalRootAttrs[k] : null;
  },
  setAttribute: function (k, v) {
    modalRootAttrs[k] = String(v);
  },
  addEventListener: function () {}
};

global.document = {
  getElementById: function (id) {
    if (id === 'extra-modal-root') return modalRootEl;
    return null;
  },
  addEventListener: function () {}
};

/* Load core modules in exact browser order */
require(path.join(__dirname, '..', 'js', 'utils.js'));
require(path.join(__dirname, '..', 'js', 'dice.js'));
require(path.join(__dirname, '..', 'js', 'state.js'));

var DND = global.DND;
DND.state.load();

/* Mock sync and sound spies */
var syncSpies = {
  combatPublished: 0,
  chatPublished: []
};
DND.sync = {
  publishCombatUpdate: function () {
    syncSpies.combatPublished += 1;
  },
  publishChatMessage: function (msg) {
    syncSpies.chatPublished.push(msg);
  }
};

var soundSpies = { played: [] };
DND.sound = {
  playAuto: function (key) {
    soundSpies.played.push(key);
  }
};

require(path.join(__dirname, '..', 'js', 'ui-tables.js'));

var uiTables = DND.uiTables;

function runTests() {
  /* 1. API contract */
  assert.strictEqual(typeof uiTables, 'object', 'DND.uiTables deve existir');
  assert.strictEqual(typeof uiTables.open, 'function', 'open deve ser funcao');
  assert.strictEqual(typeof uiTables.close, 'function', 'close deve ser funcao');
  assert.strictEqual(typeof uiTables.bindEvents, 'function', 'bindEvents deve ser funcao');
  assert.strictEqual(typeof uiTables.rollTable, 'function', 'rollTable deve ser funcao');
  assert.ok(Array.isArray(uiTables.BUILTIN_TABLES), 'BUILTIN_TABLES deve ser array');
  assert.strictEqual(uiTables.BUILTIN_TABLES.length, 8, 'Devem existir 8 tabelas integradas');

  /* 2. Built-in table structure, entry counts, CRs, species */
  var expectedMinCounts = {
    enc_floresta: 8,
    enc_masmorra: 8,
    enc_estrada_cidade: 8,
    enc_pantano_subterraneo: 8,
    evt_viagem: 10,
    trinkets_55e: 12,
    crit_falha: 10,
    nomes_especie: 6
  };

  var tableMap = {};
  var i, j;
  for (i = 0; i < uiTables.BUILTIN_TABLES.length; i++) {
    var tbl = uiTables.BUILTIN_TABLES[i];
    assert.ok(tbl.id && tbl.name && tbl.category, 'Tabela deve ter id, name e category');
    assert.ok(Array.isArray(tbl.entries), 'Tabela deve ter array entries');
    tableMap[tbl.id] = tbl;

    if (expectedMinCounts[tbl.id] !== undefined) {
      assert.ok(
        tbl.entries.length >= expectedMinCounts[tbl.id],
        'Tabela ' + tbl.id + ' deve ter ao menos ' + expectedMinCounts[tbl.id] + ' entradas'
      );
    }

    for (j = 0; j < tbl.entries.length; j++) {
      var ent = tbl.entries[j];
      assert.ok(typeof ent.text === 'string' && ent.text.trim().length > 0, 'Entrada deve ter text valido');
      if (tbl.category === 'Encontros') {
        assert.ok(ent.encounter, 'Encontro em ' + tbl.id + ' deve ter objeto encounter');
        assert.ok(ent.encounter.name, 'Encounter deve ter name');
        assert.ok(ent.encounter.hpMax > 0, 'Encounter deve ter hpMax > 0');
        assert.ok(ent.encounter.ac > 0, 'Encounter deve ter ac > 0');
        assert.ok(typeof ent.encounter.cr === 'string' && ent.encounter.cr.length > 0, 'Encounter deve ter cr');
        assert.ok(DND.state.crToXp(ent.encounter.cr) > 0, 'CR ' + ent.encounter.cr + ' deve mapear para XP 5.5e valido');
      }
      if (tbl.id === 'trinkets_55e') {
        assert.ok(ent.lootItem && ent.lootItem.name, 'Bugiganga deve ter lootItem com name');
      }
    }
  }

  /* Verify all 6 required species exist in nomes_especie and filter works */
  var requiredSpecies = ['Humano', 'Elfo', 'Anão', 'Orc', 'Tiefling', 'Draconato'];
  for (i = 0; i < requiredSpecies.length; i++) {
    var sp = requiredSpecies[i];
    var spRoll = uiTables.rollTable('nomes_especie', { species: sp });
    assert.ok(spRoll && spRoll.entry, 'Rolagem por especie ' + sp + ' deve retornar resultado');
    assert.strictEqual(spRoll.entry.species, sp, 'Resultado deve pertencer a especie ' + sp);
  }

  /* 3. Rolling every built-in table validly */
  for (i = 0; i < uiTables.BUILTIN_TABLES.length; i++) {
    var tId = uiTables.BUILTIN_TABLES[i].id;
    for (j = 0; j < 20; j++) {
      var res = uiTables.rollTable(tId);
      assert.ok(res !== null, 'rollTable deve retornar objeto para ' + tId);
      assert.strictEqual(res.tableId, tId);
      assert.ok(res.rollNumber >= 1 && res.rollNumber <= res.totalEntries, 'rollNumber dentro dos limites');
      assert.ok(res.entry && res.entry.text, 'entry.text deve estar preenchido');
    }
  }
  assert.strictEqual(uiTables.rollTable('tabela_inexistente'), null, 'Tabela inexistente retorna null');

  /* 4. Custom DM tables add, persist, roll, and delete */
  var badRes1 = uiTables.addCustomTable('', 'Item A\nItem B');
  assert.ok(badRes1.error, 'Titulo vazio deve retornar erro');
  var badRes2 = uiTables.addCustomTable('Tabela Sem Linhas', '   \n  ');
  assert.ok(badRes2.error, 'Entradas vazias devem retornar erro');

  var addRes = uiTables.addCustomTable('Rumores da Vila', 'Ferreiro sumiu\n\nLuz no cemiterio\nDragao no norte');
  assert.ok(!addRes.error && addRes.table, 'Tabela customizada valida deve ser criada');
  assert.strictEqual(addRes.table.entries.length, 3, 'Linhas vazias devem ser ignoradas');

  var storedRaw = global.localStorage.getItem('dnd55_custom_tables_v1');
  assert.ok(storedRaw && storedRaw.indexOf('Rumores da Vila') !== -1, 'Tabela deve ser salva em dnd55_custom_tables_v1');

  var customRoll = uiTables.rollTable(addRes.table.id);
  assert.ok(customRoll && customRoll.entry && customRoll.entry.text, 'Deve rolar tabela customizada');

  var delOk = uiTables.deleteCustomTable(addRes.table.id);
  assert.strictEqual(delOk, true, 'deleteCustomTable deve retornar true ao remover');
  assert.strictEqual(uiTables.getTableById(addRes.table.id), null, 'Tabela removida nao deve mais existir');
  assert.strictEqual(uiTables.deleteCustomTable('nao_existe'), false, 'Remover id inexistente retorna false');

  /* 5. Send encounter to combat (includes cr, respects DM role) */
  DND.state.data.settings.role = 'dm';
  DND.state.data.combat.entries = [];
  syncSpies.combatPublished = 0;

  var encRoll = uiTables.rollTable('enc_floresta');
  var combatEntry = uiTables.sendEncounterToCombat(encRoll.entry.encounter);
  assert.ok(combatEntry, 'DM deve conseguir enviar encontro ao combate');
  assert.strictEqual(DND.state.data.combat.entries.length, 1, 'Combate deve ter 1 entrada');
  assert.strictEqual(combatEntry.cr, encRoll.entry.encounter.cr, 'Entrada de combate deve incluir cr');
  assert.strictEqual(combatEntry.hp, encRoll.entry.encounter.hpMax, 'hp inicial igual a hpMax');
  assert.strictEqual(combatEntry.ac, encRoll.entry.encounter.ac, 'ac preservada');
  assert.strictEqual(combatEntry.type, 'npc', 'type deve ser npc');
  assert.strictEqual(syncSpies.combatPublished, 1, 'publishCombatUpdate deve ser chamado');

  var diffInfo = DND.state.calculateEncounterDifficulty(DND.state.data.combat.entries, DND.state.data.characters);
  assert.ok(diffInfo.totalXp > 0, 'Calculo de dificuldade 5.5e deve reconhecer cr da criatura');

  /* Player cannot send encounter to combat */
  DND.state.data.settings.role = 'player';
  var blockedCombat = uiTables.sendEncounterToCombat(encRoll.entry.encounter);
  assert.strictEqual(blockedCombat, null, 'Jogador nao deve enviar encontro ao combate');
  assert.strictEqual(DND.state.data.combat.entries.length, 1, 'Combate nao deve ser alterado por jogador');

  /* 6. Send roll to chat */
  DND.state.data.chatLog = [];
  syncSpies.chatPublished = [];
  var chatMsg = uiTables.sendRollToChat(encRoll);
  assert.ok(chatMsg && chatMsg.id, 'sendRollToChat deve criar mensagem');
  assert.strictEqual(chatMsg.target, 'all', 'Mensagem deve ser publica');
  assert.strictEqual(DND.state.data.chatLog.length, 1, 'chatLog deve conter mensagem');
  assert.strictEqual(syncSpies.chatPublished.length, 1, 'publishChatMessage deve ser chamado');

  /* 7. Save roll to DM Notes (DM only) */
  var blockedNote = uiTables.saveRollToDmNotes(encRoll);
  assert.strictEqual(blockedNote, false, 'Jogador nao deve salvar nas notas do DM');

  DND.state.data.settings.role = 'dm';
  DND.state.data.dmNotes = [{ id: 'dm_note_sessao', title: 'Sessao Atual', content: 'Inicio' }];
  var savedNote = uiTables.saveRollToDmNotes(encRoll);
  assert.strictEqual(savedNote, true, 'DM deve salvar nas notas');
  assert.ok(
    DND.state.data.dmNotes[0].content.indexOf(encRoll.entry.text) !== -1,
    'Nota do DM deve conter texto rolado'
  );

  /* 8. Modal #extra-modal-root + data-owner hygiene */
  uiTables.open('enc_masmorra');
  assert.strictEqual(modalRootEl.getAttribute('data-owner'), 'tables', 'open deve definir data-owner="tables"');
  assert.ok(modalRootEl.innerHTML.indexOf('modal-backdrop') !== -1, 'Deve renderizar modal-backdrop');
  assert.ok(modalRootEl.innerHTML.indexOf('modal-box-wide') !== -1, 'Deve renderizar modal-box-wide');

  /* If another modal takes ownership, uiTables.close() must NOT clear it */
  modalRootEl.setAttribute('data-owner', 'reference');
  modalRootEl.innerHTML = '<div id="other-modal">Outro Modal</div>';
  uiTables.close();
  assert.strictEqual(modalRootEl.getAttribute('data-owner'), 'reference', 'close nao deve limpar modal de outro owner');
  assert.strictEqual(modalRootEl.innerHTML, '<div id="other-modal">Outro Modal</div>', 'HTML de outro modal deve permanecer intacto');

  /* When owned by tables, close() clears it */
  uiTables.open('enc_floresta');
  assert.strictEqual(modalRootEl.getAttribute('data-owner'), 'tables');
  uiTables.close();
  assert.strictEqual(modalRootEl.getAttribute('data-owner'), '', 'close deve limpar data-owner quando owner e tables');
  assert.strictEqual(modalRootEl.innerHTML, '', 'close deve limpar innerHTML quando owner e tables');

  console.log('ALL TABLES TESTS PASSED (8 built-in tables, custom CRUD, combat CR, chat, DM notes, modal hygiene).');
}

runTests();
