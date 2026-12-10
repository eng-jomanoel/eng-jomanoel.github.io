/* ==========================================================================
   Sincronização em Tempo Real por Código de Sala (Sala Online via MQTT WSS)
   ========================================================================== */
(function (root) {
  'use strict';

  var DND = root.DND = root.DND || {};
  var utils = DND.utils;
  var stateMod = DND.state;
  var MqttClient = DND.MqttLite.MqttClient;

  var clientId = utils.uid('peer');
  var status = 'offline'; // 'offline' | 'connecting' | 'connected' | 'reconnecting'
  var currentBroker = DND.MqttLite.DEFAULT_BROKERS[0];
  var peers = {}; // { peerId: { name, role, lastSeen } }
  var client = null;
  var presenceTimer = null;

  function generateRoomCode() {
    var chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    var code = '';
    for (var i = 0; i < 6; i++) {
      code += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    return code;
  }

  function cleanRoomCode(code) {
    return String(code || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 12);
  }

  function getTopic(roomCode) {
    return 'dnd55-mesa-v1/' + cleanRoomCode(roomCode) + '/bus';
  }

  function getHpStatusLabel(hp, hpMax) {
    var max = Math.max(1, utils.toInt(hpMax, 1));
    var cur = utils.toInt(hp, 0);
    if (cur <= 0) return 'Caído';
    var pct = cur / max;
    if (pct <= 0.25) return 'Crítico';
    if (pct <= 0.6) return 'Ferido';
    return 'Saudável';
  }

  /**
   * Remove notas secretas do DM, inimigos ocultos e PVs ocultos antes de enviar aos jogadores.
   */
  function buildSanitizedCombat() {
    var combat = stateMod.data.combat || { round: 1, activeIndex: 0, entries: [] };
    var entries = combat.entries || [];
    var activeEntry = (combat.activeIndex >= 0 && combat.activeIndex < entries.length) ? entries[combat.activeIndex] : null;
    var activeId = activeEntry ? activeEntry.id : null;

    var visible = [];
    var newActiveIdx = -1;
    for (var i = 0; i < entries.length; i++) {
      var e = entries[i];
      if (e.visibleToPlayers === false) {
        continue;
      }
      var copy = {
        id: e.id,
        name: e.name,
        init: e.init,
        type: e.type,
        charId: e.charId || '',
        visibleToPlayers: true,
        showHpToPlayers: Boolean(e.showHpToPlayers),
        conditions: e.conditions ? e.conditions.slice() : [],
        hpStatus: getHpStatusLabel(e.hp, e.hpMax)
      };
      if (e.showHpToPlayers) {
        copy.hp = e.hp;
        copy.hpMax = e.hpMax;
        copy.ac = e.ac;
      }
      if (activeId !== null && e.id === activeId) {
        newActiveIdx = visible.length;
      }
      visible.push(copy);
    }

    if (visible.length === 0) {
      newActiveIdx = 0;
    }

    return {
      round: combat.round || 1,
      activeIndex: newActiveIdx,
      entries: visible,
      timers: Array.isArray(combat.timers) ? utils.deepClone(combat.timers) : []
    };
  }

  /**
   * Retorna apenas baús de espólio revelados pelo DM. Baús ocultos nunca saem do aparelho do DM.
   */
  function buildSanitizedLoot() {
    var chests = stateMod.data.lootChests || [];
    var out = [];
    for (var i = 0; i < chests.length; i++) {
      if (chests[i] && chests[i].revealed) {
        out.push(utils.deepClone(chests[i]));
      }
    }
    return out;
  }

  /**
   * Retorna apenas lojas abertas pelo DM. Lojas fechadas nunca saem do aparelho do DM.
   */
  function buildSanitizedShops() {
    var shops = stateMod.data.shops || [];
    var out = [];
    for (var i = 0; i < shops.length; i++) {
      if (shops[i] && shops[i].revealed) {
        out.push(utils.deepClone(shops[i]));
      }
    }
    return out;
  }

  /**
   * Retorna apenas handouts mostrados na mesa pelo DM.
   */
  function buildSanitizedHandouts() {
    var handouts = stateMod.data.handouts || [];
    var out = [];
    for (var i = 0; i < handouts.length; i++) {
      if (handouts[i] && handouts[i].shown) {
        out.push(utils.deepClone(handouts[i]));
      }
    }
    return out;
  }

  /**
   * Remove tokens e props ocultos pelo DM antes de enviar o mapa aos jogadores.
   */
  function buildSanitizedMap() {
    var m = (stateMod.getActiveScene ? stateMod.getActiveScene() : stateMod.data.map) || stateMod.createDefaultMap();
    var copy = utils.deepClone(m);
    var visibleTokens = [];
    var toks = copy.tokens || [];
    for (var i = 0; i < toks.length; i++) {
      if (toks[i] && toks[i].visibleToPlayers !== false) {
        visibleTokens.push(toks[i]);
      }
    }
    copy.tokens = visibleTokens;

    var visibleProps = [];
    var props = copy.props || [];
    for (var j = 0; j < props.length; j++) {
      if (props[j] && props[j].visibleToPlayers !== false) {
        visibleProps.push(props[j]);
      }
    }
    copy.props = visibleProps;
    return copy;
  }

  function buildSanitizedWorldTime() {
    return utils.deepClone(stateMod.data.worldTime || stateMod.createDefaultWorldTime());
  }

  function buildSanitizedClocks() {
    var clocks = stateMod.data.clocks || [];
    var out = [];
    for (var i = 0; i < clocks.length; i++) {
      if (clocks[i] && clocks[i].visibleToPlayers !== false) {
        var copy = utils.deepClone(clocks[i]);
        copy.notes = '';
        out.push(copy);
      }
    }
    return out;
  }

  function buildPublicChatLog() {
    var log = stateMod.data.chatLog || [];
    var out = [];
    for (var i = 0; i < log.length; i++) {
      if (log[i] && (!log[i].target || log[i].target === 'all')) {
        out.push(log[i]);
      }
    }
    if (out.length > 80) {
      out = out.slice(out.length - 80);
    }
    return out;
  }

  function canReceiveChatMessage(chatMsg) {
    if (!chatMsg) return false;
    var tgt = chatMsg.target || 'all';
    if (tgt === 'all') return true;
    if (chatMsg.senderId === clientId) return true;
    if (tgt === 'dm') return stateMod.data.settings.role === 'dm';
    if (stateMod.data.settings.role === 'dm') return true;
    return Boolean(stateMod.data.settings.myCharId && tgt === stateMod.data.settings.myCharId);
  }

  function sendPacket(type, payload) {
    var code = cleanRoomCode(stateMod.data.settings.roomCode);
    if (!code || !client || !client.isConnected) return false;
    var envelope = JSON.stringify({
      v: 1,
      type: type,
      sender: clientId,
      senderName: stateMod.data.settings.displayName || (stateMod.data.settings.role === 'dm' ? 'Mestre' : 'Jogador'),
      senderRole: stateMod.data.settings.role,
      ts: Date.now(),
      payload: payload || {}
    });
    return client.publish(getTopic(code), envelope);
  }

  function broadcastFullSync() {
    if (stateMod.data.settings.role !== 'dm') return;
    var publicRolls = [];
    for (var i = 0; i < stateMod.data.diceLog.length; i++) {
      if (!stateMod.data.diceLog[i].secret) {
        publicRolls.push(stateMod.data.diceLog[i]);
      }
    }
    sendPacket('full_sync', {
      characters: stateMod.data.characters,
      combat: buildSanitizedCombat(),
      lootChests: buildSanitizedLoot(),
      shops: buildSanitizedShops(),
      handouts: buildSanitizedHandouts(),
      journal: stateMod.data.journal || [],
      homebrew: stateMod.data.homebrew || [],
      worldTime: buildSanitizedWorldTime(),
      clocks: buildSanitizedClocks(),
      map: buildSanitizedMap(),
      diceLog: publicRolls.slice(0, 30),
      chatLog: buildPublicChatLog()
    });
  }

  var _charTimers = {};

  function _debouncedCharPublish(charId) {
    if (!charId) return;
    if (_charTimers[charId]) {
      clearTimeout(_charTimers[charId]);
    }
    _charTimers[charId] = setTimeout(function () {
      delete _charTimers[charId];
      var ch = stateMod.getCharacterById(charId);
      if (ch) {
        sendPacket('char_update', { character: ch });
      }
    }, 260);
  }

  function publishCharacterUpdate(charId, immediate) {
    if (!charId) return;
    if (immediate) {
      if (_charTimers[charId]) {
        clearTimeout(_charTimers[charId]);
        delete _charTimers[charId];
      }
      var ch = stateMod.getCharacterById(charId);
      if (ch) {
        sendPacket('char_update', { character: ch });
      }
    } else {
      _debouncedCharPublish(charId);
    }
  }

  function publishCharacterAdd(charObj) {
    sendPacket('char_add', { character: charObj });
  }

  function publishCharacterDelete(charId) {
    sendPacket('char_delete', { charId: charId });
  }

  function publishCombatUpdate() {
    if (stateMod.data.settings.role !== 'dm') return;
    sendPacket('combat_update', { combat: buildSanitizedCombat() });
  }

  function publishLootUpdate() {
    if (stateMod.data.settings.role !== 'dm') return;
    sendPacket('loot_update', { lootChests: buildSanitizedLoot() });
  }

  function publishLootClaim(claimObj) {
    if (!claimObj) return;
    sendPacket('loot_claim', claimObj);
  }

  function publishShopUpdate() {
    if (stateMod.data.settings.role !== 'dm') return;
    sendPacket('shop_update', { shops: buildSanitizedShops() });
  }

  function publishShopBuy(buyObj) {
    if (!buyObj) return;
    sendPacket('shop_buy', buyObj);
  }

  function publishHandoutShow(handout) {
    if (stateMod.data.settings.role !== 'dm' || !handout) return;
    sendPacket('handout_show', {
      handout: utils.deepClone(handout),
      handouts: buildSanitizedHandouts()
    });
  }

  function publishHandoutHide(handoutId) {
    if (stateMod.data.settings.role !== 'dm') return;
    sendPacket('handout_hide', {
      handoutId: handoutId,
      handouts: buildSanitizedHandouts()
    });
  }

  function publishJournalSync() {
    sendPacket('journal_sync', { journal: stateMod.data.journal || [] });
  }

  function publishHomebrewSync() {
    sendPacket('homebrew_sync', { homebrew: stateMod.data.homebrew || [] });
  }

  function publishMapFull() {
    if (stateMod.data.settings.role !== 'dm') return;
    sendPacket('map_full', { map: buildSanitizedMap() });
  }

  function publishMapTokenMove(tokenId, x, y) {
    sendPacket('map_token_move', { tokenId: tokenId, x: x, y: y });
  }

  function publishMapTokenAvatar(tokenId, charId, avatar) {
    sendPacket('map_token_avatar', { tokenId: tokenId || '', charId: charId || '', avatar: avatar || '' });
  }

  function publishMapTokenAura(tokenId, auraMeters) {
    if (!tokenId) return;
    sendPacket('map_token_aura', {
      tokenId: tokenId,
      auraMeters: Math.max(0, utils.toInt(auraMeters, 0))
    });
  }

  function publishMapStrokeAdd(stroke) {
    if (!stroke) return;
    sendPacket('map_stroke_add', { stroke: stroke });
  }

  function publishMapStrokeRemove(strokeId) {
    if (!strokeId) return;
    sendPacket('map_stroke_remove', { strokeId: strokeId });
  }

  function publishMapPing(pingObj) {
    if (!pingObj) return;
    sendPacket('map_ping', { ping: pingObj });
  }

  function publishMapAoeAdd(aoe) {
    if (!aoe) return;
    sendPacket('map_aoe_add', { aoe: aoe });
  }

  function publishMapAoeClear() {
    sendPacket('map_aoe_clear', {});
  }

  function publishDiceRoll(rollObj) {
    if (!rollObj || rollObj.secret) return;
    sendPacket('dice_roll', { roll: rollObj });
  }

  function publishWorldUpdate() {
    if (stateMod.data.settings.role !== 'dm') return;
    sendPacket('world_update', { worldTime: buildSanitizedWorldTime() });
  }

  function publishClocksUpdate() {
    if (stateMod.data.settings.role !== 'dm') return;
    sendPacket('clocks_update', { clocks: buildSanitizedClocks() });
  }

  function publishChatMessage(chatObj) {
    if (!chatObj || !chatObj.id) return;
    var packetObj = utils.deepClone(chatObj);
    packetObj.senderId = packetObj.senderId || clientId;
    sendPacket('chat_msg', { chat: packetObj });
  }

  function pruneOldPeers() {
    var now = Date.now();
    var changed = false;
    for (var k in peers) {
      if (Object.prototype.hasOwnProperty.call(peers, k)) {
        if (now - peers[k].lastSeen > 60000) {
          delete peers[k];
          changed = true;
        }
      }
    }
    if (changed) {
      stateMod.emit('sync_status', getStatusInfo());
    }
  }

  function handleIncomingMessage(topic, rawPayload) {
    var msg;
    try {
      msg = JSON.parse(rawPayload);
    } catch (e) {
      return;
    }
    if (!msg || !msg.type || msg.sender === clientId) {
      return;
    }

    // Atualizar presença
    if (msg.type === 'bye') {
      delete peers[msg.sender];
      stateMod.emit('sync_status', getStatusInfo());
      return;
    }

    peers[msg.sender] = {
      name: msg.senderName || 'Mesa',
      role: msg.senderRole || 'player',
      lastSeen: Date.now()
    };

    var p = msg.payload || {};

    if (msg.type === 'hello') {
      sendPacket('presence', {});
      if (stateMod.data.settings.role === 'dm') {
        broadcastFullSync();
      } else {
        var peerHistory = buildPublicChatLog();
        if (peerHistory.length > 0) {
          sendPacket('chat_history', { chatLog: peerHistory });
        }
      }
      stateMod.emit('sync_status', getStatusInfo());
      return;
    }

    if (msg.type === 'chat_history') {
      if (Array.isArray(p.chatLog) && p.chatLog.length > 0) {
        var histAdded = 0;
        var histLatest = null;
        for (var hi = 0; hi < p.chatLog.length; hi++) {
          var hm = p.chatLog[hi];
          if (canReceiveChatMessage(hm) && stateMod.addChatMessage(hm, true)) {
            histAdded += 1;
            if (!histLatest || (hm.ts || 0) >= (histLatest.ts || 0)) {
              histLatest = hm;
            }
          }
        }
        if (histAdded > 0) {
          stateMod.save();
          stateMod.emit('chat_history', { count: histAdded, latest: histLatest });
        }
      }
      return;
    }

    if (msg.type === 'presence') {
      stateMod.emit('sync_status', getStatusInfo());
      return;
    }

    if (msg.type === 'full_sync') {
      // Jogadores aceitam o estado da mesa vindo do Mestre
      if (stateMod.data.settings.role !== 'dm') {
        if (Array.isArray(p.characters) && p.characters.length > 0) {
          stateMod.data.characters = p.characters.map(stateMod.normalizeCharacter);
          if (stateMod.data.settings.activeTab !== 'dm' &&
              stateMod.data.settings.activeTab !== 'map' &&
              !stateMod.getCharacterById(stateMod.data.settings.activeTab)) {
            stateMod.data.settings.activeTab = stateMod.data.characters[0].id;
          }
          if (!stateMod.data.settings.myCharId || !stateMod.getCharacterById(stateMod.data.settings.myCharId)) {
            stateMod.data.settings.myCharId = stateMod.data.characters[0].id;
          }
        }
        if (p.combat) {
          stateMod.data.combat = stateMod.normalizeCombat ? stateMod.normalizeCombat(p.combat) : p.combat;
        }
        if (Array.isArray(p.lootChests)) {
          stateMod.data.lootChests = p.lootChests.map(stateMod.normalizeChest);
        }
        if (Array.isArray(p.shops)) {
          stateMod.data.shops = p.shops.map(stateMod.normalizeShop);
        }
        if (Array.isArray(p.handouts)) {
          stateMod.data.handouts = p.handouts.map(stateMod.createDefaultHandout);
        }
        if (Array.isArray(p.journal)) {
          stateMod.data.journal = p.journal.map(stateMod.createDefaultJournalEntry);
        }
        if (Array.isArray(p.homebrew)) {
          stateMod.data.homebrew = p.homebrew.map(stateMod.createDefaultHomebrew);
        }
        if (p.worldTime) {
          stateMod.data.worldTime = stateMod.createDefaultWorldTime(p.worldTime);
        }
        if (Array.isArray(p.clocks)) {
          stateMod.data.clocks = p.clocks.map(stateMod.createDefaultClock);
        }
        if (p.map) {
          var normMap = stateMod.normalizeMap(p.map);
          stateMod.data.map = normMap;
          stateMod.data.mapScenes = [normMap];
          stateMod.data.activeSceneId = normMap.id;
        }
        if (Array.isArray(p.diceLog)) {
          for (var i = p.diceLog.length - 1; i >= 0; i--) {
            stateMod.addDiceRoll(p.diceLog[i], true);
          }
        }
        var addedChatCount = 0;
        var latestAddedChat = null;
        if (Array.isArray(p.chatLog)) {
          for (var ci = 0; ci < p.chatLog.length; ci++) {
            var fcm = p.chatLog[ci];
            if (canReceiveChatMessage(fcm) && stateMod.addChatMessage(fcm, true)) {
              addedChatCount += 1;
              if (!latestAddedChat || (fcm.ts || 0) >= (latestAddedChat.ts || 0)) {
                latestAddedChat = fcm;
              }
            }
          }
        }
        stateMod.save();
        stateMod.emit('change', { source: 'remote_full_sync' });
        if (addedChatCount > 0) {
          stateMod.emit('chat_history', { count: addedChatCount, latest: latestAddedChat });
        }
      }
      return;
    }

    if (msg.type === 'char_update' && p.character && p.character.id) {
      var incoming = stateMod.normalizeCharacter(p.character);
      var existing = stateMod.getCharacterById(incoming.id);
      var accepted = false;
      if (!existing) {
        stateMod.data.characters.push(incoming);
        accepted = true;
      } else if ((incoming.updatedAt || 0) >= (existing.updatedAt || 0)) {
        for (var idx = 0; idx < stateMod.data.characters.length; idx++) {
          if (stateMod.data.characters[idx].id === incoming.id) {
            stateMod.data.characters[idx] = incoming;
            accepted = true;
            break;
          }
        }
      }
      if (accepted) {
        if (stateMod.syncCharacterHpWithCombat) {
          stateMod.syncCharacterHpWithCombat(incoming.id, incoming.hp, incoming.hpMax);
        }
        stateMod.save();
        stateMod.emit('change', { source: 'remote_char', charId: incoming.id });
      }
      return;
    }

    if (msg.type === 'char_add' && p.character && p.character.id) {
      if (!stateMod.getCharacterById(p.character.id)) {
        stateMod.data.characters.push(stateMod.normalizeCharacter(p.character));
        stateMod.save();
        stateMod.emit('change', { source: 'remote_char_add' });
      }
      return;
    }

    if (msg.type === 'char_delete' && p.charId) {
      var filtered = [];
      for (var j = 0; j < stateMod.data.characters.length; j++) {
        if (stateMod.data.characters[j].id !== p.charId) {
          filtered.push(stateMod.data.characters[j]);
        }
      }
      if (filtered.length !== stateMod.data.characters.length) {
        stateMod.data.characters = filtered;
        if (stateMod.data.settings.activeTab === p.charId) {
          stateMod.data.settings.activeTab = stateMod.data.settings.role === 'dm'
            ? 'dm'
            : (filtered[0] ? filtered[0].id : '');
        }
        stateMod.save();
        stateMod.emit('change', { source: 'remote_char_delete' });
      }
      return;
    }

    if (msg.type === 'combat_update' && p.combat) {
      if (stateMod.data.settings.role !== 'dm') {
        stateMod.data.combat = stateMod.normalizeCombat ? stateMod.normalizeCombat(p.combat) : p.combat;
        stateMod.save();
        stateMod.emit('change', { source: 'remote_combat' });
      }
      return;
    }

    if (msg.type === 'loot_update' && Array.isArray(p.lootChests)) {
      if (stateMod.data.settings.role !== 'dm') {
        stateMod.data.lootChests = p.lootChests.map(stateMod.normalizeChest);
        stateMod.save();
        stateMod.emit('change', { source: 'remote_loot' });
      }
      return;
    }

    if (msg.type === 'loot_claim' && p.chestId) {
      if (stateMod.data.settings.role === 'dm') {
        var chest = stateMod.getChestById(p.chestId);
        if (chest && chest.revealed) {
          var who = p.charName || msg.senderName || 'Jogador';
          if (p.claimCoins) {
            chest.coins = { pc: 0, pp: 0, pe: 0, po: 0, pl: 0 };
            chest.updatedAt = Date.now();
          } else if (p.itemId) {
            for (var li = 0; li < chest.items.length; li++) {
              var itm = chest.items[li];
              if (itm.id === p.itemId && itm.qty > 0) {
                var takeQty = Math.min(itm.qty, Math.max(1, utils.toInt(p.qty, 1)));
                itm.qty -= takeQty;
                itm.claimedBy = itm.claimedBy ? (itm.claimedBy + ', ' + who) : who;
                chest.updatedAt = Date.now();
                break;
              }
            }
          }
          stateMod.save();
          publishLootUpdate();
          stateMod.emit('change', { source: 'remote_loot_claim' });
        }
      }
      return;
    }

    if (msg.type === 'dice_roll' && p.roll) {
      stateMod.addDiceRoll(p.roll);
      return;
    }

    if (msg.type === 'shop_update' && Array.isArray(p.shops)) {
      if (stateMod.data.settings.role !== 'dm') {
        stateMod.data.shops = p.shops.map(stateMod.normalizeShop);
        stateMod.save();
        stateMod.emit('change', { source: 'remote_shop' });
      }
      return;
    }

    if (msg.type === 'shop_buy' && p.shopId && p.itemId) {
      if (stateMod.data.settings.role === 'dm') {
        var shop = stateMod.getShopById(p.shopId);
        if (shop && shop.revealed) {
          for (var si = 0; si < shop.items.length; si++) {
            var sItem = shop.items[si];
            if (sItem.id === p.itemId && sItem.qty > 0) {
              sItem.qty -= Math.min(sItem.qty, Math.max(1, utils.toInt(p.qty, 1)));
              shop.updatedAt = Date.now();
              break;
            }
          }
          stateMod.save();
          publishShopUpdate();
          stateMod.emit('change', { source: 'remote_shop_buy' });
        }
      }
      return;
    }

    if (msg.type === 'handout_show' && p.handout) {
      if (stateMod.data.settings.role !== 'dm') {
        if (Array.isArray(p.handouts)) {
          stateMod.data.handouts = p.handouts.map(stateMod.createDefaultHandout);
        }
        stateMod.save();
        stateMod.emit('handout_popup', stateMod.createDefaultHandout(p.handout));
        stateMod.emit('change', { source: 'remote_handout' });
      }
      return;
    }

    if (msg.type === 'handout_hide') {
      if (stateMod.data.settings.role !== 'dm') {
        if (Array.isArray(p.handouts)) {
          stateMod.data.handouts = p.handouts.map(stateMod.createDefaultHandout);
        }
        stateMod.save();
        stateMod.emit('handout_close', p.handoutId || '');
        stateMod.emit('change', { source: 'remote_handout_hide' });
      }
      return;
    }

    if (msg.type === 'journal_sync' && Array.isArray(p.journal)) {
      stateMod.data.journal = p.journal.map(stateMod.createDefaultJournalEntry);
      stateMod.save();
      stateMod.emit('journal_change', { source: 'remote_journal' });
      return;
    }

    if (msg.type === 'homebrew_sync' && Array.isArray(p.homebrew)) {
      stateMod.data.homebrew = p.homebrew.map(stateMod.createDefaultHomebrew);
      stateMod.save();
      stateMod.emit('change', { source: 'remote_homebrew' });
      return;
    }

    if (msg.type === 'map_full' && p.map) {
      if (stateMod.data.settings.role !== 'dm') {
        var rMap = stateMod.normalizeMap(p.map);
        stateMod.data.map = rMap;
        stateMod.data.mapScenes = [rMap];
        stateMod.data.activeSceneId = rMap.id;
        stateMod.save();
        stateMod.emit('map_redraw', { source: 'remote_map_full' });
        stateMod.emit('change', { source: 'remote_map_full' });
      }
      return;
    }

    if (msg.type === 'map_token_move' && p.tokenId) {
      var m = stateMod.data.map;
      if (m && Array.isArray(m.tokens)) {
        for (var ti = 0; ti < m.tokens.length; ti++) {
          if (m.tokens[ti].id === p.tokenId) {
            m.tokens[ti].x = utils.clampNum(utils.toInt(p.x, m.tokens[ti].x), 0, Math.max(0, m.cols - 1));
            m.tokens[ti].y = utils.clampNum(utils.toInt(p.y, m.tokens[ti].y), 0, Math.max(0, m.rows - 1));
            stateMod.save();
            stateMod.emit('map_redraw', { source: 'remote_map_move' });
            break;
          }
        }
      }
      return;
    }

    if (msg.type === 'map_token_avatar') {
      var mapObj = stateMod.data.map;
      if (mapObj && Array.isArray(mapObj.tokens)) {
        for (var ai = 0; ai < mapObj.tokens.length; ai++) {
          var tok = mapObj.tokens[ai];
          if ((p.tokenId && tok.id === p.tokenId) || (p.charId && tok.charId === p.charId)) {
            tok.avatar = p.avatar || '';
          }
        }
      }
      if (p.charId) {
        var avChar = stateMod.getCharacterById(p.charId);
        if (avChar) {
          avChar.avatar = p.avatar || '';
          avChar.updatedAt = Date.now();
        }
      }
      stateMod.save();
      stateMod.emit('map_redraw', { source: 'remote_map_avatar' });
      stateMod.emit('change', { source: 'remote_avatar' });
      return;
    }

    if (msg.type === 'map_token_aura' && p.tokenId) {
      var mAura = stateMod.data.map;
      if (mAura && Array.isArray(mAura.tokens)) {
        for (var aui = 0; aui < mAura.tokens.length; aui++) {
          if (mAura.tokens[aui].id === p.tokenId) {
            var nextAura = Math.max(0, utils.toInt(p.auraMeters, 0));
            if (mAura.tokens[aui].auraMeters !== nextAura) {
              mAura.tokens[aui].auraMeters = nextAura;
              stateMod.save();
              stateMod.emit('map_redraw', { source: 'remote_map_aura' });
              if (stateMod.data.settings.role === 'dm' && msg.senderRole !== 'dm') {
                publishMapTokenAura(p.tokenId, nextAura);
              }
            }
            break;
          }
        }
      }
      return;
    }

    if (msg.type === 'map_stroke_add' && p.stroke && p.stroke.id) {
      var mSt = stateMod.data.map;
      if (mSt) {
        if (!Array.isArray(mSt.strokes)) mSt.strokes = [];
        var existsSt = false;
        for (var si2 = 0; si2 < mSt.strokes.length; si2++) {
          if (mSt.strokes[si2].id === p.stroke.id) { existsSt = true; break; }
        }
        if (!existsSt) {
          mSt.strokes.push(p.stroke);
          stateMod.save();
          stateMod.emit('map_redraw', { source: 'remote_map_stroke' });
        }
      }
      return;
    }

    if (msg.type === 'map_stroke_remove' && p.strokeId) {
      var mRm = stateMod.data.map;
      if (mRm && Array.isArray(mRm.strokes)) {
        mRm.strokes = mRm.strokes.filter(function (s) { return s.id !== p.strokeId; });
        stateMod.save();
        stateMod.emit('map_redraw', { source: 'remote_map_stroke_rm' });
      }
      return;
    }

    if (msg.type === 'map_ping' && p.ping) {
      stateMod.emit('map_ping', p.ping);
      return;
    }

    if (msg.type === 'map_aoe_add' && p.aoe && p.aoe.id) {
      var mAoe = stateMod.data.map;
      if (mAoe) {
        if (!Array.isArray(mAoe.aoeTemplates)) mAoe.aoeTemplates = [];
        var existsAoe = false;
        for (var aoi = 0; aoi < mAoe.aoeTemplates.length; aoi++) {
          if (mAoe.aoeTemplates[aoi] && mAoe.aoeTemplates[aoi].id === p.aoe.id) {
            existsAoe = true;
            break;
          }
        }
        if (!existsAoe) {
          mAoe.aoeTemplates.push(p.aoe);
          stateMod.save();
          stateMod.emit('map_redraw', { source: 'remote_map_aoe' });
        }
      }
      return;
    }

    if (msg.type === 'map_aoe_clear') {
      var mAoeC = stateMod.data.map;
      if (mAoeC) {
        mAoeC.aoeTemplates = [];
        stateMod.save();
        stateMod.emit('map_redraw', { source: 'remote_map_aoe_clear' });
      }
      return;
    }

    if (msg.type === 'world_update' && p.worldTime) {
      if (stateMod.data.settings.role !== 'dm') {
        stateMod.data.worldTime = stateMod.createDefaultWorldTime(p.worldTime);
        stateMod.save();
        stateMod.emit('change', { source: 'remote_world' });
      }
      return;
    }

    if (msg.type === 'clocks_update' && Array.isArray(p.clocks)) {
      if (stateMod.data.settings.role !== 'dm') {
        stateMod.data.clocks = p.clocks.map(stateMod.createDefaultClock);
        stateMod.save();
        stateMod.emit('change', { source: 'remote_clocks' });
      }
      return;
    }

    if (msg.type === 'chat_msg' && p.chat) {
      if (canReceiveChatMessage(p.chat)) {
        var incomingChat = utils.deepClone(p.chat);
        incomingChat.isRemote = true;
        stateMod.addChatMessage(incomingChat);
      }
    }
  }

  function connectRoom(roomCode) {
    var code = cleanRoomCode(roomCode);
    if (!code) return;

    stateMod.data.settings.roomCode = code;
    stateMod.save();
    peers = {};

    if (client) {
      client.disconnect();
    }

    client = new MqttClient({
      clientId: clientId,
      brokerIndex: stateMod.data.settings.brokerIndex || 0,
      onStatus: function (st, brokerInfo) {
        status = st;
        currentBroker = brokerInfo;
        if (st === 'connected') {
          sendPacket('hello', {});
          if (stateMod.data.settings.role === 'dm') {
            setTimeout(broadcastFullSync, 350);
          }
        }
        stateMod.emit('sync_status', getStatusInfo());
      },
      onMessage: handleIncomingMessage
    });

    client.subscribe(getTopic(code));
    client.connect();

    if (presenceTimer) clearInterval(presenceTimer);
    presenceTimer = setInterval(function () {
      if (client && client.isConnected) {
        sendPacket('presence', {});
        pruneOldPeers();
      }
    }, 20000);
  }

  function createRoom() {
    var code = generateRoomCode();
    stateMod.data.settings.role = 'dm';
    if (!stateMod.data.settings.displayName || stateMod.data.settings.displayName === 'Jogador') {
      stateMod.data.settings.displayName = 'Mestre';
    }
    stateMod.save();
    connectRoom(code);
    return code;
  }

  function joinRoom(roomCode, displayName) {
    var code = cleanRoomCode(roomCode);
    if (!code) return false;
    stateMod.data.settings.role = 'player';
    if (displayName) {
      stateMod.data.settings.displayName = displayName;
    } else if (!stateMod.data.settings.displayName || stateMod.data.settings.displayName === 'Mestre') {
      stateMod.data.settings.displayName = 'Jogador';
    }
    if (stateMod.data.settings.activeTab === 'dm') {
      stateMod.data.settings.activeTab = stateMod.data.characters[0] ? stateMod.data.characters[0].id : '';
    }
    stateMod.save();
    stateMod.emit('change', { source: 'role_change' });
    connectRoom(code);
    return true;
  }

  function leaveRoom() {
    if (presenceTimer) {
      clearInterval(presenceTimer);
      presenceTimer = null;
    }
    for (var ck in _charTimers) {
      if (Object.prototype.hasOwnProperty.call(_charTimers, ck)) {
        clearTimeout(_charTimers[ck]);
        delete _charTimers[ck];
      }
    }
    if (client && client.isConnected) {
      sendPacket('bye', {});
    }
    if (client) {
      client.disconnect();
      client = null;
    }
    peers = {};
    status = 'offline';
    stateMod.data.settings.roomCode = '';
    stateMod.save();
    stateMod.emit('sync_status', getStatusInfo());
  }

  function sendPresence() {
    if (client && client.isConnected) {
      sendPacket('presence', {});
      if (stateMod.data.settings.role === 'dm') {
        broadcastFullSync();
      }
    }
  }

  function switchBroker(brokerIndex) {
    stateMod.data.settings.brokerIndex = utils.toInt(brokerIndex, 0);
    stateMod.save();
    if (stateMod.data.settings.roomCode) {
      connectRoom(stateMod.data.settings.roomCode);
    }
  }

  function getStatusInfo() {
    var peerList = [];
    for (var k in peers) {
      if (Object.prototype.hasOwnProperty.call(peers, k)) {
        peerList.push(peers[k]);
      }
    }
    return {
      status: status,
      roomCode: stateMod.data.settings.roomCode || '',
      broker: currentBroker,
      peers: peerList
    };
  }

  // Reconexão automática ao acordar o iPad do modo repouso
  if (typeof document !== 'undefined') {
    document.addEventListener('visibilitychange', function () {
      if (!document.hidden && stateMod.data.settings.roomCode && client && !client.isConnected && status !== 'connecting') {
        client.connect();
      }
    });
  }
  if (typeof window !== 'undefined') {
    window.addEventListener('online', function () {
      if (stateMod.data.settings.roomCode && client && !client.isConnected && status !== 'connecting') {
        client.connect();
      }
    });
  }

  DND.sync = {
    createRoom: createRoom,
    joinRoom: joinRoom,
    connectRoom: connectRoom,
    leaveRoom: leaveRoom,
    switchBroker: switchBroker,
    sendPresence: sendPresence,
    broadcastFullSync: broadcastFullSync,
    buildSanitizedCombat: buildSanitizedCombat,
    buildSanitizedLoot: buildSanitizedLoot,
    buildSanitizedShops: buildSanitizedShops,
    buildSanitizedHandouts: buildSanitizedHandouts,
    buildSanitizedMap: buildSanitizedMap,
    buildSanitizedWorldTime: buildSanitizedWorldTime,
    buildSanitizedClocks: buildSanitizedClocks,
    buildPublicChatLog: buildPublicChatLog,
    publishCharacterUpdate: publishCharacterUpdate,
    publishCharacterAdd: publishCharacterAdd,
    publishCharacterDelete: publishCharacterDelete,
    publishCombatUpdate: publishCombatUpdate,
    publishLootUpdate: publishLootUpdate,
    publishLootClaim: publishLootClaim,
    publishShopUpdate: publishShopUpdate,
    publishShopBuy: publishShopBuy,
    publishHandoutShow: publishHandoutShow,
    publishHandoutHide: publishHandoutHide,
    publishJournalSync: publishJournalSync,
    publishHomebrewSync: publishHomebrewSync,
    publishMapFull: publishMapFull,
    publishMapTokenMove: publishMapTokenMove,
    publishMapTokenAvatar: publishMapTokenAvatar,
    publishMapTokenAura: publishMapTokenAura,
    publishMapStrokeAdd: publishMapStrokeAdd,
    publishMapStrokeRemove: publishMapStrokeRemove,
    publishMapPing: publishMapPing,
    publishMapAoeAdd: publishMapAoeAdd,
    publishMapAoeClear: publishMapAoeClear,
    publishDiceRoll: publishDiceRoll,
    publishWorldUpdate: publishWorldUpdate,
    publishClocksUpdate: publishClocksUpdate,
    publishChatMessage: publishChatMessage,
    getStatusInfo: getStatusInfo,
    cleanRoomCode: cleanRoomCode
  };
})(typeof window !== 'undefined' ? window : global);
