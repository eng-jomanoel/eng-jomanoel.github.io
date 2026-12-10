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
    tool: 'move', // 'move' | 'ping' | 'measure' | 'draw' | 'fog'
    drawColor: '#E05246',
    drawWidth: 3,
    selectedTokenId: '',
    dragToken: null,
    dragOffset: { dx: 0, dy: 0 },
    draftStroke: null,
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
    if (!stateMod.data.map) {
      stateMod.data.map = stateMod.createDefaultMap();
    }
    return stateMod.data.map;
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

  function redraw() {
    var canvas = getCanvas();
    if (!canvas) return;
    var map = getMap();
    engine.renderMap(canvas, map, {
      isDm: isDm(),
      myCharId: stateMod.data.settings.myCharId || '',
      selectedTokenId: uiState.selectedTokenId,
      dragToken: uiState.dragToken,
      draftStroke: uiState.draftStroke,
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
    redraw();
    render();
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
      if (!dm && tok.type === 'npc' && fogLookup[tok.x + ',' + tok.y]) continue;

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

  function onPointerStart(ev) {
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

  function onPointerMove(ev) {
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

    if (uiState.tool === 'fog' && isDm()) {
      var col = utils.clampNum(Math.floor(pt.x), 0, map.cols - 1);
      var row = utils.clampNum(Math.floor(pt.y), 0, map.rows - 1);
      if (setFogCell(col, row, uiState.fogPaintMode === 'add')) {
        redraw();
      }
    }
  }

  function onPointerEnd() {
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
        (dm ? 'Como DM, você pode mover e editar qualquer token.' : 'Você pode mover o token do seu personagem.') +
      '</div>';
    }

    if (!dm) {
      var canMove = stateMod.canControlToken(tok);
      return '' +
        '<div class="row-between" style="flex-wrap:wrap;">' +
          '<div><strong>' + utils.escapeHtml(tok.name) + '</strong> <span class="badge">' + (canMove ? 'Seu Token' : 'Somente leitura') + '</span></div>' +
          (canMove ? '<button type="button" class="btn btn-xs btn-primary" data-map-action="upload-my-avatar">&#128247; Trocar Foto do Meu Token</button>' : '') +
        '</div>';
    }

    var chars = stateMod.data.characters || [];
    var charOpts = '<option value="">(Sem vínculo / NPC)</option>';
    for (var i = 0; i < chars.length; i++) {
      charOpts += '<option value="' + utils.escapeHtml(chars[i].id) + '"' + (chars[i].id === tok.charId ? ' selected' : '') + '>' + utils.escapeHtml(chars[i].name) + '</option>';
    }

    return '' +
      '<div class="row-between" style="flex-wrap:wrap;">' +
        '<div class="row-wrap" style="flex:1 1 260px;">' +
          '<input id="map-tok-name" type="text" value="' + utils.escapeHtml(tok.name) + '" style="width:140px; font-weight:700;">' +
          '<select id="map-tok-owner" style="width:140px;">' + charOpts + '</select>' +
          '<select id="map-tok-size" style="width:86px;">' +
            '<option value="1"' + (tok.size === 1 ? ' selected' : '') + '>1x1</option>' +
            '<option value="2"' + (tok.size === 2 ? ' selected' : '') + '>2x2</option>' +
            '<option value="3"' + (tok.size === 3 ? ' selected' : '') + '>3x3</option>' +
          '</select>' +
          '<button type="button" class="btn btn-xs" data-map-action="upload-tok-avatar">&#128247; Foto</button>' +
          '<button type="button" class="btn btn-xs btn-ghost ' + (tok.visibleToPlayers !== false ? 'is-active' : '') + '" data-map-action="toggle-tok-vis">' +
            (tok.visibleToPlayers !== false ? '&#128065; Visível' : '&#128683; Oculto') +
          '</button>' +
        '</div>' +
        '<button type="button" class="btn btn-xs btn-danger" data-map-action="del-tok">Remover Token</button>' +
      '</div>';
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

    if (!dm && uiState.tool === 'fog') {
      uiState.tool = 'move';
    }

    var toolBtns = '' +
      '<button type="button" class="btn btn-sm btn-ghost ' + (uiState.tool === 'move' ? 'is-active' : '') + '" data-map-tool="move">&#9995; Mover</button>' +
      '<button type="button" class="btn btn-sm btn-ghost ' + (uiState.tool === 'ping' ? 'is-active' : '') + '" data-map-tool="ping">&#128205; Pingar</button>' +
      '<button type="button" class="btn btn-sm btn-ghost ' + (uiState.tool === 'measure' ? 'is-active' : '') + '" data-map-tool="measure">&#128207; Medir</button>' +
      '<button type="button" class="btn btn-sm btn-ghost ' + (uiState.tool === 'draw' ? 'is-active' : '') + '" data-map-tool="draw">&#9999; Desenhar</button>';
    if (dm) {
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
    } else if (uiState.tool === 'fog' && dm) {
      subToolHtml = '' +
        '<div class="row-wrap map-subbar">' +
          '<button type="button" class="btn btn-xs" data-map-action="fog-all">Cobrir Tudo</button>' +
          '<button type="button" class="btn btn-xs btn-heal" data-map-action="fog-clear">Revelar Tudo</button>' +
          '<span class="muted">Toque ou arraste no mapa para cobrir/revelar quadrados.</span>' +
        '</div>';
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
            (map.allowPlayerDraw !== false ? '&#9999; Jogadores desenham' : '&#128683; Desenho só DM') +
          '</button>' +
        '</div>';
    } else {
      var myCharOpts = '';
      for (var c = 0; c < chars.length; c++) {
        myCharOpts += '<option value="' + utils.escapeHtml(chars[c].id) + '"' + (chars[c].id === stateMod.data.settings.myCharId ? ' selected' : '') + '>' + utils.escapeHtml(chars[c].name) + '</option>';
      }
      roleBarHtml = '' +
        '<div class="row-wrap" style="margin-top:8px;">' +
          '<span class="muted">Meu Personagem no Mapa:</span>' +
          '<select id="map-my-char-select" style="width:170px;">' + myCharOpts + '</select>' +
          '<button type="button" class="btn btn-sm btn-primary" data-map-action="upload-my-avatar">&#128247; Importar Foto do Meu Token</button>' +
        '</div>';
    }

    main.innerHTML = '' +
      '<div class="card">' +
        '<div class="row-between" style="flex-wrap:wrap;">' +
          '<div class="row-wrap">' + toolBtns + '</div>' +
          '<span class="muted">1 quadrado = 1,5 m (5 pés)</span>' +
        '</div>' +
        subToolHtml +
        roleBarHtml +
      '</div>' +
      '<div class="map-canvas-wrap">' +
        '<canvas id="battle-map-canvas"></canvas>' +
      '</div>' +
      '<div class="card" id="map-inspector-box" style="margin-top:10px;">' +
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

    canvas.addEventListener('mousedown', onPointerStart);
    window.addEventListener('mousemove', onPointerMove);
    window.addEventListener('mouseup', onPointerEnd);

    canvas.addEventListener('touchstart', onPointerStart, { passive: false });
    canvas.addEventListener('touchmove', onPointerMove, { passive: false });
    canvas.addEventListener('touchend', onPointerEnd);
    canvas.addEventListener('touchcancel', onPointerEnd);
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
      uiState.drawWidth = utils.toInt(drawW, 3);
      render();
      return;
    }

    var action = target.getAttribute('data-map-action');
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
    }
  }

  function handleMainChange(ev) {
    var el = ev.target;
    if (!el || !el.id) return;
    var map = getMap();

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
    if (!el || el.id !== 'map-tok-name' || !isDm()) return;
    var tok = getSelectedToken();
    if (tok) {
      tok.name = el.value;
      stateMod.save();
      redraw();
    }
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
  }

  DND.uiMap = {
    bindEvents: bindEvents,
    render: render,
    redraw: redraw,
    applyAvatarToCharacterAndTokens: applyAvatarToCharacterAndTokens
  };
})(typeof window !== 'undefined' ? window : global);
