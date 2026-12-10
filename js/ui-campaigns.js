/* ==========================================================================
   Gerenciador de Campanhas & Snapshots (Compatível com Safari 12.1 / iOS 12)
   ========================================================================== */
(function (root) {
  'use strict';

  var DND = root.DND = root.DND || {};
  var utils = DND.utils;
  var stateMod = DND.state;

  var STORAGE_KEY = 'dnd55_campaign_slots_v1';
  var MAX_SLOTS = 8;
  var QUOTA_LIMIT_KB = 5120;

  var uiState = {
    isOpen: false,
    draftName: '',
    showFreshForm: false,
    draftFreshName: '',
    renamingId: '',
    renameDraft: '',
    confirmAction: null
  };

  var eventsBound = false;

  function isDmRole() {
    return Boolean(stateMod && stateMod.data && stateMod.data.settings && stateMod.data.settings.role === 'dm');
  }

  function pad2(n) {
    var s = String(n);
    return s.length < 2 ? ('0' + s) : s;
  }

  function formatSavedAt(ts) {
    var d = new Date(ts || Date.now());
    if (isNaN(d.getTime())) {
      return '--/-- --:--';
    }
    return pad2(d.getDate()) + '/' + pad2(d.getMonth() + 1) + ' ' + pad2(d.getHours()) + ':' + pad2(d.getMinutes());
  }

  function round1(num) {
    return Math.round(num * 10) / 10;
  }

  function estimateJsonKb(jsonStr) {
    var str = String(jsonStr || '');
    return round1((str.length * 2) / 1024);
  }

  function estimateStorageUsageKb() {
    var totalChars = 0;
    try {
      if (typeof localStorage !== 'undefined' && localStorage) {
        if (typeof localStorage.length === 'number' && typeof localStorage.key === 'function') {
          for (var i = 0; i < localStorage.length; i++) {
            var k = localStorage.key(i);
            if (k !== null && k !== undefined) {
              var v = localStorage.getItem(k);
              totalChars += String(k).length + (v ? String(v).length : 0);
            }
          }
        } else {
          var knownKeys = [
            'dnd55_mesa_state_v1',
            'dnd55_mesa_dm_notes_v1',
            STORAGE_KEY,
            'dnd55_custom_tables_v1',
            'dnd55_macros_v1'
          ];
          for (var j = 0; j < knownKeys.length; j++) {
            var val = utils.lsGet(knownKeys[j], '');
            if (val) {
              totalChars += knownKeys[j].length + String(val).length;
            }
          }
        }
      }
    } catch (e) {
      totalChars = 0;
    }
    return round1((totalChars * 2) / 1024);
  }

  function getCurrentCampaignStats() {
    var data = (stateMod && stateMod.data) || {};
    var chars = Array.isArray(data.characters) ? data.characters : [];
    var scenes = Array.isArray(data.mapScenes) ? data.mapScenes : [];
    var sceneCount = scenes.length > 0 ? scenes.length : (data.map ? 1 : 0);
    var round = (data.combat && data.combat.round) ? utils.toInt(data.combat.round, 1) : 1;
    return {
      charCount: chars.length,
      sceneCount: sceneCount,
      round: round,
      storageKb: estimateStorageUsageKb()
    };
  }

  function normalizeSlot(raw) {
    if (!raw || typeof raw !== 'object') return null;
    if (typeof raw.jsonStr !== 'string' || !raw.jsonStr) return null;
    var name = String(raw.name || '').trim();
    if (!name) name = 'Snapshot sem nome';
    return {
      id: raw.id ? String(raw.id) : utils.uid('camp'),
      name: name,
      savedAt: utils.toInt(raw.savedAt, Date.now()),
      charCount: Math.max(0, utils.toInt(raw.charCount, 0)),
      sceneCount: Math.max(0, utils.toInt(raw.sceneCount, 0)),
      round: Math.max(1, utils.toInt(raw.round, 1)),
      jsonStr: raw.jsonStr
    };
  }

  function listSnapshots() {
    var raw = utils.lsGet(STORAGE_KEY, '[]');
    if (!raw) return [];
    try {
      var parsed = JSON.parse(raw);
      if (!Array.isArray(parsed)) return [];
      var out = [];
      for (var i = 0; i < parsed.length && out.length < MAX_SLOTS; i++) {
        var norm = normalizeSlot(parsed[i]);
        if (norm) out.push(norm);
      }
      return out;
    } catch (e) {
      return [];
    }
  }

  function persistSlots(slots) {
    var safeSlots = Array.isArray(slots) ? slots.slice(0, MAX_SLOTS) : [];
    var serialized;
    try {
      serialized = JSON.stringify(safeSlots);
    } catch (serErr) {
      utils.showToast('Erro ao serializar snapshots da campanha.');
      return false;
    }
    var ok = false;
    try {
      ok = Boolean(utils.lsSet(STORAGE_KEY, serialized));
    } catch (err) {
      ok = false;
    }
    if (!ok) {
      utils.showToast('Armazenamento local cheio (limite de ~5 MB do Safari). Exclua snapshots antigos ou baixe em .json antes de salvar.');
      return false;
    }
    return true;
  }

  function broadcastIfDmConnected() {
    if (!isDmRole()) return false;
    if (!DND.sync || typeof DND.sync.broadcastFullSync !== 'function') return false;
    var connected = false;
    try {
      if (typeof DND.sync.getStatusInfo === 'function') {
        var info = DND.sync.getStatusInfo();
        connected = Boolean(info && info.status === 'connected');
      } else if (typeof DND.sync.isConnected === 'function') {
        connected = Boolean(DND.sync.isConnected());
      } else if (DND.sync.isConnected === true) {
        connected = true;
      }
    } catch (e) {
      connected = false;
    }
    if (connected) {
      DND.sync.broadcastFullSync();
      return true;
    }
    return false;
  }

  function saveSnapshot(name) {
    if (!isDmRole()) {
      utils.showToast('Apenas o Mestre (DM) pode salvar snapshots.');
      return null;
    }
    if (!stateMod || typeof stateMod.exportJson !== 'function') {
      return null;
    }
    var jsonStr;
    try {
      jsonStr = stateMod.exportJson();
    } catch (e) {
      utils.showToast('Falha ao gerar backup da campanha.');
      return null;
    }

    var now = Date.now();
    var stats = getCurrentCampaignStats();
    var cleanName = String(name || '').trim();
    if (!cleanName) {
      cleanName = 'Snapshot ' + formatSavedAt(now);
    }

    var slot = {
      id: utils.uid('camp'),
      name: cleanName,
      savedAt: now,
      charCount: stats.charCount,
      sceneCount: stats.sceneCount,
      round: stats.round,
      jsonStr: jsonStr
    };

    var slots = listSnapshots();
    slots.unshift(slot);
    var trimmed = slots.length > MAX_SLOTS;
    if (trimmed) {
      slots = slots.slice(0, MAX_SLOTS);
    }

    if (!persistSlots(slots)) {
      return null;
    }

    if (uiState.isOpen) {
      render();
    }
    return slot;
  }

  function findSlotById(slotId) {
    if (!slotId) return null;
    var slots = listSnapshots();
    for (var i = 0; i < slots.length; i++) {
      if (slots[i].id === slotId) return slots[i];
    }
    return null;
  }

  function loadSnapshot(slotId) {
    if (!isDmRole()) {
      utils.showToast('Apenas o Mestre (DM) pode carregar snapshots.');
      return false;
    }
    var slot = findSlotById(slotId);
    if (!slot || !slot.jsonStr) {
      utils.showToast('Snapshot não encontrado.');
      return false;
    }
    try {
      stateMod.importJson(slot.jsonStr);
    } catch (err) {
      var msg = (err && err.message) ? err.message : 'JSON inválido';
      utils.showToast('Erro ao carregar snapshot: ' + msg);
      return false;
    }

    var synced = broadcastIfDmConnected();
    if (typeof stateMod.emit === 'function') {
      stateMod.emit('change', { source: 'campaign_load', slotId: slot.id });
    }

    uiState.confirmAction = null;
    uiState.renamingId = '';
    uiState.renameDraft = '';

    utils.showToast(
      synced
        ? ('Snapshot "' + slot.name + '" carregado e sincronizado com a mesa!')
        : ('Snapshot "' + slot.name + '" carregado!')
    );

    if (uiState.isOpen) {
      render();
    }
    return true;
  }

  function renameSnapshot(slotId, newName) {
    if (!isDmRole()) {
      utils.showToast('Apenas o Mestre (DM) pode renomear snapshots.');
      return false;
    }
    var cleanName = String(newName || '').trim();
    if (!slotId || !cleanName) {
      return false;
    }
    var slots = listSnapshots();
    var found = false;
    for (var i = 0; i < slots.length; i++) {
      if (slots[i].id === slotId) {
        slots[i].name = cleanName;
        found = true;
        break;
      }
    }
    if (!found) return false;
    if (!persistSlots(slots)) return false;

    if (uiState.renamingId === slotId) {
      uiState.renamingId = '';
      uiState.renameDraft = '';
    }
    if (uiState.isOpen) {
      render();
    }
    return true;
  }

  function deleteSnapshot(slotId) {
    if (!isDmRole()) {
      utils.showToast('Apenas o Mestre (DM) pode excluir snapshots.');
      return false;
    }
    if (!slotId) return false;
    var slots = listSnapshots();
    var next = [];
    var removed = false;
    for (var i = 0; i < slots.length; i++) {
      if (slots[i].id === slotId) {
        removed = true;
      } else {
        next.push(slots[i]);
      }
    }
    if (!removed) return false;
    if (!persistSlots(next)) return false;

    if (uiState.renamingId === slotId) {
      uiState.renamingId = '';
      uiState.renameDraft = '';
    }
    if (uiState.confirmAction && uiState.confirmAction.id === slotId) {
      uiState.confirmAction = null;
    }
    if (uiState.isOpen) {
      render();
    }
    return true;
  }

  function createFreshCampaign(name) {
    if (!isDmRole()) {
      utils.showToast('Apenas o Mestre (DM) pode iniciar uma nova campanha.');
      return null;
    }
    var time = utils.formatTime(Date.now());
    var backupSlot = saveSnapshot('Backup Auto (' + time + ')');
    if (!backupSlot) {
      utils.showToast('Backup automático falhou por falta de espaço. A campanha atual foi preservada.');
      return null;
    }

    stateMod.resetToExamples();

    var campaignName = String(name || '').trim();
    if (!campaignName) {
      campaignName = 'Nova Campanha (' + time + ')';
    }
    var newSlot = saveSnapshot(campaignName);
    broadcastIfDmConnected();

    uiState.showFreshForm = false;
    uiState.draftFreshName = '';
    uiState.confirmAction = null;

    if (newSlot) {
      utils.showToast('Nova campanha "' + newSlot.name + '" criada! Backup automático salvo.');
    } else {
      utils.showToast('Campanha reiniciada (backup automático preservado), mas não houve espaço para salvar o novo slot.');
    }

    if (uiState.isOpen) {
      render();
    }
    return newSlot;
  }

  function slugifyFilename(name) {
    var base = String(name || 'snapshot-campanha')
      .toLowerCase()
      .replace(/[áàâãä]/g, 'a')
      .replace(/[éèêë]/g, 'e')
      .replace(/[íìîï]/g, 'i')
      .replace(/[óòôõö]/g, 'o')
      .replace(/[úùûü]/g, 'u')
      .replace(/ç/g, 'c')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '');
    if (!base) base = 'snapshot-campanha';
    if (base.length > 48) base = base.slice(0, 48);
    return base + '.json';
  }

  function downloadSnapshot(slotId) {
    var slot = findSlotById(slotId);
    if (!slot || !slot.jsonStr) {
      utils.showToast('Snapshot não encontrado para download.');
      return false;
    }
    if (typeof document === 'undefined' || typeof Blob === 'undefined' || typeof URL === 'undefined' || !URL.createObjectURL) {
      utils.showToast('Download de arquivo indisponível neste ambiente.');
      return false;
    }
    var filename = slugifyFilename(slot.name);
    var blob = new Blob([slot.jsonStr], { type: 'application/json' });
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(function () {
      URL.revokeObjectURL(url);
    }, 1000);
    utils.showToast('Download iniciado: ' + filename);
    return true;
  }

  function open() {
    uiState.isOpen = true;
    uiState.confirmAction = null;
    render();
  }

  function close() {
    uiState.isOpen = false;
    uiState.confirmAction = null;
    uiState.renamingId = '';
    uiState.renameDraft = '';
    uiState.showFreshForm = false;
    render();
  }

  function renderSlotCard(slot, isDm) {
    var safeId = utils.escapeHtml(slot.id);
    var sizeKb = estimateJsonKb(slot.jsonStr);
    var isRenaming = isDm && uiState.renamingId === slot.id;
    var isConfirmLoad = isDm && uiState.confirmAction && uiState.confirmAction.type === 'load' && uiState.confirmAction.id === slot.id;
    var isConfirmDelete = isDm && uiState.confirmAction && uiState.confirmAction.type === 'delete' && uiState.confirmAction.id === slot.id;

    var charLabel = slot.charCount === 1 ? '1 personagem' : (slot.charCount + ' personagens');
    var sceneLabel = slot.sceneCount === 1 ? '1 cena' : (slot.sceneCount + ' cenas');

    var headerHtml = '';
    if (isRenaming) {
      headerHtml = '' +
        '<div class="row-wrap" style="margin-bottom:6px; align-items:center;">' +
          '<input id="camp-rename-input" type="text" value="' + utils.escapeHtml(uiState.renameDraft) + '" placeholder="Novo nome do snapshot" style="flex:1; min-width:160px;">' +
          '<button type="button" class="btn btn-xs btn-primary" data-camp-rename-save="' + safeId + '">Salvar</button>' +
          '<button type="button" class="btn btn-xs btn-ghost" data-camp-rename-cancel="1">Cancelar</button>' +
        '</div>';
    } else {
      headerHtml = '' +
        '<div class="row-between" style="flex-wrap:wrap; margin-bottom:4px;">' +
          '<strong>' + utils.escapeHtml(slot.name) + '</strong>' +
          '<span class="muted" style="font-size:12px;">' + utils.escapeHtml(formatSavedAt(slot.savedAt)) + ' &bull; ' + sizeKb + ' KB</span>' +
        '</div>';
    }

    var metaHtml = '' +
      '<div class="row-wrap" style="margin-bottom:8px;">' +
        '<span class="badge">' + utils.escapeHtml(charLabel) + '</span>' +
        '<span class="badge">' + utils.escapeHtml(sceneLabel) + '</span>' +
        '<span class="badge badge-gold">Rodada ' + slot.round + '</span>' +
      '</div>';

    var actionsHtml = '';
    if (isConfirmLoad) {
      actionsHtml = '' +
        '<div class="row-wrap" style="align-items:center;">' +
          '<span class="muted" style="font-size:12px;">Substituir a campanha atual por este snapshot?</span>' +
          '<button type="button" class="btn btn-xs btn-primary" data-camp-confirm-load="' + safeId + '">Confirmar Carregar</button>' +
          '<button type="button" class="btn btn-xs btn-ghost" data-camp-cancel-confirm="1">Cancelar</button>' +
        '</div>';
    } else if (isConfirmDelete) {
      actionsHtml = '' +
        '<div class="row-wrap" style="align-items:center;">' +
          '<span class="muted" style="font-size:12px;">Excluir permanentemente este snapshot?</span>' +
          '<button type="button" class="btn btn-xs btn-danger" data-camp-confirm-delete="' + safeId + '">Confirmar Excluir</button>' +
          '<button type="button" class="btn btn-xs btn-ghost" data-camp-cancel-confirm="1">Cancelar</button>' +
        '</div>';
    } else {
      actionsHtml = '<div class="row-wrap">';
      if (isDm) {
        actionsHtml += '<button type="button" class="btn btn-xs btn-primary" data-camp-load="' + safeId + '">&#128194; Carregar</button>';
        actionsHtml += '<button type="button" class="btn btn-xs btn-ghost" data-camp-rename-open="' + safeId + '">&#9999;&#65039; Renomear</button>';
      }
      actionsHtml += '<button type="button" class="btn btn-xs btn-ghost" data-camp-download="' + safeId + '">&#128229; Baixar .json</button>';
      if (isDm) {
        actionsHtml += '<button type="button" class="btn btn-xs btn-danger" data-camp-delete="' + safeId + '">&#128465;&#65039; Excluir</button>';
      }
      actionsHtml += '</div>';
    }

    return '' +
      '<div class="entry-card" style="margin-bottom:8px;">' +
        headerHtml +
        metaHtml +
        actionsHtml +
      '</div>';
  }

  function renderFreshCampaignSection() {
    if (!uiState.showFreshForm) {
      return '' +
        '<div class="row-between" style="flex-wrap:wrap; margin-top:10px; padding-top:10px; border-top:1px solid var(--border-color);">' +
          '<span class="muted" style="font-size:12px;">Deseja começar outra aventura sem perder a atual?</span>' +
          '<button type="button" class="btn btn-sm btn-ghost" data-camp-toggle-fresh="1">&#10024; Nova Campanha (com Backup Automático)</button>' +
        '</div>';
    }

    return '' +
      '<div class="card" style="background-color:var(--bg-elevated); margin-top:10px; border-color:var(--accent-primary);">' +
        '<div class="row-between" style="margin-bottom:6px;">' +
          '<strong>&#10024; Iniciar Nova Campanha</strong>' +
          '<button type="button" class="btn btn-xs btn-ghost" data-camp-toggle-fresh="1">Cancelar</button>' +
        '</div>' +
        '<div class="muted" style="font-size:12px; margin-bottom:8px;">Um backup automático da campanha atual será salvo antes de reiniciar a mesa para os exemplos iniciais.</div>' +
        '<div class="row-wrap" style="align-items:center;">' +
          '<input id="camp-fresh-name" type="text" value="' + utils.escapeHtml(uiState.draftFreshName) + '" placeholder="Ex: Campanha 02 — Maldição de Strahd" style="flex:1; min-width:180px;">' +
          '<button type="button" class="btn btn-sm btn-primary" data-camp-create-fresh="1">Criar com Backup Auto</button>' +
        '</div>' +
      '</div>';
  }

  function render() {
    if (typeof document === 'undefined') return;
    var rootEl = document.getElementById('extra-modal-root');
    if (!rootEl) return;

    if (!uiState.isOpen) {
      if (rootEl.getAttribute('data-owner') === 'campaigns') {
        rootEl.innerHTML = '';
        rootEl.setAttribute('data-owner', '');
      }
      return;
    }

    rootEl.setAttribute('data-owner', 'campaigns');
    var isDm = isDmRole();
    var stats = getCurrentCampaignStats();
    var slots = listSnapshots();
    var quotaPct = utils.clampNum(Math.round((stats.storageKb / QUOTA_LIMIT_KB) * 100), 0, 100);
    var quotaBadgeCls = quotaPct >= 80 ? 'badge badge-danger' : (quotaPct >= 55 ? 'badge badge-gold' : 'badge');

    var curCharLabel = stats.charCount === 1 ? '1 personagem' : (stats.charCount + ' personagens');
    var curSceneLabel = stats.sceneCount === 1 ? '1 cena' : (stats.sceneCount + ' cenas');

    var roleNoticeHtml = '';
    if (!isDm) {
      roleNoticeHtml = '' +
        '<div class="entry-card" style="margin-bottom:10px; border-color:var(--accent-primary);">' +
          '<strong>Modo Jogador (Somente Leitura)</strong>' +
          '<div class="muted" style="font-size:12px; margin-top:4px;">Apenas o Mestre (DM) pode salvar, carregar, renomear, excluir ou criar novas campanhas. Você pode apenas consultar ou baixar backups locais em .json.</div>' +
        '</div>';
    }

    var statsHtml = '' +
      '<div class="card" style="background-color:var(--bg-elevated); margin-bottom:10px;">' +
        '<div class="row-between" style="flex-wrap:wrap; margin-bottom:6px;">' +
          '<strong>Campanha Atual</strong>' +
          '<span class="' + quotaBadgeCls + '">localStorage: ~' + stats.storageKb + ' KB / ' + QUOTA_LIMIT_KB + ' KB (' + quotaPct + '%)</span>' +
        '</div>' +
        '<div class="row-wrap">' +
          '<span class="badge">' + utils.escapeHtml(curCharLabel) + '</span>' +
          '<span class="badge">' + utils.escapeHtml(curSceneLabel) + '</span>' +
          '<span class="badge badge-gold">Rodada ' + stats.round + '</span>' +
          '<span class="badge">Slots: ' + slots.length + '/' + MAX_SLOTS + '</span>' +
        '</div>' +
      '</div>';

    var saveFormHtml = '';
    if (isDm) {
      saveFormHtml = '' +
        '<div class="card" style="background-color:var(--bg-elevated); margin-bottom:10px;">' +
          '<div class="field-group" style="margin-bottom:6px;">' +
            '<label class="field-label" for="camp-snapshot-name">Salvar Snapshot da Campanha Atual</label>' +
            '<div class="row-wrap" style="align-items:center;">' +
              '<input id="camp-snapshot-name" type="text" value="' + utils.escapeHtml(uiState.draftName) + '" placeholder="Ex: Pré-Sessão 04 — Masmorra" style="flex:1; min-width:180px;">' +
              '<button type="button" class="btn btn-sm btn-primary" data-camp-save="1">&#128190; Salvar Snapshot</button>' +
            '</div>' +
          '</div>' +
          '<div class="muted" style="font-size:12px;">Mantém até ' + MAX_SLOTS + ' slots locais (protege a cota de 5 MB do Safari). Ao passar de ' + MAX_SLOTS + ', o mais antigo é substituído.</div>' +
          renderFreshCampaignSection() +
        '</div>';
    }

    var listHtml = '';
    if (slots.length === 0) {
      listHtml = '' +
        '<div class="entry-card" style="text-align:center; padding:14px;">' +
          '<span class="muted">Nenhum snapshot salvo ainda. Salve o estado atual para criar um ponto de restauração rápido.</span>' +
        '</div>';
    } else {
      for (var i = 0; i < slots.length; i++) {
        listHtml += renderSlotCard(slots[i], isDm);
      }
    }

    rootEl.innerHTML = '' +
      '<div class="modal-backdrop" id="extra-modal-backdrop">' +
        '<div class="modal-box modal-box-wide" role="dialog" aria-modal="true" aria-label="Campanhas e Snapshots">' +
          '<div class="modal-header">' +
            '<h3 class="card-title">&#128450; Campanhas &amp; Snapshots</h3>' +
            '<button type="button" class="btn btn-xs btn-ghost" data-camp-close="1">&#10005;</button>' +
          '</div>' +
          roleNoticeHtml +
          statsHtml +
          saveFormHtml +
          '<div style="margin-bottom:6px;"><strong>Snapshots Salvos (' + slots.length + '/' + MAX_SLOTS + ')</strong></div>' +
          '<div class="compendium-results" style="max-height:280px;">' +
            listHtml +
          '</div>' +
        '</div>' +
      '</div>';
  }

  function handleSaveFromForm() {
    if (!isDmRole()) return;
    var inp = document.getElementById('camp-snapshot-name');
    var nameVal = inp ? inp.value : uiState.draftName;
    var prevCount = listSnapshots().length;
    var created = saveSnapshot(nameVal);
    if (created) {
      uiState.draftName = '';
      if (prevCount >= MAX_SLOTS) {
        utils.showToast('Snapshot "' + created.name + '" salvo! (Limite de ' + MAX_SLOTS + ' slots: o mais antigo foi removido.)');
      } else {
        utils.showToast('Snapshot "' + created.name + '" salvo!');
      }
      render();
    }
  }

  function handleCreateFreshFromForm() {
    if (!isDmRole()) return;
    var inp = document.getElementById('camp-fresh-name');
    var freshVal = inp ? inp.value : uiState.draftFreshName;
    createFreshCampaign(freshVal);
  }

  function bindEvents() {
    if (typeof document === 'undefined' || eventsBound) return;
    var rootEl = document.getElementById('extra-modal-root');
    if (!rootEl) return;
    eventsBound = true;

    rootEl.addEventListener('click', function (ev) {
      if (rootEl.getAttribute('data-owner') !== 'campaigns') return;

      if (ev.target && ev.target.id === 'extra-modal-backdrop') {
        close();
        return;
      }

      var t = ev.target;
      while (t && t !== rootEl && t.tagName !== 'BUTTON') {
        t = t.parentNode;
      }
      if (!t || t.tagName !== 'BUTTON') return;

      if (t.getAttribute('data-camp-close')) {
        close();
        return;
      }

      if (t.getAttribute('data-camp-save')) {
        handleSaveFromForm();
        return;
      }

      if (t.getAttribute('data-camp-toggle-fresh')) {
        if (!isDmRole()) return;
        uiState.showFreshForm = !uiState.showFreshForm;
        uiState.confirmAction = null;
        render();
        return;
      }

      if (t.getAttribute('data-camp-create-fresh')) {
        handleCreateFreshFromForm();
        return;
      }

      var dlId = t.getAttribute('data-camp-download');
      if (dlId) {
        downloadSnapshot(dlId);
        return;
      }

      var loadId = t.getAttribute('data-camp-load');
      if (loadId) {
        if (!isDmRole()) return;
        uiState.confirmAction = { type: 'load', id: loadId };
        uiState.renamingId = '';
        render();
        return;
      }

      var confirmLoadId = t.getAttribute('data-camp-confirm-load');
      if (confirmLoadId) {
        loadSnapshot(confirmLoadId);
        return;
      }

      var delId = t.getAttribute('data-camp-delete');
      if (delId) {
        if (!isDmRole()) return;
        uiState.confirmAction = { type: 'delete', id: delId };
        uiState.renamingId = '';
        render();
        return;
      }

      var confirmDelId = t.getAttribute('data-camp-confirm-delete');
      if (confirmDelId) {
        if (deleteSnapshot(confirmDelId)) {
          utils.showToast('Snapshot excluído.');
        }
        return;
      }

      if (t.getAttribute('data-camp-cancel-confirm')) {
        uiState.confirmAction = null;
        render();
        return;
      }

      var renameOpenId = t.getAttribute('data-camp-rename-open');
      if (renameOpenId) {
        if (!isDmRole()) return;
        var targetSlot = findSlotById(renameOpenId);
        if (targetSlot) {
          uiState.renamingId = targetSlot.id;
          uiState.renameDraft = targetSlot.name;
          uiState.confirmAction = null;
          render();
        }
        return;
      }

      var renameSaveId = t.getAttribute('data-camp-rename-save');
      if (renameSaveId) {
        if (!isDmRole()) return;
        var renInp = document.getElementById('camp-rename-input');
        var newVal = renInp ? renInp.value : uiState.renameDraft;
        if (renameSnapshot(renameSaveId, newVal)) {
          utils.showToast('Snapshot renomeado!');
        } else {
          utils.showToast('Informe um nome válido para renomear.');
        }
        return;
      }

      if (t.getAttribute('data-camp-rename-cancel')) {
        uiState.renamingId = '';
        uiState.renameDraft = '';
        render();
      }
    });

    rootEl.addEventListener('input', function (ev) {
      if (rootEl.getAttribute('data-owner') !== 'campaigns') return;
      if (!ev.target) return;
      if (ev.target.id === 'camp-snapshot-name') {
        uiState.draftName = ev.target.value;
      } else if (ev.target.id === 'camp-fresh-name') {
        uiState.draftFreshName = ev.target.value;
      } else if (ev.target.id === 'camp-rename-input') {
        uiState.renameDraft = ev.target.value;
      }
    });

    rootEl.addEventListener('keydown', function (ev) {
      if (rootEl.getAttribute('data-owner') !== 'campaigns') return;
      if (!ev || (ev.key !== 'Enter' && ev.keyCode !== 13)) return;
      if (!ev.target) return;
      if (ev.target.id === 'camp-snapshot-name') {
        ev.preventDefault();
        handleSaveFromForm();
      } else if (ev.target.id === 'camp-fresh-name') {
        ev.preventDefault();
        handleCreateFreshFromForm();
      } else if (ev.target.id === 'camp-rename-input' && uiState.renamingId) {
        ev.preventDefault();
        if (renameSnapshot(uiState.renamingId, ev.target.value)) {
          utils.showToast('Snapshot renomeado!');
        } else {
          utils.showToast('Informe um nome válido para renomear.');
        }
      }
    });

    document.addEventListener('keydown', function (ev) {
      if (!uiState.isOpen) return;
      if (rootEl.getAttribute('data-owner') !== 'campaigns') return;
      if (ev.key === 'Escape' || ev.keyCode === 27) {
        close();
      }
    });
  }

  DND.uiCampaigns = {
    open: open,
    close: close,
    bindEvents: bindEvents,
    listSnapshots: listSnapshots,
    saveSnapshot: saveSnapshot,
    loadSnapshot: loadSnapshot,
    deleteSnapshot: deleteSnapshot,
    renameSnapshot: renameSnapshot,
    createFreshCampaign: createFreshCampaign,
    downloadSnapshot: downloadSnapshot,
    estimateStorageUsageKb: estimateStorageUsageKb,
    STORAGE_KEY: STORAGE_KEY,
    MAX_SLOTS: MAX_SLOTS
  };
})(typeof window !== 'undefined' ? window : global);
