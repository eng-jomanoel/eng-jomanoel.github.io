/* ==========================================================================
   Biblioteca de Mapas Táticos Prontos & Importação/Exportação de Cenas (5.5e)
   100% compatível com Safari 12.1 / iOS 12 e Node para testes
   ========================================================================== */
(function (root) {
  'use strict';

  var DND = root.DND = root.DND || {};
  var utils = DND.utils;
  var stateMod = DND.state;

  var VALID_THEMES = {
    dungeon: true,
    forest: true,
    tavern: true,
    grid: true
  };

  var VALID_PROP_KINDS = {
    door_closed: true,
    door_locked: true,
    door_open: true,
    chest: true,
    fire: true,
    stairs: true,
    trap: true
  };

  var THEME_LABELS = {
    dungeon: 'Masmorra',
    forest: 'Floresta',
    tavern: 'Taverna',
    grid: 'Grade Tática'
  };

  var THEME_BADGE_CLASS = {
    dungeon: 'badge-arcane',
    forest: 'badge-heal',
    tavern: 'badge-gold',
    grid: ''
  };

  function buildFogRect(x1, y1, x2, y2) {
    var cells = [];
    for (var x = x1; x <= x2; x++) {
      for (var y = y1; y <= y2; y++) {
        cells.push(x + ',' + y);
      }
    }
    return cells;
  }

  var MAP_PRESETS = [
    {
      id: 'emboscada_estrada',
      name: 'Emboscada na Estrada',
      theme: 'forest',
      cols: 20,
      rows: 12,
      seed: 1042,
      description: 'Trilha estreita cercada por mata densa, fogueira de acampamento, carroça abandonada e armadilhas ocultas.',
      props: [
        { kind: 'fire', x: 10, y: 6, visibleToPlayers: true },
        { kind: 'chest', x: 7, y: 5, visibleToPlayers: true },
        { kind: 'chest', x: 16, y: 2, visibleToPlayers: false },
        { kind: 'trap', x: 5, y: 6, visibleToPlayers: false },
        { kind: 'trap', x: 12, y: 7, visibleToPlayers: false }
      ],
      strokes: [
        {
          color: '#8A5A2B',
          width: 4,
          points: [
            { x: 6.2, y: 4.3 },
            { x: 8.2, y: 4.3 },
            { x: 8.2, y: 5.7 },
            { x: 6.2, y: 5.7 },
            { x: 6.2, y: 4.3 }
          ]
        },
        {
          color: '#6B533B',
          width: 5,
          points: [
            { x: 11.2, y: 4.6 },
            { x: 11.4, y: 7.4 }
          ]
        }
      ],
      fogCells: [],
      tokens: [
        { name: 'Capitão Bandido', type: 'npc', x: 14, y: 5, size: 1, color: '#C2413B', auraMeters: 0, visibleToPlayers: true },
        { name: 'Bandido Arqueiro 1', type: 'npc', x: 13, y: 2, size: 1, color: '#D48834', auraMeters: 0, visibleToPlayers: false },
        { name: 'Bandido Arqueiro 2', type: 'npc', x: 13, y: 9, size: 1, color: '#D48834', auraMeters: 0, visibleToPlayers: false },
        { name: 'Salteador 1', type: 'npc', x: 9, y: 4, size: 1, color: '#A63A33', auraMeters: 0, visibleToPlayers: true },
        { name: 'Salteador 2', type: 'npc', x: 9, y: 8, size: 1, color: '#A63A33', auraMeters: 0, visibleToPlayers: true }
      ]
    },
    {
      id: 'taverna_javali_dourado',
      name: 'Taverna do Javali Dourado',
      theme: 'tavern',
      cols: 18,
      rows: 12,
      seed: 2077,
      description: 'Salão principal de estalagem com balcão, lareira acesa, portas de serviço, escada para o sótão e baú do taverneiro.',
      props: [
        { kind: 'door_closed', x: 9, y: 11, visibleToPlayers: true },
        { kind: 'door_closed', x: 1, y: 4, visibleToPlayers: true },
        { kind: 'door_locked', x: 16, y: 9, visibleToPlayers: true },
        { kind: 'fire', x: 16, y: 1, visibleToPlayers: true },
        { kind: 'stairs', x: 15, y: 10, visibleToPlayers: true },
        { kind: 'chest', x: 2, y: 1, visibleToPlayers: false }
      ],
      strokes: [
        {
          color: '#2D1C10',
          width: 4,
          points: [
            { x: 13.5, y: 8.5 },
            { x: 17.5, y: 8.5 }
          ]
        }
      ],
      fogCells: [],
      tokens: [
        { name: 'Taverneiro Barnabé', type: 'npc', x: 3, y: 1, size: 1, color: '#C89B3C', auraMeters: 0, visibleToPlayers: true },
        { name: 'Capanga de Taverna', type: 'npc', x: 11, y: 6, size: 1, color: '#C2413B', auraMeters: 0, visibleToPlayers: true }
      ]
    },
    {
      id: 'cripta_dos_ossos',
      name: 'Cripta dos Ossos',
      theme: 'dungeon',
      cols: 20,
      rows: 14,
      seed: 3318,
      description: 'Catacumbas seladas por portas trancadas, armadilhas escondidas, tesouro ancestral, câmara sob névoa e patrulha esqueleto.',
      props: [
        { kind: 'stairs', x: 2, y: 7, visibleToPlayers: true },
        { kind: 'door_locked', x: 8, y: 6, visibleToPlayers: true },
        { kind: 'door_locked', x: 14, y: 7, visibleToPlayers: true },
        { kind: 'trap', x: 6, y: 6, visibleToPlayers: false },
        { kind: 'trap', x: 11, y: 4, visibleToPlayers: false },
        { kind: 'trap', x: 16, y: 9, visibleToPlayers: false },
        { kind: 'chest', x: 18, y: 7, visibleToPlayers: true },
        { kind: 'fire', x: 4, y: 3, visibleToPlayers: true },
        { kind: 'fire', x: 15, y: 3, visibleToPlayers: true }
      ],
      strokes: [
        {
          color: '#18171C',
          width: 6,
          points: [
            { x: 14.5, y: 1.0 },
            { x: 14.5, y: 6.2 }
          ]
        },
        {
          color: '#18171C',
          width: 6,
          points: [
            { x: 14.5, y: 8.0 },
            { x: 14.5, y: 13.0 }
          ]
        }
      ],
      fogCells: buildFogRect(15, 2, 18, 11),
      tokens: [
        { name: 'Esqueleto Guerreiro 1', type: 'npc', x: 10, y: 5, size: 1, color: '#8E8A84', auraMeters: 0, visibleToPlayers: true },
        { name: 'Esqueleto Guerreiro 2', type: 'npc', x: 10, y: 8, size: 1, color: '#8E8A84', auraMeters: 0, visibleToPlayers: true },
        { name: 'Esqueleto Arqueiro', type: 'npc', x: 15, y: 4, size: 1, color: '#A39E93', auraMeters: 0, visibleToPlayers: true },
        { name: 'Lorde Esqueleto', type: 'npc', x: 17, y: 7, size: 1, color: '#8E5AD7', auraMeters: 3, visibleToPlayers: true }
      ]
    },
    {
      id: 'santuario_subterraneo',
      name: 'Santuário Subterrâneo',
      theme: 'dungeon',
      cols: 18,
      rows: 12,
      seed: 4509,
      description: 'Templo oculto iluminado por quatro braseiros rituais, porta trancada para o relicário e círculo de cultistas.',
      props: [
        { kind: 'stairs', x: 2, y: 6, visibleToPlayers: true },
        { kind: 'fire', x: 5, y: 3, visibleToPlayers: true },
        { kind: 'fire', x: 5, y: 8, visibleToPlayers: true },
        { kind: 'fire', x: 13, y: 3, visibleToPlayers: true },
        { kind: 'fire', x: 13, y: 8, visibleToPlayers: true },
        { kind: 'door_locked', x: 9, y: 6, visibleToPlayers: true },
        { kind: 'chest', x: 15, y: 6, visibleToPlayers: true }
      ],
      strokes: [
        {
          color: '#C2413B',
          width: 3,
          points: [
            { x: 12.0, y: 5.0 },
            { x: 14.5, y: 5.0 },
            { x: 14.5, y: 7.5 },
            { x: 12.0, y: 7.5 },
            { x: 12.0, y: 5.0 }
          ]
        }
      ],
      fogCells: [],
      tokens: [
        { name: 'Fanático do Culto', type: 'npc', x: 13, y: 6, size: 1, color: '#8E5AD7', auraMeters: 3, visibleToPlayers: true },
        { name: 'Cultista Acólito 1', type: 'npc', x: 11, y: 4, size: 1, color: '#9C3B35', auraMeters: 0, visibleToPlayers: true },
        { name: 'Cultista Acólito 2', type: 'npc', x: 11, y: 8, size: 1, color: '#9C3B35', auraMeters: 0, visibleToPlayers: true },
        { name: 'Guarda do Altar', type: 'npc', x: 7, y: 6, size: 1, color: '#C2413B', auraMeters: 0, visibleToPlayers: true }
      ]
    },
    {
      id: 'acampamento_bandido',
      name: 'Acampamento Bandido',
      theme: 'forest',
      cols: 22,
      rows: 14,
      seed: 5891,
      description: 'Clareira cercada por paliçadas improvisadas, fogueira central, baús saqueados, batedores em vigília e retaguarda coberta por névoa.',
      props: [
        { kind: 'fire', x: 11, y: 7, visibleToPlayers: true },
        { kind: 'chest', x: 13, y: 5, visibleToPlayers: true },
        { kind: 'chest', x: 18, y: 9, visibleToPlayers: false },
        { kind: 'trap', x: 7, y: 7, visibleToPlayers: false }
      ],
      strokes: [
        {
          color: '#8A5A2B',
          width: 5,
          points: [
            { x: 8.5, y: 2.5 },
            { x: 15.5, y: 2.5 },
            { x: 15.5, y: 5.5 }
          ]
        },
        {
          color: '#8A5A2B',
          width: 5,
          points: [
            { x: 8.5, y: 11.5 },
            { x: 15.5, y: 11.5 },
            { x: 15.5, y: 8.5 }
          ]
        }
      ],
      fogCells: buildFogRect(16, 2, 20, 11),
      tokens: [
        { name: 'Batedor Bandido 1', type: 'npc', x: 6, y: 4, size: 1, color: '#3E8E63', auraMeters: 0, visibleToPlayers: true },
        { name: 'Batedor Bandido 2', type: 'npc', x: 6, y: 10, size: 1, color: '#3E8E63', auraMeters: 0, visibleToPlayers: true },
        { name: 'Líder Salteador', type: 'npc', x: 12, y: 6, size: 1, color: '#C2413B', auraMeters: 0, visibleToPlayers: true },
        { name: 'Vigia da Paliçada', type: 'npc', x: 17, y: 7, size: 1, color: '#D48834', auraMeters: 0, visibleToPlayers: true }
      ]
    },
    {
      id: 'ponte_do_abismo',
      name: 'Ponte do Abismo',
      theme: 'grid',
      cols: 20,
      rows: 10,
      seed: 6402,
      description: 'Passagem estreita suspensa sobre um abismo traçado no mapa, guarnecida por portões, armadilhas e sentinelas de pedra.',
      props: [
        { kind: 'door_closed', x: 2, y: 5, visibleToPlayers: true },
        { kind: 'door_locked', x: 17, y: 5, visibleToPlayers: true },
        { kind: 'trap', x: 8, y: 4, visibleToPlayers: false },
        { kind: 'trap', x: 12, y: 5, visibleToPlayers: false },
        { kind: 'fire', x: 3, y: 3, visibleToPlayers: true },
        { kind: 'fire', x: 3, y: 7, visibleToPlayers: true },
        { kind: 'fire', x: 16, y: 3, visibleToPlayers: true },
        { kind: 'fire', x: 16, y: 7, visibleToPlayers: true }
      ],
      strokes: [
        {
          color: '#111116',
          width: 14,
          points: [
            { x: 4.5, y: 1.5 },
            { x: 15.5, y: 1.5 }
          ]
        },
        {
          color: '#111116',
          width: 14,
          points: [
            { x: 4.5, y: 8.5 },
            { x: 15.5, y: 8.5 }
          ]
        },
        {
          color: '#7A766E',
          width: 4,
          points: [
            { x: 4.0, y: 3.2 },
            { x: 16.0, y: 3.2 }
          ]
        },
        {
          color: '#7A766E',
          width: 4,
          points: [
            { x: 4.0, y: 6.8 },
            { x: 16.0, y: 6.8 }
          ]
        },
        {
          color: '#3A3D45',
          width: 3,
          points: [
            { x: 4.0, y: 0.2 },
            { x: 4.0, y: 3.2 }
          ]
        },
        {
          color: '#3A3D45',
          width: 3,
          points: [
            { x: 4.0, y: 6.8 },
            { x: 4.0, y: 9.8 }
          ]
        },
        {
          color: '#3A3D45',
          width: 3,
          points: [
            { x: 16.0, y: 0.2 },
            { x: 16.0, y: 3.2 }
          ]
        },
        {
          color: '#3A3D45',
          width: 3,
          points: [
            { x: 16.0, y: 6.8 },
            { x: 16.0, y: 9.8 }
          ]
        }
      ],
      fogCells: [],
      tokens: [
        { name: 'Golem Guardião', type: 'npc', x: 13, y: 4, size: 2, color: '#4B9CE2', auraMeters: 3, visibleToPlayers: true },
        { name: 'Sentinela da Ponte 1', type: 'npc', x: 10, y: 4, size: 1, color: '#C2413B', auraMeters: 0, visibleToPlayers: true },
        { name: 'Sentinela da Ponte 2', type: 'npc', x: 10, y: 5, size: 1, color: '#C2413B', auraMeters: 0, visibleToPlayers: true }
      ]
    }
  ];

  var uiState = {
    isOpen: false,
    includeNpcs: true
  };

  var eventsBound = false;

  function isDmRole() {
    return Boolean(stateMod && stateMod.data && stateMod.data.settings && stateMod.data.settings.role === 'dm');
  }

  function getPresetById(presetId) {
    for (var i = 0; i < MAP_PRESETS.length; i++) {
      if (MAP_PRESETS[i].id === presetId) {
        return MAP_PRESETS[i];
      }
    }
    return null;
  }

  function cloneAndNormalizeStrokes(rawStrokes, cols, rows) {
    var out = [];
    if (!Array.isArray(rawStrokes)) return out;
    for (var i = 0; i < rawStrokes.length; i++) {
      var st = rawStrokes[i];
      if (!st || !Array.isArray(st.points) || st.points.length === 0) continue;
      var pts = [];
      for (var p = 0; p < st.points.length; p++) {
        var pt = st.points[p];
        if (!pt || typeof pt !== 'object') continue;
        var px = parseFloat(pt.x);
        var py = parseFloat(pt.y);
        if (isNaN(px) || isNaN(py)) continue;
        pts.push({
          x: utils.clampNum(px, 0, cols),
          y: utils.clampNum(py, 0, rows)
        });
      }
      if (pts.length > 0) {
        out.push({
          id: utils.uid('strk'),
          color: typeof st.color === 'string' && st.color ? st.color : '#E05246',
          width: utils.clampNum(utils.toInt(st.width, 3), 1, 24),
          points: pts
        });
      }
    }
    return out;
  }

  function cloneAndNormalizeFogCells(rawFog, cols, rows) {
    var out = [];
    var seen = {};
    if (!Array.isArray(rawFog)) return out;
    for (var i = 0; i < rawFog.length; i++) {
      var parts = String(rawFog[i] || '').split(',');
      if (parts.length !== 2) continue;
      var c = utils.toInt(parts[0], -1);
      var r = utils.toInt(parts[1], -1);
      if (c >= 0 && c < cols && r >= 0 && r < rows) {
        var key = c + ',' + r;
        if (!seen[key]) {
          seen[key] = true;
          out.push(key);
        }
      }
    }
    return out;
  }

  function cloneAndNormalizeAoeTemplates(rawAoes, cols, rows) {
    var out = [];
    if (!Array.isArray(rawAoes)) return out;
    for (var i = 0; i < rawAoes.length; i++) {
      var a = rawAoes[i];
      if (!a || typeof a !== 'object') continue;
      var ax = parseFloat(a.x);
      var ay = parseFloat(a.y);
      if (isNaN(ax) || isNaN(ay)) continue;
      var dx = a.dx !== undefined ? parseFloat(a.dx) : ax + 1;
      var dy = a.dy !== undefined ? parseFloat(a.dy) : ay;
      out.push({
        id: utils.uid('aoe'),
        shape: (a.shape === 'circle' || a.shape === 'cone' || a.shape === 'line' || a.shape === 'square') ? a.shape : 'circle',
        sizeMeters: utils.clampNum(utils.toInt(a.sizeMeters, 6), 1, 60),
        x: utils.clampNum(ax, 0, cols),
        y: utils.clampNum(ay, 0, rows),
        dx: isNaN(dx) ? ax + 1 : utils.clampNum(dx, 0, cols),
        dy: isNaN(dy) ? ay : utils.clampNum(dy, 0, rows),
        color: typeof a.color === 'string' && a.color ? a.color : '#FF7A2F'
      });
    }
    return out;
  }

  function instantiatePresetScene(presetId, includeNpcs) {
    var preset = getPresetById(presetId);
    if (!preset) return null;

    var withNpcs = includeNpcs !== false;
    var cols = utils.clampNum(utils.toInt(preset.cols, 18), 8, 36);
    var rows = utils.clampNum(utils.toInt(preset.rows, 12), 6, 26);

    var freshProps = [];
    var i;
    if (Array.isArray(preset.props)) {
      for (i = 0; i < preset.props.length; i++) {
        var pr = preset.props[i];
        freshProps.push({
          id: utils.uid('prop'),
          kind: VALID_PROP_KINDS[pr.kind] ? pr.kind : 'door_closed',
          x: utils.clampNum(utils.toInt(pr.x, 0), 0, cols - 1),
          y: utils.clampNum(utils.toInt(pr.y, 0), 0, rows - 1),
          visibleToPlayers: pr.visibleToPlayers !== false
        });
      }
    }

    var freshTokens = [];
    if (Array.isArray(preset.tokens)) {
      for (i = 0; i < preset.tokens.length; i++) {
        var tok = preset.tokens[i];
        var tokType = tok.type === 'pc' ? 'pc' : 'npc';
        if (!withNpcs && tokType === 'npc') continue;
        freshTokens.push({
          id: utils.uid('tok'),
          name: tok.name || 'Token',
          charId: tok.charId || '',
          type: tokType,
          x: utils.clampNum(utils.toInt(tok.x, 1), 0, cols - 1),
          y: utils.clampNum(utils.toInt(tok.y, 1), 0, rows - 1),
          size: utils.clampNum(utils.toInt(tok.size, 1), 1, 3),
          color: tok.color || '#C89B3C',
          avatar: tok.avatar || '',
          auraMeters: Math.max(0, utils.toInt(tok.auraMeters, 0)),
          visibleToPlayers: tok.visibleToPlayers !== false
        });
      }
    }

    return stateMod.createDefaultMap({
      id: utils.uid('scene'),
      name: preset.name,
      cols: cols,
      rows: rows,
      theme: VALID_THEMES[preset.theme] ? preset.theme : 'dungeon',
      seed: preset.seed,
      bgUrl: '',
      allowPlayerDraw: true,
      tokens: freshTokens,
      aoeTemplates: [],
      props: freshProps,
      strokes: cloneAndNormalizeStrokes(preset.strokes, cols, rows),
      fogCells: cloneAndNormalizeFogCells(preset.fogCells, cols, rows)
    });
  }

  function exportSceneJson(sceneObj) {
    if (!sceneObj || typeof sceneObj !== 'object' || Array.isArray(sceneObj)) {
      throw new Error('Cena inválida para exportação.');
    }
    var normalized = stateMod.createDefaultMap(utils.deepClone(sceneObj));
    var payload = {
      type: 'dnd55_map_scene',
      version: 1,
      exportedAt: new Date().toISOString(),
      scene: normalized
    };
    return JSON.stringify(payload, null, 2);
  }

  function importSceneJson(jsonStr) {
    if (typeof jsonStr !== 'string' || !jsonStr.trim()) {
      throw new Error('Arquivo JSON de cena vazio ou inválido.');
    }
    var parsed;
    try {
      parsed = JSON.parse(jsonStr);
    } catch (e) {
      throw new Error('Falha ao ler JSON da cena: formato inválido.');
    }
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      throw new Error('Estrutura de JSON de cena inválida.');
    }

    var raw;
    if (parsed.type === 'dnd55_map_scene') {
      if (!parsed.scene || typeof parsed.scene !== 'object' || Array.isArray(parsed.scene)) {
        throw new Error('Envelope de cena sem objeto "scene" válido.');
      }
      raw = parsed.scene;
    } else if (parsed.scene && typeof parsed.scene === 'object' && !Array.isArray(parsed.scene)) {
      raw = parsed.scene;
    } else {
      raw = parsed;
    }

    var hasSceneShape = (
      typeof raw.name === 'string' && raw.name.trim().length > 0 && (
        typeof raw.theme === 'string' ||
        raw.cols !== undefined ||
        raw.rows !== undefined ||
        Array.isArray(raw.tokens) ||
        Array.isArray(raw.props) ||
        Array.isArray(raw.strokes) ||
        Array.isArray(raw.fogCells)
      )
    );
    if (!hasSceneShape) {
      throw new Error('O JSON não corresponde a uma cena de mapa tático válida.');
    }

    var cols = utils.clampNum(utils.toInt(raw.cols, 18), 8, 36);
    var rows = utils.clampNum(utils.toInt(raw.rows, 12), 6, 26);
    var theme = VALID_THEMES[raw.theme] ? raw.theme : 'dungeon';

    var freshProps = [];
    var i;
    if (Array.isArray(raw.props)) {
      for (i = 0; i < raw.props.length; i++) {
        var pr = raw.props[i];
        if (!pr || typeof pr !== 'object') continue;
        freshProps.push({
          id: utils.uid('prop'),
          kind: VALID_PROP_KINDS[pr.kind] ? pr.kind : 'door_closed',
          x: utils.clampNum(utils.toInt(pr.x, 0), 0, cols - 1),
          y: utils.clampNum(utils.toInt(pr.y, 0), 0, rows - 1),
          visibleToPlayers: pr.visibleToPlayers !== false
        });
      }
    }

    var freshTokens = [];
    if (Array.isArray(raw.tokens)) {
      for (i = 0; i < raw.tokens.length; i++) {
        var tok = raw.tokens[i];
        if (!tok || typeof tok !== 'object') continue;
        freshTokens.push({
          id: utils.uid('tok'),
          name: String(tok.name || 'Token').trim() || 'Token',
          charId: typeof tok.charId === 'string' ? tok.charId : '',
          type: tok.type === 'pc' ? 'pc' : 'npc',
          x: utils.clampNum(utils.toInt(tok.x, 1), 0, cols - 1),
          y: utils.clampNum(utils.toInt(tok.y, 1), 0, rows - 1),
          size: utils.clampNum(utils.toInt(tok.size, 1), 1, 3),
          color: typeof tok.color === 'string' && tok.color ? tok.color : '#C89B3C',
          avatar: typeof tok.avatar === 'string' ? tok.avatar : '',
          auraMeters: Math.max(0, utils.toInt(tok.auraMeters, 0)),
          visibleToPlayers: tok.visibleToPlayers !== false
        });
      }
    }

    return stateMod.createDefaultMap({
      id: utils.uid('scene'),
      name: String(raw.name).trim(),
      cols: cols,
      rows: rows,
      theme: theme,
      seed: raw.seed !== undefined ? utils.toInt(raw.seed, 4219) : 4219,
      bgUrl: typeof raw.bgUrl === 'string' ? raw.bgUrl : '',
      allowPlayerDraw: raw.allowPlayerDraw !== false,
      tokens: freshTokens,
      aoeTemplates: cloneAndNormalizeAoeTemplates(raw.aoeTemplates, cols, rows),
      props: freshProps,
      strokes: cloneAndNormalizeStrokes(raw.strokes, cols, rows),
      fogCells: cloneAndNormalizeFogCells(raw.fogCells, cols, rows)
    });
  }

  function loadPresetAsNewScene(presetId) {
    if (!isDmRole()) return null;
    var sceneData = instantiatePresetScene(presetId, uiState.includeNpcs);
    if (!sceneData) return null;
    var created = stateMod.createScene(sceneData);
    stateMod.data.settings.activeTab = 'map';
    stateMod.save();
    if (DND.sync && typeof DND.sync.publishMapFull === 'function') {
      DND.sync.publishMapFull();
    }
    close();
    stateMod.emit('change', { source: 'map_preset_load', sceneId: created.id });
    utils.showToast('Mapa carregado: ' + created.name + '!');
    return created;
  }

  function handleExportActiveScene() {
    if (!isDmRole()) return false;
    var activeScene = stateMod.getActiveScene();
    if (!activeScene) return false;
    var jsonStr = exportSceneJson(activeScene);
    if (typeof document === 'undefined' || typeof Blob === 'undefined' || typeof URL === 'undefined' || !URL.createObjectURL) {
      utils.showToast('Download de arquivo JSON não suportado neste navegador.');
      return false;
    }
    var blob = new Blob([jsonStr], { type: 'application/json' });
    var url = URL.createObjectURL(blob);
    var link = document.createElement('a');
    link.href = url;
    var slug = String(activeScene.name || 'cena').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
    link.download = 'cena-' + (slug || 'mapa') + '.json';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    setTimeout(function () {
      URL.revokeObjectURL(url);
    }, 1000);
    utils.showToast('Cena exportada: ' + activeScene.name);
    return true;
  }

  function handleImportSceneText(jsonStr) {
    if (!isDmRole()) return null;
    var normalized = importSceneJson(jsonStr);
    var created = stateMod.createScene(normalized);
    stateMod.data.settings.activeTab = 'map';
    stateMod.save();
    if (DND.sync && typeof DND.sync.publishMapFull === 'function') {
      DND.sync.publishMapFull();
    }
    close();
    stateMod.emit('change', { source: 'map_scene_import', sceneId: created.id });
    utils.showToast('Cena importada: ' + created.name + '!');
    return created;
  }

  function open() {
    uiState.isOpen = true;
    render();
  }

  function close() {
    uiState.isOpen = false;
    render();
  }

  function renderPresetCard(preset, isDm) {
    var themeLabel = THEME_LABELS[preset.theme] || preset.theme;
    var themeBadgeCls = THEME_BADGE_CLASS[preset.theme] ? ('badge ' + THEME_BADGE_CLASS[preset.theme]) : 'badge';
    var propsCount = Array.isArray(preset.props) ? preset.props.length : 0;
    var npcCount = Array.isArray(preset.tokens) ? preset.tokens.length : 0;
    var hasFog = Array.isArray(preset.fogCells) && preset.fogCells.length > 0;

    return '' +
      '<div class="entry-card">' +
        '<div class="row-between" style="flex-wrap:wrap; margin-bottom:6px;">' +
          '<strong>' + utils.escapeHtml(preset.name) + '</strong>' +
          '<span class="' + themeBadgeCls + '">' + utils.escapeHtml(themeLabel) + '</span>' +
        '</div>' +
        '<p class="muted" style="font-size:12px; margin:0 0 8px 0; line-height:1.4;">' +
          utils.escapeHtml(preset.description) +
        '</p>' +
        '<div class="row-wrap" style="margin-bottom:10px;">' +
          '<span class="badge">' + utils.escapeHtml(preset.cols + 'x' + preset.rows) + '</span>' +
          '<span class="badge">' + propsCount + ' objetos</span>' +
          '<span class="badge badge-danger">' + npcCount + ' NPCs</span>' +
          (hasFog ? '<span class="badge">N\u00e9voa</span>' : '') +
        '</div>' +
        (isDm
          ? '<button type="button" class="btn btn-sm btn-primary" style="width:100%;" data-mp-load="' + utils.escapeHtml(preset.id) + '">&#128506; Carregar como Nova Cena</button>'
          : '<span class="muted" style="font-size:12px;">Dispon\u00edvel apenas para o Mestre (DM).</span>') +
      '</div>';
  }

  function render() {
    if (typeof document === 'undefined') return;
    var rootEl = document.getElementById('extra-modal-root');
    if (!rootEl) return;

    if (!uiState.isOpen) {
      if (rootEl.getAttribute('data-owner') === 'mappresets') {
        rootEl.innerHTML = '';
        rootEl.setAttribute('data-owner', '');
      }
      return;
    }

    rootEl.setAttribute('data-owner', 'mappresets');
    var isDm = isDmRole();
    var activeScene = stateMod && typeof stateMod.getActiveScene === 'function' ? stateMod.getActiveScene() : null;

    var cardsHtml = '';
    for (var i = 0; i < MAP_PRESETS.length; i++) {
      cardsHtml += renderPresetCard(MAP_PRESETS[i], isDm);
    }

    var bodyHtml = '';
    if (!isDm) {
      bodyHtml += '' +
        '<div class="card" style="background-color:var(--bg-elevated); margin-bottom:12px;">' +
          '<p class="muted" style="margin:0; font-size:13px;">' +
            'Modo somente leitura (Jogador): apenas o <strong>Mestre (DM)</strong> pode carregar mapas prontos ou importar/exportar cenas t\u00e1ticas.' +
          '</p>' +
        '</div>';
    } else {
      bodyHtml += '' +
        '<div class="row-between" style="flex-wrap:wrap; margin-bottom:10px;">' +
          '<label style="display:inline-flex; align-items:center; cursor:pointer; font-size:13px;">' +
            '<input id="mp-include-npcs" type="checkbox"' + (uiState.includeNpcs ? ' checked' : '') + ' style="width:auto; margin-right:8px;">' +
            '<span>Incluir tokens de inimigos</span>' +
          '</label>' +
          '<span class="muted" style="font-size:12px;">6 mapas t\u00e1ticos prontos (1 toque)</span>' +
        '</div>';
    }

    bodyHtml += '<div class="grid-2" style="margin-bottom:12px;">' + cardsHtml + '</div>';

    if (isDm) {
      var activeInfo = activeScene
        ? (utils.escapeHtml(activeScene.name) + ' (' + utils.escapeHtml(activeScene.cols + 'x' + activeScene.rows) + ')')
        : 'Cena Atual';
      bodyHtml += '' +
        '<div class="card" style="background-color:var(--bg-elevated); margin-bottom:0;">' +
          '<div class="row-between" style="flex-wrap:wrap; margin-bottom:8px;">' +
            '<strong>Compartilhar / Reutilizar Cena (.json)</strong>' +
            '<span class="muted" style="font-size:12px;">Ativa: ' + activeInfo + '</span>' +
          '</div>' +
          '<div class="row-wrap">' +
            '<button type="button" class="btn btn-sm btn-ghost" data-mp-export="1">&#128229; Exportar Cena Atual (.json)</button>' +
            '<button type="button" class="btn btn-sm btn-ghost" data-mp-trigger-import="1">&#128228; Importar Cena (.json)</button>' +
            '<input id="mp-import-scene-file" type="file" accept=".json,application/json" style="display:none;">' +
          '</div>' +
        '</div>';
    }

    rootEl.innerHTML = '' +
      '<div class="modal-backdrop" id="extra-modal-backdrop">' +
        '<div class="modal-box modal-box-wide" role="dialog" aria-modal="true" aria-label="Mapas Prontos">' +
          '<div class="modal-header">' +
            '<h3 class="card-title">&#128506; Mapas Prontos</h3>' +
            '<button type="button" class="btn btn-xs btn-ghost" data-mp-close="1">&#10005;</button>' +
          '</div>' +
          bodyHtml +
        '</div>' +
      '</div>';
  }

  function bindEvents() {
    if (typeof document === 'undefined' || eventsBound) return;
    var rootEl = document.getElementById('extra-modal-root');
    if (!rootEl) return;
    eventsBound = true;

    rootEl.addEventListener('click', function (ev) {
      if (rootEl.getAttribute('data-owner') !== 'mappresets') return;

      if (ev.target && ev.target.id === 'extra-modal-backdrop') {
        close();
        return;
      }

      var t = ev.target;
      while (t && t !== rootEl && t.tagName !== 'BUTTON') {
        t = t.parentNode;
      }
      if (!t || t.tagName !== 'BUTTON') return;

      if (t.getAttribute('data-mp-close')) {
        close();
        return;
      }

      var loadId = t.getAttribute('data-mp-load');
      if (loadId) {
        loadPresetAsNewScene(loadId);
        return;
      }

      if (t.getAttribute('data-mp-export')) {
        try {
          handleExportActiveScene();
        } catch (err) {
          utils.showToast('Erro ao exportar cena: ' + err.message);
        }
        return;
      }

      if (t.getAttribute('data-mp-trigger-import')) {
        if (!isDmRole()) return;
        var fileInp = document.getElementById('mp-import-scene-file');
        if (fileInp) fileInp.click();
      }
    });

    rootEl.addEventListener('change', function (ev) {
      if (rootEl.getAttribute('data-owner') !== 'mappresets') return;
      var el = ev.target;
      if (!el) return;

      if (el.id === 'mp-include-npcs') {
        uiState.includeNpcs = Boolean(el.checked);
        return;
      }

      if (el.id === 'mp-import-scene-file' && el.files && el.files[0]) {
        if (!isDmRole()) {
          el.value = '';
          return;
        }
        var reader = new FileReader();
        reader.onload = function (loadEv) {
          try {
            handleImportSceneText(loadEv.target.result);
          } catch (err) {
            utils.showToast('Erro ao importar cena: ' + err.message);
          }
        };
        reader.onerror = function () {
          utils.showToast('Falha ao ler arquivo JSON da cena.');
        };
        reader.readAsText(el.files[0]);
        el.value = '';
      }
    });

    document.addEventListener('keydown', function (ev) {
      if (!uiState.isOpen) return;
      if (rootEl.getAttribute('data-owner') !== 'mappresets') return;
      if (ev.key === 'Escape' || ev.keyCode === 27) {
        close();
      }
    });
  }

  DND.uiMapPresets = {
    open: open,
    close: close,
    bindEvents: bindEvents,
    MAP_PRESETS: MAP_PRESETS,
    instantiatePresetScene: instantiatePresetScene,
    exportSceneJson: exportSceneJson,
    importSceneJson: importSceneJson
  };
})(typeof window !== 'undefined' ? window : global);
