/* ==========================================================================
   Testes unitarios do Resumo da Sessao, Estatisticas de Dados e Markdown
   Execucao: node tests/session-recap.test.js
   ========================================================================== */
(function () {
  'use strict';

  var assert = require('assert');
  var fs = require('fs');
  var path = require('path');

  // Carrega modulos na ordem do index.html
  require(path.join(__dirname, '..', 'js', 'utils.js'));
  require(path.join(__dirname, '..', 'js', 'state.js'));
  require(path.join(__dirname, '..', 'js', 'ui-session-recap.js'));

  var DND = global.DND;
  var stateMod = DND.state;
  var recap = DND.uiSessionRecap;

  // --- Teste 1: API publica ---
  assert.strictEqual(typeof recap, 'object', 'DND.uiSessionRecap deve existir');
  assert.strictEqual(typeof recap.open, 'function', 'open deve ser funcao');
  assert.strictEqual(typeof recap.close, 'function', 'close deve ser funcao');
  assert.strictEqual(typeof recap.bindEvents, 'function', 'bindEvents deve ser funcao');
  assert.strictEqual(typeof recap.computeDiceStats, 'function', 'computeDiceStats deve ser funcao');
  assert.strictEqual(typeof recap.buildSessionMarkdown, 'function', 'buildSessionMarkdown deve ser funcao');

  // --- Teste 2: computeDiceStats em logs vazios ou invalidos (sem NaN / divisao por zero) ---
  var emptyStats = recap.computeDiceStats([], 'player');
  assert.strictEqual(emptyStats.totalRolls, 0);
  assert.strictEqual(emptyStats.totalCrits, 0);
  assert.strictEqual(emptyStats.totalFumbles, 0);
  assert.strictEqual(emptyStats.avgD20, null);
  assert.strictEqual(isNaN(emptyStats.avgD20), false);
  assert.strictEqual(emptyStats.highestRoll, null);
  assert.deepStrictEqual(emptyStats.byRoller, []);
  assert.strictEqual(emptyStats.luckiestRoller, null);
  assert.strictEqual(emptyStats.unluckiestRoller, null);

  var nullStats = recap.computeDiceStats(null, 'dm');
  assert.strictEqual(nullStats.totalRolls, 0);
  assert.strictEqual(nullStats.avgD20, null);
  assert.deepStrictEqual(nullStats.byRoller, []);

  // Apenas rolagens sem d20 (ex: dano 2d6+3) -> sem NaN em avgD20
  var nonD20Stats = recap.computeDiceStats([
    {
      id: 'r_dmg_1',
      roller: 'Kaelen',
      label: 'Dano Machado',
      formula: '2d6+3',
      rolls: [{ expr: '2d6', sides: 6, sign: 1, values: [5, 4], kept: [5, 4] }],
      total: 12,
      isCrit: false,
      isFumble: false,
      secret: false
    }
  ], 'player');
  assert.strictEqual(nonD20Stats.totalRolls, 1);
  assert.strictEqual(nonD20Stats.avgD20, null);
  assert.strictEqual(nonD20Stats.highestRoll.total, 12);
  assert.strictEqual(nonD20Stats.byRoller.length, 1);
  assert.strictEqual(nonD20Stats.byRoller[0].avgD20, null);
  assert.strictEqual(nonD20Stats.byRoller[0].bestTotal, 12);

  // --- Teste 3: computeDiceStats populado + privacidade estrita de rolagens secretas ---
  var diceLogFixture = [
    {
      id: 'r1',
      roller: 'Kaelen',
      label: 'Machado de Batalha',
      formula: '1d20+5',
      rolls: [{ expr: '1d20', sides: 20, sign: 1, values: [20], kept: [20] }],
      total: 25,
      isCrit: true,
      isFumble: false,
      secret: false
    },
    {
      id: 'r2',
      roller: 'Kaelen',
      label: 'Atletismo (Vantagem)',
      formula: '1d20+5',
      rolls: [{ expr: '1d20(Vant)', sides: 20, sign: 1, values: [6, 16], kept: [16] }],
      total: 21,
      isCrit: false,
      isFumble: false,
      secret: false
    },
    {
      id: 'r3',
      roller: 'Lyra',
      label: 'Arcanismo',
      formula: '1d20+5',
      rolls: [{ expr: '1d20', sides: 20, sign: 1, values: [1], kept: [1] }],
      total: 6,
      isCrit: false,
      isFumble: true,
      secret: false
    },
    {
      id: 'r4',
      roller: 'Lyra',
      label: 'Raio de Fogo',
      formula: '1d20+5',
      rolls: [{ expr: '1d20', sides: 20, sign: 1, values: [7], kept: [7] }],
      total: 12,
      isCrit: false,
      isFumble: false,
      secret: false
    },
    {
      id: 'r5_secret',
      roller: 'Mestre Oculto',
      label: 'Emboscada do Dragao Secreto',
      formula: '1d20+12',
      rolls: [{ expr: '1d20', sides: 20, sign: 1, values: [20], kept: [20] }],
      total: 32,
      isCrit: true,
      isFumble: false,
      secret: true
    }
  ];

  // Modo Jogador: ignora r5_secret completamente
  var playerStats = recap.computeDiceStats(diceLogFixture, 'player');
  assert.strictEqual(playerStats.totalRolls, 4, 'Jogador nao deve contar rolagem secreta');
  assert.strictEqual(playerStats.totalCrits, 1, 'Jogador deve ver apenas 1 critico publico');
  assert.strictEqual(playerStats.totalFumbles, 1, 'Jogador deve ver 1 falha publica');
  // d20 publicos: 20, 16, 1, 7 -> soma 44 / 4 = 11
  assert.strictEqual(playerStats.avgD20, 11, 'Media d20 publica deve ser 11');
  assert.strictEqual(playerStats.highestRoll.total, 25, 'Maior rolagem para jogador nao pode ser a secreta (32)');
  assert.strictEqual(playerStats.highestRoll.roller, 'Kaelen');
  assert.strictEqual(playerStats.byRoller.length, 2, 'Mestre Oculto nao pode aparecer em byRoller do jogador');
  assert.strictEqual(playerStats.luckiestRoller.roller, 'Kaelen', 'Kaelen deve ser o mais sortudo (media 18)');
  assert.strictEqual(playerStats.luckiestRoller.avgD20, 18);
  assert.strictEqual(playerStats.unluckiestRoller.roller, 'Lyra', 'Lyra deve ser a mais azarada (media 4)');
  assert.strictEqual(playerStats.unluckiestRoller.avgD20, 4);

  // Fail-closed quando role e omitido ou invalido
  var defaultRoleStats = recap.computeDiceStats(diceLogFixture);
  assert.strictEqual(defaultRoleStats.totalRolls, 4, 'Role omitido deve falhar fechado (ignorar secretas)');
  assert.strictEqual(recap.computeDiceStats(diceLogFixture, 'guest').totalRolls, 4, 'Role desconhecido deve ignorar secretas');

  // Log contendo APENAS rolagens secretas -> vazio para jogador
  var onlySecretPlayer = recap.computeDiceStats([diceLogFixture[4]], 'player');
  assert.strictEqual(onlySecretPlayer.totalRolls, 0);
  assert.strictEqual(onlySecretPlayer.highestRoll, null);
  assert.deepStrictEqual(onlySecretPlayer.byRoller, []);

  // Modo DM: inclui r5_secret
  var dmStats = recap.computeDiceStats(diceLogFixture, 'dm');
  assert.strictEqual(dmStats.totalRolls, 5, 'DM deve ver todas as 5 rolagens');
  assert.strictEqual(dmStats.totalCrits, 2, 'DM deve ver 2 criticos');
  assert.strictEqual(dmStats.highestRoll.total, 32, 'DM ve maior rolagem secreta (32)');
  assert.strictEqual(dmStats.highestRoll.roller, 'Mestre Oculto');
  // d20 DM: 20, 16, 1, 7, 20 -> soma 64 / 5 = 12.8
  assert.strictEqual(dmStats.avgD20, 12.8, 'Media d20 do DM deve ser 12.8');
  assert.strictEqual(dmStats.byRoller.length, 3);
  assert.strictEqual(dmStats.luckiestRoller.roller, 'Mestre Oculto');
  assert.strictEqual(dmStats.unluckiestRoller.roller, 'Lyra');

  // --- Teste 4: buildSessionMarkdown + privacidade estrita ---
  var manyJournal = [];
  for (var jIdx = 1; jIdx <= 13; jIdx++) {
    manyJournal.push({
      id: 'jrn_' + jIdx,
      ts: Date.now() - jIdx * 1000,
      author: 'Mesa',
      category: jIdx % 2 === 0 ? 'NPC' : 'Miss\u00e3o',
      title: 'Entrada Diario #' + jIdx,
      text: 'Detalhe da entrada ' + jIdx,
      done: jIdx === 1
    });
  }

  var stateFixture = {
    worldTime: {
      day: 7,
      hour: 8,
      minute: 5,
      weather: 'Tempestade Arcana',
      location: 'Torre de Obsidiana',
      moonPhase: 'Lua Cheia'
    },
    characters: [
      {
        id: 'c1',
        name: 'Kaelen | Forjaforte',
        className: 'Guerreiro (Campe\u00e3o)',
        level: 5,
        hp: 42,
        hpMax: 48,
        hpTemp: 5,
        xp: 6500
      },
      {
        id: 'c2',
        name: 'Lyra Ventoluna',
        className: 'Maga (Ilusionista)',
        level: 5,
        hp: 28,
        hpMax: 28,
        hpTemp: 0,
        xp: 6500
      }
    ],
    clocks: [
      {
        id: 'clk_vis',
        title: 'Cerco da Muralha',
        segments: 6,
        filled: 3,
        kind: 'threat',
        visibleToPlayers: true,
        notes: 'SEGREDO_NOTA_RELOGIO_DM'
      },
      {
        id: 'clk_hid',
        title: 'Traicao do Conselheiro Oculto',
        segments: 8,
        filled: 5,
        kind: 'threat',
        visibleToPlayers: false,
        notes: 'SEGREDO_CONSELHEIRO'
      }
    ],
    journal: manyJournal,
    lootChests: [
      {
        id: 'chest_rev',
        name: 'Ba\u00fa da Cripta Aberta',
        revealed: true,
        coins: { pc: 0, pp: 20, pe: 0, po: 150, pl: 0 },
        items: [
          { id: 'it1', name: 'Po\u00e7\u00e3o de Cura Superior', qty: 2, claimedBy: 'Kaelen' }
        ]
      },
      {
        id: 'chest_hid',
        name: 'Tesouro Secreto do Lich',
        revealed: false,
        coins: { pc: 0, pp: 0, pe: 0, po: 9999, pl: 50 },
        items: [
          { id: 'it2', name: 'Filacteria Proibida', qty: 1, claimedBy: '' }
        ]
      }
    ],
    diceLog: diceLogFixture,
    chatLog: [
      {
        id: 'msg_whisper',
        senderName: 'Mestre',
        senderRole: 'dm',
        target: 'c1',
        targetName: 'Kaelen',
        text: 'SUSSURRO_SECRETO_APENAS_KAELEN'
      }
    ],
    dmNotes: [
      {
        id: 'dm_1',
        title: 'Trama Secreta Final',
        content: 'SEGREDO_ABSOLUTO_DO_MESTRE_VAMPIRO'
      }
    ]
  };

  var playerMd = recap.buildSessionMarkdown(stateFixture, 'player');

  // Cabecalho Tempo de Mundo
  assert.ok(playerMd.indexOf('Dia 7 \u2022 08:05') !== -1, 'Deve conter Dia 7 • 08:05 formatado');
  assert.ok(playerMd.indexOf('Tempestade Arcana') !== -1, 'Deve conter clima');
  assert.ok(playerMd.indexOf('Torre de Obsidiana') !== -1, 'Deve conter local');
  assert.ok(playerMd.indexOf('Lua Cheia') !== -1, 'Deve conter lua');

  // Tabela do grupo
  assert.ok(playerMd.indexOf('| Personagem | Classe | N\u00edvel | PV | XP |') !== -1, 'Deve conter tabela do grupo');
  assert.ok(playerMd.indexOf('Kaelen / Forjaforte') !== -1, 'Pipe no nome deve ser sanitizado na tabela');
  assert.ok(playerMd.indexOf('42/48 (+5)') !== -1, 'Deve mostrar PV e PV temporario');
  assert.ok(playerMd.indexOf('Lyra Ventoluna') !== -1, 'Deve listar Lyra');

  // Relogios: visivel sim, oculto e notas internas NAO
  assert.ok(playerMd.indexOf('Cerco da Muralha') !== -1, 'Jogador deve ver relogio publico');
  assert.strictEqual(playerMd.indexOf('Traicao do Conselheiro Oculto'), -1, 'ZERO vazamento de relogio oculto para jogador');
  assert.strictEqual(playerMd.indexOf('SEGREDO_NOTA_RELOGIO_DM'), -1, 'ZERO vazamento de nota interna de relogio para jogador');
  assert.strictEqual(playerMd.indexOf('SEGREDO_CONSELHEIRO'), -1, 'ZERO vazamento de nota de relogio oculto');

  // Diario: ate 10 entradas recentes
  assert.ok(playerMd.indexOf('Entrada Diario #1') !== -1, 'Deve incluir entrada #1');
  assert.ok(playerMd.indexOf('Entrada Diario #10') !== -1, 'Deve incluir entrada #10');
  assert.strictEqual(playerMd.indexOf('Entrada Diario #11'), -1, 'Nao deve incluir mais de 10 entradas recentes do diario');

  // Baus: revelado sim, oculto NAO
  assert.ok(playerMd.indexOf('Ba\u00fa da Cripta Aberta') !== -1, 'Jogador deve ver bau revelado');
  assert.ok(playerMd.indexOf('150 PO, 20 PP') !== -1, 'Deve resumir moedas do bau revelado');
  assert.ok(playerMd.indexOf('Po\u00e7\u00e3o de Cura Superior') !== -1, 'Deve listar itens do bau revelado');
  assert.strictEqual(playerMd.indexOf('Tesouro Secreto do Lich'), -1, 'ZERO vazamento de bau nao revelado para jogador');
  assert.strictEqual(playerMd.indexOf('Filacteria Proibida'), -1, 'ZERO vazamento de item de bau nao revelado');
  assert.strictEqual(playerMd.indexOf('9999 PO'), -1, 'ZERO vazamento de moedas de bau nao revelado');

  // Dados, DM notes e sussurros: ZERO vazamento para jogador
  assert.ok(playerMd.indexOf('**Total de Rolagens:** 4') !== -1, 'Markdown do jogador deve mostrar 4 rolagens publicas');
  assert.strictEqual(playerMd.indexOf('Mestre Oculto'), -1, 'ZERO vazamento de rolador secreto para jogador');
  assert.strictEqual(playerMd.indexOf('Emboscada do Dragao Secreto'), -1, 'ZERO vazamento de rotulo de rolagem secreta');
  assert.strictEqual(playerMd.indexOf('Trama Secreta Final'), -1, 'ZERO vazamento de titulo dmNotes para jogador');
  assert.strictEqual(playerMd.indexOf('SEGREDO_ABSOLUTO_DO_MESTRE_VAMPIRO'), -1, 'ZERO vazamento de conteudo dmNotes');
  assert.strictEqual(playerMd.indexOf('SUSSURRO_SECRETO_APENAS_KAELEN'), -1, 'ZERO vazamento de sussurros para jogador');

  // Modo DM: ve relogio oculto, bau oculto e rolagem secreta (e ainda assim dmNotes nao vazam acidentalmente)
  var dmMd = recap.buildSessionMarkdown(stateFixture, 'dm');
  assert.ok(dmMd.indexOf('Traicao do Conselheiro Oculto') !== -1, 'DM deve ver relogio oculto no resumo');
  assert.ok(dmMd.indexOf('Tesouro Secreto do Lich') !== -1, 'DM deve ver bau oculto no resumo');
  assert.ok(dmMd.indexOf('**Total de Rolagens:** 5') !== -1, 'DM deve ver 5 rolagens no resumo');
  assert.ok(dmMd.indexOf('Mestre Oculto') !== -1, 'DM deve ver rolagem secreta nas estatisticas');

  // --- Teste 5: Higiene do modal #extra-modal-root + data-owner="recap" e interacoes ---
  function createMockElement(id) {
    var attrs = {};
    var listeners = {};
    return {
      id: id || '',
      innerHTML: '',
      value: '',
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
      }
    };
  }

  var mockModalRoot = createMockElement('extra-modal-root');
  var mockTextarea = createMockElement('recap-markdown-textarea');
  var docListeners = {};
  var downloadedAnchors = [];

  global.document = {
    getElementById: function (id) {
      if (id === 'extra-modal-root') return mockModalRoot;
      if (id === 'recap-markdown-textarea') return mockTextarea;
      return null;
    },
    createElement: function (tag) {
      return {
        tagName: String(tag || '').toUpperCase(),
        style: {},
        href: '',
        download: '',
        clicked: false,
        click: function () {
          this.clicked = true;
          downloadedAnchors.push({ href: this.href, download: this.download });
        }
      };
    },
    body: {
      appendChild: function () {},
      removeChild: function () {}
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

  var origURL = global.URL;
  var origBlob = global.Blob;
  global.Blob = function (parts, opts) {
    this.parts = parts;
    this.opts = opts;
  };
  global.URL = {
    createObjectURL: function () { return 'blob:mock-cronica'; },
    revokeObjectURL: function () {}
  };

  // Prepara estado real no DND.state
  stateMod.data.settings.role = 'player';
  stateMod.data.settings.displayName = 'Kaelen';
  stateMod.data.worldTime = stateFixture.worldTime;
  stateMod.data.characters = stateFixture.characters;
  stateMod.data.clocks = stateFixture.clocks;
  stateMod.data.journal = [];
  stateMod.data.lootChests = stateFixture.lootChests;
  stateMod.data.diceLog = diceLogFixture;
  stateMod.data.dmNotes = stateFixture.dmNotes;

  var journalSyncCalls = 0;
  var copiedText = '';
  var toastMessages = [];

  DND.sync = {
    publishJournalSync: function () {
      journalSyncCalls += 1;
    }
  };
  var origCopyText = DND.utils.copyText;
  var origShowToast = DND.utils.showToast;
  DND.utils.copyText = function (txt) {
    copiedText = txt;
    return Promise.resolve(true);
  };
  DND.utils.showToast = function (msg) {
    toastMessages.push(msg);
  };

  recap.bindEvents();

  // Abre modal (aba padrao stats)
  recap.open();
  assert.strictEqual(mockModalRoot.getAttribute('data-owner'), 'recap', 'open deve definir data-owner="recap"');
  assert.ok(mockModalRoot.innerHTML.indexOf('Estat\u00edsticas de Dados') !== -1, 'Deve renderizar aba Estatisticas');
  assert.ok(mockModalRoot.innerHTML.indexOf('Kaelen') !== -1, 'Deve renderizar tabela com Kaelen');
  assert.strictEqual(mockModalRoot.innerHTML.indexOf('Mestre Oculto'), -1, 'UI em modo jogador nao pode mostrar rolagem secreta');

  // Troca para aba Markdown
  var btnTabMd = createMockElement('');
  btnTabMd.setAttribute('data-recap-tab', 'markdown');
  btnTabMd.parentNode = mockModalRoot;
  mockModalRoot.dispatch('click', { target: btnTabMd });
  assert.ok(mockModalRoot.innerHTML.indexOf('recap-markdown-textarea') !== -1, 'Aba Markdown deve renderizar textarea');

  // Simula edicao no textarea e clique em Copiar e Salvar no Diario
  mockTextarea.value = '# Cronica Editada\nResumo da batalha na torre.';
  mockModalRoot.dispatch('input', { target: mockTextarea });

  var btnCopy = createMockElement('');
  btnCopy.setAttribute('data-recap-action', 'copy');
  btnCopy.parentNode = mockModalRoot;
  mockModalRoot.dispatch('click', { target: btnCopy });
  assert.strictEqual(copiedText, '# Cronica Editada\nResumo da batalha na torre.', 'Copiar deve usar utils.copyText com o texto do textarea');

  var btnSaveJournal = createMockElement('');
  btnSaveJournal.setAttribute('data-recap-action', 'save-journal');
  btnSaveJournal.parentNode = mockModalRoot;
  mockModalRoot.dispatch('click', { target: btnSaveJournal });
  assert.strictEqual(stateMod.data.journal.length, 1, 'Salvar no Diario deve adicionar entrada em state.data.journal');
  assert.strictEqual(stateMod.data.journal[0].text, '# Cronica Editada\nResumo da batalha na torre.');
  assert.strictEqual(stateMod.data.journal[0].author, 'Kaelen');
  assert.strictEqual(journalSyncCalls, 1, 'Salvar no Diario deve chamar DND.sync.publishJournalSync()');
  assert.ok(toastMessages.length >= 1, 'Salvar no Diario deve exibir toast');

  // Baixar .md
  var btnDownload = createMockElement('');
  btnDownload.setAttribute('data-recap-action', 'download');
  btnDownload.parentNode = mockModalRoot;
  mockModalRoot.dispatch('click', { target: btnDownload });
  assert.strictEqual(downloadedAnchors.length, 1, 'Baixar .md deve acionar download via Blob/URL');
  assert.strictEqual(downloadedAnchors[0].download, 'cronica-sessao-dia-7.md', 'Nome do arquivo .md deve refletir o Dia atual');

  // Escape fecha quando data-owner === 'recap'
  global.document.dispatch('keydown', { key: 'Escape', keyCode: 27 });
  assert.strictEqual(mockModalRoot.getAttribute('data-owner'), '', 'Escape deve fechar modal quando dono e recap');
  assert.strictEqual(mockModalRoot.innerHTML, '');

  // Abre novamente e fecha via close()
  recap.open('markdown');
  assert.strictEqual(mockModalRoot.getAttribute('data-owner'), 'recap');
  recap.close();
  assert.strictEqual(mockModalRoot.getAttribute('data-owner'), '', 'close deve limpar data-owner quando dono e recap');
  assert.strictEqual(mockModalRoot.innerHTML, '', 'close deve limpar innerHTML quando dono e recap');

  // Higiene: close() NAO pode limpar #extra-modal-root se outro modal for o dono!
  mockModalRoot.setAttribute('data-owner', 'search');
  mockModalRoot.innerHTML = '<div>Busca Global Ativa</div>';
  recap.close();
  assert.strictEqual(mockModalRoot.getAttribute('data-owner'), 'search', 'close NAO deve alterar data-owner de outro modal');
  assert.strictEqual(mockModalRoot.innerHTML, '<div>Busca Global Ativa</div>', 'close NAO deve limpar HTML de outro modal');

  // Eventos em #extra-modal-root com outro data-owner devem ser ignorados
  var foreignCloseBtn = createMockElement('');
  foreignCloseBtn.setAttribute('data-recap-close', '1');
  foreignCloseBtn.parentNode = mockModalRoot;
  mockModalRoot.dispatch('click', { target: foreignCloseBtn });
  assert.strictEqual(mockModalRoot.getAttribute('data-owner'), 'search', 'Clique com outro data-owner deve ser ignorado');
  assert.strictEqual(mockModalRoot.innerHTML, '<div>Busca Global Ativa</div>');

  // Regressao: se recap estava aberto na aba stats e outro modal assumiu #extra-modal-root sem chamar recap.close(),
  // eventos 'dice' e 'change' NAO podem sequestrar ou sobrescrever o modal ativo!
  recap.open('stats');
  assert.strictEqual(mockModalRoot.getAttribute('data-owner'), 'recap');
  mockModalRoot.setAttribute('data-owner', 'search');
  mockModalRoot.innerHTML = '<div>Busca Global Sobrepos</div>';
  stateMod.emit('dice', { id: 'r_live_test' });
  stateMod.emit('change', { source: 'live_test' });
  assert.strictEqual(mockModalRoot.getAttribute('data-owner'), 'search', 'Eventos dice/change NAO devem alterar data-owner de outro modal');
  assert.strictEqual(mockModalRoot.innerHTML, '<div>Busca Global Sobrepos</div>', 'Eventos dice/change NAO devem sobrescrever HTML de outro modal');
  recap.close();
  assert.strictEqual(mockModalRoot.getAttribute('data-owner'), 'search');
  assert.strictEqual(mockModalRoot.innerHTML, '<div>Busca Global Sobrepos</div>');

  // Restaura utilitarios
  DND.utils.copyText = origCopyText;
  DND.utils.showToast = origShowToast;
  global.URL = origURL;
  global.Blob = origBlob;
  delete global.document;

  // --- Teste 6: Verificacao estatica de compatibilidade Safari 12.1 / ES2017 ---
  var src = fs.readFileSync(path.join(__dirname, '..', 'js', 'ui-session-recap.js'), 'utf8');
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
      'js/ui-session-recap.js contem token proibido para Safari 12.1: ' + bannedPatterns[bp].name
    );
  }

  console.log('OK: Todos os testes de resumo da sessao, estatisticas de dados, Markdown e privacidade passaram!');
})();
