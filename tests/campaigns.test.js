'use strict';

var assert = require('assert');
var fs = require('fs');
var path = require('path');

/* Mock localStorage with full key/length support + QuotaExceededError toggle */
var memStore = {};
var forceQuotaError = false;

global.localStorage = {
  get length() {
    return Object.keys(memStore).length;
  },
  key: function (idx) {
    var keys = Object.keys(memStore);
    return idx >= 0 && idx < keys.length ? keys[idx] : null;
  },
  getItem: function (k) {
    return Object.prototype.hasOwnProperty.call(memStore, k) ? memStore[k] : null;
  },
  setItem: function (k, v) {
    if (forceQuotaError && k === 'dnd55_campaign_slots_v1') {
      var err = new Error('QuotaExceededError: storage quota exceeded');
      err.name = 'QuotaExceededError';
      err.code = 22;
      throw err;
    }
    memStore[k] = String(v);
  },
  removeItem: function (k) {
    delete memStore[k];
  },
  clear: function () {
    memStore = {};
  }
};

/* Minimal DOM mock for modal #extra-modal-root + toast capture */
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
  }
};

var capturedToasts = [];
var toastRootEl = {
  appendChild: function (el) {
    capturedToasts.push(el.textContent);
  },
  removeChild: function () {}
};

global.document = {
  getElementById: function (id) {
    if (id === 'extra-modal-root') return modalRootEl;
    if (id === 'toast-root') return toastRootEl;
    return null;
  },
  createElement: function (tag) {
    return {
      tagName: String(tag || 'DIV').toUpperCase(),
      className: '',
      textContent: '',
      parentNode: null
    };
  },
  addEventListener: function (evName, fn) {
    if (!docListeners[evName]) docListeners[evName] = [];
    docListeners[evName].push(fn);
  }
};

/* Load core modules in browser order */
require(path.join(__dirname, '..', 'js', 'utils.js'));
require(path.join(__dirname, '..', 'js', 'state.js'));

var DND = global.DND;
DND.state.load();

/* Mock sync spy */
var syncStatus = 'offline';
var broadcastCount = 0;
DND.sync = {
  getStatusInfo: function () {
    return {
      status: syncStatus,
      roomCode: syncStatus === 'connected' ? 'MESA99' : '',
      peers: []
    };
  },
  broadcastFullSync: function () {
    broadcastCount += 1;
  }
};

require(path.join(__dirname, '..', 'js', 'ui-campaigns.js'));

var uiCampaigns = DND.uiCampaigns;
var stateMod = DND.state;

