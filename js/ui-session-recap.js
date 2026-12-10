/* ==========================================================================
   Resumo da Sessao, Estatisticas de Dados e Gerador de Cronica em Markdown
   Compativel com Safari 12.1 / iOS 12 e Node para testes
   ========================================================================== */
(function (root) {
  'use strict';

  var DND = root.DND = root.DND || {};

  var uiState = {
    isOpen: false,
    subTab: 'stats', // 'stats' | 'markdown'
    markdownDraft: '',
    draftDirty: false
  };

  var eventsBound = false;

  function getUtils() {
    if (DND.utils) return DND.utils;
    return {
      uid: function (prefix) {
        return (prefix || 'id') + '_' + Date.now().toString(36);
      },
      escapeHtml: function (str) {
        if (str === null || str === undefined) return '';
        return String(str)
          .replace(/&/g, '&amp;')
          .replace(/</g, '&lt;')
          .replace(/>/g, '&gt;')
          .replace(/"/g, '&quot;')
          .replace(/'/g, '&#39;');
      },
      toInt: function (val, fallback) {
        var n = parseInt(val, 10);
        return isNaN(n) ? (fallback !== undefined ? fallback : 0) : n;
      },
      copyText: function () {
        return Promise.resolve(false);
      },
      showToast: function () {}
    };
  }

  function getStateMod() {
    return DND.state || null;
  }

  function pad2(n) {
    var num = parseInt(n, 10);
    if (isNaN(num) || num < 0) num = 0;
    return num < 10 ? ('0' + num) : String(num);
  }

  function round1(val) {
    return Math.round(val * 10) / 10;
  }

  function sanitizeMdCell(str) {
    if (str === null || str === undefined) return '-';
    var s = String(str).replace(/\r?\n/g, ' ').replace(/\|/g, '/').trim();
    return s || '-';
  }

  function extractD20Values(roll) {
    var vals = [];
    if (!roll) return vals;

    if (Array.isArray(roll.rolls) && roll.rolls.length > 0) {
      for (var i = 0; i < roll.rolls.length; i++) {
        var g = roll.rolls[i];
        if (!g || g.sides !== 20) continue;
        var srcArr = (Array.isArray(g.kept) && g.kept.length > 0)
          ? g.kept
          : (Array.isArray(g.values) ? g.values : []);
        for (var j = 0; j < srcArr.length; j++) {
          var v = Number(srcArr[j]);
          if (!isNaN(v)) {
            vals.push(v);
          }
        }
      }
      if (vals.length > 0) return vals;
    }

    if (typeof roll.d20 === 'number' && !isNaN(roll.d20)) {
      vals.push(roll.d20);
      return vals;
    }

    var formulaNorm = String(roll.formula || '').replace(/\s+/g, '').toLowerCase();
    if (formulaNorm === '1d20' && typeof roll.total === 'number' && !isNaN(roll.total)) {
      vals.push(roll.total);
    }

    return vals;
  }

  function cloneRollerStat(entry) {
    if (!entry) return null;
    return {
      roller: entry.roller,
      count: entry.count,
      crits: entry.crits,
      fumbles: entry.fumbles,
      avgD20: entry.avgD20,
      bestTotal: entry.bestTotal
    };
  }

  function compareLuck(a, b) {
    var aHas = a.avgD20 !== null;
    var bHas = b.avgD20 !== null;
    if (aHas && bHas && a.avgD20 !== b.avgD20) {
      return a.avgD20 - b.avgD20;
    }
    if (aHas !== bHas) {
      return aHas ? 1 : -1;
    }
    if (a.crits !== b.crits) {
      return a.crits - b.crits;
    }
    if (a.fumbles !== b.fumbles) {
      return b.fumbles - a.fumbles;
    }
    if (a.bestTotal !== b.bestTotal) {
      return a.bestTotal - b.bestTotal;
    }
    return 0;
  }

  function computeDiceStats(diceLog, role) {
    var isDm = role === 'dm';
    var list = Array.isArray(diceLog) ? diceLog : [];

    var totalRolls = 0;
    var totalCrits = 0;
    var totalFumbles = 0;
    var d20SumAll = 0;
    var d20CountAll = 0;
    var highestRoll = null;

    var mapByRoller = {};
    var rollerOrder = [];

    for (var i = 0; i < list.length; i++) {
      var r = list[i];
      if (!r) continue;
      if (!isDm && r.secret) continue;

      var rollerName = String(r.roller || 'Mesa').trim() || 'Mesa';
      var totalNum = typeof r.total === 'number' && !isNaN(r.total)
        ? r.total
        : getUtils().toInt(r.total, 0);
      var isCrit = Boolean(r.isCrit);
      var isFumble = Boolean(r.isFumble);

      totalRolls += 1;
      if (isCrit) totalCrits += 1;
      if (isFumble) totalFumbles += 1;

      if (!highestRoll || totalNum > highestRoll.total) {
        highestRoll = {
          id: r.id || '',
          roller: rollerName,
          label: r.label || r.formula || '',
          formula: r.formula || '',
          total: totalNum,
          isCrit: isCrit,
          isFumble: isFumble
        };
      }

      if (!Object.prototype.hasOwnProperty.call(mapByRoller, rollerName)) {
        mapByRoller[rollerName] = {
          roller: rollerName,
          count: 0,
          crits: 0,
          fumbles: 0,
          d20Sum: 0,
          d20Count: 0,
          bestTotal: totalNum
        };
        rollerOrder.push(rollerName);
      }

      var bucket = mapByRoller[rollerName];
      bucket.count += 1;
      if (isCrit) bucket.crits += 1;
      if (isFumble) bucket.fumbles += 1;
      if (totalNum > bucket.bestTotal) {
        bucket.bestTotal = totalNum;
      }

      var d20Vals = extractD20Values(r);
      for (var d = 0; d < d20Vals.length; d++) {
        d20SumAll += d20Vals[d];
        d20CountAll += 1;
        bucket.d20Sum += d20Vals[d];
        bucket.d20Count += 1;
      }
    }

    var byRoller = [];
    for (var k = 0; k < rollerOrder.length; k++) {
      var b = mapByRoller[rollerOrder[k]];
      byRoller.push({
        roller: b.roller,
        count: b.count,
        crits: b.crits,
        fumbles: b.fumbles,
        avgD20: b.d20Count > 0 ? round1(b.d20Sum / b.d20Count) : null,
        bestTotal: b.bestTotal
      });
    }

    byRoller.sort(function (a, b) {
      if (b.count !== a.count) return b.count - a.count;
      if (b.crits !== a.crits) return b.crits - a.crits;
      return a.roller.localeCompare(b.roller);
    });

    var luckCandidates = [];
    for (var m = 0; m < byRoller.length; m++) {
      if (byRoller[m].avgD20 !== null) {
        luckCandidates.push(byRoller[m]);
      }
    }
    if (luckCandidates.length === 0) {
      luckCandidates = byRoller.slice();
    }

    var luckiestRoller = null;
    var unluckiestRoller = null;

    if (luckCandidates.length > 0) {
      var best = luckCandidates[0];
      var worst = luckCandidates[luckCandidates.length - 1];
      for (var p = 0; p < luckCandidates.length; p++) {
        var cand = luckCandidates[p];
        if (compareLuck(cand, best) > 0) {
          best = cand;
        }
        if (compareLuck(cand, worst) < 0) {
          worst = cand;
        }
      }
      luckiestRoller = cloneRollerStat(best);
      unluckiestRoller = cloneRollerStat(worst);
    }

    return {
      totalRolls: totalRolls,
      totalCrits: totalCrits,
      totalFumbles: totalFumbles,
      avgD20: d20CountAll > 0 ? round1(d20SumAll / d20CountAll) : null,
      highestRoll: highestRoll,
      byRoller: byRoller,
      luckiestRoller: luckiestRoller,
      unluckiestRoller: unluckiestRoller
    };
  }

  function formatCoinsSummary(coins) {
    if (!coins) return '';
    var defs = [
      { key: 'pl', label: 'PL' },
      { key: 'po', label: 'PO' },
      { key: 'pe', label: 'PE' },
      { key: 'pp', label: 'PP' },
      { key: 'pc', label: 'PC' }
    ];
    var parts = [];
    for (var i = 0; i < defs.length; i++) {
      var amt = getUtils().toInt(coins[defs[i].key], 0);
      if (amt > 0) {
        parts.push(amt + ' ' + defs[i].label);
      }
    }
    return parts.join(', ');
  }

  function formatClockBar(filled, segments) {
    var segs = Math.max(1, getUtils().toInt(segments, 6));
    var fill = Math.max(0, Math.min(segs, getUtils().toInt(filled, 0)));
    var bar = '';
    for (var i = 0; i < segs; i++) {
      bar += i < fill ? '\u25cf' : '\u25cb';
    }
    return '[' + bar + ']';
  }

  function buildSessionMarkdown(stateData, role) {
    var data = stateData || {};
    var isDm = role === 'dm';
    var lines = [];

    // 1. Cabecalho com Tempo de Mundo
    var wt = data.worldTime || {};
    var day = Math.max(1, getUtils().toInt(wt.day, 1));
    var hourStr = pad2(wt.hour !== undefined ? wt.hour : 9);
    var minStr = pad2(wt.minute !== undefined ? wt.minute : 0);
    var weather = wt.weather || 'C\u00e9u limpo';
    var location = wt.location || 'Local n\u00e3o informado';
    var moonPhase = wt.moonPhase || 'Crescente';

    lines.push('# Cr\u00f4nica da Sess\u00e3o \u2014 Grim\u00f3rio da Mesa');
    lines.push('');
    lines.push('**Tempo de Mundo:** Dia ' + day + ' \u2022 ' + hourStr + ':' + minStr);
    lines.push('**Local:** ' + location + ' | **Clima:** ' + weather + ' | **Lua:** ' + moonPhase);
    lines.push('');

    // 2. Tabela do Grupo
    lines.push('## Grupo de Aventureiros');
    lines.push('');
    var chars = Array.isArray(data.characters) ? data.characters : [];
    if (chars.length === 0) {
      lines.push('_Nenhum personagem registrado._');
    } else {
      lines.push('| Personagem | Classe | N\u00edvel | PV | XP |');
      lines.push('| --- | --- | --- | --- | --- |');
      for (var c = 0; c < chars.length; c++) {
        var ch = chars[c];
        if (!ch) continue;
        var hp = getUtils().toInt(ch.hp, 0);
        var hpMax = getUtils().toInt(ch.hpMax, 0);
        var hpTemp = getUtils().toInt(ch.hpTemp, 0);
        var hpText = hp + '/' + hpMax + (hpTemp > 0 ? (' (+' + hpTemp + ')') : '');
        var xpText = String(Math.max(0, getUtils().toInt(ch.xp, 0)));
        var lvlText = String(Math.max(1, getUtils().toInt(ch.level, 1)));
        lines.push(
          '| ' + sanitizeMdCell(ch.name || 'Personagem') +
          ' | ' + sanitizeMdCell(ch.className || '-') +
          ' | ' + lvlText +
          ' | ' + hpText +
          ' | ' + xpText + ' |'
        );
      }
    }
    lines.push('');

    // 3. Relogios de Progresso Ativos (PRIVACY: se role !== 'dm', omitir visibleToPlayers === false)
    lines.push('## Rel\u00f3gios de Progresso');
    lines.push('');
    var clocks = Array.isArray(data.clocks) ? data.clocks : [];
    var visibleClocks = [];
    for (var cl = 0; cl < clocks.length; cl++) {
      var clk = clocks[cl];
      if (!clk) continue;
      if (!isDm && clk.visibleToPlayers === false) continue;
      visibleClocks.push(clk);
    }
    if (visibleClocks.length === 0) {
      lines.push('_Nenhum rel\u00f3gio de progresso ativo._');
    } else {
      for (var vc = 0; vc < visibleClocks.length; vc++) {
        var itemClk = visibleClocks[vc];
        var segs = Math.max(2, getUtils().toInt(itemClk.segments, 6));
        var filled = Math.max(0, Math.min(segs, getUtils().toInt(itemClk.filled, 0)));
        var kindLabel = itemClk.kind === 'opportunity' ? 'Oportunidade' : 'Amea\u00e7a';
        var dmTag = (isDm && itemClk.visibleToPlayers === false) ? ' _(S\u00f3 DM)_' : '';
        var clkLine = '- **' + (itemClk.title || 'Rel\u00f3gio') + '**' + dmTag + ': ' +
          filled + '/' + segs + ' ' + formatClockBar(filled, segs) + ' (' + kindLabel + ')';
        if (isDm && itemClk.notes) {
          clkLine += ' \u2014 ' + String(itemClk.notes).replace(/\r?\n/g, ' ').trim();
        }
        lines.push(clkLine);
      }
    }
    lines.push('');

    // 4. Entradas Recentes do Diario (ate 10)
    lines.push('## Di\u00e1rio da Mesa (Recentes)');
    lines.push('');
    var journal = Array.isArray(data.journal) ? data.journal : [];
    var recentJournal = journal.slice(0, 10);
    if (recentJournal.length === 0) {
      lines.push('_Nenhuma anota\u00e7\u00e3o registrada no di\u00e1rio._');
    } else {
      for (var j = 0; j < recentJournal.length; j++) {
        var entry = recentJournal[j];
        if (!entry) continue;
        var cat = entry.category || entry.tag || 'Anota\u00e7\u00e3o';
        var title = entry.title || 'Sem t\u00edtulo';
        var statusTag = entry.done ? ' [Conclu\u00edda]' : '';
        var author = entry.author ? (' _(' + entry.author + ')_') : '';
        var body = String(entry.text || entry.content || '').replace(/\r?\n/g, ' ').trim();
        lines.push('- **[' + cat + '] ' + title + '**' + statusTag + author + (body ? (': ' + body) : ''));
      }
    }
    lines.push('');

    // 5. Resumo de Baus de Tesouro (PRIVACY: se role !== 'dm', omitir baus nao revelados)
    lines.push('## Tesouros e Saques');
    lines.push('');
    var chests = Array.isArray(data.lootChests) ? data.lootChests : [];
    var visibleChests = [];
    for (var chIdx = 0; chIdx < chests.length; chIdx++) {
      var chest = chests[chIdx];
      if (!chest) continue;
      if (!isDm && chest.revealed !== true) continue;
      visibleChests.push(chest);
    }
    if (visibleChests.length === 0) {
      lines.push('_Nenhum ba\u00fa revelado nesta sess\u00e3o._');
    } else {
      for (var bIdx = 0; bIdx < visibleChests.length; bIdx++) {
        var bObj = visibleChests[bIdx];
        var chestName = bObj.name || bObj.title || 'Ba\u00fa de Tesouro';
        var chestTag = (isDm && bObj.revealed !== true) ? ' _(Oculto \u2014 DM)_' : '';
        var coinsStr = formatCoinsSummary(bObj.coins);
        var chestItems = Array.isArray(bObj.items) ? bObj.items : [];
        var itemParts = [];
        for (var itIdx = 0; itIdx < chestItems.length; itIdx++) {
          var it = chestItems[itIdx];
          if (!it) continue;
          var qty = Math.max(0, getUtils().toInt(it.qty, 1));
          var claimed = it.claimedBy ? (' [com ' + it.claimedBy + ']') : '';
          itemParts.push(qty + 'x ' + (it.name || 'Item') + claimed);
        }
        var details = [];
        if (coinsStr) details.push('Moedas: ' + coinsStr);
        if (itemParts.length > 0) details.push('Itens: ' + itemParts.join(', '));
        lines.push('- **' + chestName + '**' + chestTag + (details.length > 0 ? (' \u2014 ' + details.join(' | ')) : ' \u2014 Vazio'));
      }
    }
    lines.push('');

    // 6. Destaques de Estatisticas de Dados (via computeDiceStats com privacidade por papel)
    lines.push('## Estat\u00edsticas de Dados');
    lines.push('');
    var stats = computeDiceStats(data.diceLog, role);
    if (stats.totalRolls === 0) {
      lines.push('_Nenhuma rolagem registrada._');
    } else {
      lines.push('- **Total de Rolagens:** ' + stats.totalRolls);
      lines.push('- **Cr\u00edticos (Nat 20):** ' + stats.totalCrits + ' | **Falhas Cr\u00edticas (Nat 1):** ' + stats.totalFumbles);
      lines.push('- **M\u00e9dia no d20:** ' + (stats.avgD20 !== null ? String(stats.avgD20) : '\u2014'));
      if (stats.highestRoll) {
        lines.push(
          '- **Maior Rolagem:** ' + stats.highestRoll.total +
          ' (' + stats.highestRoll.roller +
          (stats.highestRoll.label ? (' \u2014 ' + stats.highestRoll.label) : '') + ')'
        );
      }
      if (stats.luckiestRoller) {
        lines.push(
          '- **Mais Sortudo(a):** ' + stats.luckiestRoller.roller +
          ' (M\u00e9dia d20: ' + (stats.luckiestRoller.avgD20 !== null ? stats.luckiestRoller.avgD20 : '\u2014') +
          ', Cr\u00edticos: ' + stats.luckiestRoller.crits + ')'
        );
      }
      if (stats.unluckiestRoller && stats.byRoller.length > 1) {
        lines.push(
          '- **Mais Azarado(a):** ' + stats.unluckiestRoller.roller +
          ' (M\u00e9dia d20: ' + (stats.unluckiestRoller.avgD20 !== null ? stats.unluckiestRoller.avgD20 : '\u2014') +
          ', Falhas 1: ' + stats.unluckiestRoller.fumbles + ')'
        );
      }
      if (stats.byRoller.length > 0) {
        lines.push('');
        lines.push('| Jogador | Rolagens | M\u00e9dia d20 | Nat 20 | Nat 1 | Maior Total |');
        lines.push('| --- | --- | --- | --- | --- | --- |');
        for (var rIdx = 0; rIdx < stats.byRoller.length; rIdx++) {
          var rb = stats.byRoller[rIdx];
          lines.push(
            '| ' + sanitizeMdCell(rb.roller) +
            ' | ' + rb.count +
            ' | ' + (rb.avgD20 !== null ? rb.avgD20 : '\u2014') +
            ' | ' + rb.crits +
            ' | ' + rb.fumbles +
            ' | ' + rb.bestTotal + ' |'
          );
        }
      }
    }

    return lines.join('\n');
  }

  function getCurrentRole() {
    var st = getStateMod();
    return (st && st.data && st.data.settings && st.data.settings.role) || 'player';
  }

  function getCurrentStateData() {
    var st = getStateMod();
    return (st && st.data) ? st.data : {};
  }

  function renderStatsTabHtml(data, role) {
    var utils = getUtils();
    var isDm = role === 'dm';
    var stats = computeDiceStats(data.diceLog, role);

    var avgLabel = stats.avgD20 !== null ? String(stats.avgD20) : '\u2014';
    var highLabel = stats.highestRoll
      ? (stats.highestRoll.total + ' (' + utils.escapeHtml(stats.highestRoll.roller) + ')')
      : '\u2014';

    var html = '' +
      '<div class="grid-3" style="margin-bottom:12px;">' +
        '<div class="card" style="background-color:var(--bg-elevated); margin-bottom:0; text-align:center;">' +
          '<div class="field-label">Total de Rolagens</div>' +
          '<div style="font-size:24px; font-weight:800; font-family:Georgia, serif;">' + stats.totalRolls + '</div>' +
        '</div>' +
        '<div class="card" style="background-color:var(--bg-elevated); margin-bottom:0; text-align:center;">' +
          '<div class="field-label">Cr\u00edticos / Falhas</div>' +
          '<div class="row-wrap" style="justify-content:center; margin-top:4px;">' +
            '<span class="badge badge-heal">Nat 20: ' + stats.totalCrits + '</span>' +
            '<span class="badge badge-danger">Nat 1: ' + stats.totalFumbles + '</span>' +
          '</div>' +
        '</div>' +
        '<div class="card" style="background-color:var(--bg-elevated); margin-bottom:0; text-align:center;">' +
          '<div class="field-label">M\u00e9dia d20 / Recorde</div>' +
          '<div class="row-wrap" style="justify-content:center; margin-top:4px;">' +
            '<span class="badge badge-gold">M\u00e9dia: ' + utils.escapeHtml(avgLabel) + '</span>' +
            '<span class="badge">Maior: ' + highLabel + '</span>' +
          '</div>' +
        '</div>' +
      '</div>';

    if (stats.totalRolls === 0) {
      html += '' +
        '<div class="card" style="background-color:var(--bg-elevated); margin-bottom:0; text-align:center; padding:20px 12px;">' +
          '<p style="margin-bottom:4px;"><strong>Nenhuma rolagem registrada ainda</strong></p>' +
          '<p class="muted" style="margin-bottom:0;">Role dados na gaveta ou nas fichas para ver m\u00e9dias, cr\u00edticos e pr\u00eamios de sorte da mesa.</p>' +
        '</div>';
      return html;
    }

    // Premios de Sorte / Azar
    var luckyHtml = stats.luckiestRoller
      ? ('<strong>' + utils.escapeHtml(stats.luckiestRoller.roller) + '</strong>' +
         '<div class="muted" style="margin-top:2px;">M\u00e9dia d20: ' +
         (stats.luckiestRoller.avgD20 !== null ? stats.luckiestRoller.avgD20 : '\u2014') +
         ' &bull; Cr\u00edticos: ' + stats.luckiestRoller.crits +
         ' &bull; Maior: ' + stats.luckiestRoller.bestTotal + '</div>')
      : '<span class="muted">\u2014</span>';

    var showUnlucky = stats.unluckiestRoller && (stats.byRoller.length > 1 || stats.unluckiestRoller.fumbles > 0);
    var unluckyHtml = showUnlucky
      ? ('<strong>' + utils.escapeHtml(stats.unluckiestRoller.roller) + '</strong>' +
         '<div class="muted" style="margin-top:2px;">M\u00e9dia d20: ' +
         (stats.unluckiestRoller.avgD20 !== null ? stats.unluckiestRoller.avgD20 : '\u2014') +
         ' &bull; Falhas 1: ' + stats.unluckiestRoller.fumbles +
         ' &bull; Rolagens: ' + stats.unluckiestRoller.count + '</div>')
      : '<span class="muted">Sem desempate ainda</span>';

    html += '' +
      '<div class="grid-2" style="margin-bottom:12px;">' +
        '<div class="card" style="background-color:var(--bg-elevated); margin-bottom:0; border-color:var(--accent-heal);">' +
          '<div class="field-label" style="color:var(--accent-heal);">&#127808; Mais Sortudo(a) da Sess\u00e3o</div>' +
          luckyHtml +
        '</div>' +
        '<div class="card" style="background-color:var(--bg-elevated); margin-bottom:0; border-color:var(--accent-danger);">' +
          '<div class="field-label" style="color:var(--accent-danger);">&#128128; Mais Azarado(a) da Sess\u00e3o</div>' +
          unluckyHtml +
        '</div>' +
      '</div>';

    // Tabela por Jogador
    html += '' +
      '<div class="card" style="background-color:var(--bg-elevated); margin-bottom:0;">' +
        '<div class="row-between" style="margin-bottom:8px;">' +
          '<div class="field-label" style="margin-bottom:0;">Desempenho por Jogador</div>' +
          '<span class="muted" style="font-size:12px;">' + (isDm ? 'Inclui rolagens secretas do DM' : 'Apenas rolagens p\u00fablicas') + '</span>' +
        '</div>' +
        '<div style="overflow-x:auto; -webkit-overflow-scrolling:touch;">' +
          '<table style="width:100%; border-collapse:collapse; font-size:13px;">' +
            '<thead>' +
              '<tr style="border-bottom:1px solid var(--border-color); text-align:left;">' +
                '<th style="padding:6px 8px;">Jogador</th>' +
                '<th style="padding:6px 8px; text-align:center;">Rolagens</th>' +
                '<th style="padding:6px 8px; text-align:center;">M\u00e9dia d20</th>' +
                '<th style="padding:6px 8px; text-align:center;">Nat 20</th>' +
                '<th style="padding:6px 8px; text-align:center;">Nat 1</th>' +
                '<th style="padding:6px 8px; text-align:center;">Maior</th>' +
              '</tr>' +
            '</thead>' +
            '<tbody>';

    for (var i = 0; i < stats.byRoller.length; i++) {
      var rb = stats.byRoller[i];
      html += '' +
        '<tr style="border-bottom:1px solid var(--border-color);">' +
          '<td style="padding:6px 8px;"><strong>' + utils.escapeHtml(rb.roller) + '</strong></td>' +
          '<td style="padding:6px 8px; text-align:center;">' + rb.count + '</td>' +
          '<td style="padding:6px 8px; text-align:center;">' + (rb.avgD20 !== null ? rb.avgD20 : '\u2014') + '</td>' +
          '<td style="padding:6px 8px; text-align:center;">' + (rb.crits > 0 ? ('<span class="badge badge-heal">' + rb.crits + '</span>') : '0') + '</td>' +
          '<td style="padding:6px 8px; text-align:center;">' + (rb.fumbles > 0 ? ('<span class="badge badge-danger">' + rb.fumbles + '</span>') : '0') + '</td>' +
          '<td style="padding:6px 8px; text-align:center;"><strong>' + rb.bestTotal + '</strong></td>' +
        '</tr>';
    }

    html += '' +
            '</tbody>' +
          '</table>' +
        '</div>' +
      '</div>';

    return html;
  }

  function renderMarkdownTabHtml(data, role) {
    var utils = getUtils();
    var isDm = role === 'dm';
    if (!uiState.draftDirty) {
      uiState.markdownDraft = buildSessionMarkdown(data, role);
    }

    return '' +
      '<div class="row-between" style="flex-wrap:wrap; margin-bottom:8px;">' +
        '<span class="muted">' +
          (isDm
            ? 'Pr\u00e9via edit\u00e1vel da cr\u00f4nica (Modo Mestre)'
            : 'Pr\u00e9via edit\u00e1vel da cr\u00f4nica (Modo Jogador \u2014 sem segredos do DM)') +
        '</span>' +
        '<button type="button" class="btn btn-xs btn-ghost" data-recap-action="regenerate">&#128260; Regenerar</button>' +
      '</div>' +
      '<textarea id="recap-markdown-textarea" style="min-height:280px; font-family:monospace; font-size:13px; line-height:1.45; margin-bottom:10px;">' +
        utils.escapeHtml(uiState.markdownDraft) +
      '</textarea>' +
      '<div class="row-wrap">' +
        '<button type="button" class="btn btn-sm btn-primary" data-recap-action="copy">&#128203; Copiar Markdown</button>' +
        '<button type="button" class="btn btn-sm btn-ghost" data-recap-action="download">&#128229; Baixar .md</button>' +
        '<button type="button" class="btn btn-sm btn-heal" data-recap-action="save-journal">&#128216; Salvar no Di\u00e1rio</button>' +
      '</div>';
  }

  function render() {
    if (typeof document === 'undefined') return;
    var rootEl = document.getElementById('extra-modal-root');
    if (!rootEl) return;

    if (!uiState.isOpen) {
      if (rootEl.getAttribute('data-owner') === 'recap') {
        rootEl.innerHTML = '';
        rootEl.setAttribute('data-owner', '');
      }
      return;
    }

    var role = getCurrentRole();
    var data = getCurrentStateData();
    var isDm = role === 'dm';

    var bodyHtml = uiState.subTab === 'markdown'
      ? renderMarkdownTabHtml(data, role)
      : renderStatsTabHtml(data, role);

    rootEl.setAttribute('data-owner', 'recap');
    rootEl.innerHTML = '' +
      '<div class="modal-backdrop" id="extra-modal-backdrop">' +
        '<div class="modal-box modal-box-wide" role="dialog" aria-modal="true" aria-label="Resumo da Sess\u00e3o e Estat\u00edsticas">' +
          '<div class="modal-header">' +
            '<div>' +
              '<h3 class="card-title">&#128220; Resumo da Sess\u00e3o &amp; Estat\u00edsticas</h3>' +
              '<span class="muted">An\u00e1lise de dados e cr\u00f4nica em Markdown</span>' +
            '</div>' +
            '<div class="row-wrap">' +
              '<span class="badge ' + (isDm ? 'badge-gold' : '') + '">' + (isDm ? 'DM' : 'Jogador') + '</span>' +
              '<button type="button" class="btn btn-xs btn-ghost" data-recap-close="1" aria-label="Fechar">&#10005;</button>' +
            '</div>' +
          '</div>' +
          '<div class="subtabs" style="margin-bottom:10px;">' +
            '<button type="button" class="btn btn-sm ' + (uiState.subTab === 'stats' ? 'btn-primary' : 'btn-ghost') + '" data-recap-tab="stats">&#128202; Estat\u00edsticas de Dados</button>' +
            '<button type="button" class="btn btn-sm ' + (uiState.subTab === 'markdown' ? 'btn-primary' : 'btn-ghost') + '" data-recap-tab="markdown">&#128220; Cr\u00f4nica em Markdown</button>' +
          '</div>' +
          '<div class="compendium-results">' + bodyHtml + '</div>' +
        '</div>' +
      '</div>';
  }

  function getActiveMarkdownText() {
    if (typeof document !== 'undefined') {
      var ta = document.getElementById('recap-markdown-textarea');
      if (ta && typeof ta.value === 'string') {
        uiState.markdownDraft = ta.value;
        return ta.value;
      }
    }
    if (uiState.markdownDraft) return uiState.markdownDraft;
    return buildSessionMarkdown(getCurrentStateData(), getCurrentRole());
  }

  function handleCopyMarkdown() {
    var utils = getUtils();
    var text = getActiveMarkdownText();
    var res = utils.copyText(text);
    if (res && typeof res.then === 'function') {
      res.then(function (ok) {
        utils.showToast(ok ? 'Cr\u00f4nica copiada em Markdown!' : 'N\u00e3o foi poss\u00edvel copiar automaticamente.');
      });
    } else {
      utils.showToast('Cr\u00f4nica copiada em Markdown!');
    }
  }

  function handleDownloadMarkdown() {
    var utils = getUtils();
    var text = getActiveMarkdownText();
    var data = getCurrentStateData();
    var day = data.worldTime ? Math.max(1, utils.toInt(data.worldTime.day, 1)) : 1;
    var filename = 'cronica-sessao-dia-' + day + '.md';

    if (typeof document === 'undefined' || typeof Blob === 'undefined' || typeof URL === 'undefined' || !URL.createObjectURL) {
      utils.showToast('Download de arquivo n\u00e3o suportado neste navegador.');
      return;
    }

    try {
      var blob = new Blob([text], { type: 'text/markdown;charset=utf-8' });
      var url = URL.createObjectURL(blob);
      var a = document.createElement('a');
      a.href = url;
      a.download = filename;
      a.style.display = 'none';
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      setTimeout(function () {
        if (URL.revokeObjectURL) {
          URL.revokeObjectURL(url);
        }
      }, 1500);
      utils.showToast('Arquivo ' + filename + ' baixado!');
    } catch (e) {
      utils.showToast('Erro ao baixar arquivo .md.');
    }
  }

  function handleSaveToJournal() {
    var utils = getUtils();
    var st = getStateMod();
    if (!st || !st.data) return;

    var text = String(getActiveMarkdownText() || '').trim();
    if (!text) {
      utils.showToast('A cr\u00f4nica est\u00e1 vazia.');
      return;
    }

    if (!Array.isArray(st.data.journal)) {
      st.data.journal = [];
    }

    var role = getCurrentRole();
    var isDm = role === 'dm';
    var day = st.data.worldTime ? Math.max(1, utils.toInt(st.data.worldTime.day, 1)) : 1;
    var author = (st.data.settings && st.data.settings.displayName) || (isDm ? 'Mestre' : 'Jogador');
    var entryPayload = {
      category: 'Resumo',
      title: 'Cr\u00f4nica da Sess\u00e3o \u2014 Dia ' + day,
      text: text,
      author: author
    };
    var entry = typeof st.createDefaultJournalEntry === 'function'
      ? st.createDefaultJournalEntry(entryPayload)
      : {
          id: utils.uid('jrn'),
          ts: Date.now(),
          author: entryPayload.author,
          category: entryPayload.category,
          title: entryPayload.title,
          text: entryPayload.text,
          done: false
        };

    st.data.journal.unshift(entry);
    if (typeof st.save === 'function') {
      st.save();
    }
    if (DND.sync && typeof DND.sync.publishJournalSync === 'function') {
      DND.sync.publishJournalSync();
    }
    if (typeof st.emit === 'function') {
      st.emit('journal_change', { source: 'recap', entryId: entry.id });
    }
    utils.showToast('Cr\u00f4nica salva no Di\u00e1rio da Mesa!');
  }

  function open(initialTab) {
    uiState.isOpen = true;
    uiState.subTab = initialTab === 'markdown' ? 'markdown' : 'stats';
    uiState.draftDirty = false;
    uiState.markdownDraft = buildSessionMarkdown(getCurrentStateData(), getCurrentRole());
    render();
  }

  function close() {
    uiState.isOpen = false;
    if (typeof document === 'undefined') return;
    var rootEl = document.getElementById('extra-modal-root');
    if (!rootEl) return;
    if (rootEl.getAttribute('data-owner') === 'recap') {
      rootEl.innerHTML = '';
      rootEl.setAttribute('data-owner', '');
    }
  }

  function bindEvents() {
    if (eventsBound || typeof document === 'undefined') return;
    eventsBound = true;

    var rootEl = document.getElementById('extra-modal-root');
    if (rootEl) {
      rootEl.addEventListener('click', function (ev) {
        if (rootEl.getAttribute('data-owner') !== 'recap') return;

        if (ev.target && ev.target.id === 'extra-modal-backdrop') {
          close();
          return;
        }

        var t = ev.target;
        while (
          t &&
          t !== rootEl &&
          !(t.getAttribute && (
            t.getAttribute('data-recap-close') !== null ||
            t.getAttribute('data-recap-tab') !== null ||
            t.getAttribute('data-recap-action') !== null
          ))
        ) {
          t = t.parentNode;
        }
        if (!t || t === rootEl || !t.getAttribute) return;

        if (t.getAttribute('data-recap-close')) {
          close();
          return;
        }

        var tab = t.getAttribute('data-recap-tab');
        if (tab) {
          uiState.subTab = tab === 'markdown' ? 'markdown' : 'stats';
          render();
          return;
        }

        var action = t.getAttribute('data-recap-action');
        if (action === 'regenerate') {
          uiState.draftDirty = false;
          uiState.markdownDraft = buildSessionMarkdown(getCurrentStateData(), getCurrentRole());
          render();
          getUtils().showToast('Cr\u00f4nica atualizada com o estado atual!');
        } else if (action === 'copy') {
          handleCopyMarkdown();
        } else if (action === 'download') {
          handleDownloadMarkdown();
        } else if (action === 'save-journal') {
          handleSaveToJournal();
        }
      });

      rootEl.addEventListener('input', function (ev) {
        if (rootEl.getAttribute('data-owner') !== 'recap') return;
        if (ev.target && ev.target.id === 'recap-markdown-textarea') {
          uiState.markdownDraft = ev.target.value;
          uiState.draftDirty = true;
        }
      });
    }

    document.addEventListener('keydown', function (ev) {
      if (!ev || !uiState.isOpen) return;
      var key = ev.key || '';
      var code = ev.keyCode || 0;
      if (key === 'Escape' || key === 'Esc' || code === 27) {
        var modalRoot = document.getElementById('extra-modal-root');
        if (modalRoot && modalRoot.getAttribute('data-owner') === 'recap') {
          close();
        }
      }
    });

    var st = getStateMod();
    if (st && typeof st.on === 'function') {
      st.on('dice', function () {
        if (typeof document === 'undefined') return;
        var el = document.getElementById('extra-modal-root');
        if (uiState.isOpen && uiState.subTab === 'stats' && el && el.getAttribute('data-owner') === 'recap') {
          render();
        }
      });
      st.on('change', function () {
        if (typeof document === 'undefined') return;
        var el = document.getElementById('extra-modal-root');
        if (uiState.isOpen && uiState.subTab === 'stats' && el && el.getAttribute('data-owner') === 'recap') {
          render();
        }
      });
    }
  }

  DND.uiSessionRecap = {
    open: open,
    close: close,
    bindEvents: bindEvents,
    computeDiceStats: computeDiceStats,
    buildSessionMarkdown: buildSessionMarkdown
  };
})(typeof window !== 'undefined' ? window : global);
