/* ==========================================================================
   Busca Global da Campanha (Ctrl+K / Cmd+K) com Privacidade por Papel (DM/Jogador)
   Compativel com Safari 12.1 / iOS 12 e Node para testes
   ========================================================================== */
(function (root) {
  'use strict';

  var DND = root.DND = root.DND || {};

  var uiState = {
    isOpen: false,
    query: '',
    results: [],
    selectedIndex: 0
  };

  var eventsBound = false;

  function getUtils() {
    if (DND.utils) return DND.utils;
    return {
      escapeHtml: function (str) {
        if (str === null || str === undefined) return '';
        return String(str)
          .replace(/&/g, '&amp;')
          .replace(/</g, '&lt;')
          .replace(/>/g, '&gt;')
          .replace(/"/g, '&quot;')
          .replace(/'/g, '&#39;');
      },
      toInt: function (val, fallback) {
        var n = parseInt(val, 10);
        return isNaN(n) ? (fallback !== undefined ? fallback : 0) : n;
      }
    };
  }

  function getStateMod() {
    return DND.state || null;
  }

  function normalizeText(str) {
    if (str === null || str === undefined) return '';
    var s = String(str).toLowerCase();
    if (typeof s.normalize === 'function') {
      s = s.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
    } else {
      s = s
        .replace(/[\u00e0\u00e1\u00e2\u00e3\u00e4]/g, 'a')
        .replace(/[\u00e8\u00e9\u00ea\u00eb]/g, 'e')
        .replace(/[\u00ec\u00ed\u00ee\u00ef]/g, 'i')
        .replace(/[\u00f2\u00f3\u00f4\u00f5\u00f6]/g, 'o')
        .replace(/[\u00f9\u00fa\u00fb\u00fc]/g, 'u')
        .replace(/\u00e7/g, 'c')
        .replace(/\u00f1/g, 'n');
    }
    return s.replace(/\s+/g, ' ').trim();
  }

  function splitTokens(normQuery) {
    if (!normQuery) return [];
    var parts = normQuery.split(' ');
    var out = [];
    for (var i = 0; i < parts.length; i++) {
      if (parts[i]) out.push(parts[i]);
    }
    return out;
  }

  function matchesText(rawText, normQuery, tokens) {
    if (!rawText || !normQuery) return false;
    var hay = normalizeText(rawText);
    if (!hay) return false;
    if (hay.indexOf(normQuery) !== -1) return true;
    if (tokens.length <= 1) return false;
    for (var i = 0; i < tokens.length; i++) {
      if (hay.indexOf(tokens[i]) === -1) return false;
    }
    return true;
  }

  function makeSnippet(text, maxLen) {
    var s = String(text || '').replace(/\s+/g, ' ').trim();
    var limit = maxLen || 90;
    if (s.length <= limit) return s;
    return s.slice(0, limit - 3) + '...';
  }

  function isShopVisibleToPlayers(shop) {
    if (!shop) return false;
    if (shop.open !== undefined) {
      return shop.open === true;
    }
    return shop.revealed === true;
  }

  function getActiveSceneReadOnly(data) {
    if (!data) return null;
    if (Array.isArray(data.mapScenes) && data.mapScenes.length > 0) {
      if (data.activeSceneId) {
        for (var i = 0; i < data.mapScenes.length; i++) {
          if (data.mapScenes[i] && data.mapScenes[i].id === data.activeSceneId) {
            return data.mapScenes[i];
          }
        }
      }
      if (data.map && data.map.id) {
        for (var j = 0; j < data.mapScenes.length; j++) {
          if (data.mapScenes[j] && data.mapScenes[j].id === data.map.id) {
            return data.mapScenes[j];
          }
        }
        return data.map;
      }
      return data.mapScenes[0];
    }
    if (data.map) return data.map;
    return null;
  }

  function findHandoutById(data, id) {
    if (!data || !Array.isArray(data.handouts)) return null;
    for (var i = 0; i < data.handouts.length; i++) {
      if (data.handouts[i] && data.handouts[i].id === id) {
        return data.handouts[i];
      }
    }
    return null;
  }

  function searchAll(query, role, dataOverride) {
    var normQuery = normalizeText(query);
    if (!normQuery) return [];
    var tokens = splitTokens(normQuery);

    var st = getStateMod();
    var data = dataOverride || (st && st.data ? st.data : null);
    if (!data) return [];

    var effectiveRole = role !== undefined
      ? role
      : ((data.settings && data.settings.role) || 'player');
    var isDm = effectiveRole === 'dm';

    var results = [];
    var i, j;

    // 1. Personagens
    var chars = Array.isArray(data.characters) ? data.characters : [];
    for (i = 0; i < chars.length; i++) {
      var ch = chars[i];
      if (!ch) continue;
      var matchedDetail = '';
      var baseParts = [
        ch.name || '',
        ch.className || '',
        ch.species || '',
        ch.background || '',
        ch.notes || '',
        ch.proficiencies || '',
        ch.languages || ''
      ];
      var charMatched = matchesText(baseParts.join(' '), normQuery, tokens);

      if (!charMatched && Array.isArray(ch.attacks)) {
        for (j = 0; j < ch.attacks.length; j++) {
          var atk = ch.attacks[j];
          if (!atk) continue;
          if (matchesText((atk.name || '') + ' ' + (atk.notes || ''), normQuery, tokens)) {
            charMatched = true;
            matchedDetail = 'Ataque: ' + (atk.name || 'Ataque');
            break;
          }
        }
      }

      if (!charMatched && Array.isArray(ch.features)) {
        for (j = 0; j < ch.features.length; j++) {
          var feat = ch.features[j];
          if (!feat) continue;
          if (matchesText((feat.name || '') + ' ' + (feat.description || ''), normQuery, tokens)) {
            charMatched = true;
            matchedDetail = 'Habilidade: ' + (feat.name || 'Habilidade');
            break;
          }
        }
      }

      if (!charMatched && Array.isArray(ch.inventory)) {
        for (j = 0; j < ch.inventory.length; j++) {
          var inv = ch.inventory[j];
          if (!inv) continue;
          if (matchesText((inv.name || '') + ' ' + (inv.notes || '') + ' ' + (inv.tag || ''), normQuery, tokens)) {
            charMatched = true;
            matchedDetail = 'Item: ' + (inv.name || 'Item');
            break;
          }
        }
      }

      if (charMatched) {
        var charSub = [ch.className || '', ch.species || '', ch.level ? ('Nivel ' + ch.level) : '']
          .filter(function (x) { return Boolean(x); })
          .join(' • ');
        if (matchedDetail) {
          charSub = matchedDetail + (charSub ? (' • ' + charSub) : '');
        }
        results.push({
          category: 'Personagens',
          icon: '\ud83e\uddd9',
          title: ch.name || 'Personagem',
          subtitle: charSub,
          actionType: 'character',
          targetId: ch.id || '',
          extra: { charId: ch.id || '', matchedDetail: matchedDetail }
        });
      }
    }

    // 2. Diario
    var journal = Array.isArray(data.journal) ? data.journal : [];
    for (i = 0; i < journal.length; i++) {
      var jrn = journal[i];
      if (!jrn) continue;
      var jrnContent = jrn.content || '';
      var jrnText = jrn.text || '';
      var jrnBody = jrnContent || jrnText;
      var jrnTag = jrn.tag || '';
      var jrnCat = jrn.category || '';
      var jrnKind = jrn.kind || '';
      var jrnHay = [jrn.title || '', jrnContent, jrnText, jrnTag, jrnCat, jrnKind, jrn.author || ''].join(' ');
      if (matchesText(jrnHay, normQuery, tokens)) {
        var jrnMetaLabel = jrnTag || jrnCat;
        var jrnMeta = [jrnMetaLabel, jrnKind].filter(function (x) { return Boolean(x); }).join(' • ');
        var jrnSnip = makeSnippet(jrnBody, 75);
        var jrnSub = jrnMeta && jrnSnip ? (jrnMeta + ' — ' + jrnSnip) : (jrnMeta || jrnSnip);
        results.push({
          category: 'Di\u00e1rio',
          icon: '\ud83d\udcd8',
          title: jrn.title || 'Anota\u00e7\u00e3o',
          subtitle: jrnSub,
          actionType: 'journal',
          targetId: jrn.id || '',
          extra: { entryId: jrn.id || '', category: jrnMetaLabel || jrnKind }
        });
      }
    }

    // 3. Homebrew
    var homebrew = Array.isArray(data.homebrew) ? data.homebrew : [];
    for (i = 0; i < homebrew.length; i++) {
      var hb = homebrew[i];
      if (!hb) continue;
      var hbTag = hb.stats && hb.stats.tag ? hb.stats.tag : '';
      var hbDetails = [hb.summary || '', hb.details || '', hb.notes || ''].join(' ');
      var hbHay = [hb.name || '', hb.category || '', hbTag, hbDetails].join(' ');
      if (matchesText(hbHay, normQuery, tokens)) {
        var hbSubParts = [];
        if (hb.category) hbSubParts.push(hb.category);
        if (hbTag) hbSubParts.push(hbTag);
        var hbSnip = makeSnippet(hb.summary || hb.details || hb.notes || '', 75);
        if (hbSnip) hbSubParts.push(hbSnip);
        results.push({
          category: 'Homebrew',
          icon: '\u2b50',
          title: hb.name || 'Homebrew',
          subtitle: hbSubParts.join(' • '),
          actionType: 'homebrew',
          targetId: hb.id || '',
          extra: { homebrewId: hb.id || '', category: hb.category || '' }
        });
      }
    }

    // 4. Loot (Baus) — PRIVACY: se role !== 'dm', APENAS revealed === true
    var chests = Array.isArray(data.lootChests) ? data.lootChests : [];
    for (i = 0; i < chests.length; i++) {
      var chest = chests[i];
      if (!chest) continue;
      if (!isDm && chest.revealed !== true) continue;

      var chestTitle = chest.title || chest.name || 'Ba\u00fa de Tesouro';
      var chestTitleMatch = matchesText((chest.title || '') + ' ' + (chest.name || ''), normQuery, tokens);
      var matchedChestItems = [];
      var chestItems = Array.isArray(chest.items) ? chest.items : [];
      for (j = 0; j < chestItems.length; j++) {
        var cit = chestItems[j];
        if (!cit) continue;
        if (matchesText(cit.name || '', normQuery, tokens)) {
          matchedChestItems.push(cit.name || 'Item');
        }
      }

      if (chestTitleMatch || matchedChestItems.length > 0) {
        var chestStatus = chest.revealed === true ? 'Revelado' : 'Oculto (DM)';
        var chestSub = matchedChestItems.length > 0
          ? ('Itens: ' + makeSnippet(matchedChestItems.join(', '), 70) + ' • ' + chestStatus)
          : (chestItems.length + ' item(ns) • ' + chestStatus);
        results.push({
          category: 'Loot (Ba\u00fas)',
          icon: '\ud83c\udf81',
          title: chestTitle,
          subtitle: chestSub,
          actionType: 'loot',
          targetId: chest.id || '',
          extra: { chestId: chest.id || '', revealed: chest.revealed === true }
        });
      }
    }

    // 5. Lojas — PRIVACY: se role !== 'dm', APENAS open === true (ou revealed === true quando open nao definido)
    var shops = Array.isArray(data.shops) ? data.shops : [];
    for (i = 0; i < shops.length; i++) {
      var shop = shops[i];
      if (!shop) continue;
      var shopOpen = isShopVisibleToPlayers(shop);
      if (!isDm && !shopOpen) continue;

      var shopName = shop.name || shop.title || 'Mercador';
      var shopNameMatch = matchesText((shop.name || '') + ' ' + (shop.title || ''), normQuery, tokens);
      var matchedShopItems = [];
      var shopItems = Array.isArray(shop.items) ? shop.items : [];
      for (j = 0; j < shopItems.length; j++) {
        var sit = shopItems[j];
        if (!sit) continue;
        if (matchesText(sit.name || '', normQuery, tokens)) {
          matchedShopItems.push(sit.name || 'Item');
        }
      }

      if (shopNameMatch || matchedShopItems.length > 0) {
        var shopStatus = shopOpen ? 'Aberta' : 'Fechada (DM)';
        var shopSub = matchedShopItems.length > 0
          ? ('Itens: ' + makeSnippet(matchedShopItems.join(', '), 70) + ' • ' + shopStatus)
          : (shopItems.length + ' item(ns) • ' + shopStatus);
        results.push({
          category: 'Lojas',
          icon: '\ud83c\udfea',
          title: shopName,
          subtitle: shopSub,
          actionType: 'shop',
          targetId: shop.id || '',
          extra: { shopId: shop.id || '', open: shopOpen }
        });
      }
    }

    // 6. Handouts — PRIVACY: se role !== 'dm', APENAS shown === true
    var handouts = Array.isArray(data.handouts) ? data.handouts : [];
    for (i = 0; i < handouts.length; i++) {
      var h = handouts[i];
      if (!h) continue;
      if (!isDm && h.shown !== true) continue;

      if (matchesText((h.title || '') + ' ' + (h.text || ''), normQuery, tokens)) {
        var hStatus = h.shown === true ? 'Exibido na mesa' : 'Oculto (DM)';
        var hSnip = makeSnippet(h.text || '', 75);
        results.push({
          category: 'Handouts',
          icon: '\ud83d\uddbc\ufe0f',
          title: h.title || 'Handout',
          subtitle: hSnip ? (hSnip + ' • ' + hStatus) : hStatus,
          actionType: 'handout',
          targetId: h.id || '',
          extra: { handoutId: h.id || '', handout: h, shown: h.shown === true }
        });
      }
    }

    // 7. Relogios de Progresso — PRIVACY: se role !== 'dm', APENAS visibleToPlayers !== false
    var clocks = Array.isArray(data.clocks) ? data.clocks : [];
    for (i = 0; i < clocks.length; i++) {
      var clk = clocks[i];
      if (!clk) continue;
      if (!isDm && clk.visibleToPlayers === false) continue;

      var clkHay = isDm ? ((clk.title || '') + ' ' + (clk.notes || '')) : (clk.title || '');
      if (matchesText(clkHay, normQuery, tokens)) {
        var clkProgress = (clk.filled !== undefined ? clk.filled : 0) + '/' + (clk.segments !== undefined ? clk.segments : 6);
        var clkVis = clk.visibleToPlayers === false ? 'S\u00f3 DM' : 'Vis\u00edvel';
        results.push({
          category: 'Rel\u00f3gios de Progresso',
          icon: '\u23f3',
          title: clk.title || 'Rel\u00f3gio',
          subtitle: clkProgress + ' segmentos • ' + clkVis,
          actionType: 'clock',
          targetId: clk.id || '',
          extra: { clockId: clk.id || '', filled: clk.filled || 0, segments: clk.segments || 6 }
        });
      }
    }

    // 8. Cenas do Mapa — PRIVACY: se role !== 'dm', APENAS cena ativa e tokens com visibleToPlayers !== false
    var activeScene = getActiveSceneReadOnly(data);
    var scenesToSearch = [];
    if (isDm) {
      if (Array.isArray(data.mapScenes) && data.mapScenes.length > 0) {
        scenesToSearch = data.mapScenes;
      } else if (activeScene) {
        scenesToSearch = [activeScene];
      }
    } else if (activeScene) {
      scenesToSearch = [activeScene];
    }

    for (i = 0; i < scenesToSearch.length; i++) {
      var sc = scenesToSearch[i];
      if (!sc) continue;
      var scName = sc.name || 'Cena do Mapa';
      var scNameMatch = matchesText(scName, normQuery, tokens);
      var scTokens = Array.isArray(sc.tokens) ? sc.tokens : [];
      var visibleTokenCount = 0;
      var matchedTokens = [];

      for (j = 0; j < scTokens.length; j++) {
        var tok = scTokens[j];
        if (!tok) continue;
        if (!isDm && tok.visibleToPlayers === false) continue;
        visibleTokenCount += 1;
        if (matchesText(tok.name || '', normQuery, tokens)) {
          matchedTokens.push(tok.name || 'Token');
        }
      }

      if (scNameMatch || matchedTokens.length > 0) {
        var isActiveSc = Boolean(activeScene && sc.id === activeScene.id);
        var scStatus = isActiveSc ? 'Cena ativa' : 'Cena salva';
        var scSub = matchedTokens.length > 0
          ? ('Tokens: ' + makeSnippet(matchedTokens.join(', '), 70) + ' • ' + scStatus)
          : (visibleTokenCount + ' token(s) • ' + scStatus);
        results.push({
          category: 'Cenas do Mapa',
          icon: '\ud83d\uddfa\ufe0f',
          title: scName,
          subtitle: scSub,
          actionType: 'map',
          targetId: sc.id || '',
          extra: { sceneId: sc.id || '', isActive: isActiveSc, matchedTokens: matchedTokens }
        });
      }
    }

    // 9. Notas Privadas do DM & Modelos de Encontro — EXCLUSIVO DO DM
    if (isDm) {
      var dmNotes = Array.isArray(data.dmNotes) ? data.dmNotes : [];
      for (i = 0; i < dmNotes.length; i++) {
        var note = dmNotes[i];
        if (!note) continue;
        if (matchesText((note.title || '') + ' ' + (note.content || ''), normQuery, tokens)) {
          results.push({
            category: 'Notas Privadas do DM',
            icon: '\ud83d\udd12',
            title: note.title || 'Nota do DM',
            subtitle: makeSnippet(note.content || 'Nota privada local do Mestre', 85),
            actionType: 'dm_note',
            targetId: note.id || '',
            extra: { noteId: note.id || '' }
          });
        }
      }

      var presets = Array.isArray(data.encounterPresets) ? data.encounterPresets : [];
      for (i = 0; i < presets.length; i++) {
        var preset = presets[i];
        if (!preset) continue;
        var presetMatch = matchesText(preset.name || '', normQuery, tokens);
        var matchedCreatures = [];
        var pEntries = Array.isArray(preset.entries) ? preset.entries : [];
        for (j = 0; j < pEntries.length; j++) {
          var pe = pEntries[j];
          if (!pe) continue;
          if (matchesText((pe.name || '') + ' ' + (pe.notes || ''), normQuery, tokens)) {
            matchedCreatures.push(pe.name || 'Criatura');
          }
        }
        if (presetMatch || matchedCreatures.length > 0) {
          var presetSub = matchedCreatures.length > 0
            ? ('Criaturas: ' + makeSnippet(matchedCreatures.join(', '), 75))
            : (pEntries.length + ' criatura(s) no modelo');
          results.push({
            category: 'Modelos de Encontro',
            icon: '\u2694\ufe0f',
            title: preset.name || 'Modelo de Encontro',
            subtitle: presetSub,
            actionType: 'preset',
            targetId: preset.id || '',
            extra: { presetId: preset.id || '', entryCount: pEntries.length }
          });
        }
      }
    }

    return results;
  }

  function navigateToResult(item) {
    if (!item) return;
    var st = getStateMod();
    if (!st || !st.data) {
      close();
      return;
    }
    var settings = st.data.settings || {};
    var isDm = settings.role === 'dm';

    close();

    if (item.actionType === 'character') {
      settings.activeTab = item.targetId;
      if (st.save) st.save();
      if (st.emit) st.emit('change', { source: 'search_nav', targetId: item.targetId });
      return;
    }

    if (item.actionType === 'journal') {
      if (DND.uiJournal && DND.uiJournal.open) {
        DND.uiJournal.open();
      }
      return;
    }

    if (item.actionType === 'handout') {
      var handout = findHandoutById(st.data, item.targetId);
      if (!handout && item.extra && item.extra.handout) {
        handout = item.extra.handout;
      }
      if (handout && (isDm || handout.shown === true)) {
        if (DND.uiDmTools && DND.uiDmTools.openHandoutPopup) {
          DND.uiDmTools.openHandoutPopup(handout);
        }
      }
      return;
    }

    if (item.actionType === 'map') {
      if (isDm && item.targetId && st.setActiveScene) {
        st.setActiveScene(item.targetId);
      }
      settings.activeTab = 'map';
      if (st.save) st.save();
      if (st.emit) st.emit('change', { source: 'search_nav', targetId: item.targetId });
      return;
    }

    if (item.actionType === 'homebrew') {
      if (DND.uiCompendium && DND.uiCompendium.open) {
        DND.uiCompendium.open({ category: 'homebrew', query: item.title || '' });
      }
      return;
    }

    if (
      item.actionType === 'dm_note' ||
      item.actionType === 'preset' ||
      item.actionType === 'loot' ||
      item.actionType === 'shop' ||
      item.actionType === 'clock'
    ) {
      if (isDm) {
        settings.activeTab = 'dm';
        if (st.save) st.save();
        if (st.emit) st.emit('change', { source: 'search_nav', actionType: item.actionType, targetId: item.targetId });
      } else if (item.actionType === 'loot' || item.actionType === 'shop' || item.actionType === 'clock') {
        var targetCharId = settings.myCharId || (st.data.characters && st.data.characters[0] ? st.data.characters[0].id : '');
        if (targetCharId && (settings.activeTab === 'dm' || settings.activeTab === 'map')) {
          settings.activeTab = targetCharId;
        }
        if (st.save) st.save();
        if (st.emit) st.emit('change', { source: 'search_nav', actionType: item.actionType, targetId: item.targetId });
      }
    }
  }

  function renderResultsHtml() {
    var utils = getUtils();
    var st = getStateMod();
    var role = (st && st.data && st.data.settings && st.data.settings.role) || 'player';
    var isDm = role === 'dm';
    var trimmed = String(uiState.query || '').trim();

    if (!trimmed) {
      uiState.results = [];
      uiState.selectedIndex = 0;
      var scopes = isDm
        ? 'Personagens, Di\u00e1rio, Homebrew, Ba\u00fas, Lojas, Handouts, Rel\u00f3gios, Cenas do Mapa, Notas do DM e Modelos de Encontro.'
        : 'Personagens, Di\u00e1rio, Homebrew, Ba\u00fas revelados, Lojas abertas, Handouts exibidos, Rel\u00f3gios vis\u00edveis e Cena ativa do Mapa.';
      return '' +
        '<div class="card" style="background-color:var(--bg-elevated); margin-bottom:0;">' +
          '<p style="margin-bottom:6px;"><strong>Digite para pesquisar na campanha</strong></p>' +
          '<p class="muted">' + utils.escapeHtml(scopes) + '</p>' +
          '<p class="muted" style="margin-top:8px; font-size:12px;">Dica: use <strong>Ctrl+K</strong> (ou <strong>Cmd+K</strong>) para abrir rapidamente, setas para navegar e <strong>Enter</strong> para abrir.</p>' +
        '</div>';
    }

    var results = searchAll(trimmed, role);
    uiState.results = results;
    if (uiState.selectedIndex >= results.length) {
      uiState.selectedIndex = results.length > 0 ? results.length - 1 : 0;
    }
    if (uiState.selectedIndex < 0) {
      uiState.selectedIndex = 0;
    }

    if (results.length === 0) {
      return '<p class="muted" style="padding:18px 8px; text-align:center;">Nenhum resultado encontrado para "' + utils.escapeHtml(trimmed) + '".</p>';
    }

    var html = '<div class="muted" style="font-size:12px; margin-bottom:8px;">' + results.length + ' resultado(s) encontrado(s)</div>';
    var lastCategory = '';
    for (var i = 0; i < results.length; i++) {
      var item = results[i];
      if (item.category !== lastCategory) {
        lastCategory = item.category;
        html += '<div class="field-label" style="margin:10px 0 6px 0;">' + utils.escapeHtml(item.category) + '</div>';
      }
      var isSelected = i === uiState.selectedIndex;
      var selStyle = isSelected
        ? 'border-color:var(--accent-primary); box-shadow:inset 3px 0 0 var(--accent-primary);'
        : '';
      html += '' +
        '<button type="button" class="entry-card" data-search-idx="' + i + '" style="display:block; width:100%; text-align:left; cursor:pointer; ' + selStyle + '">' +
          '<div class="row-between" style="flex-wrap:wrap;">' +
            '<div style="flex:1 1 200px; min-width:0;">' +
              '<strong>' + utils.escapeHtml(item.icon) + ' ' + utils.escapeHtml(item.title) + '</strong>' +
              (item.subtitle ? '<div class="muted" style="margin-top:2px; font-size:12px;">' + utils.escapeHtml(item.subtitle) + '</div>' : '') +
            '</div>' +
            '<span class="badge" style="margin-left:8px;">' + utils.escapeHtml(item.category) + '</span>' +
          '</div>' +
        '</button>';
    }
    return html;
  }

  function updateResultsDom() {
    if (typeof document === 'undefined') return;
    var container = document.getElementById('global-search-results');
    if (!container) return;
    container.innerHTML = renderResultsHtml();
  }

  function render() {
    if (typeof document === 'undefined') return;
    var rootEl = document.getElementById('extra-modal-root');
    if (!rootEl) return;

    if (!uiState.isOpen) {
      if (rootEl.getAttribute('data-owner') === 'search') {
        rootEl.innerHTML = '';
        rootEl.setAttribute('data-owner', '');
      }
      return;
    }

    var utils = getUtils();
    var st = getStateMod();
    var isDm = Boolean(st && st.data && st.data.settings && st.data.settings.role === 'dm');

    rootEl.setAttribute('data-owner', 'search');
    rootEl.innerHTML = '' +
      '<div class="modal-backdrop" id="extra-modal-backdrop">' +
        '<div class="modal-box modal-box-wide" role="dialog" aria-modal="true" aria-label="Busca Global da Campanha">' +
          '<div class="modal-header">' +
            '<div>' +
              '<h3 class="card-title">&#128269; Busca Global da Campanha</h3>' +
              '<span class="muted">' + (isDm ? 'Modo Mestre (DM) &bull; Inclui conte\u00fado privado' : 'Modo Jogador &bull; Apenas conte\u00fado vis\u00edvel \u00e0 mesa') + '</span>' +
            '</div>' +
            '<div class="row-wrap">' +
              '<span class="badge ' + (isDm ? 'badge-gold' : '') + '">' + (isDm ? 'DM' : 'Jogador') + '</span>' +
              '<button type="button" class="btn btn-xs btn-ghost" data-search-close="1" aria-label="Fechar">&#10005;</button>' +
            '</div>' +
          '</div>' +
          '<div class="row-wrap" style="margin-bottom:10px;">' +
            '<input id="global-search-input" type="text" value="' + utils.escapeHtml(uiState.query) + '" placeholder="Buscar personagens, ataques, itens, di\u00e1rio, ba\u00fas, lojas, mapas..." autocomplete="off" style="flex:1 1 220px;">' +
            '<button type="button" class="btn btn-sm btn-ghost" data-search-clear="1">Limpar</button>' +
          '</div>' +
          '<div id="global-search-results" class="compendium-results">' + renderResultsHtml() + '</div>' +
        '</div>' +
      '</div>';
  }

  function open(initialQuery) {
    uiState.isOpen = true;
    uiState.query = typeof initialQuery === 'string' ? initialQuery : '';
    uiState.selectedIndex = 0;
    render();
    if (typeof document !== 'undefined') {
      var inp = document.getElementById('global-search-input');
      if (inp) {
        inp.focus();
        if (inp.select) inp.select();
      }
    }
  }

  function close() {
    uiState.isOpen = false;
    if (typeof document === 'undefined') return;
    var rootEl = document.getElementById('extra-modal-root');
    if (!rootEl) return;
    if (rootEl.getAttribute('data-owner') === 'search') {
      rootEl.innerHTML = '';
      rootEl.setAttribute('data-owner', '');
    }
  }

  function bindEvents() {
    if (eventsBound || typeof document === 'undefined') return;
    eventsBound = true;

    var rootEl = document.getElementById('extra-modal-root');
    if (rootEl) {
      rootEl.addEventListener('click', function (ev) {
        if (rootEl.getAttribute('data-owner') !== 'search') return;

        if (ev.target && ev.target.id === 'extra-modal-backdrop') {
          close();
          return;
        }

        var t = ev.target;
        while (
          t &&
          t !== rootEl &&
          !(t.getAttribute && (
            t.getAttribute('data-search-idx') !== null ||
            t.getAttribute('data-search-close') !== null ||
            t.getAttribute('data-search-clear') !== null
          ))
        ) {
          t = t.parentNode;
        }
        if (!t || t === rootEl || !t.getAttribute) return;

        if (t.getAttribute('data-search-close')) {
          close();
          return;
        }

        if (t.getAttribute('data-search-clear')) {
          uiState.query = '';
          uiState.selectedIndex = 0;
          var inp = document.getElementById('global-search-input');
          if (inp) {
            inp.value = '';
            inp.focus();
          }
          updateResultsDom();
          return;
        }

        var idxStr = t.getAttribute('data-search-idx');
        if (idxStr !== null) {
          var idx = getUtils().toInt(idxStr, -1);
          if (idx >= 0 && uiState.results[idx]) {
            navigateToResult(uiState.results[idx]);
          }
        }
      });

      rootEl.addEventListener('input', function (ev) {
        if (rootEl.getAttribute('data-owner') !== 'search') return;
        if (ev.target && ev.target.id === 'global-search-input') {
          uiState.query = ev.target.value;
          uiState.selectedIndex = 0;
          updateResultsDom();
        }
      });

      rootEl.addEventListener('keydown', function (ev) {
        if (rootEl.getAttribute('data-owner') !== 'search') return;
        if (!ev) return;

        var key = ev.key || '';
        var code = ev.keyCode || 0;
        if (key === 'ArrowDown' || code === 40) {
          if (uiState.results.length > 0) {
            ev.preventDefault();
            uiState.selectedIndex = (uiState.selectedIndex + 1) % uiState.results.length;
            updateResultsDom();
          }
        } else if (key === 'ArrowUp' || code === 38) {
          if (uiState.results.length > 0) {
            ev.preventDefault();
            uiState.selectedIndex = (uiState.selectedIndex - 1 + uiState.results.length) % uiState.results.length;
            updateResultsDom();
          }
        } else if (key === 'Enter' || code === 13) {
          if (uiState.results.length > 0 && uiState.results[uiState.selectedIndex]) {
            ev.preventDefault();
            navigateToResult(uiState.results[uiState.selectedIndex]);
          }
        }
      });
    }

    document.addEventListener('keydown', function (ev) {
      if (!ev) return;
      var key = ev.key || '';
      var code = ev.keyCode || 0;

      if ((ev.ctrlKey || ev.metaKey) && !ev.altKey && (key === 'k' || key === 'K' || code === 75)) {
        ev.preventDefault();
        var modalRoot = document.getElementById('extra-modal-root');
        var isCurrentlyOpen = uiState.isOpen && modalRoot && modalRoot.getAttribute('data-owner') === 'search';
        if (isCurrentlyOpen) {
          close();
        } else {
          open();
        }
        return;
      }

      if (key === 'Escape' || code === 27) {
        if (uiState.isOpen) {
          close();
        }
      }
    });
  }

  DND.uiSearch = {
    open: open,
    close: close,
    bindEvents: bindEvents,
    searchAll: searchAll
  };
})(typeof window !== 'undefined' ? window : global);
