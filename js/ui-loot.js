/* ==========================================================================
   Gerenciador de Espólios / Tabelas de Loot (DM) & Baús Revelados (Jogadores)
   ========================================================================== */
(function (root) {
  'use strict';

  var DND = root.DND = root.DND || {};
  var utils = DND.utils;
  var stateMod = DND.state;

  var activeChestId = '';

  var LOOT_POOLS = {
    low: [
      { name: 'Poção de Cura', tag: 'Consumível', notes: 'Recupera 2d4+2 PV.', weight: 4 },
      { name: 'Pergaminho Mágico (1º Círculo)', tag: 'Pergaminho', notes: 'Escolha ou sorteie uma magia de 1º círculo.', weight: 3 },
      { name: 'Gema de Quartzo (10 PO)', tag: 'Tesouro', notes: 'Pedra semipreciosa fácil de vender.', weight: 3 },
      { name: 'Kit de Escalada / Ferramentas', tag: 'Equipamento', notes: 'Útil em masmorras.', weight: 2 },
      { name: 'Adaga Prateada +0', tag: 'Arma Especial', notes: 'Ignora resistência a dano não-mágico em licantropos.', weight: 2 },
      { name: 'Amuleto da Sorte', tag: 'Mágico Menor', notes: '1x/descanso longo: +1d4 em uma salvaguarda.', weight: 1 }
    ],
    mid: [
      { name: 'Poção de Cura Maior', tag: 'Consumível', notes: 'Recupera 4d4+4 PV.', weight: 4 },
      { name: 'Pergaminho Mágico (3º Círculo)', tag: 'Pergaminho', notes: 'Magia de 3º círculo.', weight: 3 },
      { name: 'Pedra Preciosa (100 PO)', tag: 'Tesouro', notes: 'Safira ou rubi pequeno.', weight: 3 },
      { name: 'Capa de Proteção (+1 CA/Salv.)', tag: 'Mágico (Incomum)', notes: 'Requer sintonização.', weight: 2 },
      { name: 'Arma +1 (Escolha do Grupo)', tag: 'Mágico (Incomum)', notes: '+1 em jogadas de ataque e dano.', weight: 2 },
      { name: 'Mochila de Carga', tag: 'Mágico (Incomum)', notes: 'Espaço extradimensional até 225 kg.', weight: 1 }
    ],
    high: [
      { name: 'Poção de Cura Superior', tag: 'Consumível', notes: 'Recupera 8d4+8 PV.', weight: 4 },
      { name: 'Diamante (300 PO)', tag: 'Componente / Tesouro', notes: 'Usado para Revivificar.', weight: 3 },
      { name: 'Arma +2 (Rara)', tag: 'Mágico (Raro)', notes: '+2 em ataque e dano + efeito elemental.', weight: 2 },
      { name: 'Anel de Resistência', tag: 'Mágico (Raro)', notes: 'Resistência a um tipo de dano elemental.', weight: 2 },
      { name: 'Pergaminho Mágico (5º Círculo)', tag: 'Pergaminho', notes: 'Magia poderosa de 5º círculo.', weight: 2 },
      { name: 'Relíquia Ancestral', tag: 'Mágico (Muito Raro)', notes: 'Poder especial definido pelo Mestre.', weight: 1 }
    ]
  };

  function ensureActiveChest() {
    var chests = stateMod.data.lootChests || [];
    if (chests.length === 0) return null;
    for (var i = 0; i < chests.length; i++) {
      if (chests[i].id === activeChestId) return chests[i];
    }
    activeChestId = chests[0].id;
    return chests[0];
  }

  function syncLootOut() {
    stateMod.save();
    if (DND.sync) {
      DND.sync.publishLootUpdate();
    }
  }

  var debouncedLootSync = utils.debounce(function () {
    if (DND.sync) DND.sync.publishLootUpdate();
  }, 350);

  function pickWeighted(pool) {
    var totalW = 0;
    var i;
    for (i = 0; i < pool.length; i++) {
      totalW += Math.max(1, utils.toInt(pool[i].weight, 1));
    }
    if (totalW <= 0) return pool[0];
    var r = Math.random() * totalW;
    for (i = 0; i < pool.length; i++) {
      r -= Math.max(1, utils.toInt(pool[i].weight, 1));
      if (r <= 0) return pool[i];
    }
    return pool[pool.length - 1];
  }

  function generateTreasure(chest, tier) {
    var pool = LOOT_POOLS[tier] || LOOT_POOLS.low;
    var goldRoll = tier === 'high'
      ? (150 + Math.floor(Math.random() * 350))
      : (tier === 'mid' ? (40 + Math.floor(Math.random() * 120)) : (10 + Math.floor(Math.random() * 35)));
    var silverRoll = Math.floor(Math.random() * 40);

    chest.coins.po = utils.toInt(chest.coins.po, 0) + goldRoll;
    chest.coins.pp = utils.toInt(chest.coins.pp, 0) + silverRoll;

    var count = 2 + Math.floor(Math.random() * 2); // 2 ou 3 itens
    for (var i = 0; i < count; i++) {
      var tpl = pickWeighted(pool);
      var targetName = String(tpl.name || '').trim().toLowerCase();
      var existing = null;
      for (var ex = 0; ex < chest.items.length; ex++) {
        if (String(chest.items[ex].name || '').trim().toLowerCase() === targetName) {
          existing = chest.items[ex];
          break;
        }
      }
      if (existing) {
        existing.qty = Math.max(0, utils.toInt(existing.qty, 0)) + 1;
      } else {
        chest.items.push({
          id: utils.uid('loot'),
          name: tpl.name,
          qty: 1,
          tag: tpl.tag,
          notes: tpl.notes,
          weight: tpl.weight,
          claimedBy: ''
        });
      }
    }
    chest.updatedAt = Date.now();
  }

  function renderDmLootSection() {
    var chests = stateMod.data.lootChests || [];
    var current = ensureActiveChest();

    var tabsHtml = '';
    for (var i = 0; i < chests.length; i++) {
      var c = chests[i];
      var icon = c.revealed ? '&#128065;' : '&#128274;';
      tabsHtml += '<button type="button" class="btn btn-xs btn-ghost ' + (current && c.id === current.id ? 'is-active' : '') + '" data-loot-select="' + utils.escapeHtml(c.id) + '">' + icon + ' ' + utils.escapeHtml(c.name) + '</button>';
    }

    var bodyHtml = '';
    if (!current) {
      bodyHtml = '<p class="muted">Nenhum baú ou tabela de tesouro criado ainda. Clique em "+ Novo Baú".</p>';
    } else {
      var chars = stateMod.data.characters || [];
      var charOptions = '';
      for (var p = 0; p < chars.length; p++) {
        charOptions += '<option value="' + utils.escapeHtml(chars[p].id) + '">' + utils.escapeHtml(chars[p].name) + '</option>';
      }

      var itemsHtml = '';
      if (current.items.length === 0) {
        itemsHtml = '<p class="muted">Baú vazio. Gere um tesouro rápido, busque no Compêndio ou adicione um item personalizado.</p>';
      } else {
        for (var j = 0; j < current.items.length; j++) {
          var it = current.items[j];
          var isOutOfStock = utils.toInt(it.qty, 0) <= 0;
          itemsHtml += '' +
            '<div class="entry-card">' +
              '<div class="row-between" style="flex-wrap:wrap; margin-bottom:6px;">' +
                '<input type="text" data-loot-item-field="name" data-idx="' + j + '" value="' + utils.escapeHtml(it.name) + '" placeholder="Nome do item" style="font-weight:700; flex:1 1 180px; margin-right:6px;">' +
                '<div class="row-wrap">' +
                  '<span class="muted">Qtd:</span>' +
                  '<input type="number" min="0" data-loot-item-int="qty" data-idx="' + j + '" value="' + it.qty + '" style="width:54px; padding:3px 6px;">' +
                  '<span class="muted" title="Chance relativa no sorteio aleatório da tabela">Chance:</span>' +
                  '<input type="number" min="1" data-loot-item-int="weight" data-idx="' + j + '" value="' + it.weight + '" style="width:50px; padding:3px 6px;">' +
                  '<button type="button" class="btn btn-xs btn-danger" data-loot-del-item="' + j + '">&#10005;</button>' +
                '</div>' +
              '</div>' +
              '<div class="grid-2">' +
                '<input type="text" data-loot-item-field="tag" data-idx="' + j + '" value="' + utils.escapeHtml(it.tag) + '" placeholder="Tag/Raridade (ex: Consumível, Mágico)">' +
                '<input type="text" data-loot-item-field="notes" data-idx="' + j + '" value="' + utils.escapeHtml(it.notes) + '" placeholder="Descrição / efeito">' +
              '</div>' +
              '<div class="row-between" style="margin-top:6px; flex-wrap:wrap;">' +
                (it.claimedBy ? '<span class="badge badge-heal">Pegou: ' + utils.escapeHtml(it.claimedBy) + '</span>' : '<span class="muted">Disponível</span>') +
                (chars.length > 0 ? (
                  '<div class="row-wrap">' +
                    '<select id="loot-give-char-' + j + '" style="width:auto; min-width:130px; padding:3px 26px 3px 8px; min-height:30px;">' + charOptions + '</select>' +
                    '<button type="button" class="btn btn-xs btn-primary" data-loot-give-idx="' + j + '"' + (isOutOfStock ? ' disabled' : '') + '>Enviar 1 p/ Ficha</button>' +
                  '</div>'
                ) : '') +
              '</div>' +
            '</div>';
        }
      }

      bodyHtml = '' +
        '<div class="row-between" style="flex-wrap:wrap; margin-bottom:8px;">' +
          '<input id="loot-chest-name" type="text" value="' + utils.escapeHtml(current.name) + '" placeholder="Nome do Baú / Encontro" style="flex:1 1 200px; font-weight:700; margin-right:8px;">' +
          '<div class="row-wrap">' +
            '<button type="button" class="btn btn-sm ' + (current.revealed ? 'btn-heal' : 'btn-ghost') + '" data-loot-action="toggle-reveal">' +
              (current.revealed ? '&#128065; Revelado aos Jogadores' : '&#128274; Oculto (Só Mestre)') +
            '</button>' +
            '<button type="button" class="btn btn-sm btn-danger" data-loot-action="del-chest">Excluir Baú</button>' +
          '</div>' +
        '</div>' +

        '<div class="row-wrap" style="margin-bottom:10px;">' +
          '<button type="button" class="btn btn-xs" data-loot-gen="low">&#10024; Gerar Tesouro (Nív 1-4)</button>' +
          '<button type="button" class="btn btn-xs" data-loot-gen="mid">&#10024; Tesouro (Nív 5-10)</button>' +
          '<button type="button" class="btn btn-xs" data-loot-gen="high">&#10024; Tesouro (Nív 11+)</button>' +
          '<button type="button" class="btn btn-xs btn-arcane" data-loot-action="roll-table">&#127922; Sortear 1 Item</button>' +
          '<button type="button" class="btn btn-xs btn-primary" data-loot-action="open-compendium">&#128214; Buscar Item</button>' +
          '<button type="button" class="btn btn-xs" data-loot-action="add-item">+ Item Personalizado</button>' +
        '</div>' +

        '<div class="row-between" style="flex-wrap:wrap; margin-bottom:10px; padding:8px; border-radius:8px; background-color:var(--bg-elevated); border:1px solid var(--border-color);">' +
          '<div class="row-wrap">' +
            '<span class="badge">PC <input type="number" min="0" data-loot-coin="pc" value="' + current.coins.pc + '" style="width:52px; display:inline-block; padding:2px 5px; margin-left:3px;"></span>' +
            '<span class="badge">PP <input type="number" min="0" data-loot-coin="pp" value="' + current.coins.pp + '" style="width:52px; display:inline-block; padding:2px 5px; margin-left:3px;"></span>' +
            '<span class="badge">PE <input type="number" min="0" data-loot-coin="pe" value="' + current.coins.pe + '" style="width:52px; display:inline-block; padding:2px 5px; margin-left:3px;"></span>' +
            '<span class="badge badge-gold">PO <input type="number" min="0" data-loot-coin="po" value="' + current.coins.po + '" style="width:58px; display:inline-block; padding:2px 5px; margin-left:3px;"></span>' +
            '<span class="badge">PL <input type="number" min="0" data-loot-coin="pl" value="' + current.coins.pl + '" style="width:52px; display:inline-block; padding:2px 5px; margin-left:3px;"></span>' +
          '</div>' +
          '<button type="button" class="btn btn-xs btn-heal" data-loot-action="split-coins">Dividir Moedas c/ Grupo</button>' +
        '</div>' +

        itemsHtml;
    }

    return '' +
      '<div class="card">' +
        '<div class="card-header" style="flex-wrap:wrap;">' +
          '<div>' +
            '<h3 class="card-title">&#127873; Tesouro &amp; Baús</h3>' +
            '<span class="muted">Monte baús ocultos e revele aos jogadores na hora certa</span>' +
          '</div>' +
          '<button type="button" class="btn btn-sm btn-primary" data-loot-action="add-chest">+ Novo Baú</button>' +
        '</div>' +
        '<div class="row-wrap" style="margin-bottom:10px;">' + tabsHtml + '</div>' +
        bodyHtml +
      '</div>';
  }

  function hasAnyCoins(coins) {
    if (!coins) return false;
    return (coins.pc || 0) + (coins.pp || 0) + (coins.pe || 0) + (coins.po || 0) + (coins.pl || 0) > 0;
  }

  function formatCoinsText(coins) {
    var parts = [];
    if (coins.pl > 0) parts.push(coins.pl + ' PL');
    if (coins.po > 0) parts.push(coins.po + ' PO');
    if (coins.pe > 0) parts.push(coins.pe + ' PE');
    if (coins.pp > 0) parts.push(coins.pp + ' PP');
    if (coins.pc > 0) parts.push(coins.pc + ' PC');
    return parts.join(', ');
  }

  function renderPlayerLootBanner(activeChar) {
    var chests = stateMod.data.lootChests || [];
    var visibleCards = '';
    for (var i = 0; i < chests.length; i++) {
      var ch = chests[i];
      if (!ch || !ch.revealed) continue;

      var availItems = [];
      for (var j = 0; j < ch.items.length; j++) {
        if (utils.toInt(ch.items[j].qty, 0) > 0) {
          availItems.push(ch.items[j]);
        }
      }
      var hasCoins = hasAnyCoins(ch.coins);
      if (availItems.length === 0 && !hasCoins) continue;

      var rows = '';
      if (hasCoins) {
        rows += '' +
          '<div class="row-between loot-player-row">' +
            '<span>&#128176; <strong>Moedas:</strong> ' + utils.escapeHtml(formatCoinsText(ch.coins)) + '</span>' +
            '<button type="button" class="btn btn-xs btn-heal" data-claim-coins="' + utils.escapeHtml(ch.id) + '">Pegar Moedas</button>' +
          '</div>';
      }
      for (var k = 0; k < availItems.length; k++) {
        var it = availItems[k];
        rows += '' +
          '<div class="row-between loot-player-row">' +
            '<div style="flex:1 1 180px; margin-right:8px;">' +
              '<strong>' + utils.escapeHtml(it.name) + '</strong> ' +
              '<span class="badge">x' + it.qty + '</span> ' +
              '<span class="badge">' + utils.escapeHtml(it.tag) + '</span>' +
              (it.notes ? '<div class="muted">' + utils.escapeHtml(it.notes) + '</div>' : '') +
            '</div>' +
            '<button type="button" class="btn btn-xs btn-primary" data-claim-chest="' + utils.escapeHtml(ch.id) + '" data-claim-item="' + utils.escapeHtml(it.id) + '">Pegar 1</button>' +
          '</div>';
      }

      visibleCards += '' +
        '<div class="loot-banner-chest">' +
          '<div class="row-between" style="margin-bottom:6px;">' +
            '<strong>&#127942; ' + utils.escapeHtml(ch.name) + '</strong>' +
            '<span class="badge badge-gold">Tesouro Revelado</span>' +
          '</div>' +
          rows +
        '</div>';
    }

    if (!visibleCards || !activeChar) return '';
    return '' +
      '<div class="card loot-player-banner">' +
        '<div class="card-header"><h3 class="card-title">&#127942; Tesouro Disponível para ' + utils.escapeHtml(activeChar.name) + '</h3></div>' +
        visibleCards +
      '</div>';
  }

  function handleDmLootClick(target) {
    var selId = target.getAttribute('data-loot-select');
    if (selId) {
      activeChestId = selId;
      DND.uiDm.render();
      return true;
    }

    var action = target.getAttribute('data-loot-action');
    var chest = ensureActiveChest();

    if (action === 'add-chest') {
      var newChest = stateMod.createDefaultChest({
        name: 'Baú #' + ((stateMod.data.lootChests || []).length + 1),
        revealed: false
      });
      stateMod.data.lootChests.push(newChest);
      activeChestId = newChest.id;
      syncLootOut();
      DND.uiDm.render();
      return true;
    }

    if (!chest) return false;

    if (action === 'del-chest') {
      if (confirm('Excluir o baú "' + chest.name + '"?')) {
        stateMod.data.lootChests = stateMod.data.lootChests.filter(function (c) { return c.id !== chest.id; });
        activeChestId = stateMod.data.lootChests[0] ? stateMod.data.lootChests[0].id : '';
        syncLootOut();
        DND.uiDm.render();
      }
      return true;
    }

    if (action === 'toggle-reveal') {
      chest.revealed = !chest.revealed;
      chest.updatedAt = Date.now();
      syncLootOut();
      utils.showToast(chest.revealed ? ('"' + chest.name + '" revelado aos jogadores!') : ('"' + chest.name + '" ocultado novamente.'));
      DND.uiDm.render();
      return true;
    }

    if (action === 'add-item') {
      chest.items.push({ id: utils.uid('loot'), name: 'Novo Item', qty: 1, tag: 'Tesouro', notes: '', weight: 1, claimedBy: '' });
      chest.updatedAt = Date.now();
      syncLootOut();
      DND.uiDm.render();
      return true;
    }

    if (action === 'open-compendium') {
      if (DND.uiCompendium) {
        DND.uiCompendium.open({ category: 'magicitems', targetChestId: chest.id });
      }
      return true;
    }

    if (action === 'roll-table') {
      var availPool = [];
      for (var ai = 0; ai < chest.items.length; ai++) {
        if (utils.toInt(chest.items[ai].qty, 0) > 0) {
          availPool.push({
            item: chest.items[ai],
            index: ai + 1,
            weight: Math.max(1, utils.toInt(chest.items[ai].weight, 1))
          });
        }
      }
      if (availPool.length === 0) {
        utils.showToast('Nenhum item disponível (qtd > 0) na tabela para sortear.');
        return true;
      }
      var pickedWrap = pickWeighted(availPool);
      var picked = pickedWrap.item;
      var pickedIdx = pickedWrap.index;
      utils.showToast('Sorteado em "' + chest.name + '": ' + picked.name);
      var rollEntry = {
        id: utils.uid('roll'),
        ts: Date.now(),
        roller: stateMod.data.settings.displayName || 'Mestre',
        label: 'Tesouro (' + chest.name + '): ' + picked.name,
        formula: 'Tabela (' + availPool.length + ' itens)',
        mode: 'normal',
        rolls: [pickedIdx],
        total: pickedIdx,
        isCrit: false,
        isFumble: false,
        secret: !chest.revealed
      };
      stateMod.addDiceRoll(rollEntry);
      if (chest.revealed && DND.sync) {
        DND.sync.publishDiceRoll(rollEntry);
      }
      return true;
    }

    if (action === 'split-coins') {
      var chars = stateMod.data.characters || [];
      if (chars.length === 0 || !hasAnyCoins(chest.coins)) {
        utils.showToast('Sem moedas para dividir ou sem personagens.');
        return true;
      }
      var coinKeys = ['pc', 'pp', 'pe', 'po', 'pl'];
      for (var ck = 0; ck < coinKeys.length; ck++) {
        var key = coinKeys[ck];
        var total = utils.toInt(chest.coins[key], 0);
        if (total <= 0) continue;
        var share = Math.floor(total / chars.length);
        var rem = total % chars.length;
        for (var ci = 0; ci < chars.length; ci++) {
          var addObj = {};
          addObj[key] = share + (ci < rem ? 1 : 0);
          stateMod.addCoinsToCharacter(chars[ci], addObj);
        }
        chest.coins[key] = 0;
      }
      chest.updatedAt = Date.now();
      stateMod.save();
      if (DND.sync) {
        for (var pi = 0; pi < chars.length; pi++) {
          DND.sync.publishCharacterUpdate(chars[pi].id, true);
        }
        DND.sync.publishLootUpdate();
      }
      utils.showToast('Moedas divididas entre os ' + chars.length + ' personagens!');
      DND.uiDm.render();
      return true;
    }

    var genTier = target.getAttribute('data-loot-gen');
    if (genTier) {
      generateTreasure(chest, genTier);
      syncLootOut();
      utils.showToast('Tesouro gerado em "' + chest.name + '"!');
      DND.uiDm.render();
      return true;
    }

    var delIdx = target.getAttribute('data-loot-del-item');
    if (delIdx !== null) {
      var idx = utils.toInt(delIdx, -1);
      if (idx >= 0) {
        chest.items.splice(idx, 1);
        chest.updatedAt = Date.now();
        syncLootOut();
        DND.uiDm.render();
      }
      return true;
    }

    var giveIdx = target.getAttribute('data-loot-give-idx');
    if (giveIdx !== null) {
      var gIdx = utils.toInt(giveIdx, -1);
      var item = chest.items[gIdx];
      var sel = document.getElementById('loot-give-char-' + gIdx);
      var ch = sel ? stateMod.getCharacterById(sel.value) : null;
      if (item && ch && item.qty > 0) {
        stateMod.addItemToCharacterInventory(ch, { name: item.name, qty: 1, tag: item.tag, notes: item.notes });
        item.qty -= 1;
        item.claimedBy = item.claimedBy ? (item.claimedBy + ', ' + ch.name) : ch.name;
        chest.updatedAt = Date.now();
        stateMod.save();
        if (DND.sync) {
          DND.sync.publishCharacterUpdate(ch.id, true);
          DND.sync.publishLootUpdate();
        }
        utils.showToast('1x ' + item.name + ' enviado para ' + ch.name + '!');
        DND.uiDm.render();
      } else if (item && item.qty <= 0) {
        utils.showToast('Sem unidades disponíveis de ' + item.name + '.');
      }
      return true;
    }

    return false;
  }

  function handleDmLootInput(el) {
    var chest = ensureActiveChest();
    if (!chest || !el) return false;

    if (el.id === 'loot-chest-name') {
      chest.name = el.value;
      var chestBtns = document.querySelectorAll('[data-loot-select]');
      for (var cb = 0; cb < chestBtns.length; cb++) {
        if (chestBtns[cb].getAttribute('data-loot-select') === chest.id) {
          chestBtns[cb].innerHTML = (chest.revealed ? '&#128065; ' : '&#128274; ') + utils.escapeHtml(el.value || 'Baú');
          break;
        }
      }
      chest.updatedAt = Date.now();
      stateMod.save();
      if (chest.revealed) debouncedLootSync();
      return true;
    }

    var coinKey = el.getAttribute('data-loot-coin');
    if (coinKey) {
      chest.coins[coinKey] = Math.max(0, utils.toInt(el.value, 0));
      chest.updatedAt = Date.now();
      stateMod.save();
      if (chest.revealed) debouncedLootSync();
      return true;
    }

    var itemField = el.getAttribute('data-loot-item-field');
    var itemInt = el.getAttribute('data-loot-item-int');
    if (itemField || itemInt) {
      var idx = utils.toInt(el.getAttribute('data-idx'), -1);
      var it = chest.items[idx];
      if (!it) return false;
      if (itemField) it[itemField] = el.value;
      if (itemInt) it[itemInt] = Math.max(itemInt === 'weight' ? 1 : 0, utils.toInt(el.value, 0));
      chest.updatedAt = Date.now();
      stateMod.save();
      if (chest.revealed) debouncedLootSync();
      return true;
    }

    return false;
  }

  function handlePlayerClaimClick(target, activeChar) {
    if (!target || !activeChar) return false;

    var claimCoinsChestId = target.getAttribute('data-claim-coins');
    if (claimCoinsChestId) {
      var chestC = stateMod.getChestById(claimCoinsChestId);
      if (chestC && chestC.revealed && hasAnyCoins(chestC.coins)) {
        stateMod.addCoinsToCharacter(activeChar, chestC.coins);
        chestC.coins = { pc: 0, pp: 0, pe: 0, po: 0, pl: 0 };
        chestC.updatedAt = Date.now();
        stateMod.save();
        if (DND.sync) {
          DND.sync.publishCharacterUpdate(activeChar.id, true);
          if (stateMod.data.settings.role === 'dm') DND.sync.publishLootUpdate();
          else DND.sync.publishLootClaim({ chestId: chestC.id, claimCoins: true, charId: activeChar.id, charName: activeChar.name });
        }
        utils.showToast('Moedas coletadas por ' + activeChar.name + '!');
        DND.uiSheet.render();
      }
      return true;
    }

    var claimChestId = target.getAttribute('data-claim-chest');
    var claimItemId = target.getAttribute('data-claim-item');
    if (claimChestId && claimItemId) {
      var chest = stateMod.getChestById(claimChestId);
      if (!chest || !chest.revealed) return true;
      for (var i = 0; i < chest.items.length; i++) {
        var it = chest.items[i];
        if (it.id === claimItemId && it.qty > 0) {
          stateMod.addItemToCharacterInventory(activeChar, {
            name: it.name,
            qty: 1,
            tag: it.tag,
            notes: it.notes
          });
          it.qty -= 1;
          it.claimedBy = it.claimedBy ? (it.claimedBy + ', ' + activeChar.name) : activeChar.name;
          chest.updatedAt = Date.now();
          stateMod.save();
          if (DND.sync) {
            DND.sync.publishCharacterUpdate(activeChar.id, true);
            if (stateMod.data.settings.role === 'dm') DND.sync.publishLootUpdate();
            else DND.sync.publishLootClaim({ chestId: chest.id, itemId: it.id, qty: 1, charId: activeChar.id, charName: activeChar.name });
          }
          utils.showToast(it.name + ' guardado na mochila de ' + activeChar.name + '!');
          DND.uiSheet.render();
          break;
        }
      }
      return true;
    }

    return false;
  }

  DND.uiLoot = {
    renderDmLootSection: renderDmLootSection,
    renderPlayerLootBanner: renderPlayerLootBanner,
    handleDmLootClick: handleDmLootClick,
    handleDmLootInput: handleDmLootInput,
    handlePlayerClaimClick: handlePlayerClaimClick
  };
})(typeof window !== 'undefined' ? window : global);
