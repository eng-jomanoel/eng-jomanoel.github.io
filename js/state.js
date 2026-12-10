/* ==========================================================================
   Modelo de Estado D&D 5.5e (2024) + Custom/Homebrew, Persistência & Eventos
   ========================================================================== */
(function (root) {
  'use strict';

  var DND = root.DND = root.DND || {};
  var utils = DND.utils;

  var STORAGE_KEY = 'dnd55_mesa_state_v1';
  var DM_NOTES_KEY = 'dnd55_mesa_dm_notes_v1';

  var ABILITIES = [
    { key: 'for', label: 'FOR', full: 'Força' },
    { key: 'des', label: 'DES', full: 'Destreza' },
    { key: 'con', label: 'CON', full: 'Constituição' },
    { key: 'int', label: 'INT', full: 'Inteligência' },
    { key: 'sab', label: 'SAB', full: 'Sabedoria' },
    { key: 'car', label: 'CAR', full: 'Carisma' }
  ];

  var SKILLS = [
    { key: 'acrobacia', label: 'Acrobacia', ab: 'des' },
    { key: 'arcanismo', label: 'Arcanismo', ab: 'int' },
    { key: 'atletismo', label: 'Atletismo', ab: 'for' },
    { key: 'atuacao', label: 'Atuação', ab: 'car' },
    { key: 'enganacao', label: 'Enganação', ab: 'car' },
    { key: 'furtividade', label: 'Furtividade', ab: 'des' },
    { key: 'historia', label: 'História', ab: 'int' },
    { key: 'intimidacao', label: 'Intimidação', ab: 'car' },
    { key: 'intuicao', label: 'Intuição', ab: 'sab' },
    { key: 'investigacao', label: 'Investigação', ab: 'int' },
    { key: 'lidar_animais', label: 'Lidar com Animais', ab: 'sab' },
    { key: 'medicina', label: 'Medicina', ab: 'sab' },
    { key: 'natureza', label: 'Natureza', ab: 'int' },
    { key: 'percepcao', label: 'Percepção', ab: 'sab' },
    { key: 'persuasao', label: 'Persuasão', ab: 'car' },
    { key: 'prestidigitacao', label: 'Prestidigitação', ab: 'des' },
    { key: 'religiao', label: 'Religião', ab: 'int' },
    { key: 'sobrevivencia', label: 'Sobrevivência', ab: 'sab' }
  ];

  var CONDITIONS_55E = [
    'Agarrado',
    'Amedrontado',
    'Atordoado',
    'Caído',
    'Cego',
    'Enfeitiçado',
    'Envenenado',
    'Impedido',
    'Incapacitado',
    'Inconsciente',
    'Invisível',
    'Paralisado',
    'Petrificado',
    'Surdo'
  ];

  function createEmptySpellSlots() {
    var slots = {};
    for (var i = 1; i <= 9; i++) {
      slots[String(i)] = { used: 0, max: 0 };
    }
    slots.pact = { used: 0, max: 0, level: 1 };
    return slots;
  }

  function createDefaultCharacter(overrides) {
    var o = overrides || {};
    var skillsMap = {};
    for (var i = 0; i < SKILLS.length; i++) {
      skillsMap[SKILLS[i].key] = 0;
    }

    var base = {
      id: o.id || utils.uid('char'),
      name: o.name || 'Novo Personagem',
      playerName: o.playerName || '',
      avatar: o.avatar || '',
      className: o.className || 'Aventureiro (Custom)',
      species: o.species || 'Humano',
      background: o.background || '',
      level: utils.toInt(o.level, 1),
      profOverride: o.profOverride !== undefined ? o.profOverride : null,
      heroicInspiration: Boolean(o.heroicInspiration),

      hp: o.hp !== undefined ? o.hp : 12,
      hpMax: o.hpMax !== undefined ? o.hpMax : 12,
      hpTemp: o.hpTemp !== undefined ? o.hpTemp : 0,
      ac: o.ac !== undefined ? o.ac : 12,
      initBonus: o.initBonus !== undefined ? o.initBonus : 0,
      speed: o.speed || '9 m',
      hitDice: o.hitDice || '1d10',
      hitDiceUsed: Math.max(0, utils.toInt(o.hitDiceUsed, 0)),
      deathSaves: o.deathSaves || { ok: 0, fail: 0 },
      exhaustion: o.exhaustion || 0,
      conditions: o.conditions ? o.conditions.slice() : [],
      concentration: o.concentration ? {
        active: Boolean(o.concentration.active),
        spell: o.concentration.spell || ''
      } : { active: false, spell: '' },

      abilities: o.abilities || {
        for: 10, des: 10, con: 10, int: 10, sab: 10, car: 10
      },
      saves: o.saves || {
        for: 0, des: 0, con: 0, int: 0, sab: 0, car: 0
      },
      skills: o.skills || skillsMap,

      attacks: o.attacks || [],
      spellSlots: o.spellSlots || createEmptySpellSlots(),
      features: o.features || [],
      currency: o.currency || { pc: 0, pp: 0, pe: 0, po: 15, pl: 0 },
      inventory: o.inventory || [],
      notes: o.notes || '',
      updatedAt: o.updatedAt || Date.now()
    };

    return base;
  }

  function createSeedCharacters() {
    var khel = createDefaultCharacter({
      id: 'char_exemplo_1',
      name: 'Kaelen Forjaforte',
      playerName: 'Jogador 1',
      className: 'Guerreiro (Campeão)',
      species: 'Anão',
      background: 'Soldado',
      level: 3,
      heroicInspiration: true,
      hp: 31,
      hpMax: 31,
      hpTemp: 0,
      ac: 18,
      initBonus: 0,
      speed: '9 m',
      hitDice: '3d10',
      abilities: { for: 16, des: 12, con: 16, int: 10, sab: 12, car: 8 },
      saves: { for: 1, des: 0, con: 1, int: 0, sab: 0, car: 0 },
      attacks: [
        {
          id: utils.uid('atk'),
          name: 'Machado de Batalha',
          bonus: '+5',
          damage: '1d8+3',
          mastery: 'Derrubar (Topple)',
          notes: 'Versátil (1d10+3). Maestria 5.5e: teste de CON ou cai.'
        },
        {
          id: utils.uid('atk'),
          name: 'Azagaia',
          bonus: '+5',
          damage: '1d6+3',
          mastery: 'Lentidão (Slow)',
          notes: 'Arremesso 9/36 m.'
        }
      ],
      features: [
        {
          id: utils.uid('feat'),
          name: 'Retomar o Fôlego',
          category: 'Classe',
          uses: 2,
          maxUses: 2,
          recharge: 'Descanso Curto',
          description: 'Ação Bônus: recupera 1d10 + nível de guerreiro PV.'
        },
        {
          id: utils.uid('feat'),
          name: 'Surto de Ação',
          category: 'Classe',
          uses: 1,
          maxUses: 1,
          recharge: 'Descanso Curto',
          description: 'Recebe uma ação adicional no turno.'
        }
      ],
      inventory: [
        { id: utils.uid('inv'), name: 'Cota de Malha + Escudo', qty: 1, tag: 'Armadura', attuned: false, notes: 'CA 18 total' },
        { id: utils.uid('inv'), name: 'Poção de Cura', qty: 2, tag: 'Consumível', attuned: false, notes: '2d4+2 PV' }
      ],
      notes: 'Exemplo pronto — edite livremente ou adicione itens e habilidades customizadas!'
    });
    khel.skills.atletismo = 1;
    khel.skills.intimidacao = 1;
    khel.skills.percepcao = 1;

    var lyra = createDefaultCharacter({
      id: 'char_exemplo_2',
      name: 'Lyra Ventoluna',
      playerName: 'Jogador 2',
      className: 'Maga (Ilusionista)',
      species: 'Elfa',
      background: 'Sábia',
      level: 3,
      hp: 20,
      hpMax: 20,
      hpTemp: 0,
      ac: 14,
      initBonus: 0,
      speed: '9 m',
      hitDice: '3d6',
      abilities: { for: 8, des: 14, con: 14, int: 17, sab: 12, car: 10 },
      saves: { for: 0, des: 0, con: 0, int: 1, sab: 1, car: 0 },
      attacks: [
        {
          id: utils.uid('atk'),
          name: 'Raio de Fogo (Truque)',
          bonus: '+5',
          damage: '1d10',
          mastery: 'Fogo',
          notes: 'Alcance 36 m.'
        }
      ],
      features: [
        {
          id: utils.uid('feat'),
          name: 'Recuperação Arcana',
          category: 'Classe',
          uses: 1,
          maxUses: 1,
          recharge: 'Descanso Longo',
          description: 'Recupera espaços de magia em descanso curto (soma até metade do nível).'
        },
        {
          id: utils.uid('feat'),
          name: 'Mísseis Mágicos',
          category: 'Magia',
          uses: 0,
          maxUses: 0,
          recharge: 'Espaço 1+',
          description: '3 dardos de 1d4+1 de energia que acertam automaticamente.'
        }
      ],
      inventory: [
        { id: utils.uid('inv'), name: 'Grimório Prateado', qty: 1, tag: 'Foco Arcano', attuned: false, notes: '' },
        { id: utils.uid('inv'), name: 'Amuleto da Névoa (Homebrew)', qty: 1, tag: 'Mágico Custom', attuned: true, notes: '1x/dia: Passos Nebulosos' }
      ],
      notes: 'Ficha de exemplo para testes.'
    });
    lyra.spellSlots['1'] = { used: 0, max: 4 };
    lyra.spellSlots['2'] = { used: 0, max: 2 };
    lyra.skills.arcanismo = 2;
    lyra.skills.investigacao = 1;
    lyra.skills.historia = 1;

    return [khel, lyra];
  }

  function createDefaultChest(overrides) {
    var o = overrides || {};
    var coins = o.coins || {};
    return {
      id: o.id || utils.uid('chest'),
      name: o.name || 'Baú de Tesouro',
      revealed: Boolean(o.revealed),
      coins: {
        pc: Math.max(0, utils.toInt(coins.pc, 0)),
        pp: Math.max(0, utils.toInt(coins.pp, 0)),
        pe: Math.max(0, utils.toInt(coins.pe, 0)),
        po: Math.max(0, utils.toInt(coins.po, 0)),
        pl: Math.max(0, utils.toInt(coins.pl, 0))
      },
      items: Array.isArray(o.items) ? o.items.map(function (it) {
        return {
          id: (it && it.id) || utils.uid('loot'),
          name: (it && it.name) || 'Item',
          qty: Math.max(0, utils.toInt(it && it.qty, 1)),
          tag: (it && it.tag) || 'Equipamento',
          notes: (it && it.notes) || '',
          weight: Math.max(1, utils.toInt(it && it.weight, 1)),
          claimedBy: (it && it.claimedBy) || ''
        };
      }) : [],
      updatedAt: o.updatedAt || Date.now()
    };
  }

  function normalizeChest(raw) {
    return createDefaultChest(raw);
  }

  function createSeedChests() {
    return [
      createDefaultChest({
        id: 'chest_exemplo_1',
        name: 'Baú de Exemplo (Oculto)',
        revealed: false,
        coins: { pc: 0, pp: 15, pe: 0, po: 25, pl: 0 },
        items: [
          { id: utils.uid('loot'), name: 'Poção de Cura', qty: 2, tag: 'Consumível', notes: 'Recupera 2d4+2 PV.', weight: 3, claimedBy: '' },
          { id: utils.uid('loot'), name: 'Adaga Prateada', qty: 1, tag: 'Arma', notes: '1d4 perfurante (prata contra licantropos).', weight: 1, claimedBy: '' }
        ]
      })
    ];
  }

  function createDefaultShop(overrides) {
    var o = overrides || {};
    return {
      id: o.id || utils.uid('shop'),
      name: o.name || 'Mercador',
      revealed: Boolean(o.revealed),
      items: Array.isArray(o.items) ? o.items.map(function (it) {
        return {
          id: (it && it.id) || utils.uid('sitem'),
          name: (it && it.name) || 'Item',
          qty: Math.max(0, utils.toInt(it && it.qty, 1)),
          pricePo: Math.max(0, utils.toInt(it && it.pricePo, 0)),
          pricePp: Math.max(0, utils.toInt(it && it.pricePp, 0)),
          tag: (it && it.tag) || 'Equipamento',
          notes: (it && it.notes) || ''
        };
      }) : [],
      updatedAt: o.updatedAt || Date.now()
    };
  }

  function normalizeShop(raw) {
    return createDefaultShop(raw);
  }

  function createDefaultPreset(overrides) {
    var o = overrides || {};
    return {
      id: o.id || utils.uid('preset'),
      name: o.name || 'Encontro Salvo',
      entries: Array.isArray(o.entries) ? o.entries.map(function (e) {
        return {
          name: (e && e.name) || 'Criatura',
          hpMax: Math.max(1, utils.toInt(e && e.hpMax, 10)),
          ac: Math.max(1, utils.toInt(e && e.ac, 12)),
          initBonus: utils.toInt(e && e.initBonus, 0),
          notes: (e && e.notes) || '',
          showHpToPlayers: Boolean(e && e.showHpToPlayers)
        };
      }) : []
    };
  }

  function createDefaultHomebrew(overrides) {
    var o = overrides || {};
    return {
      id: o.id || utils.uid('hb'),
      category: o.category || 'items', // 'creatures' | 'spells' | 'weapons' | 'items'
      name: o.name || 'Criação Custom',
      stats: o.stats || {},
      notes: o.notes || '',
      updatedAt: o.updatedAt || Date.now()
    };
  }

  function createDefaultHandout(overrides) {
    var o = overrides || {};
    return {
      id: o.id || utils.uid('handout'),
      title: o.title || 'Documento / Imagem',
      imageUrl: o.imageUrl || '',
      text: o.text || '',
      shown: Boolean(o.shown),
      shownAt: o.shownAt || 0
    };
  }

  function createDefaultJournalEntry(overrides) {
    var o = overrides || {};
    return {
      id: o.id || utils.uid('jrn'),
      ts: o.ts || Date.now(),
      author: o.author || 'Mesa',
      category: o.category || 'Missão',
      title: o.title || 'Anotação',
      text: o.text || '',
      done: Boolean(o.done)
    };
  }

  function createSeedPresets() {
    return [
      createDefaultPreset({
        id: 'preset_exemplo_1',
        name: 'Emboscada Goblin (Exemplo)',
        entries: [
          { name: 'Chefe Goblin', hpMax: 21, ac: 15, initBonus: 2, notes: 'CIM: +4 (1d6+2) | Liderança', showHpToPlayers: false },
          { name: 'Goblin Arqueiro 1', hpMax: 10, ac: 13, initBonus: 2, notes: 'Arco Curto: +4 (1d6+2)', showHpToPlayers: false },
          { name: 'Goblin Arqueiro 2', hpMax: 10, ac: 13, initBonus: 2, notes: 'Arco Curto: +4 (1d6+2)', showHpToPlayers: false }
        ]
      })
    ];
  }

  function createSeedHomebrew() {
    return [
      createDefaultHomebrew({
        id: 'hb_exemplo_1',
        category: 'items',
        name: 'Elixir da Brasa (Custom)',
        stats: { tag: 'Consumível Custom' },
        notes: 'Ação Bônus: recupera 2d4+2 PV e causa +1d4 de fogo no próximo ataque.'
      }),
      createDefaultHomebrew({
        id: 'hb_exemplo_2',
        category: 'creatures',
        name: 'Lobo das Cinzas (Custom)',
        stats: { hpMax: 26, ac: 14, initBonus: 3, cr: '1' },
        notes: 'Mordida Flamejante: +5 para acertar, 2d6+3 (1d6 perf + 1d6 fogo) e derruba (CD 12 FOR).'
      })
    ];
  }

  function createDefaultMap(overrides) {
    var o = overrides || {};
    var cols = utils.clampNum(utils.toInt(o.cols, 18), 8, 36);
    var rows = utils.clampNum(utils.toInt(o.rows, 12), 6, 26);
    return {
      id: o.id || utils.uid('scene'),
      name: o.name || 'Cena 1 — Masmorra',
      cols: cols,
      rows: rows,
      theme: o.theme || 'dungeon', // 'dungeon' | 'forest' | 'tavern' | 'grid'
      seed: o.seed !== undefined ? utils.toInt(o.seed, 4219) : 4219,
      bgUrl: o.bgUrl || '',
      allowPlayerDraw: o.allowPlayerDraw !== false,
      tokens: Array.isArray(o.tokens) ? o.tokens.map(function (t) {
        return {
          id: (t && t.id) || utils.uid('tok'),
          name: (t && t.name) || 'Token',
          charId: (t && t.charId) || '',
          type: (t && t.type) === 'pc' ? 'pc' : 'npc',
          x: utils.clampNum(utils.toInt(t && t.x, 1), 0, cols - 1),
          y: utils.clampNum(utils.toInt(t && t.y, 1), 0, rows - 1),
          size: utils.clampNum(utils.toInt(t && t.size, 1), 1, 3),
          color: (t && t.color) || '#C89B3C',
          avatar: (t && t.avatar) || '',
          auraMeters: Math.max(0, utils.toInt(t && t.auraMeters, 0)),
          visibleToPlayers: !t || t.visibleToPlayers !== false
        };
      }) : [],
      aoeTemplates: Array.isArray(o.aoeTemplates) ? o.aoeTemplates.slice() : [],
      props: Array.isArray(o.props) ? o.props.map(function (pr) {
        return {
          id: (pr && pr.id) || utils.uid('prop'),
          kind: (pr && pr.kind) || 'door_closed',
          x: utils.clampNum(utils.toInt(pr && pr.x, 0), 0, cols - 1),
          y: utils.clampNum(utils.toInt(pr && pr.y, 0), 0, rows - 1),
          visibleToPlayers: !pr || pr.visibleToPlayers !== false
        };
      }) : [],
      strokes: Array.isArray(o.strokes) ? o.strokes.slice() : [],
      fogCells: Array.isArray(o.fogCells) ? o.fogCells.slice() : []
    };
  }

  function normalizeMap(raw) {
    return createDefaultMap(raw);
  }

  function createDefaultDmNotes() {
    return [
      {
        id: 'dm_note_sessao',
        title: 'Sessão Atual',
        content: 'Anote aqui segredos, armadilhas, CDs e ganchos. Estas notas ficam 100% locais no seu aparelho e nunca são enviadas aos jogadores.'
      },
      {
        id: 'dm_note_npcs',
        title: 'NPCs & Encontros',
        content: '- Taberneiro Barnabé: sabe sobre os sumiços na mina.\n- Chefe Goblin Klarg: PV 21, CA 15.'
      },
      {
        id: 'dm_note_custom',
        title: 'Itens & Regras Custom',
        content: 'Espaço para listar homebrew da campanha (armas, bênçãos, regras da casa 5.5e).'
      }
    ];
  }

  // Estado reativo principal
  var state = {
    characters: [],
    combat: {
      round: 1,
      activeIndex: 0,
      entries: [],
      timers: []
    },
    diceLog: [],
    lootChests: [],
    shops: [],
    encounterPresets: [],
    homebrew: [],
    handouts: [],
    journal: [],
    mapScenes: [],
    activeSceneId: '',
    map: createDefaultMap(),
    dmNotes: [],
    settings: {
      theme: 'dark',
      role: 'dm',
      activeTab: 'dm',
      myCharId: '',
      roomCode: '',
      displayName: 'Mestre',
      brokerIndex: 0
    }
  };

  var _listeners = {};

  function on(eventName, fn) {
    if (!_listeners[eventName]) {
      _listeners[eventName] = [];
    }
    _listeners[eventName].push(fn);
  }

  function emit(eventName, payload) {
    var list = _listeners[eventName];
    if (!list) return;
    for (var i = 0; i < list.length; i++) {
      try {
        list[i](payload);
      } catch (e) {
        if (typeof console !== 'undefined' && console.error) {
          console.error('Erro em listener [' + eventName + ']:', e);
        }
      }
    }
  }

  function getProfBonus(charObj) {
    if (charObj && charObj.profOverride !== null && charObj.profOverride !== undefined && charObj.profOverride !== '') {
      return utils.toInt(charObj.profOverride, 2);
    }
    return utils.profBonus(charObj ? charObj.level : 1);
  }

  function getSaveTotal(charObj, abKey) {
    var score = charObj.abilities && charObj.abilities[abKey] !== undefined ? charObj.abilities[abKey] : 10;
    var base = utils.mod(score);
    var prof = charObj.saves && charObj.saves[abKey] ? getProfBonus(charObj) : 0;
    var exh = utils.toInt(charObj.exhaustion, 0) * -2; // Regra 5.5e: -2 por nível de exaustão em testes d20
    return base + prof + exh;
  }

  function getSkillTotal(charObj, skillObj) {
    var score = charObj.abilities && charObj.abilities[skillObj.ab] !== undefined ? charObj.abilities[skillObj.ab] : 10;
    var base = utils.mod(score);
    var rank = charObj.skills && charObj.skills[skillObj.key] ? utils.toInt(charObj.skills[skillObj.key], 0) : 0;
    var prof = rank * getProfBonus(charObj);
    var exh = utils.toInt(charObj.exhaustion, 0) * -2;
    return base + prof + exh;
  }

  function getInitiativeTotal(charObj) {
    var desScore = charObj.abilities && charObj.abilities.des !== undefined ? charObj.abilities.des : 10;
    return utils.mod(desScore) + utils.toInt(charObj.initBonus, 0);
  }

  function getPassivePerception(charObj) {
    var percSkill = null;
    for (var i = 0; i < SKILLS.length; i++) {
      if (SKILLS[i].key === 'percepcao') {
        percSkill = SKILLS[i];
        break;
      }
    }
    return 10 + (percSkill ? getSkillTotal(charObj, percSkill) : 0);
  }

  function getCharacterById(id) {
    for (var i = 0; i < state.characters.length; i++) {
      if (state.characters[i].id === id) {
        return state.characters[i];
      }
    }
    return null;
  }

  function getChestById(id) {
    for (var i = 0; i < state.lootChests.length; i++) {
      if (state.lootChests[i].id === id) {
        return state.lootChests[i];
      }
    }
    return null;
  }

  function getShopById(id) {
    for (var i = 0; i < state.shops.length; i++) {
      if (state.shops[i].id === id) {
        return state.shops[i];
      }
    }
    return null;
  }

  function canControlToken(token) {
    if (!token) return false;
    if (state.settings.role === 'dm') return true;
    return Boolean(token.charId && state.settings.myCharId && token.charId === state.settings.myCharId);
  }

  function getActiveScene() {
    if (!Array.isArray(state.mapScenes) || state.mapScenes.length === 0) {
      var initial = state.map ? normalizeMap(state.map) : createDefaultMap();
      state.mapScenes = [initial];
      state.activeSceneId = initial.id;
    }
    for (var i = 0; i < state.mapScenes.length; i++) {
      if (state.mapScenes[i].id === state.activeSceneId) {
        state.map = state.mapScenes[i];
        return state.map;
      }
    }
    state.activeSceneId = state.mapScenes[0].id;
    state.map = state.mapScenes[0];
    return state.map;
  }

  function setActiveScene(sceneId) {
    if (!Array.isArray(state.mapScenes)) return getActiveScene();
    for (var i = 0; i < state.mapScenes.length; i++) {
      if (state.mapScenes[i].id === sceneId) {
        state.activeSceneId = sceneId;
        state.map = state.mapScenes[i];
        return state.map;
      }
    }
    return getActiveScene();
  }

  function createScene(overrides) {
    var sc = createDefaultMap(overrides);
    if (!Array.isArray(state.mapScenes)) state.mapScenes = [];
    state.mapScenes.push(sc);
    state.activeSceneId = sc.id;
    state.map = sc;
    return sc;
  }

  function deleteScene(sceneId) {
    if (!Array.isArray(state.mapScenes) || state.mapScenes.length <= 1) return false;
    state.mapScenes = state.mapScenes.filter(function (s) { return s.id !== sceneId; });
    if (state.activeSceneId === sceneId || !getActiveScene()) {
      state.activeSceneId = state.mapScenes[0].id;
      state.map = state.mapScenes[0];
    }
    return true;
  }

  function parseHitDieSides(hitDiceStr) {
    var m = /d(\d+)/i.exec(String(hitDiceStr || ''));
    if (m) {
      var sides = parseInt(m[1], 10);
      if (sides >= 4 && sides <= 20) return sides;
    }
    return 8;
  }

  function syncCharacterHpWithCombat(charId, newHp, newHpMax) {
    if (!charId || !state.combat || !Array.isArray(state.combat.entries)) return false;
    var changed = false;
    for (var i = 0; i < state.combat.entries.length; i++) {
      var e = state.combat.entries[i];
      if (e.charId === charId) {
        e.hp = newHp;
        if (newHpMax !== undefined) e.hpMax = newHpMax;
        changed = true;
      }
    }
    return changed;
  }

  function syncCombatHpWithCharacter(charId, newHp) {
    if (!charId) return null;
    var ch = getCharacterById(charId);
    if (ch) {
      ch.hp = utils.clampNum(utils.toInt(newHp, ch.hp), 0, Math.max(1, ch.hpMax));
      ch.updatedAt = Date.now();
      return ch;
    }
    return null;
  }

  function getConcentrationDc(damage) {
    return Math.max(10, Math.floor(Math.abs(utils.toInt(damage, 0)) / 2));
  }

  function deductCoinsFromCharacter(charObj, costPo, costPp) {
    if (!charObj) return false;
    var cur = charObj.currency || { pc: 0, pp: 0, pe: 0, po: 0, pl: 0 };
    var origPl = Math.max(0, utils.toInt(cur.pl, 0));
    var origPo = Math.max(0, utils.toInt(cur.po, 0));
    var origPe = Math.max(0, utils.toInt(cur.pe, 0));
    var origPp = Math.max(0, utils.toInt(cur.pp, 0));
    var origPc = Math.max(0, utils.toInt(cur.pc, 0));

    var totalCopper = origPl * 1000 + origPo * 100 + origPe * 50 + origPp * 10 + origPc;
    var priceCopper = Math.max(0, utils.toInt(costPo, 0)) * 100 + Math.max(0, utils.toInt(costPp, 0)) * 10;
    if (totalCopper < priceCopper) {
      return false;
    }

    var rem = totalCopper - priceCopper;
    var newPl = Math.min(origPl, Math.floor(rem / 1000));
    rem -= newPl * 1000;
    var newPe = Math.min(origPe, Math.floor(rem / 50));
    rem -= newPe * 50;
    var newPo = Math.floor(rem / 100);
    rem %= 100;
    var newPp = Math.floor(rem / 10);
    rem %= 10;
    var newPc = rem;

    charObj.currency = { pc: newPc, pp: newPp, pe: newPe, po: newPo, pl: newPl };
    charObj.updatedAt = Date.now();
    return true;
  }

  function addItemToCharacterInventory(charObj, itemData) {
    if (!charObj || !itemData) return;
    if (!Array.isArray(charObj.inventory)) {
      charObj.inventory = [];
    }
    var qtyToAdd = Math.max(1, utils.toInt(itemData.qty, 1));
    var nameNorm = String(itemData.name || 'Item').trim();
    var tagNorm = String(itemData.tag || 'Equipamento').trim();

    for (var i = 0; i < charObj.inventory.length; i++) {
      var existing = charObj.inventory[i];
      if (String(existing.name || '').trim().toLowerCase() === nameNorm.toLowerCase() &&
          String(existing.tag || '').trim().toLowerCase() === tagNorm.toLowerCase()) {
        existing.qty = Math.max(0, utils.toInt(existing.qty, 0)) + qtyToAdd;
        if (itemData.notes && !existing.notes) {
          existing.notes = itemData.notes;
        }
        charObj.updatedAt = Date.now();
        return;
      }
    }

    charObj.inventory.push({
      id: utils.uid('inv'),
      name: nameNorm,
      qty: qtyToAdd,
      tag: tagNorm,
      attuned: Boolean(itemData.attuned),
      notes: itemData.notes || ''
    });
    charObj.updatedAt = Date.now();
  }

  function addCoinsToCharacter(charObj, coinsObj) {
    if (!charObj || !coinsObj) return;
    if (!charObj.currency) {
      charObj.currency = { pc: 0, pp: 0, pe: 0, po: 0, pl: 0 };
    }
    var keys = ['pc', 'pp', 'pe', 'po', 'pl'];
    for (var i = 0; i < keys.length; i++) {
      var k = keys[i];
      charObj.currency[k] = Math.max(0, utils.toInt(charObj.currency[k], 0)) + Math.max(0, utils.toInt(coinsObj[k], 0));
    }
    charObj.updatedAt = Date.now();
  }

  function normalizeCharacter(raw) {
    var c = createDefaultCharacter(raw);
    if (raw && raw.spellSlots) {
      var defSlots = createEmptySpellSlots();
      var k;
      for (k in defSlots) {
        if (Object.prototype.hasOwnProperty.call(defSlots, k) && raw.spellSlots[k]) {
          defSlots[k] = {
            used: utils.toInt(raw.spellSlots[k].used, 0),
            max: utils.toInt(raw.spellSlots[k].max, 0),
            level: raw.spellSlots[k].level !== undefined ? utils.toInt(raw.spellSlots[k].level, 1) : undefined
          };
        }
      }
      c.spellSlots = defSlots;
    }
    return c;
  }

  function save() {
    var payload = {
      characters: state.characters,
      combat: state.combat,
      diceLog: state.diceLog.slice(0, 40),
      lootChests: state.lootChests,
      shops: state.shops,
      encounterPresets: state.encounterPresets,
      homebrew: state.homebrew,
      handouts: state.handouts,
      journal: state.journal,
      mapScenes: state.mapScenes,
      activeSceneId: state.activeSceneId,
      map: getActiveScene(),
      settings: state.settings
    };
    utils.lsSet(STORAGE_KEY, JSON.stringify(payload));
  }

  function saveDmNotes() {
    utils.lsSet(DM_NOTES_KEY, JSON.stringify(state.dmNotes));
  }

  function load() {
    var raw = utils.lsGet(STORAGE_KEY, '');
    if (raw) {
      try {
        var parsed = JSON.parse(raw);
        if (parsed && Array.isArray(parsed.characters)) {
          state.characters = parsed.characters.map(normalizeCharacter);
        }
        if (parsed && parsed.combat && Array.isArray(parsed.combat.entries)) {
          state.combat = {
            round: utils.toInt(parsed.combat.round, 1),
            activeIndex: utils.toInt(parsed.combat.activeIndex, 0),
            entries: parsed.combat.entries,
            timers: Array.isArray(parsed.combat.timers) ? parsed.combat.timers : []
          };
        }
        if (parsed && Array.isArray(parsed.diceLog)) {
          state.diceLog = parsed.diceLog.slice(0, 40);
        }
        if (parsed && Array.isArray(parsed.lootChests)) {
          state.lootChests = parsed.lootChests.map(normalizeChest);
        } else {
          state.lootChests = [];
        }
        if (parsed && Array.isArray(parsed.shops)) {
          state.shops = parsed.shops.map(normalizeShop);
        } else {
          state.shops = [];
        }
        if (parsed && Array.isArray(parsed.encounterPresets)) {
          state.encounterPresets = parsed.encounterPresets.map(createDefaultPreset);
        } else {
          state.encounterPresets = createSeedPresets();
        }
        if (parsed && Array.isArray(parsed.homebrew)) {
          state.homebrew = parsed.homebrew.map(createDefaultHomebrew);
        } else {
          state.homebrew = createSeedHomebrew();
        }
        if (parsed && Array.isArray(parsed.handouts)) {
          state.handouts = parsed.handouts.map(createDefaultHandout);
        } else {
          state.handouts = [];
        }
        if (parsed && Array.isArray(parsed.journal)) {
          state.journal = parsed.journal.map(createDefaultJournalEntry);
        } else {
          state.journal = [];
        }
        if (parsed && Array.isArray(parsed.mapScenes) && parsed.mapScenes.length > 0) {
          state.mapScenes = parsed.mapScenes.map(normalizeMap);
          state.activeSceneId = parsed.activeSceneId || state.mapScenes[0].id;
          getActiveScene();
        } else if (parsed && parsed.map) {
          var singleMap = normalizeMap(parsed.map);
          state.mapScenes = [singleMap];
          state.activeSceneId = singleMap.id;
          state.map = singleMap;
        } else {
          var defM = createDefaultMap();
          state.mapScenes = [defM];
          state.activeSceneId = defM.id;
          state.map = defM;
        }
        if (parsed && parsed.settings) {
          var s = parsed.settings;
          state.settings.theme = s.theme === 'light' ? 'light' : 'dark';
          state.settings.role = s.role === 'player' ? 'player' : 'dm';
          state.settings.activeTab = s.activeTab || (state.settings.role === 'dm' ? 'dm' : '');
          state.settings.myCharId = s.myCharId || '';
          state.settings.roomCode = s.roomCode || '';
          state.settings.displayName = s.displayName || (state.settings.role === 'dm' ? 'Mestre' : 'Jogador');
          state.settings.brokerIndex = utils.toInt(s.brokerIndex, 0);
        }
      } catch (e) {
        state.characters = createSeedCharacters();
        state.lootChests = createSeedChests();
        state.encounterPresets = createSeedPresets();
        state.homebrew = createSeedHomebrew();
        var errM = createDefaultMap();
        state.mapScenes = [errM];
        state.activeSceneId = errM.id;
        state.map = errM;
      }
    } else {
      state.characters = createSeedCharacters();
      state.lootChests = createSeedChests();
      state.encounterPresets = createSeedPresets();
      state.homebrew = createSeedHomebrew();
      var initM = createDefaultMap();
      state.mapScenes = [initM];
      state.activeSceneId = initM.id;
      state.map = initM;
    }

    if (state.characters.length === 0) {
      state.characters = createSeedCharacters();
    }

    var rawDm = utils.lsGet(DM_NOTES_KEY, '');
    if (rawDm) {
      try {
        var dmParsed = JSON.parse(rawDm);
        if (Array.isArray(dmParsed) && dmParsed.length > 0) {
          state.dmNotes = dmParsed;
        } else {
          state.dmNotes = createDefaultDmNotes();
        }
      } catch (e2) {
        state.dmNotes = createDefaultDmNotes();
      }
    } else {
      state.dmNotes = createDefaultDmNotes();
    }

    // Garantir aba válida
    if (state.settings.role === 'player' && state.settings.activeTab === 'dm') {
      state.settings.activeTab = state.characters[0] ? state.characters[0].id : '';
    }
    if (state.settings.activeTab !== 'dm' && state.settings.activeTab !== 'map' && !getCharacterById(state.settings.activeTab)) {
      state.settings.activeTab = state.settings.role === 'dm' ? 'dm' : (state.characters[0] ? state.characters[0].id : '');
    }
    if (!state.settings.myCharId || !getCharacterById(state.settings.myCharId)) {
      state.settings.myCharId = state.characters[0] ? state.characters[0].id : '';
    }
  }

  function addDiceRoll(rollObj) {
    if (!rollObj || !rollObj.id) return false;
    for (var i = 0; i < state.diceLog.length; i++) {
      if (state.diceLog[i].id === rollObj.id) {
        return false; // já existe
      }
    }
    state.diceLog.unshift(rollObj);
    if (state.diceLog.length > 40) {
      state.diceLog = state.diceLog.slice(0, 40);
    }
    save();
    emit('dice', rollObj);
    return true;
  }

  function exportJson() {
    return JSON.stringify({
      version: 3,
      exportedAt: new Date().toISOString(),
      characters: state.characters,
      combat: state.combat,
      lootChests: state.lootChests,
      shops: state.shops,
      encounterPresets: state.encounterPresets,
      homebrew: state.homebrew,
      handouts: state.handouts,
      journal: state.journal,
      mapScenes: state.mapScenes,
      activeSceneId: state.activeSceneId,
      map: getActiveScene(),
      dmNotes: state.dmNotes
    }, null, 2);
  }

  function importJson(jsonStr) {
    var parsed = JSON.parse(jsonStr);
    if (!parsed || !Array.isArray(parsed.characters)) {
      throw new Error('Arquivo JSON inválido (sem lista de personagens).');
    }
    state.characters = parsed.characters.map(normalizeCharacter);
    if (parsed.combat && Array.isArray(parsed.combat.entries)) {
      state.combat = {
        round: utils.toInt(parsed.combat.round, 1),
        activeIndex: utils.toInt(parsed.combat.activeIndex, 0),
        entries: parsed.combat.entries,
        timers: Array.isArray(parsed.combat.timers) ? parsed.combat.timers : []
      };
    }
    if (Array.isArray(parsed.lootChests)) {
      state.lootChests = parsed.lootChests.map(normalizeChest);
    }
    if (Array.isArray(parsed.shops)) {
      state.shops = parsed.shops.map(normalizeShop);
    }
    if (Array.isArray(parsed.encounterPresets)) {
      state.encounterPresets = parsed.encounterPresets.map(createDefaultPreset);
    }
    if (Array.isArray(parsed.homebrew)) {
      state.homebrew = parsed.homebrew.map(createDefaultHomebrew);
    }
    if (Array.isArray(parsed.handouts)) {
      state.handouts = parsed.handouts.map(createDefaultHandout);
    }
    if (Array.isArray(parsed.journal)) {
      state.journal = parsed.journal.map(createDefaultJournalEntry);
    }
    if (Array.isArray(parsed.mapScenes) && parsed.mapScenes.length > 0) {
      state.mapScenes = parsed.mapScenes.map(normalizeMap);
      state.activeSceneId = parsed.activeSceneId || state.mapScenes[0].id;
      getActiveScene();
    } else if (parsed.map) {
      var impMap = normalizeMap(parsed.map);
      state.mapScenes = [impMap];
      state.activeSceneId = impMap.id;
      state.map = impMap;
    }
    if (Array.isArray(parsed.dmNotes) && parsed.dmNotes.length > 0) {
      state.dmNotes = parsed.dmNotes;
      saveDmNotes();
    }
    if (state.settings.activeTab !== 'dm' && state.settings.activeTab !== 'map' && !getCharacterById(state.settings.activeTab)) {
      state.settings.activeTab = state.settings.role === 'dm' ? 'dm' : (state.characters[0] ? state.characters[0].id : '');
    }
    save();
    emit('change', { source: 'import' });
  }

  function resetToExamples() {
    state.characters = createSeedCharacters();
    state.combat = { round: 1, activeIndex: 0, entries: [], timers: [] };
    state.diceLog = [];
    state.lootChests = createSeedChests();
    state.shops = [];
    state.encounterPresets = createSeedPresets();
    state.homebrew = createSeedHomebrew();
    state.handouts = [];
    state.journal = [];
    var rstM = createDefaultMap();
    state.mapScenes = [rstM];
    state.activeSceneId = rstM.id;
    state.map = rstM;
    if (state.settings.activeTab !== 'dm' && state.settings.activeTab !== 'map') {
      state.settings.activeTab = state.characters[0].id;
    }
    save();
    emit('change', { source: 'reset' });
  }

  DND.state = {
    ABILITIES: ABILITIES,
    SKILLS: SKILLS,
    CONDITIONS_55E: CONDITIONS_55E,
    data: state,
    createDefaultCharacter: createDefaultCharacter,
    normalizeCharacter: normalizeCharacter,
    createDefaultChest: createDefaultChest,
    normalizeChest: normalizeChest,
    createDefaultShop: createDefaultShop,
    normalizeShop: normalizeShop,
    createDefaultPreset: createDefaultPreset,
    createDefaultHomebrew: createDefaultHomebrew,
    createDefaultHandout: createDefaultHandout,
    createDefaultJournalEntry: createDefaultJournalEntry,
    createDefaultMap: createDefaultMap,
    normalizeMap: normalizeMap,
    canControlToken: canControlToken,
    getActiveScene: getActiveScene,
    setActiveScene: setActiveScene,
    createScene: createScene,
    deleteScene: deleteScene,
    parseHitDieSides: parseHitDieSides,
    syncCharacterHpWithCombat: syncCharacterHpWithCombat,
    syncCombatHpWithCharacter: syncCombatHpWithCharacter,
    getProfBonus: getProfBonus,
    getSaveTotal: getSaveTotal,
    getSkillTotal: getSkillTotal,
    getInitiativeTotal: getInitiativeTotal,
    getPassivePerception: getPassivePerception,
    getCharacterById: getCharacterById,
    getChestById: getChestById,
    getShopById: getShopById,
    getConcentrationDc: getConcentrationDc,
    deductCoinsFromCharacter: deductCoinsFromCharacter,
    addItemToCharacterInventory: addItemToCharacterInventory,
    addCoinsToCharacter: addCoinsToCharacter,
    load: load,
    save: save,
    saveDmNotes: saveDmNotes,
    addDiceRoll: addDiceRoll,
    exportJson: exportJson,
    importJson: importJson,
    resetToExamples: resetToExamples,
    on: on,
    emit: emit
  };
})(typeof window !== 'undefined' ? window : global);
