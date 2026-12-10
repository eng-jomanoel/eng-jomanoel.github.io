/* ==========================================================================
   Escudo do DM & Referência Rápida D&D 5.5e (2024)
   ========================================================================== */
(function (root) {
  'use strict';

  var DND = root.DND = root.DND || {};
  var utils = DND.utils;

  var uiState = {
    isOpen: false,
    tab: 'conditions' // 'conditions' | 'actions' | 'rules' | 'prices'
  };

  var CONDITIONS_INFO = [
    { name: 'Agarrado (Grappled)', desc: 'Deslocamento vira 0. Desvantagem em ataques contra outros alvos que não o agarrador.' },
    { name: 'Amedrontado (Frightened)', desc: 'Desvantagem em testes e ataques enquanto a fonte do medo estiver na linha de visão; não pode se aproximar dela.' },
    { name: 'Atordoado (Stunned)', desc: 'Incapacitado, falha automaticamente em salvaguardas de FOR e DES; ataques contra têm Vantagem.' },
    { name: 'Caído (Prone)', desc: 'Só rasteja (custo dobrado) ou levanta usando metade do deslocamento. Desvantagem nos ataques; ataques corpo a corpo contra têm Vantagem (à distância têm Desvantagem).' },
    { name: 'Cego (Blinded)', desc: 'Falha testes que dependem de visão; ataques feitos têm Desvantagem e ataques contra têm Vantagem.' },
    { name: 'Enfeitiçado (Charmed)', desc: 'Não pode atacar quem o enfeitiçou; o enfeitiçador tem Vantagem em testes sociais contra você.' },
    { name: 'Envenenado (Poisoned)', desc: 'Desvantagem em jogadas de ataque e testes de atributo.' },
    { name: 'Exaustão (Exhaustion)', desc: 'Regra 5.5e: níveis de 1 a 6. Cada nível aplica -2 cumulativo em TODOS os testes de d20 e reduz o deslocamento em 1,5 m (5 pés). Nível 6 = morte. -1 nível por Descanso Longo.' },
    { name: 'Impedido (Restrained)', desc: 'Deslocamento 0, ataques têm Desvantagem, ataques contra têm Vantagem, Desvantagem em salvaguardas de DES.' },
    { name: 'Incapacitado (Incapacitated)', desc: 'Não pode realizar ações, ações bônus ou reações; perde concentração e tem Desvantagem na iniciativa.' },
    { name: 'Inconsciente (Unconscious)', desc: 'Incapacitado, Caído, larga o que segura, falha FOR/DES, ataques contra têm Vantagem e acertos a até 1,5 m são Críticos.' },
    { name: 'Invisível (Invisible)', desc: 'Vantagem na iniciativa; ataques feitos têm Vantagem e ataques contra têm Desvantagem (a menos que o inimigo possa vê-lo).' },
    { name: 'Paralisado (Paralyzed)', desc: 'Incapacitado, falha FOR/DES, ataques contra têm Vantagem e acertos a até 1,5 m são Críticos.' },
    { name: 'Petrificado (Petrified)', desc: 'Peso x10, Incapacitado, resistência a todo dano, imune a veneno e doença.' },
    { name: 'Surdo (Deafened)', desc: 'Não ouve e falha automaticamente em testes que dependam da audição.' }
  ];

  var ACTIONS_55E = [
    { name: 'Atacar (Attack)', desc: 'Realiza um ou mais ataques com arma ou ataque desarmado (empurrar/agarrar usam salvaguarda na 5.5e).' },
    { name: 'Ajudar (Help)', desc: 'Dá Vantagem ao próximo ataque contra um inimigo a 1,5 m ou ao próximo teste de atributo de um aliado.' },
    { name: 'Correr (Dash)', desc: 'Ganha deslocamento extra igual ao seu deslocamento atual neste turno.' },
    { name: 'Desengajar (Disengage)', desc: 'Seu movimento não provoca Ataques de Oportunidade pelo resto do turno.' },
    { name: 'Esquivar (Dodge)', desc: 'Até o próximo turno, ataques contra você têm Desvantagem e você tem Vantagem em salvaguardas de DES.' },
    { name: 'Esconder (Hide)', desc: 'Teste de Furtividade CD 15 (regra 5.5e) para ganhar a condição Invisível até ser encontrado ou atacar.' },
    { name: 'Estudar (Study)', desc: 'Teste de INT (Arcanismo, História, Investigação, Natureza ou Religião) para recordar informações.' },
    { name: 'Influenciar (Influence)', desc: 'Teste de CAR (Enganação, Intimidação, Atuação ou Persuasão) ou SAB (Lidar com Animais) para mudar atitude de NPC.' },
    { name: 'Magia (Magic)', desc: 'Conjurar uma magia com tempo de 1 Ação ou usar item mágico que exija ação.' },
    { name: 'Preparar (Ready)', desc: 'Define um gatilho e guarda uma ação para disparar como sua Reação até o próximo turno.' },
    { name: 'Procurar (Search)', desc: 'Teste de SAB (Intuição, Medicina, Percepção ou Sobrevivência) para notar algo oculto.' },
    { name: 'Utilizar (Utilize)', desc: 'Interagir com um objeto que exija ação (beber poção na 5.5e é Ação Bônus!).' }
  ];

  var RULES_TABLE = [
    { title: 'Tabela de Dificuldade (CD)', rows: [
      ['Muito Fácil', 'CD 5'],
      ['Fácil', 'CD 10'],
      ['Médio', 'CD 15'],
      ['Difícil', 'CD 20'],
      ['Muito Difícil', 'CD 25'],
      ['Quase Impossível', 'CD 30']
    ]},
    { title: 'Cobertura & Regras Rápidas', rows: [
      ['Meia Cobertura', '+2 na CA e salvaguardas de DES'],
      ['Cobertura 3/4', '+5 na CA e salvaguardas de DES'],
      ['Cobertura Total', 'Não pode ser alvo direto de ataques ou magias'],
      ['Concentração ao sofrer dano', 'Salvaguarda de CON CD = maior entre 10 ou metade do dano'],
      ['Dano de Queda', '1d6 contundente a cada 3 m (10 pés), máx 20d6 + cai Caído'],
      ['Terreno Difícil', 'Cada 1,5 m de movimento custa 3 m'],
      ['Poção de Cura (5.5e)', 'Ação Bônus para beber em si mesmo (ou Ação para dar a aliado)']
    ]}
  ];

  var PRICES_TABLE = [
    ['Poção de Cura (2d4+2)', '50 PO'],
    ['Estalagem (Modesta / Confortável)', '5 PP / 8 PP por noite'],
    ['Refeição (Simples / Banquete)', '3 PP / 1 PO'],
    ['Cerveja / Vinho comum (caneca)', '4 PC / 2 PP'],
    ['Ração de viagem (1 dia)', '5 PP'],
    ['Tocha / Corda de cânhamo (15 m)', '1 PC / 1 PO'],
    ['Antídoto (frasco)', '50 PO'],
    ['Ferramentas de Ladrão / Kit de Herbalismo', '25 PO / 5 PO'],
    ['Cavalo de Montaria / Mula', '75 PO / 8 PO'],
    ['Transporte em carruagem (por 1,5 km)', '3 PC']
  ];

  function open(tabName) {
    if (tabName) uiState.tab = tabName;
    uiState.isOpen = true;
    render();
  }

  function close() {
    uiState.isOpen = false;
    render();
  }

  function render() {
    var rootEl = document.getElementById('extra-modal-root');
    if (!rootEl) return;
    if (!uiState.isOpen) {
      if (rootEl.getAttribute('data-owner') === 'reference') {
        rootEl.innerHTML = '';
        rootEl.setAttribute('data-owner', '');
      }
      return;
    }

    rootEl.setAttribute('data-owner', 'reference');
    var tabs = [
      { key: 'conditions', label: 'Condições 5.5e' },
      { key: 'actions', label: 'Ações em Combate' },
      { key: 'rules', label: 'CDs & Cobertura' },
      { key: 'prices', label: 'Preços & Serviços' }
    ];
    var tabsHtml = '';
    for (var i = 0; i < tabs.length; i++) {
      tabsHtml += '<button type="button" class="btn btn-xs btn-ghost ' + (uiState.tab === tabs[i].key ? 'is-active' : '') + '" data-ref-tab="' + tabs[i].key + '">' + utils.escapeHtml(tabs[i].label) + '</button>';
    }

    var bodyHtml = '';
    var k;
    if (uiState.tab === 'conditions') {
      for (k = 0; k < CONDITIONS_INFO.length; k++) {
        bodyHtml += '<div class="entry-card"><strong>' + utils.escapeHtml(CONDITIONS_INFO[k].name) + '</strong><div class="muted" style="margin-top:3px;">' + utils.escapeHtml(CONDITIONS_INFO[k].desc) + '</div></div>';
      }
    } else if (uiState.tab === 'actions') {
      for (k = 0; k < ACTIONS_55E.length; k++) {
        bodyHtml += '<div class="entry-card"><strong>' + utils.escapeHtml(ACTIONS_55E[k].name) + '</strong><div class="muted" style="margin-top:3px;">' + utils.escapeHtml(ACTIONS_55E[k].desc) + '</div></div>';
      }
    } else if (uiState.tab === 'rules') {
      for (k = 0; k < RULES_TABLE.length; k++) {
        var sec = RULES_TABLE[k];
        var rows = '';
        for (var r = 0; r < sec.rows.length; r++) {
          rows += '<div class="row-between ref-row"><strong>' + utils.escapeHtml(sec.rows[r][0]) + '</strong><span class="muted" style="text-align:right; margin-left:8px;">' + utils.escapeHtml(sec.rows[r][1]) + '</span></div>';
        }
        bodyHtml += '<div class="card"><h4 style="margin-bottom:8px; color:var(--accent-primary);">' + utils.escapeHtml(sec.title) + '</h4>' + rows + '</div>';
      }
    } else {
      var pRows = '';
      for (k = 0; k < PRICES_TABLE.length; k++) {
        pRows += '<div class="row-between ref-row"><span>' + utils.escapeHtml(PRICES_TABLE[k][0]) + '</span><strong style="color:var(--accent-primary);">' + utils.escapeHtml(PRICES_TABLE[k][1]) + '</strong></div>';
      }
      bodyHtml = '<div class="card">' +
        '<h4 style="margin-bottom:4px; color:var(--accent-primary);">Tabela Rápida de Comércio</h4>' +
        '<p class="muted" style="margin-bottom:8px;">Moedas: <strong>1 PL = 10 PO = 100 PP = 1000 PC</strong> (1 PE = 5 PP)</p>' +
        pRows +
      '</div>';
    }

    rootEl.innerHTML = '' +
      '<div class="modal-backdrop" id="extra-modal-backdrop">' +
        '<div class="modal-box modal-box-wide" role="dialog" aria-modal="true" aria-label="Referência Rápida 5.5e">' +
          '<div class="modal-header">' +
            '<h3 class="card-title">&#128737; Referência Rápida 5.5e</h3>' +
            '<button type="button" class="btn btn-xs btn-ghost" data-ref-close="1">&#10005;</button>' +
          '</div>' +
          '<div class="row-wrap" style="margin-bottom:10px;">' + tabsHtml + '</div>' +
          '<div class="compendium-results">' + bodyHtml + '</div>' +
        '</div>' +
      '</div>';
  }

  function bindEvents() {
    var rootEl = document.getElementById('extra-modal-root');
    if (!rootEl) return;

    rootEl.addEventListener('click', function (ev) {
      if (rootEl.getAttribute('data-owner') !== 'reference') return;
      if (ev.target && ev.target.id === 'extra-modal-backdrop') {
        close();
        return;
      }
      var t = ev.target;
      while (t && t !== rootEl && t.tagName !== 'BUTTON') {
        t = t.parentNode;
      }
      if (!t || t.tagName !== 'BUTTON') return;
      if (t.getAttribute('data-ref-close')) {
        close();
        return;
      }
      var tab = t.getAttribute('data-ref-tab');
      if (tab) {
        uiState.tab = tab;
        render();
      }
    });
  }

  DND.uiReference = {
    open: open,
    close: close,
    bindEvents: bindEvents
  };
})(typeof window !== 'undefined' ? window : global);
