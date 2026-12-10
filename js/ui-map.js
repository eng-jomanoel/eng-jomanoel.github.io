/* ==========================================================================
   Interface do Mapa Tático (Touch & Mouse compatível com Safari 12 / iPad Air 1)
   ========================================================================== */
(function (root) {
  'use strict';

  var DND = root.DND = root.DND || {};
  var utils = DND.utils;
  var stateMod = DND.state;
  var engine = DND.mapEngine;

  var DRAW_COLORS = ['#E05246', '#E5B63B', '#4B9CE2', '#4BB574', '#F5F0E6', '#222222'];
  var TOKEN_COLORS = ['#C89B3C', '#4B9CE2', '#3E8E63', '#C2413B', '#8E5AD7', '#D48834'];

  var uiState = {
    tool: 'move', // 'move' | 'ping' | 'measure' | 'draw' | 'aoe' | 'props' | 'fog'
    drawColor: '#E05246',
    drawWidth: 4,
    aoeShape: 'circle', // 'circle' | 'cone' | 'line' | 'square'
    aoeMeters: 6,
    aoeColor: '#FF7A2F',
    propKind: 'door_closed',
    propEraseMode: false,
    tvMode: false,
    zoomScale: 1,
    selectedTokenId: '',
    dragToken: null,
    dragOffset: { dx: 0, dy: 0 },
    draftStroke: null,
    draftAoe: null,
    activeRuler: null,
    fogPaintMode: 'add', // 'add' | 'erase'
    isInteracting: false,
    pings: [],
    rafId: null,
    authorId: utils.uid('draw')
  };

  function isDm() {
    return stateMod.data.settings.role === 'dm';
  }

  function getMap() {
    if (stateMod.getActiveScene) {
      return stateMod.getActiveScene();
    }
    if (!stateMod.data.map) {
      stateMod.data.map = stateMod.createDefaultMap();
    }
    return stateMod.data.map;
  }

  function setTvMode(enabled) {
    uiState.tvMode = Boolean(enabled);
    if (typeof document !== 'undefined' && document.body) {
      if (uiState.tvMode) document.body.classList.add('is-tv-mode');
      else document.body.classList.remove('is-tv-mode');
    }
    render();
  }

  function getActiveCombatTarget() {
    var combat = stateMod.data.combat;
    if (!combat || !Array.isArray(combat.entries) || combat.entries.length === 0) {
      return { charId: '', name: '' };
    }
    var cur = combat.entries[combat.activeIndex || 0];
    if (!cur) return { charId: '', name: '' };
    return { charId: cur.charId || '', name: cur.name || '' };
  }

  function getSelectedToken() {
    var m = getMap();
    for (var i = 0; i < m.tokens.length; i++) {
      if (m.tokens[i].id === uiState.selectedTokenId) return m.tokens[i];
    }
    return null;
  }

  function getCanvas() {
    return document.getElementById('battle-map-canvas');
  }

  function findTokenCombatEntry(tok) {
    if (!tok || !stateMod.data.combat || !Array.isArray(stateMod.data.combat.entries)) return null;
    var entries = stateMod.data.combat.entries;
    var i;
    if (tok.charId) {
      for (i = 0; i < entries.length; i++) {
        if (entries[i].charId === tok.charId) return entries[i];
      }
    }
    var tName = String(tok.name || '').trim().toLowerCase();
    if (tName) {
      for (i = 0; i < entries.length; i++) {
        if (String(entries[i].name || '').trim().toLowerCase() === tName) return entries[i];
      }
    }
    return null;
  }

  function buildTokenStatsMap(map) {
    var out = {};
    var toks = map && Array.isArray(map.tokens) ? map.tokens : [];
    for (var i = 0; i < toks.length; i++) {
      var tok = toks[i];
      if (!tok) continue;
      var ch = tok.charId ? stateMod.getCharacterById(tok.charId) : null;
      var cmb = findTokenCombatEntry(tok);
      if (ch) {
        var chConds = Array.isArray(ch.conditions) ? ch.conditions.length : 0;
        var cmbConds = cmb && Array.isArray(cmb.conditions) ? cmb.conditions.length : 0;
        out[tok.id] = {
          hp: utils.toInt(ch.hp, 0),
          hpMax: Math.max(1, utils.toInt(ch.hpMax, 1)),
          showHp: true,
          concentrating: Boolean(ch.concentration && ch.concentration.active),
          conditionsCount: Math.max(chConds, cmbConds)
        };
      } else if (cmb) {
        out[tok.id] = {
          hp: utils.toInt(cmb.hp, 0),
          hpMax: Math.max(1, utils.toInt(cmb.hpMax, 1)),
          showHp: Boolean(cmb.showHpToPlayers || cmb.type === 'pc'),
          concentrating: false,
          conditionsCount: Array.isArray(cmb.conditions) ? cmb.conditions.length : 0
        };
      }
    }
    return out;
  }

  var debouncedMapSync = utils.debounce(function () {
    if (DND.sync) DND.sync.publishMapFull();
  }, 380);

  function redraw() {
    var canvas = getCanvas();
    if (!canvas) return;
    var map = getMap();
    var actTurn = getActiveCombatTarget();
    engine.renderMap(canvas, map, {
      isDm: isDm(),
      myCharId: stateMod.data.settings.myCharId || '',
      selectedTokenId: uiState.selectedTokenId,
      activeCombatCharId: actTurn.charId,
      activeCombatName: actTurn.name,
      zoomScale: uiState.zoomScale,
      tokenStatsMap: buildTokenStatsMap(map),
      dragToken: uiState.dragToken,
      draftStroke: uiState.draftStroke,
      draftAoe: uiState.draftAoe,
      ruler: uiState.activeRuler,
      pings: uiState.pings,
      onImageLoad: function () {
        redraw();
      }
    });
  }

  function startPingAnimationLoop() {
    if (uiState.rafId !== null) return;
    function tick() {
      var now = Date.now();
      var alive = [];
      for (var i = 0; i < uiState.pings.length; i++) {
        if (now - uiState.pings[i].ts <= 3500) {
          alive.push(uiState.pings[i]);
        }
      }
      uiState.pings = alive;
      redraw();
      if (uiState.pings.length > 0 && getCanvas()) {
        uiState.rafId = requestAnimationFrame(tick);
      } else {
        uiState.rafId = null;
      }
    }
    uiState.rafId = requestAnimationFrame(tick);
  }

  function triggerPing(gx, gy) {
    var pingObj = {
      x: gx,
      y: gy,
      color: isDm() ? '#FFD166' : '#4B9CE2',
      author: stateMod.data.settings.displayName || (isDm() ? 'Mestre' : 'Jogador'),
      ts: Date.now()
    };
    uiState.pings.push(pingObj);
    startPingAnimationLoop();
    if (DND.sync) {
      DND.sync.publishMapPing(pingObj);
    }
  }

  function applyAvatarToCharacterAndTokens(charId, tokenId, dataUrl) {
    var map = getMap();
    var targetCharId = charId || '';
    if (tokenId) {
      for (var i = 0; i < map.tokens.length; i++) {
        if (map.tokens[i].id === tokenId) {
          map.tokens[i].avatar = dataUrl;
          if (!targetCharId && map.tokens[i].charId) {
            targetCharId = map.tokens[i].charId;
          }
        }
      }
    }
    if (targetCharId) {
      var ch = stateMod.getCharacterById(targetCharId);
      if (ch) {
        ch.avatar = dataUrl;
        ch.updatedAt = Date.now();
      }
      for (var j = 0; j < map.tokens.length; j++) {
        if (map.tokens[j].charId === targetCharId) {
          map.tokens[j].avatar = dataUrl;
        }
      }
    }
    stateMod.save();
    if (DND.sync) {
      if (targetCharId) DND.sync.publishCharacterUpdate(targetCharId, true);
      DND.sync.publishMapTokenAvatar(tokenId, targetCharId, dataUrl);
    }
    if (stateMod.data.settings.activeTab === 'map') {
      redraw();
      render();
    }
  }

  function getClientCoords(ev) {
    if (ev.touches && ev.touches.length > 0) {
      return { x: ev.touches[0].clientX, y: ev.touches[0].clientY };
    }
    if (ev.changedTouches && ev.changedTouches.length > 0) {
      return { x: ev.changedTouches[0].clientX, y: ev.changedTouches[0].clientY };
    }
    return { x: ev.clientX, y: ev.clientY };
  }

  function getGridPoint(ev, canvas) {
    var rect = canvas.getBoundingClientRect();
    var map = getMap();
    var pt = getClientCoords(ev);
    var gx = ((pt.x - rect.left) / Math.max(1, rect.width)) * map.cols;
    var gy = ((pt.y - rect.top) / Math.max(1, rect.height)) * map.rows;
    return {
      x: utils.clampNum(gx, 0, map.cols),
      y: utils.clampNum(gy, 0, map.rows)
    };
  }

  function isTokenHiddenByFog(tok, fogLookup) {
    if (!tok || !fogLookup) return false;
    var sz = utils.clampNum(utils.toInt(tok.size, 1), 1, 3);
    var baseX = utils.toInt(tok.x, 0);
    var baseY = utils.toInt(tok.y, 0);
    for (var dx = 0; dx < sz; dx++) {
      for (var dy = 0; dy < sz; dy++) {
        if (!fogLookup[(baseX + dx) + ',' + (baseY + dy)]) {
          return false;
        }
      }
    }
    return true;
  }

  function hitTestToken(gx, gy) {
    var map = getMap();
    var dm = isDm();
    var fogLookup = {};
    for (var f = 0; f < map.fogCells.length; f++) {
      fogLookup[map.fogCells[f]] = true;
    }

    for (var i = map.tokens.length - 1; i >= 0; i--) {
      var tok = map.tokens[i];
      if (!tok) continue;
      if (!dm && tok.visibleToPlayers === false) continue;
      if (!dm && tok.type === 'npc' && isTokenHiddenByFog(tok, fogLookup)) continue;

      var sz = utils.clampNum(utils.toInt(tok.size, 1), 1, 3);
      var cx = tok.x + sz * 0.5;
      var cy = tok.y + sz * 0.5;
      var r = sz * 0.52;
      var dx = gx - cx;
      var dy = gy - cy;
      if (dx * dx + dy * dy <= r * r) {
        return tok;
      }
    }
    return null;
  }

  function setFogCell(col, row, addFog) {
    var map = getMap();
    if (col < 0 || col >= map.cols || row < 0 || row >= map.rows) return false;
    var key = col + ',' + row;
    var idx = map.fogCells.indexOf(key);
    if (addFog && idx === -1) {
      map.fogCells.push(key);
      return true;
    }
    if (!addFog && idx !== -1) {
      map.fogCells.splice(idx, 1);
      return true;
    }
    return false;
  }

  function onCanvasInputStart(ev) {
    var canvas = getCanvas();
    if (!canvas) return;
    if (ev.type === 'touchstart' && ev.touches && ev.touches.length > 1) {
      return; // permitir pinça/zoom com 2 dedos no iPad
    }
    var pt = getGridPoint(ev, canvas);
    var map = getMap();

    if (uiState.tool === 'ping') {
      if (ev.cancelable) ev.preventDefault();
      triggerPing(pt.x, pt.y);
      return;
    }

    if (uiState.tool === 'move') {
      var hit = hitTestToken(pt.x, pt.y);
      if (!hit) {
        if (uiState.selectedTokenId) {
          uiState.selectedTokenId = '';
          renderInspectorOnly();
          redraw();
        }
        return;
      }
      if (ev.cancelable) ev.preventDefault();
      uiState.selectedTokenId = hit.id;
      renderInspectorOnly();

      if (!stateMod.canControlToken(hit)) {
        utils.showToast('Você só pode mover o token do seu personagem.');
        redraw();
        return;
      }

      uiState.isInteracting = true;
      uiState.dragToken = { id: hit.id, x: hit.x, y: hit.y };
      uiState.dragOffset = { dx: pt.x - hit.x, dy: pt.y - hit.y };
      redraw();
      return;
    }

    if (uiState.tool === 'measure') {
      if (ev.cancelable) ev.preventDefault();
      uiState.isInteracting = true;
      uiState.activeRuler = { x1: pt.x, y1: pt.y, x2: pt.x, y2: pt.y };
      redraw();
      return;
    }

    if (uiState.tool === 'draw') {
      if (!isDm() && map.allowPlayerDraw === false) {
        utils.showToast('O Mestre desativou o desenho dos jogadores.');
        return;
      }
      if (ev.cancelable) ev.preventDefault();
      uiState.isInteracting = true;
      uiState.draftStroke = {
        id: utils.uid('strk'),
        color: uiState.drawColor,
        width: uiState.drawWidth,
        author: stateMod.data.settings.displayName || 'Mesa',
        authorId: uiState.authorId,
        points: [{ x: Math.round(pt.x * 100) / 100, y: Math.round(pt.y * 100) / 100 }]
      };
      redraw();
      return;
    }

    if (uiState.tool === 'aoe') {
      if (ev.cancelable) ev.preventDefault();
      uiState.isInteracting = true;
      uiState.draftAoe = {
        id: utils.uid('aoe'),
        shape: uiState.aoeShape,
        x: Math.round(pt.x * 2) / 2,
        y: Math.round(pt.y * 2) / 2,
        dx: pt.x + 1,
        dy: pt.y,
        sizeMeters: uiState.aoeMeters,
        color: uiState.aoeColor
      };
      redraw();
      return;
    }

    if (uiState.tool === 'props' && isDm()) {
      if (ev.cancelable) ev.preventDefault();
      var pCol = utils.clampNum(Math.floor(pt.x), 0, map.cols - 1);
      var pRow = utils.clampNum(Math.floor(pt.y), 0, map.rows - 1);
      if (!Array.isArray(map.props)) map.props = [];
      var existingIdx = -1;
      for (var pi = 0; pi < map.props.length; pi++) {
        if (map.props[pi].x === pCol && map.props[pi].y === pRow) {
          existingIdx = pi;
          break;
        }
      }
      if (uiState.propEraseMode) {
        if (existingIdx >= 0) {
          map.props.splice(existingIdx, 1);
          stateMod.save();
          if (DND.sync) DND.sync.publishMapFull();
          redraw();
        }
        return;
      }
      if (existingIdx >= 0) {
        var curProp = map.props[existingIdx];
        if (curProp.kind === 'door_closed') {
          curProp.kind = uiState.propKind === 'door_locked' ? 'door_locked' : 'door_open';
        } else if (curProp.kind === 'door_open') {
          curProp.kind = 'door_closed';
        } else if (curProp.kind === 'door_locked') {
          curProp.kind = 'door_open';
        } else {
          return;
        }
      } else {
        map.props.push({
          id: utils.uid('prop'),
          kind: uiState.propKind,
          x: pCol,
          y: pRow,
          visibleToPlayers: uiState.propKind !== 'trap'
        });
      }
      stateMod.save();
      if (DND.sync) DND.sync.publishMapFull();
      redraw();
      return;
    }

    if (uiState.tool === 'fog' && isDm()) {
      if (ev.cancelable) ev.preventDefault();
      uiState.isInteracting = true;
      var col = utils.clampNum(Math.floor(pt.x), 0, map.cols - 1);
      var row = utils.clampNum(Math.floor(pt.y), 0, map.rows - 1);
      var key = col + ',' + row;
      uiState.fogPaintMode = map.fogCells.indexOf(key) === -1 ? 'add' : 'erase';
      setFogCell(col, row, uiState.fogPaintMode === 'add');
      redraw();
    }
  }

  function onCanvasInputMove(ev) {
    if (!uiState.isInteracting) return;
    var canvas = getCanvas();
    if (!canvas) return;
    if (ev.cancelable) ev.preventDefault();
    var pt = getGridPoint(ev, canvas);
    var map = getMap();

    if (uiState.tool === 'move' && uiState.dragToken) {
      var tok = getSelectedToken();
      var sz = tok ? utils.clampNum(utils.toInt(tok.size, 1), 1, 3) : 1;
      uiState.dragToken.x = utils.clampNum(pt.x - uiState.dragOffset.dx, 0, Math.max(0, map.cols - sz));
      uiState.dragToken.y = utils.clampNum(pt.y - uiState.dragOffset.dy, 0, Math.max(0, map.rows - sz));
      redraw();
      return;
    }

    if (uiState.tool === 'measure' && uiState.activeRuler) {
      uiState.activeRuler.x2 = pt.x;
      uiState.activeRuler.y2 = pt.y;
      redraw();
      return;
    }

    if (uiState.tool === 'draw' && uiState.draftStroke) {
      var pts = uiState.draftStroke.points;
      var last = pts[pts.length - 1];
      var dx = pt.x - last.x;
      var dy = pt.y - last.y;
      if (dx * dx + dy * dy >= 0.02) {
        pts.push({ x: Math.round(pt.x * 100) / 100, y: Math.round(pt.y * 100) / 100 });
        redraw();
      }
      return;
    }

    if (uiState.tool === 'aoe' && uiState.draftAoe) {
      uiState.draftAoe.dx = pt.x;
      uiState.draftAoe.dy = pt.y;
      redraw();
      return;
    }

    if (uiState.tool === 'fog' && isDm()) {
      var col = utils.clampNum(Math.floor(pt.x), 0, map.cols - 1);
      var row = utils.clampNum(Math.floor(pt.y), 0, map.rows - 1);
      if (setFogCell(col, row, uiState.fogPaintMode === 'add')) {
        redraw();
      }
    }
  }

  function onCanvasInputEnd() {
    if (!uiState.isInteracting) return;
    uiState.isInteracting = false;
    var map = getMap();

    if (uiState.tool === 'move' && uiState.dragToken) {
      var tok = getSelectedToken();
      if (tok && tok.id === uiState.dragToken.id) {
        var sz = utils.clampNum(utils.toInt(tok.size, 1), 1, 3);
        tok.x = utils.clampNum(Math.round(uiState.dragToken.x), 0, Math.max(0, map.cols - sz));
        tok.y = utils.clampNum(Math.round(uiState.dragToken.y), 0, Math.max(0, map.rows - sz));
        stateMod.save();
        if (DND.sync) DND.sync.publishMapTokenMove(tok.id, tok.x, tok.y);
      }
      uiState.dragToken = null;
      redraw();
      renderInspectorOnly();
      return;
    }

    if (uiState.tool === 'measure') {
      uiState.activeRuler = null;
      redraw();
      return;
    }

    if (uiState.tool === 'draw' && uiState.draftStroke) {
      var finished = uiState.draftStroke;
      uiState.draftStroke = null;
      map.strokes.push(finished);
      stateMod.save();
      if (DND.sync) DND.sync.publishMapStrokeAdd(finished);
      redraw();
      return;
    }

    if (uiState.tool === 'aoe' && uiState.draftAoe) {
      var finAoe = uiState.draftAoe;
      uiState.draftAoe = null;
      if (!Array.isArray(map.aoeTemplates)) map.aoeTemplates = [];
      map.aoeTemplates.push(finAoe);
      stateMod.save();
      if (DND.sync) DND.sync.publishMapAoeAdd(finAoe);
      redraw();
      return;
    }

    if (uiState.tool === 'fog' && isDm()) {
      stateMod.save();
      if (DND.sync) DND.sync.publishMapFull();
      redraw();
    }
  }

  function renderInspectorHtml() {
    var tok = getSelectedToken();
    var dm = isDm();
    if (!tok) {
      return '<div class="muted">Toque em um token no mapa para inspecionar. ' +
        (dm ? 'Como Mestre, você pode mover e editar qualquer token.' : 'Você pode mover o token do seu personagem.') +
      '</div>';
    }

    if (!dm) {
      var canMove = stateMod.canControlToken(tok);
      var pAura = utils.toInt(tok.auraMeters, 0);
      return '' +
        '<div class="row-between" style="flex-wrap:wrap;">' +
          '<div><strong>' + utils.escapeHtml(tok.name) + '</strong> <span class="badge">' + (canMove ? 'Seu Token' : 'Somente leitura') + '</span></div>' +
          (canMove ? (
            '<div class="row-wrap">' +
              '<select id="map-tok-aura" style="width:128px;">' +
                '<option value="0"' + (pAura === 0 ? ' selected' : '') + '>Sem aura</option>' +
                '<option value="3"' + (pAura === 3 ? ' selected' : '') + '>Aura 3 m</option>' +
                '<option value="6"' + (pAura === 6 ? ' selected' : '') + '>Luz/Tocha 6 m</option>' +
                '<option value="9"' + (pAura === 9 ? ' selected' : '') + '>Aura 9 m</option>' +
                '<option value="12"' + (pAura === 12 ? ' selected' : '') + '>Luz 12 m</option>' +
              '</select>' +
              '<button type="button" class="btn btn-xs btn-primary" data-map-action="upload-my-avatar">&#128247; Trocar Foto</button>' +
            '</div>'
          ) : '') +
        '</div>';
    }

    var chars = stateMod.data.characters || [];
    var charOpts = '<option value="">(Sem vínculo / NPC)</option>';
    for (var i = 0; i < chars.length; i++) {
      charOpts += '<option value="' + utils.escapeHtml(chars[i].id) + '"' + (chars[i].id === tok.charId ? ' selected' : '') + '>' + utils.escapeHtml(chars[i].name) + '</option>';
    }
    var dAura = utils.toInt(tok.auraMeters, 0);
    var liveHpHtml = '';
    var linkedChar = tok.charId ? stateMod.getCharacterById(tok.charId) : null;
    var linkedCmb = findTokenCombatEntry(tok);
    var curHpVal = linkedChar ? linkedChar.hp : (linkedCmb ? linkedCmb.hp : null);
    var curHpMaxVal = linkedChar ? linkedChar.hpMax : (linkedCmb ? linkedCmb.hpMax : null);
    if (curHpVal !== null && curHpMaxVal !== null) {
      liveHpHtml = '' +
        '<div class="row-wrap" style="margin-top:8px; padding-top:8px; border-top:1px solid var(--border-color);">' +
          '<span class="badge badge-gold">PV: ' + curHpVal + ' / ' + curHpMaxVal + '</span>' +
          '<button type="button" class="btn btn-xs btn-danger" data-map-tok-hp="-5">-5</button>' +
          '<button type="button" class="btn btn-xs btn-danger" data-map-tok-hp="-1">-1</button>' +
          '<button type="button" class="btn btn-xs btn-heal" data-map-tok-hp="1">+1</button>' +
          '<button type="button" class="btn btn-xs btn-heal" data-map-tok-hp="5">+5</button>' +
        '</div>';
    }

    return '' +
      '<div class="row-between" style="flex-wrap:wrap;">' +
        '<div class="row-wrap" style="flex:1 1 260px;">' +
          '<input id="map-tok-name" type="text" value="' + utils.escapeHtml(tok.name) + '" style="width:130px; font-weight:700;">' +
          '<select id="map-tok-owner" style="width:130px;">' + charOpts + '</select>' +
          '<select id="map-tok-size" style="width:76px;">' +
            '<option value="1"' + (tok.size === 1 ? ' selected' : '') + '>1x1</option>' +
            '<option value="2"' + (tok.size === 2 ? ' selected' : '') + '>2x2</option>' +
            '<option value="3"' + (tok.size === 3 ? ' selected' : '') + '>3x3</option>' +
          '</select>' +
          '<select id="map-tok-aura" style="width:120px;">' +
            '<option value="0"' + (dAura === 0 ? ' selected' : '') + '>Sem aura</option>' +
            '<option value="3"' + (dAura === 3 ? ' selected' : '') + '>Aura 3 m</option>' +
            '<option value="6"' + (dAura === 6 ? ' selected' : '') + '>Tocha 6 m</option>' +
            '<option value="9"' + (dAura === 9 ? ' selected' : '') + '>Aura 9 m</option>' +
            '<option value="12"' + (dAura === 12 ? ' selected' : '') + '>Luz 12 m</option>' +
          '</select>' +
          '<button type="button" class="btn btn-xs" data-map-action="upload-tok-avatar">&#128247; Foto</button>' +
          '<button type="button" class="btn btn-xs btn-ghost ' + (tok.visibleToPlayers !== false ? 'is-active' : '') + '" data-map-action="toggle-tok-vis">' +
            (tok.visibleToPlayers !== false ? '&#128065; Visível' : '&#128683; Oculto') +
          '</button>' +
        '</div>' +
        '<button type="button" class="btn btn-xs btn-danger" data-map-action="del-tok">Remover Token</button>' +
      '</div>' +
      liveHpHtml;
  }

  function renderInspectorOnly() {
    var box = document.getElementById('map-inspector-box');
    if (box) {
      box.innerHTML = renderInspectorHtml();
    }
  }

  function render() {
    var main = document.getElementById('app-main');
    if (!main) return;
    var map = getMap();
    var dm = isDm();
    var chars = stateMod.data.characters || [];

    if (!dm && (uiState.tool === 'fog' || uiState.tool === 'props')) {
      uiState.tool = 'move';
    }

    var toolBtns = '' +
      '<button type="button" class="btn btn-sm btn-ghost ' + (uiState.tool === 'move' ? 'is-active' : '') + '" data-map-tool="move">&#9995; Mover</button>' +
      '<button type="button" class="btn btn-sm btn-ghost ' + (uiState.tool === 'ping' ? 'is-active' : '') + '" data-map-tool="ping">&#128205; Sinalizar</button>' +
      '<button type="button" class="btn btn-sm btn-ghost ' + (uiState.tool === 'measure' ? 'is-active' : '') + '" data-map-tool="measure">&#128207; Medir</button>' +
      '<button type="button" class="btn btn-sm btn-ghost ' + (uiState.tool === 'draw' ? 'is-active' : '') + '" data-map-tool="draw">&#9999; Desenhar</button>' +
      '<button type="button" class="btn btn-sm btn-ghost ' + (uiState.tool === 'aoe' ? 'is-active' : '') + '" data-map-tool="aoe">&#128293; Área de Magia</button>';
    if (dm) {
      toolBtns += '<button type="button" class="btn btn-sm btn-ghost ' + (uiState.tool === 'props' ? 'is-active' : '') + '" data-map-tool="props">&#128682; Objetos</button>';
      toolBtns += '<button type="button" class="btn btn-sm btn-ghost ' + (uiState.tool === 'fog' ? 'is-active' : '') + '" data-map-tool="fog">&#127787; Névoa</button>';
    }

    var subToolHtml = '';
    if (uiState.tool === 'draw') {
      var swatches = '';
      for (var i = 0; i < DRAW_COLORS.length; i++) {
        var col = DRAW_COLORS[i];
        swatches += '<button type="button" class="color-swatch ' + (uiState.drawColor === col ? 'is-active' : '') + '" data-draw-color="' + col + '" style="background-color:' + col + ';" aria-label="Cor ' + col + '"></button>';
      }
      subToolHtml = '' +
        '<div class="row-wrap map-subbar">' +
          swatches +
          '<button type="button" class="btn btn-xs btn-ghost ' + (uiState.drawWidth === 2 ? 'is-active' : '') + '" data-draw-width="2">Fino</button>' +
          '<button type="button" class="btn btn-xs btn-ghost ' + (uiState.drawWidth === 4 ? 'is-active' : '') + '" data-draw-width="4">Médio</button>' +
          '<button type="button" class="btn btn-xs btn-ghost ' + (uiState.drawWidth === 7 ? 'is-active' : '') + '" data-draw-width="7">Grosso</button>' +
          '<button type="button" class="btn btn-xs" data-map-action="undo-stroke">&#8617; Desfazer</button>' +
          (dm ? '<button type="button" class="btn btn-xs btn-danger" data-map-action="clear-strokes">&#128465; Limpar Desenhos</button>' : '') +
        '</div>';
    } else if (uiState.tool === 'aoe') {
      subToolHtml = '' +
        '<div class="row-wrap map-subbar">' +
          '<button type="button" class="btn btn-xs btn-ghost ' + (uiState.aoeShape === 'circle' ? 'is-active' : '') + '" data-aoe-shape="circle">Esfera</button>' +
          '<button type="button" class="btn btn-xs btn-ghost ' + (uiState.aoeShape === 'cone' ? 'is-active' : '') + '" data-aoe-shape="cone">Cone</button>' +
          '<button type="button" class="btn btn-xs btn-ghost ' + (uiState.aoeShape === 'line' ? 'is-active' : '') + '" data-aoe-shape="line">Linha</button>' +
          '<button type="button" class="btn btn-xs btn-ghost ' + (uiState.aoeShape === 'square' ? 'is-active' : '') + '" data-aoe-shape="square">Cubo</button>' +
          '<select id="map-aoe-meters" style="width:90px;">' +
            '<option value="3"' + (uiState.aoeMeters === 3 ? ' selected' : '') + '>3 m</option>' +
            '<option value="4.5"' + (uiState.aoeMeters === 4.5 ? ' selected' : '') + '>4,5 m</option>' +
            '<option value="6"' + (uiState.aoeMeters === 6 ? ' selected' : '') + '>6 m</option>' +
            '<option value="9"' + (uiState.aoeMeters === 9 ? ' selected' : '') + '>9 m</option>' +
            '<option value="12"' + (uiState.aoeMeters === 12 ? ' selected' : '') + '>12 m</option>' +
          '</select>' +
          (dm ? '<button type="button" class="btn btn-xs btn-danger" data-map-action="clear-aoe">Limpar Áreas</button>' : '') +
          '<span class="muted">Arraste no mapa para posicionar/mirar</span>' +
        '</div>';
    } else if (uiState.tool === 'props' && dm) {
      var propKinds = [
        ['door_closed', '🚪 Porta'],
        ['door_locked', '🔒 Porta Trancada'],
        ['chest', '🎁 Baú'],
        ['fire', '🔥 Fogueira'],
        ['stairs', '🪜 Escada'],
        ['trap', '⚠️ Armadilha (Mestre)']
      ];
      var propBtns = '';
      for (var pk = 0; pk < propKinds.length; pk++) {
        propBtns += '<button type="button" class="btn btn-xs btn-ghost ' + (!uiState.propEraseMode && uiState.propKind === propKinds[pk][0] ? 'is-active' : '') + '" data-prop-kind="' + propKinds[pk][0] + '">' + propKinds[pk][1] + '</button>';
      }
      subToolHtml = '' +
        '<div class="row-wrap map-subbar">' +
          propBtns +
          '<button type="button" class="btn btn-xs btn-danger ' + (uiState.propEraseMode ? 'is-active' : '') + '" data-map-action="toggle-prop-erase">Apagar Objeto</button>' +
        '</div>';
    } else if (uiState.tool === 'fog' && dm) {
      subToolHtml = '' +
        '<div class="row-wrap map-subbar">' +
          '<button type="button" class="btn btn-xs" data-map-action="fog-all">Cobrir Tudo</button>' +
          '<button type="button" class="btn btn-xs btn-heal" data-map-action="fog-clear">Revelar Tudo</button>' +
          '<span class="muted">Toque ou arraste no mapa para cobrir/revelar quadrados.</span>' +
        '</div>';
    }

    var sceneBarHtml = '';
    if (dm) {
      var scenes = stateMod.data.mapScenes || [map];
      var sceneOpts = '';
      for (var sc = 0; sc < scenes.length; sc++) {
        sceneOpts += '<option value="' + utils.escapeHtml(scenes[sc].id) + '"' + (scenes[sc].id === map.id ? ' selected' : '') + '>' + utils.escapeHtml(scenes[sc].name || 'Cena') + '</option>';
      }
      sceneBarHtml = '' +
        '<div class="row-between map-subbar" style="flex-wrap:wrap; margin-top:0; padding-top:0; border-top:none; margin-bottom:8px; padding-bottom:8px; border-bottom:1px solid var(--border-color);">' +
          '<div class="row-wrap">' +
            '<span class="field-label" style="margin:0;">Cena:</span>' +
            '<select id="map-scene-select" style="width:170px;">' + sceneOpts + '</select>' +
            '<input id="map-scene-name" type="text" value="' + utils.escapeHtml(map.name || '') + '" placeholder="Nome da cena" style="width:150px;">' +
            '<button type="button" class="btn btn-xs btn-primary" data-map-action="new-scene">+ Nova Cena</button>' +
            '<button type="button" class="btn btn-xs btn-danger" data-map-action="del-scene">Excluir</button>' +
          '</div>' +
          '<button type="button" class="btn btn-xs btn-arcane" data-map-action="toggle-tv">&#128250; Modo TV</button>' +
        '</div>';
    }

    var combat = stateMod.data.combat;
    var combatStripHtml = '';
    if (combat && Array.isArray(combat.entries) && combat.entries.length > 0) {
      var curTurn = combat.entries[combat.activeIndex || 0];
      combatStripHtml = '' +
        '<div class="combat-banner row-between" style="flex-wrap:wrap;">' +
          '<div>&#9876; <strong>Rodada ' + utils.toInt(combat.round, 1) + '</strong> &bull; Turno: <strong style="color:var(--accent-primary);">' + utils.escapeHtml(curTurn ? curTurn.name : '—') + '</strong></div>' +
          '<div class="row-wrap">' +
            (dm ? '<button type="button" class="btn btn-xs btn-primary" data-map-action="combat-next-turn">Próximo Turno &rarr;</button>' : '') +
            (uiState.tvMode ? '<button type="button" class="btn btn-xs btn-danger" data-map-action="toggle-tv">Sair Modo TV</button>' : '') +
          '</div>' +
        '</div>';
    } else if (uiState.tvMode) {
      combatStripHtml = '<div class="row-between" style="margin-bottom:8px;"><strong>&#128506; ' + utils.escapeHtml(map.name || 'Mapa da Mesa') + '</strong><button type="button" class="btn btn-xs btn-danger" data-map-action="toggle-tv">Sair Modo TV</button></div>';
    }

    var roleBarHtml = '';
    if (dm) {
      var sizeVal = map.cols + 'x' + map.rows;
      roleBarHtml = '' +
        '<div class="row-wrap" style="margin-top:8px;">' +
          '<select id="map-theme-select" style="width:130px;">' +
            '<option value="dungeon"' + (map.theme === 'dungeon' ? ' selected' : '') + '>Masmorra</option>' +
            '<option value="forest"' + (map.theme === 'forest' ? ' selected' : '') + '>Floresta</option>' +
            '<option value="tavern"' + (map.theme === 'tavern' ? ' selected' : '') + '>Taverna</option>' +
            '<option value="grid"' + (map.theme === 'grid' ? ' selected' : '') + '>Grade Limpa</option>' +
          '</select>' +
          '<select id="map-size-select" style="width:104px;">' +
            '<option value="16x10"' + (sizeVal === '16x10' ? ' selected' : '') + '>16x10</option>' +
            '<option value="18x12"' + (sizeVal === '18x12' ? ' selected' : '') + '>18x12</option>' +
            '<option value="22x14"' + (sizeVal === '22x14' ? ' selected' : '') + '>22x14</option>' +
            '<option value="26x16"' + (sizeVal === '26x16' ? ' selected' : '') + '>26x16</option>' +
          '</select>' +
          '<button type="button" class="btn btn-sm btn-primary" data-map-action="gen-map">&#127922; Gerar Mapa</button>' +
          '<button type="button" class="btn btn-sm" data-map-action="upload-bg">&#128444; Fundo (Foto)</button>' +
          (map.bgUrl ? '<button type="button" class="btn btn-xs btn-ghost" data-map-action="clear-bg">Limpar Fundo</button>' : '') +
          '<button type="button" class="btn btn-sm" data-map-action="pull-party">+ Puxar Grupo</button>' +
          '<button type="button" class="btn btn-sm" data-map-action="pull-combat">+ Puxar Combate</button>' +
          '<button type="button" class="btn btn-sm" data-map-action="add-npc">+ Token NPC</button>' +
          '<button type="button" class="btn btn-xs btn-ghost ' + (map.allowPlayerDraw !== false ? 'is-active' : '') + '" data-map-action="toggle-player-draw">' +
            (map.allowPlayerDraw !== false ? '&#9999; Jogadores desenham' : '&#128683; Desenho só Mestre') +
          '</button>' +
        '</div>';
    } else {
      var myCharOpts = '';
      for (var c = 0; c < chars.length; c++) {
        myCharOpts += '<option value="' + utils.escapeHtml(chars[c].id) + '"' + (chars[c].id === stateMod.data.settings.myCharId ? ' selected' : '') + '>' + utils.escapeHtml(chars[c].name) + '</option>';
      }
      roleBarHtml = '' +
        '<div class="row-between" style="flex-wrap:wrap; margin-top:8px;">' +
          '<div class="row-wrap">' +
            '<span class="muted">Meu Personagem no Mapa:</span>' +
            '<select id="map-my-char-select" style="width:170px;">' + myCharOpts + '</select>' +
            '<button type="button" class="btn btn-sm btn-primary" data-map-action="upload-my-avatar">&#128247; Importar Foto do Meu Token</button>' +
          '</div>' +
          '<button type="button" class="btn btn-xs btn-arcane" data-map-action="toggle-tv">&#128250; Modo TV</button>' +
        '</div>';
    }

    main.innerHTML = '' +
      '<div class="card map-controls-card">' +
        sceneBarHtml +
        '<div class="row-between" style="flex-wrap:wrap;">' +
          '<div class="row-wrap">' + toolBtns + '</div>' +
          '<div class="row-wrap">' +
            '<select id="map-zoom-select" aria-label="Zoom do mapa" style="width:94px;">' +
              '<option value="0.75"' + (uiState.zoomScale === 0.75 ? ' selected' : '') + '>Zoom 75%</option>' +
              '<option value="1"' + (uiState.zoomScale === 1 ? ' selected' : '') + '>Zoom 100%</option>' +
              '<option value="1.25"' + (uiState.zoomScale === 1.25 ? ' selected' : '') + '>Zoom 125%</option>' +
              '<option value="1.5"' + (uiState.zoomScale === 1.5 ? ' selected' : '') + '>Zoom 150%</option>' +
            '</select>' +
            '<span class="muted">1 quad = 1,5 m</span>' +
          '</div>' +
        '</div>' +
        subToolHtml +
        roleBarHtml +
      '</div>' +
      combatStripHtml +
      '<div class="map-canvas-wrap">' +
        '<canvas id="battle-map-canvas"></canvas>' +
      '</div>' +
      '<div class="card map-controls-card" id="map-inspector-box" style="margin-top:10px;">' +
        renderInspectorHtml() +
      '</div>' +
      '<input id="map-avatar-file" type="file" accept="image/*" class="hidden">' +
      '<input id="map-bg-file" type="file" accept="image/*" class="hidden">';

    bindCanvasEvents();
    redraw();
  }

  function bindCanvasEvents() {
    var canvas = getCanvas();
    if (!canvas || canvas.getAttribute('data-bound')) return;
    canvas.setAttribute('data-bound', '1');

    canvas.addEventListener('mousedown', onCanvasInputStart);
    canvas.addEventListener('touchstart', onCanvasInputStart, { passive: false });
    canvas.addEventListener('touchmove', onCanvasInputMove, { passive: false });
    canvas.addEventListener('touchend', onCanvasInputEnd);
    canvas.addEventListener('touchcancel', onCanvasInputEnd);
  }

  function handleMainClick(ev) {
    var target = ev.target;
    while (target && target !== document.getElementById('app-main')) {
      if (target.tagName === 'BUTTON') break;
      target = target.parentNode;
    }
    if (!target || target.tagName !== 'BUTTON') return;

    var map = getMap();

    var tool = target.getAttribute('data-map-tool');
    if (tool) {
      uiState.tool = tool;
      render();
      return;
    }

    var drawCol = target.getAttribute('data-draw-color');
    if (drawCol) {
      uiState.drawColor = drawCol;
      render();
      return;
    }

    var drawW = target.getAttribute('data-draw-width');
    if (drawW) {
      uiState.drawWidth = utils.toInt(drawW, 4);
      render();
      return;
    }

    var aoeShape = target.getAttribute('data-aoe-shape');
    if (aoeShape) {
      uiState.aoeShape = aoeShape;
      render();
      return;
    }

    var propKind = target.getAttribute('data-prop-kind');
    if (propKind) {
      uiState.propKind = propKind;
      uiState.propEraseMode = false;
      render();
      return;
    }

    var action = target.getAttribute('data-map-action');
    if (action === 'toggle-tv') {
      setTvMode(!uiState.tvMode);
      return;
    }
    if (action === 'toggle-prop-erase') {
      uiState.propEraseMode = !uiState.propEraseMode;
      render();
      return;
    }
    if (action === 'clear-aoe' && isDm()) {
      map.aoeTemplates = [];
      stateMod.save();
      if (DND.sync) DND.sync.publishMapAoeClear();
      redraw();
      return;
    }
    if (action === 'new-scene' && isDm()) {
      var nScene = stateMod.createScene({
        name: 'Cena ' + ((stateMod.data.mapScenes || []).length + 1),
        theme: map.theme,
        seed: Math.floor(Math.random() * 999999) + 1
      });
      stateMod.save();
      if (DND.sync) DND.sync.publishMapFull();
      utils.showToast('Cena "' + nScene.name + '" criada!');
      render();
      return;
    }
    if (action === 'del-scene' && isDm()) {
      if ((stateMod.data.mapScenes || []).length <= 1) {
        utils.showToast('Mantenha pelo menos 1 cena.');
        return;
      }
      if (confirm('Excluir a cena "' + (map.name || 'atual') + '"?')) {
        stateMod.deleteScene(map.id);
        stateMod.save();
        if (DND.sync) DND.sync.publishMapFull();
        render();
      }
      return;
    }
    if (action === 'combat-next-turn' && isDm()) {
      var list = stateMod.data.combat.entries || [];
      if (list.length > 0) {
        stateMod.data.combat.activeIndex += 1;
        if (stateMod.data.combat.activeIndex >= list.length) {
          stateMod.data.combat.activeIndex = 0;
          stateMod.data.combat.round = utils.toInt(stateMod.data.combat.round, 1) + 1;
          var curTimers = stateMod.data.combat.timers || [];
          var keptTimers = [];
          for (var ti = 0; ti < curTimers.length; ti++) {
            curTimers[ti].rounds = utils.toInt(curTimers[ti].rounds, 1) - 1;
            if (curTimers[ti].rounds <= 0) {
              utils.showToast('Efeito expirado: ' + curTimers[ti].name + '!');
            } else {
              keptTimers.push(curTimers[ti]);
            }
          }
          stateMod.data.combat.timers = keptTimers;
        }
        stateMod.save();
        if (DND.sync) DND.sync.publishCombatUpdate();
        if (DND.sound) DND.sound.playAuto('turn');
        stateMod.emit('change', { source: 'map_combat_next_turn' });
      }
      return;
    }
    if (action === 'gen-map' && isDm()) {
      map.seed = Math.floor(Math.random() * 999999) + 1;
      map.bgUrl = '';
      stateMod.save();
      if (DND.sync) DND.sync.publishMapFull();
      redraw();
      utils.showToast('Novo mapa gerado!');
      return;
    }

    if (action === 'upload-bg' && isDm()) {
      var bgInp = document.getElementById('map-bg-file');
      if (bgInp) bgInp.click();
      return;
    }

    if (action === 'clear-bg' && isDm()) {
      map.bgUrl = '';
      stateMod.save();
      if (DND.sync) DND.sync.publishMapFull();
      render();
      return;
    }

    if (action === 'pull-party' && isDm()) {
      var chars = stateMod.data.characters || [];
      var added = 0;
      for (var i = 0; i < chars.length; i++) {
        var c = chars[i];
        var exists = false;
        for (var j = 0; j < map.tokens.length; j++) {
          if (map.tokens[j].charId === c.id) { exists = true; break; }
        }
        if (!exists) {
          map.tokens.push({
            id: utils.uid('tok'),
            name: c.name,
            charId: c.id,
            type: 'pc',
            x: 1 + (i % Math.max(1, map.cols - 2)),
            y: 1 + Math.floor(i / Math.max(1, map.cols - 2)),
            size: 1,
            color: TOKEN_COLORS[i % TOKEN_COLORS.length],
            avatar: c.avatar || '',
            visibleToPlayers: true
          });
          added += 1;
        }
      }
      stateMod.save();
      if (DND.sync) DND.sync.publishMapFull();
      redraw();
      utils.showToast(added > 0 ? (added + ' personagem(ns) colocado(s) no mapa!') : 'Todos os personagens já estão no mapa.');
      return;
    }

    if (action === 'pull-combat' && isDm()) {
      var entries = (stateMod.data.combat && stateMod.data.combat.entries) || [];
      var cAdded = 0;
      for (var e = 0; e < entries.length; e++) {
        var ce = entries[e];
        var already = false;
        for (var t = 0; t < map.tokens.length; t++) {
          if ((ce.charId && map.tokens[t].charId === ce.charId) || map.tokens[t].name === ce.name) {
            already = true;
            break;
          }
        }
        if (!already) {
          var chRef = ce.charId ? stateMod.getCharacterById(ce.charId) : null;
          map.tokens.push({
            id: utils.uid('tok'),
            name: ce.name,
            charId: ce.charId || '',
            type: ce.type === 'pc' ? 'pc' : 'npc',
            x: ce.type === 'pc' ? 2 : Math.max(1, map.cols - 4),
            y: Math.min(map.rows - 2, 1 + (cAdded % Math.max(1, map.rows - 2))),
            size: 1,
            color: ce.type === 'pc' ? '#3E8E63' : '#C2413B',
            avatar: chRef ? (chRef.avatar || '') : '',
            visibleToPlayers: ce.visibleToPlayers !== false
          });
          cAdded += 1;
        }
      }
      stateMod.save();
      if (DND.sync) DND.sync.publishMapFull();
      redraw();
      utils.showToast(cAdded > 0 ? (cAdded + ' combatente(s) adicionado(s) ao mapa!') : 'Combatentes já estão no mapa.');
      return;
    }

    if (action === 'add-npc' && isDm()) {
      var newTok = {
        id: utils.uid('tok'),
        name: 'Inimigo ' + (map.tokens.length + 1),
        charId: '',
        type: 'npc',
        x: Math.floor(map.cols / 2),
        y: Math.floor(map.rows / 2),
        size: 1,
        color: '#C2413B',
        avatar: '',
        visibleToPlayers: true
      };
      map.tokens.push(newTok);
      uiState.selectedTokenId = newTok.id;
      stateMod.save();
      if (DND.sync) DND.sync.publishMapFull();
      render();
      return;
    }

    if (action === 'toggle-player-draw' && isDm()) {
      map.allowPlayerDraw = map.allowPlayerDraw === false;
      stateMod.save();
      if (DND.sync) DND.sync.publishMapFull();
      render();
      return;
    }

    if (action === 'undo-stroke') {
      var dm = isDm();
      for (var k = map.strokes.length - 1; k >= 0; k--) {
        if (dm || map.strokes[k].authorId === uiState.authorId) {
          var removed = map.strokes.splice(k, 1)[0];
          stateMod.save();
          if (DND.sync) DND.sync.publishMapStrokeRemove(removed.id);
          redraw();
          return;
        }
      }
      utils.showToast('Nenhum traço seu para desfazer.');
      return;
    }

    if (action === 'clear-strokes' && isDm()) {
      map.strokes = [];
      stateMod.save();
      if (DND.sync) DND.sync.publishMapFull();
      redraw();
      return;
    }

    if (action === 'fog-all' && isDm()) {
      map.fogCells = [];
      for (var fc = 0; fc < map.cols; fc++) {
        for (var fr = 0; fr < map.rows; fr++) {
          map.fogCells.push(fc + ',' + fr);
        }
      }
      stateMod.save();
      if (DND.sync) DND.sync.publishMapFull();
      redraw();
      return;
    }

    if (action === 'fog-clear' && isDm()) {
      map.fogCells = [];
      stateMod.save();
      if (DND.sync) DND.sync.publishMapFull();
      redraw();
      return;
    }

    if (action === 'upload-my-avatar' || action === 'upload-tok-avatar') {
      var avInp = document.getElementById('map-avatar-file');
      if (avInp) {
        avInp.setAttribute('data-mode', action);
        avInp.click();
      }
      return;
    }

    if (action === 'toggle-tok-vis' && isDm()) {
      var selTok = getSelectedToken();
      if (selTok) {
        selTok.visibleToPlayers = selTok.visibleToPlayers === false;
        stateMod.save();
        if (DND.sync) DND.sync.publishMapFull();
        render();
      }
      return;
    }

    if (action === 'del-tok' && isDm()) {
      var delTok = getSelectedToken();
      if (delTok) {
        map.tokens = map.tokens.filter(function (x) { return x.id !== delTok.id; });
        uiState.selectedTokenId = '';
        stateMod.save();
        if (DND.sync) DND.sync.publishMapFull();
        render();
      }
      return;
    }

    var tokHpDelta = target.getAttribute('data-map-tok-hp');
    if (tokHpDelta !== null && isDm()) {
      var hpTok = getSelectedToken();
      if (!hpTok) return;
      var delta = utils.toInt(tokHpDelta, 0);
      var lChar = hpTok.charId ? stateMod.getCharacterById(hpTok.charId) : null;
      var lCmb = findTokenCombatEntry(hpTok);
      if (lChar) {
        if (delta < 0) {
          var remMapDmg = Math.abs(delta);
          var curTemp = utils.toInt(lChar.hpTemp, 0);
          if (curTemp > 0) {
            var absTemp = Math.min(curTemp, remMapDmg);
            lChar.hpTemp = curTemp - absTemp;
            remMapDmg -= absTemp;
          }
          lChar.hp = Math.max(0, utils.toInt(lChar.hp, 0) - remMapDmg);
        } else {
          lChar.hp = utils.clampNum(utils.toInt(lChar.hp, 0) + delta, 0, Math.max(1, utils.toInt(lChar.hpMax, 1)));
        }
        lChar.updatedAt = Date.now();
        stateMod.syncCharacterHpWithCombat(lChar.id, lChar.hp, lChar.hpMax);
        if (delta < 0 && lChar.concentration && lChar.concentration.active) {
          utils.showToast('Concentração (' + lChar.name + '): CD ' + stateMod.getConcentrationDc(-delta) + '!');
        }
        stateMod.save();
        var tabMini = document.getElementById('tab-hp-' + lChar.id);
        if (tabMini) tabMini.textContent = lChar.hp + '/' + lChar.hpMax;
        if (DND.sync) {
          DND.sync.publishCharacterUpdate(lChar.id, true);
          if (lCmb) DND.sync.publishCombatUpdate();
        }
      } else if (lCmb) {
        lCmb.hp = utils.clampNum(utils.toInt(lCmb.hp, 0) + delta, 0, Math.max(1, utils.toInt(lCmb.hpMax, 1)));
        stateMod.save();
        if (DND.sync) DND.sync.publishCombatUpdate();
      }
      if (DND.sound) DND.sound.playAuto(delta > 0 ? 'heal' : 'damage');
      renderInspectorOnly();
      redraw();
    }
  }

  function handleMainChange(ev) {
    var el = ev.target;
    if (!el || !el.id) return;
    var map = getMap();

    if (el.id === 'map-scene-select' && isDm()) {
      stateMod.setActiveScene(el.value);
      stateMod.save();
      if (DND.sync) DND.sync.publishMapFull();
      render();
      return;
    }

    if (el.id === 'map-aoe-meters') {
      uiState.aoeMeters = parseFloat(el.value) || 6;
      return;
    }

    if (el.id === 'map-zoom-select') {
      uiState.zoomScale = parseFloat(el.value) || 1;
      redraw();
      return;
    }

    if (el.id === 'map-tok-aura') {
      var tokA = getSelectedToken();
      if (tokA && stateMod.canControlToken(tokA)) {
        tokA.auraMeters = Math.max(0, utils.toInt(el.value, 0));
        stateMod.save();
        if (DND.sync) {
          if (typeof DND.sync.publishMapTokenAura === 'function') {
            DND.sync.publishMapTokenAura(tokA.id, tokA.auraMeters);
          } else if (isDm()) {
            DND.sync.publishMapFull();
          }
        }
        redraw();
      }
      return;
    }

    if (el.id === 'map-theme-select' && isDm()) {
      map.theme = el.value;
      stateMod.save();
      if (DND.sync) DND.sync.publishMapFull();
      redraw();
      return;
    }

    if (el.id === 'map-size-select' && isDm()) {
      var parts = String(el.value).split('x');
      map.cols = utils.clampNum(utils.toInt(parts[0], 18), 8, 36);
      map.rows = utils.clampNum(utils.toInt(parts[1], 12), 6, 26);
      stateMod.save();
      if (DND.sync) DND.sync.publishMapFull();
      render();
      return;
    }

    if (el.id === 'map-my-char-select') {
      stateMod.data.settings.myCharId = el.value;
      stateMod.save();
      redraw();
      renderInspectorOnly();
      return;
    }

    if (el.id === 'map-tok-owner' && isDm()) {
      var tok = getSelectedToken();
      if (tok) {
        tok.charId = el.value;
        tok.type = el.value ? 'pc' : 'npc';
        var ch = el.value ? stateMod.getCharacterById(el.value) : null;
        if (ch && ch.avatar) tok.avatar = ch.avatar;
        stateMod.save();
        if (DND.sync) DND.sync.publishMapFull();
        redraw();
      }
      return;
    }

    if (el.id === 'map-tok-size' && isDm()) {
      var tokS = getSelectedToken();
      if (tokS) {
        tokS.size = utils.clampNum(utils.toInt(el.value, 1), 1, 3);
        stateMod.save();
        if (DND.sync) DND.sync.publishMapFull();
        redraw();
      }
      return;
    }

    if (el.id === 'map-avatar-file' && el.files && el.files[0]) {
      var file = el.files[0];
      var mode = el.getAttribute('data-mode') || 'upload-my-avatar';
      el.value = '';
      engine.compressImageFile(file, 96, 0.72, true).then(function (dataUrl) {
        if (mode === 'upload-tok-avatar' && isDm()) {
          var sTok = getSelectedToken();
          if (sTok) {
            applyAvatarToCharacterAndTokens(sTok.charId, sTok.id, dataUrl);
            utils.showToast('Foto aplicada ao token!');
          }
        } else {
          var myId = stateMod.data.settings.myCharId;
          applyAvatarToCharacterAndTokens(myId, '', dataUrl);
          utils.showToast('Foto do seu personagem atualizada!');
        }
      }).catch(function (err) {
        utils.showToast('Erro na imagem: ' + err.message);
      });
      return;
    }

    if (el.id === 'map-bg-file' && el.files && el.files[0] && isDm()) {
      var bgFile = el.files[0];
      el.value = '';
      engine.compressImageFile(bgFile, 800, 0.65, false).then(function (dataUrl) {
        map.bgUrl = dataUrl;
        stateMod.save();
        if (DND.sync) DND.sync.publishMapFull();
        render();
        utils.showToast('Fundo personalizado carregado!');
      }).catch(function (err) {
        utils.showToast('Erro no fundo: ' + err.message);
      });
    }
  }

  function handleMainInput(ev) {
    var el = ev.target;
    if (!el || !isDm()) return;
    if (el.id === 'map-tok-name') {
      var tok = getSelectedToken();
      if (tok) {
        tok.name = el.value;
        stateMod.save();
        redraw();
        debouncedMapSync();
      }
      return;
    }
    if (el.id === 'map-scene-name') {
      var map = getMap();
      map.name = el.value;
      var opt = document.querySelector('#map-scene-select option[value="' + map.id + '"]');
      if (opt) opt.textContent = el.value || 'Cena';
      stateMod.save();
      debouncedMapSync();
    }
  }

  function handleMapKeyDown(ev) {
    if (stateMod.data.settings.activeTab !== 'map') return;
    if (!ev || (ev.key !== 'ArrowUp' && ev.key !== 'ArrowDown' && ev.key !== 'ArrowLeft' && ev.key !== 'ArrowRight')) return;
    var active = document.activeElement;
    if (active && (active.tagName === 'INPUT' || active.tagName === 'TEXTAREA' || active.tagName === 'SELECT')) {
      return;
    }

    var map = getMap();
    var tok = getSelectedToken();
    if (!tok && !isDm() && stateMod.data.settings.myCharId) {
      for (var i = 0; i < map.tokens.length; i++) {
        if (map.tokens[i].charId === stateMod.data.settings.myCharId) {
          tok = map.tokens[i];
          uiState.selectedTokenId = tok.id;
          break;
        }
      }
    }
    if (!tok || !stateMod.canControlToken(tok)) return;

    var dx = ev.key === 'ArrowRight' ? 1 : (ev.key === 'ArrowLeft' ? -1 : 0);
    var dy = ev.key === 'ArrowDown' ? 1 : (ev.key === 'ArrowUp' ? -1 : 0);
    var sz = utils.clampNum(utils.toInt(tok.size, 1), 1, 3);
    var nx = utils.clampNum(utils.toInt(tok.x, 0) + dx, 0, Math.max(0, map.cols - sz));
    var ny = utils.clampNum(utils.toInt(tok.y, 0) + dy, 0, Math.max(0, map.rows - sz));
    if (nx === tok.x && ny === tok.y) return;

    ev.preventDefault();
    tok.x = nx;
    tok.y = ny;
    stateMod.save();
    if (DND.sync) DND.sync.publishMapTokenMove(tok.id, nx, ny);
    redraw();
  }

  function bindEvents() {
    var main = document.getElementById('app-main');
    if (!main) return;

    main.addEventListener('click', function (ev) {
      if (stateMod.data.settings.activeTab === 'map') {
        handleMainClick(ev);
      }
    });
    main.addEventListener('change', function (ev) {
      if (stateMod.data.settings.activeTab === 'map') {
        handleMainChange(ev);
      }
    });
    main.addEventListener('input', function (ev) {
      if (stateMod.data.settings.activeTab === 'map') {
        handleMainInput(ev);
      }
    });

    stateMod.on('map_redraw', function () {
      if (stateMod.data.settings.activeTab === 'map') {
        redraw();
      }
    });
    stateMod.on('map_ping', function (pingObj) {
      if (pingObj) {
        uiState.pings.push({
          x: pingObj.x,
          y: pingObj.y,
          color: pingObj.color || '#FF5A5F',
          author: pingObj.author || '',
          ts: Date.now()
        });
        if (stateMod.data.settings.activeTab === 'map') {
          startPingAnimationLoop();
        }
      }
    });

    if (typeof window !== 'undefined') {
      window.addEventListener('mousemove', onCanvasInputMove);
      window.addEventListener('mouseup', onCanvasInputEnd);
    }

    if (typeof document !== 'undefined') {
      document.addEventListener('keydown', handleMapKeyDown);
    }
  }

  DND.uiMap = {
    bindEvents: bindEvents,
    render: render,
    setTvMode: setTvMode,
    applyAvatarToCharacterAndTokens: applyAvatarToCharacterAndTokens,
    isInteracting: function () { return uiState.isInteracting; }
  };
})(typeof window !== 'undefined' ? window : global);
