/* ==========================================================================
   Lojas / Mercadores Customizados (DM) & Compra com Desconto Automático (Jogadores)
   ========================================================================== */
(function (root) {
  'use strict';

  var DND = root.DND = root.DND || {};
  var utils = DND.utils;
  var stateMod = DND.state;

  var activeShopId = '';

  var SHOP_PRESETS = {
    alchemist: {
      name: 'Boticário & Alquimista',
      items: [
        { name: 'Poção de Cura', qty: 4, pricePo: 50, pricePp: 0, tag: 'Consumível', notes: '2d4+2 PV (Ação Bônus na 5.5e).' },
        { name: 'Poção de Cura Maior', qty: 2, pricePo: 150, pricePp: 0, tag: 'Consumível', notes: '4d4+4 PV.' },
        { name: 'Antídoto (Frasco)', qty: 3, pricePo: 50, pricePp: 0, tag: 'Consumível', notes: 'Vantagem contra venenos por 1h.' },
        { name: 'Fogo Alquímico', qty: 2, pricePo: 50, pricePp: 0, tag: 'Consumível', notes: '1d4 de fogo por turno.' }
      ]
    },
    smith: {
      name: 'Ferreiro da Vila',
      items: [
        { name: 'Espada Longa', qty: 2, pricePo: 15, pricePp: 0, tag: 'Arma', notes: '1d8 cortante (Versátil 1d10), Maestria: Debilitar (Sap).' },
        { name: 'Escudo de Aço', qty: 2, pricePo: 10, pricePp: 0, tag: 'Escudo', notes: '+2 na CA.' },
        { name: 'Adaga Prateada', qty: 2, pricePo: 102, pricePp: 0, tag: 'Arma Especial', notes: '1d4 perfurante (prata).' },
        { name: 'Cota de Malha', qty: 1, pricePo: 75, pricePp: 0, tag: 'Armadura Pesada', notes: 'CA 16 (FOR 13, Desv. Furtividade).' }
      ]
    },
    arcane: {
      name: 'Empório Arcano',
      items: [
        { name: 'Pergaminho de 1º Círculo', qty: 3, pricePo: 25, pricePp: 0, tag: 'Pergaminho', notes: 'Magia de 1º círculo à escolha do Mestre.' },
        { name: 'Foco Arcano (Cristal)', qty: 2, pricePo: 10, pricePp: 0, tag: 'Foco', notes: 'Substitui componentes sem custo.' },
        { name: 'Pérola de Identificação', qty: 1, pricePo: 100, pricePp: 0, tag: 'Componente', notes: 'Componente para a magia Identificar.' },
        { name: 'Mochila de Carga', qty: 1, pricePo: 400, pricePp: 0, tag: 'Mágico (Incomum)', notes: 'Espaço extradimensional até 225 kg.' }
      ]
    }
  };

  function ensureActiveShop() {
    var shops = stateMod.data.shops || [];
    if (shops.length === 0) return null;
    for (var i = 0; i < shops.length; i++) {
      if (shops[i].id === activeShopId) return shops[i];
    }
    activeShopId = shops[0].id;
    return shops[0];
  }

  function syncShopsOut() {
    stateMod.save();
    if (DND.sync) {
      DND.sync.publishShopUpdate();
    }
  }

  var debouncedShopSync = utils.debounce(function () {
    if (DND.sync) DND.sync.publishShopUpdate();
  }, 350);

  function formatPlayerBalance(cur) {
    var c = cur || {};
    var pl = utils.toInt(c.pl, 0);
    var po = utils.toInt(c.po, 0);
    var pe = utils.toInt(c.pe, 0);
    var pp = utils.toInt(c.pp, 0);
    var pc = utils.toInt(c.pc, 0);
    var parts = [];
    if (pl > 0) parts.push(pl + ' PL');
    parts.push(po + ' PO');
    if (pe > 0) parts.push(pe + ' PE');
    if (pp > 0) parts.push(pp + ' PP');
    if (pc > 0) parts.push(pc + ' PC');
    return parts.join(' &bull; ');
  }

  function formatPrice(po, pp) {
    var p = [];
    if (utils.toInt(po, 0) > 0) p.push(utils.toInt(po, 0) + ' PO');
    if (utils.toInt(pp, 0) > 0) p.push(utils.toInt(pp, 0) + ' PP');
    return p.length > 0 ? p.join(' ') : 'Grátis';
  }

  function renderDmShopsSection() {
    var shops = stateMod.data.shops || [];
    var current = ensureActiveShop();

    var tabsHtml = '';
    for (var i = 0; i < shops.length; i++) {
      var s = shops[i];
      var icon = s.revealed ? '&#127978;' : '&#128274;';
      tabsHtml += '<button type="button" class="btn btn-xs btn-ghost ' + (current && s.id === current.id ? 'is-active' : '') + '" data-shop-select="' + utils.escapeHtml(s.id) + '">' + icon + ' ' + utils.escapeHtml(s.name) + '</button>';
    }

    var bodyHtml = '';
    if (!current) {
      bodyHtml = '<p class="muted">Nenhuma loja criada ainda. Clique em "+ Nova Loja" para abrir uma taverna, ferreiro ou loja.</p>';
    } else {
      var itemsHtml = '';
      if (current.items.length === 0) {
        itemsHtml = '<p class="muted">Loja sem itens. Preencha rápido com um modelo acima ou busque no Compêndio.</p>';
      } else {
        for (var j = 0; j < current.items.length; j++) {
          var it = current.items[j];
          itemsHtml += '' +
            '<div class="entry-card">' +
              '<div class="row-between" style="flex-wrap:wrap; margin-bottom:6px;">' +
                '<input type="text" data-shop-item-field="name" data-idx="' + j + '" value="' + utils.escapeHtml(it.name) + '" placeholder="Nome da mercadoria" style="font-weight:700; flex:1 1 170px; margin-right:6px;">' +
                '<div class="row-wrap">' +
                  '<span class="muted">Estoque:</span>' +
                  '<input type="number" min="0" data-shop-item-int="qty" data-idx="' + j + '" value="' + it.qty + '" style="width:52px; padding:3px 6px;">' +
                  '<span class="badge badge-gold">PO <input type="number" min="0" data-shop-item-int="pricePo" data-idx="' + j + '" value="' + it.pricePo + '" style="width:56px; display:inline-block; padding:2px 5px; margin-left:3px;"></span>' +
                  '<span class="badge">PP <input type="number" min="0" data-shop-item-int="pricePp" data-idx="' + j + '" value="' + it.pricePp + '" style="width:48px; display:inline-block; padding:2px 5px; margin-left:3px;"></span>' +
                  '<button type="button" class="btn btn-xs btn-danger" data-shop-del-item="' + j + '">&#10005;</button>' +
                '</div>' +
              '</div>' +
              '<div class="grid-2">' +
                '<input type="text" data-shop-item-field="tag" data-idx="' + j + '" value="' + utils.escapeHtml(it.tag) + '" placeholder="Tag/Tipo">' +
                '<input type="text" data-shop-item-field="notes" data-idx="' + j + '" value="' + utils.escapeHtml(it.notes) + '" placeholder="Descrição / efeito">' +
              '</div>' +
            '</div>';
        }
      }

      bodyHtml = '' +
        '<div class="row-between" style="flex-wrap:wrap; margin-bottom:8px;">' +
          '<input id="shop-name-input" type="text" value="' + utils.escapeHtml(current.name) + '" placeholder="Nome da Loja" style="flex:1 1 200px; font-weight:700; margin-right:8px;">' +
          '<div class="row-wrap">' +
            '<button type="button" class="btn btn-sm ' + (current.revealed ? 'btn-heal' : 'btn-ghost') + '" data-shop-action="toggle-reveal">' +
              (current.revealed ? '&#127978; Loja Aberta aos Jogadores' : '&#128274; Loja Fechada (Só Mestre)') +
            '</button>' +
            '<button type="button" class="btn btn-sm btn-danger" data-shop-action="del-shop">Excluir Loja</button>' +
          '</div>' +
        '</div>' +
        '<div class="row-wrap" style="margin-bottom:10px;">' +
          '<button type="button" class="btn btn-xs" data-shop-preset="alchemist">&#10024; Alquimista</button>' +
          '<button type="button" class="btn btn-xs" data-shop-preset="smith">&#10024; Ferreiro</button>' +
          '<button type="button" class="btn btn-xs" data-shop-preset="arcane">&#10024; Arcanista</button>' +
          '<button type="button" class="btn btn-xs btn-primary" data-shop-action="open-compendium">&#128214; Buscar Item</button>' +
          '<button type="button" class="btn btn-xs" data-shop-action="add-item">+ Item Personalizado</button>' +
        '</div>' +
        itemsHtml;
    }

    return '' +
      '<div class="card">' +
        '<div class="card-header" style="flex-wrap:wrap;">' +
          '<div>' +
            '<h3 class="card-title">&#127978; Lojas</h3>' +
            '<span class="muted">Abra uma loja para os jogadores comprarem direto com suas moedas</span>' +
          '</div>' +
          '<button type="button" class="btn btn-sm btn-primary" data-shop-action="add-shop">+ Nova Loja</button>' +
        '</div>' +
        '<div class="row-wrap" style="margin-bottom:10px;">' + tabsHtml + '</div>' +
        bodyHtml +
      '</div>';
  }

  function renderPlayerShopBanner(activeChar) {
    if (!activeChar) return '';
    var shops = stateMod.data.shops || [];
    var cards = '';
    for (var i = 0; i < shops.length; i++) {
      var sh = shops[i];
      if (!sh || !sh.revealed) continue;
      var avail = [];
      for (var j = 0; j < sh.items.length; j++) {
        if (utils.toInt(sh.items[j].qty, 0) > 0) avail.push(sh.items[j]);
      }
      if (avail.length === 0) continue;

      var rows = '';
      for (var k = 0; k < avail.length; k++) {
        var it = avail[k];
        var priceLabel = formatPrice(it.pricePo, it.pricePp);
        rows += '' +
          '<div class="row-between loot-player-row">' +
            '<div style="flex:1 1 180px; margin-right:8px;">' +
              '<strong>' + utils.escapeHtml(it.name) + '</strong> ' +
              '<span class="badge">Estoque: ' + it.qty + '</span> ' +
              '<span class="badge badge-gold">' + utils.escapeHtml(priceLabel) + '</span>' +
              (it.notes ? '<div class="muted">' + utils.escapeHtml(it.notes) + '</div>' : '') +
            '</div>' +
            '<button type="button" class="btn btn-xs btn-primary" data-buy-shop="' + utils.escapeHtml(sh.id) + '" data-buy-item="' + utils.escapeHtml(it.id) + '">Comprar</button>' +
          '</div>';
      }

      cards += '' +
        '<div class="loot-banner-chest">' +
          '<div class="row-between" style="margin-bottom:6px;">' +
            '<strong>&#127978; ' + utils.escapeHtml(sh.name) + '</strong>' +
            '<span class="badge badge-heal">Aberta</span>' +
          '</div>' +
          rows +
        '</div>';
    }

    if (!cards) return '';
    var cur = activeChar.currency || { pc: 0, pp: 0, pe: 0, po: 0, pl: 0 };
    return '' +
      '<div class="card loot-player-banner">' +
        '<div class="card-header">' +
          '<h3 class="card-title">&#127978; Lojas Abertas</h3>' +
          '<span class="badge badge-gold">Seu saldo: ' + formatPlayerBalance(cur) + '</span>' +
        '</div>' +
        cards +
      '</div>';
  }

  function handleDmShopClick(target) {
    var selId = target.getAttribute('data-shop-select');
    if (selId) {
      activeShopId = selId;
      DND.uiDm.render();
      return true;
    }

    var action = target.getAttribute('data-shop-action');
    var shop = ensureActiveShop();

    if (action === 'add-shop') {
      var newShop = stateMod.createDefaultShop({
        name: 'Loja #' + ((stateMod.data.shops || []).length + 1),
        revealed: false
      });
      stateMod.data.shops.push(newShop);
      activeShopId = newShop.id;
      syncShopsOut();
      DND.uiDm.render();
      return true;
    }

    if (!shop) return false;

    if (action === 'del-shop') {
      if (confirm('Excluir a loja "' + shop.name + '"?')) {
        stateMod.data.shops = stateMod.data.shops.filter(function (s) { return s.id !== shop.id; });
        activeShopId = stateMod.data.shops[0] ? stateMod.data.shops[0].id : '';
        syncShopsOut();
        DND.uiDm.render();
      }
      return true;
    }

    if (action === 'toggle-reveal') {
      shop.revealed = !shop.revealed;
      shop.updatedAt = Date.now();
      syncShopsOut();
      utils.showToast(shop.revealed ? ('Loja "' + shop.name + '" aberta aos jogadores!') : ('Loja "' + shop.name + '" fechada.'));
      DND.uiDm.render();
      return true;
    }

    if (action === 'add-item') {
      shop.items.push({ id: utils.uid('sitem'), name: 'Mercadoria', qty: 1, pricePo: 10, pricePp: 0, tag: 'Equipamento', notes: '' });
      shop.updatedAt = Date.now();
      syncShopsOut();
      DND.uiDm.render();
      return true;
    }

    if (action === 'open-compendium') {
      if (DND.uiCompendium) {
        DND.uiCompendium.open({ category: 'magicitems', targetShopId: shop.id });
      }
      return true;
    }

    var presetKey = target.getAttribute('data-shop-preset');
    if (presetKey && SHOP_PRESETS[presetKey]) {
      var tpl = SHOP_PRESETS[presetKey];
      var curShopName = String(shop.name || '').trim();
      if (!curShopName || /^(Mercador|Loja)\s*#\d+$/i.test(curShopName) || /^Nova Loja$/i.test(curShopName)) {
        shop.name = tpl.name;
      }
      for (var i = 0; i < tpl.items.length; i++) {
        var pi = tpl.items[i];
        var targetItemName = String(pi.name || '').trim().toLowerCase();
        var existingItem = null;
        for (var ex = 0; ex < shop.items.length; ex++) {
          if (String(shop.items[ex].name || '').trim().toLowerCase() === targetItemName) {
            existingItem = shop.items[ex];
            break;
          }
        }
        if (existingItem) {
          existingItem.qty = Math.max(0, utils.toInt(existingItem.qty, 0)) + utils.toInt(pi.qty, 1);
        } else {
          shop.items.push({
            id: utils.uid('sitem'),
            name: pi.name,
            qty: pi.qty,
            pricePo: pi.pricePo,
            pricePp: pi.pricePp,
            tag: pi.tag,
            notes: pi.notes
          });
        }
      }
      shop.updatedAt = Date.now();
      syncShopsOut();
      utils.showToast('Estoque de ' + tpl.name + ' adicionado!');
      DND.uiDm.render();
      return true;
    }

    var delIdx = target.getAttribute('data-shop-del-item');
    if (delIdx !== null) {
      var idx = utils.toInt(delIdx, -1);
      if (idx >= 0) {
        shop.items.splice(idx, 1);
        shop.updatedAt = Date.now();
        syncShopsOut();
        DND.uiDm.render();
      }
      return true;
    }

    return false;
  }

  function handleDmShopInput(el) {
    var shop = ensureActiveShop();
    if (!shop || !el) return false;

    if (el.id === 'shop-name-input') {
      shop.name = el.value;
      var shopBtns = document.querySelectorAll('[data-shop-select]');
      for (var sb = 0; sb < shopBtns.length; sb++) {
        if (shopBtns[sb].getAttribute('data-shop-select') === shop.id) {
          shopBtns[sb].innerHTML = (shop.revealed ? '&#127978; ' : '&#128274; ') + utils.escapeHtml(el.value || 'Loja');
          break;
        }
      }
      shop.updatedAt = Date.now();
      stateMod.save();
      if (shop.revealed) debouncedShopSync();
      return true;
    }

    var field = el.getAttribute('data-shop-item-field');
    var intField = el.getAttribute('data-shop-item-int');
    if (field || intField) {
      var idx = utils.toInt(el.getAttribute('data-idx'), -1);
      var it = shop.items[idx];
      if (!it) return false;
      if (field) it[field] = el.value;
      if (intField) it[intField] = Math.max(0, utils.toInt(el.value, 0));
      shop.updatedAt = Date.now();
      stateMod.save();
      if (shop.revealed) debouncedShopSync();
      return true;
    }

    return false;
  }

  function handlePlayerBuyClick(target, activeChar) {
    if (!target || !activeChar) return false;
    var shopId = target.getAttribute('data-buy-shop');
    var itemId = target.getAttribute('data-buy-item');
    if (!shopId || !itemId) return false;

    var shop = stateMod.getShopById(shopId);
    if (!shop || !shop.revealed) return true;

    for (var i = 0; i < shop.items.length; i++) {
      var it = shop.items[i];
      if (it.id === itemId && it.qty > 0) {
        var paid = stateMod.deductCoinsFromCharacter(activeChar, it.pricePo, it.pricePp);
        if (!paid) {
          utils.showToast('Moedas insuficientes para comprar ' + it.name + ' (' + formatPrice(it.pricePo, it.pricePp) + ').');
          return true;
        }
        stateMod.addItemToCharacterInventory(activeChar, {
          name: it.name,
          qty: 1,
          tag: it.tag,
          notes: it.notes
        });
        it.qty -= 1;
        shop.updatedAt = Date.now();
        stateMod.save();
        if (DND.sync) {
          DND.sync.publishCharacterUpdate(activeChar.id, true);
          if (stateMod.data.settings.role === 'dm') DND.sync.publishShopUpdate();
          else DND.sync.publishShopBuy({ shopId: shop.id, itemId: it.id, qty: 1, charId: activeChar.id });
        }
        utils.showToast(activeChar.name + ' comprou ' + it.name + '!');
        DND.uiSheet.render();
        break;
      }
    }
    return true;
  }

  DND.uiShops = {
    renderDmShopsSection: renderDmShopsSection,
    renderPlayerShopBanner: renderPlayerShopBanner,
    handleDmShopClick: handleDmShopClick,
    handleDmShopInput: handleDmShopInput,
    handlePlayerBuyClick: handlePlayerBuyClick
  };
})(typeof window !== 'undefined' ? window : global);
