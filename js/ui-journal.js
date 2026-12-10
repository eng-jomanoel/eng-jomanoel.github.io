/* ==========================================================================
   Diário da Mesa & Rastreador de Missões (Compartilhado em Tempo Real)
   ========================================================================== */
(function (root) {
  'use strict';

  var DND = root.DND = root.DND || {};
  var utils = DND.utils;
  var stateMod = DND.state;

  var uiState = {
    isOpen: false,
    filter: 'Todos', // 'Todos' | 'Missão' | 'NPC' | 'Local' | 'Decisão'
    selectedCategory: 'Missão'
  };

  function open() {
    uiState.isOpen = true;
    render();
  }

  function close() {
    uiState.isOpen = false;
    render();
  }

  function syncJournalOut() {
    stateMod.save();
    if (DND.sync) {
      DND.sync.publishJournalSync();
    }
  }

  function render() {
    var rootEl = document.getElementById('extra-modal-root');
    if (!rootEl) return;
    if (!uiState.isOpen) {
      if (rootEl.getAttribute('data-owner') === 'journal') {
        rootEl.innerHTML = '';
        rootEl.setAttribute('data-owner', '');
      }
      return;
    }

    rootEl.setAttribute('data-owner', 'journal');
    var filters = ['Todos', 'Missão', 'NPC', 'Local', 'Decisão'];
    var filterBtns = '';
    for (var i = 0; i < filters.length; i++) {
      filterBtns += '<button type="button" class="btn btn-xs btn-ghost ' + (uiState.filter === filters[i] ? 'is-active' : '') + '" data-jrn-filter="' + filters[i] + '">' + filters[i] + '</button>';
    }

    var entries = stateMod.data.journal || [];
    var listHtml = '';
    var shownCount = 0;
    for (var j = 0; j < entries.length; j++) {
      var e = entries[j];
      if (uiState.filter !== 'Todos' && e.category !== uiState.filter) continue;
      shownCount += 1;
      var badgeCls = e.category === 'Missão' ? (e.done ? 'badge-heal' : 'badge-gold') : 'badge';
      listHtml += '' +
        '<div class="entry-card">' +
          '<div class="row-between" style="flex-wrap:wrap; margin-bottom:4px;">' +
            '<div>' +
              '<span class="badge ' + badgeCls + '">' + utils.escapeHtml(e.category) + '</span> ' +
              '<strong style="' + (e.done ? 'text-decoration:line-through; opacity:0.75;' : '') + '">' + utils.escapeHtml(e.title) + '</strong>' +
            '</div>' +
            '<div class="row-wrap">' +
              '<span class="muted">' + utils.escapeHtml(e.author) + ' &bull; ' + utils.escapeHtml(utils.formatTime(e.ts)) + '</span>' +
              (e.category === 'Missão' ? '<button type="button" class="btn btn-xs ' + (e.done ? 'btn-heal' : 'btn-ghost') + '" data-jrn-toggle="' + utils.escapeHtml(e.id) + '">' + (e.done ? 'Concluída' : 'Ativa') + '</button>' : '') +
              '<button type="button" class="btn btn-xs btn-danger" data-jrn-del="' + utils.escapeHtml(e.id) + '">&#10005;</button>' +
            '</div>' +
          '</div>' +
          (e.text ? '<div class="muted" style="white-space:pre-wrap; color:var(--text-main);">' + utils.escapeHtml(e.text) + '</div>' : '') +
        '</div>';
    }
    if (shownCount === 0) {
      listHtml = '<p class="muted" style="padding:12px 0; text-align:center;">Nenhuma anotação nesta categoria ainda.</p>';
    }

    rootEl.innerHTML = '' +
      '<div class="modal-backdrop" id="extra-modal-backdrop">' +
        '<div class="modal-box modal-box-wide" role="dialog" aria-modal="true" aria-label="Diário da Mesa">' +
          '<div class="modal-header">' +
            '<div>' +
              '<h3 class="card-title">&#128216; Diário da Mesa &amp; Missões</h3>' +
              '<span class="muted">Sincronizado com todo o grupo</span>' +
            '</div>' +
            '<button type="button" class="btn btn-xs btn-ghost" data-jrn-close="1">&#10005;</button>' +
          '</div>' +

          '<form id="journal-add-form" class="card" style="background-color:var(--bg-elevated);">' +
            '<div class="row-wrap" style="margin-bottom:6px;">' +
              '<select id="jrn-cat" style="width:130px;">' +
                '<option value="Missão"' + (uiState.selectedCategory === 'Missão' ? ' selected' : '') + '>Missão</option>' +
                '<option value="NPC"' + (uiState.selectedCategory === 'NPC' ? ' selected' : '') + '>NPC</option>' +
                '<option value="Local"' + (uiState.selectedCategory === 'Local' ? ' selected' : '') + '>Local</option>' +
                '<option value="Decisão"' + (uiState.selectedCategory === 'Decisão' ? ' selected' : '') + '>Decisão</option>' +
              '</select>' +
              '<input id="jrn-title" type="text" placeholder="Título (ex: Resgatar ferreiro na mina)" style="flex:1 1 180px;">' +
            '</div>' +
            '<textarea id="jrn-text" placeholder="Detalhes, pistas, recompensas..." style="min-height:56px; margin-bottom:6px;"></textarea>' +
            '<button type="submit" class="btn btn-sm btn-primary">+ Adicionar ao Diário</button>' +
          '</form>' +

          '<div class="row-wrap" style="margin-bottom:8px;">' + filterBtns + '</div>' +
          '<div class="compendium-results">' + listHtml + '</div>' +
        '</div>' +
      '</div>';

    var form = document.getElementById('journal-add-form');
    if (form) {
      form.addEventListener('submit', function (ev) {
        ev.preventDefault();
        var catEl = document.getElementById('jrn-cat');
        var titleEl = document.getElementById('jrn-title');
        var textEl = document.getElementById('jrn-text');
        var title = titleEl ? titleEl.value.trim() : '';
        if (!title) {
          utils.showToast('Digite um título para a anotação.');
          return;
        }
        var chosenCat = catEl ? catEl.value : 'Missão';
        uiState.selectedCategory = chosenCat;
        stateMod.data.journal.unshift(stateMod.createDefaultJournalEntry({
          category: chosenCat,
          title: title,
          text: textEl ? textEl.value.trim() : '',
          author: stateMod.data.settings.displayName || (stateMod.data.settings.role === 'dm' ? 'Mestre' : 'Jogador')
        }));
        syncJournalOut();
        if (uiState.filter !== 'Todos' && uiState.filter !== chosenCat) {
          utils.showToast('Adicionado em "' + chosenCat + '" (oculto pelo filtro "' + uiState.filter + '").');
        }
        render();
      });
    }
  }

  function bindEvents() {
    var rootEl = document.getElementById('extra-modal-root');
    if (rootEl) {
      rootEl.addEventListener('click', function (ev) {
        if (rootEl.getAttribute('data-owner') !== 'journal') return;
        if (ev.target && ev.target.id === 'extra-modal-backdrop') {
          close();
          return;
        }
        var t = ev.target;
        while (t && t !== rootEl && t.tagName !== 'BUTTON') {
          t = t.parentNode;
        }
        if (!t || t.tagName !== 'BUTTON') return;

        if (t.getAttribute('data-jrn-close')) {
          close();
          return;
        }
        var f = t.getAttribute('data-jrn-filter');
        if (f) {
          uiState.filter = f;
          render();
          return;
        }
        var togId = t.getAttribute('data-jrn-toggle');
        if (togId) {
          for (var i = 0; i < stateMod.data.journal.length; i++) {
            if (stateMod.data.journal[i].id === togId) {
              stateMod.data.journal[i].done = !stateMod.data.journal[i].done;
              syncJournalOut();
              render();
              break;
            }
          }
          return;
        }
        var delId = t.getAttribute('data-jrn-del');
        if (delId) {
          var jList = stateMod.data.journal || [];
          var jTitle = 'esta anotação';
          for (var di = 0; di < jList.length; di++) {
            if (jList[di].id === delId) {
              jTitle = '"' + jList[di].title + '"';
              break;
            }
          }
          if (confirm('Excluir ' + jTitle + ' do Diário da Mesa?')) {
            stateMod.data.journal = jList.filter(function (x) { return x.id !== delId; });
            syncJournalOut();
            render();
          }
        }
      });
    }

    stateMod.on('journal_change', function () {
      if (!uiState.isOpen) return;
      var curRoot = document.getElementById('extra-modal-root');
      if (!curRoot || curRoot.getAttribute('data-owner') !== 'journal') {
        uiState.isOpen = false;
        return;
      }
      var activeEl = typeof document !== 'undefined' ? document.activeElement : null;
      if (activeEl && (activeEl.id === 'jrn-title' || activeEl.id === 'jrn-text' || activeEl.id === 'jrn-cat')) {
        return;
      }
      render();
    });
  }

  DND.uiJournal = {
    open: open,
    close: close,
    bindEvents: bindEvents
  };
})(typeof window !== 'undefined' ? window : global);
