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

/* Minimal DOM mock with event listeners for modal & data-owner hygiene tests */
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
  addEventListener: function (evName, fn) {
    if (!modalListeners[evName]) modalListeners[evName] = [];
    modalListeners[evName].push(fn);
  },
  dispatch: function (evName, evObj) {
    var list = modalListeners[evName] || [];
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
  addEventListener: function (evName, fn) {
    if (!docListeners[evName]) docListeners[evName] = [];
    docListeners[evName].push(fn);
  },
  dispatch: function (evName, evObj) {
    var list = docListeners[evName] || [];
    for (var i = 0; i < list.length; i++) {
      list[i](evObj);
    }
  }
};

/* Load core modules in exact browser order */
require(path.join(__dirname, '..', 'js', 'utils.js'));
require(path.join(__dirname, '..', 'js', 'state.js'));

var DND = global.DND;
DND.state.load();

/* Mock sync spy */
var syncSpies = {
  mapFullPublished: 0
};
DND.sync = {
  publishMapFull: function () {
    syncSpies.mapFullPublished += 1;
  }
};

require(path.join(__dirname, '..', 'js', 'ui-map-presets.js'));

var uiMapPresets = DND.uiMapPresets;
var VALID_THEMES = { dungeon: true, forest: true, tavern: true, grid: true };
var VALID_PROPS = { door_closed: true, door_locked: true, door_open: true, chest: true, fire: true, stairs: true, trap: true };

