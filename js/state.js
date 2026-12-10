/* ==========================================================================
   Modelo de Estado D&D 5.5e (2024) + Personalizado, Persistência & Eventos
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

  var XP_THRESHOLDS = {
    1: 0, 2: 300, 3: 900, 4: 2700, 5: 6500,
    6: 14000, 7: 23000, 8: 34000, 9: 48000, 10: 64000,
    11: 85000, 12: 100000, 13: 120000, 14: 140000, 15: 165000,
    16: 195000, 17: 225000, 18: 265000, 19: 305000, 20: 355000
  };

  var ENCOUNTER_BUDGETS_55E = {
    1: { low: 50, mod: 75, high: 100 },
    2: { low: 100, mod: 150, high: 200 },
    3: { low: 150, mod: 225, high: 400 },
    4: { low: 250, mod: 375, high: 500 },
    5: { low: 500, mod: 750, high: 1100 },
    6: { low: 600, mod: 1000, high: 1400 },
    7: { low: 750, mod: 1300, high: 1700 },
    8: { low: 1000, mod: 1700, high: 2100 },
    9: { low: 1300, mod: 2000, high: 2600 },
    10: { low: 1600, mod: 2300, high: 3100 },
    11: { low: 1900, mod: 2900, high: 4100 },
    12: { low: 2200, mod: 3700, high: 4700 },
    13: { low: 2600, mod: 4200, high: 5400 },
    14: { low: 2900, mod: 4900, high: 6200 },
    15: { low: 3300, mod: 5400, high: 7800 },
    16: { low: 3800, mod: 6100, high: 9800 },
    17: { low: 4500, mod: 7200, high: 11700 },
    18: { low: 5000, mod: 8700, high: 14200 },
    19: { low: 5500, mod: 10700, high: 17200 },
    20: { low: 6400, mod: 13200, high: 22000 }
  };

  var CR_TO_XP = {
    '0': 10, '1/8': 25, '0.125': 25, '1/4': 50, '0.25': 50, '1/2': 100, '0.5': 100,
    '1': 200, '2': 450, '3': 700, '4': 1100, '5': 1800, '6': 2300, '7': 2900,
    '8': 3900, '9': 5000, '10': 5900, '11': 7200, '12': 8400, '13': 10000,
    '14': 11500, '15': 13000, '16': 15000, '17': 18000, '18': 20000, '19': 22000,
    '20': 25000, '21': 33000, '22': 41000, '23': 50000, '24': 62000, '25': 75000,
    '26': 90000, '27': 105000, '28': 120000, '29': 135000, '30': 155000
  };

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
    var abKeys = ['for', 'des', 'con', 'int', 'sab', 'car'];
    var abilitiesMap = { for: 10, des: 10, con: 10, int: 10, sab: 10, car: 10 };
    var savesMap = { for: 0, des: 0, con: 0, int: 0, sab: 0, car: 0 };
    for (var ai = 0; ai < abKeys.length; ai++) {
      var ak = abKeys[ai];
      if (o.abilities && o.abilities[ak] !== undefined) {
        abilitiesMap[ak] = utils.toInt(o.abilities[ak], 10);
      }
      if (o.saves && o.saves[ak] !== undefined) {
        savesMap[ak] = utils.toInt(o.saves[ak], 0);
      }
    }

    var skillsMap = {};
    for (var i = 0; i < SKILLS.length; i++) {
      var skKey = SKILLS[i].key;
      skillsMap[skKey] = (o.skills && o.skills[skKey] !== undefined) ? utils.toInt(o.skills[skKey], 0) : 0;
    }

    var currencyMap = o.currency ? {
      pc: o.currency.pc !== undefined ? Math.max(0, utils.toInt(o.currency.pc, 0)) : 0,
      pp: o.currency.pp !== undefined ? Math.max(0, utils.toInt(o.currency.pp, 0)) : 0,
      pe: o.currency.pe !== undefined ? Math.max(0, utils.toInt(o.currency.pe, 0)) : 0,
      po: o.currency.po !== undefined ? Math.max(0, utils.toInt(o.currency.po, 0)) : 0,
      pl: o.currency.pl !== undefined ? Math.max(0, utils.toInt(o.currency.pl, 0)) : 0
    } : { pc: 0, pp: 0, pe: 0, po: 15, pl: 0 };

    var base = {
      id: o.id || utils.uid('char'),
      name: o.name || 'Novo Personagem',
      playerName: o.playerName || '',
      avatar: o.avatar || '',
      className: o.className || 'Aventureiro (Personalizado)',
      species: o.species || 'Humano',
      background: o.background || '',
      level: utils.toInt(o.level, 1),
      xp: Math.max(0, utils.toInt(o.xp, 0)),
      profOverride: o.profOverride !== undefined ? o.profOverride : null,
      heroicInspiration: Boolean(o.heroicInspiration),
      spellAbility: (o.spellAbility === 'for' || o.spellAbility === 'des' || o.spellAbility === 'con' || o.spellAbility === 'int' || o.spellAbility === 'sab' || o.spellAbility === 'car') ? o.spellAbility : '',

      hp: o.hp !== undefined ? o.hp : 12,
      hpMax: o.hpMax !== undefined ? o.hpMax : 12,
      hpTemp: o.hpTemp !== undefined ? o.hpTemp : 0,
      ac: o.ac !== undefined ? o.ac : 12,
      initBonus: o.initBonus !== undefined ? o.initBonus : 0,
      speed: o.speed || '9 m',
      hitDice: o.hitDice || '1d10',
      hitDiceUsed: Math.max(0, utils.toInt(o.hitDiceUsed, 0)),
      deathSaves: o.deathSaves ? {
        ok: utils.clampNum(utils.toInt(o.deathSaves.ok, 0), 0, 3),
        fail: utils.clampNum(utils.toInt(o.deathSaves.fail, 0), 0, 3)
      } : { ok: 0, fail: 0 },
      exhaustion: o.exhaustion || 0,
      conditions: o.conditions ? o.conditions.slice() : [],
      concentration: o.concentration ? {
        active: Boolean(o.concentration.active),
        spell: o.concentration.spell || ''
      } : { active: false, spell: '' },

      abilities: abilitiesMap,
      saves: savesMap,
      skills: skillsMap,

      attacks: o.attacks || [],
      spellSlots: o.spellSlots || createEmptySpellSlots(),
      features: o.features || [],
      currency: currencyMap,
      inventory: o.inventory || [],
      proficiencies: o.proficiencies || '',
      languages: o.languages !== undefined ? String(o.languages) : 'Comum',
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
      notes: 'Exemplo pronto — edite livremente ou adicione itens e habilidades personalizadas!',
      xp: 900,
      proficiencies: 'Todas as armaduras, Escudos, Armas Simples e Marciais',
      languages: 'Comum, Anão'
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
        { id: utils.uid('inv'), name: 'Amuleto da Névoa (Personalizado)', qty: 1, tag: 'Mágico Personalizado', attuned: true, notes: '1x/dia: Passos Nebulosos' }
      ],
      notes: 'Ficha de exemplo para testes.',
      xp: 900,
      spellAbility: 'int',
      proficiencies: 'Adagas, Dardos, Fundas, Bordões, Bestas Leves',
      languages: 'Comum, Élfico, Dracônico'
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
          cr: (e && e.cr !== undefined && e.cr !== null) ? String(e.cr).trim() : '',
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
      name: o.name || 'Criação Personalizada',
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
          { name: 'Chefe Goblin', hpMax: 21, ac: 15, initBonus: 2, cr: '1', notes: 'Cimitarra: +4 (1d6+2) | Liderança', showHpToPlayers: false },
          { name: 'Goblin Arqueiro 1', hpMax: 10, ac: 13, initBonus: 2, cr: '1/4', notes: 'Arco Curto: +4 (1d6+2)', showHpToPlayers: false },
          { name: 'Goblin Arqueiro 2', hpMax: 10, ac: 13, initBonus: 2, cr: '1/4', notes: 'Arco Curto: +4 (1d6+2)', showHpToPlayers: false }
        ]
      })
    ];
  }

  function createSeedHomebrew() {
    return [
      createDefaultHomebrew({
        id: 'hb_exemplo_1',
        category: 'items',
        name: 'Elixir da Brasa (Personalizado)',
        stats: { tag: 'Consumível Personalizado' },
        notes: 'Ação Bônus: recupera 2d4+2 PV e causa +1d4 de fogo no próximo ataque.'
      }),
      createDefaultHomebrew({
        id: 'hb_exemplo_2',
        category: 'creatures',
        name: 'Lobo das Cinzas (Personalizado)',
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
        title: 'Itens & Regras Personalizadas',
        content: 'Espaço para listar criações personalizadas da campanha (armas, bênçãos, regras da casa 5.5e).'
      }
    ];
  }

  function createDefaultWorldTime(overrides) {
    var o = overrides || {};
    return {
      day: Math.max(1, utils.toInt(o.day, 1)),
      hour: utils.clampNum(utils.toInt(o.hour, 9), 0, 23),
      minute: utils.clampNum(utils.toInt(o.minute, 0), 0, 59),
      weather: o.weather || 'Céu limpo',
      location: o.location || 'Estrada da Costa',
      moonPhase: o.moonPhase || 'Crescente'
    };
  }

  function createDefaultClock(overrides) {
    var o = overrides || {};
    var segs = utils.clampNum(utils.toInt(o.segments, 6), 2, 12);
    return {
      id: o.id || utils.uid('clk'),
      title: o.title || 'Relógio de Tensão',
      segments: segs,
      filled: utils.clampNum(utils.toInt(o.filled, 0), 0, segs),
      kind: o.kind === 'opportunity' ? 'opportunity' : 'threat',
      visibleToPlayers: !o || o.visibleToPlayers !== false,
      notes: o.notes || ''
    };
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
    chatLog: [],
    lootChests: [],
    shops: [],
    encounterPresets: [],
    homebrew: [],
    handouts: [],
    journal: [],
    worldTime: createDefaultWorldTime(),
    clocks: [],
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
    var exh = utils.toInt(charObj.exhaustion, 0) * -2; // Regra 5.5e: Iniciativa é um teste d20 de Destreza
    return utils.mod(desScore) + utils.toInt(charObj.initBonus, 0) + exh;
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
    var nextScenes = state.mapScenes.filter(function (s) { return s.id !== sceneId; });
    if (nextScenes.length === state.mapScenes.length) return false;
    state.mapScenes = nextScenes;
    if (state.activeSceneId === sceneId) {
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

  function getNextLevelXp(level) {
    var lvl = utils.clampNum(utils.toInt(level, 1), 1, 20);
    if (lvl >= 20) return XP_THRESHOLDS[20];
    return XP_THRESHOLDS[lvl + 1] || XP_THRESHOLDS[20];
  }

  function crToXp(crVal) {
    if (crVal === null || crVal === undefined || crVal === '') return 0;
    var key = String(crVal).trim();
    if (Object.prototype.hasOwnProperty.call(CR_TO_XP, key)) {
      return CR_TO_XP[key];
    }
    var n = parseFloat(key.replace(',', '.'));
    if (!isNaN(n) && n >= 0) {
      var k = String(n);
      if (Object.prototype.hasOwnProperty.call(CR_TO_XP, k)) {
        return CR_TO_XP[k];
      }
    }
    return 0;
  }

  function calculateEncounterDifficulty(combatEntries, characters) {
    var entries = Array.isArray(combatEntries) ? combatEntries : (state.combat && state.combat.entries ? state.combat.entries : []);
    var pcs = Array.isArray(characters) && characters.length > 0 ? characters : state.characters;
    var pcCount = Math.max(1, pcs.length);

    var lowBudget = 0;
    var moderateBudget = 0;
    var highBudget = 0;
    for (var i = 0; i < pcs.length; i++) {
      var lvl = utils.clampNum(utils.toInt(pcs[i] && pcs[i].level, 1), 1, 20);
      var b = ENCOUNTER_BUDGETS_55E[lvl] || ENCOUNTER_BUDGETS_55E[1];
      lowBudget += b.low;
      moderateBudget += b.mod;
      highBudget += b.high;
    }
    if (pcs.length === 0) {
      lowBudget = ENCOUNTER_BUDGETS_55E[1].low;
      moderateBudget = ENCOUNTER_BUDGETS_55E[1].mod;
      highBudget = ENCOUNTER_BUDGETS_55E[1].high;
    }

    var totalXp = 0;
    var npcCount = 0;
    var unknownCrCount = 0;
    for (var j = 0; j < entries.length; j++) {
      var e = entries[j];
      if (!e || e.type === 'pc') continue;
      npcCount++;
      var xp = crToXp(e.cr);
      if (xp > 0 || String(e.cr || '').trim() === '0') {
        totalXp += xp;
      } else {
        unknownCrCount++;
      }
    }

    var difficulty = 'Trivial';
    if (npcCount === 0 || totalXp === 0) {
      difficulty = npcCount > 0 ? 'Sem ND' : 'Trivial';
    } else if (totalXp <= lowBudget) {
      difficulty = 'Baixo';
    } else if (totalXp <= moderateBudget) {
      difficulty = 'Moderado';
    } else if (totalXp <= highBudget) {
      difficulty = 'Alto';
    } else {
      difficulty = 'Mortal';
    }

    return {
      totalXp: totalXp,
      xpPerPc: pcCount > 0 ? Math.floor(totalXp / pcCount) : 0,
      npcCount: npcCount,
      unknownCrCount: unknownCrCount,
      pcCount: pcCount,
      lowBudget: lowBudget,
      moderateBudget: moderateBudget,
      highBudget: highBudget,
      difficulty: difficulty
    };
  }

  function detectDefaultSpellAbility(charObj) {
    if (charObj && charObj.spellAbility) return charObj.spellAbility;
    var cls = String(charObj && charObj.className ? charObj.className : '').toLowerCase();
    if (cls.indexOf('bardo') !== -1 || cls.indexOf('feiticeir') !== -1 || cls.indexOf('brux') !== -1 || cls.indexOf('paladin') !== -1) {
      return 'car';
    }
    if (cls.indexOf('clérig') !== -1 || cls.indexOf('clerig') !== -1 || cls.indexOf('druid') !== -1 || cls.indexOf('patrulh') !== -1 || cls.indexOf('guardi') !== -1 || cls.indexOf('monge') !== -1) {
      return 'sab';
    }
    return 'int';
  }

  function getSpellSaveDc(charObj, abilityKey) {
    var ab = abilityKey || detectDefaultSpellAbility(charObj);
    var score = charObj && charObj.abilities && charObj.abilities[ab] !== undefined ? charObj.abilities[ab] : 10;
    return 8 + getProfBonus(charObj) + utils.mod(score);
  }

  function getSpellAttackBonus(charObj, abilityKey) {
    var ab = abilityKey || detectDefaultSpellAbility(charObj);
    var score = charObj && charObj.abilities && charObj.abilities[ab] !== undefined ? charObj.abilities[ab] : 10;
    return getProfBonus(charObj) + utils.mod(score);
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
          var slotObj = {
            used: utils.toInt(raw.spellSlots[k].used, 0),
            max: utils.toInt(raw.spellSlots[k].max, 0)
          };
          if (k === 'pact') {
            slotObj.level = utils.clampNum(utils.toInt(raw.spellSlots[k].level, 1), 1, 9);
          }
          defSlots[k] = slotObj;
        }
      }
      c.spellSlots = defSlots;
    }
    return c;
  }

  function normalizeCombat(rawCombat) {
    var c = rawCombat && typeof rawCombat === 'object' ? rawCombat : {};
    var entries = Array.isArray(c.entries) ? c.entries : [];
    var rawIdx = utils.toInt(c.activeIndex, 0);
    var activeIndex = 0;
    if (entries.length === 0) {
      activeIndex = 0;
    } else if (rawIdx === -1) {
      activeIndex = -1;
    } else {
      activeIndex = utils.clampNum(rawIdx, 0, entries.length - 1);
    }
    return {
      round: Math.max(1, utils.toInt(c.round, 1)),
      activeIndex: activeIndex,
      entries: entries,
      timers: Array.isArray(c.timers) ? c.timers : []
    };
  }

  function save() {
    var payload = {
      characters: state.characters,
      combat: state.combat,
      diceLog: state.diceLog.slice(0, 40),
      chatLog: state.chatLog.slice(-100),
      lootChests: state.lootChests,
      shops: state.shops,
      encounterPresets: state.encounterPresets,
      homebrew: state.homebrew,
      handouts: state.handouts,
      journal: state.journal,
      worldTime: state.worldTime,
      clocks: state.clocks,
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
          state.combat = normalizeCombat(parsed.combat);
        }
        if (parsed && Array.isArray(parsed.diceLog)) {
          state.diceLog = parsed.diceLog.slice(0, 40);
        }
        if (parsed && Array.isArray(parsed.chatLog)) {
          state.chatLog = parsed.chatLog.slice(-100);
        } else {
          state.chatLog = [];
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
        if (parsed && parsed.worldTime) {
          state.worldTime = createDefaultWorldTime(parsed.worldTime);
        } else {
          state.worldTime = createDefaultWorldTime();
        }
        if (parsed && Array.isArray(parsed.clocks)) {
          state.clocks = parsed.clocks.map(createDefaultClock);
        } else {
          state.clocks = [];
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

  function addDiceRoll(rollObj, silent) {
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
    if (!silent) {
      save();
      emit('dice', rollObj);
    }
    return true;
  }

  function addChatMessage(msgObj, silent) {
    if (!msgObj || !msgObj.id) return false;
    for (var i = 0; i < state.chatLog.length; i++) {
      if (state.chatLog[i].id === msgObj.id) {
        return false;
      }
    }
    state.chatLog.push({
      id: msgObj.id,
      ts: msgObj.ts || Date.now(),
      senderId: msgObj.senderId || '',
      senderName: msgObj.senderName || 'Jogador',
      senderRole: msgObj.senderRole || 'player',
      target: msgObj.target || 'all',
      targetName: msgObj.targetName || '',
      text: String(msgObj.text || '')
    });
    state.chatLog.sort(function (a, b) {
      return (a.ts || 0) - (b.ts || 0);
    });
    if (state.chatLog.length > 100) {
      state.chatLog = state.chatLog.slice(state.chatLog.length - 100);
    }
    if (!silent) {
      save();
      emit('chat', msgObj);
    }
    return true;
  }

  function exportCharacterJson(charId) {
    var ch = getCharacterById(charId);
    if (!ch) return '';
    return JSON.stringify({
      kind: 'dnd55_character',
      version: 1,
      exportedAt: new Date().toISOString(),
      character: ch
    }, null, 2);
  }

  function importCharacterJson(jsonStr) {
    var parsed = JSON.parse(jsonStr);
    var rawChar = parsed && parsed.character ? parsed.character : (parsed && parsed.name && parsed.abilities ? parsed : null);
    if (!rawChar) {
      throw new Error('JSON de personagem inválido.');
    }
    var ch = normalizeCharacter(rawChar);
    if (!ch.id || getCharacterById(ch.id)) {
      ch.id = utils.uid('char');
    }
    ch.updatedAt = Date.now();
    state.characters.push(ch);
    state.settings.activeTab = ch.id;
    save();
    emit('change', { source: 'import_char', charId: ch.id });
    return ch;
  }

  function exportJson() {
    return JSON.stringify({
      version: 4,
      exportedAt: new Date().toISOString(),
      characters: state.characters,
      combat: state.combat,
      lootChests: state.lootChests,
      shops: state.shops,
      encounterPresets: state.encounterPresets,
      homebrew: state.homebrew,
      handouts: state.handouts,
      journal: state.journal,
      worldTime: state.worldTime,
      clocks: state.clocks,
      mapScenes: state.mapScenes,
      activeSceneId: state.activeSceneId,
      map: getActiveScene(),
      dmNotes: state.dmNotes
    }, null, 2);
  }

  function importJson(jsonStr) {
    var parsed = JSON.parse(jsonStr);
    if (!parsed || !Array.isArray(parsed.characters) || parsed.characters.length === 0) {
      throw new Error('Arquivo JSON inválido (lista de personagens ausente ou vazia).');
    }
    state.characters = parsed.characters.map(normalizeCharacter);
    if (parsed.combat && Array.isArray(parsed.combat.entries)) {
      state.combat = normalizeCombat(parsed.combat);
    } else {
      state.combat = { round: 1, activeIndex: 0, entries: [], timers: [] };
    }
    state.diceLog = Array.isArray(parsed.diceLog) ? parsed.diceLog.slice(0, 40) : [];
    state.chatLog = Array.isArray(parsed.chatLog) ? parsed.chatLog.slice(-100) : [];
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
    if (parsed.worldTime) {
      state.worldTime = createDefaultWorldTime(parsed.worldTime);
    }
    if (Array.isArray(parsed.clocks)) {
      state.clocks = parsed.clocks.map(createDefaultClock);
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
    if (!state.settings.myCharId || !getCharacterById(state.settings.myCharId)) {
      state.settings.myCharId = state.characters[0] ? state.characters[0].id : '';
    }
    save();
    emit('change', { source: 'import' });
  }

  function resetToExamples() {
    state.characters = createSeedCharacters();
    state.combat = { round: 1, activeIndex: 0, entries: [], timers: [] };
    state.diceLog = [];
    state.chatLog = [];
    state.lootChests = createSeedChests();
    state.shops = [];
    state.encounterPresets = createSeedPresets();
    state.homebrew = createSeedHomebrew();
    state.handouts = [];
    state.journal = [];
    state.worldTime = createDefaultWorldTime();
    state.clocks = [];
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
    XP_THRESHOLDS: XP_THRESHOLDS,
    CR_TO_XP: CR_TO_XP,
    data: state,
    createDefaultCharacter: createDefaultCharacter,
    normalizeCharacter: normalizeCharacter,
    normalizeCombat: normalizeCombat,
    createDefaultChest: createDefaultChest,
    normalizeChest: normalizeChest,
    createDefaultShop: createDefaultShop,
    normalizeShop: normalizeShop,
    createDefaultPreset: createDefaultPreset,
    createDefaultHomebrew: createDefaultHomebrew,
    createDefaultHandout: createDefaultHandout,
    createDefaultJournalEntry: createDefaultJournalEntry,
    createDefaultWorldTime: createDefaultWorldTime,
    createDefaultClock: createDefaultClock,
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
    getNextLevelXp: getNextLevelXp,
    crToXp: crToXp,
    calculateEncounterDifficulty: calculateEncounterDifficulty,
    detectDefaultSpellAbility: detectDefaultSpellAbility,
    getSpellSaveDc: getSpellSaveDc,
    getSpellAttackBonus: getSpellAttackBonus,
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
    addChatMessage: addChatMessage,
    exportCharacterJson: exportCharacterJson,
    importCharacterJson: importCharacterJson,
    exportJson: exportJson,
    importJson: importJson,
    resetToExamples: resetToExamples,
    on: on,
    emit: emit
  };
})(typeof window !== 'undefined' ? window : global);
