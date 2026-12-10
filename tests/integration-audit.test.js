/* ==========================================================================
   Auditoria Integrada do Repositorio — Grimorio da Mesa (D&D 5.5e)
   Cobre:
     1. Integridade de Assets, Scripts e Sintaxe JS (index.html + vm.Script)
     2. Auditoria Estatica Safari 12.1 / ES2017 (todos js/*.js e css/*.css)
     3. Round-Trip de Persistencia de Campanha e Personagem (export/import JSON)
     4. Privacidade por Papel e Sanitizacao (DND.sync)
     5. Auditoria de Escape XSS e Resiliencia a Payloads Hostis
   Execucao: node tests/integration-audit.test.js
   ========================================================================== */
(function () {
  'use strict';

  var assert = require('assert');
  var fs = require('fs');
  var path = require('path');
  var vm = require('vm');

  var REPO_ROOT = path.join(__dirname, '..');
  var JS_DIR = path.join(REPO_ROOT, 'js');
  var CSS_DIR = path.join(REPO_ROOT, 'css');
  var INDEX_HTML_PATH = path.join(REPO_ROOT, 'index.html');

  var passedChecks = 0;
  var auditFindings = [];

  function recordPass(label) {
    passedChecks += 1;
    console.log('  OK - ' + label);
  }

  function recordFinding(location, summary) {
    auditFindings.push({ location: location, summary: summary });
    console.log('  [AUDIT FINDING] ' + location + ': ' + summary);
  }

  function stripCssCommentsPreserveLines(cssText) {
    return String(cssText || '').replace(/\/\*[\s\S]*?\*\//g, function (match) {
      return match.replace(/[^\n]/g, ' ');
    });
  }

  function findLineNumber(text, index) {
    var prefix = text.slice(0, index);
    var lines = prefix.split(/\r?\n/);
    return lines.length;
  }

  // Shim de localStorage em memoria para testes deterministas em Node
  var memStorage = {};
  global.localStorage = {
    getItem: function (k) {
      return Object.prototype.hasOwnProperty.call(memStorage, k) ? memStorage[k] : null;
    },
    setItem: function (k, v) {
      memStorage[k] = String(v);
    },
    removeItem: function (k) {
      delete memStorage[k];
    },
    clear: function () {
      memStorage = {};
    }
  };

  console.log('=== Auditoria Integrada — Grimorio da Mesa (D&D 5.5e) ===');

  // =========================================================================
  // 1. INTEGRIDADE DE ASSETS, SCRIPTS E SINTAXE JS
  // =========================================================================
  console.log('\n[1/5] Integridade de Assets & Scripts');

  assert.strictEqual(fs.existsSync(INDEX_HTML_PATH), true, 'index.html deve existir na raiz');
  var indexHtml = fs.readFileSync(INDEX_HTML_PATH, 'utf8');

  // Extrai todos os <script src="...">
  var scriptRefs = [];
  var scriptRe = /<script\b[^>]*\bsrc=["']([^"']+)["'][^>]*>/gi;
  var sm;
  while ((sm = scriptRe.exec(indexHtml)) !== null) {
    scriptRefs.push(sm[1]);
  }
  assert.ok(scriptRefs.length >= 20, 'index.html deve declarar os scripts da aplicacao');

  var seenScripts = {};
  for (var si = 0; si < scriptRefs.length; si++) {
    var srcRel = scriptRefs[si];
    if (/^https?:\/\//i.test(srcRel)) continue;
    assert.strictEqual(
      Object.prototype.hasOwnProperty.call(seenScripts, srcRel),
      false,
      'Script duplicado em index.html: ' + srcRel
    );
    seenScripts[srcRel] = true;
    var absScript = path.join(REPO_ROOT, srcRel);
    assert.strictEqual(fs.existsSync(absScript), true, 'Script ausente no disco: ' + srcRel);
    assert.ok(fs.statSync(absScript).size > 0, 'Script vazio no disco: ' + srcRel);
  }
  recordPass('Todos os ' + scriptRefs.length + ' <script src="..."> de index.html existem e nao sao duplicados');

  // Verifica ordem critica de carregamento (utils -> state -> sync -> ... -> app)
  var idxUtils = scriptRefs.indexOf('js/utils.js');
  var idxState = scriptRefs.indexOf('js/state.js');
  var idxMqtt = scriptRefs.indexOf('js/mqtt-lite.js');
  var idxSync = scriptRefs.indexOf('js/sync.js');
  var idxApp = scriptRefs.indexOf('js/app.js');
  assert.ok(idxUtils !== -1 && idxState !== -1 && idxMqtt !== -1 && idxSync !== -1 && idxApp !== -1, 'Scripts essenciais devem estar em index.html');
  assert.ok(idxUtils < idxState && idxState < idxSync && idxMqtt < idxSync, 'Ordem utils -> state/mqtt -> sync violada');
  assert.strictEqual(idxApp, scriptRefs.length - 1, 'js/app.js deve ser o ultimo script em index.html');
  recordPass('Ordem critica de scripts em index.html verificada (utils -> state/mqtt -> sync -> ... -> app)');

  // Extrai todos os <link rel="stylesheet" href="..."> (em qualquer ordem de atributos)
  var cssRefs = [];
  var linkRe = /<link\b[^>]*>/gi;
  var lm;
  while ((lm = linkRe.exec(indexHtml)) !== null) {
    var tag = lm[0];
    if (/\brel=["']stylesheet["']/i.test(tag)) {
      var hm = /\bhref=["']([^"']+)["']/i.exec(tag);
      assert.ok(hm && hm[1], 'Tag <link rel="stylesheet"> sem href: ' + tag);
      cssRefs.push(hm[1]);
    } else if (/\brel=["']manifest["']/i.test(tag)) {
      var mm = /\bhref=["']([^"']+)["']/i.exec(tag);
      if (mm && mm[1] && !/^https?:\/\//i.test(mm[1])) {
        var absManifest = path.join(REPO_ROOT, mm[1]);
        assert.strictEqual(fs.existsSync(absManifest), true, 'Manifest ausente no disco: ' + mm[1]);
        JSON.parse(fs.readFileSync(absManifest, 'utf8'));
      }
    }
  }
  assert.ok(cssRefs.length >= 3, 'index.html deve declarar pelo menos 3 folhas de estilo');
  for (var ci = 0; ci < cssRefs.length; ci++) {
    var cssRel = cssRefs[ci];
    if (/^https?:\/\//i.test(cssRel)) continue;
    var absCss = path.join(REPO_ROOT, cssRel);
    assert.strictEqual(fs.existsSync(absCss), true, 'CSS ausente no disco: ' + cssRel);
    assert.ok(fs.statSync(absCss).size > 0, 'CSS vazio no disco: ' + cssRel);
  }
  recordPass('Todos os ' + cssRefs.length + ' <link rel="stylesheet"> e manifest.json existem e sao validos');

  // Valida sintaxe via vm.Script para TODOS os js/*.js do repositorio e garante zero scripts orfaos
  var jsFiles = fs.readdirSync(JS_DIR).filter(function (f) { return /\.js$/i.test(f); }).sort();
  assert.strictEqual(jsFiles.length, 22, 'Diretorio js/ deve conter exatamente os 22 modulos core enxutos');
  assert.strictEqual(scriptRefs.length, jsFiles.length, 'Cada arquivo em js/*.js deve estar carregado em index.html (sem orfaos)');
  for (var jfi = 0; jfi < jsFiles.length; jfi++) {
    var jfName = jsFiles[jfi];
    assert.strictEqual(seenScripts['js/' + jfName], true, 'Script orfao em js/ nao referenciado em index.html: js/' + jfName);
    var jfPath = path.join(JS_DIR, jfName);
    var jfCode = fs.readFileSync(jfPath, 'utf8');
    try {
      new vm.Script(jfCode, { filename: 'js/' + jfName });
    } catch (syntaxErr) {
      assert.fail('Erro de sintaxe em js/' + jfName + ': ' + syntaxErr.message);
    }
  }
  recordPass('Sintaxe validada via vm.Script e zero scripts orfaos em todos os ' + jsFiles.length + ' arquivos js/*.js');

  // =========================================================================
  // 2. AUDITORIA ESTATICA SAFARI 12.1 / ES2017 (JS & CSS)
  // =========================================================================
  console.log('\n[2/5] Auditoria Estatica Safari 12.1 / ES2017');

  var BANNED_JS_PATTERNS = [
    { name: 'optional chaining (?.)', re: /\?\.(?!\d)/g },
    { name: 'nullish coalescing (??)', re: /\?\?/g },
    { name: 'String.prototype.replaceAll', re: /\.replaceAll\s*\(/g },
    { name: 'Array/String.prototype.at', re: /\.at\s*\(/g },
    { name: 'Object.hasOwn', re: /\bObject\.hasOwn\b/g },
    { name: 'Object.fromEntries', re: /\bObject\.fromEntries\b/g },
    { name: 'structuredClone', re: /\bstructuredClone\b/g },
    { name: 'crypto.randomUUID / randomUUID', re: /\brandomUUID\b/g },
    { name: 'AbortSignal', re: /\bAbortSignal\b/g },
    { name: 'PointerEvent', re: /\bPointerEvent\b/g },
    { name: 'Canvas roundRect', re: /\broundRect\b/g },
    { name: 'backdrop-filter', re: /backdrop-filter/gi },
    { name: '<dialog> element', re: /<dialog\b/gi },
    { name: 'String.prototype.matchAll', re: /\.matchAll\s*\(/g },
    { name: 'Promise.allSettled', re: /\.allSettled\s*\(/g },
    { name: 'RegExp lookbehind', re: /\(\?<[=!]/g }
  ];

  var jsViolations = [];
  for (var jsi = 0; jsi < jsFiles.length; jsi++) {
    var jName = jsFiles[jsi];
    var jContent = fs.readFileSync(path.join(JS_DIR, jName), 'utf8');
    for (var bji = 0; bji < BANNED_JS_PATTERNS.length; bji++) {
      var pat = BANNED_JS_PATTERNS[bji];
      pat.re.lastIndex = 0;
      var mJs;
      while ((mJs = pat.re.exec(jContent)) !== null) {
        var ln = findLineNumber(jContent, mJs.index);
        jsViolations.push('js/' + jName + ':' + ln + ' -> ' + pat.name + ' (' + mJs[0] + ')');
      }
    }
  }
  assert.strictEqual(
    jsViolations.length,
    0,
    'Padroes JS incompativeis com Safari 12.1 encontrados:\n  ' + jsViolations.join('\n  ')
  );
  recordPass('Zero padroes JS banidos (ES2018+/modernos) em todos os ' + jsFiles.length + ' arquivos js/*.js');

  var cssFiles = fs.readdirSync(CSS_DIR).filter(function (f) { return /\.css$/i.test(f); }).sort();
  assert.ok(cssFiles.length >= 3, 'Diretorio css/ deve conter as folhas de estilo');

  var BANNED_CSS_PATTERNS = [
    { name: 'backdrop-filter', re: /backdrop-filter/gi },
    { name: 'aspect-ratio', re: /\baspect-ratio\b/gi },
    { name: 'clamp()', re: /\bclamp\s*\(/gi },
    { name: ':has()', re: /:has\s*\(/gi },
    { name: ':is()', re: /:is\s*\(/gi },
    { name: ':where()', re: /:where\s*\(/gi },
    { name: 'color-mix()', re: /\bcolor-mix\s*\(/gi },
    { name: 'accent-color', re: /\baccent-color\b/gi },
    { name: 'bare gap: (fora de grid-gap:)', re: /(^|[;{\s])gap\s*:/gim }
  ];

  var cssViolations = [];
  for (var csi = 0; csi < cssFiles.length; csi++) {
    var cName = cssFiles[csi];
    var cRaw = fs.readFileSync(path.join(CSS_DIR, cName), 'utf8');
    var cClean = stripCssCommentsPreserveLines(cRaw);
    for (var bci = 0; bci < BANNED_CSS_PATTERNS.length; bci++) {
      var cPat = BANNED_CSS_PATTERNS[bci];
      cPat.re.lastIndex = 0;
      var mCss;
      while ((mCss = cPat.re.exec(cClean)) !== null) {
        var cLn = findLineNumber(cClean, mCss.index);
        cssViolations.push('css/' + cName + ':' + cLn + ' -> ' + cPat.name + ' (' + mCss[0].trim() + ')');
      }
    }
  }
  assert.strictEqual(
    cssViolations.length,
    0,
    'Recursos CSS incompativeis com Safari 12.1 encontrados:\n  ' + cssViolations.join('\n  ')
  );
  recordPass('Zero recursos CSS banidos em todos os ' + cssFiles.length + ' arquivos css/*.css (ignorando comentarios)');

  // =========================================================================
  // 3. ROUND-TRIP DE PERSISTENCIA DE CAMPANHA E PERSONAGEM
  // =========================================================================
  console.log('\n[3/5] Round-Trip de Persistencia (Campanha & Personagem)');

  require(path.join(JS_DIR, 'utils.js'));
  require(path.join(JS_DIR, 'dice.js'));
  require(path.join(JS_DIR, 'state.js'));
  require(path.join(JS_DIR, 'mqtt-lite.js'));

  // Intercepta MqttClient antes de carregar sync.js para capturar envelopes sem rede real
  var publishedPackets = [];
  var lastMockMqttClient = null;
  var OrigMqttClient = global.DND.MqttLite.MqttClient;
  global.DND.MqttLite.MqttClient = function MockMqttClient(opts) {
    this.opts = opts || {};
    this.isConnected = false;
    this.subscribedTopics = [];
    lastMockMqttClient = this;
  };
  global.DND.MqttLite.MqttClient.prototype.subscribe = function (topic) {
    this.subscribedTopics.push(topic);
  };
  global.DND.MqttLite.MqttClient.prototype.connect = function () {
    this.isConnected = true;
  };
  global.DND.MqttLite.MqttClient.prototype.publish = function (topic, payload) {
    publishedPackets.push({ topic: topic, raw: payload, parsed: JSON.parse(payload) });
    return true;
  };
  global.DND.MqttLite.MqttClient.prototype.disconnect = function () {
    this.isConnected = false;
  };

  require(path.join(JS_DIR, 'sync.js'));
  global.DND.MqttLite.MqttClient = OrigMqttClient;

  var DND = global.DND;
  var utils = DND.utils;
  var stateMod = DND.state;
  var syncMod = DND.sync;

  // Popula estado completo da campanha
  var char1 = stateMod.createDefaultCharacter({
    id: 'char_rt_1',
    name: 'Thalion Escudoverde',
    playerName: 'Joao',
    avatar: 'https://example.com/thalion.png',
    className: 'Paladino (Devocao)',
    species: 'Elfo',
    background: 'Nobre',
    level: 7,
    xp: 25400,
    profOverride: null,
    heroicInspiration: true,
    spellAbility: 'car',
    hp: 54,
    hpMax: 62,
    hpTemp: 8,
    ac: 20,
    initBonus: 2,
    speed: '10,5 m',
    hitDice: '7d10',
    hitDiceUsed: 2,
    deathSaves: { ok: 1, fail: 0 },
    exhaustion: 1,
    conditions: ['Amedrontado'],
    concentration: { active: true, spell: 'Bencao' },
    abilities: { for: 18, des: 12, con: 16, int: 10, sab: 13, car: 16 },
    saves: { for: 0, des: 0, con: 0, int: 0, sab: 1, car: 1 },
    attacks: [
      { id: 'atk_rt_1', name: 'Espada Solar', bonus: '+7', damage: '1d8+4', mastery: 'Seiva (Sap)', notes: 'Luz radiante 6m' }
    ],
    features: [
      { id: 'feat_rt_1', name: 'Destruicao Divina', category: 'Classe', uses: 3, maxUses: 4, recharge: 'Descanso Longo', description: '+2d8 radiante' }
    ],
    currency: { pc: 12, pp: 34, pe: 5, po: 420, pl: 3 },
    inventory: [
      { id: 'inv_rt_1', name: 'Armadura de Placas', qty: 1, tag: 'Armadura', attuned: false, notes: 'CA 18' },
      { id: 'inv_rt_2', name: 'Amuleto Sagrado', qty: 1, tag: 'Magico', attuned: true, notes: '+1 em salvaguardas' }
    ],
    proficiencies: 'Todas as armaduras, Escudos, Armas Simples e Marciais, Ferramentas de Ferreiro',
    languages: 'Comum, Elfico, Celestial, Draconico',
    notes: 'Jurou proteger o vale.'
  });
  char1.skills.atletismo = 1;
  char1.skills.persuasao = 2;
  char1.spellSlots['1'] = { used: 1, max: 4 };
  char1.spellSlots['2'] = { used: 2, max: 3 };
  char1.spellSlots.pact = { used: 1, max: 2, level: 3 };

  var char2 = stateMod.createDefaultCharacter({
    id: 'char_rt_2',
    name: 'Nyssa Brumaluz',
    className: 'Cleriga (Luz)',
    species: 'Ana',
    level: 7,
    xp: 24100,
    spellAbility: 'sab',
    proficiencies: 'Armaduras medias, Escudos, Armas Simples',
    languages: 'Comum, Anao, Primordial',
    notes: 'Guarda o fogo eterno.'
  });

  stateMod.data.characters = [char1, char2];
  stateMod.data.combat = {
    round: 4,
    activeIndex: 1,
    entries: [
      { id: 'cmb_pc_1', name: 'Thalion Escudoverde', init: 19, type: 'pc', charId: 'char_rt_1', hp: 54, hpMax: 62, ac: 20, visibleToPlayers: true, showHpToPlayers: true, conditions: [], notes: '' },
      { id: 'cmb_npc_1', name: 'Cavaleiro Sombrio', init: 15, type: 'npc', charId: '', hp: 90, hpMax: 112, ac: 18, cr: '6', visibleToPlayers: true, showHpToPlayers: false, conditions: ['Envenenado'], notes: 'Fraqueza a radiante' },
      { id: 'cmb_npc_2', name: 'Goblin Batedor', init: 11, type: 'npc', charId: '', hp: 10, hpMax: 10, ac: 15, cr: '1/4', visibleToPlayers: false, showHpToPlayers: false, conditions: [], notes: 'Escondido no pilar' }
    ],
    timers: [{ id: 'tmr_1', name: 'Bencao', roundsLeft: 7 }]
  };
  stateMod.data.worldTime = {
    day: 14,
    hour: 21,
    minute: 45,
    weather: 'Tempestade',
    location: 'Cidadela de Ferro',
    moonPhase: 'Cheia'
  };
  stateMod.data.clocks = [
    stateMod.createDefaultClock({ id: 'clk_rt_1', title: 'Ritual do Eclipse', segments: 8, filled: 5, kind: 'threat', visibleToPlayers: true, notes: 'Nota interna DM' }),
    stateMod.createDefaultClock({ id: 'clk_rt_2', title: 'Traicao da Guarda', segments: 6, filled: 2, kind: 'threat', visibleToPlayers: false, notes: 'Segredo absoluto' })
  ];
  var scene1 = stateMod.createDefaultMap({
    id: 'scene_rt_1',
    name: 'Salao do Trono',
    cols: 20,
    rows: 14,
    theme: 'dungeon',
    seed: 777,
    tokens: [
      { id: 'tok_rt_1', name: 'Thalion', charId: 'char_rt_1', type: 'pc', x: 3, y: 4, size: 1, color: '#C89B3C', visibleToPlayers: true },
      { id: 'tok_rt_2', name: 'Espiao Oculto', charId: '', type: 'npc', x: 10, y: 8, size: 1, color: '#C2413B', visibleToPlayers: false }
    ],
    props: [
      { id: 'prop_rt_1', kind: 'door_closed', x: 5, y: 5, visibleToPlayers: true },
      { id: 'prop_rt_2', kind: 'trap', x: 6, y: 5, visibleToPlayers: false }
    ],
    fogCells: ['1,1', '2,2'],
    strokes: [{ id: 'str_1', color: '#ff0000', points: [{ x: 1, y: 1 }, { x: 2, y: 2 }] }],
    aoeTemplates: [{ id: 'aoe_1', shape: 'circle', x: 8, y: 6, radius: 3 }]
  });
  var scene2 = stateMod.createDefaultMap({
    id: 'scene_rt_2',
    name: 'Cripta Subterranea',
    cols: 16,
    rows: 12,
    theme: 'dungeon',
    seed: 999
  });
  stateMod.data.mapScenes = [scene1, scene2];
  stateMod.data.activeSceneId = 'scene_rt_1';
  stateMod.data.map = scene1;

  stateMod.data.lootChests = [
    stateMod.createDefaultChest({
      id: 'chest_rt_1',
      name: 'Cofre Real',
      revealed: true,
      coins: { pc: 5, pp: 20, pe: 2, po: 150, pl: 1 },
      items: [{ id: 'li_1', name: 'Pocao Superior', qty: 2, tag: 'Consumivel', notes: '4d4+4 PV', weight: 1, claimedBy: 'Thalion' }]
    })
  ];
  stateMod.data.shops = [
    stateMod.createDefaultShop({
      id: 'shop_rt_1',
      name: 'Forja de Durin',
      revealed: true,
      items: [{ id: 'si_1', name: 'Escudo +1', qty: 1, pricePo: 500, pricePp: 0, tag: 'Armadura', notes: '+3 CA total' }]
    })
  ];
  stateMod.data.journal = [
    stateMod.createDefaultJournalEntry({ id: 'jrn_rt_1', author: 'Joao', category: 'Missao', title: 'Resgatar o Conselheiro', text: 'Encontrado na ala leste.', done: true })
  ];
  stateMod.data.homebrew = [
    stateMod.createDefaultHomebrew({ id: 'hb_rt_1', category: 'spells', name: 'Lanca Solar Custom', stats: { level: 3 }, notes: '6d6 radiante em linha.' })
  ];
  stateMod.data.handouts = [
    stateMod.createDefaultHandout({ id: 'hnd_rt_1', title: 'Selo Quebrado', imageUrl: 'https://example.com/selo.png', text: 'Runas antigas.', shown: true, shownAt: 1700000000000 })
  ];
  stateMod.data.dmNotes = [
    { id: 'dm_rt_1', title: 'Segredos', content: 'O conselheiro e um doppelganger.' }
  ];

  // Export -> Reset -> Import
  var campaignJson = stateMod.exportJson();
  assert.ok(campaignJson.length > 100, 'exportJson deve gerar JSON nao vazio');

  stateMod.resetToExamples();
  assert.notStrictEqual(stateMod.data.worldTime.day, 14, 'resetToExamples deve limpar worldTime antes do import');
  assert.strictEqual(stateMod.data.combat.entries.length, 0, 'resetToExamples deve limpar combate');

  stateMod.importJson(campaignJson);

  // Verificacoes de fidelidade da campanha
  assert.strictEqual(stateMod.data.characters.length, 2, 'Deve restaurar 2 personagens');
  var rChar1 = stateMod.getCharacterById('char_rt_1');
  var rChar2 = stateMod.getCharacterById('char_rt_2');
  assert.ok(rChar1 && rChar2, 'Ambos personagens devem ser encontrados por ID');
  assert.strictEqual(rChar1.name, 'Thalion Escudoverde');
  assert.strictEqual(rChar1.xp, 25400, 'xp deve ser preservado');
  assert.strictEqual(rChar1.spellAbility, 'car', 'spellAbility deve ser preservado');
  assert.strictEqual(rChar1.proficiencies, char1.proficiencies, 'proficiencies deve ser preservado');
  assert.strictEqual(rChar1.languages, char1.languages, 'languages deve ser preservado');
  assert.strictEqual(rChar1.heroicInspiration, true);
  assert.strictEqual(rChar1.hitDiceUsed, 2);
  assert.strictEqual(rChar1.exhaustion, 1);
  assert.strictEqual(rChar1.concentration.active, true);
  assert.strictEqual(rChar1.concentration.spell, 'Bencao');
  assert.strictEqual(rChar1.spellSlots['2'].used, 2);
  assert.strictEqual(rChar1.spellSlots.pact.level, 3);
  assert.strictEqual(rChar1.skills.persuasao, 2);
  assert.strictEqual(rChar1.attacks.length, 1);
  assert.strictEqual(rChar1.features.length, 1);
  assert.strictEqual(rChar1.inventory.length, 2);
  assert.strictEqual(rChar1.currency.po, 420);
  assert.strictEqual(rChar2.spellAbility, 'sab');
  assert.strictEqual(rChar2.xp, 24100);

  assert.strictEqual(stateMod.data.combat.round, 4);
  assert.strictEqual(stateMod.data.combat.activeIndex, 1);
  assert.strictEqual(stateMod.data.combat.entries.length, 3);
  assert.strictEqual(stateMod.data.combat.entries[1].cr, '6', 'cr em combat.entries deve ser preservado');
  assert.strictEqual(stateMod.data.combat.entries[2].cr, '1/4', 'cr fracionario em combat.entries deve ser preservado');
  assert.strictEqual(stateMod.data.combat.timers.length, 1);

  assert.deepStrictEqual(stateMod.data.worldTime, {
    day: 14,
    hour: 21,
    minute: 45,
    weather: 'Tempestade',
    location: 'Cidadela de Ferro',
    moonPhase: 'Cheia'
  });

  assert.strictEqual(stateMod.data.clocks.length, 2);
  assert.strictEqual(stateMod.data.clocks[0].filled, 5);
  assert.strictEqual(stateMod.data.clocks[1].visibleToPlayers, false);

  assert.strictEqual(stateMod.data.mapScenes.length, 2);
  assert.strictEqual(stateMod.data.activeSceneId, 'scene_rt_1');
  assert.strictEqual(stateMod.data.map.tokens.length, 2);
  assert.strictEqual(stateMod.data.map.props.length, 2);
  assert.strictEqual(stateMod.data.map.fogCells.length, 2);
  assert.strictEqual(stateMod.data.map.strokes.length, 1);
  assert.strictEqual(stateMod.data.map.aoeTemplates.length, 1);

  assert.strictEqual(stateMod.data.lootChests.length, 1);
  assert.strictEqual(stateMod.data.lootChests[0].coins.po, 150);
  assert.strictEqual(stateMod.data.lootChests[0].items[0].claimedBy, 'Thalion');

  assert.strictEqual(stateMod.data.shops.length, 1);
  assert.strictEqual(stateMod.data.shops[0].items[0].pricePo, 500);

  assert.strictEqual(stateMod.data.journal.length, 1);
  assert.strictEqual(stateMod.data.journal[0].done, true);

  assert.strictEqual(stateMod.data.homebrew.length, 1);
  assert.strictEqual(stateMod.data.homebrew[0].name, 'Lanca Solar Custom');

  assert.strictEqual(stateMod.data.handouts.length, 1);
  assert.strictEqual(stateMod.data.handouts[0].shown, true);
  assert.strictEqual(stateMod.data.handouts[0].imageUrl, 'https://example.com/selo.png');

  assert.strictEqual(stateMod.data.dmNotes[0].content, 'O conselheiro e um doppelganger.');

  assert.throws(function () {
    stateMod.importJson('{"notCharacters":true}');
  }, /inv/i, 'importJson deve rejeitar JSON sem lista de personagens');

  recordPass('exportJson() -> importJson() preserva todos os campos da campanha (incl. xp, spellAbility, proficiencies, languages, combat cr, worldTime, clocks, mapScenes, lootChests, shops, journal, homebrew, handouts)');

  // Character export/import round-trip (IDs nao colidentes + preservacao completa)
  var exportedCharJson = stateMod.exportCharacterJson('char_rt_1');
  assert.ok(exportedCharJson.length > 50, 'exportCharacterJson deve retornar JSON valido');
  var dupChar1 = stateMod.importCharacterJson(exportedCharJson);
  var dupChar2 = stateMod.importCharacterJson(exportedCharJson);

  assert.ok(dupChar1 && dupChar2, 'importCharacterJson deve retornar o personagem importado');
  assert.notStrictEqual(dupChar1.id, 'char_rt_1', 'importCharacterJson deve gerar novo ID quando ID ja existe');
  assert.notStrictEqual(dupChar2.id, 'char_rt_1', 'Segunda importacao nao pode colidir com original');
  assert.notStrictEqual(dupChar2.id, dupChar1.id, 'Importacoes consecutivas devem gerar IDs unicos');

  var fieldsToMatch = [
    'name', 'playerName', 'avatar', 'className', 'species', 'background',
    'level', 'xp', 'heroicInspiration', 'spellAbility', 'hp', 'hpMax',
    'hpTemp', 'ac', 'initBonus', 'speed', 'hitDice', 'hitDiceUsed',
    'exhaustion', 'proficiencies', 'languages', 'notes'
  ];
  for (var fi = 0; fi < fieldsToMatch.length; fi++) {
    var fKey = fieldsToMatch[fi];
    assert.strictEqual(dupChar1[fKey], char1[fKey], 'Campo de personagem perdido no round-trip: ' + fKey);
  }
  assert.deepStrictEqual(dupChar1.abilities, char1.abilities);
  assert.deepStrictEqual(dupChar1.saves, char1.saves);
  assert.deepStrictEqual(dupChar1.skills, char1.skills);
  assert.deepStrictEqual(dupChar1.currency, char1.currency);
  assert.deepStrictEqual(dupChar1.conditions, char1.conditions);
  assert.deepStrictEqual(dupChar1.concentration, char1.concentration);
  assert.deepStrictEqual(dupChar1.attacks, char1.attacks);
  assert.deepStrictEqual(dupChar1.features, char1.features);
  assert.deepStrictEqual(dupChar1.inventory, char1.inventory);
  assert.deepStrictEqual(
    JSON.parse(JSON.stringify(dupChar1.spellSlots)),
    JSON.parse(JSON.stringify(char1.spellSlots)),
    'spellSlots devem ser preservados integralmente (incl. pact.level)'
  );

  assert.throws(function () {
    stateMod.importCharacterJson('{"foo":"bar"}');
  }, /inv/i, 'importCharacterJson deve rejeitar JSON invalido');

  recordPass('exportCharacterJson() -> importCharacterJson() gera IDs nao colidentes e preserva todos os campos');

  // =========================================================================
  // 4. AUDITORIA DE PRIVACIDADE POR PAPEL & SANITIZACAO
  // =========================================================================
  console.log('\n[4/5] Privacidade por Papel & Sanitizacao (DND.sync)');

  // Prepara estado DM rico em segredos
  stateMod.data.settings.role = 'dm';
  stateMod.data.settings.displayName = 'Mestre';
  stateMod.data.characters = [char1];
  stateMod.data.combat = {
    round: 3,
    activeIndex: 3, // aponta para NPC visivel apos NPC oculto para testar remap de activeIndex
    entries: [
      {
        id: 'c_pc',
        name: 'Thalion',
        init: 20,
        type: 'pc',
        charId: 'char_rt_1',
        hp: 54,
        hpMax: 62,
        ac: 20,
        visibleToPlayers: true,
        showHpToPlayers: true,
        conditions: [],
        notes: 'NOTA_DM_NO_PC_SECRETA'
      },
      {
        id: 'c_npc_hidden',
        name: 'SEGREDO_ASSASSINO_OCULTO',
        init: 18,
        type: 'npc',
        charId: '',
        hp: 45,
        hpMax: 45,
        ac: 16,
        cr: '4',
        visibleToPlayers: false,
        showHpToPlayers: false,
        conditions: ['Invisivel'],
        notes: 'SEGREDO_EMBOSCADA_TETO'
      },
      {
        id: 'c_npc_nohp',
        name: 'Dragao Sombrio',
        init: 14,
        type: 'npc',
        charId: '',
        hp: 40,
        hpMax: 100,
        ac: 19,
        cr: '10',
        visibleToPlayers: true,
        showHpToPlayers: false,
        conditions: ['Envenenado'],
        notes: 'SEGREDO_FRAQUEZA_DRAGAO'
      },
      {
        id: 'c_npc_showhp',
        name: 'Lobo Ferido',
        init: 10,
        type: 'npc',
        charId: '',
        hp: 5,
        hpMax: 25,
        ac: 13,
        cr: '1',
        visibleToPlayers: true,
        showHpToPlayers: true,
        conditions: [],
        notes: 'SEGREDO_NOTA_LOBO'
      }
    ],
    timers: [{ id: 't1', name: 'Neblina', roundsLeft: 4 }]
  };

  stateMod.data.lootChests = [
    stateMod.createDefaultChest({ id: 'ch_vis', name: 'Bau Publico', revealed: true, coins: { po: 10 }, items: [{ id: 'i1', name: 'Tocha', qty: 2 }] }),
    stateMod.createDefaultChest({ id: 'ch_hid', name: 'SEGREDO_BAU_OCULTO', revealed: false, coins: { po: 999 }, items: [{ id: 'i2', name: 'SEGREDO_RELIQUIA_OCULTA', qty: 1 }] })
  ];
  stateMod.data.shops = [
    stateMod.createDefaultShop({ id: 'sh_vis', name: 'Loja Aberta', revealed: true, items: [{ id: 'si1', name: 'Corda', qty: 3, pricePo: 1 }] }),
    stateMod.createDefaultShop({ id: 'sh_hid', name: 'SEGREDO_MERCADO_NEGRO', revealed: false, items: [{ id: 'si2', name: 'SEGREDO_VENENO_LOJA', qty: 1, pricePo: 200 }] })
  ];
  stateMod.data.handouts = [
    stateMod.createDefaultHandout({ id: 'h_vis', title: 'Mapa Publico', text: 'Estrada norte', shown: true }),
    stateMod.createDefaultHandout({ id: 'h_hid', title: 'SEGREDO_CARTA_TRAIDOR', text: 'SEGREDO_TEXTO_HANDOUT', shown: false })
  ];
  var activeSc = stateMod.createDefaultMap({
    id: 'sc_active',
    name: 'Sala Ativa',
    tokens: [
      { id: 'tk_vis', name: 'Heroi Visivel', type: 'pc', charId: 'char_rt_1', x: 2, y: 2, visibleToPlayers: true },
      { id: 'tk_hid', name: 'SEGREDO_TOKEN_INVISIVEL', type: 'npc', x: 5, y: 5, visibleToPlayers: false }
    ],
    props: [
      { id: 'pr_vis', kind: 'door_open', x: 3, y: 3, visibleToPlayers: true },
      { id: 'pr_hid', kind: 'SEGREDO_ARMADILHA_PROP', x: 4, y: 4, visibleToPlayers: false }
    ]
  });
  var inactiveSc = stateMod.createDefaultMap({
    id: 'sc_secret',
    name: 'SEGREDO_CENA_CHEFE_FINAL',
    tokens: [{ id: 'tk_inact', name: 'SEGREDO_LICH_INATIVO', type: 'npc', x: 1, y: 1, visibleToPlayers: true }]
  });
  stateMod.data.mapScenes = [activeSc, inactiveSc];
  stateMod.data.activeSceneId = 'sc_active';
  stateMod.data.map = activeSc;

  stateMod.data.clocks = [
    stateMod.createDefaultClock({ id: 'clk_vis', title: 'Alarme da Fortaleza', segments: 6, filled: 3, visibleToPlayers: true, notes: 'SEGREDO_NOTA_RELOGIO_VISIVEL' }),
    stateMod.createDefaultClock({ id: 'clk_hid', title: 'SEGREDO_RELOGIO_CULTO', segments: 8, filled: 6, visibleToPlayers: false, notes: 'SEGREDO_NOTA_RELOGIO_OCULTO' })
  ];
  stateMod.data.dmNotes = [
    { id: 'dm_sec', title: 'SEGREDO_TITULO_NOTA_DM', content: 'SEGREDO_CONTEUDO_NOTA_DM' }
  ];
  stateMod.data.encounterPresets = [
    stateMod.createDefaultPreset({
      id: 'pre_sec',
      name: 'SEGREDO_PRESET_EMBOSCADA',
      entries: [{ name: 'SEGREDO_MONSTRO_PRESET', hpMax: 30, ac: 14, notes: 'SEGREDO_PRESET_NOTE' }]
    })
  ];
  stateMod.data.diceLog = [
    {
      id: 'roll_pub',
      roller: 'Thalion',
      label: 'Ataque Publico',
      formula: '1d20+7',
      rolls: [{ expr: '1d20', sides: 20, sign: 1, values: [15], kept: [15] }],
      total: 22,
      isCrit: false,
      isFumble: false,
      secret: false
    },
    {
      id: 'roll_sec',
      roller: 'SEGREDO_ROLADOR_DM',
      label: 'SEGREDO_FURTIVIDADE_ASSASSINO',
      formula: '1d20+10',
      rolls: [{ expr: '1d20', sides: 20, sign: 1, values: [20], kept: [20] }],
      total: 30,
      isCrit: true,
      isFumble: false,
      secret: true
    }
  ];
  stateMod.data.chatLog = [
    { id: 'chat_pub', senderName: 'Thalion', target: 'all', text: 'Mensagem publica na mesa' },
    { id: 'chat_whisp', senderName: 'Mestre', target: 'dm', text: 'SEGREDO_SUSSURRO_PRIVADO' }
  ];

  // 4A. Verifica buildSanitizedLoot / Shops / Handouts / Map / WorldTime / Clocks
  var sanLoot = syncMod.buildSanitizedLoot();
  assert.strictEqual(sanLoot.length, 1, 'buildSanitizedLoot deve omitir baus ocultos');
  assert.strictEqual(sanLoot[0].id, 'ch_vis');
  assert.strictEqual(JSON.stringify(sanLoot).indexOf('SEGREDO_'), -1);

  var sanShops = syncMod.buildSanitizedShops();
  assert.strictEqual(sanShops.length, 1, 'buildSanitizedShops deve omitir lojas fechadas');
  assert.strictEqual(sanShops[0].id, 'sh_vis');
  assert.strictEqual(JSON.stringify(sanShops).indexOf('SEGREDO_'), -1);

  var sanHandouts = syncMod.buildSanitizedHandouts();
  assert.strictEqual(sanHandouts.length, 1, 'buildSanitizedHandouts deve omitir handouts nao exibidos');
  assert.strictEqual(sanHandouts[0].id, 'h_vis');
  assert.strictEqual(JSON.stringify(sanHandouts).indexOf('SEGREDO_'), -1);

  var sanMap = syncMod.buildSanitizedMap();
  assert.strictEqual(sanMap.id, 'sc_active', 'buildSanitizedMap deve usar apenas a cena ativa');
  assert.strictEqual(sanMap.tokens.length, 1, 'buildSanitizedMap deve remover tokens ocultos');
  assert.strictEqual(sanMap.tokens[0].id, 'tk_vis');
  assert.strictEqual(sanMap.props.length, 1, 'buildSanitizedMap deve remover props ocultos');
  assert.strictEqual(sanMap.props[0].id, 'pr_vis');
  assert.strictEqual(JSON.stringify(sanMap).indexOf('SEGREDO_'), -1);

  var sanWt = syncMod.buildSanitizedWorldTime();
  assert.strictEqual(sanWt.day, stateMod.data.worldTime.day);
  sanWt.day = 999;
  assert.notStrictEqual(stateMod.data.worldTime.day, 999, 'buildSanitizedWorldTime deve retornar deep clone');

  var sanClocks = syncMod.buildSanitizedClocks();
  assert.strictEqual(sanClocks.length, 1, 'buildSanitizedClocks deve remover relogios com visibleToPlayers === false');
  assert.strictEqual(sanClocks[0].id, 'clk_vis');
  assert.strictEqual(JSON.stringify(sanClocks).indexOf('SEGREDO_RELOGIO_CULTO'), -1);
  assert.strictEqual(sanClocks[0].notes || '', '', 'buildSanitizedClocks deve remover notas privadas do DM em relogios visiveis');
  assert.strictEqual(JSON.stringify(sanClocks).indexOf('SEGREDO_NOTA_RELOGIO_VISIVEL'), -1, 'Nota privada do relogio nao pode vazar para jogadores');

  // 4B. Verifica sanitizacao de combate (direto exportado em DND.sync + via publishCombatUpdate e broadcastFullSync)
  assert.strictEqual(typeof syncMod.buildSanitizedCombat, 'function', 'DND.sync.buildSanitizedCombat deve estar exportado');
  var sanCombatDirect = syncMod.buildSanitizedCombat();

  publishedPackets = [];
  syncMod.connectRoom('TEST99');
  syncMod.publishCombatUpdate();
  syncMod.broadcastFullSync();

  // Verifica que jogador nao consegue disparar broadcasts exclusivos do DM
  stateMod.data.settings.role = 'player';
  var countBeforePlayer = publishedPackets.length;
  syncMod.publishCombatUpdate();
  syncMod.publishLootUpdate();
  syncMod.publishShopUpdate();
  syncMod.publishMapFull();
  syncMod.publishWorldUpdate();
  syncMod.publishClocksUpdate();
  syncMod.broadcastFullSync();
  assert.strictEqual(publishedPackets.length, countBeforePlayer, 'Jogador nao deve publicar atualizacoes restritas ao DM');

  // Verifica que rolagem secreta nunca e publicada via publishDiceRoll
  stateMod.data.settings.role = 'dm';
  var countBeforeSecretRoll = publishedPackets.length;
  syncMod.publishDiceRoll(stateMod.data.diceLog[1]);
  assert.strictEqual(publishedPackets.length, countBeforeSecretRoll, 'publishDiceRoll nunca deve publicar rolagens com secret: true');

  syncMod.leaveRoom(); // encerra presenceTimer para Node sair limpo

  var combatPkt = null;
  var fullSyncPkt = null;
  for (var pi = 0; pi < publishedPackets.length; pi++) {
    if (publishedPackets[pi].parsed.type === 'combat_update') combatPkt = publishedPackets[pi].parsed.payload.combat;
    if (publishedPackets[pi].parsed.type === 'full_sync') fullSyncPkt = publishedPackets[pi].parsed.payload;
  }
  assert.ok(combatPkt, 'publishCombatUpdate deve emitir pacote combat_update');
  assert.ok(fullSyncPkt && fullSyncPkt.combat, 'broadcastFullSync deve emitir pacote full_sync com combat');

  var combatTargets = sanCombatDirect ? [sanCombatDirect, combatPkt, fullSyncPkt.combat] : [combatPkt, fullSyncPkt.combat];
  for (var cti = 0; cti < combatTargets.length; cti++) {
    var scObj = combatTargets[cti];
    assert.strictEqual(scObj.entries.length, 3, 'NPC oculto deve ser removido do combate sanitizado');
    assert.strictEqual(scObj.activeIndex, 2, 'activeIndex deve ser remapeado corretamente apos remover entrada oculta');
    assert.strictEqual(JSON.stringify(scObj).indexOf('SEGREDO_'), -1, 'Nenhuma nota secreta ou NPC oculto pode vazar no combate');

    var noHpNpc = scObj.entries[1];
    assert.strictEqual(noHpNpc.id, 'c_npc_nohp');
    assert.strictEqual(noHpNpc.hp, undefined, 'HP numerico do NPC deve ser omitido quando showHpToPlayers === false');
    assert.strictEqual(noHpNpc.hpMax, undefined, 'hpMax do NPC deve ser omitido quando showHpToPlayers === false');
    assert.strictEqual(noHpNpc.ac, undefined, 'AC do NPC deve ser omitida quando showHpToPlayers === false');
    assert.strictEqual(noHpNpc.notes, undefined, 'Notas do DM devem ser removidas do combate');
    assert.strictEqual(noHpNpc.cr, undefined, 'CR do NPC nao deve vazar no combate sanitizado');
    assert.strictEqual(noHpNpc.hpStatus, 'Ferido', 'Status qualitativo de PV deve ser calculado (40/100 = Ferido)');

    var showHpNpc = scObj.entries[2];
    assert.strictEqual(showHpNpc.id, 'c_npc_showhp');
    assert.strictEqual(showHpNpc.hp, 5, 'HP deve aparecer quando showHpToPlayers === true');
    assert.strictEqual(showHpNpc.hpMax, 25);
    assert.strictEqual(showHpNpc.ac, 13);
    assert.strictEqual(showHpNpc.notes, undefined, 'Notas do DM continuam removidas mesmo com showHpToPlayers === true');
    assert.strictEqual(showHpNpc.hpStatus, 'Cr\u00edtico');
  }

  // Verifica que full_sync nao vaza dmNotes, encounterPresets, secret dice, whispers, cenas inativas, etc.
  var fullSyncWithoutClockNotes = utils.deepClone(fullSyncPkt);
  if (Array.isArray(fullSyncWithoutClockNotes.clocks)) {
    for (var fci = 0; fci < fullSyncWithoutClockNotes.clocks.length; fci++) {
      delete fullSyncWithoutClockNotes.clocks[fci].notes;
    }
  }
  var fullSyncJson = JSON.stringify(fullSyncWithoutClockNotes);
  assert.strictEqual(fullSyncPkt.dmNotes, undefined, 'full_sync nunca deve conter dmNotes');
  assert.strictEqual(fullSyncPkt.encounterPresets, undefined, 'full_sync nunca deve conter encounterPresets');
  assert.strictEqual(fullSyncPkt.mapScenes, undefined, 'full_sync nunca deve conter lista mapScenes');
  assert.strictEqual(fullSyncJson.indexOf('SEGREDO_'), -1, 'full_sync nao pode vazar nenhum segredo de combate/loot/loja/handout/mapa/relogio/dado/chat/DM');

  recordPass('DND.sync sanitizacao (combat, loot, shops, handouts, map, worldTime, clocks, full_sync, role guards) verificada');

  // =========================================================================
  // 5. AUDITORIA DE ESCAPE XSS & RESILIENCIA A PAYLOADS HOSTIS
  // =========================================================================
  console.log('\n[5/5] Auditoria de Escape XSS & Payloads Hostis');

  assert.strictEqual(
    utils.escapeHtml('<script>alert("xss")</script>'),
    '&lt;script&gt;alert(&quot;xss&quot;)&lt;/script&gt;',
    'escapeHtml deve escapar <script> e aspas duplas'
  );
  assert.strictEqual(
    utils.escapeHtml("'single' & \"double\" <tag attr='1'>"),
    '&#39;single&#39; &amp; &quot;double&quot; &lt;tag attr=&#39;1&#39;&gt;',
    'escapeHtml deve escapar &, <, >, " e \''
  );
  assert.strictEqual(utils.escapeHtml(null), '');
  assert.strictEqual(utils.escapeHtml(undefined), '');
  assert.strictEqual(utils.escapeHtml(0), '0');
  assert.strictEqual(utils.escapeHtml(false), 'false');
  recordPass('utils.escapeHtml escapa corretamente <script>, ", \', &, > e trata null/undefined/numeros');

  // Smoke check e auditoria de escape XSS na renderizacao HTML dos modulos core
  require(path.join(JS_DIR, 'compendium.js'));
  require(path.join(JS_DIR, 'soundboard.js'));
  require(path.join(JS_DIR, 'map-engine.js'));
  require(path.join(JS_DIR, 'ui-dm-tools.js'));
  require(path.join(JS_DIR, 'ui-loot.js'));
  require(path.join(JS_DIR, 'ui-shops.js'));
  require(path.join(JS_DIR, 'ui-reference.js'));
  require(path.join(JS_DIR, 'ui-journal.js'));

  assert.strictEqual(typeof DND.compendium.search, 'function', 'DND.compendium deve carregar sem erros');
  assert.strictEqual(typeof DND.sound.playSfx, 'function', 'DND.sound deve carregar sem erros');
  assert.strictEqual(typeof DND.mapEngine.renderMap, 'function', 'DND.mapEngine deve carregar sem erros');
  assert.strictEqual(typeof DND.uiDmTools.renderPlayerWorldAndClocksBar, 'function', 'DND.uiDmTools deve carregar sem erros');
  assert.strictEqual(typeof DND.uiLoot.renderDmLootSection, 'function', 'DND.uiLoot deve carregar sem erros');
  assert.strictEqual(typeof DND.uiShops.renderDmShopsSection, 'function', 'DND.uiShops deve carregar sem erros');
  assert.strictEqual(typeof DND.uiReference.open, 'function', 'DND.uiReference deve carregar sem erros');
  assert.strictEqual(typeof DND.uiJournal.open, 'function', 'DND.uiJournal deve carregar sem erros');

  var xssPayload = '<script>alert("xss")</script><img src=x onerror=\'alert(1)\'> " onmouseover="pwn()';
  var fakeRoot = {
    attrs: {},
    innerHTML: '',
    getAttribute: function (k) { return Object.prototype.hasOwnProperty.call(this.attrs, k) ? this.attrs[k] : null; },
    setAttribute: function (k, v) { this.attrs[k] = String(v); },
    addEventListener: function () {}
  };
  var prevDocument = global.document;
  global.document = {
    getElementById: function (id) {
      if (id === 'extra-modal-root') return fakeRoot;
      return null;
    },
    addEventListener: function () {}
  };

  stateMod.data.worldTime = {
    day: 2,
    hour: 12,
    minute: 0,
    weather: xssPayload,
    location: xssPayload,
    moonPhase: xssPayload
  };
  stateMod.data.clocks = [
    { id: 'cl1', title: xssPayload, segments: 6, filled: 2, visibleToPlayers: true, notes: xssPayload }
  ];
  stateMod.data.journal = [
    { id: 'j1', title: xssPayload, text: xssPayload, category: 'missao', author: xssPayload, updatedAt: Date.now() }
  ];

  try {
    var worldBarHtml = DND.uiDmTools.renderPlayerWorldAndClocksBar();
    assert.strictEqual(worldBarHtml.indexOf('<script>'), -1, 'renderPlayerWorldAndClocksBar nao pode conter <script> cru');
    assert.strictEqual(worldBarHtml.indexOf('<img src=x onerror='), -1, 'renderPlayerWorldAndClocksBar nao pode conter <img onerror> cru');
    assert.ok(worldBarHtml.indexOf('&lt;script&gt;') !== -1, 'renderPlayerWorldAndClocksBar deve escapar payload XSS');

    DND.uiJournal.open();
    assert.strictEqual(fakeRoot.innerHTML.indexOf('<script>'), -1, 'DOM do uiJournal nao pode conter <script> cru');
    assert.strictEqual(fakeRoot.innerHTML.indexOf('<img src=x onerror='), -1, 'DOM do uiJournal nao pode conter <img onerror> cru');
    assert.ok(fakeRoot.innerHTML.indexOf('&lt;script&gt;') !== -1, 'DOM do uiJournal deve escapar payload XSS');
    DND.uiJournal.close();
  } finally {
    global.document = prevDocument;
  }

  recordPass('Modulos core (uiDmTools, uiJournal) escapam payloads XSS hostis com seguranca na renderizacao HTML');

  // Verificacao estatica de seguranca em js/ui-dm.js para ch.id escapado em atributos HTML
  var uiDmSrc = fs.readFileSync(path.join(JS_DIR, 'ui-dm.js'), 'utf8');
  assert.strictEqual(
    /data-char-id="'\s*\+\s*ch\.id\s*\+\s*'"/.test(uiDmSrc) || /id="dm-party-hp-'\s*\+\s*ch\.id\s*\+\s*'"/.test(uiDmSrc),
    false,
    'js/ui-dm.js nao pode interpolar ch.id sem escapeHtml em atributos HTML'
  );
  recordPass('Smoke integration check: modulos core (compendium, soundboard, map-engine, ui-dm-tools, ui-loot, ui-shops, ui-reference, ui-journal) carregam e exportam APIs em Node');

  // Regressoes da revisao profunda (dados, exaustao 5.5e, sync combate/aura, som, assistente)
  var zeroRoll = DND.dice.rollFormula('5-5');
  assert.ok(!zeroRoll.error, 'rollFormula("5-5") nao deve retornar erro');
  assert.strictEqual(zeroRoll.total, 0, 'rollFormula("5-5") deve somar 0');

  for (var ri = 0; ri < 40; ri++) {
    var advRoll = DND.dice.rollFormula('2d20kh1');
    assert.ok(!advRoll.error, 'rollFormula("2d20kh1") deve rolar sem erro');
    assert.ok(!(advRoll.isCrit && advRoll.isFumble), '2d20kh1 nunca pode ser critico e falha simultaneamente');
    var keptVal = advRoll.rolls[0].kept[0];
    assert.strictEqual(advRoll.isCrit, keptVal === 20, '2d20kh1 isCrit deve acompanhar o dado mantido');
    assert.strictEqual(advRoll.isFumble, keptVal === 1, '2d20kh1 isFumble deve acompanhar o dado mantido');
  }

  var exhChar = stateMod.createDefaultCharacter({ abilities: { for: 10, des: 14, con: 10, int: 10, sab: 10, car: 10 }, exhaustion: 2 });
  assert.strictEqual(stateMod.getInitiativeTotal(exhChar), -2, 'getInitiativeTotal deve aplicar penalidade de exaustao 5.5e (-2 por nivel)');

  stateMod.data.combat = {
    round: 1,
    activeIndex: 0,
    entries: [
      { id: 'c_hid', name: 'Assassino Oculto', init: 19, hp: 20, hpMax: 20, ac: 15, type: 'npc', visibleToPlayers: false, showHpToPlayers: false },
      { id: 'c_vis', name: 'Heroi', init: 14, hp: 25, hpMax: 25, ac: 16, type: 'pc', visibleToPlayers: true, showHpToPlayers: true }
    ]
  };
  var sanHiddenTurn = syncMod.buildSanitizedCombat();
  assert.strictEqual(sanHiddenTurn.activeIndex, -1, 'buildSanitizedCombat deve usar activeIndex === -1 quando o turno ativo esta oculto');
  assert.strictEqual(typeof syncMod.publishMapTokenAura, 'function', 'DND.sync.publishMapTokenAura deve estar exportado');

  DND.sound.playSfx('damage');
  var soundSrc = fs.readFileSync(path.join(JS_DIR, 'soundboard.js'), 'utf8');
  assert.ok(soundSrc.indexOf("'damage'") !== -1, 'soundboard.js deve implementar efeito sonoro damage');

  var wizSrc = fs.readFileSync(path.join(JS_DIR, 'ui-char-wizard.js'), 'utf8');
  var weaponRe = /weapon:\s*\{\s*name:\s*'([^']+)',\s*bonus:\s*'([^']+)',\s*damage:\s*'([^']+)'/g;
  var wm;
  var weaponCount = 0;
  while ((wm = weaponRe.exec(wizSrc)) !== null) {
    weaponCount += 1;
    var atkRes = DND.dice.rollFormula('1d20' + wm[2]);
    var dmgRes = DND.dice.rollFormula(wm[3]);
    assert.ok(!atkRes.error, 'Bonus de ataque invalido no Assistente para ' + wm[1] + ': ' + wm[2]);
    assert.ok(!dmgRes.error, 'Formula de dano invalida no Assistente para ' + wm[1] + ': ' + wm[3]);
  }
  assert.ok(weaponCount >= 12, 'Assistente deve ter pelo menos 12 armas iniciais validas (encontradas: ' + weaponCount + ')');
  recordPass('Regressoes da revisao profunda verificadas (5-5, 2d20kh1, exaustao na iniciativa, activeIndex -1, publishMapTokenAura, damage SFX e ' + weaponCount + ' armas do Assistente)');

  // Regressoes do chat (ordenacao cronologica, dedup, buildPublicChatLog, chat_history DM/Player, SFX chat)
  stateMod.data.chatLog = [];
  assert.strictEqual(stateMod.addChatMessage({ id: 'ch_3', ts: 3000, senderName: 'Lyra', text: 'Terceira', target: 'all' }, true), true);
  assert.strictEqual(stateMod.addChatMessage({ id: 'ch_1', ts: 1000, senderName: 'Mestre', text: 'Primeira', target: 'all' }, true), true);
  assert.strictEqual(stateMod.addChatMessage({ id: 'ch_2', ts: 2000, senderName: 'Kaelen', text: 'Segunda', target: 'all' }, true), true);
  assert.strictEqual(stateMod.addChatMessage({ id: 'ch_2', ts: 2000, senderName: 'Kaelen', text: 'Duplicada', target: 'all' }, true), false, 'addChatMessage deve deduplicar por id');
  assert.strictEqual(stateMod.data.chatLog.length, 3);
  assert.deepStrictEqual(
    stateMod.data.chatLog.map(function (m) { return m.id; }),
    ['ch_1', 'ch_2', 'ch_3'],
    'addChatMessage deve ordenar cronologicamente por ts ascendente'
  );

  // buildPublicChatLog remove sussurros e mantem publicas
  stateMod.addChatMessage({ id: 'ch_whisp', ts: 2500, senderName: 'Mestre', text: 'Sussurro privado', target: 'char_rt_1' }, true);
  assert.strictEqual(typeof syncMod.buildPublicChatLog, 'function', 'DND.sync.buildPublicChatLog deve estar exportado');
  var pubChat = syncMod.buildPublicChatLog();
  assert.strictEqual(pubChat.length, 3, 'buildPublicChatLog deve filtrar sussurros');
  assert.strictEqual(JSON.stringify(pubChat).indexOf('Sussurro privado'), -1, 'Sussurro nao pode aparecer em buildPublicChatLog');

  // chat_history incoming sync para DM e para Jogador
  var histEvents = [];
  stateMod.on('chat_history', function (info) {
    histEvents.push(info);
  });
  assert.ok(lastMockMqttClient && lastMockMqttClient.opts && typeof lastMockMqttClient.opts.onMessage === 'function', 'MockMqttClient deve expor onMessage');

  // 1) Papel DM recebe chat_history de peer com mensagens anteriores (incl. duplicata)
  stateMod.data.settings.role = 'dm';
  stateMod.data.chatLog = [{ id: 'ch_now', ts: 5000, senderName: 'Mestre', text: 'Voltei', target: 'all' }];
  histEvents = [];
  lastMockMqttClient.opts.onMessage('dnd55/TEST99', JSON.stringify({
    v: 1,
    type: 'chat_history',
    senderId: 'peer_player_1',
    senderName: 'Lyra',
    senderRole: 'player',
    payload: {
      chatLog: [
        { id: 'ch_old_2', ts: 4000, senderName: 'Lyra', text: 'Mensagem 2', target: 'all' },
        { id: 'ch_old_1', ts: 3000, senderName: 'Kaelen', text: 'Mensagem 1', target: 'all' },
        { id: 'ch_now', ts: 5000, senderName: 'Mestre', text: 'Voltei', target: 'all' }
      ]
    }
  }));
  assert.strictEqual(histEvents.length, 1, 'DM deve emitir chat_history ao mesclar mensagens perdidas');
  assert.strictEqual(histEvents[0].count, 2, 'DM deve contar exatamente 2 mensagens novas');
  assert.deepStrictEqual(
    stateMod.data.chatLog.map(function (m) { return m.id; }),
    ['ch_old_1', 'ch_old_2', 'ch_now'],
    'Historico mesclado no DM deve ficar em ordem cronologica'
  );

  // 2) Papel Jogador recebe chat_history (filtra sussurro de outro personagem)
  stateMod.data.settings.role = 'player';
  stateMod.data.settings.myCharId = 'char_rt_1';
  stateMod.data.chatLog = [];
  histEvents = [];
  lastMockMqttClient.opts.onMessage('dnd55/TEST99', JSON.stringify({
    v: 1,
    type: 'chat_history',
    senderId: 'peer_dm_1',
    senderName: 'Mestre',
    senderRole: 'dm',
    payload: {
      chatLog: [
        { id: 'ch_p2', ts: 2200, senderName: 'Mestre', text: 'Bem-vindo', target: 'all' },
        { id: 'ch_p1', ts: 1200, senderName: 'Lyra', text: 'Antes de entrar', target: 'all' },
        { id: 'ch_other_w', ts: 1500, senderName: 'Mestre', text: 'SEGREDO_OUTRO_PJ', target: 'char_other_999' }
      ]
    }
  }));
  assert.strictEqual(histEvents.length, 1, 'Jogador deve emitir chat_history ao mesclar mensagens perdidas');
  assert.strictEqual(histEvents[0].count, 2, 'Jogador deve receber apenas as 2 mensagens permitidas');
  assert.deepStrictEqual(
    stateMod.data.chatLog.map(function (m) { return m.id; }),
    ['ch_p1', 'ch_p2'],
    'Historico mesclado no Jogador deve ficar em ordem cronologica e sem sussurro alheio'
  );

  // SFX chat em soundboard.js
  DND.sound.playSfx('chat');
  assert.ok(soundSrc.indexOf("'chat'") !== -1, 'soundboard.js deve implementar efeito sonoro chat');
  recordPass('Regressoes do chat verificadas (ordenacao cronologica, dedup, buildPublicChatLog, chat_history bidirecional DM/Jogador e SFX chat)');

  console.log('\n=== RESUMO DA AUDITORIA ===');
  console.log('Verificacoes aprovadas: ' + passedChecks);
  console.log('Achados reais reportados para @integrator: ' + auditFindings.length);
  for (var afi = 0; afi < auditFindings.length; afi++) {
    console.log('  ' + (afi + 1) + '. [' + auditFindings[afi].location + '] ' + auditFindings[afi].summary);
  }
  console.log('INTEGRATION AUDIT SUITE PASSED.');
})();
