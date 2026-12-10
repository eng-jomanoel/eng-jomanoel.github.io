/* ==========================================================================
   Macros de Rolagem Dinâmicos & Atalhos 5.5e (Safari 12.1 / iOS 12 e Node)
   ========================================================================== */
(function (root) {
  'use strict';

  var DND = root.DND = root.DND || {};
  var utils = DND.utils;
  var stateMod = DND.state;

  var STORAGE_KEY = 'dnd55_macros_v1';

  var VARIABLE_DEFS = [
    { token: '@for', label: 'FOR', desc: 'Modificador de Força' },
    { token: '@des', label: 'DES', desc: 'Modificador de Destreza' },
    { token: '@con', label: 'CON', desc: 'Modificador de Constituição' },
    { token: '@int', label: 'INT', desc: 'Modificador de Inteligência' },
    { token: '@sab', label: 'SAB', desc: 'Modificador de Sabedoria' },
    { token: '@car', label: 'CAR', desc: 'Modificador de Carisma' },
    { token: '@prof', label: 'PROF', desc: 'Bônus de Proficiência' },
    { token: '@lvl', label: 'NV', desc: 'Nível do Personagem' },
    { token: '@dc', label: 'CD', desc: 'CD de Magia' },
    { token: '@satk', label: 'ATQ MAG', desc: 'Bônus de Ataque Mágico' }
  ];

  var CATEGORY_SUGGESTIONS = ['Ataque', 'Magia', 'Cura', 'Suporte', 'Perícia', 'Geral'];

  var STARTER_MACROS = [
    {
      id: 'macro_starter_melee_for',
      name: 'Ataque Corpo-a-Corpo (FOR)',
      formula: '1d20+@for+@prof ; 1d8+@for',
      mode: 'normal',
      category: 'Ataque'
    },
    {
      id: 'macro_starter_ranged_des',
      name: 'Ataque à Distância (DES)',
      formula: '1d20+@des+@prof ; 1d8+@des',
      mode: 'normal',
      category: 'Ataque'
    },
    {
      id: 'macro_starter_spell_atk',
      name: 'Ataque Mágico',
      formula: '1d20+@satk',
      mode: 'normal',
      category: 'Magia'
    },
    {
      id: 'macro_starter_healing_potion',
      name: 'Poção de Cura',
      formula: '2d4+2',
      mode: 'normal',
      category: 'Cura'
    },
    {
      id: 'macro_starter_fireball',
      name: 'Bola de Fogo',
      formula: '8d6',
      mode: 'normal',
      category: 'Magia'
    },
    {
      id: 'macro_starter_bless_guidance',
      name: 'Bênção / Orientação',
      formula: '1d4',
      mode: 'normal',
      category: 'Suporte'
    }
  ];

  var uiState = {
    isOpen: false,
    eventsBound: false,
    selectedCharId: '',
    categoryFilter: 'Todos',
    showCreateForm: false,
    showJsonPanel: false,
    draftName: '',
    draftFormula: '',
    draftMode: 'normal',
    draftCategory: 'Ataque',
    importDraft: '',
    lastExecution: null
  };

  function normalizeMode(mode) {
    if (mode === 'adv' || mode === 'dis') return mode;
    return 'normal';
  }

  function normalizeMacro(raw) {
    if (!raw || typeof raw !== 'object') return null;
    var name = String(raw.name || '').trim();
    var formula = String(raw.formula || '').trim();
    if (!name || !formula) return null;
    return {
      id: raw.id ? String(raw.id) : utils.uid('macro'),
      name: name,
      formula: formula,
      mode: normalizeMode(raw.mode),
      category: String(raw.category || 'Geral').trim() || 'Geral'
    };
  }

  function cloneStarterMacros() {
    return utils.deepClone(STARTER_MACROS);
  }

  function getMacros() {
    var raw = utils.lsGet(STORAGE_KEY, '');
    if (raw === '' || raw === null || raw === undefined) {
      return cloneStarterMacros();
    }
    try {
      var parsed = JSON.parse(raw);
      if (!Array.isArray(parsed)) {
        return cloneStarterMacros();
      }
      var out = [];
      for (var i = 0; i < parsed.length; i++) {
        var norm = normalizeMacro(parsed[i]);
        if (norm) out.push(norm);
      }
      return out;
    } catch (e) {
      return cloneStarterMacros();
    }
  }

  function saveMacros(list) {
    var src = Array.isArray(list) ? list : [];
    var clean = [];
    var seenIds = {};
    for (var i = 0; i < src.length; i++) {
      var norm = normalizeMacro(src[i]);
      if (!norm) continue;
      if (Object.prototype.hasOwnProperty.call(seenIds, norm.id)) {
        norm.id = utils.uid('macro');
      }
      seenIds[norm.id] = true;
      clean.push(norm);
    }
    utils.lsSet(STORAGE_KEY, JSON.stringify(clean));
    return clean;
  }

  function getMacroById(macroId) {
    if (!macroId) return null;
    var list = getMacros();
    for (var i = 0; i < list.length; i++) {
      if (list[i].id === macroId) {
        return list[i];
      }
    }
    return null;
  }

  function getAbilityMod(charObj, abKey) {
    var score = 10;
    if (charObj && charObj.abilities && charObj.abilities[abKey] !== undefined && charObj.abilities[abKey] !== null && charObj.abilities[abKey] !== '') {
      score = utils.toInt(charObj.abilities[abKey], 10);
    }
    return utils.mod(score);
  }

  function getCharacterVariables(charObj) {
    var ch = charObj || null;
    var prof = (stateMod && typeof stateMod.getProfBonus === 'function')
      ? stateMod.getProfBonus(ch)
      : utils.profBonus(ch ? ch.level : 1);
    var lvl = utils.toInt(ch ? ch.level : 1, 1);
    var dc = (stateMod && typeof stateMod.getSpellSaveDc === 'function')
      ? stateMod.getSpellSaveDc(ch)
      : (8 + prof);
    var satk = (stateMod && typeof stateMod.getSpellAttackBonus === 'function')
      ? stateMod.getSpellAttackBonus(ch)
      : prof;

    return {
      'for': getAbilityMod(ch, 'for'),
      des: getAbilityMod(ch, 'des'),
      con: getAbilityMod(ch, 'con'),
      'int': getAbilityMod(ch, 'int'),
      sab: getAbilityMod(ch, 'sab'),
      car: getAbilityMod(ch, 'car'),
      prof: prof,
      lvl: lvl,
      dc: dc,
      satk: satk
    };
  }

  function cleanFormulaSigns(expr) {
    var s = String(expr || '').trim();
    if (!s) return '';
    s = s.replace(/\s*([+-])\s*/g, '$1');
    var prev = '';
    while (s !== prev) {
      prev = s;
      s = s
        .replace(/\+\+/g, '+')
        .replace(/\+-/g, '-')
        .replace(/-\+/g, '-')
        .replace(/--/g, '+');
    }
    if (s.charAt(0) === '+') {
      s = s.slice(1);
    }
    return s;
  }

  function resolveSingleExpression(expr, vars) {
    var raw = String(expr || '').trim();
    if (!raw) return '';
    var replaced = raw.replace(/@(prof|satk|for|des|con|int|sab|car|lvl|dc)\b/gi, function (_match, key) {
      var k = String(key || '').toLowerCase();
      if (Object.prototype.hasOwnProperty.call(vars, k)) {
        return String(vars[k]);
      }
      return '0';
    });
    return cleanFormulaSigns(replaced);
  }

  function splitStepLabelAndFormula(stepText) {
    var trimmed = String(stepText || '').trim();
    var colonIdx = trimmed.indexOf(':');
    if (colonIdx > 0) {
      var possibleLabel = trimmed.slice(0, colonIdx).trim();
      var possibleExpr = trimmed.slice(colonIdx + 1).trim();
      if (possibleLabel && possibleExpr) {
        return { stepLabel: possibleLabel, expr: possibleExpr };
      }
    }
    return { stepLabel: '', expr: trimmed };
  }

  /**
   * Substitui variáveis dinâmicas (@for, @des, @con, @int, @sab, @car, @prof,
   * @lvl, @dc, @satk) e normaliza sinais duplos (+-1 -> -1, ++2 -> +2, --1 -> +1).
   * Suporta múltiplos passos separados por ";".
   */
  function resolveMacroFormula(formula, charObj) {
    var raw = String(formula || '').trim();
    if (!raw) return '';

    var vars = getCharacterVariables(charObj);
    var parts = raw.split(';');
    var resolvedParts = [];

    for (var i = 0; i < parts.length; i++) {
      var part = parts[i].trim();
      if (!part) continue;
      var parsed = splitStepLabelAndFormula(part);
      var cleanExpr = resolveSingleExpression(parsed.expr, vars);
      if (!cleanExpr) continue;
      if (parsed.stepLabel) {
        resolvedParts.push(parsed.stepLabel + ': ' + cleanExpr);
      } else {
        resolvedParts.push(cleanExpr);
      }
    }

    return resolvedParts.join(' ; ');
  }

  function parseMacroSteps(formula, charObj) {
    var raw = String(formula || '').trim();
    if (!raw) return [];
    var vars = getCharacterVariables(charObj);
    var parts = raw.split(';');
    var steps = [];
    for (var i = 0; i < parts.length; i++) {
      var part = parts[i].trim();
      if (!part) continue;
      var parsed = splitStepLabelAndFormula(part);
      var resolved = resolveSingleExpression(parsed.expr, vars);
      if (!resolved) continue;
      steps.push({
        rawExpr: parsed.expr,
        stepLabel: parsed.stepLabel,
        formula: resolved
      });
    }
    return steps;
  }

  function isD20Formula(formulaStr) {
    return /(?:^|[+-])1?d20(?:$|[+-])/i.test(String(formulaStr || '').replace(/\s+/g, ''));
  }

  function buildStepRollLabel(macroName, steps, index) {
    var st = steps[index];
    if (st && st.stepLabel) {
      return macroName + ' — ' + st.stepLabel;
    }
    if (steps.length === 1) {
      return macroName;
    }
    if (steps.length === 2 && isD20Formula(steps[0].formula) && !isD20Formula(steps[1].formula)) {
      return macroName + (index === 0 ? ' (Ataque)' : ' (Dano)');
    }
    return macroName + ' (' + (index + 1) + '/' + steps.length + ')';
  }

  function getDefaultCharacterId() {
    if (!stateMod || !stateMod.data) return '';
    var settings = stateMod.data.settings || {};
    var chars = Array.isArray(stateMod.data.characters) ? stateMod.data.characters : [];

    if (settings.activeTab && settings.activeTab !== 'dm' && settings.activeTab !== 'map') {
      if (stateMod.getCharacterById(settings.activeTab)) {
        return settings.activeTab;
      }
    }
    if (settings.myCharId && stateMod.getCharacterById(settings.myCharId)) {
      return settings.myCharId;
    }
    if (chars.length > 0 && chars[0] && chars[0].id) {
      return chars[0].id;
    }
    return '';
  }

  function getSelectedCharacter() {
    if (!stateMod || !stateMod.data) return null;
    if (uiState.selectedCharId) {
      var found = stateMod.getCharacterById(uiState.selectedCharId);
      if (found) return found;
    }
    var defId = getDefaultCharacterId();
    uiState.selectedCharId = defId;
    return defId ? stateMod.getCharacterById(defId) : null;
  }

  function executeMacro(macroOrId, charObjOrId, options) {
    var opts = options || {};
    var macro = typeof macroOrId === 'string' ? getMacroById(macroOrId) : macroOrId;
    if (!macro || !macro.formula) {
      if (utils && utils.showToast) {
        utils.showToast('Macro inválido ou sem fórmula.');
      }
      return {
        macroId: '',
        macroName: '',
        roller: '',
        mode: 'normal',
        resolvedFormula: '',
        results: [],
        errors: ['Macro inválido ou sem fórmula.']
      };
    }

    var charObj = null;
    if (typeof charObjOrId === 'string') {
      charObj = stateMod ? stateMod.getCharacterById(charObjOrId) : null;
    } else if (charObjOrId && typeof charObjOrId === 'object') {
      charObj = charObjOrId;
    } else {
      charObj = getSelectedCharacter();
    }

    var macroName = String(macro.name || 'Macro').trim() || 'Macro';
    var mode = normalizeMode(opts.mode !== undefined ? opts.mode : macro.mode);
    var isDm = stateMod && stateMod.data && stateMod.data.settings && stateMod.data.settings.role === 'dm';
    var defaultRoller = (stateMod && stateMod.data && stateMod.data.settings && stateMod.data.settings.displayName) || (isDm ? 'Mestre' : 'Jogador');
    var rollerName = opts.roller || (charObj && charObj.name) || defaultRoller;

    var steps = parseMacroSteps(macro.formula, charObj);
    if (steps.length === 0) {
      if (utils && utils.showToast) {
        utils.showToast('Fórmula do macro está vazia.');
      }
      return {
        macroId: macro.id || '',
        macroName: macroName,
        roller: rollerName,
        mode: mode,
        resolvedFormula: '',
        results: [],
        errors: ['Fórmula do macro está vazia.']
      };
    }

    var results = [];
    var errors = [];
    var diceMod = root.DND && root.DND.dice ? root.DND.dice : DND.dice;
    var uiDiceMod = root.DND && root.DND.uiDice ? root.DND.uiDice : DND.uiDice;

    for (var i = 0; i < steps.length; i++) {
      var st = steps[i];
      var stepLabel = buildStepRollLabel(macroName, steps, i);
      var stepMode = (mode === 'adv' || mode === 'dis') && isD20Formula(st.formula) ? mode : 'normal';
      var rollRes = null;

      if (uiDiceMod && typeof uiDiceMod.quickRoll === 'function') {
        rollRes = uiDiceMod.quickRoll(st.formula, stepLabel, rollerName, stepMode);
        if (!rollRes) {
          errors.push('Erro ao rolar passo "' + st.formula + '".');
        } else {
          results.push(rollRes);
        }
      } else if (diceMod && typeof diceMod.rollFormula === 'function') {
        rollRes = diceMod.rollFormula(st.formula, {
          mode: stepMode,
          label: stepLabel,
          roller: rollerName
        });
        if (rollRes && rollRes.error) {
          errors.push(rollRes.error);
        } else if (rollRes) {
          if (stateMod && typeof stateMod.addDiceRoll === 'function') {
            stateMod.addDiceRoll(rollRes);
          }
          results.push(rollRes);
        }
      } else {
        errors.push('Motor de dados indisponível.');
      }
    }

    var summary = {
      macroId: macro.id || '',
      macroName: macroName,
      roller: rollerName,
      mode: mode,
      resolvedFormula: resolveMacroFormula(macro.formula, charObj),
      results: results,
      errors: errors,
      ts: Date.now()
    };

    uiState.lastExecution = summary;
    return summary;
  }

  function addMacro(macroData) {
    var norm = normalizeMacro(macroData);
    if (!norm) {
      return { error: 'Informe nome e fórmula válidos para o macro.' };
    }
    var list = getMacros();
    norm.id = utils.uid('macro');
    list.push(norm);
    saveMacros(list);
    return { macro: norm };
  }

  function deleteMacro(macroId) {
    if (!macroId) return false;
    var list = getMacros();
    var next = [];
    var removed = false;
    for (var i = 0; i < list.length; i++) {
      if (list[i].id === macroId) {
        removed = true;
      } else {
        next.push(list[i]);
      }
    }
    if (removed) {
      saveMacros(next);
    }
    return removed;
  }

  function setMacroMode(macroId, mode) {
    var nextMode = normalizeMode(mode);
    var list = getMacros();
    var updated = false;
    for (var i = 0; i < list.length; i++) {
      if (list[i].id === macroId) {
        list[i].mode = nextMode;
        updated = true;
        break;
      }
    }
    if (updated) {
      saveMacros(list);
    }
    return updated;
  }

  function exportMacrosJson() {
    return JSON.stringify({
      kind: 'dnd55_macros',
      version: 1,
      exportedAt: new Date().toISOString(),
      macros: getMacros()
    }, null, 2);
  }

  function importMacrosJson(jsonStr, shouldReplace) {
    var parsed;
    try {
      parsed = JSON.parse(String(jsonStr || ''));
    } catch (e) {
      return { error: 'JSON inválido. Verifique a formatação.' };
    }

    var rawList = Array.isArray(parsed)
      ? parsed
      : (parsed && Array.isArray(parsed.macros) ? parsed.macros : null);

    if (!rawList) {
      return { error: 'JSON não contém uma lista de macros válida.' };
    }

    var imported = [];
    for (var i = 0; i < rawList.length; i++) {
      var norm = normalizeMacro(rawList[i]);
      if (norm) {
        norm.id = utils.uid('macro');
        imported.push(norm);
      }
    }

    if (imported.length === 0) {
      return { error: 'Nenhum macro válido encontrado no JSON.' };
    }

    var finalList = shouldReplace ? imported : getMacros().concat(imported);
    saveMacros(finalList);
    return { count: imported.length, macros: finalList };
  }

  function resetStarterMacros() {
    var current = getMacros();
    var existingIds = {};
    var existingNames = {};
    var i;
    for (i = 0; i < current.length; i++) {
      existingIds[current[i].id] = true;
      existingNames[String(current[i].name || '').toLowerCase()] = true;
    }

    var starters = cloneStarterMacros();
    var added = 0;
    for (i = 0; i < starters.length; i++) {
      var st = starters[i];
      if (!existingIds[st.id] && !existingNames[st.name.toLowerCase()]) {
        current.push(st);
        added += 1;
      }
    }
    saveMacros(current);
    return added;
  }

  function validateResolvedPreview(formula, charObj) {
    var steps = parseMacroSteps(formula, charObj);
    if (steps.length === 0) {
      return { valid: false, preview: '', error: 'Fórmula vazia' };
    }
    var diceMod = root.DND && root.DND.dice ? root.DND.dice : DND.dice;
    var previewParts = [];
    for (var i = 0; i < steps.length; i++) {
      var st = steps[i];
      if (diceMod && typeof diceMod.rollFormula === 'function') {
        var check = diceMod.rollFormula(st.formula, { mode: 'normal' });
        if (check && check.error) {
          return {
            valid: false,
            preview: resolveMacroFormula(formula, charObj),
            error: check.error
          };
        }
      }
      previewParts.push(st.stepLabel ? (st.stepLabel + ': ' + st.formula) : st.formula);
    }
    return { valid: true, preview: previewParts.join(' ; '), error: '' };
  }

  function open(charId) {
    if (charId && stateMod && stateMod.getCharacterById(charId)) {
      uiState.selectedCharId = charId;
    } else {
      uiState.selectedCharId = getDefaultCharacterId();
    }
    uiState.isOpen = true;
    render();
  }

  function close() {
    uiState.isOpen = false;
    if (typeof document === 'undefined') return;
    var rootEl = document.getElementById('extra-modal-root');
    if (rootEl && rootEl.getAttribute('data-owner') === 'macros') {
      rootEl.innerHTML = '';
      rootEl.setAttribute('data-owner', '');
    }
  }

  function renderDraftPreviewHtml(charObj) {
    if (!String(uiState.draftFormula || '').trim()) {
      return '<span class="muted">Prévia ao vivo aparecerá aqui ao digitar a fórmula.</span>';
    }
    var check = validateResolvedPreview(uiState.draftFormula, charObj);
    if (!check.valid) {
      return '<span class="badge badge-danger">Fórmula inválida</span> <span class="muted">' + utils.escapeHtml(check.preview || check.error) + '</span>';
    }
    return '<span class="badge badge-heal">Prévia pronta</span> <code>' + utils.escapeHtml(check.preview) + '</code>';
  }

  function updateDraftPreviewDom() {
    if (typeof document === 'undefined') return;
    var el = document.getElementById('macro-draft-preview');
    if (!el) return;
    el.innerHTML = renderDraftPreviewHtml(getSelectedCharacter());
  }

  function renderLastExecutionHtml() {
    var exec = uiState.lastExecution;
    if (!exec || !Array.isArray(exec.results) || exec.results.length === 0) return '';

    var itemsHtml = '';
    for (var i = 0; i < exec.results.length; i++) {
      var r = exec.results[i];
      var badges = '';
      if (r.isCrit) badges += ' <span class="badge badge-heal">CRÍTICO!</span>';
      if (r.isFumble) badges += ' <span class="badge badge-danger">FALHA 1</span>';
      itemsHtml += '' +
        '<div class="row-between" style="padding:4px 0; border-top:' + (i > 0 ? '1px solid var(--border-color)' : 'none') + ';">' +
          '<div>' +
            '<strong>' + utils.escapeHtml(r.label) + '</strong>' + badges +
            '<div class="muted" style="font-size:12px;">' + utils.escapeHtml(r.formula) + '</div>' +
          '</div>' +
          '<div class="roll-total" style="font-size:20px;">' + r.total + '</div>' +
        '</div>';
    }

    return '' +
      '<div class="card" style="background-color:var(--bg-elevated); border-color:var(--accent-primary); margin-bottom:10px;">' +
        '<div class="row-between" style="margin-bottom:4px;">' +
          '<span class="badge badge-gold">&#9889; Última Execução &bull; ' + utils.escapeHtml(exec.roller) + '</span>' +
          '<button type="button" class="btn btn-xs btn-ghost" data-macros-action="clear-last">&#10005;</button>' +
        '</div>' +
        itemsHtml +
      '</div>';
  }

  function renderCreateFormHtml(charObj) {
    if (!uiState.showCreateForm) return '';

    var varChips = '';
    for (var i = 0; i < VARIABLE_DEFS.length; i++) {
      var vd = VARIABLE_DEFS[i];
      varChips += '<button type="button" class="btn btn-xs btn-ghost" data-macro-insert="' + vd.token + '" title="' + utils.escapeHtml(vd.desc) + '">' + vd.token + '</button>';
    }
    varChips += '<button type="button" class="btn btn-xs btn-ghost" data-macro-insert=" ; " title="Separar múltiplos passos (ex: Ataque ; Dano)">; (Multi-passo)</button>';

    var catOpts = '';
    for (var c = 0; c < CATEGORY_SUGGESTIONS.length; c++) {
      var cat = CATEGORY_SUGGESTIONS[c];
      catOpts += '<option value="' + utils.escapeHtml(cat) + '"' + (uiState.draftCategory === cat ? ' selected' : '') + '>' + utils.escapeHtml(cat) + '</option>';
    }

    return '' +
      '<form id="macro-create-form" class="card" style="background-color:var(--bg-elevated); margin-bottom:10px;">' +
        '<div class="row-between" style="margin-bottom:8px;">' +
          '<strong style="color:var(--accent-primary);">+ Novo Macro Personalizado</strong>' +
          '<button type="button" class="btn btn-xs btn-ghost" data-macros-action="toggle-create">Fechar</button>' +
        '</div>' +
        '<div class="grid-2" style="margin-bottom:8px;">' +
          '<div>' +
            '<label class="field-label" for="macro-new-name">Nome do Macro</label>' +
            '<input id="macro-new-name" type="text" value="' + utils.escapeHtml(uiState.draftName) + '" placeholder="Ex: Espada Longa + Smite">' +
          '</div>' +
          '<div>' +
            '<label class="field-label" for="macro-new-category">Categoria / Tag</label>' +
            '<select id="macro-new-category">' + catOpts + '</select>' +
          '</div>' +
        '</div>' +
        '<div class="field-group" style="margin-bottom:8px;">' +
          '<label class="field-label" for="macro-new-formula">Fórmula (use ";" para múltiplos passos)</label>' +
          '<input id="macro-new-formula" type="text" value="' + utils.escapeHtml(uiState.draftFormula) + '" placeholder="Ex: 1d20+@for+@prof ; 1d8+@for">' +
          '<div class="row-wrap" style="margin-top:6px;">' + varChips + '</div>' +
          '<div id="macro-draft-preview" style="margin-top:6px;">' + renderDraftPreviewHtml(charObj) + '</div>' +
        '</div>' +
        '<div class="row-between" style="flex-wrap:wrap;">' +
          '<div class="row-wrap">' +
            '<span class="muted" style="margin-right:4px;">Modo padrão:</span>' +
            '<button type="button" class="btn btn-xs btn-ghost ' + (uiState.draftMode === 'normal' ? 'is-active' : '') + '" data-macro-draft-mode="normal">Normal</button>' +
            '<button type="button" class="btn btn-xs btn-ghost ' + (uiState.draftMode === 'adv' ? 'is-active' : '') + '" data-macro-draft-mode="adv">Vant.</button>' +
            '<button type="button" class="btn btn-xs btn-ghost ' + (uiState.draftMode === 'dis' ? 'is-active' : '') + '" data-macro-draft-mode="dis">Desv.</button>' +
          '</div>' +
          '<div class="row-wrap">' +
            '<button type="submit" class="btn btn-sm btn-primary">Salvar Macro</button>' +
          '</div>' +
        '</div>' +
      '</form>';
  }

  function renderJsonPanelHtml() {
    if (!uiState.showJsonPanel) return '';
    var exported = exportMacrosJson();
    return '' +
      '<div class="card" style="background-color:var(--bg-elevated); margin-bottom:10px;">' +
        '<div class="row-between" style="margin-bottom:8px;">' +
          '<strong style="color:var(--accent-primary);">Exportar / Importar Macros (JSON)</strong>' +
          '<button type="button" class="btn btn-xs btn-ghost" data-macros-action="toggle-json">Fechar</button>' +
        '</div>' +
        '<div class="field-group" style="margin-bottom:8px;">' +
          '<label class="field-label" for="macro-export-json">Exportar (copie para compartilhar)</label>' +
          '<textarea id="macro-export-json" readonly style="min-height:84px; font-family:monospace; font-size:12px;">' + utils.escapeHtml(exported) + '</textarea>' +
          '<div class="row-wrap" style="margin-top:6px;">' +
            '<button type="button" class="btn btn-xs btn-primary" data-macros-action="copy-json">Copiar JSON</button>' +
          '</div>' +
        '</div>' +
        '<div class="field-group" style="margin-bottom:0;">' +
          '<label class="field-label" for="macro-import-json">Importar JSON</label>' +
          '<textarea id="macro-import-json" placeholder="Cole aqui o JSON exportado de macros..." style="min-height:84px; font-family:monospace; font-size:12px;">' + utils.escapeHtml(uiState.importDraft) + '</textarea>' +
          '<div class="row-wrap" style="margin-top:6px;">' +
            '<button type="button" class="btn btn-xs btn-heal" data-macros-action="import-merge">Importar (Adicionar)</button>' +
            '<button type="button" class="btn btn-xs btn-danger" data-macros-action="import-replace">Importar (Substituir Tudo)</button>' +
          '</div>' +
        '</div>' +
      '</div>';
  }

  function render() {
    if (typeof document === 'undefined') return;
    var rootEl = document.getElementById('extra-modal-root');
    if (!rootEl) return;

    if (!uiState.isOpen) {
      if (rootEl.getAttribute('data-owner') === 'macros') {
        rootEl.innerHTML = '';
        rootEl.setAttribute('data-owner', '');
      }
      return;
    }

    rootEl.setAttribute('data-owner', 'macros');

    var chars = (stateMod && stateMod.data && Array.isArray(stateMod.data.characters))
      ? stateMod.data.characters
      : [];
    var activeChar = getSelectedCharacter();
    var vars = getCharacterVariables(activeChar);
    var macros = getMacros();

    var charOpts = '';
    var i;
    if (chars.length === 0) {
      charOpts = '<option value="">Sem personagem (valores base)</option>';
    } else {
      for (i = 0; i < chars.length; i++) {
        var ch = chars[i];
        var sel = activeChar && activeChar.id === ch.id ? ' selected' : '';
        charOpts += '<option value="' + utils.escapeHtml(ch.id) + '"' + sel + '>' +
          utils.escapeHtml(ch.name || 'Personagem') + ' (' + utils.escapeHtml(ch.className || 'Nv.' + utils.toInt(ch.level, 1)) + ', Nv. ' + utils.toInt(ch.level, 1) + ')' +
        '</option>';
      }
    }

    var varBadgesHtml = '' +
      '<span class="badge">@for ' + utils.escapeHtml(utils.formatMod(vars['for'])) + '</span>' +
      '<span class="badge">@des ' + utils.escapeHtml(utils.formatMod(vars.des)) + '</span>' +
      '<span class="badge">@con ' + utils.escapeHtml(utils.formatMod(vars.con)) + '</span>' +
      '<span class="badge">@int ' + utils.escapeHtml(utils.formatMod(vars['int'])) + '</span>' +
      '<span class="badge">@sab ' + utils.escapeHtml(utils.formatMod(vars.sab)) + '</span>' +
      '<span class="badge">@car ' + utils.escapeHtml(utils.formatMod(vars.car)) + '</span>' +
      '<span class="badge badge-gold">@prof ' + utils.escapeHtml(utils.formatMod(vars.prof)) + '</span>' +
      '<span class="badge">@lvl ' + vars.lvl + '</span>' +
      '<span class="badge badge-arcane">@satk ' + utils.escapeHtml(utils.formatMod(vars.satk)) + '</span>' +
      '<span class="badge badge-arcane">@dc ' + vars.dc + '</span>';

    // Coletar categorias únicas
    var catList = ['Todos'];
    var catSeen = { Todos: true };
    for (i = 0; i < macros.length; i++) {
      var catName = macros[i].category || 'Geral';
      if (!Object.prototype.hasOwnProperty.call(catSeen, catName)) {
        catSeen[catName] = true;
        catList.push(catName);
      }
    }
    if (!Object.prototype.hasOwnProperty.call(catSeen, uiState.categoryFilter)) {
      uiState.categoryFilter = 'Todos';
    }

    var catTabsHtml = '';
    for (i = 0; i < catList.length; i++) {
      var cLabel = catList[i];
      catTabsHtml += '<button type="button" class="btn btn-xs btn-ghost ' + (uiState.categoryFilter === cLabel ? 'is-active' : '') + '" data-macro-cat="' + utils.escapeHtml(cLabel) + '">' + utils.escapeHtml(cLabel) + '</button>';
    }

    var filtered = [];
    for (i = 0; i < macros.length; i++) {
      if (uiState.categoryFilter === 'Todos' || (macros[i].category || 'Geral') === uiState.categoryFilter) {
        filtered.push(macros[i]);
      }
    }

    var listHtml = '';
    if (filtered.length === 0) {
      listHtml = '<p class="muted" style="text-align:center; padding:18px 0;">Nenhum macro nesta categoria. Crie um novo macro ou restaure os presets 5.5e.</p>';
    } else {
      for (i = 0; i < filtered.length; i++) {
        var m = filtered[i];
        var previewInfo = validateResolvedPreview(m.formula, activeChar);
        var mode = normalizeMode(m.mode);
        var stepCount = parseMacroSteps(m.formula, activeChar).length;
        var multiBadge = stepCount > 1 ? '<span class="badge badge-arcane">' + stepCount + ' passos</span>' : '';

        listHtml += '' +
          '<div class="card" style="background-color:var(--bg-elevated); margin-bottom:8px;">' +
            '<div class="row-between" style="flex-wrap:wrap; margin-bottom:6px;">' +
              '<div>' +
                '<strong>' + utils.escapeHtml(m.name) + '</strong> ' +
                '<span class="badge badge-gold">' + utils.escapeHtml(m.category || 'Geral') + '</span> ' +
                multiBadge +
              '</div>' +
              '<div class="row-wrap">' +
                '<button type="button" class="btn btn-sm btn-primary" data-macro-run="' + utils.escapeHtml(m.id) + '">&#127922; Executar</button>' +
                '<button type="button" class="btn btn-xs btn-danger" data-macro-delete="' + utils.escapeHtml(m.id) + '" title="Excluir macro">&#128465;</button>' +
              '</div>' +
            '</div>' +
            '<div class="row-between" style="flex-wrap:wrap; margin-bottom:6px;">' +
              '<div style="font-size:13px;">' +
                '<span class="muted">Fórmula:</span> <code>' + utils.escapeHtml(m.formula) + '</code>' +
              '</div>' +
              '<div style="font-size:13px;">' +
                '<span class="muted">Resolvido:</span> ' +
                (previewInfo.valid
                  ? '<strong style="color:var(--accent-primary);">' + utils.escapeHtml(previewInfo.preview) + '</strong>'
                  : '<span class="badge badge-danger">' + utils.escapeHtml(previewInfo.error || 'Inválida') + '</span>') +
              '</div>' +
            '</div>' +
            '<div class="row-wrap">' +
              '<span class="muted" style="font-size:12px; margin-right:4px;">Modo:</span>' +
              '<button type="button" class="btn btn-xs btn-ghost ' + (mode === 'normal' ? 'is-active' : '') + '" data-macro-mode-id="' + utils.escapeHtml(m.id) + '" data-macro-mode="normal">Normal</button>' +
              '<button type="button" class="btn btn-xs btn-ghost ' + (mode === 'adv' ? 'is-active' : '') + '" data-macro-mode-id="' + utils.escapeHtml(m.id) + '" data-macro-mode="adv">Vant.</button>' +
              '<button type="button" class="btn btn-xs btn-ghost ' + (mode === 'dis' ? 'is-active' : '') + '" data-macro-mode-id="' + utils.escapeHtml(m.id) + '" data-macro-mode="dis">Desv.</button>' +
            '</div>' +
          '</div>';
      }
    }

    rootEl.innerHTML = '' +
      '<div class="modal-backdrop" id="extra-modal-backdrop">' +
        '<div class="modal-box modal-box-wide" role="dialog" aria-modal="true" aria-label="Macros de Rolagem 5.5e">' +
          '<div class="modal-header">' +
            '<div>' +
              '<h3 class="card-title">&#9889; Macros de Rolagem 5.5e</h3>' +
              '<span class="muted">Atalhos rápidos com variáveis dinâmicas da ficha e rolagens multi-passo</span>' +
            '</div>' +
            '<button type="button" class="btn btn-xs btn-ghost" data-macros-close="1">&#10005;</button>' +
          '</div>' +

          '<div class="card" style="background-color:var(--bg-elevated); margin-bottom:10px;">' +
            '<div class="field-group" style="margin-bottom:8px;">' +
              '<label class="field-label" for="macros-char-select">Personagem Ativo (para resolver @for, @prof, @satk...)</label>' +
              '<select id="macros-char-select">' + charOpts + '</select>' +
            '</div>' +
            '<div class="row-wrap">' + varBadgesHtml + '</div>' +
          '</div>' +

          '<div class="row-between" style="flex-wrap:wrap; margin-bottom:10px;">' +
            '<div class="row-wrap">' + catTabsHtml + '</div>' +
            '<div class="row-wrap">' +
              '<button type="button" class="btn btn-xs btn-primary" data-macros-action="toggle-create">+ Novo Macro</button>' +
              '<button type="button" class="btn btn-xs btn-ghost" data-macros-action="toggle-json">JSON</button>' +
              '<button type="button" class="btn btn-xs btn-ghost" data-macros-action="restore-starters">Padrões 5.5e</button>' +
            '</div>' +
          '</div>' +

          '<div class="compendium-results" style="max-height:56vh;">' +
            renderLastExecutionHtml() +
            renderCreateFormHtml(activeChar) +
            renderJsonPanelHtml() +
            listHtml +
          '</div>' +
        '</div>' +
      '</div>';
  }

  function bindEvents() {
    if (uiState.eventsBound || typeof document === 'undefined') return;
    var rootEl = document.getElementById('extra-modal-root');
    if (!rootEl) return;
    uiState.eventsBound = true;

    rootEl.addEventListener('click', function (ev) {
      if (rootEl.getAttribute('data-owner') !== 'macros') return;

      if (ev.target && ev.target.id === 'extra-modal-backdrop') {
        close();
        return;
      }

      var t = ev.target;
      while (t && t !== rootEl && t.tagName !== 'BUTTON') {
        t = t.parentNode;
      }
      if (!t || t.tagName !== 'BUTTON') return;

      if (t.getAttribute('data-macros-close')) {
        close();
        return;
      }

      var cat = t.getAttribute('data-macro-cat');
      if (cat) {
        uiState.categoryFilter = cat;
        render();
        return;
      }

      var runId = t.getAttribute('data-macro-run');
      if (runId) {
        var execRes = executeMacro(runId, getSelectedCharacter());
        if (execRes && execRes.errors && execRes.errors.length > 0 && execRes.results.length === 0) {
          utils.showToast(execRes.errors[0]);
        }
        render();
        return;
      }

      var delId = t.getAttribute('data-macro-delete');
      if (delId) {
        deleteMacro(delId);
        utils.showToast('Macro removido.');
        render();
        return;
      }

      var modeId = t.getAttribute('data-macro-mode-id');
      var modeVal = t.getAttribute('data-macro-mode');
      if (modeId && modeVal) {
        setMacroMode(modeId, modeVal);
        render();
        return;
      }

      var draftMode = t.getAttribute('data-macro-draft-mode');
      if (draftMode) {
        uiState.draftMode = normalizeMode(draftMode);
        render();
        return;
      }

      var insertToken = t.getAttribute('data-macro-insert');
      if (insertToken) {
        var inp = document.getElementById('macro-new-formula');
        var cur = inp ? String(inp.value || '') : String(uiState.draftFormula || '');
        var needsPlus = insertToken.charAt(0) === '@' && cur.length > 0 && !/[+;\s:-]$/.test(cur);
        var nextVal = cur + (needsPlus ? '+' : '') + insertToken;
        uiState.draftFormula = nextVal;
        if (inp) {
          inp.value = nextVal;
          inp.focus();
        }
        updateDraftPreviewDom();
        return;
      }

      var action = t.getAttribute('data-macros-action');
      if (action === 'toggle-create') {
        uiState.showCreateForm = !uiState.showCreateForm;
        if (uiState.showCreateForm) uiState.showJsonPanel = false;
        render();
      } else if (action === 'toggle-json') {
        uiState.showJsonPanel = !uiState.showJsonPanel;
        if (uiState.showJsonPanel) uiState.showCreateForm = false;
        render();
      } else if (action === 'clear-last') {
        uiState.lastExecution = null;
        render();
      } else if (action === 'restore-starters') {
        var added = resetStarterMacros();
        utils.showToast(added > 0 ? (added + ' macro(s) padrão restaurado(s)!') : 'Todos os macros padrão 5.5e já estão na lista.');
        render();
      } else if (action === 'copy-json') {
        utils.copyText(exportMacrosJson()).then(function (ok) {
          utils.showToast(ok ? 'JSON de macros copiado!' : 'Copie manualmente o JSON.');
        });
      } else if (action === 'import-merge' || action === 'import-replace') {
        var ta = document.getElementById('macro-import-json');
        var rawJson = ta ? ta.value : uiState.importDraft;
        var res = importMacrosJson(rawJson, action === 'import-replace');
        if (res.error) {
          utils.showToast(res.error);
          return;
        }
        uiState.importDraft = '';
        uiState.showJsonPanel = false;
        utils.showToast(res.count + ' macro(s) importado(s) com sucesso!');
        render();
      }
    });

    rootEl.addEventListener('change', function (ev) {
      if (rootEl.getAttribute('data-owner') !== 'macros') return;
      var target = ev.target;
      if (!target) return;

      if (target.id === 'macros-char-select') {
        uiState.selectedCharId = target.value || '';
        render();
      } else if (target.id === 'macro-new-category') {
        uiState.draftCategory = target.value || 'Geral';
      }
    });

    rootEl.addEventListener('input', function (ev) {
      if (rootEl.getAttribute('data-owner') !== 'macros') return;
      var target = ev.target;
      if (!target) return;

      if (target.id === 'macro-new-name') {
        uiState.draftName = target.value;
      } else if (target.id === 'macro-new-formula') {
        uiState.draftFormula = target.value;
        updateDraftPreviewDom();
      } else if (target.id === 'macro-import-json') {
        uiState.importDraft = target.value;
      }
    });

    rootEl.addEventListener('submit', function (ev) {
      if (rootEl.getAttribute('data-owner') !== 'macros') return;
      if (!ev.target || ev.target.id !== 'macro-create-form') return;
      ev.preventDefault();

      var nameEl = document.getElementById('macro-new-name');
      var formulaEl = document.getElementById('macro-new-formula');
      var catEl = document.getElementById('macro-new-category');

      var nameVal = nameEl ? String(nameEl.value || '').trim() : String(uiState.draftName || '').trim();
      var formulaVal = formulaEl ? String(formulaEl.value || '').trim() : String(uiState.draftFormula || '').trim();
      var catVal = catEl ? String(catEl.value || 'Geral').trim() : String(uiState.draftCategory || 'Geral').trim();

      if (!nameVal || !formulaVal) {
        utils.showToast('Preencha o nome e a fórmula do macro.');
        return;
      }

      var check = validateResolvedPreview(formulaVal, getSelectedCharacter());
      if (!check.valid) {
        utils.showToast('Fórmula inválida: ' + (check.error || 'verifique os dados.'));
        return;
      }

      var addRes = addMacro({
        name: nameVal,
        formula: formulaVal,
        mode: uiState.draftMode,
        category: catVal || 'Geral'
      });

      if (addRes.error) {
        utils.showToast(addRes.error);
        return;
      }

      uiState.draftName = '';
      uiState.draftFormula = '';
      uiState.draftMode = 'normal';
      uiState.showCreateForm = false;
      uiState.categoryFilter = 'Todos';
      utils.showToast('Macro "' + addRes.macro.name + '" criado!');
      render();
    });

    if (stateMod && typeof stateMod.on === 'function') {
      stateMod.on('change', function () {
        var el = document.getElementById('extra-modal-root');
        if (!uiState.isOpen || !el || el.getAttribute('data-owner') !== 'macros') return;
        var act = document.activeElement;
        if (act && el.contains(act) && (act.tagName === 'INPUT' || act.tagName === 'TEXTAREA' || act.tagName === 'SELECT')) {
          return;
        }
        render();
      });
    }
  }

  DND.uiMacros = {
    open: open,
    close: close,
    bindEvents: bindEvents,
    getMacros: getMacros,
    saveMacros: saveMacros,
    resolveMacroFormula: resolveMacroFormula,
    executeMacro: executeMacro,
    STARTER_MACROS: STARTER_MACROS,
    addMacro: addMacro,
    deleteMacro: deleteMacro,
    exportMacrosJson: exportMacrosJson,
    importMacrosJson: importMacrosJson
  };
})(typeof window !== 'undefined' ? window : global);
