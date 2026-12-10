/* ==========================================================================
   Motor de Rolagem de Dados (suporta 1d20+5, 2d6+3, 4d6kh3, adv/dis, etc.)
   ========================================================================== */
(function (root) {
  'use strict';

  var DND = root.DND = root.DND || {};
  var utils = DND.utils;

  function rollDie(sides) {
    return Math.floor(Math.random() * sides) + 1;
  }

  /**
   * Analisa e executa uma fórmula de dados como "1d20+5", "2d6+1d4+2", "4d6kh3".
   * Retorna objeto estruturado ou { error: '...' }.
   */
  function rollFormula(formulaInput, options) {
    var opts = options || {};
    var raw = String(formulaInput || '').replace(/\s+/g, '').toLowerCase();
    if (!raw) {
      return { error: 'Fórmula vazia.' };
    }

    var mode = opts.mode || 'normal'; // 'normal' | 'adv' | 'dis'
    if (raw.charAt(0) !== '+' && raw.charAt(0) !== '-') {
      raw = '+' + raw;
    }

    var tokenRe = /([+-])((\d*)d(\d+)(kh\d+|kl\d+)?|(\d+))/g;
    var match;
    var consumed = 0;
    var tokenCount = 0;
    var total = 0;
    var rolls = [];
    var d20KeptValues = [];
    var isCrit = false;
    var isFumble = false;

    while ((match = tokenRe.exec(raw)) !== null) {
      if (match.index !== consumed) {
        return { error: 'Fórmula inválida: ' + formulaInput };
      }
      consumed += match[0].length;
      tokenCount += 1;
      var sign = match[1] === '-' ? -1 : 1;

      if (match[6] !== undefined) {
        // Número fixo
        total += sign * parseInt(match[6], 10);
      } else {
        // Expressão NdS[khK|klK]
        var count = match[3] ? parseInt(match[3], 10) : 1;
        var sides = parseInt(match[4], 10);
        var keepRule = match[5] || '';

        if (count < 1 || count > 100 || sides < 2 || sides > 1000) {
          return { error: 'Quantidade ou lados fora do limite (1-100d2-1000).' };
        }

        // Vantagem/Desvantagem se for 1d20 único sem kh/kl
        if ((mode === 'adv' || mode === 'dis') && count === 1 && sides === 20 && !keepRule && sign === 1) {
          var r1 = rollDie(20);
          var r2 = rollDie(20);
          var chosen = mode === 'adv' ? Math.max(r1, r2) : Math.min(r1, r2);
          total += chosen;
          rolls.push({
            expr: '1d20(' + (mode === 'adv' ? 'Vant' : 'Desv') + ')',
            sides: 20,
            sign: 1,
            values: [r1, r2],
            kept: [chosen]
          });
          d20KeptValues.push(chosen);
          continue;
        }

        var vals = [];
        for (var i = 0; i < count; i++) {
          vals.push(rollDie(sides));
        }

        var kept = vals.slice();
        if (keepRule) {
          var keepKind = keepRule.slice(0, 2); // 'kh' | 'kl'
          var keepCount = parseInt(keepRule.slice(2), 10);
          if (keepCount < 1) keepCount = 1;
          if (keepCount > vals.length) keepCount = vals.length;
          var sorted = vals.slice().sort(function (a, b) {
            return keepKind === 'kh' ? b - a : a - b;
          });
          kept = sorted.slice(0, keepCount);
        }

        var sum = 0;
        for (var k = 0; k < kept.length; k++) {
          sum += kept[k];
        }
        total += sign * sum;

        rolls.push({
          expr: count + 'd' + sides + keepRule,
          sides: sides,
          sign: sign,
          values: vals,
          kept: kept
        });

        if (kept.length === 1 && sides === 20 && sign === 1) {
          d20KeptValues.push(kept[0]);
        }
      }
    }

    if (consumed !== raw.length || tokenCount === 0 || (rolls.length === 0 && !/^([+-]\d+)+$/.test(raw))) {
      return { error: 'Fórmula inválida: ' + formulaInput };
    }

    if (d20KeptValues.length === 1) {
      isCrit = d20KeptValues[0] === 20;
      isFumble = d20KeptValues[0] === 1;
    }

    var cleanFormula = raw.charAt(0) === '+' ? raw.slice(1) : raw;
    return {
      id: utils.uid('roll'),
      ts: Date.now(),
      roller: opts.roller || 'Mesa',
      label: opts.label || cleanFormula,
      formula: cleanFormula,
      mode: mode,
      rolls: rolls,
      total: total,
      isCrit: isCrit,
      isFumble: isFumble,
      secret: Boolean(opts.secret)
    };
  }

  DND.dice = {
    rollFormula: rollFormula
  };
})(typeof window !== 'undefined' ? window : global);