function runTests() {
  /* 1. API contract */
  assert.strictEqual(typeof uiCampaigns, 'object', 'DND.uiCampaigns deve existir');
  var requiredFns = [
    'open',
    'close',
    'bindEvents',
    'listSnapshots',
    'saveSnapshot',
    'loadSnapshot',
    'deleteSnapshot',
    'renameSnapshot',
    'createFreshCampaign'
  ];
  var i;
  for (i = 0; i < requiredFns.length; i++) {
    assert.strictEqual(
      typeof uiCampaigns[requiredFns[i]],
      'function',
      'DND.uiCampaigns.' + requiredFns[i] + ' deve ser funcao'
    );
  }

  /* 2. Save & list snapshots */
  stateMod.data.settings.role = 'dm';
  stateMod.data.combat.round = 3;
  stateMod.createScene({ name: 'Cena 2 — Taverna' });
  stateMod.save();

  assert.strictEqual(uiCampaigns.listSnapshots().length, 0, 'Lista inicial deve estar vazia');

  var slot1 = uiCampaigns.saveSnapshot('Pre-Sessao 04 — Masmorra');
  assert.ok(slot1 && slot1.id, 'saveSnapshot deve retornar slot criado com id');
  assert.strictEqual(slot1.name, 'Pre-Sessao 04 — Masmorra');
  assert.strictEqual(typeof slot1.savedAt, 'number', 'savedAt deve ser timestamp numerico');
  assert.strictEqual(slot1.charCount, stateMod.data.characters.length, 'charCount deve refletir personagens');
  assert.strictEqual(slot1.sceneCount, 2, 'sceneCount deve refletir 2 cenas');
  assert.strictEqual(slot1.round, 3, 'round deve refletir rodada atual');
  assert.strictEqual(typeof slot1.jsonStr, 'string', 'jsonStr deve ser string');
  assert.ok(slot1.jsonStr.indexOf('Cena 2 — Taverna') !== -1, 'jsonStr deve vir de stateMod.exportJson()');

  var rawLs = global.localStorage.getItem('dnd55_campaign_slots_v1');
  assert.ok(rawLs && rawLs.indexOf(slot1.id) !== -1, 'Slot deve ser persistido em dnd55_campaign_slots_v1');

  var listAfter1 = uiCampaigns.listSnapshots();
  assert.strictEqual(listAfter1.length, 1);
  assert.strictEqual(listAfter1[0].id, slot1.id);

  /* Empty name fallback */
  var fallbackSlot = uiCampaigns.saveSnapshot('   ');
  assert.ok(fallbackSlot && fallbackSlot.name.indexOf('Snapshot') === 0, 'Nome vazio deve gerar fallback');

  /* 3. Load snapshot + change event + DM broadcastFullSync when connected vs offline */
  var changeEvents = [];
  stateMod.on('change', function (payload) {
    changeEvents.push(payload || {});
  });

  // Modify current state before restoring slot1
  stateMod.data.characters.push(stateMod.createDefaultCharacter({ id: 'char_temp', name: 'Temporario' }));
  stateMod.data.combat.round = 9;
  stateMod.save();
  assert.strictEqual(stateMod.data.characters.length, 3);

  // Offline DM: should NOT broadcastFullSync
  syncStatus = 'offline';
  broadcastCount = 0;
  changeEvents = [];
  var loadedOffline = uiCampaigns.loadSnapshot(slot1.id);
  assert.strictEqual(loadedOffline, true, 'loadSnapshot deve retornar true');
  assert.strictEqual(stateMod.data.characters.length, 2, 'Personagens devem ser restaurados');
  assert.strictEqual(stateMod.data.combat.round, 3, 'Rodada deve ser restaurada');
  assert.strictEqual(stateMod.data.mapScenes.length, 2, 'Cenas devem ser restauradas');
  assert.strictEqual(broadcastCount, 0, 'Nao deve chamar broadcastFullSync quando offline');
  assert.ok(changeEvents.length >= 1, 'Deve emitir evento change ao carregar');

  // Connected DM: MUST call broadcastFullSync
  syncStatus = 'connected';
  broadcastCount = 0;
  var loadedOnline = uiCampaigns.loadSnapshot(slot1.id);
  assert.strictEqual(loadedOnline, true);
  assert.strictEqual(broadcastCount, 1, 'Deve chamar DND.sync.broadcastFullSync() quando DM conectado');

  // Non-existent slot
  assert.strictEqual(uiCampaigns.loadSnapshot('slot_inexistente'), false, 'Slot inexistente deve retornar false');

  // Corrupted JSON slot
  var corruptList = uiCampaigns.listSnapshots();
  corruptList.push({
    id: 'camp_corrupt',
    name: 'Corrompido',
    savedAt: Date.now(),
    charCount: 1,
    sceneCount: 1,
    round: 1,
    jsonStr: '{json_invalido'
  });
  global.localStorage.setItem('dnd55_campaign_slots_v1', JSON.stringify(corruptList));
  assert.strictEqual(uiCampaigns.loadSnapshot('camp_corrupt'), false, 'Snapshot corrompido deve retornar false sem lançar');
  assert.strictEqual(uiCampaigns.deleteSnapshot('camp_corrupt'), true);

  /* 4. Rename & Delete snapshots */
  assert.strictEqual(uiCampaigns.renameSnapshot(slot1.id, '   '), false, 'Renomear com vazio deve falhar');
  assert.strictEqual(uiCampaigns.renameSnapshot('id_nao_existe', 'Novo'), false, 'Renomear inexistente deve falhar');
  assert.strictEqual(uiCampaigns.renameSnapshot(slot1.id, 'Sessao 04 — Chefe Final'), true, 'Renomear valido deve retornar true');

  var renamedList = uiCampaigns.listSnapshots();
  var foundRenamed = null;
  for (i = 0; i < renamedList.length; i++) {
    if (renamedList[i].id === slot1.id) foundRenamed = renamedList[i];
  }
  assert.ok(foundRenamed && foundRenamed.name === 'Sessao 04 — Chefe Final', 'Nome renomeado deve persistir');

  assert.strictEqual(uiCampaigns.deleteSnapshot(fallbackSlot.id), true, 'Excluir slot existente deve retornar true');
  assert.strictEqual(uiCampaigns.deleteSnapshot('id_nao_existe'), false, 'Excluir inexistente deve retornar false');
  assert.strictEqual(uiCampaigns.listSnapshots().length, 1);

  /* 5. createFreshCampaign auto-backup + resetToExamples + new slot */
  stateMod.data.characters.push(stateMod.createDefaultCharacter({ id: 'char_hero_x', name: 'Heroi Unico da Campanha 1' }));
  stateMod.data.combat.round = 7;
  stateMod.save();

  syncStatus = 'connected';
  broadcastCount = 0;
  var freshSlot = uiCampaigns.createFreshCampaign('Campanha 02 — Strahd');
  assert.ok(freshSlot && freshSlot.id, 'createFreshCampaign deve retornar novo slot criado');
  assert.strictEqual(freshSlot.name, 'Campanha 02 — Strahd');
  assert.strictEqual(stateMod.data.characters.length, 2, 'Estado atual deve ter sido resetado para exemplos');
  assert.strictEqual(stateMod.data.combat.round, 1, 'Rodada deve ter sido resetada para 1');
  assert.strictEqual(stateMod.data.mapScenes.length, 1, 'Cenas devem ter sido resetadas para 1 cena padrao');
  assert.strictEqual(broadcastCount, 1, 'createFreshCampaign deve sincronizar quando DM conectado');

  var afterFresh = uiCampaigns.listSnapshots();
  assert.strictEqual(afterFresh[0].id, freshSlot.id, 'Novo slot da campanha deve estar no topo');
  assert.ok(
    afterFresh[1].name.indexOf('Backup Auto (') === 0,
    'Backup automatico deve ser salvo com prefixo "Backup Auto (" antes do reset'
  );
  assert.ok(
    afterFresh[1].jsonStr.indexOf('Heroi Unico da Campanha 1') !== -1,
    'Backup automatico deve preservar os dados da campanha anterior'
  );
  assert.strictEqual(afterFresh[1].round, 7, 'Backup automatico deve registrar rodada 7 anterior');

  // Restore auto-backup and verify old hero returns
  assert.strictEqual(uiCampaigns.loadSnapshot(afterFresh[1].id), true);
  assert.ok(stateMod.getCharacterById('char_hero_x'), 'Carregar Backup Auto deve restaurar campanha anterior');

  /* 6. 8-slot cap */
  global.localStorage.setItem('dnd55_campaign_slots_v1', '[]');
  var savedIds = [];
  for (i = 1; i <= 11; i++) {
    var s = uiCampaigns.saveSnapshot('Slot ' + i);
    assert.ok(s, 'Slot ' + i + ' deve salvar');
    savedIds.push(s.id);
  }
  var cappedList = uiCampaigns.listSnapshots();
  assert.strictEqual(cappedList.length, 8, 'Maximo de 8 slots deve ser respeitado');
  assert.strictEqual(cappedList[0].name, 'Slot 11', 'Mais recente (Slot 11) deve estar em primeiro');
  assert.strictEqual(cappedList[7].name, 'Slot 4', 'Mais antigo mantido deve ser Slot 4 (Slots 1-3 removidos)');

  /* 7. QuotaExceededError handling */
  capturedToasts = [];
  forceQuotaError = true;
  var quotaRes = uiCampaigns.saveSnapshot('Snapshot Que Estoura Cota');
  assert.strictEqual(quotaRes, null, 'saveSnapshot deve retornar null em QuotaExceededError');
  assert.ok(
    capturedToasts.length > 0 && capturedToasts[capturedToasts.length - 1].toLowerCase().indexOf('cheio') !== -1,
    'Deve exibir toast PT-BR amigavel ao atingir cota do localStorage'
  );
  assert.strictEqual(uiCampaigns.listSnapshots().length, 8, 'Slots existentes devem permanecer intactos apos erro de cota');

  // createFreshCampaign must abort BEFORE resetting if auto-backup hits QuotaExceededError
  stateMod.data.combat.round = 12;
  var quotaFresh = uiCampaigns.createFreshCampaign('Nao Deve Resetar');
  assert.strictEqual(quotaFresh, null, 'createFreshCampaign deve retornar null se backup auto falhar por cota');
  assert.strictEqual(stateMod.data.combat.round, 12, 'Campanha atual nao deve ser resetada se o backup falhar');
  forceQuotaError = false;

  /* 8. DM-only gating & Player read-only mode */
  stateMod.data.settings.role = 'player';
  var firstSlotId = uiCampaigns.listSnapshots()[0].id;
  assert.strictEqual(uiCampaigns.saveSnapshot('Tentativa Jogador'), null, 'Jogador nao pode salvar snapshot');
  assert.strictEqual(uiCampaigns.loadSnapshot(firstSlotId), false, 'Jogador nao pode carregar snapshot');
  assert.strictEqual(uiCampaigns.renameSnapshot(firstSlotId, 'Hack'), false, 'Jogador nao pode renomear snapshot');
  assert.strictEqual(uiCampaigns.deleteSnapshot(firstSlotId), false, 'Jogador nao pode excluir snapshot');
  assert.strictEqual(uiCampaigns.createFreshCampaign('Hack'), null, 'Jogador nao pode criar nova campanha');

  uiCampaigns.open();
  assert.strictEqual(modalRootEl.getAttribute('data-owner'), 'campaigns');
  assert.ok(modalRootEl.innerHTML.indexOf('Modo Jogador (Somente Leitura)') !== -1, 'Jogador deve ver aviso somente leitura');
  assert.strictEqual(modalRootEl.innerHTML.indexOf('data-camp-load='), -1, 'Jogador nao deve ver botao Carregar');
  assert.strictEqual(modalRootEl.innerHTML.indexOf('data-camp-delete='), -1, 'Jogador nao deve ver botao Excluir');
  assert.strictEqual(modalRootEl.innerHTML.indexOf('data-camp-save='), -1, 'Jogador nao deve ver form de salvar');
  assert.strictEqual(modalRootEl.innerHTML.indexOf('data-camp-toggle-fresh='), -1, 'Jogador nao deve ver Nova Campanha');
  assert.ok(modalRootEl.innerHTML.indexOf('data-camp-download=') !== -1, 'Jogador ainda pode baixar .json somente leitura');

  /* 9. DM Modal UI + XSS escaping + data-owner="campaigns" hygiene */
  stateMod.data.settings.role = 'dm';
  var xssSlot = uiCampaigns.saveSnapshot('<img src=x onerror=alert(1)> Campanha');
  assert.ok(xssSlot);

  uiCampaigns.open();
  assert.strictEqual(modalRootEl.getAttribute('data-owner'), 'campaigns', 'open deve definir data-owner="campaigns"');
  assert.ok(modalRootEl.innerHTML.indexOf('modal-backdrop') !== -1, 'Deve renderizar modal-backdrop');
  assert.ok(modalRootEl.innerHTML.indexOf('Campanhas &amp; Snapshots') !== -1, 'Deve renderizar titulo do modal');
  assert.ok(modalRootEl.innerHTML.indexOf('personagens') !== -1 || modalRootEl.innerHTML.indexOf('personagem') !== -1, 'Deve exibir contagem de personagens');
  assert.ok(modalRootEl.innerHTML.indexOf('cena') !== -1, 'Deve exibir contagem de cenas');
  assert.ok(modalRootEl.innerHTML.indexOf('KB') !== -1, 'Deve exibir estimativa de uso do localStorage em KB');
  assert.ok(modalRootEl.innerHTML.indexOf('Nova Campanha (com Backup Automático)') !== -1, 'Deve exibir botao Nova Campanha');
  assert.ok(modalRootEl.innerHTML.indexOf('data-camp-load=') !== -1, 'DM deve ver botao Carregar');
  assert.ok(modalRootEl.innerHTML.indexOf('data-camp-rename-open=') !== -1, 'DM deve ver botao Renomear');
  assert.ok(modalRootEl.innerHTML.indexOf('data-camp-download=') !== -1, 'DM deve ver botao Baixar .json');
  assert.ok(modalRootEl.innerHTML.indexOf('data-camp-delete=') !== -1, 'DM deve ver botao Excluir');
  assert.strictEqual(modalRootEl.innerHTML.indexOf('<img src=x'), -1, 'HTML hostil em nome de snapshot deve ser escapado');
  assert.ok(modalRootEl.innerHTML.indexOf('&lt;img src=x') !== -1, 'Nome escapado deve estar presente');

  // If another modal owns #extra-modal-root, close() must NOT clear it
  modalRootEl.setAttribute('data-owner', 'tables');
  modalRootEl.innerHTML = '<div id="other-modal">Outro Modal</div>';
  uiCampaigns.close();
  assert.strictEqual(modalRootEl.getAttribute('data-owner'), 'tables', 'close nao deve limpar modal de outro owner');
  assert.strictEqual(modalRootEl.innerHTML, '<div id="other-modal">Outro Modal</div>', 'innerHTML de outro owner deve permanecer intacto');

  // When owned by campaigns, close() clears it
  uiCampaigns.open();
  assert.strictEqual(modalRootEl.getAttribute('data-owner'), 'campaigns');
  uiCampaigns.close();
  assert.strictEqual(modalRootEl.getAttribute('data-owner'), '', 'close deve limpar data-owner quando owner e campaigns');
  assert.strictEqual(modalRootEl.innerHTML, '', 'close deve limpar innerHTML quando owner e campaigns');

  // bindEvents() delegation & owner isolation
  uiCampaigns.bindEvents();
  uiCampaigns.bindEvents(); // idempotent
  assert.strictEqual(modalListeners.click.length, 1, 'bindEvents deve ser idempotente');

  uiCampaigns.open();
  assert.strictEqual(modalRootEl.getAttribute('data-owner'), 'campaigns');
  // Clicking close button closes campaigns modal
  var closeBtn = {
    tagName: 'BUTTON',
    parentNode: modalRootEl,
    getAttribute: function (k) { return k === 'data-camp-close' ? '1' : null; }
  };
  modalListeners.click[0]({ target: closeBtn });
  assert.strictEqual(modalRootEl.getAttribute('data-owner'), '', 'Clique em data-camp-close deve fechar modal');

  // Clicking close button when another owner is active is ignored
  modalRootEl.setAttribute('data-owner', 'tables');
  modalRootEl.innerHTML = '<div>Tables</div>';
  modalListeners.click[0]({ target: closeBtn });
  assert.strictEqual(modalRootEl.getAttribute('data-owner'), 'tables', 'Clique quando outro owner ativo deve ser ignorado');
  assert.strictEqual(modalRootEl.innerHTML, '<div>Tables</div>');

  // Escape key closes modal when owned by campaigns
  uiCampaigns.open();
  assert.strictEqual(modalRootEl.getAttribute('data-owner'), 'campaigns');
  docListeners.keydown[0]({ key: 'Escape', keyCode: 27 });
  assert.strictEqual(modalRootEl.getAttribute('data-owner'), '', 'Tecla Escape deve fechar modal');

  /* 10. Static Safari 12.1 / ES2017 syntax hygiene check on js/ui-campaigns.js */
  var src = fs.readFileSync(path.join(__dirname, '..', 'js', 'ui-campaigns.js'), 'utf8');
  var banned = [
    { label: 'optional chaining', re: /\?\.(?!\d)/ },
    { label: 'nullish coalescing', re: /\?\?/ },
    { label: 'replaceAll', re: /\.replaceAll\s*\(/ },
    { label: '.at(', re: /\.at\s*\(/ },
    { label: 'Object.hasOwn', re: /\bObject\.hasOwn\b/ },
    { label: 'Object.fromEntries', re: /\bObject\.fromEntries\b/ },
    { label: 'structuredClone', re: /\bstructuredClone\b/ },
    { label: 'randomUUID', re: /\brandomUUID\b/ },
    { label: 'AbortSignal', re: /\bAbortSignal\b/ },
    { label: 'arrow function', re: /=>/ },
    { label: 'template literal', re: /`/ },
    { label: 'const declaration', re: /\bconst\b/ },
    { label: 'let declaration', re: /\blet\b/ }
  ];
  for (i = 0; i < banned.length; i++) {
    assert.strictEqual(
      banned[i].re.test(src),
      false,
      'Token proibido para Safari 12.1 encontrado em js/ui-campaigns.js: ' + banned[i].label
    );
  }

  console.log('ALL CAMPAIGNS TESTS PASSED (CRUD, auto-backup fresh campaign, sync broadcast, 8-slot cap, QuotaExceededError, role gating, XSS, modal data-owner hygiene, Safari 12.1 audit).');
}

runTests();
