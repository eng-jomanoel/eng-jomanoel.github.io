/* ==========================================================================
   Cliente da API Open5e (Monstros, Magias, Itens Mágicos, Armas, Armaduras)
   Compatível com Safari 12.1 (iOS 12 / iPad Air 1) — CORS aberto
   ========================================================================== */
(function (root) {
  'use strict';

  var DND = root.DND = root.DND || {};
  var utils = DND.utils;
  var dice = DND.dice;

  var BASE_URL = 'https://api.open5e.com';

  var CATEGORIES = [
    { key: 'creatures', label: 'Monstros', placeholder: 'Ex: goblin, dragon, lobo...' },
    { key: 'spells', label: 'Magias', placeholder: 'Ex: fireball, cure, bola de fogo...' },
    { key: 'magicitems', label: 'Itens Mágicos & Poções', placeholder: 'Ex: potion, healing, anel, capa...' },
    { key: 'weapons', label: 'Armas', placeholder: 'Ex: longsword, bow, espada...' },
    { key: 'armor', label: 'Armaduras', placeholder: 'Ex: chain, plate, shield...' },
    { key: 'items', label: 'Equipamentos', placeholder: 'Ex: rope, torch, corda...' }
  ];

  var QUICK_EXAMPLES = {
    creatures: ['Goblin', 'Dragon', 'Skeleton', 'Wolf', 'Owlbear'],
    spells: ['Fireball', 'Cure Wounds', 'Magic Missile', 'Shield', 'Misty Step'],
    magicitems: ['Potion', 'Healing', 'Ring', 'Cloak', 'Bag of Holding'],
    weapons: ['Longsword', 'Shortbow', 'Dagger', 'Greataxe', 'Rapier'],
    armor: ['Chain', 'Plate', 'Leather', 'Shield'],
    items: ['Rope', 'Torch', 'Backpack', 'Rations']
  };

  // Dicionário PT-BR -> EN para ajudar buscas rápidas durante a sessão
  var PT_TO_EN_PHRASES = [
    ['bola de fogo', 'fireball'],
    ['misseis magicos', 'magic missile'],
    ['curar ferimentos', 'cure wounds'],
    ['pocao de cura', 'healing'],
    ['espada longa', 'longsword'],
    ['espada curta', 'shortsword'],
    ['arco longo', 'longbow'],
    ['arco curto', 'shortbow'],
    ['passo nebuloso', 'misty step'],
    ['manto da invisibilidade', 'invisibility'],
    ['cota de malha', 'chain mail'],
    ['armadura de placas', 'plate'],
    ['bolsa de carga', 'bag of holding']
  ];

  var PT_TO_EN_WORDS = {
    pocao: 'potion',
    pocoes: 'potion',
    cura: 'healing',
    curar: 'cure',
    espada: 'sword',
    arco: 'bow',
    adaga: 'dagger',
    machado: 'axe',
    martelo: 'hammer',
    lanca: 'spear',
    escudo: 'shield',
    armadura: 'armor',
    couro: 'leather',
    anel: 'ring',
    capa: 'cloak',
    manto: 'cloak',
    botas: 'boots',
    cajado: 'staff',
    varinha: 'wand',
    dragao: 'dragon',
    esqueleto: 'skeleton',
    lobo: 'wolf',
    aranha: 'spider',
    zumbi: 'zombie',
    vampiro: 'vampire',
    ogro: 'ogre',
    orc: 'orc',
    troll: 'troll',
    gigante: 'giant',
    fantasma: 'ghost',
    demonio: 'demon',
    diabo: 'devil',
    fogo: 'fire',
    gelo: 'ice',
    relampago: 'lightning',
    invisibilidade: 'invisibility',
    voo: 'fly',
    luz: 'light',
    escuro: 'darkness',
    corda: 'rope',
    tocha: 'torch',
    mochila: 'backpack',
    racao: 'rations',
    protecao: 'protection',
    resistencia: 'resistance'
  };

  var PT_PREPOSITIONS = {
    de: 'of',
    da: 'of',
    do: 'of',
    das: 'of',
    dos: 'of'
  };

  var _cache = {};

  function stripAccents(str) {
    return String(str || '')
      .toLowerCase()
      .replace(/[áàâãä]/g, 'a')
      .replace(/[éèêë]/g, 'e')
      .replace(/[íìîï]/g, 'i')
      .replace(/[óòôõö]/g, 'o')
      .replace(/[úùûü]/g, 'u')
      .replace(/ç/g, 'c')
      .trim();
  }

  function translateQueryPtToEn(rawQuery) {
    var original = String(rawQuery || '').trim();
    var norm = stripAccents(original);
    if (!norm) {
      return { query: '', translatedFrom: '' };
    }

    var i;
    for (i = 0; i < PT_TO_EN_PHRASES.length; i++) {
      if (norm === PT_TO_EN_PHRASES[i][0]) {
        return { query: PT_TO_EN_PHRASES[i][1], translatedFrom: original };
      }
    }

    if (PT_TO_EN_WORDS[norm]) {
      return { query: PT_TO_EN_WORDS[norm], translatedFrom: original };
    }

    // Tradução palavra por palavra preservando termos compostos
    var parts = norm.split(/\s+/);
    var outWords = [];
    var anyTranslated = false;
    for (i = 0; i < parts.length; i++) {
      var word = parts[i];
      if (!word) continue;
      if (PT_TO_EN_WORDS[word]) {
        outWords.push(PT_TO_EN_WORDS[word]);
        anyTranslated = true;
      } else if (PT_PREPOSITIONS[word]) {
        outWords.push(PT_PREPOSITIONS[word]);
      } else {
        outWords.push(word);
      }
    }
    if (anyTranslated && outWords.length > 0) {
      return { query: outWords.join(' '), translatedFrom: original };
    }

    return { query: original, translatedFrom: '' };
  }

  function buildSearchUrl(category, enQuery) {
    var q = encodeURIComponent(enQuery);
    if (category === 'creatures') {
      return BASE_URL + '/v2/creatures/?name__icontains=' + q + '&limit=15';
    }
    if (category === 'spells') {
      return BASE_URL + '/v2/spells/?name__icontains=' + q + '&limit=15';
    }
    if (category === 'magicitems') {
      return BASE_URL + '/v1/magicitems/?name__icontains=' + q + '&limit=15';
    }
    if (category === 'weapons') {
      return BASE_URL + '/v1/weapons/?search=' + q + '&limit=15';
    }
    if (category === 'armor') {
      return BASE_URL + '/v1/armor/?search=' + q + '&limit=15';
    }
    return BASE_URL + '/v2/items/?name__icontains=' + q + '&limit=15';
  }

  function getDocName(raw) {
    if (!raw) return '';
    if (raw.document && raw.document.display_name) return raw.document.display_name;
    if (raw.document && raw.document.name) return raw.document.name;
    if (raw.document__title) return raw.document__title;
    return 'SRD / Open5e';
  }

  function formatSizeType(raw) {
    var sz = raw && raw.size ? (raw.size.name || raw.size) : '';
    var tp = raw && raw.type ? (raw.type.name || raw.type) : '';
    if (sz && tp) return sz + ' ' + tp;
    return sz || tp || 'Criatura';
  }

  function normalizeResultItem(category, raw, idx) {
    var key = (raw && (raw.key || raw.slug || raw.name)) || (category + '_' + idx);
    var subtitle = '';
    var summary = '';

    if (category === 'creatures') {
      subtitle = 'ND ' + (raw.challenge_rating !== undefined ? raw.challenge_rating : '?') +
        ' • CA ' + (raw.armor_class !== undefined ? raw.armor_class : '?') +
        ' • PV ' + (raw.hit_points !== undefined ? raw.hit_points : '?') +
        ' • ' + formatSizeType(raw);
      if (raw.actions && raw.actions.length > 0) {
        summary = raw.actions.slice(0, 2).map(function (a) {
          return a.name + ': ' + String(a.desc || '').slice(0, 120);
        }).join('\n');
      }
    } else if (category === 'spells') {
      var lvlLabel = utils.toInt(raw.level, 0) === 0 ? 'Truque' : (raw.level + 'º Círculo');
      var sch = raw.school && raw.school.name ? raw.school.name : (raw.school || '');
      subtitle = lvlLabel + (sch ? ' • ' + sch : '') + (raw.casting_time ? ' • ' + raw.casting_time : '') + (raw.range_text ? ' • ' + raw.range_text : '');
      summary = String(raw.desc || '').slice(0, 240);
    } else if (category === 'magicitems') {
      subtitle = (raw.type || 'Item Mágico') + (raw.rarity ? ' • ' + raw.rarity : '') + (raw.requires_attunement ? ' • Sintonização' : '');
      summary = String(raw.desc || '').slice(0, 240);
    } else if (category === 'weapons') {
      var props = Array.isArray(raw.properties) ? raw.properties.join(', ') : '';
      subtitle = (raw.damage_dice || '—') + ' ' + (raw.damage_type || '') + (raw.cost ? ' • ' + raw.cost : '');
      summary = (raw.category || 'Arma') + (props ? ' — Propriedades: ' + props : '');
    } else if (category === 'armor') {
      subtitle = 'CA ' + (raw.ac_string || raw.base_ac || '?') + (raw.cost ? ' • ' + raw.cost : '');
      summary = (raw.category || 'Armadura') + (raw.stealth_disadvantage ? ' • Desvantagem em Furtividade' : '');
    } else {
      var catName = raw.category && raw.category.name ? raw.category.name : (raw.category || 'Equipamento');
      subtitle = catName + (raw.cost ? ' • ' + raw.cost : '') + (raw.weight ? ' • ' + raw.weight + ' ' + (raw.weight_unit || 'lb') : '');
      summary = String(raw.desc || '').slice(0, 240);
    }

    return {
      key: String(key),
      category: category,
      name: (raw && raw.name) || 'Sem Nome',
      subtitle: subtitle,
      source: getDocName(raw),
      summary: summary,
      raw: raw
    };
  }

  function fetchWithTimeout(url, timeoutMs) {
    var timerId = null;
    var timeoutPromise = new Promise(function (resolve, reject) {
      timerId = setTimeout(function () {
        reject(new Error('Tempo limite excedido (' + Math.round(timeoutMs / 1000) + 's).'));
      }, timeoutMs);
    });
    var fetchPromise = fetch(url).then(function (resp) {
      if (timerId) clearTimeout(timerId);
      return resp;
    }, function (err) {
      if (timerId) clearTimeout(timerId);
      throw err;
    });
    return Promise.race([fetchPromise, timeoutPromise]);
  }

  function search(category, rawQuery) {
    var tr = translateQueryPtToEn(rawQuery);
    if (!tr.query) {
      return Promise.resolve({
        results: [],
        queryUsed: '',
        translatedFrom: ''
      });
    }

    var cacheKey = category + '::' + tr.query.toLowerCase();
    if (_cache[cacheKey]) {
      return Promise.resolve({
        results: _cache[cacheKey],
        queryUsed: tr.query,
        translatedFrom: tr.translatedFrom
      });
    }

    var url = buildSearchUrl(category, tr.query);
    return fetchWithTimeout(url, 12000).then(function (resp) {
      if (!resp.ok) {
        throw new Error('Compêndio HTTP ' + resp.status);
      }
      return resp.json();
    }).then(function (json) {
      var list = Array.isArray(json && json.results) ? json.results : [];
      var normalized = [];
      for (var i = 0; i < list.length; i++) {
        normalized.push(normalizeResultItem(category, list[i], i));
      }
      _cache[cacheKey] = normalized;
      return {
        results: normalized,
        queryUsed: tr.query,
        translatedFrom: tr.translatedFrom
      };
    });
  }

  function toCombatEntry(rawCreature) {
    var m = rawCreature || {};
    var ab = m.ability_scores || {};
    var dex = ab.dexterity !== undefined ? ab.dexterity : (m.dexterity !== undefined ? m.dexterity : 10);
    var dexMod = utils.mod(dex);
    var initRoll = dice.rollFormula('1d20' + (dexMod === 0 ? '' : (dexMod > 0 ? '+' + dexMod : String(dexMod))), {
      roller: m.name || 'Monstro',
      label: 'Iniciativa'
    });

    var statLines = [];
    statLines.push(formatSizeType(m) + ' | ND ' + (m.challenge_rating !== undefined ? m.challenge_rating : '?') + ' | Fonte: ' + getDocName(m));
    if (ab.strength !== undefined) {
      statLines.push(
        'FOR ' + ab.strength + ' (' + utils.formatMod(utils.mod(ab.strength)) + ') | ' +
        'DES ' + ab.dexterity + ' (' + utils.formatMod(utils.mod(ab.dexterity)) + ') | ' +
        'CON ' + ab.constitution + ' (' + utils.formatMod(utils.mod(ab.constitution)) + ') | ' +
        'INT ' + ab.intelligence + ' (' + utils.formatMod(utils.mod(ab.intelligence)) + ') | ' +
        'SAB ' + ab.wisdom + ' (' + utils.formatMod(utils.mod(ab.wisdom)) + ') | ' +
        'CAR ' + ab.charisma + ' (' + utils.formatMod(utils.mod(ab.charisma)) + ')'
      );
    }
    var actions = Array.isArray(m.actions) ? m.actions : [];
    for (var i = 0; i < Math.min(4, actions.length); i++) {
      statLines.push('- ' + actions[i].name + ': ' + String(actions[i].desc || ''));
    }

    var hpMax = Math.max(1, utils.toInt(m.hit_points, 10));
    return {
      id: utils.uid('cmb'),
      name: m.name || 'Criatura',
      init: initRoll && !initRoll.error ? initRoll.total : 10,
      initBonus: dexMod,
      hp: hpMax,
      hpMax: hpMax,
      ac: Math.max(1, utils.toInt(m.armor_class, 12)),
      type: 'npc',
      charId: '',
      cr: m.challenge_rating !== undefined && m.challenge_rating !== null ? String(m.challenge_rating) : '',
      visibleToPlayers: true,
      showHpToPlayers: false,
      conditions: [],
      notes: statLines.join('\n')
    };
  }

  function toCharacterSpell(rawSpell) {
    var s = rawSpell || {};
    var lvl = utils.toInt(s.level, 0);
    var sch = s.school && s.school.name ? s.school.name : (s.school || '');
    var cat = (lvl === 0 ? 'Truque' : 'Magia ' + lvl + 'º Círculo') + (sch ? ' (' + sch + ')' : '');
    var meta = [];
    if (s.casting_time) meta.push('Tempo: ' + s.casting_time);
    if (s.range_text || s.range) meta.push('Alcance: ' + (s.range_text || s.range));
    if (s.duration) meta.push('Duração: ' + s.duration);
    if (s.concentration) meta.push('Concentração');
    if (s.ritual) meta.push('Ritual');

    var desc = (meta.length ? meta.join(' | ') + '\n\n' : '') + (s.desc || '');
    if (s.higher_level) {
      desc += '\n\nEm Níveis Superiores: ' + s.higher_level;
    }

    return {
      id: utils.uid('feat'),
      name: s.name || 'Magia',
      category: cat,
      uses: 0,
      maxUses: 0,
      recharge: s.concentration ? 'Concentração' : (s.casting_time || 'Ação'),
      description: desc
    };
  }

  function toInventoryItem(rawItem, category) {
    var r = rawItem || {};
    if (category === 'magicitems') {
      var rarity = r.rarity ? String(r.rarity) : 'Mágico';
      var itemType = r.type ? String(r.type) : 'Item';
      var requiresAttune = Boolean(r.requires_attunement && String(r.requires_attunement).toLowerCase() !== 'false');
      var descText = String(r.desc || '').slice(0, 600);
      var itemNotes = requiresAttune ? ('Requer sintonização.' + (descText ? ' ' + descText : '')) : descText;
      return {
        id: utils.uid('inv'),
        name: r.name || 'Item Mágico',
        qty: 1,
        tag: itemType + ' (' + rarity + ')',
        attuned: false,
        notes: itemNotes
      };
    }
    if (category === 'weapons') {
      var props = Array.isArray(r.properties) ? r.properties.join(', ') : '';
      return {
        id: utils.uid('inv'),
        name: r.name || 'Arma',
        qty: 1,
        tag: 'Arma',
        attuned: false,
        notes: 'Dano: ' + (r.damage_dice || '—') + ' ' + (r.damage_type || '') +
          (props ? ' | ' + props : '') + (r.cost ? ' | Valor: ' + r.cost : '')
      };
    }
    if (category === 'armor') {
      return {
        id: utils.uid('inv'),
        name: r.name || 'Armadura',
        qty: 1,
        tag: r.category || 'Armadura',
        attuned: false,
        notes: 'CA: ' + (r.ac_string || r.base_ac || '?') +
          (r.strength_requirement ? ' | FOR mín: ' + r.strength_requirement : '') +
          (r.stealth_disadvantage ? ' | Desv. Furtividade' : '') +
          (r.cost ? ' | Valor: ' + r.cost : '')
      };
    }
    var catName = r.category && r.category.name ? r.category.name : (r.category || 'Equipamento');
    return {
      id: utils.uid('inv'),
      name: r.name || 'Equipamento',
      qty: 1,
      tag: String(catName),
      attuned: false,
      notes: (r.cost ? 'Valor: ' + r.cost + ' | ' : '') + String(r.desc || '').slice(0, 450)
    };
  }

  function toLootItem(rawItem, category) {
    var inv = toInventoryItem(rawItem, category);
    return {
      id: utils.uid('loot'),
      name: inv.name,
      qty: 1,
      tag: inv.tag,
      notes: inv.notes,
      weight: 1,
      claimedBy: ''
    };
  }

  function toCharacterAttack(rawWeapon) {
    var w = rawWeapon || {};
    var props = Array.isArray(w.properties) ? w.properties.join(', ') : '';
    return {
      id: utils.uid('atk'),
      name: w.name || 'Arma',
      bonus: '+0',
      damage: w.damage_dice || '1d6',
      mastery: props,
      notes: (w.damage_type || '') + (w.cost ? ' • ' + w.cost : '')
    };
  }

  DND.compendium = {
    CATEGORIES: CATEGORIES,
    QUICK_EXAMPLES: QUICK_EXAMPLES,
    search: search,
    toCombatEntry: toCombatEntry,
    toCharacterSpell: toCharacterSpell,
    toInventoryItem: toInventoryItem,
    toLootItem: toLootItem,
    toCharacterAttack: toCharacterAttack
  };
})(typeof window !== 'undefined' ? window : global);
