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
    targetShopId: '',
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
    var shops = stateMod.data.shops || [];
    if (!uiState.targetShopId || !stateMod.getShopById(uiState.targetShopId)) {
      uiState.targetShopId = shops[0] ? shops[0].id : '';
    }
  }

  function open(options) {
    var opts = options || {};
    if (opts.category) uiState.category = opts.category;
    if (opts.targetCharId) uiState.targetCharId = opts.targetCharId;
    if (opts.targetChestId) uiState.targetChestId = opts.targetChestId;
    if (opts.targetShopId) uiState.targetShopId = opts.targetShopId;
    if (opts.query !== undefined) uiState.query = opts.query;
    uiState.isOpen = true;
    ensureTargets();
    render();
    if (opts.autoSearch && uiState.query) {
      runSearch(uiState.query);
    }
  }

  function close() {
    uiState.isOpen = false;
    render();
  }

  function runSearch(queryStr) {
    uiState.query = String(queryStr || '').trim();
    if (uiState.category === 'homebrew') {
      uiState.loading = false;
      uiState.error = '';
      uiState.translatedNote = '';
      render();
      return;
    }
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
      uiState.error = 'Erro ao consultar o Compêndio: ' + (err && err.message ? err.message : 'sem conexão');
      render();
    });
  }

  function findResultByKey(key) {
    if (uiState.category === 'homebrew') {
      var list = stateMod.data.homebrew || [];
      for (var h = 0; h < list.length; h++) {
        if (list[h].id === key) {
          var hb = list[h];
          return {
            key: hb.id,
            category: hb.category,
            isHomebrew: true,
            name: hb.name,
            hb: hb
          };
        }
      }
      return null;
    }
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
      var entry;
      if (item.isHomebrew) {
        var st = item.hb.stats || {};
        var hpM = Math.max(1, utils.toInt(st.hpMax, 15));
        var initB = utils.toInt(st.initBonus, 0);
        var rawCr = (st.cr !== undefined && st.cr !== null && String(st.cr).trim() !== 'Custom') ? String(st.cr).trim() : '';
        var roll = DND.dice.rollFormula('1d20' + (initB === 0 ? '' : (initB > 0 ? '+' + initB : String(initB))));
        entry = {
          id: utils.uid('cmb'),
          name: item.hb.name,
          init: roll && !roll.error ? roll.total : 10,
          initBonus: initB,
          hp: hpM,
          hpMax: hpM,
          ac: Math.max(1, utils.toInt(st.ac, 13)),
          cr: rawCr,
          type: 'npc',
          charId: '',
          visibleToPlayers: true,
          showHpToPlayers: false,
          conditions: [],
          notes: (rawCr ? 'ND ' + rawCr + '\n' : '') + (item.hb.notes || '')
        };
      } else {
        entry = comp.toCombatEntry(item.raw);
      }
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
      var feat = item.isHomebrew ? {
        id: utils.uid('feat'),
        name: item.hb.name,
        category: (item.hb.stats && item.hb.stats.tag) || 'Magia da Mesa',
        uses: 0,
        maxUses: 0,
        recharge: 'Ação',
        description: item.hb.notes || ''
      } : comp.toCharacterSpell(item.raw);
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
      var atk = item.isHomebrew ? {
        id: utils.uid('atk'),
        name: item.hb.name,
        bonus: '+3',
        damage: (item.hb.stats && item.hb.stats.tag) || '1d8',
        mastery: 'Personalizada',
        notes: item.hb.notes || ''
      } : comp.toCharacterAttack(item.raw);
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
      var invItem = item.isHomebrew ? {
        id: utils.uid('inv'),
        name: item.hb.name,
        qty: 1,
        tag: (item.hb.stats && item.hb.stats.tag) || 'Criação da Mesa',
        attuned: false,
        notes: item.hb.notes || ''
      } : comp.toInventoryItem(item.raw, item.category);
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
      var lootItem = item.isHomebrew ? {
        id: utils.uid('loot'),
        name: item.hb.name,
        qty: 1,
        tag: (item.hb.stats && item.hb.stats.tag) || 'Criação da Mesa',
        notes: item.hb.notes || '',
        weight: 1,
        claimedBy: ''
      } : comp.toLootItem(item.raw, item.category);
      chest.items.push(lootItem);
      chest.updatedAt = Date.now();
      stateMod.save();
      if (chest.revealed && DND.sync) {
        DND.sync.publishLootUpdate();
      }
      stateMod.emit('change', { source: 'compendium_loot' });
      utils.showToast(lootItem.name + ' adicionado ao baú "' + chest.name + '"!');
      return;
    }

    if (action === 'shop') {
      var shop = stateMod.getShopById(uiState.targetShopId);
      if (!shop) {
        shop = stateMod.createDefaultShop({ name: 'Loja do Compêndio', revealed: false });
        stateMod.data.shops.push(shop);
        uiState.targetShopId = shop.id;
      }
      var baseInv = item.isHomebrew ? {
        name: item.hb.name,
        tag: (item.hb.stats && item.hb.stats.tag) || 'Criação da Mesa',
        notes: item.hb.notes || ''
      } : comp.toInventoryItem(item.raw, item.category);
      shop.items.push({
        id: utils.uid('sitem'),
        name: baseInv.name,
        qty: 1,
        pricePo: 25,
        pricePp: 0,
        tag: baseInv.tag,
        notes: baseInv.notes
      });
      shop.updatedAt = Date.now();
      stateMod.save();
      if (shop.revealed && DND.sync) {
        DND.sync.publishShopUpdate();
      }
      stateMod.emit('change', { source: 'compendium_shop' });
      utils.showToast(baseInv.name + ' adicionado à loja "' + shop.name + '"!');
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
    if (uiState.category === 'homebrew') {
      activeCat = { key: 'homebrew', label: '⭐ Criações da Mesa', placeholder: 'Filtrar criações da mesa...' };
    }
    catBtns += '<button type="button" class="btn btn-xs btn-ghost ' + (uiState.category === 'homebrew' ? 'is-active' : '') + '" data-comp-cat="homebrew">&#11088; Criações da Mesa</button>';

    var examples = comp.QUICK_EXAMPLES[uiState.category] || [];
    var exChips = '';
    for (var e = 0; e < examples.length; e++) {
      exChips += '<button type="button" class="chip-btn" data-comp-example="' + utils.escapeHtml(examples[e]) + '">' + utils.escapeHtml(examples[e]) + '</button>';
    }
    var examplesRowHtml = examples.length > 0
      ? ('<div class="row-wrap" style="margin-bottom:10px;"><span class="muted">Exemplos:</span>' + exChips + '</div>')
      : '';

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

    var shopOpts = '';
    var shops = stateMod.data.shops || [];
    for (var sIdx = 0; sIdx < shops.length; sIdx++) {
      shopOpts += '<option value="' + utils.escapeHtml(shops[sIdx].id) + '"' + (shops[sIdx].id === uiState.targetShopId ? ' selected' : '') + '>' + utils.escapeHtml(shops[sIdx].name) + (shops[sIdx].revealed ? ' (Aberta)' : ' (Fechada)') + '</option>';
    }
    if (!shopOpts) {
      shopOpts = '<option value="">(Criar nova loja automaticamente)</option>';
    }

    var bodyHtml = '';
    if (uiState.category === 'homebrew') {
      var qFilter = uiState.query.toLowerCase();
      var hbList = stateMod.data.homebrew || [];
      var hbCards = '';
      for (var h = 0; h < hbList.length; h++) {
        var hb = hbList[h];
        if (qFilter && String(hb.name).toLowerCase().indexOf(qFilter) === -1 && String(hb.notes).toLowerCase().indexOf(qFilter) === -1) {
          continue;
        }
        var hbBtns = '';
        if (hb.category === 'creatures') {
          if (isDm) hbBtns += '<button type="button" class="btn btn-xs btn-primary" data-comp-import="combat" data-comp-key="' + utils.escapeHtml(hb.id) + '">+ Combate</button>';
        } else if (hb.category === 'spells') {
          hbBtns += '<button type="button" class="btn btn-xs btn-arcane" data-comp-import="spell" data-comp-key="' + utils.escapeHtml(hb.id) + '">+ Magia</button>';
        } else if (hb.category === 'weapons') {
          hbBtns += '<button type="button" class="btn btn-xs btn-primary" data-comp-import="attack" data-comp-key="' + utils.escapeHtml(hb.id) + '">+ Ataque</button>';
          hbBtns += '<button type="button" class="btn btn-xs" data-comp-import="inventory" data-comp-key="' + utils.escapeHtml(hb.id) + '">+ Mochila</button>';
          if (isDm) {
            hbBtns += '<button type="button" class="btn btn-xs btn-heal" data-comp-import="loot" data-comp-key="' + utils.escapeHtml(hb.id) + '">+ Baú</button>';
            hbBtns += '<button type="button" class="btn btn-xs" data-comp-import="shop" data-comp-key="' + utils.escapeHtml(hb.id) + '">+ Loja</button>';
          }
        } else {
          hbBtns += '<button type="button" class="btn btn-xs btn-primary" data-comp-import="inventory" data-comp-key="' + utils.escapeHtml(hb.id) + '">+ Mochila</button>';
          if (isDm) {
            hbBtns += '<button type="button" class="btn btn-xs btn-heal" data-comp-import="loot" data-comp-key="' + utils.escapeHtml(hb.id) + '">+ Baú</button>';
            hbBtns += '<button type="button" class="btn btn-xs" data-comp-import="shop" data-comp-key="' + utils.escapeHtml(hb.id) + '">+ Loja</button>';
          }
        }
        hbBtns += '<button type="button" class="btn btn-xs btn-danger" data-hb-del="' + utils.escapeHtml(hb.id) + '">&#10005;</button>';

        var subInfo = hb.category === 'creatures'
          ? ('PV ' + ((hb.stats && hb.stats.hpMax) || 15) + ' • CA ' + ((hb.stats && hb.stats.ac) || 13) + (hb.stats && hb.stats.cr && hb.stats.cr !== 'Custom' ? ' • ND ' + hb.stats.cr : ''))
          : (((hb.stats && hb.stats.tag) || hb.category));
        hbCards += '' +
          '<div class="entry-card">' +
            '<div class="row-between" style="flex-wrap:wrap;">' +
              '<div><strong>' + utils.escapeHtml(hb.name) + '</strong> <span class="badge badge-gold">Criação da Mesa</span><div class="muted">' + utils.escapeHtml(subInfo) + '</div></div>' +
              '<div class="row-wrap">' + hbBtns + '</div>' +
            '</div>' +
            (hb.notes ? '<div class="muted" style="margin-top:4px; white-space:pre-wrap;">' + utils.escapeHtml(hb.notes) + '</div>' : '') +
          '</div>';
      }

      bodyHtml = '' +
        '<form id="hb-create-form" class="card" style="background-color:var(--bg-elevated);">' +
          '<div class="grid-3" style="margin-bottom:6px;">' +
            '<select id="hb-cat">' +
              '<option value="items">Item / Poção</option>' +
              '<option value="creatures">Monstro / NPC</option>' +
              '<option value="weapons">Arma</option>' +
              '<option value="spells">Magia / Poder</option>' +
            '</select>' +
            '<input id="hb-name" type="text" placeholder="Nome (ex: Espada Solar)">' +
            '<input id="hb-tag" type="text" placeholder="Tag/Dano ou PV/CA/ND (ex: 2d6+4 ou 30/15/2)">' +
          '</div>' +
          '<textarea id="hb-notes" placeholder="Regras, efeitos, ataques da criação..." style="min-height:54px; margin-bottom:6px;"></textarea>' +
          '<button type="submit" class="btn btn-sm btn-primary">+ Salvar nas Criações da Mesa</button>' +
        '</form>' +
        (hbCards || '<p class="muted">Nenhuma criação da mesa encontrada.</p>');
    } else if (uiState.loading) {
      bodyHtml = '<p class="muted" style="padding:16px 0; text-align:center;">Buscando no Compêndio...</p>';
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
            actionBtns += '<span class="muted">Somente Mestre</span>';
          }
        } else if (res.category === 'spells') {
          actionBtns += '<button type="button" class="btn btn-xs btn-arcane" data-comp-import="spell" data-comp-key="' + utils.escapeHtml(res.key) + '">+ Magia</button>';
        } else if (res.category === 'weapons') {
          actionBtns += '<button type="button" class="btn btn-xs btn-primary" data-comp-import="attack" data-comp-key="' + utils.escapeHtml(res.key) + '">+ Ataque</button>';
          actionBtns += '<button type="button" class="btn btn-xs" data-comp-import="inventory" data-comp-key="' + utils.escapeHtml(res.key) + '">+ Mochila</button>';
          if (isDm) {
            actionBtns += '<button type="button" class="btn btn-xs btn-heal" data-comp-import="loot" data-comp-key="' + utils.escapeHtml(res.key) + '">+ Baú</button>';
            actionBtns += '<button type="button" class="btn btn-xs" data-comp-import="shop" data-comp-key="' + utils.escapeHtml(res.key) + '">+ Loja</button>';
          }
        } else {
          actionBtns += '<button type="button" class="btn btn-xs btn-primary" data-comp-import="inventory" data-comp-key="' + utils.escapeHtml(res.key) + '">+ Mochila</button>';
          if (isDm) {
            actionBtns += '<button type="button" class="btn btn-xs btn-heal" data-comp-import="loot" data-comp-key="' + utils.escapeHtml(res.key) + '">+ Baú</button>';
            actionBtns += '<button type="button" class="btn btn-xs" data-comp-import="shop" data-comp-key="' + utils.escapeHtml(res.key) + '">+ Loja</button>';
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
        '<div class="modal-box modal-box-wide" role="dialog" aria-modal="true" aria-label="Compêndio D&D">' +
          '<div class="modal-header">' +
            '<div>' +
              '<h3 class="card-title">&#128214; Compêndio D&amp;D</h3>' +
              '<span class="muted">Pesquise e importe monstros, magias, poções e itens</span>' +
            '</div>' +
            '<button type="button" class="btn btn-xs btn-ghost" data-comp-action="close">&#10005;</button>' +
          '</div>' +

          '<div class="row-wrap" style="margin-bottom:8px;">' + catBtns + '</div>' +

          '<form id="compendium-search-form" class="row-wrap" style="margin-bottom:8px;">' +
            '<input id="compendium-search-input" type="text" value="' + utils.escapeHtml(uiState.query) + '" placeholder="' + utils.escapeHtml(activeCat.placeholder) + '" style="flex:1 1 200px;">' +
            '<button type="submit" class="btn btn-primary">Buscar</button>' +
          '</form>' +

          examplesRowHtml +

          '<div class="grid-3" style="margin-bottom:10px;">' +
            '<div>' +
              '<label class="field-label">Destino na Ficha</label>' +
              '<select id="compendium-target-char">' + charOpts + '</select>' +
            '</div>' +
            (isDm ? (
              '<div>' +
                '<label class="field-label">Destino Baú</label>' +
                '<select id="compendium-target-chest">' + chestOpts + '</select>' +
              '</div>' +
              '<div>' +
                '<label class="field-label">Destino Loja</label>' +
                '<select id="compendium-target-shop">' + shopOpts + '</select>' +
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

    var hbForm = document.getElementById('hb-create-form');
    if (hbForm) {
      hbForm.addEventListener('submit', function (ev) {
        ev.preventDefault();
        var catEl = document.getElementById('hb-cat');
        var nameEl = document.getElementById('hb-name');
        var tagEl = document.getElementById('hb-tag');
        var notesEl = document.getElementById('hb-notes');
        var hbName = nameEl ? nameEl.value.trim() : '';
        if (!hbName) {
          utils.showToast('Digite um nome para a criação da mesa.');
          return;
        }
        var hbCat = catEl ? catEl.value : 'items';
        var rawTag = tagEl ? tagEl.value.trim() : '';
        var stats = { tag: rawTag || 'Criação da Mesa' };
        if (hbCat === 'creatures') {
          var parts = rawTag.split('/');
          stats = {
            hpMax: Math.max(1, utils.toInt(parts[0], 20)),
            ac: Math.max(1, utils.toInt(parts[1], 13)),
            initBonus: 1,
            cr: parts[2] ? parts[2].trim() : ''
          };
        }
        stateMod.data.homebrew.unshift(stateMod.createDefaultHomebrew({
          category: hbCat,
          name: hbName,
          stats: stats,
          notes: notesEl ? notesEl.value.trim() : ''
        }));
        stateMod.save();
        if (DND.sync) DND.sync.publishHomebrewSync();
        utils.showToast(hbName + ' salvo nas Criações da Mesa!');
        render();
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
        return;
      }

      var hbDel = t.getAttribute('data-hb-del');
      if (hbDel) {
        var hbListDel = stateMod.data.homebrew || [];
        var hbLabelDel = 'esta criação';
        for (var hdi = 0; hdi < hbListDel.length; hdi++) {
          if (hbListDel[hdi].id === hbDel) {
            hbLabelDel = '"' + hbListDel[hdi].name + '"';
            break;
          }
        }
        if (confirm('Excluir ' + hbLabelDel + ' das Criações da Mesa?')) {
          stateMod.data.homebrew = hbListDel.filter(function (x) { return x.id !== hbDel; });
          stateMod.save();
          if (DND.sync) DND.sync.publishHomebrewSync();
          render();
        }
      }
    });

    rootEl.addEventListener('change', function (ev) {
      if (ev.target && ev.target.id === 'compendium-target-char') {
        uiState.targetCharId = ev.target.value;
      } else if (ev.target && ev.target.id === 'compendium-target-chest') {
        uiState.targetChestId = ev.target.value;
      } else if (ev.target && ev.target.id === 'compendium-target-shop') {
        uiState.targetShopId = ev.target.value;
      }
    });

    stateMod.on('change', function (info) {
      if (!uiState.isOpen || uiState.category !== 'homebrew') return;
      if (info && info.source && info.source.indexOf('compendium_') === 0) return;
      var activeEl = typeof document !== 'undefined' ? document.activeElement : null;
      if (activeEl && (activeEl.id === 'hb-name' || activeEl.id === 'hb-tag' || activeEl.id === 'hb-notes' || activeEl.id === 'compendium-search-input')) {
        return;
      }
      render();
    });
  }

  DND.uiCompendium = {
    open: open,
    close: close,
    bindEvents: bindEvents
  };
})(typeof window !== 'undefined' ? window : global);
