/* ==========================================================================
   Assistente de Criação de Personagem D&D 5.5e (2024)
   ========================================================================== */
(function (root) {
  'use strict';

  var DND = root.DND = root.DND || {};
  var utils = DND.utils;
  var dice = DND.dice;
  var stateMod = DND.state;

  var SPECIES_55E = [
    'Humano', 'Elfo', 'Anão', 'Pequenino', 'Draconato',
    'Gnomo', 'Orc', 'Tiefling', 'Golias', 'Aasimar', 'Personalizado'
  ];

  var BACKGROUNDS_55E = [
    'Soldado', 'Sábio', 'Acólito', 'Criminoso', 'Guarda', 'Guia',
    'Nobre', 'Artesão', 'Mercador', 'Marinheiro', 'Eremita', 'Viajante', 'Personalizado'
  ];

  var CLASSES_55E = [
    {
      name: 'Guerreiro', hitDie: 10, saves: ['for', 'con'], baseAc: 16, spellAbility: '', caster: 'none',
      priority: ['for', 'con', 'des', 'sab', 'car', 'int'],
      prof: 'Todas as armaduras, Escudos, Armas Simples e Marciais',
      weapon: { name: 'Espada Longa', bonus: '+5', damage: '1d8+3', mastery: 'Debilitar (Sap)', notes: 'Versátil (1d10).' },
      feature: { name: 'Retomar Fôlego (Second Wind)', category: 'Classe', uses: 2, maxUses: 2, recharge: 'Descanso Curto', description: 'Ação Bônus: recupera 1d10 + nível de Guerreiro em PV.' }
    },
    {
      name: 'Bárbaro', hitDie: 12, saves: ['for', 'con'], baseAc: 14, spellAbility: '', caster: 'none',
      priority: ['for', 'con', 'des', 'sab', 'car', 'int'],
      prof: 'Armaduras Leves e Médias, Escudos, Armas Simples e Marciais',
      weapon: { name: 'Machado Grande', bonus: '+5', damage: '1d12+3', mastery: 'Fender (Cleave)', notes: 'Pesada, Duas Mãos.' },
      feature: { name: 'Fúria', category: 'Classe', uses: 2, maxUses: 2, recharge: 'Descanso Longo', description: 'Ação Bônus: vantagem em FOR, resistência a dano contundente/cortante/perfurante e +2 de dano.' }
    },
    {
      name: 'Paladino', hitDie: 10, saves: ['sab', 'car'], baseAc: 17, spellAbility: 'car', caster: 'half',
      priority: ['for', 'car', 'con', 'sab', 'des', 'int'],
      prof: 'Todas as armaduras, Escudos, Armas Simples e Marciais',
      weapon: { name: 'Espada Longa', bonus: '+5', damage: '1d8+3', mastery: 'Debilitar (Sap)', notes: 'Pode canalizar Destruição Divina ao acertar.' },
      feature: { name: 'Cura pelas Mãos', category: 'Classe', uses: 5, maxUses: 5, recharge: 'Descanso Longo', description: 'Reserva de cura igual a 5 x nível do Paladino.' }
    },
    {
      name: 'Guardião', hitDie: 10, saves: ['for', 'des'], baseAc: 14, spellAbility: 'sab', caster: 'half',
      priority: ['des', 'sab', 'con', 'for', 'int', 'car'],
      prof: 'Armaduras Leves e Médias, Escudos, Armas Simples e Marciais',
      weapon: { name: 'Arco Longo', bonus: '+5', damage: '1d8+3', mastery: 'Lentidão (Slow)', notes: 'Alcance 45/180 m.' },
      feature: { name: 'Marca do Caçador', category: 'Magia', uses: 2, maxUses: 2, recharge: 'Descanso Longo', description: 'Conjurações gratuitas de Marca do Caçador (+1d6 de dano por acerto).' }
    },
    {
      name: 'Ladino', hitDie: 8, saves: ['des', 'int'], baseAc: 14, spellAbility: '', caster: 'none',
      priority: ['des', 'con', 'int', 'sab', 'car', 'for'],
      prof: 'Armaduras Leves, Armas Simples, Marciais (Acuidade/Leves), Ferramentas de Ladrão',
      weapon: { name: 'Adaga / Espada Curta', bonus: '+5', damage: '1d6+3', mastery: 'Ágil (Nick)', notes: 'Adiciona Ataque Furtivo quando aplicável.' },
      feature: { name: 'Ataque Furtivo & Astúcia', category: 'Classe', uses: 0, maxUses: 0, recharge: 'Por Turno', description: 'Ação Ardilosa (Correr, Desengajar ou Esconder como Ação Bônus) e dano extra 1d6+.' }
    },
    {
      name: 'Monge', hitDie: 8, saves: ['for', 'des'], baseAc: 15, spellAbility: 'sab', caster: 'none',
      priority: ['des', 'sab', 'con', 'for', 'int', 'car'],
      prof: 'Armas Simples e Armas Marciais Leves',
      weapon: { name: 'Golpe Desarmado', bonus: '+5', damage: '1d6+3', mastery: 'Artes Marciais', notes: 'Usa DES para ataque e dano.' },
      feature: { name: 'Disciplina do Monge (Foco)', category: 'Classe', uses: 2, maxUses: 2, recharge: 'Descanso Curto', description: 'Pontos de Foco iguais ao nível (a partir do nível 2).' }
    },
    {
      name: 'Clérigo', hitDie: 8, saves: ['sab', 'car'], baseAc: 16, spellAbility: 'sab', caster: 'full',
      priority: ['sab', 'con', 'for', 'des', 'car', 'int'],
      prof: 'Armaduras Leves e Médias, Escudos, Armas Simples',
      weapon: { name: 'Chama Sagrada (Truque)', bonus: '+5', damage: '1d8', mastery: 'Salv. DES', notes: 'Dano radiante; alcance 18 m; ignora cobertura (Salvaguarda de DES).' },
      feature: { name: 'Canalizar Divindade', category: 'Classe', uses: 2, maxUses: 2, recharge: 'Descanso Curto', description: 'Expulsar Mortos-Vivos ou efeito sagrado do domínio.' }
    },
    {
      name: 'Druida', hitDie: 8, saves: ['int', 'sab'], baseAc: 13, spellAbility: 'sab', caster: 'full',
      priority: ['sab', 'con', 'des', 'int', 'car', 'for'],
      prof: 'Armaduras Leves, Escudos, Armas Simples, Kit Herbalista',
      weapon: { name: 'Bordão Místico (Shillelagh)', bonus: '+5', damage: '1d8+3', mastery: 'Derrubar (Topple)', notes: 'Usa SAB para ataque e dano.' },
      feature: { name: 'Forma Selvagem', category: 'Classe', uses: 2, maxUses: 2, recharge: 'Descanso Curto', description: 'Transforma-se em fera conhecida como Ação Bônus.' }
    },
    {
      name: 'Mago', hitDie: 6, saves: ['int', 'sab'], baseAc: 12, spellAbility: 'int', caster: 'full',
      priority: ['int', 'con', 'des', 'sab', 'car', 'for'],
      prof: 'Adagas, Dardos, Fundas, Bordões, Bestas Leves',
      weapon: { name: 'Raio de Fogo (Truque)', bonus: '+5', damage: '1d10', mastery: 'Truque', notes: 'Dano de fogo; alcance 36 m.' },
      feature: { name: 'Recuperação Arcana', category: 'Classe', uses: 1, maxUses: 1, recharge: 'Descanso Longo', description: '1x/dia ao fim de descanso curto, recupera espaços de magia.' }
    },
    {
      name: 'Feiticeiro', hitDie: 6, saves: ['con', 'car'], baseAc: 12, spellAbility: 'car', caster: 'full',
      priority: ['car', 'con', 'des', 'sab', 'int', 'for'],
      prof: 'Adagas, Dardos, Fundas, Bordões, Bestas Leves',
      weapon: { name: 'Orbe Cromática / Raio de Gelo', bonus: '+5', damage: '1d8', mastery: 'Lentidão', notes: 'Dano de frio; reduz deslocamento em 3 m.' },
      feature: { name: 'Feitiçaria Inata & Pontos', category: 'Classe', uses: 2, maxUses: 2, recharge: 'Descanso Longo', description: 'Ação Bônus para vantagem em ataques mágicos e +1 na CD por 1 min.' }
    },
    {
      name: 'Bardo', hitDie: 8, saves: ['des', 'car'], baseAc: 13, spellAbility: 'car', caster: 'full',
      priority: ['car', 'des', 'con', 'sab', 'int', 'for'],
      prof: 'Armaduras Leves, Armas Simples, 3 Instrumentos Musicais',
      weapon: { name: 'Rapieira', bonus: '+4', damage: '1d8+2', mastery: 'Vexar (Vex)', notes: 'Acuidade.' },
      feature: { name: 'Inspiração de Bardo', category: 'Classe', uses: 3, maxUses: 3, recharge: 'Descanso Longo', description: 'Ação Bônus: concede dado d6+ a um aliado em testes d20.' }
    },
    {
      name: 'Bruxo', hitDie: 8, saves: ['sab', 'car'], baseAc: 13, spellAbility: 'car', caster: 'pact',
      priority: ['car', 'con', 'des', 'sab', 'int', 'for'],
      prof: 'Armaduras Leves, Armas Simples',
      weapon: { name: 'Rajada Mística (Eldritch Blast)', bonus: '+5', damage: '1d10', mastery: 'Truque', notes: 'Dano de energia; alcance 36 m.' },
      feature: { name: 'Magia de Pacto', category: 'Classe', uses: 0, maxUses: 0, recharge: 'Descanso Curto', description: 'Espaços de pacto recuperados em Descanso Curto.' }
    },
    {
      name: 'Aventureiro (Personalizado)', hitDie: 8, saves: ['con', 'des'], baseAc: 12, spellAbility: '', caster: 'none',
      priority: ['for', 'des', 'con', 'int', 'sab', 'car'],
      prof: '',
      weapon: null,
      feature: null
    }
  ];

  var STANDARD_ARRAY = [15, 14, 13, 12, 10, 8];

  var uiState = {
    isOpen: false,
    name: '',
    playerName: '',
    species: 'Humano',
    className: 'Guerreiro',
    background: 'Soldado',
    level: 1,
    method: 'standard', // 'standard' | 'roll'
    abilities: { for: 15, des: 13, con: 14, int: 8, sab: 12, car: 10 },
    lastRolled: []
  };

  function getClassInfo(clsName) {
    for (var i = 0; i < CLASSES_55E.length; i++) {
      if (CLASSES_55E[i].name === clsName) return CLASSES_55E[i];
    }
    return CLASSES_55E[0];
  }

  function applyScoresByPriority(scores, priority) {
    var sorted = scores.slice().sort(function (a, b) { return b - a; });
    var out = { for: 10, des: 10, con: 10, int: 10, sab: 10, car: 10 };
    var p = priority || ['for', 'des', 'con', 'int', 'sab', 'car'];
    for (var i = 0; i < p.length; i++) {
      out[p[i]] = sorted[i] !== undefined ? sorted[i] : 10;
    }
    return out;
  }

  function calculateInitialHp(clsInfo, level, conScore) {
    var lvl = utils.clampNum(utils.toInt(level, 1), 1, 20);
    var die = clsInfo ? clsInfo.hitDie : 8;
    var conMod = utils.mod(conScore !== undefined ? conScore : 10);
    var lvl1Hp = Math.max(1, die + conMod);
    if (lvl <= 1) return lvl1Hp;
    var perLvl = Math.max(1, Math.floor(die / 2) + 1 + conMod);
    return Math.max(lvl, lvl1Hp + (lvl - 1) * perLvl);
  }

  function calculateInitialAc(cls, abilities) {
    var ab = abilities || {};
    var desMod = utils.mod(ab.des !== undefined ? ab.des : 10);
    var acVal = cls ? cls.baseAc : 10;
    if (cls && (cls.name === 'Mago' || cls.name === 'Feiticeiro' || cls.name === 'Aventureiro (Personalizado)')) {
      acVal = 10 + desMod;
    } else if (cls && cls.name === 'Monge') {
      acVal = 10 + desMod + utils.mod(ab.sab !== undefined ? ab.sab : 10);
    } else if (cls && cls.name === 'Bárbaro') {
      acVal = 10 + desMod + utils.mod(ab.con !== undefined ? ab.con : 10);
    }
    return Math.max(10, acVal);
  }

  function buildSpellSlotsForCaster(casterType, level) {
    var slots = {};
    for (var s = 1; s <= 9; s++) {
      slots[String(s)] = { used: 0, max: 0 };
    }
    slots.pact = { used: 0, max: 0, level: 1 };
    var lvl = utils.clampNum(utils.toInt(level, 1), 1, 20);
    if (casterType === 'pact') {
      var pactCount = lvl >= 17 ? 4 : (lvl >= 11 ? 3 : (lvl >= 2 ? 2 : 1));
      var pactLvl = Math.min(5, Math.ceil(lvl / 2));
      slots.pact = { used: 0, max: pactCount, level: pactLvl };
      return slots;
    }
    if (casterType === 'full' || casterType === 'half') {
      var eff = casterType === 'half' ? Math.ceil(lvl / 2) : lvl;
      slots['1'].max = eff >= 3 ? 4 : (eff >= 2 ? 3 : 2);
      if (eff >= 3) slots['2'].max = eff >= 4 ? 3 : 2;
      if (eff >= 5) slots['3'].max = eff >= 6 ? 3 : 2;
      if (eff >= 7) slots['4'].max = eff >= 9 ? 3 : (eff >= 8 ? 2 : 1);
      if (eff >= 9) slots['5'].max = eff >= 18 ? 3 : (eff >= 10 ? 2 : 1);
      if (eff >= 11) slots['6'].max = eff >= 19 ? 2 : 1;
      if (eff >= 13) slots['7'].max = eff >= 20 ? 2 : 1;
      if (eff >= 15) slots['8'].max = 1;
      if (eff >= 17) slots['9'].max = 1;
    }
    return slots;
  }

  function open() {
    var cls = getClassInfo('Guerreiro');
    uiState.isOpen = true;
    uiState.name = '';
    uiState.playerName = '';
    uiState.species = 'Humano';
    uiState.className = cls.name;
    uiState.background = 'Soldado';
    uiState.level = 1;
    uiState.method = 'standard';
    uiState.abilities = applyScoresByPriority(STANDARD_ARRAY, cls.priority);
    uiState.lastRolled = [];
    render(true);
  }

  function close() {
    uiState.isOpen = false;
    var rootEl = document.getElementById('extra-modal-root');
    if (rootEl && rootEl.getAttribute('data-owner') === 'charwizard') {
      rootEl.innerHTML = '';
      rootEl.setAttribute('data-owner', '');
    }
  }

  function render(shouldFocusName) {
    var rootEl = document.getElementById('extra-modal-root');
    if (!rootEl) return;
    if (!uiState.isOpen) {
      close();
      return;
    }
    rootEl.setAttribute('data-owner', 'charwizard');

    var cls = getClassInfo(uiState.className);
    var previewHp = calculateInitialHp(cls, uiState.level, uiState.abilities.con);
    var previewAc = calculateInitialAc(cls, uiState.abilities);
    var xpStart = stateMod.XP_THRESHOLDS[uiState.level] || 0;

    var speciesOpts = '';
    for (var s = 0; s < SPECIES_55E.length; s++) {
      speciesOpts += '<option value="' + utils.escapeHtml(SPECIES_55E[s]) + '"' + (uiState.species === SPECIES_55E[s] ? ' selected' : '') + '>' + utils.escapeHtml(SPECIES_55E[s]) + '</option>';
    }
    var classOpts = '';
    for (var c = 0; c < CLASSES_55E.length; c++) {
      classOpts += '<option value="' + utils.escapeHtml(CLASSES_55E[c].name) + '"' + (uiState.className === CLASSES_55E[c].name ? ' selected' : '') + '>' + utils.escapeHtml(CLASSES_55E[c].name) + ' (d' + CLASSES_55E[c].hitDie + ')</option>';
    }
    var bgOpts = '';
    for (var b = 0; b < BACKGROUNDS_55E.length; b++) {
      bgOpts += '<option value="' + utils.escapeHtml(BACKGROUNDS_55E[b]) + '"' + (uiState.background === BACKGROUNDS_55E[b] ? ' selected' : '') + '>' + utils.escapeHtml(BACKGROUNDS_55E[b]) + '</option>';
    }

    var abInputs = '';
    for (var a = 0; a < stateMod.ABILITIES.length; a++) {
      var ab = stateMod.ABILITIES[a];
      var val = uiState.abilities[ab.key] !== undefined ? uiState.abilities[ab.key] : 10;
      var modStr = utils.formatMod(utils.mod(val));
      var isSave = cls.saves.indexOf(ab.key) !== -1;
      abInputs += '' +
        '<div class="wizard-ab-cell">' +
          '<label for="wiz-ab-' + ab.key + '">' + ab.label + (isSave ? ' &#9733;' : '') + '</label>' +
          '<input id="wiz-ab-' + ab.key + '" type="number" min="3" max="20" value="' + val + '" data-wiz-ab="' + ab.key + '">' +
          '<span class="muted">' + modStr + '</span>' +
        '</div>';
    }

    rootEl.innerHTML = '' +
      '<div class="modal-backdrop" id="extra-modal-backdrop">' +
        '<div class="modal-box" role="dialog" aria-modal="true" aria-label="Criar Personagem 5.5e">' +
          '<div class="modal-header">' +
            '<h3 class="card-title">&#10024; Novo Personagem (D&amp;D 5.5e)</h3>' +
            '<button type="button" class="btn btn-xs btn-ghost" data-wiz-close="1">&#10005;</button>' +
          '</div>' +

          '<div class="grid-2">' +
            '<div class="field-group">' +
              '<label class="field-label" for="wiz-name">Nome do Personagem</label>' +
              '<input id="wiz-name" type="text" value="' + utils.escapeHtml(uiState.name) + '" placeholder="Ex: Thorne Valen">' +
            '</div>' +
            '<div class="field-group">' +
              '<label class="field-label" for="wiz-player">Jogador (opcional)</label>' +
              '<input id="wiz-player" type="text" value="' + utils.escapeHtml(uiState.playerName) + '" placeholder="Ex: Lucas">' +
            '</div>' +
          '</div>' +

          '<div class="grid-3">' +
            '<div class="field-group">' +
              '<label class="field-label" for="wiz-class">Classe</label>' +
              '<select id="wiz-class">' + classOpts + '</select>' +
            '</div>' +
            '<div class="field-group">' +
              '<label class="field-label" for="wiz-species">Espécie</label>' +
              '<select id="wiz-species">' + speciesOpts + '</select>' +
            '</div>' +
            '<div class="field-group">' +
              '<label class="field-label" for="wiz-bg">Antecedente</label>' +
              '<select id="wiz-bg">' + bgOpts + '</select>' +
            '</div>' +
          '</div>' +

          '<div class="row-between card" style="background-color:var(--bg-elevated); margin:8px 0; padding:10px;">' +
            '<div class="row-wrap">' +
              '<label class="field-label" for="wiz-level" style="margin:0 6px 0 0;">Nível:</label>' +
              '<input id="wiz-level" type="number" min="1" max="20" value="' + uiState.level + '" style="width:68px;">' +
            '</div>' +
            '<div class="row-wrap">' +
              '<span class="badge badge-gold">PV Inicial: ' + previewHp + ' (d' + cls.hitDie + ')</span>' +
              '<span class="badge" style="margin-left:6px;">CA Base: ' + previewAc + '</span>' +
              '<span class="badge" style="margin-left:6px;">XP: ' + xpStart + '</span>' +
            '</div>' +
          '</div>' +

          '<div class="card" style="background-color:var(--bg-elevated); margin-bottom:10px;">' +
            '<div class="row-between" style="margin-bottom:8px;">' +
              '<strong>Atributos (&#9733; = Salvaguarda da Classe)</strong>' +
              '<div class="row-wrap">' +
                '<button type="button" class="btn btn-xs ' + (uiState.method === 'standard' ? 'btn-primary' : '') + '" data-wiz-method="standard">Matriz Padrão</button>' +
                '<button type="button" class="btn btn-xs ' + (uiState.method === 'roll' ? 'btn-primary' : '') + '" data-wiz-method="roll" style="margin-left:4px;">&#127922; Rolar 4d6kh3</button>' +
              '</div>' +
            '</div>' +
            (uiState.lastRolled.length > 0 ? '<p class="muted" style="margin-bottom:6px;">Rolagens obtidas: <strong>' + uiState.lastRolled.join(', ') + '</strong> (distribuídas por prioridade de ' + utils.escapeHtml(cls.name) + ')</p>' : '') +
            '<div class="wizard-ab-grid">' + abInputs + '</div>' +
          '</div>' +

          '<div class="modal-footer">' +
            '<button type="button" class="btn btn-sm btn-ghost" data-wiz-blank="1">&#128221; Ficha em Branco</button>' +
            '<div class="row-wrap">' +
              '<button type="button" class="btn btn-sm" data-wiz-close="1" style="margin-right:6px;">Cancelar</button>' +
              '<button type="button" class="btn btn-primary" data-wiz-confirm="1">&#10024; Criar Personagem</button>' +
            '</div>' +
          '</div>' +
        '</div>' +
      '</div>';

    if (shouldFocusName) {
      var nameInp = document.getElementById('wiz-name');
      if (nameInp && !uiState.name) {
        setTimeout(function () { if (nameInp) nameInp.focus(); }, 30);
      }
    }
  }

  function syncDomInputs() {
    var n = document.getElementById('wiz-name');
    var p = document.getElementById('wiz-player');
    var s = document.getElementById('wiz-species');
    var c = document.getElementById('wiz-class');
    var b = document.getElementById('wiz-bg');
    var l = document.getElementById('wiz-level');
    if (n) uiState.name = n.value;
    if (p) uiState.playerName = p.value;
    if (s) uiState.species = s.value;
    if (c) uiState.className = c.value;
    if (b) uiState.background = b.value;
    if (l) uiState.level = utils.clampNum(utils.toInt(l.value, 1), 1, 20);
    for (var i = 0; i < stateMod.ABILITIES.length; i++) {
      var k = stateMod.ABILITIES[i].key;
      var inp = document.getElementById('wiz-ab-' + k);
      if (inp) {
        uiState.abilities[k] = utils.clampNum(utils.toInt(inp.value, 10), 3, 20);
      }
    }
  }

  function createFromWizard() {
    syncDomInputs();
    var cls = getClassInfo(uiState.className);
    var lvl = utils.clampNum(utils.toInt(uiState.level, 1), 1, 20);
    var hpMax = calculateInitialHp(cls, lvl, uiState.abilities.con);
    var saves = { for: 0, des: 0, con: 0, int: 0, sab: 0, car: 0 };
    for (var i = 0; i < cls.saves.length; i++) {
      saves[cls.saves[i]] = 1;
    }

    var attacks = [];
    if (cls.weapon) {
      attacks.push({
        id: utils.uid('atk'),
        name: cls.weapon.name,
        bonus: cls.weapon.bonus,
        damage: cls.weapon.damage,
        mastery: cls.weapon.mastery,
        notes: cls.weapon.notes || ''
      });
    }
    var features = [];
    if (cls.feature) {
      features.push({
        id: utils.uid('feat'),
        name: cls.feature.name,
        category: cls.feature.category,
        uses: cls.feature.uses,
        maxUses: cls.feature.maxUses,
        recharge: cls.feature.recharge,
        description: cls.feature.description
      });
    }

    var acVal = calculateInitialAc(cls, uiState.abilities);

    var newChar = stateMod.createDefaultCharacter({
      name: String(uiState.name || '').trim() || ('Novo ' + cls.name),
      playerName: String(uiState.playerName || '').trim(),
      className: cls.name,
      species: uiState.species,
      background: uiState.background,
      level: lvl,
      xp: stateMod.XP_THRESHOLDS[lvl] || 0,
      spellAbility: cls.spellAbility || '',
      hp: hpMax,
      hpMax: hpMax,
      ac: acVal,
      hitDice: lvl + 'd' + cls.hitDie,
      abilities: utils.deepClone(uiState.abilities),
      saves: saves,
      attacks: attacks,
      features: features,
      spellSlots: buildSpellSlotsForCaster(cls.caster, lvl),
      proficiencies: cls.prof || '',
      languages: 'Comum'
    });

    stateMod.data.characters.push(newChar);
    stateMod.data.settings.activeTab = newChar.id;
    stateMod.save();
    if (DND.sync) DND.sync.publishCharacterAdd(newChar);
    close();
    stateMod.emit('change', { source: 'wizard_create', charId: newChar.id });
    utils.showToast('Personagem criado: ' + newChar.name + '!');
  }

  function bindEvents() {
    var rootEl = document.getElementById('extra-modal-root');
    if (!rootEl) return;

    rootEl.addEventListener('click', function (ev) {
      if (rootEl.getAttribute('data-owner') !== 'charwizard') return;

      if (ev.target && ev.target.id === 'extra-modal-backdrop') {
        close();
        return;
      }

      var t = ev.target;
      while (t && t !== rootEl && t.tagName !== 'BUTTON') {
        t = t.parentNode;
      }
      if (!t || t.tagName !== 'BUTTON') return;

      if (t.getAttribute('data-wiz-close')) {
        close();
        return;
      }

      if (t.getAttribute('data-wiz-blank')) {
        close();
        if (DND.app && DND.app.createBlankCharacter) {
          DND.app.createBlankCharacter();
        }
        return;
      }

      var method = t.getAttribute('data-wiz-method');
      if (method) {
        syncDomInputs();
        uiState.method = method;
        var cls = getClassInfo(uiState.className);
        if (method === 'standard') {
          uiState.lastRolled = [];
          uiState.abilities = applyScoresByPriority(STANDARD_ARRAY, cls.priority);
        } else if (method === 'roll') {
          var rolled = [];
          for (var i = 0; i < 6; i++) {
            var r = dice.rollFormula('4d6kh3', { label: 'Atributo (4d6kh3)', roller: 'Criação' });
            rolled.push(r && !r.error ? r.total : 10);
          }
          uiState.lastRolled = rolled;
          uiState.abilities = applyScoresByPriority(rolled, cls.priority);
          if (DND.sound) DND.sound.playAuto('dice');
        }
        render();
        return;
      }

      if (t.getAttribute('data-wiz-confirm')) {
        createFromWizard();
      }
    });

    rootEl.addEventListener('change', function (ev) {
      if (rootEl.getAttribute('data-owner') !== 'charwizard') return;
      var t = ev.target;
      if (!t) return;
      if (t.id === 'wiz-class') {
        syncDomInputs();
        var cls = getClassInfo(uiState.className);
        if (uiState.method === 'standard') {
          uiState.abilities = applyScoresByPriority(STANDARD_ARRAY, cls.priority);
        } else if (uiState.lastRolled.length === 6) {
          uiState.abilities = applyScoresByPriority(uiState.lastRolled, cls.priority);
        }
        render();
      } else if (t.id === 'wiz-level' || t.getAttribute('data-wiz-ab')) {
        syncDomInputs();
        render();
      }
    });
  }

  DND.uiCharWizard = {
    open: open,
    close: close,
    bindEvents: bindEvents
  };
})(typeof window !== 'undefined' ? window : global);
