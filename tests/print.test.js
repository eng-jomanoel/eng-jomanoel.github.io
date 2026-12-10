/* ==========================================================================
   Testes unitarios da Ficha Imprimivel / PDF e Folha do Mestre (Grupo)
   Execucao: node tests/print.test.js
   ========================================================================== */
(function () {
  'use strict';

  var assert = require('assert');
  var fs = require('fs');
  var path = require('path');

  // Carrega modulos na ordem do index.html
  require(path.join(__dirname, '..', 'js', 'utils.js'));
  require(path.join(__dirname, '..', 'js', 'state.js'));
  require(path.join(__dirname, '..', 'js', 'ui-print.js'));

  var DND = global.DND;
  var stateMod = DND.state;
  var uiPrint = DND.uiPrint;

  // --- Teste 1: API publica ---
  assert.strictEqual(typeof uiPrint, 'object', 'DND.uiPrint deve existir');
  assert.strictEqual(typeof uiPrint.open, 'function', 'open deve ser funcao');
  assert.strictEqual(typeof uiPrint.close, 'function', 'close deve ser funcao');
  assert.strictEqual(typeof uiPrint.bindEvents, 'function', 'bindEvents deve ser funcao');
  assert.strictEqual(typeof uiPrint.buildPrintableSheetHtml, 'function', 'buildPrintableSheetHtml deve ser funcao');
  assert.strictEqual(typeof uiPrint.buildPrintableDmCheatSheetHtml, 'function', 'buildPrintableDmCheatSheetHtml deve ser funcao');

  // --- Teste 2: buildPrintableSheetHtml — completude de todas as secoes ---
  var fullChar = stateMod.createDefaultCharacter({
    id: 'char_full_1',
    name: 'Lyra Ventoluna',
    playerName: 'Ana',
    className: 'Maga (Ilusionista)',
    species: 'Elfa',
    background: 'S\u00e1bia',
    level: 5,
    xp: 6850,
    heroicInspiration: true,
    spellAbility: 'int',
    hp: 32,
    hpMax: 34,
    hpTemp: 6,
    ac: 15,
    initBonus: 2,
    speed: '9 m',
    hitDice: '5d6',
    hitDiceUsed: 1,
    deathSaves: { ok: 1, fail: 0 },
    exhaustion: 0,
    conditions: ['Invis\u00edvel'],
    concentration: { active: true, spell: 'Imagem Maior' },
    abilities: { for: 8, des: 14, con: 14, int: 18, sab: 12, car: 10 },
    saves: { for: 0, des: 0, con: 0, int: 1, sab: 1, car: 0 },
    attacks: [
      {
        id: 'atk_1',
        name: 'Raio de Fogo',
        bonus: '+7',
        damage: '2d10 fogo',
        mastery: 'Truque Arcano',
        notes: 'Alcance 36 m'
      },
      {
        id: 'atk_2',
        name: 'Adaga Prateada',
        bonus: '+5',
        damage: '1d4+2 perf',
        mastery: 'Corte R\u00e1pido (Nick)',
        notes: 'Acuidade, Leve'
      }
    ],
    features: [
      {
        id: 'feat_1',
        name: 'Recupera\u00e7\u00e3o Arcana',
        category: 'Classe',
        uses: 1,
        maxUses: 1,
        recharge: 'Descanso Longo',
        description: 'Recupera espa\u00e7os de magia em descanso curto.'
      },
      {
        id: 'feat_2',
        name: 'Bola de Fogo',
        category: 'Magia',
        uses: 0,
        maxUses: 0,
        recharge: 'Espa\u00e7o 3\u00ba',
        description: '8d6 de dano de fogo em esfera de 6 m.'
      }
    ],
    currency: { pc: 12, pp: 34, pe: 2, po: 145, pl: 3 },
    inventory: [
      { id: 'inv_1', name: 'Grim\u00f3rio Prateado', qty: 1, tag: 'Foco Arcano', attuned: false, notes: 'Capa de prata' },
      { id: 'inv_2', name: 'Amuleto da N\u00e9voa', qty: 1, tag: 'M\u00e1gico', attuned: true, notes: 'Passos Nebulosos 1x/dia' }
    ],
    proficiencies: 'Adagas, Dardos, Fundas, Bord\u00f5es',
    languages: 'Comum, \u00c9lfico, Drac\u00f4nico',
    notes: 'Investigar a torre ao norte.\nConversar com o arquimago.'
  });
  fullChar.skills.arcanismo = 2;    // Especializacao (◈): +4 + 6 = +10
  fullChar.skills.investigacao = 1; // Proficiente (●): +4 + 3 = +7
  fullChar.skills.percepcao = 1;    // Proficiente (●): +1 + 3 = +4 -> Passiva 14
  fullChar.skills.intuicao = 0;     // Sem prof (○): +1 -> Passiva 11
  fullChar.spellSlots['1'] = { used: 1, max: 4 };
  fullChar.spellSlots['2'] = { used: 0, max: 3 };
  fullChar.spellSlots['3'] = { used: 2, max: 2 };
  fullChar.spellSlots.pact = { used: 1, max: 2, level: 2 };

  var sheetHtml = uiPrint.buildPrintableSheetHtml(fullChar);

  // Documento HTML5 standalone
  assert.ok(sheetHtml.indexOf('<!DOCTYPE html>') === 0, 'Deve iniciar com <!DOCTYPE html>');
  assert.ok(sheetHtml.indexOf('<html lang="pt-BR">') !== -1, 'Deve declarar lang="pt-BR"');
  assert.ok(sheetHtml.indexOf('@media print') !== -1, 'Deve incluir regras @media print');
  assert.ok(sheetHtml.indexOf('</html>') !== -1, 'Deve fechar tag </html>');

  // Identidade e cabecalho
  assert.ok(sheetHtml.indexOf('Lyra Ventoluna') !== -1, 'Deve conter nome do personagem');
  assert.ok(sheetHtml.indexOf('Maga (Ilusionista)') !== -1, 'Deve conter classe');
  assert.ok(sheetHtml.indexOf('Elfa') !== -1, 'Deve conter especie');
  assert.ok(sheetHtml.indexOf('S\u00e1bia') !== -1, 'Deve conter antecedente');
  assert.ok(sheetHtml.indexOf('N\u00edvel 5') !== -1, 'Deve conter nivel');
  assert.ok(sheetHtml.indexOf('XP: 6850') !== -1, 'Deve conter XP');
  assert.ok(sheetHtml.indexOf('Prof.: +3') !== -1, 'Deve conter bonus de proficiencia +3');
  assert.ok(sheetHtml.indexOf('Inspira\u00e7\u00e3o Heroica') !== -1, 'Deve exibir Inspiracao Heroica');

  // Vitais e conjuracao
  assert.ok(sheetHtml.indexOf('32 / 34') !== -1, 'Deve conter PV atual / maximo');
  assert.ok(sheetHtml.indexOf('+6 temp') !== -1, 'Deve conter PV temporario');
  assert.ok(sheetHtml.indexOf('>15<') !== -1, 'Deve conter CA 15');
  assert.ok(sheetHtml.indexOf('9 m') !== -1, 'Deve conter deslocamento');
  assert.ok(sheetHtml.indexOf('+4') !== -1, 'Deve conter iniciativa +4 (DES +2 + initBonus +2)');
  assert.ok(sheetHtml.indexOf('5d6') !== -1, 'Deve conter dados de vida');
  assert.ok(sheetHtml.indexOf('Perc. Passiva') !== -1, 'Deve conter secao de Percepcao Passiva');
  assert.ok(sheetHtml.indexOf('>14<') !== -1, 'Deve conter Percepcao Passiva 14');
  // Spell Save DC: 8 + 3 (prof) + 4 (INT 18) = 15; Spell Attack: +7
  assert.ok(sheetHtml.indexOf('CD 15') !== -1, 'Deve conter CD de Magia 15');
  assert.ok(sheetHtml.indexOf('Atq. +7') !== -1, 'Deve conter Ataque Magico +7');
  assert.ok(sheetHtml.indexOf('Invis\u00edvel') !== -1, 'Deve exibir condicoes ativas');
  assert.ok(sheetHtml.indexOf('Imagem Maior') !== -1, 'Deve exibir concentracao ativa');

  // Todos os 6 atributos e salvaguardas
  for (var a = 0; a < stateMod.ABILITIES.length; a++) {
    assert.ok(sheetHtml.indexOf(stateMod.ABILITIES[a].label) !== -1, 'Deve conter sigla do atributo ' + stateMod.ABILITIES[a].label);
    assert.ok(sheetHtml.indexOf(stateMod.ABILITIES[a].full) !== -1, 'Deve conter nome do atributo ' + stateMod.ABILITIES[a].full);
  }

  // Todas as 18 pericias PT-BR + marcadores ○ / ● / ◈
  for (var s = 0; s < stateMod.SKILLS.length; s++) {
    assert.ok(sheetHtml.indexOf(stateMod.SKILLS[s].label) !== -1, 'Deve conter pericia ' + stateMod.SKILLS[s].label);
  }
  assert.ok(sheetHtml.indexOf('\u25cb') !== -1, 'Deve conter marcador ○ de sem proficiencia');
  assert.ok(sheetHtml.indexOf('\u25cf') !== -1, 'Deve conter marcador ● de proficiencia');
  assert.ok(sheetHtml.indexOf('\u25c8') !== -1, 'Deve conter marcador ◈ de especializacao');
  assert.ok(sheetHtml.indexOf('+10') !== -1, 'Deve calcular Arcanismo com especializacao (+10)');

  // Ataques & Maestrias
  assert.ok(sheetHtml.indexOf('Raio de Fogo') !== -1, 'Deve listar ataque Raio de Fogo');
  assert.ok(sheetHtml.indexOf('Corte R\u00e1pido (Nick)') !== -1, 'Deve listar maestria de arma 5.5e');

  // Espacos de magia
  assert.ok(sheetHtml.indexOf('1\u00ba:') !== -1 && sheetHtml.indexOf('3/4') !== -1, 'Deve listar espacos de 1o circulo (3/4 disponiveis)');
  assert.ok(sheetHtml.indexOf('3\u00ba:') !== -1 && sheetHtml.indexOf('0/2') !== -1, 'Deve listar espacos de 3o circulo (0/2 disponiveis)');
  assert.ok(sheetHtml.indexOf('Pacto (2\u00ba):') !== -1, 'Deve listar espacos de Pacto');

  // Habilidades, moedas, inventario, proficiencias, idiomas, notas
  assert.ok(sheetHtml.indexOf('Recupera\u00e7\u00e3o Arcana') !== -1, 'Deve listar habilidade Recuperacao Arcana');
  assert.ok(sheetHtml.indexOf('Bola de Fogo') !== -1, 'Deve listar magia Bola de Fogo');
  assert.ok(sheetHtml.indexOf('PL: 3') !== -1 && sheetHtml.indexOf('PO: 145') !== -1 && sheetHtml.indexOf('PC: 12') !== -1, 'Deve listar todas as moedas');
  assert.ok(sheetHtml.indexOf('Grim\u00f3rio Prateado') !== -1, 'Deve listar item de inventario');
  assert.ok(sheetHtml.indexOf('Amuleto da N\u00e9voa') !== -1 && sheetHtml.indexOf('\u2605') !== -1, 'Deve marcar item sintonizado');
  assert.ok(sheetHtml.indexOf('Adagas, Dardos, Fundas, Bord\u00f5es') !== -1, 'Deve listar proficiencias');
  assert.ok(sheetHtml.indexOf('Comum, \u00c9lfico, Drac\u00f4nico') !== -1, 'Deve listar idiomas');
  assert.ok(sheetHtml.indexOf('Investigar a torre ao norte.') !== -1, 'Deve incluir anotacoes');

  // Personagem vazio/nulo nao pode lancar erro
  var emptySheetHtml = uiPrint.buildPrintableSheetHtml(null);
  assert.ok(emptySheetHtml.indexOf('<!DOCTYPE html>') === 0, 'Personagem null deve gerar HTML valido sem erro');
  var partialSheetHtml = uiPrint.buildPrintableSheetHtml({ name: 'Parcial' });
  assert.ok(partialSheetHtml.indexOf('Parcial') !== -1, 'Personagem parcial deve gerar HTML valido sem erro');

  // --- Teste 3: buildPrintableDmCheatSheetHtml ---
  var kaelen = stateMod.createDefaultCharacter({
    id: 'char_kaelen',
    name: 'Kaelen Forjaforte',
    playerName: 'Jo\u00e3o',
    className: 'Guerreiro (Campe\u00e3o)',
    species: 'An\u00e3o',
    level: 5,
    hp: 45,
    hpMax: 48,
    hpTemp: 0,
    ac: 18,
    abilities: { for: 18, des: 12, con: 16, int: 10, sab: 12, car: 8 },
    languages: 'Comum, An\u00e3o',
    conditions: ['Envenenado'],
    exhaustion: 1
  });
  kaelen.skills.percepcao = 1; // +1 + 3 - 2 (exaustao 1) = +2 -> Passiva 12
  kaelen.skills.investigacao = 0; // 0 - 2 = -2 -> Passiva 8
  kaelen.skills.intuicao = 1; // +1 + 3 - 2 = +2 -> Passiva 12

  var dmStateFixture = {
    worldTime: {
      day: 12,
      hour: 7,
      minute: 5,
      weather: 'Chuva Torrencial',
      location: 'Cidadela da N\u00e9voa',
      moonPhase: 'Lua Nova'
    },
    characters: [kaelen, fullChar],
    clocks: [
      {
        id: 'clk_1',
        title: 'Cerco dos Goblins',
        segments: 6,
        filled: 4,
        kind: 'threat',
        visibleToPlayers: true,
        notes: 'Faltam 2 segmentos para romper o port\u00e3o.'
      },
      {
        id: 'clk_2',
        title: 'Ritual Secreto do Culto',
        segments: 8,
        filled: 3,
        kind: 'threat',
        visibleToPlayers: false,
        notes: 'Apenas o Mestre sabe deste rel\u00f3gio.'
      }
    ]
  };

  var dmHtml = uiPrint.buildPrintableDmCheatSheetHtml(dmStateFixture);
  assert.ok(dmHtml.indexOf('<!DOCTYPE html>') === 0, 'Folha do DM deve iniciar com <!DOCTYPE html>');
  assert.ok(dmHtml.indexOf('@media print') !== -1, 'Folha do DM deve conter @media print');
  assert.ok(dmHtml.indexOf('Dia 12 \u2022 07:05') !== -1, 'Deve conter Dia 12 • 07:05 formatado');
  assert.ok(dmHtml.indexOf('Chuva Torrencial') !== -1, 'Deve conter Clima');
  assert.ok(dmHtml.indexOf('Cidadela da N\u00e9voa') !== -1, 'Deve conter Local');
  assert.ok(dmHtml.indexOf('Lua Nova') !== -1, 'Deve conter fase da lua');
  assert.ok(dmHtml.indexOf('Kaelen Forjaforte') !== -1, 'Deve listar Kaelen na tabela do grupo');
  assert.ok(dmHtml.indexOf('Lyra Ventoluna') !== -1, 'Deve listar Lyra na tabela do grupo');
  assert.ok(dmHtml.indexOf('45/48') !== -1, 'Deve mostrar PV de Kaelen');
  assert.ok(dmHtml.indexOf('32/34 (+6)') !== -1, 'Deve mostrar PV e PV temp de Lyra');
  assert.ok(dmHtml.indexOf('Perc. Pass.') !== -1 && dmHtml.indexOf('Inv. Pass.') !== -1 && dmHtml.indexOf('Int. Pass.') !== -1, 'Deve incluir colunas das 3 pericias passivas');
  // Lyra passives: Perc 14 (10+1+3), Inv 17 (10+4+3), Int 11 (10+1)
  assert.ok(dmHtml.indexOf('>17<') !== -1, 'Deve calcular Investigacao Passiva 17 de Lyra');
  assert.ok(dmHtml.indexOf('Comum, An\u00e3o') !== -1, 'Deve listar idiomas de Kaelen');
  assert.ok(dmHtml.indexOf('Envenenado') !== -1, 'Deve listar condicao Envenenado');
  assert.ok(dmHtml.indexOf('Exaust\u00e3o 1') !== -1, 'Deve listar nivel de exaustao');
  assert.ok(dmHtml.indexOf('Cerco dos Goblins') !== -1, 'Deve listar relogio publico');
  assert.ok(dmHtml.indexOf('Ritual Secreto do Culto') !== -1, 'Folha do DM deve incluir relogio oculto');
  assert.ok(dmHtml.indexOf('(4/6)') !== -1 && dmHtml.indexOf('(3/8)') !== -1, 'Deve mostrar contagem de segmentos dos relogios');

  // Estado vazio nao pode lancar erro
  var emptyDmHtml = uiPrint.buildPrintableDmCheatSheetHtml({});
  assert.ok(emptyDmHtml.indexOf('Nenhum personagem registrado') !== -1, 'DM sheet vazio deve renderizar fallback');
  assert.ok(emptyDmHtml.indexOf('Nenhum rel\u00f3gio de progresso ativo') !== -1, 'DM sheet sem relogios deve renderizar fallback');

  // --- Teste 4: Seguranca estrita contra XSS (<script>alert(1)</script>) ---
  var xssPayload = '<script>alert(1)</script>';
  var xssAttrPayload = '" onmouseover="alert(2)';
  var xssChar = stateMod.createDefaultCharacter({
    id: 'char_xss',
    name: 'Her\u00f3i ' + xssPayload,
    playerName: 'Player ' + xssPayload,
    className: 'Ladino ' + xssPayload,
    species: 'Tiefling ' + xssAttrPayload,
    background: 'Criminoso ' + xssPayload,
    speed: '9 m ' + xssPayload,
    hitDice: '3d8 ' + xssPayload,
    conditions: ['Cego ' + xssPayload],
    concentration: { active: true, spell: 'Escurid\u00e3o ' + xssPayload },
    attacks: [
      {
        id: 'atk_xss',
        name: 'Espada ' + xssPayload,
        bonus: '+5 ' + xssPayload,
        damage: '1d8 ' + xssPayload,
        mastery: 'Vex ' + xssPayload,
        notes: 'Nota ' + xssPayload
      }
    ],
    features: [
      {
        id: 'feat_xss',
        name: 'Ataque Furtivo ' + xssPayload,
        category: 'Classe ' + xssPayload,
        uses: 1,
        maxUses: 1,
        recharge: 'Turno ' + xssPayload,
        description: 'Desc ' + xssPayload
      }
    ],
    inventory: [
      {
        id: 'inv_xss',
        name: 'Bolsa ' + xssPayload,
        qty: 1,
        tag: 'Item ' + xssPayload,
        attuned: false,
        notes: 'Segredo ' + xssPayload
      }
    ],
    proficiencies: 'Armas ' + xssPayload,
    languages: 'Comum ' + xssPayload,
    notes: 'Anota\u00e7\u00e3o perigosa ' + xssPayload
  });

  var xssSheetHtml = uiPrint.buildPrintableSheetHtml(xssChar);
  assert.strictEqual(xssSheetHtml.indexOf('<script>'), -1, 'Ficha imprimivel NAO pode conter tag <script> crua');
  assert.strictEqual(xssSheetHtml.indexOf('</script>'), -1, 'Ficha imprimivel NAO pode conter tag </script> crua');
  assert.strictEqual(xssSheetHtml.indexOf('" onmouseover="'), -1, 'Atributos maliciosos devem ser escapados');
  assert.ok(xssSheetHtml.indexOf('&lt;script&gt;alert(1)&lt;/script&gt;') !== -1, 'Payload XSS deve aparecer escapado em HTML');

  var xssDmState = {
    worldTime: {
      day: 2,
      hour: 14,
      minute: 30,
      weather: 'N\u00e9voa ' + xssPayload,
      location: 'Taverna ' + xssPayload,
      moonPhase: 'Lua ' + xssPayload
    },
    characters: [xssChar],
    clocks: [
      {
        id: 'clk_xss',
        title: 'Amea\u00e7a ' + xssPayload,
        segments: 4,
        filled: 2,
        kind: 'threat',
        visibleToPlayers: true,
        notes: 'Detalhe ' + xssPayload
      }
    ]
  };
  var xssDmHtml = uiPrint.buildPrintableDmCheatSheetHtml(xssDmState);
  assert.strictEqual(xssDmHtml.indexOf('<script>'), -1, 'Folha do DM NAO pode conter tag <script> crua');
  assert.strictEqual(xssDmHtml.indexOf('</script>'), -1, 'Folha do DM NAO pode conter tag </script> crua');
  assert.ok(xssDmHtml.indexOf('&lt;script&gt;alert(1)&lt;/script&gt;') !== -1, 'Payload XSS na folha do DM deve aparecer escapado');

  // --- Teste 5: Compatibilidade CSS Safari 12 dentro do HTML de impressao ---
  function assertSafari12CssSafe(htmlDoc, label) {
    var styleMatch = /<style>([\s\S]*?)<\/style>/i.exec(htmlDoc);
    assert.ok(styleMatch && styleMatch[1], label + ' deve conter bloco <style>');
    var css = styleMatch[1];
    assert.strictEqual(/\b(?:row-|column-|grid-)?gap\s*:/i.test(css), false, label + ' CSS NAO pode usar gap (incompativel com flex no Safari 12)');
    assert.strictEqual(/backdrop-filter\s*:/i.test(css), false, label + ' CSS NAO pode usar backdrop-filter');
    assert.strictEqual(/\bclamp\s*\(/i.test(css), false, label + ' CSS NAO pode usar clamp()');
    assert.strictEqual(/:(?:is|where|has)\s*\(/i.test(css), false, label + ' CSS NAO pode usar :is/:where/:has');
    assert.strictEqual(/\baspect-ratio\s*:/i.test(css), false, label + ' CSS NAO pode usar aspect-ratio');
    assert.ok(css.indexOf('@media print') !== -1, label + ' CSS deve conter @media print');
    assert.ok(css.indexOf('#ffffff') !== -1 && css.indexOf('#000000') !== -1, label + ' CSS deve usar tinta preta em papel branco');
  }
  assertSafari12CssSafe(sheetHtml, 'buildPrintableSheetHtml');
  assertSafari12CssSafe(dmHtml, 'buildPrintableDmCheatSheetHtml');

  // --- Teste 6: Modal #extra-modal-root, data-owner="print", roles, print e fallback popup bloqueado ---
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
  var docListeners = {};
  var downloadedFiles = [];
  var toastMessages = [];

  global.document = {
    getElementById: function (id) {
      if (id === 'extra-modal-root') return mockModalRoot;
      return null;
    },
    createElement: function (tag) {
      return {
        tagName: String(tag || '').toUpperCase(),
        style: {},
        href: '',
        download: '',
        click: function () {
          downloadedFiles.push({ href: this.href, download: this.download });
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
  var origShowToast = DND.utils.showToast;
  var origWindow = global.window;

  global.Blob = function (parts, opts) {
    this.parts = parts;
    this.opts = opts;
  };
  global.URL = {
    createObjectURL: function () { return 'blob:mock-print-html'; },
    revokeObjectURL: function () {}
  };
  DND.utils.showToast = function (msg) {
    toastMessages.push(msg);
  };

  // Prepara estado real no DND.state
  stateMod.data.characters = [kaelen, fullChar, xssChar];
  stateMod.data.worldTime = dmStateFixture.worldTime;
  stateMod.data.clocks = dmStateFixture.clocks;
  stateMod.data.settings.activeTab = fullChar.id;
  stateMod.data.settings.role = 'player';

  uiPrint.bindEvents();

  // Abre como jogador -> defaults para aba ativa (Lyra) e NAO exibe botoes de DM
  uiPrint.open();
  assert.strictEqual(mockModalRoot.getAttribute('data-owner'), 'print', 'open() deve definir data-owner="print"');
  assert.ok(mockModalRoot.innerHTML.indexOf('Imprimir / PDF (Ficha)') !== -1, 'Deve renderizar botao Imprimir Ficha');
  assert.ok(mockModalRoot.innerHTML.indexOf('Baixar Ficha (.html)') !== -1, 'Deve renderizar botao Baixar Ficha');
  assert.strictEqual(mockModalRoot.innerHTML.indexOf('data-print-action="print-dm"'), -1, 'Jogador NAO deve ver botao Folha do DM');
  assert.strictEqual(mockModalRoot.innerHTML.indexOf('<script>'), -1, 'Modal picker NAO pode conter <script> cru do xssChar');

  // Seleciona Kaelen no picker
  var selectEl = createMockElement('print-char-select');
  selectEl.value = kaelen.id;
  mockModalRoot.dispatch('change', { target: selectEl });

  // Simula popup funcional -> document.write + print()
  var writtenHtml = '';
  var printCalled = 0;
  var focusCalled = 0;
  global.window = {
    open: function () {
      return {
        document: {
          open: function () {},
          write: function (h) { writtenHtml = h; },
          close: function () {}
        },
        focus: function () { focusCalled += 1; },
        print: function () { printCalled += 1; }
      };
    }
  };

  var btnPrintSheet = createMockElement('');
  btnPrintSheet.setAttribute('data-print-action', 'print-sheet');
  btnPrintSheet.parentNode = mockModalRoot;
  mockModalRoot.dispatch('click', { target: btnPrintSheet });
  assert.strictEqual(printCalled, 1, 'Imprimir ficha deve chamar win.print()');
  assert.strictEqual(focusCalled, 1, 'Imprimir ficha deve chamar win.focus()');
  assert.ok(writtenHtml.indexOf('Kaelen Forjaforte') !== -1, 'HTML impresso deve corresponder ao personagem escolhido');

  // Simula popup bloqueado (iOS Safari) -> toast + fallback download .html
  global.window = {
    open: function () { return null; }
  };
  toastMessages = [];
  downloadedFiles = [];
  mockModalRoot.dispatch('click', { target: btnPrintSheet });
  assert.ok(toastMessages.length >= 1, 'Popup bloqueado deve exibir toast informativo');
  assert.strictEqual(downloadedFiles.length, 1, 'Popup bloqueado deve acionar download .html de fallback');
  assert.strictEqual(downloadedFiles[0].download, 'ficha-kaelen-forjaforte.html', 'Fallback deve usar nome de arquivo sanitizado');

  // Tenta acionar print-dm como jogador -> deve ser bloqueado
  downloadedFiles = [];
  var btnPrintDm = createMockElement('');
  btnPrintDm.setAttribute('data-print-action', 'print-dm');
  btnPrintDm.parentNode = mockModalRoot;
  mockModalRoot.dispatch('click', { target: btnPrintDm });
  assert.strictEqual(downloadedFiles.length, 0, 'Jogador nao deve conseguir acionar impressao da Folha do DM');

  // Agora muda para DM e reabre -> deve mostrar Folha do DM e permitir baixar/imprimir
  stateMod.data.settings.role = 'dm';
  uiPrint.open();
  assert.ok(mockModalRoot.innerHTML.indexOf('data-print-action="print-dm"') !== -1, 'DM deve ver botao Imprimir Folha do DM');
  assert.ok(mockModalRoot.innerHTML.indexOf('data-print-action="download-dm"') !== -1, 'DM deve ver botao Baixar Folha do DM');

  downloadedFiles = [];
  var btnDownloadDm = createMockElement('');
  btnDownloadDm.setAttribute('data-print-action', 'download-dm');
  btnDownloadDm.parentNode = mockModalRoot;
  mockModalRoot.dispatch('click', { target: btnDownloadDm });
  assert.strictEqual(downloadedFiles.length, 1, 'DM deve conseguir baixar Folha do DM em .html');
  assert.strictEqual(downloadedFiles[0].download, 'folha-do-mestre-dia-12.html', 'Nome do arquivo da Folha do DM deve refletir o dia');

  // Escape fecha quando data-owner === 'print'
  global.document.dispatch('keydown', { key: 'Escape', keyCode: 27 });
  assert.strictEqual(mockModalRoot.getAttribute('data-owner'), '', 'Escape deve fechar modal print');
  assert.strictEqual(mockModalRoot.innerHTML, '', 'Escape deve limpar innerHTML do modal print');

  // Abre e fecha via close()
  uiPrint.open(fullChar.id);
  assert.strictEqual(mockModalRoot.getAttribute('data-owner'), 'print');
  uiPrint.close();
  assert.strictEqual(mockModalRoot.getAttribute('data-owner'), '', 'close() deve limpar data-owner quando dono e print');
  assert.strictEqual(mockModalRoot.innerHTML, '', 'close() deve limpar innerHTML quando dono e print');

  // Higiene: close() NAO pode limpar #extra-modal-root quando outro modal e o dono!
  mockModalRoot.setAttribute('data-owner', 'levelup');
  mockModalRoot.innerHTML = '<div>Subida de Nivel Ativa</div>';
  uiPrint.close();
  assert.strictEqual(mockModalRoot.getAttribute('data-owner'), 'levelup', 'close() NAO pode alterar data-owner de outro modal');
  assert.strictEqual(mockModalRoot.innerHTML, '<div>Subida de Nivel Ativa</div>', 'close() NAO pode apagar HTML de outro modal');

  // Eventos em #extra-modal-root com outro data-owner devem ser ignorados
  var foreignCloseBtn = createMockElement('');
  foreignCloseBtn.setAttribute('data-print-close', '1');
  foreignCloseBtn.parentNode = mockModalRoot;
  mockModalRoot.dispatch('click', { target: foreignCloseBtn });
  assert.strictEqual(mockModalRoot.getAttribute('data-owner'), 'levelup', 'Clique com outro data-owner deve ser ignorado');
  assert.strictEqual(mockModalRoot.innerHTML, '<div>Subida de Nivel Ativa</div>');

  // Restaura mocks globais
  DND.utils.showToast = origShowToast;
  global.URL = origURL;
  global.Blob = origBlob;
  if (origWindow === undefined) {
    delete global.window;
  } else {
    global.window = origWindow;
  }
  delete global.document;

  // --- Teste 7: Verificacao estatica de compatibilidade Safari 12.1 / ES2017 ---
  var src = fs.readFileSync(path.join(__dirname, '..', 'js', 'ui-print.js'), 'utf8');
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
      'js/ui-print.js contem token proibido para Safari 12.1: ' + bannedPatterns[bp].name
    );
  }

  console.log('OK: Todos os testes da ficha imprimivel, folha do DM, XSS, Safari 12 CSS e higiene de modal passaram!');
})();
