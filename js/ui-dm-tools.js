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
  var NPC_SPECIES = ['Humano', 'Anão', 'Elfo', 'Halfling', 'Draconato', 'Gnomo', 'Tiefling', 'Orc'];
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

  function pad2(n) {
    var v = utils.toInt(n, 0);
    return v < 10 ? '0' + v : String(v);
  }

  function formatWorldClockStr(wt) {
    var t = wt || stateMod.data.worldTime || stateMod.createDefaultWorldTime();
    return pad2(t.hour) + ':' + pad2(t.minute);
  }

  function getTimeOfDayEmoji(hour) {
    var h = utils.toInt(hour, 9);
    if (h >= 6 && h < 12) return '&#127749;'; // Amanhecer/Manhã
    if (h >= 12 && h < 18) return '&#9728;'; // Tarde
    if (h >= 18 && h < 21) return '&#127751;'; // Entardecer
    return '&#127769;'; // Noite
  }

  function advanceWorldMinutes(deltaMin) {
    if (!stateMod.data.worldTime) {
      stateMod.data.worldTime = stateMod.createDefaultWorldTime();
    }
    var wt = stateMod.data.worldTime;
    var totalMin = wt.hour * 60 + wt.minute + Math.max(0, utils.toInt(deltaMin, 0));
    while (totalMin >= 1440) {
      totalMin -= 1440;
      wt.day += 1;
    }
    wt.hour = Math.floor(totalMin / 60);
    wt.minute = totalMin % 60;
    stateMod.save();
    if (DND.sync) DND.sync.publishWorldUpdate();
  }

  var WEATHER_PRESETS = ['Céu limpo', 'Nublado', 'Chuva leve', 'Tempestade', 'Nevoeiro denso', 'Frio intenso', 'Calor seco', 'Neve'];
  var MOON_PHASES = ['Nova', 'Crescente', 'Quarto Crescente', 'Cheia', 'Minguante'];

  function renderWorldAndClocksSection() {
    var wt = stateMod.data.worldTime || stateMod.createDefaultWorldTime();
    var clocks = stateMod.data.clocks || [];

    var weatherOpts = '';
    for (var w = 0; w < WEATHER_PRESETS.length; w++) {
      weatherOpts += '<option value="' + utils.escapeHtml(WEATHER_PRESETS[w]) + '"' + (wt.weather === WEATHER_PRESETS[w] ? ' selected' : '') + '>' + utils.escapeHtml(WEATHER_PRESETS[w]) + '</option>';
    }
    var moonOpts = '';
    for (var mp = 0; mp < MOON_PHASES.length; mp++) {
      moonOpts += '<option value="' + utils.escapeHtml(MOON_PHASES[mp]) + '"' + (wt.moonPhase === MOON_PHASES[mp] ? ' selected' : '') + '>' + utils.escapeHtml(MOON_PHASES[mp]) + '</option>';
    }

    var clocksHtml = '';
    if (clocks.length === 0) {
      clocksHtml = '<p class="muted">Nenhum relógio criado. Use "+ Novo Relógio" para controlar perigos, rituais ou favores de facção.</p>';
    } else {
      for (var i = 0; i < clocks.length; i++) {
        var clk = clocks[i];
        var pips = '';
        for (var p = 0; p < clk.segments; p++) {
          var isFilled = p < clk.filled;
          pips += '<button type="button" class="clock-seg-btn' + (isFilled ? ' is-filled' : '') + (clk.kind === 'opportunity' ? ' is-opp' : ' is-threat') + '" data-clock-set-idx="' + i + '" data-clock-val="' + (p + 1) + '" title="' + (p + 1) + '/' + clk.segments + '"></button>';
        }
        clocksHtml += '' +
          '<div class="entry-card">' +
            '<div class="row-between" style="flex-wrap:wrap;">' +
              '<div class="row-wrap" style="flex:1 1 210px;">' +
                '<input type="text" data-clock-idx="' + i + '" data-clock-field="title" value="' + utils.escapeHtml(clk.title) + '" style="flex:1 1 150px; min-width:130px; font-weight:700;">' +
                '<select data-clock-idx="' + i + '" data-clock-field="kind" style="width:128px;">' +
                  '<option value="threat"' + (clk.kind !== 'opportunity' ? ' selected' : '') + '>&#9888; Ameaça</option>' +
                  '<option value="opportunity"' + (clk.kind === 'opportunity' ? ' selected' : '') + '>&#10024; Oportunidade</option>' +
                '</select>' +
                '<select data-clock-idx="' + i + '" data-clock-field="segments" style="width:86px;">' +
                  '<option value="4"' + (clk.segments === 4 ? ' selected' : '') + '>4 seg.</option>' +
                  '<option value="6"' + (clk.segments === 6 ? ' selected' : '') + '>6 seg.</option>' +
                  '<option value="8"' + (clk.segments === 8 ? ' selected' : '') + '>8 seg.</option>' +
                  '<option value="10"' + (clk.segments === 10 ? ' selected' : '') + '>10 seg.</option>' +
                  '<option value="12"' + (clk.segments === 12 ? ' selected' : '') + '>12 seg.</option>' +
                '</select>' +
              '</div>' +
              '<div class="row-wrap">' +
                '<button type="button" class="btn btn-xs btn-ghost ' + (clk.visibleToPlayers !== false ? 'is-active' : '') + '" data-clock-toggle-vis="' + i + '">' +
                  (clk.visibleToPlayers !== false ? '&#128065; Visível' : '&#128274; Só Mestre') +
                '</button>' +
                '<button type="button" class="btn btn-xs btn-danger" data-clock-del="' + i + '">&#10005;</button>' +
              '</div>' +
            '</div>' +
            '<div class="row-between" style="margin-top:8px; flex-wrap:wrap;">' +
              '<div class="clock-bar-wrap">' + pips + '</div>' +
              '<div class="row-wrap">' +
                '<span class="badge">' + clk.filled + '/' + clk.segments + '</span>' +
                '<button type="button" class="btn btn-xs" data-clock-delta="-1" data-clock-idx="' + i + '">-1</button>' +
                '<button type="button" class="btn btn-xs btn-primary" data-clock-delta="1" data-clock-idx="' + i + '">+1</button>' +
              '</div>' +
            '</div>' +
          '</div>';
      }
    }

    return '' +
      '<div class="grid-2" style="margin-bottom:16px;">' +
        '<div class="card">' +
          '<div class="card-header">' +
            '<h3 class="card-title"><span id="world-time-emoji">' + getTimeOfDayEmoji(wt.hour) + '</span> Tempo do Mundo &amp; Clima</h3>' +
            '<span id="world-time-badge" class="badge badge-gold">Dia ' + wt.day + ' &bull; ' + formatWorldClockStr(wt) + '</span>' +
          '</div>' +
          '<div class="grid-3">' +
            '<div class="field-group"><label class="field-label">Dia</label><input id="world-day-input" type="number" min="1" value="' + wt.day + '"></div>' +
            '<div class="field-group"><label class="field-label">Hora</label><input id="world-hour-input" type="number" min="0" max="23" value="' + wt.hour + '"></div>' +
            '<div class="field-group"><label class="field-label">Minuto</label><input id="world-min-input" type="number" min="0" max="59" value="' + wt.minute + '"></div>' +
          '</div>' +
          '<div class="grid-2">' +
            '<div class="field-group"><label class="field-label">Clima</label><select id="world-weather-select">' + weatherOpts + '</select></div>' +
            '<div class="field-group"><label class="field-label">Lua</label><select id="world-moon-select">' + moonOpts + '</select></div>' +
          '</div>' +
          '<div class="field-group">' +
            '<label class="field-label">Região / Local Atual</label>' +
            '<input id="world-location-input" type="text" value="' + utils.escapeHtml(wt.location || '') + '" placeholder="Ex: Taverna do Javali, Estrada da Costa">' +
          '</div>' +
          '<div class="row-wrap">' +
            '<button type="button" class="btn btn-xs" data-tools-action="time-adv" data-mins="15">+15 min</button>' +
            '<button type="button" class="btn btn-xs" data-tools-action="time-adv" data-mins="60">+1 hora</button>' +
            '<button type="button" class="btn btn-xs" data-tools-action="time-adv" data-mins="480">+8h (Descanso)</button>' +
            '<button type="button" class="btn btn-xs btn-primary" data-tools-action="time-dawn">&#127749; Amanhecer (+1 Dia)</button>' +
          '</div>' +
        '</div>' +
        '<div class="card">' +
          '<div class="card-header">' +
            '<h3 class="card-title">&#9203; Relógios de Progresso</h3>' +
            '<button type="button" class="btn btn-sm btn-primary" data-tools-action="add-clock">+ Novo Relógio</button>' +
          '</div>' +
          '<p class="muted" style="margin-bottom:8px;">Acompanhe tensões, rituais, perseguições ou favores de facção em segmentos visuais.</p>' +
          clocksHtml +
        '</div>' +
      '</div>';
  }

  function renderPlayerWorldAndClocksBar() {
    var wt = stateMod.data.worldTime || stateMod.createDefaultWorldTime();
    var allClocks = stateMod.data.clocks || [];
    var visClocks = [];
    for (var i = 0; i < allClocks.length; i++) {
      if (allClocks[i] && allClocks[i].visibleToPlayers !== false) {
        visClocks.push(allClocks[i]);
      }
    }
    var isDefaultWorld = (
      utils.toInt(wt.day, 1) === 1 &&
      utils.toInt(wt.hour, 9) === 9 &&
      utils.toInt(wt.minute, 0) === 0 &&
      (wt.weather || 'Céu limpo') === 'Céu limpo' &&
      (wt.location || 'Estrada da Costa') === 'Estrada da Costa' &&
      (!wt.moonPhase || wt.moonPhase === 'Crescente')
    );
    if (visClocks.length === 0 && isDefaultWorld) {
      return '';
    }
    var clocksHtml = '';
    for (var j = 0; j < visClocks.length; j++) {
      var clk = visClocks[j];
      var dots = '';
      for (var d = 0; d < clk.segments; d++) {
        dots += '<span class="clock-mini-pip' + (d < clk.filled ? ' is-filled' : '') + (clk.kind === 'opportunity' ? ' is-opp' : ' is-threat') + '"></span>';
      }
      clocksHtml += '' +
        '<span class="world-clock-chip">' +
          '<strong>' + utils.escapeHtml(clk.title) + '</strong> ' +
          '<span class="clock-mini-track">' + dots + '</span> ' +
          '<span>' + clk.filled + '/' + clk.segments + '</span>' +
        '</span>';
    }
    return '' +
      '<div class="world-player-bar">' +
        '<div class="row-wrap">' +
          '<span>' + getTimeOfDayEmoji(wt.hour) + ' <strong>Dia ' + wt.day + ' &bull; ' + formatWorldClockStr(wt) + '</strong></span>' +
          '<span class="badge">' + utils.escapeHtml(wt.weather || 'Céu limpo') + '</span>' +
          (wt.location ? '<span class="muted">&#128205; ' + utils.escapeHtml(wt.location) + '</span>' : '') +
          (wt.moonPhase ? '<span class="muted">&#127769; Lua ' + utils.escapeHtml(wt.moonPhase) + '</span>' : '') +
        '</div>' +
        (clocksHtml ? '<div class="row-wrap" style="margin-top:6px;">' + clocksHtml + '</div>' : '') +
      '</div>';
  }

  function renderEncounterPresetsSection() {
    var presets = stateMod.data.encounterPresets || [];
    var rows = '';
    if (presets.length === 0) {
      rows = '<p class="muted">Nenhum modelo salvo. Monte seus inimigos no combate acima e clique em "Salvar NPCs Atuais".</p>';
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
            '<h3 class="card-title">&#128193; Modelos de Encontro</h3>' +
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
      rows = '<p class="muted">Nenhuma carta ou imagem ainda. Crie cartas, retratos ou mapas por link para exibir na tela dos jogadores.</p>';
    } else {
      for (var i = 0; i < handouts.length; i++) {
        var h = handouts[i];
        rows += '' +
          '<div class="entry-card">' +
            '<div class="row-between" style="flex-wrap:wrap; margin-bottom:6px;">' +
              '<input type="text" data-handout-field="title" data-idx="' + i + '" value="' + utils.escapeHtml(h.title) + '" placeholder="Título da carta ou imagem" style="font-weight:700; flex:1 1 180px; margin-right:6px;">' +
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
            '<h3 class="card-title">&#128444; Cartas &amp; Imagens</h3>' +
            '<span class="muted">Envie imagens ou cartas diretamente para a tela dos jogadores</span>' +
          '</div>' +
          '<button type="button" class="btn btn-sm btn-primary" data-tools-action="add-handout">+ Nova Carta / Imagem</button>' +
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
            '<button type="button" class="btn btn-xs btn-heal" data-tools-action="save-gen-note">&#128190; Salvar nas Notas do Mestre</button>' +
          '</div>' +
          '<pre class="compendium-detail">' + utils.escapeHtml(lastGenerated.body) + '</pre>' +
        '</div>';
    }

    return '' +
      '<div class="card">' +
        '<div class="card-header"><h3 class="card-title">&#127922; Geradores Rápidos de Improviso</h3></div>' +
        '<div class="row-wrap">' +
          '<button type="button" class="btn btn-sm" data-tools-gen="npc">&#128100; Gerar NPC</button>' +
          '<button type="button" class="btn btn-sm" data-tools-gen="tavern">&#127866; Gerar Taverna</button>' +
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
        chips += '<button type="button" class="btn btn-xs btn-arcane" data-open-handout="' + utils.escapeHtml(list[i].id) + '">&#128444; ' + utils.escapeHtml(list[i].title || 'Carta / Imagem') + '</button>';
      }
    }
    if (!chips) return '';
    return '' +
      '<div class="card" style="padding:8px 12px;">' +
        '<div class="row-wrap">' +
          '<strong style="margin-right:6px;">Cartas &amp; Imagens:</strong>' + chips +
        '</div>' +
      '</div>';
  }

  function isSafeImageUrl(url) {
    var s = String(url || '').trim();
    return /^https?:\/\//i.test(s);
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
    var imgHtml = '';
    if (h.imageUrl && isSafeImageUrl(h.imageUrl)) {
      imgHtml = '<div style="text-align:center; margin-bottom:10px;">' +
        '<img src="' + utils.escapeHtml(h.imageUrl.trim()) + '" alt="' + utils.escapeHtml(h.title || 'Imagem') + '" class="handout-img" onerror="this.style.display=\'none\'; if(this.nextSibling){this.nextSibling.style.display=\'block\';}">' +
        '<p class="muted" style="display:none;">Não foi possível carregar a imagem.</p>' +
      '</div>';
    }
    var textHtml = h.text
      ? '<pre class="compendium-detail">' + utils.escapeHtml(h.text) + '</pre>'
      : '';

    rootEl.innerHTML = '' +
      '<div class="modal-backdrop" id="handout-modal-backdrop">' +
        '<div class="modal-box modal-box-wide" role="dialog" aria-modal="true">' +
          '<div class="modal-header">' +
            '<h3 class="card-title">&#128444; ' + utils.escapeHtml(h.title || 'Carta / Imagem') + '</h3>' +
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
            initBonus: utils.toInt(entries[i].initBonus, 0),
            cr: entries[i].cr || '',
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
      var createdPreset = stateMod.createDefaultPreset({ name: pName, entries: npcs });
      for (var np = 0; np < createdPreset.entries.length; np++) {
        createdPreset.entries[np].cr = npcs[np].cr || '';
        createdPreset.entries[np].initBonus = utils.toInt(npcs[np].initBonus, 0);
      }
      stateMod.data.encounterPresets.push(createdPreset);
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
              initBonus: bonus,
              hp: tpl.hpMax,
              hpMax: tpl.hpMax,
              ac: tpl.ac,
              cr: tpl.cr || '',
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
        stateMod.save();
        if (DND.sync) DND.sync.publishHandoutShow(h);
        openHandoutPopup(h);
        utils.showToast('Carta / imagem enviada para a mesa!');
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
        title: 'Taverna Rápida',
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

    if (action === 'time-adv') {
      advanceWorldMinutes(utils.toInt(target.getAttribute('data-mins'), 15));
      DND.uiDm.render();
      return true;
    }
    if (action === 'time-dawn') {
      if (!stateMod.data.worldTime) stateMod.data.worldTime = stateMod.createDefaultWorldTime();
      stateMod.data.worldTime.day += 1;
      stateMod.data.worldTime.hour = 7;
      stateMod.data.worldTime.minute = 0;
      stateMod.save();
      if (DND.sync) DND.sync.publishWorldUpdate();
      DND.uiDm.render();
      return true;
    }
    if (action === 'add-clock') {
      if (!Array.isArray(stateMod.data.clocks)) stateMod.data.clocks = [];
      stateMod.data.clocks.push(stateMod.createDefaultClock({ title: 'Relógio ' + (stateMod.data.clocks.length + 1), segments: 6, filled: 0 }));
      stateMod.save();
      if (DND.sync) DND.sync.publishClocksUpdate();
      DND.uiDm.render();
      return true;
    }

    var clkDelta = target.getAttribute('data-clock-delta');
    if (clkDelta !== null) {
      var ci = utils.toInt(target.getAttribute('data-clock-idx'), -1);
      var clkD = stateMod.data.clocks && stateMod.data.clocks[ci];
      if (clkD) {
        clkD.filled = utils.clampNum(utils.toInt(clkD.filled, 0) + utils.toInt(clkDelta, 0), 0, clkD.segments);
        stateMod.save();
        if (DND.sync) DND.sync.publishClocksUpdate();
        DND.uiDm.render();
      }
      return true;
    }

    var clkSetIdx = target.getAttribute('data-clock-set-idx');
    if (clkSetIdx !== null) {
      var csi = utils.toInt(clkSetIdx, -1);
      var val = utils.toInt(target.getAttribute('data-clock-val'), 1);
      var clkS = stateMod.data.clocks && stateMod.data.clocks[csi];
      if (clkS) {
        clkS.filled = clkS.filled === val ? val - 1 : val;
        clkS.filled = utils.clampNum(clkS.filled, 0, clkS.segments);
        stateMod.save();
        if (DND.sync) DND.sync.publishClocksUpdate();
        DND.uiDm.render();
      }
      return true;
    }

    var clkVisIdx = target.getAttribute('data-clock-toggle-vis');
    if (clkVisIdx !== null) {
      var cvi = utils.toInt(clkVisIdx, -1);
      var clkV = stateMod.data.clocks && stateMod.data.clocks[cvi];
      if (clkV) {
        clkV.visibleToPlayers = clkV.visibleToPlayers === false;
        stateMod.save();
        if (DND.sync) DND.sync.publishClocksUpdate();
        DND.uiDm.render();
      }
      return true;
    }

    var clkDelIdx = target.getAttribute('data-clock-del');
    if (clkDelIdx !== null) {
      var cdi = utils.toInt(clkDelIdx, -1);
      if (cdi >= 0 && Array.isArray(stateMod.data.clocks)) {
        stateMod.data.clocks.splice(cdi, 1);
        stateMod.save();
        if (DND.sync) DND.sync.publishClocksUpdate();
        DND.uiDm.render();
      }
      return true;
    }

    return false;
  }

  var debouncedWorldSync = utils.debounce(function () {
    if (DND.sync) DND.sync.publishWorldUpdate();
  }, 350);

  var debouncedClockSync = utils.debounce(function () {
    if (DND.sync) DND.sync.publishClocksUpdate();
  }, 350);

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

    if (el.id === 'world-day-input' || el.id === 'world-hour-input' || el.id === 'world-min-input' || el.id === 'world-location-input') {
      if (!stateMod.data.worldTime) stateMod.data.worldTime = stateMod.createDefaultWorldTime();
      var wt = stateMod.data.worldTime;
      if (el.id === 'world-day-input') wt.day = Math.max(1, utils.toInt(el.value, 1));
      else if (el.id === 'world-hour-input') wt.hour = utils.clampNum(utils.toInt(el.value, 9), 0, 23);
      else if (el.id === 'world-min-input') wt.minute = utils.clampNum(utils.toInt(el.value, 0), 0, 59);
      else if (el.id === 'world-location-input') wt.location = el.value;
      if (el.id !== 'world-location-input') {
        var badgeEl = document.getElementById('world-time-badge');
        if (badgeEl) badgeEl.innerHTML = 'Dia ' + wt.day + ' &bull; ' + formatWorldClockStr(wt);
        var emojiEl = document.getElementById('world-time-emoji');
        if (emojiEl) emojiEl.innerHTML = getTimeOfDayEmoji(wt.hour);
      }
      stateMod.save();
      debouncedWorldSync();
      return true;
    }

    var clkField = el.getAttribute('data-clock-field');
    if (clkField === 'title') {
      var cIdx = utils.toInt(el.getAttribute('data-clock-idx'), -1);
      var clk = stateMod.data.clocks && stateMod.data.clocks[cIdx];
      if (clk) {
        clk.title = el.value;
        stateMod.save();
        debouncedClockSync();
      }
      return true;
    }
    return false;
  }

  function handleDmToolsChange(el) {
    if (!el) return false;
    if (el.id === 'world-weather-select' || el.id === 'world-moon-select') {
      if (!stateMod.data.worldTime) stateMod.data.worldTime = stateMod.createDefaultWorldTime();
      if (el.id === 'world-weather-select') stateMod.data.worldTime.weather = el.value;
      else stateMod.data.worldTime.moonPhase = el.value;
      stateMod.save();
      if (DND.sync) DND.sync.publishWorldUpdate();
      DND.uiDm.render();
      return true;
    }

    var clkField = el.getAttribute('data-clock-field');
    if (clkField === 'kind' || clkField === 'segments') {
      var cIdx = utils.toInt(el.getAttribute('data-clock-idx'), -1);
      var clk = stateMod.data.clocks && stateMod.data.clocks[cIdx];
      if (clk) {
        if (clkField === 'kind') {
          clk.kind = el.value === 'opportunity' ? 'opportunity' : 'threat';
        } else {
          clk.segments = utils.clampNum(utils.toInt(el.value, 6), 2, 12);
          clk.filled = utils.clampNum(clk.filled, 0, clk.segments);
        }
        stateMod.save();
        if (DND.sync) DND.sync.publishClocksUpdate();
        DND.uiDm.render();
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
    renderWorldAndClocksSection: renderWorldAndClocksSection,
    renderPlayerWorldAndClocksBar: renderPlayerWorldAndClocksBar,
    renderPlayerHandoutChips: renderPlayerHandoutChips,
    closeHandoutPopup: closeHandoutPopup,
    handleDmToolsClick: handleDmToolsClick,
    handleDmToolsInput: handleDmToolsInput,
    handleDmToolsChange: handleDmToolsChange,
    handlePlayerHandoutClick: handlePlayerHandoutClick,
    bindEvents: bindEvents
  };
})(typeof window !== 'undefined' ? window : global);