function makeButtonTarget(attrs) {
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
  assert.strictEqual(typeof uiMapPresets, 'object', 'DND.uiMapPresets deve existir');
  assert.strictEqual(typeof uiMapPresets.open, 'function', 'open deve ser funcao');
  assert.strictEqual(typeof uiMapPresets.close, 'function', 'close deve ser funcao');
  assert.strictEqual(typeof uiMapPresets.bindEvents, 'function', 'bindEvents deve ser funcao');
  assert.strictEqual(typeof uiMapPresets.instantiatePresetScene, 'function', 'instantiatePresetScene deve ser funcao');
  assert.strictEqual(typeof uiMapPresets.exportSceneJson, 'function', 'exportSceneJson deve ser funcao');
  assert.strictEqual(typeof uiMapPresets.importSceneJson, 'function', 'importSceneJson deve ser funcao');
  assert.ok(Array.isArray(uiMapPresets.MAP_PRESETS), 'MAP_PRESETS deve ser array');
  assert.strictEqual(uiMapPresets.MAP_PRESETS.length, 6, 'Devem existir exatamente 6 mapas prontos');

  /* 2. Validate all 6 presets specs, themes, dims, props, tokens, fog, strokes */
  var expectedSpecs = [
    { name: 'Emboscada na Estrada', theme: 'forest', cols: 20, rows: 12, reqProps: ['fire', 'chest', 'trap'], minNpcs: 3, hasFog: false, hasStrokes: false },
    { name: 'Taverna do Javali Dourado', theme: 'tavern', cols: 18, rows: 12, reqProps: ['door_closed', 'fire', 'stairs', 'chest'], minNpcs: 1, hasFog: false, hasStrokes: false },
    { name: 'Cripta dos Ossos', theme: 'dungeon', cols: 20, rows: 14, reqProps: ['door_locked', 'trap', 'chest', 'stairs'], minNpcs: 3, hasFog: true, hasStrokes: false },
    { name: 'Santuário Subterrâneo', theme: 'dungeon', cols: 18, rows: 12, reqProps: ['fire', 'door_locked', 'chest'], minNpcs: 3, hasFog: false, hasStrokes: false },
    { name: 'Acampamento Bandido', theme: 'forest', cols: 22, rows: 14, reqProps: ['fire', 'chest'], minNpcs: 3, hasFog: true, hasStrokes: false },
    { name: 'Ponte do Abismo', theme: 'grid', cols: 20, rows: 10, reqProps: ['trap', 'door_closed', 'door_locked'], minNpcs: 2, hasFog: false, hasStrokes: true }
  ];

  var i, j;
  for (i = 0; i < expectedSpecs.length; i++) {
    var spec = expectedSpecs[i];
    var preset = uiMapPresets.MAP_PRESETS[i];
    assert.strictEqual(preset.name, spec.name, 'Preset #' + i + ' deve chamar ' + spec.name);
    assert.strictEqual(preset.theme, spec.theme, preset.name + ' deve ter tema ' + spec.theme);
    assert.strictEqual(preset.cols, spec.cols, preset.name + ' cols');
    assert.strictEqual(preset.rows, spec.rows, preset.name + ' rows');

    var scene = uiMapPresets.instantiatePresetScene(preset.id, true);
    assert.ok(scene && scene.id, 'instantiatePresetScene deve retornar cena valida para ' + preset.id);
    assert.strictEqual(scene.name, spec.name);
    assert.strictEqual(VALID_THEMES[scene.theme], true, 'Tema valido: ' + scene.theme);
    assert.strictEqual(scene.cols, spec.cols);
    assert.strictEqual(scene.rows, spec.rows);

    /* Validate all props */
    var seenPropKinds = {};
    for (j = 0; j < scene.props.length; j++) {
      var pr = scene.props[j];
      assert.ok(pr.id, 'Prop deve ter id unico');
      assert.strictEqual(VALID_PROPS[pr.kind], true, 'Prop kind valido: ' + pr.kind);
      assert.ok(pr.x >= 0 && pr.x < scene.cols, 'Prop x dentro da grade em ' + preset.id);
      assert.ok(pr.y >= 0 && pr.y < scene.rows, 'Prop y dentro da grade em ' + preset.id);
      seenPropKinds[pr.kind] = true;
    }
    for (j = 0; j < spec.reqProps.length; j++) {
      assert.strictEqual(seenPropKinds[spec.reqProps[j]], true, preset.name + ' deve conter prop ' + spec.reqProps[j]);
    }

    /* Validate all tokens */
    assert.ok(scene.tokens.length >= spec.minNpcs, preset.name + ' deve conter ao menos ' + spec.minNpcs + ' NPCs');
    for (j = 0; j < scene.tokens.length; j++) {
      var tok = scene.tokens[j];
      assert.ok(tok.id && tok.name, 'Token deve ter id e name');
      assert.ok(tok.x >= 0 && tok.x < scene.cols, 'Token x dentro da grade');
      assert.ok(tok.y >= 0 && tok.y < scene.rows, 'Token y dentro da grade');
      assert.ok(tok.x + tok.size <= scene.cols, 'Token size nao deve exceder cols');
      assert.ok(tok.y + tok.size <= scene.rows, 'Token size nao deve exceder rows');
    }

    /* Validate fogCells */
    if (spec.hasFog) {
      assert.ok(scene.fogCells.length > 0, preset.name + ' deve conter fogCells');
    }
    for (j = 0; j < scene.fogCells.length; j++) {
      var fParts = scene.fogCells[j].split(',');
      assert.strictEqual(fParts.length, 2, 'fogCell deve ter formato c,r');
      var fc = parseInt(fParts[0], 10);
      var fr = parseInt(fParts[1], 10);
      assert.ok(fc >= 0 && fc < scene.cols && fr >= 0 && fr < scene.rows, 'fogCell dentro da grade');
    }

    /* Validate strokes */
    if (spec.hasStrokes) {
      assert.ok(scene.strokes.length >= 4, preset.name + ' deve conter tracos de abismo/ponte');
    }
    for (j = 0; j < scene.strokes.length; j++) {
      var st = scene.strokes[j];
      assert.ok(st.id && Array.isArray(st.points) && st.points.length >= 2, 'Stroke valido');
    }

    /* 3. includeNpcs === false strips NPCs while preserving props/fog/strokes */
    var sceneNoNpcs = uiMapPresets.instantiatePresetScene(preset.id, false);
    assert.ok(sceneNoNpcs, 'instantiatePresetScene(id, false) deve funcionar');
    assert.strictEqual(sceneNoNpcs.tokens.length, 0, preset.name + ' sem NPCs deve ter 0 tokens');
    assert.strictEqual(sceneNoNpcs.props.length, scene.props.length, 'Props devem ser preservados sem NPCs');
    assert.strictEqual(sceneNoNpcs.fogCells.length, scene.fogCells.length, 'fogCells devem ser preservados sem NPCs');
    assert.strictEqual(sceneNoNpcs.strokes.length, scene.strokes.length, 'strokes devem ser preservados sem NPCs');

    /* Fresh IDs between instantiations */
    assert.notStrictEqual(scene.id, sceneNoNpcs.id, 'Instancias devem ter IDs de cena distintos');
    if (scene.props.length > 0) {
      assert.notStrictEqual(scene.props[0].id, sceneNoNpcs.props[0].id, 'Props devem receber IDs frescos');
    }
  }

  /* Unknown preset returns null */
  assert.strictEqual(uiMapPresets.instantiatePresetScene('preset_inexistente', true), null, 'Preset desconhecido retorna null');

  /* Mutation isolation */
  var copyA = uiMapPresets.instantiatePresetScene('emboscada_estrada', true);
  copyA.name = 'Alterado';
  copyA.tokens[0].name = 'Modificado';
  copyA.props[0].x = 0;
  var copyB = uiMapPresets.instantiatePresetScene('emboscada_estrada', true);
  assert.strictEqual(copyB.name, 'Emboscada na Estrada', 'Mutacao nao deve alterar MAP_PRESETS');
  assert.notStrictEqual(copyB.tokens[0].name, 'Modificado', 'Mutacao de token nao deve alterar MAP_PRESETS');
  assert.notStrictEqual(copyA.tokens[0].id, copyB.tokens[0].id, 'Tokens de instancias distintas tem IDs unicos');

  /* 4. exportSceneJson / importSceneJson round-trip & validation */
  var criptaScene = uiMapPresets.instantiatePresetScene('cripta_dos_ossos', true);
  criptaScene.aoeTemplates.push({
    id: 'aoe_test_1',
    shape: 'circle',
    sizeMeters: 6,
    x: 9,
    y: 7,
    dx: 10,
    dy: 7,
    color: '#FF7A2F'
  });

  var exportedStr = uiMapPresets.exportSceneJson(criptaScene);
  assert.strictEqual(typeof exportedStr, 'string', 'exportSceneJson deve retornar string JSON');
  var parsedEnv = JSON.parse(exportedStr);
  assert.strictEqual(parsedEnv.type, 'dnd55_map_scene', 'Envelope deve ter type dnd55_map_scene');
  assert.strictEqual(parsedEnv.version, 1, 'Envelope deve ter version 1');

  var imported = uiMapPresets.importSceneJson(exportedStr);
  assert.strictEqual(imported.name, criptaScene.name, 'Round-trip preserva name');
  assert.strictEqual(imported.theme, criptaScene.theme, 'Round-trip preserva theme');
  assert.strictEqual(imported.cols, criptaScene.cols, 'Round-trip preserva cols');
  assert.strictEqual(imported.rows, criptaScene.rows, 'Round-trip preserva rows');
  assert.strictEqual(imported.seed, criptaScene.seed, 'Round-trip preserva seed');
  assert.strictEqual(imported.props.length, criptaScene.props.length, 'Round-trip preserva props');
  assert.strictEqual(imported.tokens.length, criptaScene.tokens.length, 'Round-trip preserva tokens');
  assert.strictEqual(imported.strokes.length, criptaScene.strokes.length, 'Round-trip preserva strokes');
  assert.strictEqual(imported.fogCells.length, criptaScene.fogCells.length, 'Round-trip preserva fogCells');
  assert.strictEqual(imported.aoeTemplates.length, 1, 'Round-trip preserva aoeTemplates');
  assert.notStrictEqual(imported.id, criptaScene.id, 'importSceneJson deve gerar novo id de cena');
  assert.notStrictEqual(imported.tokens[0].id, criptaScene.tokens[0].id, 'importSceneJson deve gerar novo id de token');
  assert.notStrictEqual(imported.props[0].id, criptaScene.props[0].id, 'importSceneJson deve gerar novo id de prop');

  /* Bare scene JSON & sanitization */
  var bareImported = uiMapPresets.importSceneJson(JSON.stringify({
    name: '  Arena Custom  ',
    theme: 'tema_invalido',
    cols: 99,
    rows: 2,
    props: [{ kind: 'desconhecido', x: 50, y: -5 }],
    fogCells: ['0,0', '0,0', '999,999', 'invalido'],
    tokens: [{ name: 'Chefe', type: 'npc', x: 100, y: 100, size: 5 }]
  }));
  assert.strictEqual(bareImported.name, 'Arena Custom', 'Nome deve ser trimado');
  assert.strictEqual(bareImported.theme, 'dungeon', 'Tema invalido faz fallback para dungeon');
  assert.strictEqual(bareImported.cols, 36, 'cols clamped para max 36');
  assert.strictEqual(bareImported.rows, 6, 'rows clamped para min 6');
  assert.strictEqual(bareImported.props[0].kind, 'door_closed', 'Prop kind invalido faz fallback para door_closed');
  assert.strictEqual(bareImported.props[0].x, 35, 'Prop x clamped para cols-1');
  assert.strictEqual(bareImported.props[0].y, 0, 'Prop y clamped para 0');
  assert.strictEqual(bareImported.fogCells.length, 1, 'fogCells duplicados e fora da grade filtrados');
  assert.strictEqual(bareImported.fogCells[0], '0,0');
  assert.strictEqual(bareImported.tokens[0].size, 3, 'Token size clamped para max 3');

  /* Invalid JSON / non-scene payloads throw */
  assert.throws(function () { uiMapPresets.exportSceneJson(null); }, 'exportSceneJson(null) deve lancar erro');
  assert.throws(function () { uiMapPresets.importSceneJson(''); }, 'String vazia deve lancar erro');
  assert.throws(function () { uiMapPresets.importSceneJson('{invalido'); }, 'JSON malformado deve lancar erro');
  assert.throws(function () { uiMapPresets.importSceneJson('[]'); }, 'Array deve lancar erro');
  assert.throws(function () { uiMapPresets.importSceneJson('{"foo":"bar"}'); }, 'Objeto arbitrario deve lancar erro');
  assert.throws(function () { uiMapPresets.importSceneJson('{"type":"dnd55_map_scene","scene":null}'); }, 'Envelope sem scene deve lancar erro');

  /* 5. Modal rendering (DM vs Player), event flow, and data-owner="mappresets" hygiene */
  uiMapPresets.bindEvents();

  /* Player view: read-only */
  DND.state.data.settings.role = 'player';
  uiMapPresets.open();
  assert.strictEqual(modalRootEl.getAttribute('data-owner'), 'mappresets', 'open define data-owner="mappresets"');
  assert.ok(modalRootEl.innerHTML.indexOf('Modo somente leitura') !== -1, 'Jogador ve mensagem somente leitura');
  assert.strictEqual(modalRootEl.innerHTML.indexOf('data-mp-load='), -1, 'Jogador nao ve botoes de carregar mapa');
  assert.strictEqual(modalRootEl.innerHTML.indexOf('data-mp-export='), -1, 'Jogador nao ve botao de exportar cena');

  /* Player click is blocked even if dispatched manually */
  var scenesBeforePlayer = DND.state.data.mapScenes.length;
  syncSpies.mapFullPublished = 0;
  modalRootEl.dispatch('click', { target: makeButtonTarget({ 'data-mp-load': 'ponte_do_abismo' }) });
  assert.strictEqual(DND.state.data.mapScenes.length, scenesBeforePlayer, 'Jogador nao pode criar cena');
  assert.strictEqual(syncSpies.mapFullPublished, 0, 'Jogador nao publica mapa');

  /* DM view: all 6 presets, toggle, load, export/import */
  DND.state.data.settings.role = 'dm';
  DND.state.data.settings.activeTab = 'dm';
  uiMapPresets.open();
  assert.strictEqual(modalRootEl.getAttribute('data-owner'), 'mappresets');
  assert.ok(modalRootEl.innerHTML.indexOf('Incluir tokens de inimigos') !== -1, 'DM ve toggle de inimigos');
  assert.ok(modalRootEl.innerHTML.indexOf('Carregar como Nova Cena') !== -1, 'DM ve botao carregar cena');
  assert.ok(modalRootEl.innerHTML.indexOf('Exportar Cena Atual (.json)') !== -1, 'DM ve botao exportar');
  assert.ok(modalRootEl.innerHTML.indexOf('Importar Cena (.json)') !== -1, 'DM ve botao importar');
  assert.ok(modalRootEl.innerHTML.indexOf('Ponte do Abismo') !== -1, 'DM ve os presets na grade');

  var changeEvents = [];
  DND.state.on('change', function (payload) {
    changeEvents.push(payload);
  });

  /* DM loads preset with NPCs */
  var scenesBeforeDm = DND.state.data.mapScenes.length;
  modalRootEl.dispatch('click', { target: makeButtonTarget({ 'data-mp-load': 'ponte_do_abismo' }) });
  assert.strictEqual(DND.state.data.mapScenes.length, scenesBeforeDm + 1, 'Carregar preset adiciona nova cena');
  assert.strictEqual(DND.state.getActiveScene().name, 'Ponte do Abismo', 'Nova cena fica ativa');
  assert.strictEqual(DND.state.getActiveScene().tokens.length, 3, 'Tokens NPC incluidos por padrao');
  assert.strictEqual(DND.state.data.settings.activeTab, 'map', 'activeTab muda para map');
  assert.strictEqual(syncSpies.mapFullPublished, 1, 'publishMapFull chamado');
  assert.strictEqual(modalRootEl.getAttribute('data-owner'), '', 'Modal fecha apos carregar cena');
  assert.strictEqual(modalRootEl.innerHTML, '', 'HTML limpo apos fechar');
  assert.ok(changeEvents.length >= 1, 'Evento change emitido');

  /* DM toggles includeNpcs OFF and loads preset without NPCs */
  uiMapPresets.open();
  modalRootEl.dispatch('change', { target: { id: 'mp-include-npcs', checked: false } });
  modalRootEl.dispatch('click', { target: makeButtonTarget({ 'data-mp-load': 'emboscada_estrada' }) });
  assert.strictEqual(DND.state.getActiveScene().name, 'Emboscada na Estrada');
  assert.strictEqual(DND.state.getActiveScene().tokens.length, 0, 'Toggle desligado cria cena sem NPCs');
  assert.strictEqual(syncSpies.mapFullPublished, 2, 'publishMapFull chamado novamente');

  /* Data-owner hygiene: another modal takes ownership -> close() must NOT clear it */
  uiMapPresets.open();
  assert.strictEqual(modalRootEl.getAttribute('data-owner'), 'mappresets');
  modalRootEl.setAttribute('data-owner', 'tables');
  modalRootEl.innerHTML = '<div id="tables-modal">Tabelas</div>';
  uiMapPresets.close();
  assert.strictEqual(modalRootEl.getAttribute('data-owner'), 'tables', 'close nao limpa outro owner');
  assert.strictEqual(modalRootEl.innerHTML, '<div id="tables-modal">Tabelas</div>', 'innerHTML de outro owner intacto');

  /* Escape key when owned by another modal must NOT clear it */
  global.document.dispatch('keydown', { key: 'Escape', keyCode: 27 });
  assert.strictEqual(modalRootEl.getAttribute('data-owner'), 'tables', 'Escape ignora modal de outro owner');

  /* Escape key when owned by mappresets closes it */
  uiMapPresets.open();
  assert.strictEqual(modalRootEl.getAttribute('data-owner'), 'mappresets');
  global.document.dispatch('keydown', { key: 'Escape', keyCode: 27 });
  assert.strictEqual(modalRootEl.getAttribute('data-owner'), '', 'Escape fecha modal mappresets');
  assert.strictEqual(modalRootEl.innerHTML, '', 'Escape limpa innerHTML de mappresets');

  /* 6. Static Safari 12.1 / ES2017 hygiene check on js/ui-map-presets.js */
  var srcCode = fs.readFileSync(path.join(__dirname, '..', 'js', 'ui-map-presets.js'), 'utf8');
  var bannedChecks = [
    /\?\.(?!\d)/,
    /\?\?/,
    /\.replaceAll\s*\(/,
    /\.at\s*\(/,
    /\bObject\.hasOwn\b/,
    /\bObject\.fromEntries\b/,
    /\bstructuredClone\b/,
    /\brandomUUID\b/,
    /\bAbortSignal\b/,
    /=>/,
    /`/,
    /\bconst\s+/,
    /\blet\s+/,
    /(^|[;{\s])gap\s*:/im
  ];
  for (i = 0; i < bannedChecks.length; i++) {
    assert.strictEqual(bannedChecks[i].test(srcCode), false, 'Padrao banido Safari 12.1 encontrado: ' + bannedChecks[i]);
  }

  console.log('ALL MAP PRESETS TESTS PASSED (6 presets, includeNpcs toggle, JSON round-trip, DM/Player gating, data-owner hygiene, Safari 12.1).');
}

runTests();
