/* ==========================================================================
   Motor de Mapa Tático 2D (Geração Procedural, Tokens, Desenho, Névoa & Ping)
   100% compatível com Safari 12.1 / iPad Air 1
   ========================================================================== */
(function (root) {
  'use strict';

  var DND = root.DND = root.DND || {};
  var utils = DND.utils;

  var _imgCache = {};
  var _imgCacheOrder = [];
  var IMG_CACHE_MAX = 12;

  function touchImgCacheKey(key) {
    var idx = _imgCacheOrder.indexOf(key);
    if (idx !== -1) {
      _imgCacheOrder.splice(idx, 1);
    }
    _imgCacheOrder.push(key);
    while (_imgCacheOrder.length > IMG_CACHE_MAX) {
      var oldest = _imgCacheOrder.shift();
      if (oldest && _imgCache[oldest]) {
        if (_imgCache[oldest].img) {
          _imgCache[oldest].img.onload = null;
          _imgCache[oldest].img.onerror = null;
        }
        delete _imgCache[oldest];
      }
    }
  }

  function mulberry32(seed) {
    var a = utils.toInt(seed, 4219) >>> 0;
    return function () {
      a |= 0;
      a = (a + 0x6D2B79F5) | 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function getImageCached(src, onLoad) {
    if (!src) return null;
    var entry = _imgCache[src];
    if (entry) {
      touchImgCacheKey(src);
      return entry.loaded ? entry.img : null;
    }
    var img = new Image();
    if (src.indexOf('http') === 0) {
      img.crossOrigin = 'anonymous';
    }
    var rec = { img: img, loaded: false, error: false };
    _imgCache[src] = rec;
    touchImgCacheKey(src);
    img.onload = function () {
      rec.loaded = true;
      if (onLoad) onLoad();
    };
    img.onerror = function () {
      rec.error = true;
    };
    img.src = src;
    return null;
  }

  function compressImageFile(file, maxDim, quality, squareCrop) {
    return new Promise(function (resolve, reject) {
      if (!file) {
        reject(new Error('Arquivo inválido.'));
        return;
      }
      var reader = new FileReader();
      reader.onerror = function () {
        reject(new Error('Falha ao ler arquivo de imagem.'));
      };
      reader.onload = function (ev) {
        var img = new Image();
        img.onerror = function () {
          reject(new Error('Formato de imagem não suportado.'));
        };
        img.onload = function () {
          var sx = 0;
          var sy = 0;
          var sw = img.width || 1;
          var sh = img.height || 1;
          var dw;
          var dh;

          if (squareCrop) {
            var side = Math.min(sw, sh);
            sx = Math.floor((sw - side) / 2);
            sy = Math.floor((sh - side) / 2);
            sw = side;
            sh = side;
            dw = maxDim;
            dh = maxDim;
          } else {
            var scale = Math.min(1, maxDim / Math.max(sw, sh));
            dw = Math.max(1, Math.round(sw * scale));
            dh = Math.max(1, Math.round(sh * scale));
          }

          var canvas = document.createElement('canvas');
          canvas.width = dw;
          canvas.height = dh;
          var ctx = canvas.getContext('2d');
          ctx.fillStyle = '#24211E';
          ctx.fillRect(0, 0, dw, dh);
          ctx.drawImage(img, sx, sy, sw, sh, 0, 0, dw, dh);
          try {
            var dataUrl = canvas.toDataURL('image/jpeg', quality || 0.72);
            resolve(dataUrl);
          } catch (e) {
            reject(e);
          }
        };
        img.src = ev.target.result;
      };
      reader.readAsDataURL(file);
    });
  }

  function renderTerrain(ctx, map, cell, w, h) {
    var rand = mulberry32(map.seed || 4219);
    var theme = map.theme || 'dungeon';
    var cols = map.cols || 18;
    var rows = map.rows || 12;
    var i;
    var c;
    var r;

    if (theme === 'grid') {
      ctx.fillStyle = '#24211e';
      ctx.fillRect(0, 0, w, h);
      return;
    }

    if (theme === 'dungeon') {
      // Parede externa + chão de pedra
      ctx.fillStyle = '#18171c';
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = '#2d2c33';
      ctx.fillRect(cell, cell, Math.max(0, w - cell * 2), Math.max(0, h - cell * 2));

      // Variação sutil de lajes
      for (c = 1; c < cols - 1; c++) {
        for (r = 1; r < rows - 1; r++) {
          if (rand() < 0.35) {
            ctx.fillStyle = rand() < 0.5 ? '#34333b' : '#26252b';
            ctx.fillRect(c * cell + 1, r * cell + 1, cell - 2, cell - 2);
          }
        }
      }

      // Divisórias internas (salas / corredores)
      var midC = Math.floor(cols * (0.38 + rand() * 0.24));
      var doorR = Math.floor(rows * (0.3 + rand() * 0.4));
      ctx.fillStyle = '#18171c';
      for (r = 1; r < rows - 1; r++) {
        if (Math.abs(r - doorR) > 1) {
          ctx.fillRect(midC * cell, r * cell, cell, cell);
        }
      }

      // Pilares de pedra
      var pillarCount = 3 + Math.floor(rand() * 4);
      for (i = 0; i < pillarCount; i++) {
        var pc = 2 + Math.floor(rand() * Math.max(1, cols - 4));
        var pr = 2 + Math.floor(rand() * Math.max(1, rows - 4));
        if (pc === midC) continue;
        ctx.fillStyle = '#4a4752';
        ctx.fillRect(pc * cell + cell * 0.15, pr * cell + cell * 0.15, cell * 0.7, cell * 0.7);
        ctx.strokeStyle = '#121115';
        ctx.lineWidth = 2;
        ctx.strokeRect(pc * cell + cell * 0.15, pr * cell + cell * 0.15, cell * 0.7, cell * 0.7);
      }

      // Tochas com brilho quente
      for (i = 0; i < 3; i++) {
        var tc = (1 + Math.floor(rand() * Math.max(1, cols - 2))) * cell + cell * 0.5;
        var tr = (1 + Math.floor(rand() * Math.max(1, rows - 2))) * cell + cell * 0.5;
        var grad = ctx.createRadialGradient(tc, tr, 2, tc, tr, cell * 2.1);
        grad.addColorStop(0, 'rgba(245, 166, 56, 0.28)');
        grad.addColorStop(1, 'rgba(245, 166, 56, 0)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(tc, tr, cell * 2.1, 0, Math.PI * 2);
        ctx.fill();
      }
      return;
    }

    if (theme === 'forest') {
      ctx.fillStyle = '#294227';
      ctx.fillRect(0, 0, w, h);

      // Textura de gramado
      for (i = 0; i < cols * rows; i++) {
        if (rand() < 0.4) {
          ctx.fillStyle = rand() < 0.5 ? '#2f4c2c' : '#233821';
          var gc = Math.floor(rand() * cols);
          var gr = Math.floor(rand() * rows);
          ctx.fillRect(gc * cell, gr * cell, cell, cell);
        }
      }

      // Trilha de terra sinuosa
      var pathR = Math.floor(rows * 0.45);
      ctx.fillStyle = '#6b533b';
      for (c = 0; c < cols; c++) {
        if (rand() < 0.45) {
          pathR = utils.clampNum(pathR + (rand() < 0.5 ? -1 : 1), 1, rows - 2);
        }
        ctx.fillRect(c * cell, pathR * cell, cell, cell);
        ctx.fillRect(c * cell, Math.min(rows - 1, pathR + 1) * cell, cell, cell * 0.55);
      }

      // Pedras
      for (i = 0; i < 4; i++) {
        var rc = Math.floor(rand() * cols);
        var rr = Math.floor(rand() * rows);
        ctx.fillStyle = '#6c7075';
        ctx.beginPath();
        ctx.arc(rc * cell + cell * 0.5, rr * cell + cell * 0.5, cell * 0.34, 0, Math.PI * 2);
        ctx.fill();
      }

      // Árvores (copas verdes)
      var trees = 8 + Math.floor(rand() * 6);
      for (i = 0; i < trees; i++) {
        var xc = (0.5 + Math.floor(rand() * cols)) * cell;
        var yc = (0.5 + Math.floor(rand() * rows)) * cell;
        var rad = cell * (0.55 + rand() * 0.35);
        ctx.fillStyle = 'rgba(0, 0, 0, 0.25)';
        ctx.beginPath();
        ctx.arc(xc + 4, yc + 4, rad, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = rand() < 0.5 ? '#1c5227' : '#246631';
        ctx.beginPath();
        ctx.arc(xc, yc, rad, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#123819';
        ctx.lineWidth = 2;
        ctx.stroke();
      }
      return;
    }

    if (theme === 'tavern') {
      // Piso de tábuas
      ctx.fillStyle = '#4a3321';
      ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = 'rgba(20, 12, 6, 0.35)';
      ctx.lineWidth = 1;
      for (r = 0; r < rows * 2; r++) {
        var py = r * (cell * 0.5);
        ctx.beginPath();
        ctx.moveTo(0, py);
        ctx.lineTo(w, py);
        ctx.stroke();
      }

      // Paredes externas
      ctx.strokeStyle = '#22160d';
      ctx.lineWidth = cell * 0.4;
      ctx.strokeRect(0, 0, w, h);

      // Balcão
      var barW = Math.max(3, Math.floor(cols * 0.3)) * cell;
      ctx.fillStyle = '#6e472b';
      ctx.fillRect(cell * 1.2, cell * 1.2, barW, cell * 0.9);
      ctx.strokeStyle = '#2d1c10';
      ctx.lineWidth = 2;
      ctx.strokeRect(cell * 1.2, cell * 1.2, barW, cell * 0.9);

      // Lareira quente
      ctx.fillStyle = '#5c5855';
      ctx.fillRect(w - cell * 2.5, cell * 0.2, cell * 1.8, cell * 0.8);
      var fGrad = ctx.createRadialGradient(w - cell * 1.6, cell * 0.8, 2, w - cell * 1.6, cell * 0.8, cell * 2.4);
      fGrad.addColorStop(0, 'rgba(255, 136, 40, 0.36)');
      fGrad.addColorStop(1, 'rgba(255, 136, 40, 0)');
      ctx.fillStyle = fGrad;
      ctx.beginPath();
      ctx.arc(w - cell * 1.6, cell * 0.8, cell * 2.4, 0, Math.PI * 2);
      ctx.fill();

      // Mesas redondas
      var tableCount = 4 + Math.floor(rand() * 3);
      for (i = 0; i < tableCount; i++) {
        var tx = (2 + Math.floor(rand() * Math.max(1, cols - 4))) * cell + cell * 0.5;
        var ty = (3 + Math.floor(rand() * Math.max(1, rows - 4))) * cell + cell * 0.5;
        ctx.fillStyle = '#754c29';
        ctx.beginPath();
        ctx.arc(tx, ty, cell * 0.58, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#2a1a0d';
        ctx.lineWidth = 2;
        ctx.stroke();
      }
    }
  }

  function renderProps(ctx, props, cell, isDm, fogLookup) {
    if (!Array.isArray(props) || props.length === 0) return;
    for (var i = 0; i < props.length; i++) {
      var pr = props[i];
      if (!pr) continue;
      if (!isDm && pr.visibleToPlayers === false) continue;
      if (!isDm && fogLookup[pr.x + ',' + pr.y]) continue;

      var x = pr.x * cell;
      var y = pr.y * cell;
      var cx = x + cell * 0.5;
      var cy = y + cell * 0.5;

      ctx.save();
      if (pr.visibleToPlayers === false) {
        ctx.strokeStyle = '#E05246';
        ctx.lineWidth = 1.5;
        ctx.setLineDash([3, 3]);
        ctx.strokeRect(x + 2, y + 2, cell - 4, cell - 4);
      }

      if (pr.kind === 'door_closed' || pr.kind === 'door_locked') {
        ctx.fillStyle = pr.kind === 'door_locked' ? '#9C3B35' : '#8A5A2B';
        ctx.fillRect(x + cell * 0.14, cy - cell * 0.14, cell * 0.72, cell * 0.28);
        ctx.strokeStyle = '#1E140A';
        ctx.lineWidth = 1.5;
        ctx.strokeRect(x + cell * 0.14, cy - cell * 0.14, cell * 0.72, cell * 0.28);
        if (pr.kind === 'door_locked') {
          ctx.fillStyle = '#FFD166';
          ctx.beginPath();
          ctx.arc(cx, cy, cell * 0.08, 0, Math.PI * 2);
          ctx.fill();
        }
      } else if (pr.kind === 'door_open') {
        ctx.strokeStyle = '#B88753';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(x + cell * 0.16, cy);
        ctx.lineTo(x + cell * 0.16, y + cell * 0.16);
        ctx.stroke();
      } else if (pr.kind === 'chest') {
        ctx.fillStyle = '#B87A2A';
        ctx.fillRect(x + cell * 0.22, y + cell * 0.3, cell * 0.56, cell * 0.42);
        ctx.strokeStyle = '#FFD166';
        ctx.lineWidth = 1.5;
        ctx.strokeRect(x + cell * 0.22, y + cell * 0.3, cell * 0.56, cell * 0.42);
      } else if (pr.kind === 'fire') {
        var fGrad = ctx.createRadialGradient(cx, cy, 2, cx, cy, cell * 0.9);
        fGrad.addColorStop(0, 'rgba(255, 145, 45, 0.75)');
        fGrad.addColorStop(1, 'rgba(255, 145, 45, 0)');
        ctx.fillStyle = fGrad;
        ctx.beginPath();
        ctx.arc(cx, cy, cell * 0.9, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#FF7A2F';
        ctx.beginPath();
        ctx.arc(cx, cy, cell * 0.24, 0, Math.PI * 2);
        ctx.fill();
      } else if (pr.kind === 'trap') {
        ctx.strokeStyle = '#E05246';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(x + cell * 0.25, y + cell * 0.25);
        ctx.lineTo(x + cell * 0.75, y + cell * 0.75);
        ctx.moveTo(x + cell * 0.75, y + cell * 0.25);
        ctx.lineTo(x + cell * 0.25, y + cell * 0.75);
        ctx.stroke();
      } else if (pr.kind === 'stairs') {
        ctx.strokeStyle = '#CFC8BA';
        ctx.lineWidth = 2;
        for (var st = 0; st < 4; st++) {
          var sy = y + cell * (0.2 + st * 0.18);
          ctx.beginPath();
          ctx.moveTo(x + cell * 0.2, sy);
          ctx.lineTo(x + cell * 0.8, sy);
          ctx.stroke();
        }
      }
      ctx.restore();
    }
  }

  function renderAoeTemplates(ctx, aoes, draftAoe, cell) {
    var list = Array.isArray(aoes) ? aoes.slice() : [];
    if (draftAoe) list.push(draftAoe);
    for (var i = 0; i < list.length; i++) {
      var a = list[i];
      if (!a) continue;
      var sizeCells = Math.max(1, (a.sizeMeters || 6) / 1.5);
      var ox = a.x * cell;
      var oy = a.y * cell;
      var col = a.color || '#FF7A2F';
      var angle = Math.atan2((a.dy !== undefined ? a.dy : a.y) - a.y, (a.dx !== undefined ? a.dx : a.x + 1) - a.x);
      if (isNaN(angle)) angle = 0;

      ctx.save();
      ctx.strokeStyle = col;
      ctx.lineWidth = 2;
      ctx.fillStyle = col;

      if (a.shape === 'circle') {
        var rad = sizeCells * cell;
        ctx.globalAlpha = 0.24;
        ctx.beginPath();
        ctx.arc(ox, oy, rad, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 0.85;
        ctx.stroke();
      } else if (a.shape === 'cone') {
        var len = sizeCells * cell;
        var halfAngle = 0.46; // ~53 graus padrão D&D
        ctx.globalAlpha = 0.24;
        ctx.beginPath();
        ctx.moveTo(ox, oy);
        ctx.arc(ox, oy, len, angle - halfAngle, angle + halfAngle);
        ctx.closePath();
        ctx.fill();
        ctx.globalAlpha = 0.85;
        ctx.stroke();
      } else if (a.shape === 'line') {
        var lineLen = sizeCells * cell;
        var halfW = cell * 0.5;
        ctx.translate(ox, oy);
        ctx.rotate(angle);
        ctx.globalAlpha = 0.26;
        ctx.fillRect(0, -halfW, lineLen, halfW * 2);
        ctx.globalAlpha = 0.85;
        ctx.strokeRect(0, -halfW, lineLen, halfW * 2);
      } else {
        // square / cubo
        var side = sizeCells * cell;
        ctx.globalAlpha = 0.24;
        ctx.fillRect(ox - side * 0.5, oy - side * 0.5, side, side);
        ctx.globalAlpha = 0.85;
        ctx.strokeRect(ox - side * 0.5, oy - side * 0.5, side, side);
      }

      ctx.globalAlpha = 0.95;
      ctx.font = 'bold 11px sans-serif';
      var lbl = (a.sizeMeters || 6) + ' m';
      ctx.fillStyle = '#FFFFFF';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(lbl, ox, oy);
      ctx.restore();
    }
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

  function getInitials(name) {
    var parts = String(name || '?').trim().split(/\s+/);
    if (parts.length >= 2) {
      return (parts[0].charAt(0) + parts[1].charAt(0)).toUpperCase();
    }
    return String(parts[0] || '?').slice(0, 2).toUpperCase();
  }

  function renderMap(canvas, mapState, options) {
    if (!canvas || !mapState) return null;
    var opts = options || {};
    var cols = utils.clampNum(utils.toInt(mapState.cols, 18), 8, 36);
    var rows = utils.clampNum(utils.toInt(mapState.rows, 12), 6, 26);

    var maxLogicalW = 900;
    var maxLogicalH = 600;
    var cell = Math.floor(Math.min(maxLogicalW / cols, maxLogicalH / rows));
    cell = utils.clampNum(cell, 22, 54);
    var logicalW = cols * cell;
    var logicalH = rows * cell;

    var dpr = typeof window !== 'undefined' ? Math.min(window.devicePixelRatio || 1, 1.5) : 1;
    var targetW = Math.round(logicalW * dpr);
    var targetH = Math.round(logicalH * dpr);
    var zoomScale = opts.zoomScale ? utils.clampNum(parseFloat(opts.zoomScale) || 1, 0.5, 2) : 1;
    var cssMaxW = Math.round(logicalW * zoomScale);
    if (canvas.width !== targetW || canvas.height !== targetH) {
      canvas.width = targetW;
      canvas.height = targetH;
      canvas.style.height = 'auto';
    }
    canvas.style.width = zoomScale > 1 ? cssMaxW + 'px' : '100%';
    canvas.style.maxWidth = cssMaxW + 'px';

    var ctx = canvas.getContext('2d');
    ctx.save();
    ctx.scale(dpr, dpr);

    // 1. Terreno ou imagem de fundo customizada
    var bgImg = mapState.bgUrl ? getImageCached(mapState.bgUrl, opts.onImageLoad) : null;
    if (bgImg) {
      ctx.fillStyle = '#18171c';
      ctx.fillRect(0, 0, logicalW, logicalH);
      ctx.drawImage(bgImg, 0, 0, logicalW, logicalH);
    } else {
      renderTerrain(ctx, mapState, cell, logicalW, logicalH);
    }

    // 2. Grade tática
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.14)';
    ctx.lineWidth = 1;
    var c;
    var r;
    for (c = 0; c <= cols; c++) {
      ctx.beginPath();
      ctx.moveTo(c * cell + 0.5, 0);
      ctx.lineTo(c * cell + 0.5, logicalH);
      ctx.stroke();
    }
    for (r = 0; r <= rows; r++) {
      ctx.beginPath();
      ctx.moveTo(0, r * cell + 0.5);
      ctx.lineTo(logicalW, r * cell + 0.5);
      ctx.stroke();
    }

    // 3. Traços de desenho livre
    var allStrokes = (mapState.strokes || []).slice();
    if (opts.draftStroke) {
      allStrokes.push(opts.draftStroke);
    }
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    for (var s = 0; s < allStrokes.length; s++) {
      var st = allStrokes[s];
      if (!st || !st.points || st.points.length === 0) continue;
      ctx.strokeStyle = st.color || '#E05246';
      ctx.lineWidth = Math.max(2, utils.toInt(st.width, 3));
      ctx.beginPath();
      ctx.moveTo(st.points[0].x * cell, st.points[0].y * cell);
      if (st.points.length === 1) {
        ctx.lineTo(st.points[0].x * cell + 0.5, st.points[0].y * cell + 0.5);
      } else {
        for (var p = 1; p < st.points.length; p++) {
          ctx.lineTo(st.points[p].x * cell, st.points[p].y * cell);
        }
      }
      ctx.stroke();
    }

    // Mapa de células com névoa para esconder NPCs dentro da névoa dos jogadores
    var fogLookup = {};
    var fogCells = mapState.fogCells || [];
    for (var f = 0; f < fogCells.length; f++) {
      fogLookup[fogCells[f]] = true;
    }

    var isDm = Boolean(opts.isDm);

    // 3.5. Props do mapa (portas, baús, fogueiras, armadilhas, escadas)
    renderProps(ctx, mapState.props, cell, isDm, fogLookup);

    // 3.6. Áreas de Magia (AoE)
    renderAoeTemplates(ctx, mapState.aoeTemplates, opts.draftAoe, cell);

    // 4. Tokens (Personagens e NPCs)
    var tokens = mapState.tokens || [];
    for (var t = 0; t < tokens.length; t++) {
      var tok = tokens[t];
      if (!tok) continue;
      if (!isDm && tok.visibleToPlayers === false) continue;
      if (!isDm && tok.type === 'npc' && isTokenHiddenByFog(tok, fogLookup)) continue;

      var drawX = tok.x;
      var drawY = tok.y;
      if (opts.dragToken && opts.dragToken.id === tok.id) {
        drawX = opts.dragToken.x;
        drawY = opts.dragToken.y;
      }

      var size = utils.clampNum(utils.toInt(tok.size, 1), 1, 3);
      var cx = (drawX + size * 0.5) * cell;
      var cy = (drawY + size * 0.5) * cell;
      var radius = Math.max(10, (size * cell) * 0.42);

      // Aura / Luz ao redor do token
      if (tok.auraMeters && utils.toInt(tok.auraMeters, 0) > 0) {
        var auraRad = (utils.toInt(tok.auraMeters, 0) / 1.5) * cell + radius;
        ctx.save();
        ctx.strokeStyle = tok.color || '#FFD166';
        ctx.fillStyle = tok.color || '#FFD166';
        ctx.lineWidth = 1.5;
        ctx.setLineDash([5, 4]);
        ctx.globalAlpha = 0.1;
        ctx.beginPath();
        ctx.arc(cx, cy, auraRad, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 0.65;
        ctx.stroke();
        ctx.restore();
      }

      // Destaque de Turno Ativo no Combate
      var isActiveTurn = Boolean(
        (opts.activeCombatCharId && tok.charId && tok.charId === opts.activeCombatCharId) ||
        (opts.activeCombatName && tok.name && tok.name === opts.activeCombatName)
      );
      if (isActiveTurn) {
        ctx.save();
        ctx.strokeStyle = '#FFD166';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(cx, cy, radius + 5, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      // Sombra
      ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
      ctx.beginPath();
      ctx.arc(cx, cy + 2, radius + 1, 0, Math.PI * 2);
      ctx.fill();

      // Avatar circular ou cor com iniciais
      var avImg = tok.avatar ? getImageCached(tok.avatar, opts.onImageLoad) : null;
      if (avImg) {
        ctx.save();
        ctx.beginPath();
        ctx.arc(cx, cy, radius, 0, Math.PI * 2);
        ctx.closePath();
        ctx.clip();
        ctx.drawImage(avImg, cx - radius, cy - radius, radius * 2, radius * 2);
        ctx.restore();
      } else {
        ctx.fillStyle = tok.color || '#C89B3C';
        ctx.beginPath();
        ctx.arc(cx, cy, radius, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#ffffff';
        ctx.font = 'bold ' + Math.max(11, Math.round(radius * 0.72)) + 'px sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(getInitials(tok.name), cx, cy + 1);
      }

      // Borda de propriedade / seleção
      var isSelected = opts.selectedTokenId === tok.id;
      var isMine = Boolean(opts.myCharId && tok.charId && tok.charId === opts.myCharId);
      ctx.save();
      if (tok.visibleToPlayers === false) {
        ctx.setLineDash([4, 3]);
      }
      ctx.strokeStyle = isSelected ? '#FFD166' : (isMine ? '#3E8E63' : '#EDE4D3');
      ctx.lineWidth = (isSelected || isMine) ? 3 : 1.8;
      ctx.beginPath();
      ctx.arc(cx, cy, radius, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();

      // Mini barra de PV e marcadores de condição / concentração
      var stat = opts.tokenStatsMap && opts.tokenStatsMap[tok.id] ? opts.tokenStatsMap[tok.id] : null;
      if (stat && stat.hpMax > 0 && (isDm || stat.showHp)) {
        var barW = Math.max(22, Math.round(radius * 1.9));
        var barH = 5;
        var barX = cx - barW * 0.5;
        var barY = cy - radius - 8;
        if (barY < 2) barY = 2;
        var pct = utils.clampNum(stat.hp / Math.max(1, stat.hpMax), 0, 1);
        ctx.fillStyle = 'rgba(10, 10, 14, 0.88)';
        ctx.fillRect(barX - 1, barY - 1, barW + 2, barH + 2);
        ctx.fillStyle = pct > 0.5 ? '#4ADE80' : (pct > 0.25 ? '#F59E0B' : '#EF4444');
        if (pct > 0) {
          ctx.fillRect(barX, barY, Math.max(2, Math.round(barW * pct)), barH);
        }
      }
      if (stat && stat.concentrating) {
        ctx.fillStyle = '#A855F7';
        ctx.strokeStyle = '#FFFFFF';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(cx + radius * 0.72, cy - radius * 0.72, 5, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
      if (stat && stat.conditionsCount > 0) {
        ctx.fillStyle = '#F97316';
        ctx.strokeStyle = '#FFFFFF';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(cx - radius * 0.72, cy - radius * 0.72, 5, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }

      // Nome do token
      var label = String(tok.name || '').slice(0, 14);
      if (label) {
        ctx.font = 'bold 11px sans-serif';
        var tw = ctx.measureText(label).width;
        var lx = cx - tw * 0.5 - 4;
        var ly = cy + radius - 2;
        ctx.fillStyle = 'rgba(15, 13, 11, 0.82)';
        ctx.fillRect(lx, ly, tw + 8, 15);
        ctx.fillStyle = '#F5EFE6';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'top';
        ctx.fillText(label, cx, ly + 2);
      }
    }

    // 5. Névoa de Guerra
    if (fogCells.length > 0) {
      ctx.fillStyle = isDm ? 'rgba(10, 10, 16, 0.52)' : '#100F14';
      for (var fi = 0; fi < fogCells.length; fi++) {
        var parts = String(fogCells[fi]).split(',');
        if (parts.length !== 2) continue;
        var fc = utils.toInt(parts[0], -1);
        var fr = utils.toInt(parts[1], -1);
        if (fc >= 0 && fc < cols && fr >= 0 && fr < rows) {
          ctx.fillRect(fc * cell, fr * cell, cell + 0.5, cell + 0.5);
        }
      }
    }

    // 6. Régua de Distância (1 quadrado = 1,5 m / 5 pés)
    if (opts.ruler) {
      var rx1 = opts.ruler.x1 * cell;
      var ry1 = opts.ruler.y1 * cell;
      var rx2 = opts.ruler.x2 * cell;
      var ry2 = opts.ruler.y2 * cell;
      var dxCells = Math.abs(opts.ruler.x2 - opts.ruler.x1);
      var dyCells = Math.abs(opts.ruler.y2 - opts.ruler.y1);
      var distCells = Math.round(Math.max(dxCells, dyCells) * 10) / 10; // métrica grade D&D
      var distMeters = Math.round(distCells * 1.5 * 10) / 10;
      var distFeet = Math.round(distCells * 5);

      ctx.save();
      ctx.strokeStyle = '#FFD166';
      ctx.lineWidth = 2.5;
      ctx.setLineDash([6, 4]);
      ctx.beginPath();
      ctx.moveTo(rx1, ry1);
      ctx.lineTo(rx2, ry2);
      ctx.stroke();
      ctx.restore();

      var rText = distCells + ' quad. (' + distMeters + ' m / ' + distFeet + ' pés)';
      ctx.font = 'bold 12px sans-serif';
      var rW = ctx.measureText(rText).width + 12;
      var rMx = utils.clampNum((rx1 + rx2) * 0.5 - rW * 0.5, 4, logicalW - rW - 4);
      var rMy = utils.clampNum((ry1 + ry2) * 0.5 - 12, 4, logicalH - 26);
      ctx.fillStyle = 'rgba(20, 18, 16, 0.9)';
      ctx.fillRect(rMx, rMy, rW, 22);
      ctx.strokeStyle = '#FFD166';
      ctx.lineWidth = 1;
      ctx.strokeRect(rMx, rMy, rW, 22);
      ctx.fillStyle = '#FFD166';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(rText, rMx + rW * 0.5, rMy + 11);
    }

    // 7. Pings de localização ativos
    var pings = opts.pings || [];
    var now = Date.now();
    for (var pi = 0; pi < pings.length; pi++) {
      var pg = pings[pi];
      var age = now - pg.ts;
      if (age < 0 || age > 3500) continue;
      var prog = (age % 1100) / 1100;
      var alpha = Math.max(0, 1 - age / 3500);
      var px = pg.x * cell;
      var py = pg.y * cell;
      var ringR = cell * (0.3 + prog * 1.25);

      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.strokeStyle = pg.color || '#FF5A5F';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(px, py, ringR, 0, Math.PI * 2);
      ctx.stroke();

      ctx.fillStyle = pg.color || '#FF5A5F';
      ctx.beginPath();
      ctx.arc(px, py, 5, 0, Math.PI * 2);
      ctx.fill();

      if (pg.author) {
        var pLabel = String(pg.author).slice(0, 16);
        ctx.font = 'bold 11px sans-serif';
        var pw = ctx.measureText(pLabel).width + 10;
        ctx.fillStyle = 'rgba(20, 18, 16, 0.88)';
        ctx.fillRect(px - pw * 0.5, py - 24, pw, 18);
        ctx.fillStyle = '#FFFFFF';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(pLabel, px, py - 15);
      }
      ctx.restore();
    }

    ctx.restore();

    return {
      cellSize: cell,
      cols: cols,
      rows: rows,
      width: logicalW,
      height: logicalH
    };
  }

  DND.mapEngine = {
    compressImageFile: compressImageFile,
    renderMap: renderMap
  };
})(typeof window !== 'undefined' ? window : global);
