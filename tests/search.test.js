/* ==========================================================================
   Testes unitarios da Busca Global da Campanha (js/ui-search.js)
   Execucao: node tests/search.test.js
   ========================================================================== */
(function () {
  'use strict';

  var assert = require('assert');
  var fs = require('fs');
  var path = require('path');

  // Carrega modulos na ordem do index.html
  require(path.join(__dirname, '..', 'js', 'utils.js'));
  require(path.join(__dirname, '..', 'js', 'state.js'));
  require(path.join(__dirname, '..', 'js', 'ui-search.js'));

  var DND = global.DND;
  var stateMod = DND.state;
  var uiSearch = DND.uiSearch;

  assert.strictEqual(typeof uiSearch, 'object', 'DND.uiSearch deve existir');
  assert.strictEqual(typeof uiSearch.open, 'function', 'open deve ser funcao');
  assert.strictEqual(typeof uiSearch.close, 'function', 'close deve ser funcao');
  assert.strictEqual(typeof uiSearch.bindEvents, 'function', 'bindEvents deve ser funcao');
  assert.strictEqual(typeof uiSearch.searchAll, 'function', 'searchAll deve ser funcao');

  // Prepara estado de teste completo com itens publicos e privados
  function setupFixtureState() {
    var data = stateMod.data;
    data.settings.role = 'dm';
    data.settings.activeTab = 'dm';
    data.settings.myCharId = 'char_kaelen';

    data.characters = [
      stateMod.createDefaultCharacter({
        id: 'char_kaelen',
        name: 'Kaelen Forjaforte',
        className: 'Guerreiro (Campe\u00e3o)',
        species: 'An\u00e3o',
        background: 'Soldado',
        level: 5,
        proficiencies: 'Armaduras pesadas, Escudos',
        languages: 'Comum, An\u00e3o, Gigante',
        notes: 'Prometeu proteger a fortaleza do norte.',
        attacks: [
          { id: 'atk_1', name: 'Machado R\u00fanico', bonus: '+7', damage: '1d8+4', notes: 'Ignora resist\u00eancia contra mortos-vivos' }
        ],
        features: [
          { id: 'feat_1', name: 'Retomar o F\u00f4lego', description: 'Recupera pontos de vida com a\u00e7\u00e3o b\u00f4nus' }
        ],
        inventory: [
          { id: 'inv_1', name: 'Po\u00e7\u00e3o de Cura', qty: 2, tag: 'Consum\u00edvel', notes: 'Restaura 2d4+2 PV' }
        ]
      }),
      stateMod.createDefaultCharacter({
        id: 'char_lyra',
        name: 'Lyra Ventoluna',
        className: 'Maga (Ilusionista)',
        species: 'Elfa',
        background: 'S\u00e1bia',
        level: 5,
        proficiencies: 'Adagas, Bord\u00f5es',
        languages: 'Comum, \u00c9lfico, Drac\u00f4nico',
        notes: 'Estuda portais planares.'
      })
    ];

    data.journal = [
      {
        id: 'jrn_1',
        title: 'Miss\u00e3o da Torre Quebrada',
        text: 'Investigar o sinal arcano visto ao amanhecer.',
        category: 'Miss\u00e3o',
        author: 'Mesa'
      },
      {
        id: 'jrn_2',
        title: 'Pacto do Mercador',
        content: 'Bar\u00e3o Varek ofereceu 300 PO pela rel\u00edquia.',
        tag: 'Intriga',
        kind: 'Decis\u00e3o'
      }
    ];

    data.homebrew = [
      {
        id: 'hb_1',
        name: 'Elixir da Brasa',
        category: 'items',
        stats: { tag: 'Alquimia Custom' },
        notes: 'Adiciona dano de fogo ao pr\u00f3ximo golpe.'
      },
      {
        id: 'hb_2',
        name: 'L\u00e2mina Crepuscular',
        category: 'weapons',
        summary: 'Espada forjada em sombra pura',
        details: 'Causa 1d6 necr\u00f3tico extra em ambiente escuro.'
      }
    ];

    data.lootChests = [
      {
        id: 'chest_pub',
        name: 'Ba\u00fa da Estrada Revelado',
        title: 'Ba\u00fa da Estrada Revelado',
        revealed: true,
        items: [
          { id: 'l_1', name: 'Anel de Rubi P\u00fablico', qty: 1 }
        ]
      },
      {
        id: 'chest_sec',
        name: 'Ba\u00fa Secreto do Chefe',
        title: 'Ba\u00fa Secreto do Chefe',
        revealed: false,
        items: [
          { id: 'l_2', name: 'Coroa Proibida Oculta', qty: 1 }
        ]
      }
    ];

    data.shops = [
      {
        id: 'shop_open_flag',
        name: 'Ferreiro Aberto',
        open: true,
        items: [
          { id: 'si_1', name: 'Escudo de A\u00e7o Polido', qty: 2 }
        ]
      },
      {
        id: 'shop_revealed_flag',
        name: 'Botic\u00e1rio Revelado',
        revealed: true,
        items: [
          { id: 'si_2', name: 'Ant\u00eddoto Verde', qty: 3 }
        ]
      },
      {
        id: 'shop_closed_flag',
        name: 'Mercado Negro Fechado',
        open: false,
        revealed: true,
        items: [
          { id: 'si_3', name: 'Veneno de Basilisco Secreto', qty: 1 }
        ]
      },
      {
        id: 'shop_unrevealed',
        name: 'Contrabando Oculto',
        revealed: false,
        items: [
          { id: 'si_4', name: 'Chave Mestra Oculta', qty: 1 }
        ]
      }
    ];

    data.handouts = [
      {
        id: 'hand_pub',
        title: 'Carta do Prefeito',
        text: 'A ponte sul caiu durante a tempestade.',
        shown: true
      },
      {
        id: 'hand_sec',
        title: 'Di\u00e1rio do Cultista Oculto',
        text: 'O ritual secreto come\u00e7a na lua cheia.',
        shown: false
      }
    ];

    data.clocks = [
      {
        id: 'clk_pub',
        title: 'Rel\u00f3gio da Tempestade',
        segments: 6,
        filled: 2,
        visibleToPlayers: true,
        notes: 'Segredo interno do mestre sobre o raio'
      },
      {
        id: 'clk_sec',
        title: 'Conspira\u00e7\u00e3o do Conselho Oculto',
        segments: 8,
        filled: 4,
        visibleToPlayers: false,
        notes: 'S\u00f3 o mestre sabe'
      }
    ];

    data.mapScenes = [
      {
        id: 'scene_active',
        name: 'Taverna do Corvo',
        tokens: [
          { id: 'tok_vis', name: 'Bardo Galante', visibleToPlayers: true },
          { id: 'tok_hid', name: 'Assassino Invis\u00edvel', visibleToPlayers: false }
        ]
      },
      {
        id: 'scene_inactive',
        name: 'Covil Secreto do Lich',
        tokens: [
          { id: 'tok_inact', name: 'Arquimago Morto-Vivo', visibleToPlayers: true }
        ]
      }
    ];
    data.activeSceneId = 'scene_active';
    data.map = data.mapScenes[0];

    data.dmNotes = [
      {
        id: 'note_secret_1',
        title: 'Segredo do Rei Vampiro',
        content: 'O conselheiro Aldric trabalha para o vampiro.'
      }
    ];

    data.encounterPresets = [
      {
        id: 'preset_secret_1',
        name: 'Emboscada da Hidra',
        entries: [
          { name: 'Hidra das Profundezas', hpMax: 172, ac: 15, notes: 'Regenera cabe\u00e7as sem fogo' }
        ]
      }
    ];
  }

  setupFixtureState();

  // --- Teste 1: query vazia ---
  assert.deepStrictEqual(uiSearch.searchAll('', 'dm'), [], 'Query vazia deve retornar array vazio');
  assert.deepStrictEqual(uiSearch.searchAll('   ', 'player'), [], 'Query com espacos deve retornar array vazio');

  // --- Teste 2: formato de retorno e busca tolerante a acentos / caixa ---
  var resPocao = uiSearch.searchAll('pocao', 'player');
  assert.ok(resPocao.length >= 1, 'Busca sem acento por "pocao" deve encontrar Po\u00e7\u00e3o de Cura');
  var first = resPocao[0];
  assert.ok(first.category && first.icon && first.title && first.actionType && first.targetId !== undefined && first.extra,
    'Resultado deve conter category, icon, title, subtitle, actionType, targetId, extra');
  assert.strictEqual(first.actionType, 'character');
  assert.strictEqual(first.targetId, 'char_kaelen');

  // Todos os campos de personagem
  assert.strictEqual(uiSearch.searchAll('ANAO', 'player')[0].targetId, 'char_kaelen', 'Busca por species sem acento');
  assert.strictEqual(uiSearch.searchAll('Soldado', 'player')[0].targetId, 'char_kaelen', 'Busca por background');
  assert.strictEqual(uiSearch.searchAll('Armaduras pesadas', 'player')[0].targetId, 'char_kaelen', 'Busca por proficiencies');
  assert.strictEqual(uiSearch.searchAll('draconico', 'player')[0].targetId, 'char_lyra', 'Busca por languages sem acento');
  assert.strictEqual(uiSearch.searchAll('portais planares', 'player')[0].targetId, 'char_lyra', 'Busca por notes');
  assert.strictEqual(uiSearch.searchAll('Machado Runico', 'player')[0].targetId, 'char_kaelen', 'Busca por attack.name');
  assert.strictEqual(uiSearch.searchAll('mortos-vivos', 'player')[0].targetId, 'char_kaelen', 'Busca por attack.notes');
  assert.strictEqual(uiSearch.searchAll('Retomar o Folego', 'player')[0].targetId, 'char_kaelen', 'Busca por feature.name');
  assert.strictEqual(uiSearch.searchAll('acao bonus', 'player')[0].targetId, 'char_kaelen', 'Busca por feature.description');
  assert.strictEqual(uiSearch.searchAll('Consumivel', 'player')[0].targetId, 'char_kaelen', 'Busca por inventory.tag');
  assert.strictEqual(uiSearch.searchAll('2d4+2', 'player')[0].targetId, 'char_kaelen', 'Busca por inventory.notes');

  // Diario (campos state.js + campos alternativos content/tag/kind)
  assert.strictEqual(uiSearch.searchAll('Torre Quebrada', 'player')[0].actionType, 'journal');
  assert.strictEqual(uiSearch.searchAll('sinal arcano', 'player')[0].actionType, 'journal');
  assert.strictEqual(uiSearch.searchAll('Barao Varek', 'player')[0].actionType, 'journal');
  assert.strictEqual(uiSearch.searchAll('Intriga', 'player')[0].actionType, 'journal');
  assert.strictEqual(uiSearch.searchAll('Decisao', 'player')[0].actionType, 'journal');

  // Homebrew (campos state.js + summary/details)
  assert.strictEqual(uiSearch.searchAll('Elixir da Brasa', 'player')[0].actionType, 'homebrew');
  assert.strictEqual(uiSearch.searchAll('Alquimia Custom', 'player')[0].actionType, 'homebrew');
  assert.strictEqual(uiSearch.searchAll('sombra pura', 'player')[0].actionType, 'homebrew');
  assert.strictEqual(uiSearch.searchAll('ambiente escuro', 'player')[0].actionType, 'homebrew');

  // --- Teste 3: PRIVACIDADE ESTRITA (DM ve tudo; Jogador tem ZERO vazamento) ---

  // 3a. Notas Privadas do DM
  assert.strictEqual(uiSearch.searchAll('Rei Vampiro', 'dm').length, 1, 'DM encontra nota privada por titulo');
  assert.strictEqual(uiSearch.searchAll('Aldric', 'dm').length, 1, 'DM encontra nota privada por conteudo');
  assert.strictEqual(uiSearch.searchAll('Rei Vampiro', 'player').length, 0, 'ZERO vazamento de titulo de nota do DM para jogador');
  assert.strictEqual(uiSearch.searchAll('Aldric', 'player').length, 0, 'ZERO vazamento de conteudo de nota do DM para jogador');

  // 3b. Modelos de Encontro
  assert.strictEqual(uiSearch.searchAll('Emboscada da Hidra', 'dm').length, 1, 'DM encontra preset por nome');
  assert.strictEqual(uiSearch.searchAll('Regenera cabecas', 'dm').length, 1, 'DM encontra preset por notas de criatura');
  assert.strictEqual(uiSearch.searchAll('Emboscada da Hidra', 'player').length, 0, 'ZERO vazamento de preset para jogador');
  assert.strictEqual(uiSearch.searchAll('Hidra das Profundezas', 'player').length, 0, 'ZERO vazamento de criatura de preset para jogador');

  // 3c. Loot (Baus)
  assert.strictEqual(uiSearch.searchAll('Estrada Revelado', 'player').length, 1, 'Jogador ve bau revelado por titulo');
  assert.strictEqual(uiSearch.searchAll('Anel de Rubi', 'player').length, 1, 'Jogador ve item de bau revelado');
  assert.strictEqual(uiSearch.searchAll('Secreto do Chefe', 'dm').length, 1, 'DM ve bau oculto por titulo');
  assert.strictEqual(uiSearch.searchAll('Coroa Proibida', 'dm').length, 1, 'DM ve item de bau oculto');
  assert.strictEqual(uiSearch.searchAll('Secreto do Chefe', 'player').length, 0, 'ZERO vazamento de bau oculto para jogador');
  assert.strictEqual(uiSearch.searchAll('Coroa Proibida', 'player').length, 0, 'ZERO vazamento de item de bau oculto para jogador');

  // 3d. Lojas
  assert.strictEqual(uiSearch.searchAll('Ferreiro Aberto', 'player').length, 1, 'Jogador ve loja open:true');
  assert.strictEqual(uiSearch.searchAll('Escudo de Aco', 'player').length, 1, 'Jogador ve item de loja open:true');
  assert.strictEqual(uiSearch.searchAll('Boticario Revelado', 'player').length, 1, 'Jogador ve loja revealed:true');
  assert.strictEqual(uiSearch.searchAll('Antidoto Verde', 'player').length, 1, 'Jogador ve item de loja revealed:true');
  assert.strictEqual(uiSearch.searchAll('Mercado Negro', 'dm').length, 1, 'DM ve loja fechada (open:false)');
  assert.strictEqual(uiSearch.searchAll('Veneno de Basilisco', 'dm').length, 1, 'DM ve item de loja fechada');
  assert.strictEqual(uiSearch.searchAll('Mercado Negro', 'player').length, 0, 'ZERO vazamento de loja open:false para jogador');
  assert.strictEqual(uiSearch.searchAll('Veneno de Basilisco', 'player').length, 0, 'ZERO vazamento de item de loja open:false para jogador');
  assert.strictEqual(uiSearch.searchAll('Contrabando Oculto', 'player').length, 0, 'ZERO vazamento de loja revealed:false para jogador');
  assert.strictEqual(uiSearch.searchAll('Chave Mestra Oculta', 'player').length, 0, 'ZERO vazamento de item de loja revealed:false para jogador');

  // 3e. Handouts
  assert.strictEqual(uiSearch.searchAll('Carta do Prefeito', 'player').length, 1, 'Jogador ve handout shown:true');
  assert.strictEqual(uiSearch.searchAll('ponte sul', 'player').length, 1, 'Jogador encontra texto de handout shown:true');
  assert.strictEqual(uiSearch.searchAll('Cultista Oculto', 'dm').length, 1, 'DM ve handout shown:false');
  assert.strictEqual(uiSearch.searchAll('ritual secreto', 'dm').length, 1, 'DM encontra texto de handout shown:false');
  assert.strictEqual(uiSearch.searchAll('Cultista Oculto', 'player').length, 0, 'ZERO vazamento de titulo de handout oculto para jogador');
  assert.strictEqual(uiSearch.searchAll('ritual secreto', 'player').length, 0, 'ZERO vazamento de texto de handout oculto para jogador');

  // 3f. Relogios de Progresso
  assert.strictEqual(uiSearch.searchAll('Relogio da Tempestade', 'player').length, 1, 'Jogador ve relogio visivel');
  assert.strictEqual(uiSearch.searchAll('Conspiracao do Conselho', 'dm').length, 1, 'DM ve relogio oculto');
  assert.strictEqual(uiSearch.searchAll('Conspiracao do Conselho', 'player').length, 0, 'ZERO vazamento de relogio visibleToPlayers:false para jogador');
  assert.strictEqual(uiSearch.searchAll('Segredo interno do mestre', 'player').length, 0, 'Notas internas de relogio nao vazam para jogador');

  // 3g. Cenas do Mapa e Tokens
  var tavPlayer = uiSearch.searchAll('Taverna do Corvo', 'player');
  assert.strictEqual(tavPlayer.length, 1, 'Jogador ve cena ativa');
  assert.strictEqual(tavPlayer[0].subtitle.indexOf('Assassino'), -1, 'Subtitulo da cena ativa nao pode vazar token oculto');
  assert.strictEqual(tavPlayer[0].subtitle.indexOf('1 token(s)') !== -1, true, 'Contagem de tokens para jogador conta apenas visiveis');

  assert.strictEqual(uiSearch.searchAll('Bardo Galante', 'player').length, 1, 'Jogador encontra token visivel na cena ativa');
  assert.strictEqual(uiSearch.searchAll('Assassino Invisivel', 'dm').length, 1, 'DM encontra token oculto');
  assert.strictEqual(uiSearch.searchAll('Assassino Invisivel', 'player').length, 0, 'ZERO vazamento de token oculto para jogador');
  assert.strictEqual(uiSearch.searchAll('Covil Secreto do Lich', 'dm').length, 1, 'DM encontra cena inativa');
  assert.strictEqual(uiSearch.searchAll('Arquimago Morto-Vivo', 'dm').length, 1, 'DM encontra token de cena inativa');
  assert.strictEqual(uiSearch.searchAll('Covil Secreto do Lich', 'player').length, 0, 'ZERO vazamento de cena inativa para jogador');
  assert.strictEqual(uiSearch.searchAll('Arquimago Morto-Vivo', 'player').length, 0, 'ZERO vazamento de token de cena inativa para jogador');

  // 3h. Fail-closed quando role e invalido ou desconhecido
  assert.strictEqual(uiSearch.searchAll('Rei Vampiro', 'guest').length, 0, 'Papel desconhecido nao pode receber notas do DM');
  assert.strictEqual(uiSearch.searchAll('Coroa Proibida', '').length, 0, 'Papel vazio nao pode receber bau oculto');

  // --- Teste 4: Modal #extra-modal-root, data-owner, Ctrl+K e navegacao ---
  function createMockElement(id) {
    var attrs = {};
    var listeners = {};
    return {
      id: id || '',
      innerHTML: '',
      value: '',
      focused: false,
      parentNode: null,
      getAttribute: function (name) {
        return Object.prototype.hasOwnProperty.call(attrs, name) ? attrs[name] : null;
      },
      setAttribute: function (name, val) {
        attrs[name] = String(val);
      },
      addEventListener: function (evName, fn) {
        if (!listeners[evName]) listeners[evName] = [];
        listeners[evName].push(fn);
      },
      dispatch: function (evName, ev) {
        var list = listeners[evName] || [];
        for (var i = 0; i < list.length; i++) {
          list[i](ev);
        }
      },
      focus: function () {
        this.focused = true;
      }
    };
  }

  var mockModalRoot = createMockElement('extra-modal-root');
  var mockSearchInput = createMockElement('global-search-input');
  var mockResultsBox = createMockElement('global-search-results');
  var docListeners = {};

  global.document = {
    getElementById: function (id) {
      if (id === 'extra-modal-root') return mockModalRoot;
      if (id === 'global-search-input') return mockSearchInput;
      if (id === 'global-search-results') return mockResultsBox;
      return null;
    },
    addEventListener: function (evName, fn) {
      if (!docListeners[evName]) docListeners[evName] = [];
      docListeners[evName].push(fn);
    },
    dispatch: function (evName, ev) {
      var list = docListeners[evName] || [];
      for (var i = 0; i < list.length; i++) {
        list[i](ev);
      }
    }
  };

  var journalOpened = 0;
  var compendiumOpenedWith = null;
  var handoutOpenedWith = null;
  var changeEvents = [];

  DND.uiJournal = { open: function () { journalOpened += 1; } };
  DND.uiCompendium = { open: function (opts) { compendiumOpenedWith = opts || true; } };
  DND.uiDmTools = { openHandoutPopup: function (h) { handoutOpenedWith = h; } };
  stateMod.on('change', function (info) { changeEvents.push(info); });

  uiSearch.bindEvents();

  // Ctrl+K abre o modal
  var prevented = false;
  global.document.dispatch('keydown', {
    ctrlKey: true,
    metaKey: false,
    altKey: false,
    key: 'k',
    keyCode: 75,
    preventDefault: function () { prevented = true; }
  });
  assert.strictEqual(prevented, true, 'Ctrl+K deve chamar preventDefault');
  assert.strictEqual(mockModalRoot.getAttribute('data-owner'), 'search', 'open deve definir data-owner="search"');
  assert.ok(mockModalRoot.innerHTML.indexOf('global-search-input') !== -1, 'Modal deve renderizar input de busca');
  assert.strictEqual(mockSearchInput.focused, true, 'open deve focar input de busca');

  // Ctrl+K novamente fecha o modal
  global.document.dispatch('keydown', {
    ctrlKey: false,
    metaKey: true,
    altKey: false,
    key: 'K',
    keyCode: 75,
    preventDefault: function () {}
  });
  assert.strictEqual(mockModalRoot.getAttribute('data-owner'), '', 'Cmd+K com modal aberto deve fechar');
  assert.strictEqual(mockModalRoot.innerHTML, '', 'close deve limpar #extra-modal-root quando data-owner === "search"');

  // close() NAO deve limpar #extra-modal-root se outro modal for o dono
  mockModalRoot.setAttribute('data-owner', 'journal');
  mockModalRoot.innerHTML = '<div>Diario Aberto</div>';
  uiSearch.close();
  assert.strictEqual(mockModalRoot.getAttribute('data-owner'), 'journal', 'close nao deve alterar data-owner de outro modal');
  assert.strictEqual(mockModalRoot.innerHTML, '<div>Diario Aberto</div>', 'close nao deve limpar conteudo de outro modal');

  // Helper para simular busca + clique no primeiro resultado
  function openSearchAndClickFirst(queryStr) {
    uiSearch.open(queryStr);
    var fakeBtn = createMockElement('');
    fakeBtn.setAttribute('data-search-idx', '0');
    fakeBtn.parentNode = mockModalRoot;
    mockModalRoot.dispatch('click', { target: fakeBtn });
  }

  // Navegacao: Personagem
  stateMod.data.settings.role = 'dm';
  stateMod.data.settings.activeTab = 'dm';
  changeEvents = [];
  openSearchAndClickFirst('Lyra Ventoluna');
  assert.strictEqual(stateMod.data.settings.activeTab, 'char_lyra', 'Clicar personagem deve definir activeTab');
  assert.strictEqual(changeEvents.length, 1, 'Clicar personagem deve emitir change');
  assert.strictEqual(mockModalRoot.getAttribute('data-owner'), '', 'Modal deve fechar apos clicar');

  // Navegacao: Diario
  journalOpened = 0;
  openSearchAndClickFirst('Torre Quebrada');
  assert.strictEqual(journalOpened, 1, 'Clicar diario deve abrir DND.uiJournal.open()');

  // Navegacao: Handout
  handoutOpenedWith = null;
  openSearchAndClickFirst('Carta do Prefeito');
  assert.ok(handoutOpenedWith && handoutOpenedWith.id === 'hand_pub', 'Clicar handout deve chamar openHandoutPopup');

  // Navegacao: Cena do Mapa (DM muda cena ativa + abre aba map)
  stateMod.data.settings.role = 'dm';
  stateMod.data.activeSceneId = 'scene_active';
  changeEvents = [];
  openSearchAndClickFirst('Covil Secreto do Lich');
  assert.strictEqual(stateMod.data.activeSceneId, 'scene_inactive', 'DM clicar cena deve chamar setActiveScene');
  assert.strictEqual(stateMod.data.settings.activeTab, 'map', 'Clicar cena deve ir para aba map');
  assert.strictEqual(changeEvents.length, 1, 'Clicar cena deve emitir change');

  // Navegacao: Nota DM / Preset / Loot / Shop / Clock (DM vai para aba dm)
  stateMod.data.settings.role = 'dm';
  stateMod.data.settings.activeTab = 'char_kaelen';
  changeEvents = [];
  openSearchAndClickFirst('Rei Vampiro');
  assert.strictEqual(stateMod.data.settings.activeTab, 'dm', 'DM clicar nota DM deve ir para aba dm');
  assert.strictEqual(changeEvents.length, 1, 'DM clicar nota DM deve emitir change');

  // Navegacao: Homebrew -> abre Compendio
  compendiumOpenedWith = null;
  openSearchAndClickFirst('Elixir da Brasa');
  assert.ok(compendiumOpenedWith, 'Clicar homebrew deve chamar DND.uiCompendium.open()');

  // Navegacao: Jogador clicando loja aberta NUNCA vai para aba dm
  stateMod.data.settings.role = 'player';
  stateMod.data.settings.activeTab = 'map';
  openSearchAndClickFirst('Ferreiro Aberto');
  assert.notStrictEqual(stateMod.data.settings.activeTab, 'dm', 'Jogador NUNCA deve ser levado para aba dm');

  // --- Teste 5: Verificacao estatica de compatibilidade Safari 12.1 / ES2017 ---
  var src = fs.readFileSync(path.join(__dirname, '..', 'js', 'ui-search.js'), 'utf8');
  var bannedPatterns = [
    { name: 'optional chaining', re: new RegExp('\\?' + '\\.') },
    { name: 'nullish coalescing', re: new RegExp('\\?' + '\\?') },
    { name: 'replace-all', re: new RegExp('\\.replace' + 'All\\s*\\(') },
    { name: 'array-at', re: new RegExp('\\.a' + 't\\s*\\(') },
    { name: 'has-own', re: new RegExp('Object\\.has' + 'Own\\b') },
    { name: 'from-entries', re: new RegExp('Object\\.from' + 'Entries\\b') },
    { name: 'structured-clone', re: new RegExp('\\bstructured' + 'Clone\\b') },
    { name: 'random-uuid', re: new RegExp('\\brandom' + 'UUID\\b') },
    { name: 'abort-signal', re: new RegExp('\\bAbort' + 'Signal\\b') },
    { name: 'arrow function', re: new RegExp('=' + '>') },
    { name: 'template literal', re: new RegExp('\\x60') },
    { name: 'es6 c-decl', re: new RegExp('\\bcon' + 'st\\b') },
    { name: 'es6 l-decl', re: new RegExp('\\ble' + 't\\b') },
    { name: 'esm imp', re: new RegExp('\\bimp' + 'ort\\b') },
    { name: 'esm exp', re: new RegExp('\\bexp' + 'ort\\b') }
  ];
  for (var bp = 0; bp < bannedPatterns.length; bp++) {
    assert.strictEqual(
      bannedPatterns[bp].re.test(src),
      false,
      'js/ui-search.js contem token proibido para Safari 12.1: ' + bannedPatterns[bp].name
    );
  }

  delete global.document;
  console.log('OK: Todos os testes de busca global e privacidade (DM vs Jogador) passaram!');
})();
