/* ==========================================================================
   Modal do Compêndio D&D (Open5e) — Busca e Importação em 1 Toque
   ========================================================================== */
(function (root) {
  'use strict';

  var DND = root.DND = root.DND || {};
  var utils = DND.utils;
  var stateMod = DND.state;
  var comp = DND.compendium;

  var uiState = {
    isOpen: false,
    category: 'creatures',
    query: '',
    loading: false,
    error: '',
    translatedNote: '',
    results: [],
    targetCharId: '',
    targetChestId: '',
    expandedKey: '',
    reqSeq: 0
  };

  function ensureTargets() {
    var chars = stateMod.data.characters || [];
    if (!uiState.targetCharId || !stateMod.getCharacterById(uiState.targetCharId)) {
      var active = stateMod.data.settings.activeTab;
      if (active && active !== 'dm' && stateMod.getCharacterById(active)) {
        uiState.targetCharId = active;
      } else if (chars[0]) {
        uiState.targetCharId = chars[0].id;
      } else {
        uiState.targetCharId = '';
      }
    }
    var chests = stateMod.data.lootChests || [];
    if (!uiState.targetChestId || !stateMod.getChestById(uiState.targetChestId)) {
      uiState.targetChestId = chests[0] ? chests[0].id : '';
    }
  }

  function open(options) {
    var opts = options || {};
    if (opts.category) uiState.category = opts.category;
    if (opts.targetCharId) uiState.targetCharId = opts.targetCharId;
    if (opts.targetChestId) uiState.targetChestId = opts.targetChestId;
    if (opts.query !== undefined) uiState.query = opts.query;
    uiState.isOpen = true;
    ensureTargets();
    render();
    if (opts.autoSearch && uiState.query) {
      runSearch(uiState.query);
    } else {
      var inp = document.getElementById('compendium-search-input');
      if (inp) inp.focus();
    }
  }

  function close() {
    uiState.isOpen = false;
    render();
  }

  function runSearch(queryStr) {
    uiState.query = String(queryStr || '').trim();
    if (!uiState.query) {
      uiState.results = [];
      uiState.error = '';
      uiState.translatedNote = '';
      render();
      return;
    }

    uiState.loading = true;
    uiState.error = '';
    uiState.translatedNote = '';
    uiState.reqSeq += 1;
    var mySeq = uiState.reqSeq;
    render();

    comp.search(uiState.category, uiState.query).then(function (res) {
      if (mySeq !== uiState.reqSeq) return;
      uiState.loading = false;
      uiState.results = res.results || [];
      uiState.translatedNote = res.translatedFrom
        ? ('Busca traduzida automaticamente: "' + res.translatedFrom + '" -> "' + res.queryUsed + '"')
        : '';
      render();
    }).catch(function (err) {
      if (mySeq !== uiState.reqSeq) return;
      uiState.loading = false;
      uiState.results = [];
      uiState.error = 'Erro ao consultar Open5e: ' + (err && err.message ? err.message : 'sem conexão');
      render();
    });
  }

  function findResultByKey(key) {
    for (var i = 0; i < uiState.results.length; i++) {
      if (uiState.results[i].key === key) return uiState.results[i];
    }
    return null;
  }

  function handleImport(action, key) {
    var item = findResultByKey(key);
    if (!item) return;
    ensureTargets();

    if (action === 'combat') {
      var entry = comp.toCombatEntry(item.raw);
      stateMod.data.combat.entries.push(entry);
      stateMod.save();
      if (DND.sync) DND.sync.publishCombatUpdate();
      stateMod.emit('change', { source: 'compendium_combat' });
      utils.showToast(entry.name + ' adicionado ao Combate!');
      return;
    }

    if (action === 'spell') {
      var chSpell = stateMod.getCharacterById(uiState.targetCharId);
      if (!chSpell) {
        utils.showToast('Selecione um personagem primeiro.');
        return;
      }
      var feat = comp.toCharacterSpell(item.raw);
      chSpell.features.push(feat);
      chSpell.updatedAt = Date.now();
      stateMod.save();
      if (DND.sync) DND.sync.publishCharacterUpdate(chSpell.id, true);
      stateMod.emit('change', { source: 'compendium_spell' });
      utils.showToast(feat.name + ' adicionada em ' + chSpell.name + '!');
      return;
    }

    if (action === 'attack') {
      var chAtk = stateMod.getCharacterById(uiState.targetCharId);
      if (!chAtk) {
        utils.showToast('Selecione um personagem primeiro.');
        return;
      }
      var atk = comp.toCharacterAttack(item.raw);
      chAtk.attacks.push(atk);
      chAtk.updatedAt = Date.now();
      stateMod.save();
      if (DND.sync) DND.sync.publishCharacterUpdate(chAtk.id, true);
      stateMod.emit('change', { source: 'compendium_attack' });
      utils.showToast('Ataque ' + atk.name + ' adicionado em ' + chAtk.name + '!');
      return;
    }

    if (action === 'inventory') {
      var chInv = stateMod.getCharacterById(uiState.targetCharId);
      if (!chInv) {
        utils.showToast('Selecione um personagem primeiro.');
        return;
      }
      var invItem = comp.toInventoryItem(item.raw, item.category);
      stateMod.addItemToCharacterInventory(chInv, invItem);
      stateMod.save();
      if (DND.sync) DND.sync.publishCharacterUpdate(chInv.id, true);
      stateMod.emit('change', { source: 'compendium_inv' });
      utils.showToast(invItem.name + ' adicionado à mochila de ' + chInv.name + '!');
      return;
    }

    if (action === 'loot') {
      var chest = stateMod.getChestById(uiState.targetChestId);
      if (!chest) {
        chest = stateMod.createDefaultChest({ name: 'Baú do Compêndio', revealed: false });
        stateMod.data.lootChests.push(chest);
        uiState.targetChestId = chest.id;
      }
      var lootItem = comp.toLootItem(item.raw, item.category);
      chest.items.push(lootItem);
      chest.updatedAt = Date.now();
      stateMod.save();
      if (chest.revealed && DND.sync) {
        DND.sync.publishLootUpdate();
      }
      stateMod.emit('change', { source: 'compendium_loot' });
      utils.showToast(lootItem.name + ' adicionado ao baú "' + chest.name + '"!');
    }
  }

  function render() {
    var rootEl = document.getElementById('compendium-root');
    if (!rootEl) return;
    if (!uiState.isOpen) {
      rootEl.innerHTML = '';
      return;
    }

    ensureTargets();
    var isDm = stateMod.data.settings.role === 'dm';
    var activeCat = comp.CATEGORIES[0];
    var catBtns = '';
    for (var c = 0; c < comp.CATEGORIES.length; c++) {
      var cat = comp.CATEGORIES[c];
      if (cat.key === uiState.category) activeCat = cat;
      catBtns += '<button type="button" class="btn btn-xs btn-ghost ' + (cat.key === uiState.category ? 'is-active' : '') + '" data-comp-cat="' + cat.key + '">' + utils.escapeHtml(cat.label) + '</button>';
    }

    var examples = comp.QUICK_EXAMPLES[uiState.category] || [];
    var exChips = '';
    for (var e = 0; e < examples.length; e++) {
      exChips += '<button type="button" class="chip-btn" data-comp-example="' + utils.escapeHtml(examples[e]) + '">' + utils.escapeHtml(examples[e]) + '</button>';
    }

    var charOpts = '';
    var chars = stateMod.data.characters || [];
    for (var i = 0; i < chars.length; i++) {
      charOpts += '<option value="' + utils.escapeHtml(chars[i].id) + '"' + (chars[i].id === uiState.targetCharId ? ' selected' : '') + '>' + utils.escapeHtml(chars[i].name) + '</option>';
    }

    var chestOpts = '';
    var chests = stateMod.data.lootChests || [];
    for (var j = 0; j < chests.length; j++) {
      chestOpts += '<option value="' + utils.escapeHtml(chests[j].id) + '"' + (chests[j].id === uiState.targetChestId ? ' selected' : '') + '>' + utils.escapeHtml(chests[j].name) + (chests[j].revealed ? ' (Revelado)' : ' (Oculto)') + '</option>';
    }
    if (!chestOpts) {
      chestOpts = '<option value="">(Criar novo baú automaticamente)</option>';
    }

    var bodyHtml = '';
    if (uiState.loading) {
      bodyHtml = '<p class="muted" style="padding:16px 0; text-align:center;">Buscando na Open5e...</p>';
    } else if (uiState.error) {
      bodyHtml = '<p class="badge badge-danger" style="display:block; padding:10px; white-space:normal;">' + utils.escapeHtml(uiState.error) + '</p>';
    } else if (!uiState.query) {
      bodyHtml = '<p class="muted" style="padding:14px 0;">Digite um termo em inglês ou português (ex.: "goblin", "bola de fogo", "poção") ou toque em um dos exemplos acima.</p>';
    } else if (uiState.results.length === 0) {
      bodyHtml = '<p class="muted" style="padding:14px 0;">Nenhum resultado encontrado para "' + utils.escapeHtml(uiState.query) + '". Tente em inglês (ex: "goblin", "potion", "fireball").</p>';
    } else {
      for (var r = 0; r < uiState.results.length; r++) {
        var res = uiState.results[r];
        var isExpanded = uiState.expandedKey === res.key;
        var actionBtns = '';

        if (res.category === 'creatures') {
          if (isDm) {
            actionBtns += '<button type="button" class="btn btn-xs btn-primary" data-comp-import="combat" data-comp-key="' + utils.escapeHtml(res.key) + '">+ Combate</button>';
          } else {
            actionBtns += '<span class="muted">Somente DM</span>';
          }
        } else if (res.category === 'spells') {
          actionBtns += '<button type="button" class="btn btn-xs btn-arcane" data-comp-import="spell" data-comp-key="' + utils.escapeHtml(res.key) + '">+ Magia na Ficha</button>';
        } else if (res.category === 'weapons') {
          actionBtns += '<button type="button" class="btn btn-xs btn-primary" data-comp-import="attack" data-comp-key="' + utils.escapeHtml(res.key) + '">+ Ataque</button>';
          actionBtns += '<button type="button" class="btn btn-xs" data-comp-import="inventory" data-comp-key="' + utils.escapeHtml(res.key) + '">+ Mochila</button>';
          if (isDm) {
            actionBtns += '<button type="button" class="btn btn-xs btn-heal" data-comp-import="loot" data-comp-key="' + utils.escapeHtml(res.key) + '">+ Baú</button>';
          }
        } else {
          actionBtns += '<button type="button" class="btn btn-xs btn-primary" data-comp-import="inventory" data-comp-key="' + utils.escapeHtml(res.key) + '">+ Mochila</button>';
          if (isDm) {
            actionBtns += '<button type="button" class="btn btn-xs btn-heal" data-comp-import="loot" data-comp-key="' + utils.escapeHtml(res.key) + '">+ Baú de Loot</button>';
          }
        }

        bodyHtml += '' +
          '<div class="entry-card">' +
            '<div class="row-between" style="flex-wrap:wrap;">' +
              '<div style="flex:1 1 200px;">' +
                '<strong>' + utils.escapeHtml(res.name) + '</strong> ' +
                '<span class="badge">' + utils.escapeHtml(res.source) + '</span>' +
                '<div class="muted">' + utils.escapeHtml(res.subtitle) + '</div>' +
              '</div>' +
              '<div class="row-wrap">' +
                '<button type="button" class="btn btn-xs btn-ghost" data-comp-expand="' + utils.escapeHtml(res.key) + '">' + (isExpanded ? 'Ocultar' : 'Detalhes') + '</button>' +
                actionBtns +
              '</div>' +
            '</div>' +
            (isExpanded && res.summary ? '<pre class="compendium-detail">' + utils.escapeHtml(res.summary) + '</pre>' : '') +
          '</div>';
      }
    }

    var html = '' +
      '<div class="modal-backdrop" id="compendium-modal-backdrop">' +
        '<div class="modal-box modal-box-wide" role="dialog" aria-modal="true" aria-label="Compêndio D&D Open5e">' +
          '<div class="modal-header">' +
            '<div>' +
              '<h3 class="card-title">&#128214; Compêndio D&amp;D (Open5e)</h3>' +
              '<span class="muted">Pesquise e importe monstros, magias, poções e itens</span>' +
            '</div>' +
            '<button type="button" class="btn btn-xs btn-ghost" data-comp-action="close">&#10005;</button>' +
          '</div>' +

          '<div class="row-wrap" style="margin-bottom:8px;">' + catBtns + '</div>' +

          '<form id="compendium-search-form" class="row-wrap" style="margin-bottom:8px;">' +
            '<input id="compendium-search-input" type="text" value="' + utils.escapeHtml(uiState.query) + '" placeholder="' + utils.escapeHtml(activeCat.placeholder) + '" style="flex:1 1 200px;">' +
            '<button type="submit" class="btn btn-primary">Buscar</button>' +
          '</form>' +

          '<div class="row-wrap" style="margin-bottom:10px;">' +
            '<span class="muted">Exemplos:</span>' + exChips +
          '</div>' +

          '<div class="grid-2" style="margin-bottom:10px;">' +
            '<div>' +
              '<label class="field-label">Destino na Ficha (Magia / Ataque / Mochila)</label>' +
              '<select id="compendium-target-char">' + charOpts + '</select>' +
            '</div>' +
            (isDm ? (
              '<div>' +
                '<label class="field-label">Destino no Espólio do DM (Baú)</label>' +
                '<select id="compendium-target-chest">' + chestOpts + '</select>' +
              '</div>'
            ) : '') +
          '</div>' +

          (uiState.translatedNote ? '<div class="badge badge-gold" style="margin-bottom:8px;">' + utils.escapeHtml(uiState.translatedNote) + '</div>' : '') +

          '<div class="compendium-results">' + bodyHtml + '</div>' +
        '</div>' +
      '</div>';

    rootEl.innerHTML = html;

    var form = document.getElementById('compendium-search-form');
    if (form) {
      form.addEventListener('submit', function (ev) {
        ev.preventDefault();
        var inp = document.getElementById('compendium-search-input');
        runSearch(inp ? inp.value : '');
      });
    }
  }

  function bindEvents() {
    var rootEl = document.getElementById('compendium-root');
    if (!rootEl) return;

    rootEl.addEventListener('click', function (ev) {
      if (ev.target && ev.target.id === 'compendium-modal-backdrop') {
        close();
        return;
      }
      var t = ev.target;
      while (t && t !== rootEl && t.tagName !== 'BUTTON') {
        t = t.parentNode;
      }
      if (!t || t.tagName !== 'BUTTON') return;

      var action = t.getAttribute('data-comp-action');
      if (action === 'close') {
        close();
        return;
      }

      var cat = t.getAttribute('data-comp-cat');
      if (cat) {
        uiState.category = cat;
        uiState.expandedKey = '';
        if (uiState.query) {
          runSearch(uiState.query);
        } else {
          uiState.results = [];
          render();
        }
        return;
      }

      var ex = t.getAttribute('data-comp-example');
      if (ex) {
        runSearch(ex);
        return;
      }

      var exp = t.getAttribute('data-comp-expand');
      if (exp) {
        uiState.expandedKey = uiState.expandedKey === exp ? '' : exp;
        render();
        return;
      }

      var impAction = t.getAttribute('data-comp-import');
      var impKey = t.getAttribute('data-comp-key');
      if (impAction && impKey) {
        handleImport(impAction, impKey);
      }
    });

    rootEl.addEventListener('change', function (ev) {
      if (ev.target && ev.target.id === 'compendium-target-char') {
        uiState.targetCharId = ev.target.value;
      } else if (ev.target && ev.target.id === 'compendium-target-chest') {
        uiState.targetChestId = ev.target.value;
      }
    });
  }

  DND.uiCompendium = {
    open: open,
    close: close,
    bindEvents: bindEvents,
    render: render
  };
})(typeof window !== 'undefined' ? window : global);
