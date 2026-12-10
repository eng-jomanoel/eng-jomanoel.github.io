/* ==========================================================================
   Ferramentas do DM: Modelos de Encontro, Handouts na Mesa & Geradores Rápidos
   ========================================================================== */
(function (root) {
  'use strict';

  var DND = root.DND = root.DND || {};
  var utils = DND.utils;
  var stateMod = DND.state;
  var dice = DND.dice;

  var lastGenerated = null; // { title, body }
  var activePopupHandout = null;

  var NPC_NAMES = ['Alaric', 'Brina', 'Caelum', 'Daria', 'Eldrin', 'Fiora', 'Garrick', 'Helena', 'Ivor', 'Kora', 'Lorian', 'Mira', 'Orin', 'Soren', 'Talia', 'Vesper'];
  var NPC_SPECIES = ['Humano', 'Anão', 'Elfo', 'Halfling', 'Draconato', 'Gnomo', 'Tiefling', 'Orc (5.5e)'];
  var NPC_JOBS = ['Ferreiro', 'Estalajadeiro', 'Mercador viajante', 'Guarda da cidade', 'Erudito', 'Batedor', 'Sacerdote', 'Contrabandista', 'Alquimista', 'Taverneiro'];
  var NPC_TRAITS = ['Cicatriz no queixo', 'Olhos de cores diferentes', 'Sotaque cantado', 'Sempre limpa uma moeda', 'Tosse seca constante', 'Usa um chapéu enorme', 'Fala rápido demais', 'Desconfiado de magia'];
  var NPC_SECRETS = ['Deve dinheiro à guilda local', 'Viu uma criatura estranha ontem à noite', 'Esconde um mapa antigo no sótão', 'É informante da guarda', 'Perdeu uma relíquia de família na estrada'];

  var TAVERN_ADJ = ['Javali', 'Cálice', 'Dragão', 'Corvo', 'Machado', 'Farol', 'Grifo', 'Sino'];
  var TAVERN_NOUN = ['Dourado', 'Caolho', 'Enferrujado', 'Sonolento', 'Sombrio', 'Festeiro', 'Quebrado', 'Prateado'];
  var TAVERN_DRINKS = ['Hidromel apimentado (3 PP)', 'Cerveja preta anã (2 PP)', 'Vinho élfico doce (5 PP)', 'Destilado de maçã (1 PP)'];
  var TAVERN_RUMORS = [
    'Caravanas estão desaparecendo na ponte velha ao entardecer.',
    'O velho poço atrás do templo emite luz azulada à meia-noite.',
    'Um colecionador paga 100 PO por presas intactas de lobo das cinzas.',
    'O prefeito contratou mercenários misteriosos ontem à noite.'
  ];

  var HOOK_PATRONS = ['Mercador desesperado', 'Capitão da guarda', 'Clériga do templo local', 'Aprendiz de mago', 'Nobre disfarçado'];
  var HOOK_GOALS = ['recuperar um baú roubado', 'escoltar um carregamento até a vila vizinha', 'investigar ruínas recém-abertas por um tremor', 'resgatar um batedor desaparecido'];
  var HOOK_TWISTS = ['o alvo real já fez pacto com goblins', 'há uma armadilha mágica ligada ao tempo', 'outro grupo rival também está atrás do prêmio', 'o contratante omitiu quem realmente roubou o item'];

  function pick(arr) {
    return arr[Math.floor(Math.random() * arr.length)];
  }

  function renderEncounterPresetsSection() {
    var presets = stateMod.data.encounterPresets || [];
    var rows = '';
    if (presets.length === 0) {
      rows = '<p class="muted">Nenhum modelo salvo. Monte seus inimigos no combate acima e clique em "Salvar NPCs do Combate Atual".</p>';
    } else {
      for (var i = 0; i < presets.length; i++) {
        var pr = presets[i];
        rows += '' +
          '<div class="entry-card">' +
            '<div class="row-between" style="flex-wrap:wrap;">' +
              '<div>' +
                '<strong>' + utils.escapeHtml(pr.name) + '</strong> ' +
                '<span class="badge">' + pr.entries.length + ' criatura(s)</span>' +
              '</div>' +
              '<div class="row-wrap">' +
                '<button type="button" class="btn btn-xs btn-primary" data-preset-load="' + utils.escapeHtml(pr.id) + '">&#9876; Carregar no Combate</button>' +
                '<button type="button" class="btn btn-xs btn-danger" data-preset-del="' + utils.escapeHtml(pr.id) + '">&#10005;</button>' +
              '</div>' +
            '</div>' +
          '</div>';
      }
    }

    return '' +
      '<div class="card">' +
        '<div class="card-header" style="flex-wrap:wrap;">' +
          '<div>' +
            '<h3 class="card-title">&#128193; Modelos de Encontro (Presets)</h3>' +
            '<span class="muted">Salve grupos de monstros para puxar em 1 clique</span>' +
          '</div>' +
          '<div class="row-wrap">' +
            '<input id="preset-new-name" type="text" placeholder="Nome do encontro..." style="width:160px; padding:4px 8px;">' +
            '<button type="button" class="btn btn-sm btn-primary" data-tools-action="save-preset">&#128190; Salvar NPCs Atuais</button>' +
          '</div>' +
        '</div>' +
        rows +
      '</div>';
  }

  function renderHandoutsSection() {
    var handouts = stateMod.data.handouts || [];
    var rows = '';
    if (handouts.length === 0) {
      rows = '<p class="muted">Nenhum handout ainda. Crie cartas, retratos ou mapas por link para exibir na tela dos jogadores.</p>';
    } else {
      for (var i = 0; i < handouts.length; i++) {
        var h = handouts[i];
        rows += '' +
          '<div class="entry-card">' +
            '<div class="row-between" style="flex-wrap:wrap; margin-bottom:6px;">' +
              '<input type="text" data-handout-field="title" data-idx="' + i + '" value="' + utils.escapeHtml(h.title) + '" placeholder="Título do handout" style="font-weight:700; flex:1 1 180px; margin-right:6px;">' +
              '<div class="row-wrap">' +
                '<button type="button" class="btn btn-xs ' + (h.shown ? 'btn-heal' : 'btn-primary') + '" data-handout-show="' + i + '">' +
                  (h.shown ? '&#128250; Reexibir / Ativo' : '&#128250; Mostrar na Mesa') +
                '</button>' +
                (h.shown ? '<button type="button" class="btn btn-xs btn-ghost" data-handout-hide="' + i + '">Ocultar</button>' : '') +
                '<button type="button" class="btn btn-xs btn-danger" data-handout-del="' + i + '">&#10005;</button>' +
              '</div>' +
            '</div>' +
            '<div class="field-group">' +
              '<input type="text" data-handout-field="imageUrl" data-idx="' + i + '" value="' + utils.escapeHtml(h.imageUrl) + '" placeholder="URL da imagem (opcional, https://...)">' +
            '</div>' +
            '<textarea data-handout-field="text" data-idx="' + i + '" placeholder="Texto da carta, enigma ou descrição..." style="min-height:60px;">' + utils.escapeHtml(h.text) + '</textarea>' +
          '</div>';
      }
    }

    return '' +
      '<div class="card">' +
        '<div class="card-header">' +
          '<div>' +
            '<h3 class="card-title">&#128444; Handouts &amp; Imagens para a Mesa</h3>' +
            '<span class="muted">Envie imagens ou cartas diretamente para a tela dos jogadores</span>' +
          '</div>' +
          '<button type="button" class="btn btn-sm btn-primary" data-tools-action="add-handout">+ Novo Handout</button>' +
        '</div>' +
        rows +
      '</div>';
  }

  function renderGeneratorsSection() {
    var resultHtml = '';
    if (lastGenerated) {
      resultHtml = '' +
        '<div class="entry-card" style="margin-top:8px;">' +
          '<div class="row-between" style="margin-bottom:4px;">' +
            '<strong>' + utils.escapeHtml(lastGenerated.title) + '</strong>' +
            '<button type="button" class="btn btn-xs btn-heal" data-tools-action="save-gen-note">&#128190; Salvar nas Notas do DM</button>' +
          '</div>' +
          '<pre class="compendium-detail">' + utils.escapeHtml(lastGenerated.body) + '</pre>' +
        '</div>';
    }

    return '' +
      '<div class="card">' +
        '<div class="card-header"><h3 class="card-title">&#127922; Geradores Rápidos de Improviso</h3></div>' +
        '<div class="row-wrap">' +
          '<button type="button" class="btn btn-sm" data-tools-gen="npc">&#128100; Gerar NPC</button>' +
          '<button type="button" class="btn btn-sm" data-tools-gen="tavern">&#127866; Gerar Taberna</button>' +
          '<button type="button" class="btn btn-sm" data-tools-gen="hook">&#128506; Gerar Gancho</button>' +
        '</div>' +
        resultHtml +
      '</div>';
  }

  function renderPlayerHandoutChips() {
    var list = stateMod.data.handouts || [];
    var chips = '';
    for (var i = 0; i < list.length; i++) {
      if (list[i] && list[i].shown) {
        chips += '<button type="button" class="btn btn-xs btn-arcane" data-open-handout="' + utils.escapeHtml(list[i].id) + '">&#128444; ' + utils.escapeHtml(list[i].title || 'Handout') + '</button>';
      }
    }
    if (!chips) return '';
    return '' +
      '<div class="card" style="padding:8px 12px;">' +
        '<div class="row-wrap">' +
          '<strong style="margin-right:6px;">Handouts da Mesa:</strong>' + chips +
        '</div>' +
      '</div>';
  }

  function openHandoutPopup(handout) {
    activePopupHandout = handout || null;
    renderHandoutPopup();
  }

  function closeHandoutPopup() {
    activePopupHandout = null;
    renderHandoutPopup();
  }

  function renderHandoutPopup() {
    var rootEl = document.getElementById('handout-root');
    if (!rootEl) return;
    if (!activePopupHandout) {
      rootEl.innerHTML = '';
      return;
    }
    var h = activePopupHandout;
    var imgHtml = h.imageUrl
      ? '<div style="text-align:center; margin-bottom:10px;"><img src="' + utils.escapeHtml(h.imageUrl) + '" alt="' + utils.escapeHtml(h.title) + '" class="handout-img"></div>'
      : '';
    var textHtml = h.text
      ? '<pre class="compendium-detail">' + utils.escapeHtml(h.text) + '</pre>'
      : '';

    rootEl.innerHTML = '' +
      '<div class="modal-backdrop" id="handout-modal-backdrop">' +
        '<div class="modal-box modal-box-wide" role="dialog" aria-modal="true">' +
          '<div class="modal-header">' +
            '<h3 class="card-title">&#128444; ' + utils.escapeHtml(h.title || 'Handout') + '</h3>' +
            '<button type="button" class="btn btn-xs btn-ghost" data-handout-close="1">&#10005;</button>' +
          '</div>' +
          imgHtml +
          textHtml +
        '</div>' +
      '</div>';
  }

  function handleDmToolsClick(target) {
    var action = target.getAttribute('data-tools-action');
    if (action === 'save-preset') {
      var entries = stateMod.data.combat.entries || [];
      var npcs = [];
      for (var i = 0; i < entries.length; i++) {
        if (entries[i].type === 'npc') {
          npcs.push({
            name: entries[i].name,
            hpMax: entries[i].hpMax,
            ac: entries[i].ac,
            initBonus: 0,
            notes: entries[i].notes || '',
            showHpToPlayers: Boolean(entries[i].showHpToPlayers)
          });
        }
      }
      if (npcs.length === 0) {
        utils.showToast('Adicione pelo menos 1 Monstro/NPC no combate antes de salvar.');
        return true;
      }
      var nameInp = document.getElementById('preset-new-name');
      var pName = (nameInp && nameInp.value.trim()) ? nameInp.value.trim() : ('Encontro #' + ((stateMod.data.encounterPresets || []).length + 1));
      stateMod.data.encounterPresets.push(stateMod.createDefaultPreset({ name: pName, entries: npcs }));
      stateMod.save();
      utils.showToast('Modelo "' + pName + '" salvo!');
      DND.uiDm.render();
      return true;
    }

    var loadPresetId = target.getAttribute('data-preset-load');
    if (loadPresetId) {
      var presets = stateMod.data.encounterPresets || [];
      for (var p = 0; p < presets.length; p++) {
        if (presets[p].id === loadPresetId) {
          var list = presets[p].entries || [];
          for (var j = 0; j < list.length; j++) {
            var tpl = list[j];
            var bonus = utils.toInt(tpl.initBonus, 0);
            var roll = dice.rollFormula('1d20' + (bonus === 0 ? '' : (bonus > 0 ? '+' + bonus : String(bonus))));
            stateMod.data.combat.entries.push({
              id: utils.uid('cmb'),
              name: tpl.name,
              init: roll && !roll.error ? roll.total : 10,
              hp: tpl.hpMax,
              hpMax: tpl.hpMax,
              ac: tpl.ac,
              type: 'npc',
              charId: '',
              visibleToPlayers: true,
              showHpToPlayers: Boolean(tpl.showHpToPlayers),
              conditions: [],
              notes: tpl.notes || ''
            });
          }
          stateMod.save();
          if (DND.sync) DND.sync.publishCombatUpdate();
          utils.showToast('"' + presets[p].name + '" carregado no combate!');
          DND.uiDm.render();
          break;
        }
      }
      return true;
    }

    var delPresetId = target.getAttribute('data-preset-del');
    if (delPresetId) {
      stateMod.data.encounterPresets = stateMod.data.encounterPresets.filter(function (x) { return x.id !== delPresetId; });
      stateMod.save();
      DND.uiDm.render();
      return true;
    }

    if (action === 'add-handout') {
      stateMod.data.handouts.push(stateMod.createDefaultHandout({ title: 'Carta / Imagem #' + (stateMod.data.handouts.length + 1) }));
      stateMod.save();
      DND.uiDm.render();
      return true;
    }

    var showIdx = target.getAttribute('data-handout-show');
    if (showIdx !== null) {
      var h = stateMod.data.handouts[utils.toInt(showIdx, -1)];
      if (h) {
        h.shown = true;
        h.shownAt = Date.now();
        stateMod.save();
        if (DND.sync) DND.sync.publishHandoutShow(h);
        openHandoutPopup(h);
        utils.showToast('Handout enviado para a mesa!');
        DND.uiDm.render();
      }
      return true;
    }

    var hideIdx = target.getAttribute('data-handout-hide');
    if (hideIdx !== null) {
      var hh = stateMod.data.handouts[utils.toInt(hideIdx, -1)];
      if (hh) {
        hh.shown = false;
        stateMod.save();
        if (DND.sync) DND.sync.publishHandoutHide(hh.id);
        DND.uiDm.render();
      }
      return true;
    }

    var delHandIdx = target.getAttribute('data-handout-del');
    if (delHandIdx !== null) {
      var idx = utils.toInt(delHandIdx, -1);
      if (idx >= 0) {
        var removed = stateMod.data.handouts.splice(idx, 1)[0];
        stateMod.save();
        if (removed && removed.shown && DND.sync) {
          DND.sync.publishHandoutHide(removed.id);
        }
        DND.uiDm.render();
      }
      return true;
    }

    var genKind = target.getAttribute('data-tools-gen');
    if (genKind === 'npc') {
      lastGenerated = {
        title: 'NPC Rápido',
        body: 'Nome: ' + pick(NPC_NAMES) + ' (' + pick(NPC_SPECIES) + ')\n' +
          'Ocupação: ' + pick(NPC_JOBS) + '\n' +
          'Traço: ' + pick(NPC_TRAITS) + '\n' +
          'Segredo: ' + pick(NPC_SECRETS)
      };
      DND.uiDm.render();
      return true;
    }
    if (genKind === 'tavern') {
      lastGenerated = {
        title: 'Taberna Rápida',
        body: 'Nome: O ' + pick(TAVERN_ADJ) + ' ' + pick(TAVERN_NOUN) + '\n' +
          'Estalajadeiro: ' + pick(NPC_NAMES) + ' (' + pick(NPC_TRAITS) + ')\n' +
          'Especialidade: ' + pick(TAVERN_DRINKS) + '\n' +
          'Boato na mesa: ' + pick(TAVERN_RUMORS)
      };
      DND.uiDm.render();
      return true;
    }
    if (genKind === 'hook') {
      lastGenerated = {
        title: 'Gancho de Aventura',
        body: 'Contratante: ' + pick(HOOK_PATRONS) + '\n' +
          'Objetivo: ' + pick(HOOK_GOALS) + '\n' +
          'Complicação: ' + pick(HOOK_TWISTS) + '\n' +
          'Recompensa: ' + (40 + Math.floor(Math.random() * 120)) + ' PO + favor local'
      };
      DND.uiDm.render();
      return true;
    }

    if (action === 'save-gen-note' && lastGenerated) {
      if (!stateMod.data.dmNotes || stateMod.data.dmNotes.length === 0) {
        stateMod.data.dmNotes = [{ id: utils.uid('note'), title: 'Sessão Atual', content: '' }];
      }
      var targetNote = stateMod.data.dmNotes[0];
      targetNote.content = (targetNote.content ? targetNote.content + '\n\n' : '') + '[' + lastGenerated.title + ']\n' + lastGenerated.body;
      stateMod.saveDmNotes();
      utils.showToast('Salvo na nota "' + targetNote.title + '"!');
      DND.uiDm.render();
      return true;
    }

    return false;
  }

  function handleDmToolsInput(el) {
    if (!el) return false;
    var field = el.getAttribute('data-handout-field');
    if (field) {
      var idx = utils.toInt(el.getAttribute('data-idx'), -1);
      var h = stateMod.data.handouts[idx];
      if (h) {
        h[field] = el.value;
        stateMod.save();
      }
      return true;
    }
    return false;
  }

  function handlePlayerHandoutClick(target) {
    var id = target.getAttribute('data-open-handout');
    if (!id) return false;
    var list = stateMod.data.handouts || [];
    for (var i = 0; i < list.length; i++) {
      if (list[i].id === id && list[i].shown) {
        openHandoutPopup(list[i]);
        break;
      }
    }
    return true;
  }

  function bindEvents() {
    var rootEl = document.getElementById('handout-root');
    if (rootEl) {
      rootEl.addEventListener('click', function (ev) {
        if (ev.target && ev.target.id === 'handout-modal-backdrop') {
          closeHandoutPopup();
          return;
        }
        var t = ev.target;
        while (t && t !== rootEl && t.tagName !== 'BUTTON') {
          t = t.parentNode;
        }
        if (t && t.getAttribute('data-handout-close')) {
          closeHandoutPopup();
        }
      });
    }

    stateMod.on('handout_popup', function (handout) {
      openHandoutPopup(handout);
    });
    stateMod.on('handout_close', function (handoutId) {
      if (activePopupHandout && (!handoutId || activePopupHandout.id === handoutId)) {
        closeHandoutPopup();
      }
    });
  }

  DND.uiDmTools = {
    renderEncounterPresetsSection: renderEncounterPresetsSection,
    renderHandoutsSection: renderHandoutsSection,
    renderGeneratorsSection: renderGeneratorsSection,
    renderPlayerHandoutChips: renderPlayerHandoutChips,
    openHandoutPopup: openHandoutPopup,
    closeHandoutPopup: closeHandoutPopup,
    handleDmToolsClick: handleDmToolsClick,
    handleDmToolsInput: handleDmToolsInput,
    handlePlayerHandoutClick: handlePlayerHandoutClick,
    bindEvents: bindEvents
  };
})(typeof window !== 'undefined' ? window : global);
