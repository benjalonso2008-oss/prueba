/**
 * Controlador principal de la interfaz de usuario (UI).
 * Conecta las vistas HTML (Resumen, Estrategias, Registrar, Historial, Catálogo, Respaldo)
 * con los servicios de negocio y repositorios de solo lectura sin acoplar SQLite a la UI.
 */
(function (global) {
  'use strict';

  var BT = (global.BibleTracker = global.BibleTracker || {});
  // Estado en memoria de la interfaz (vista activa, edición en curso y filtros).
  var state = {
    activeView: 'resumen',
    editingId: null,
    selectedBookId: null,
    catalogTestamentFilter: '',
    strategyQuickLogBookId: null
  };

  function $(id) { return document.getElementById(id); }

  function showToast(msg, isError) {
    var el = $('toast');
    el.textContent = msg;
    el.className = 'toast show' + (isError ? ' error' : '');
    clearTimeout(el._timer);
    el._timer = setTimeout(function () { el.className = 'toast'; }, 3200);
  }

  function todayISO() {
    var d = new Date();
    var m = String(d.getMonth() + 1).padStart(2, '0');
    var day = String(d.getDate()).padStart(2, '0');
    return d.getFullYear() + '-' + m + '-' + day;
  }

  function badgeClass(code) {
    if (code === 'IN_PROGRESS') return 'badge badge-progress';
    if (code === 'REREAD') return 'badge badge-reread';
    return 'badge badge-read';
  }

  function switchView(viewName) {
    state.activeView = viewName;
    var buttons = document.querySelectorAll('.nav-btn');
    for (var i = 0; i < buttons.length; i++) {
      buttons[i].classList.toggle('active', buttons[i].dataset.view === viewName);
    }
    var views = document.querySelectorAll('.view');
    for (var j = 0; j < views.length; j++) {
      views[j].classList.toggle('active', views[j].id === 'view-' + viewName);
    }
    renderAll();
  }

  function populateSelects() {
    var books = BT.CatalogRepo.getBooks();
    var statuses = BT.CatalogRepo.getStatuses();
    var testaments = BT.CatalogRepo.getTestaments();

    var bookSel = $('log-book');
    var filterBookSel = $('filter-book');
    var stratBookSel = $('strat-books');
    bookSel.innerHTML = '';
    filterBookSel.innerHTML = '<option value="">Todos los libros</option>';
    stratBookSel.innerHTML = '';

    books.forEach(function (b) {
      var opt = document.createElement('option');
      opt.value = b.id;
      opt.textContent = b.name;
      bookSel.appendChild(opt);

      var fOpt = document.createElement('option');
      fOpt.value = b.id;
      fOpt.textContent = b.name;
      filterBookSel.appendChild(fOpt);

      var sOpt = document.createElement('option');
      sOpt.value = b.id;
      sOpt.textContent = b.name;
      stratBookSel.appendChild(sOpt);
    });

    var statusSel = $('log-status');
    var filterStatusSel = $('filter-status');
    statusSel.innerHTML = '';
    filterStatusSel.innerHTML = '<option value="">Todos los estados</option>';
    statuses.forEach(function (s) {
      var opt = document.createElement('option');
      opt.value = s.id;
      opt.textContent = s.label;
      statusSel.appendChild(opt);

      var fOpt = document.createElement('option');
      fOpt.value = s.id;
      fOpt.textContent = s.label;
      filterStatusSel.appendChild(fOpt);
    });

    var filterTestSel = $('filter-testament');
    filterTestSel.innerHTML = '<option value="">Todos</option>';
    testaments.forEach(function (t) {
      var opt = document.createElement('option');
      opt.value = t.id;
      opt.textContent = t.name;
      filterTestSel.appendChild(opt);
    });

    populateChaptersForBook(bookSel.value, null);
    $('log-date').value = todayISO();
  }

  function populateChaptersForBook(bookId, selectedChapterId) {
    var chapters = BT.CatalogRepo.getChaptersByBook(bookId);
    var chSel = $('log-chapter');
    chSel.innerHTML = '';
    chapters.forEach(function (ch) {
      var opt = document.createElement('option');
      opt.value = ch.id;
      opt.textContent = 'Capítulo ' + ch.chapter_number + ' (' + ch.verse_count + ' vers.)';
      opt.dataset.verseCount = ch.verse_count;
      chSel.appendChild(opt);
    });
    if (selectedChapterId) chSel.value = selectedChapterId;
    updateVerseHint();
  }

  function updateVerseHint() {
    var chSel = $('log-chapter');
    var opt = chSel.options[chSel.selectedIndex];
    var maxV = opt ? Number(opt.dataset.verseCount) : 0;
    $('verse-hint').textContent = maxV ? 'Rango permitido: 1 a ' + maxV + ' versículos.' : '';
    $('log-verse-start').max = maxV || '';
    $('log-verse-end').max = maxV || '';
  }

  function renderResumen(snapshot) {
    var b = snapshot.bible;
    var at = snapshot.byTestament[1] || { readVerses: 0, totalVerses: 0, versePercent: 0, completedChapters: 0, totalChapters: 0 };
    var nt = snapshot.byTestament[2] || { readVerses: 0, totalVerses: 0, versePercent: 0, completedChapters: 0, totalChapters: 0 };

    $('stats-grid').innerHTML =
      statCard('Biblia completa (versículos)', b.versePercent + '%', b.readVerses + ' / ' + b.totalVerses + ' versículos únicos', b.versePercent) +
      statCard('Capítulos completados', b.completedChapters + ' / ' + b.totalChapters, b.chapterPercent + '% de capítulos al 100%', b.chapterPercent) +
      statCard('Antiguo Testamento', at.versePercent + '%', at.readVerses + ' / ' + at.totalVerses + ' vers. · ' + at.completedChapters + ' cap.', at.versePercent) +
      statCard('Nuevo Testamento', nt.versePercent + '%', nt.readVerses + ' / ' + nt.totalVerses + ' vers. · ' + nt.completedChapters + ' cap.', nt.versePercent);

    var recent = BT.ReadingService.listLogs().slice(0, 6);
    var activeStrat = BT.StrategyService.getActiveStrategyProgress(snapshot);
    var nextCard = $('next-reading-card');
    if (activeStrat && activeStrat.nextPending) {
      var np = activeStrat.nextPending;
      var chText = np.nextChapter
        ? ('Capítulo ' + np.nextChapter.chapterNumber + ' (' + np.nextChapter.readVerses + '/' + np.nextChapter.totalVerses + ' versículos)')
        : '';
      nextCard.style.display = 'block';
      nextCard.innerHTML =
        '<h2>Siguiente lectura sugerida</h2>' +
        '<div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:0.75rem;">' +
          '<div>' +
            '<div style="font-size:1.05rem;font-weight:700;color:var(--accent);">' + escapeHtml(np.bookName) + ' — ' + escapeHtml(chText) + '</div>' +
            '<div class="hint">' + escapeHtml(activeStrat.strategy.name) + ' · ' + escapeHtml(np.stageName) + '</div>' +
          '</div>' +
          '<button type="button" class="btn btn-primary btn-sm" id="btn-go-next">Registrar lectura</button>' +
        '</div>';
      var goBtn = $('btn-go-next');
      if (goBtn) {
        goBtn.addEventListener('click', function () {
          $('log-book').value = np.bookId;
          populateChaptersForBook(np.bookId, np.nextChapter ? np.nextChapter.chapterId : null);
          switchView('registrar');
        });
      }
    } else if (activeStrat && !activeStrat.nextPending) {
      nextCard.style.display = 'block';
      nextCard.innerHTML = '<h2>Siguiente lectura sugerida</h2><div class="hint">¡Completaste todos los libros de la estrategia "' + escapeHtml(activeStrat.strategy.name) + '"!</div>';
    } else {
      nextCard.style.display = 'none';
    }

    var tbody = $('recent-logs-body');
    if (!recent.length) {
      tbody.innerHTML = '<tr><td colspan="4" class="empty-state">Aún no hay registros de lectura.</td></tr>';
      return;
    }
    tbody.innerHTML = recent.map(function (r) {
      return '<tr>' +
        '<td>' + r.read_date + '</td>' +
        '<td><strong>' + escapeHtml(r.reference_text) + '</strong></td>' +
        '<td><span class="' + badgeClass(r.status_code) + '">' + escapeHtml(r.status_label) + '</span></td>' +
        '<td>' + (r.verse_end - r.verse_start + 1) + '</td>' +
      '</tr>';
    }).join('');
  }

  function statCard(label, value, sub, percent) {
    return '<div class="stat-card">' +
      '<div class="stat-label">' + escapeHtml(label) + '</div>' +
      '<div class="stat-value">' + escapeHtml(value) + '</div>' +
      '<div class="stat-sub">' + escapeHtml(sub) + '</div>' +
      '<div class="progress-bar"><div class="progress-fill" style="width:' + Math.min(100, percent) + '%"></div></div>' +
    '</div>';
  }

  function renderCatalogo(snapshot) {
    var books = BT.CatalogRepo.getBooks(state.catalogTestamentFilter || null);
    var grid = $('books-grid');
    grid.innerHTML = books.map(function (b) {
      var p = snapshot.byBook[b.id] || { versePercent: 0, completedChapters: 0, totalChapters: b.chapter_count };
      return '<div class="book-tile" data-book-id="' + b.id + '">' +
        '<div class="book-tile-title">' + escapeHtml(b.name) + '</div>' +
        '<div class="book-tile-meta">' + p.completedChapters + '/' + p.totalChapters + ' cap. · ' + p.versePercent + '%</div>' +
        '<div class="progress-bar"><div class="progress-fill" style="width:' + p.versePercent + '%"></div></div>' +
      '</div>';
    }).join('');

    var tiles = grid.querySelectorAll('.book-tile');
    for (var i = 0; i < tiles.length; i++) {
      tiles[i].addEventListener('click', function () {
        state.selectedBookId = Number(this.dataset.bookId);
        renderBookDetail(snapshot);
      });
    }
    renderBookDetail(snapshot);
  }

  function renderBookDetail(snapshot) {
    var container = $('book-detail-card');
    if (!state.selectedBookId) {
      container.style.display = 'none';
      return;
    }
    var book = BT.CatalogRepo.getBookById(state.selectedBookId);
    if (!book) { container.style.display = 'none'; return; }
    var chapters = BT.CatalogRepo.getChaptersByBook(book.id);
    var bp = snapshot.byBook[book.id];

    container.style.display = 'block';
    $('book-detail-title').textContent = book.name + ' — ' + bp.readVerses + '/' + bp.totalVerses + ' versículos (' + bp.versePercent + '%) · ' + bp.completedChapters + '/' + bp.totalChapters + ' capítulos';
    $('chapters-grid').innerHTML = chapters.map(function (ch) {
      var cp = snapshot.byChapter[ch.id];
      var cls = cp.completed ? 'chap-box done' : (cp.readVerses > 0 ? 'chap-box partial' : 'chap-box');
      return '<div class="' + cls + '" title="' + cp.readVerses + '/' + cp.totalVerses + ' vers.">' +
        '<div>Cap. ' + ch.chapter_number + '</div>' +
        '<div>' + cp.readVerses + '/' + cp.totalVerses + '</div>' +
      '</div>';
    }).join('');
  }

  function renderHistorial() {
    var filters = {
      testamentId: $('filter-testament').value,
      bookId: $('filter-book').value,
      statusId: $('filter-status').value,
      dateFrom: $('filter-from').value,
      dateTo: $('filter-to').value
    };
    var logs = BT.ReadingService.listLogs(filters);
    var tbody = $('history-body');
    if (!logs.length) {
      tbody.innerHTML = '<tr><td colspan="6" class="empty-state">No se encontraron registros con los filtros seleccionados.</td></tr>';
      return;
    }
    tbody.innerHTML = logs.map(function (r) {
      return '<tr>' +
        '<td>' + r.read_date + '</td>' +
        '<td><strong>' + escapeHtml(r.reference_text) + '</strong></td>' +
        '<td><span class="' + badgeClass(r.status_code) + '">' + escapeHtml(r.status_label) + '</span></td>' +
        '<td>' + (r.verse_end - r.verse_start + 1) + '</td>' +
        '<td>' + escapeHtml(r.notes || '') + '</td>' +
        '<td>' +
          '<button class="btn btn-sm" data-edit="' + r.id + '">Editar</button> ' +
          '<button class="btn btn-sm btn-danger" data-del="' + r.id + '">Eliminar</button>' +
        '</td>' +
      '</tr>';
    }).join('');

    tbody.querySelectorAll('[data-edit]').forEach(function (btn) {
      btn.addEventListener('click', function () { startEdit(Number(this.dataset.edit)); });
    });
    tbody.querySelectorAll('[data-del]').forEach(function (btn) {
      btn.addEventListener('click', function () { confirmDelete(Number(this.dataset.del)); });
    });
  }

  function startEdit(id) {
    var row = BT.ReadingRepo.getById(id);
    if (!row) return;
    state.editingId = id;
    $('log-form-title').textContent = 'Editar registro #' + id;
    $('log-book').value = row.book_id;
    populateChaptersForBook(row.book_id, row.chapter_id);
    $('log-verse-start').value = row.verse_start;
    $('log-verse-end').value = row.verse_end;
    $('log-date').value = row.read_date;
    $('log-status').value = row.status_id;
    $('log-notes').value = row.notes || '';
    $('log-submit-btn').textContent = 'Guardar cambios';
    $('log-cancel-edit').style.display = 'inline-flex';
    switchView('registrar');
  }

  function resetForm() {
    state.editingId = null;
    $('log-form-title').textContent = 'Nuevo registro de lectura';
    $('log-verse-start').value = '1';
    $('log-verse-end').value = '';
    $('log-date').value = todayISO();
    $('log-notes').value = '';
    $('log-submit-btn').textContent = 'Guardar registro';
    $('log-cancel-edit').style.display = 'none';
  }

  function confirmDelete(id) {
    var row = BT.ReadingRepo.getById(id);
    if (!row) return;
    if (!global.confirm('¿Eliminar el registro "' + row.reference_text + '" (' + row.read_date + ')?')) return;
    BT.ReadingService.deleteLog(id).then(function () {
      showToast('Registro eliminado.');
    }).catch(function (err) {
      showToast(err.message, true);
    });
  }

  function updateStratQuickLogVerseRange() {
    var chSel = $('strat-ql-chapter');
    if (!chSel) return;
    var opt = chSel.options[chSel.selectedIndex];
    var maxV = opt ? Number(opt.dataset.verseCount) : 0;
    var hint = $('strat-ql-verse-hint');
    if (hint) hint.textContent = maxV ? 'Rango permitido: 1 a ' + maxV + ' versículos.' : '';
    var vStart = $('strat-ql-verse-start');
    var vEnd = $('strat-ql-verse-end');
    if (vStart) {
      vStart.max = maxV || '';
      vStart.value = '1';
    }
    if (vEnd) {
      vEnd.max = maxV || '';
      vEnd.value = maxV ? String(maxV) : '';
    }
  }

  function buildInlineQuickLogHtml(b, snapshot) {
    var chapters = BT.CatalogRepo.getChaptersByBook(b.bookId);
    var firstIncompleteId = null;
    var chapterOptions = chapters.map(function (ch) {
      var cp = snapshot.byChapter[ch.id];
      var isDone = cp && cp.completed;
      if (!firstIncompleteId && !isDone) firstIncompleteId = ch.id;
      return { id: ch.id, number: ch.chapter_number, verseCount: ch.verse_count, isDone: isDone };
    });
    var selectedId = firstIncompleteId || (chapterOptions.length ? chapterOptions[0].id : null);
    var selectedCh = chapterOptions.filter(function (c) { return c.id === selectedId; })[0];
    var maxV = selectedCh ? selectedCh.verseCount : 0;

    var chOptsHtml = chapterOptions.map(function (ch) {
      return '<option value="' + ch.id + '" data-verse-count="' + ch.verseCount + '"' + (ch.id === selectedId ? ' selected' : '') + '>' +
        'Capítulo ' + ch.number + ' (' + ch.verseCount + ' vers.)' + (ch.isDone ? ' ✓' : '') +
      '</option>';
    }).join('');

    var statuses = BT.CatalogRepo.getStatuses();
    var statusOptsHtml = statuses.map(function (s) {
      return '<option value="' + s.id + '"' + (s.id === 1 ? ' selected' : '') + '>' + escapeHtml(s.label) + '</option>';
    }).join('');

    var logs = BT.ReadingService.listLogs({ bookId: b.bookId });
    var logsHtml;
    if (!logs.length) {
      logsHtml = '<div class="hint" style="margin:0.4rem 0 0;">Aún no hay registros para este libro.</div>';
    } else {
      logsHtml = '<div class="table-wrap" style="margin-top:0.4rem;"><table>' +
        '<thead><tr><th>Fecha</th><th>Referencia</th><th>Estado</th><th>Vers.</th><th>Acción</th></tr></thead>' +
        '<tbody>' +
        logs.map(function (r) {
          return '<tr>' +
            '<td>' + r.read_date + '</td>' +
            '<td><strong>' + escapeHtml(r.reference_text) + '</strong></td>' +
            '<td><span class="' + badgeClass(r.status_code) + '">' + escapeHtml(r.status_label) + '</span></td>' +
            '<td>' + (r.verse_end - r.verse_start + 1) + '</td>' +
            '<td><button type="button" class="btn btn-sm btn-danger" data-strat-del="' + r.id + '">Eliminar</button></td>' +
          '</tr>';
        }).join('') +
        '</tbody></table></div>';
    }

    return '<form id="strategy-quick-log-form" style="margin-top:0.75rem;padding-top:0.75rem;border-top:1px solid var(--border);">' +
      '<div class="form-grid">' +
        '<div class="form-group">' +
          '<label for="strat-ql-chapter">Capítulo</label>' +
          '<select id="strat-ql-chapter" required>' + chOptsHtml + '</select>' +
        '</div>' +
        '<div class="form-group">' +
          '<label for="strat-ql-date">Fecha de lectura</label>' +
          '<input id="strat-ql-date" type="date" value="' + todayISO() + '" required>' +
        '</div>' +
        '<div class="form-group">' +
          '<label for="strat-ql-verse-start">Versículo inicial</label>' +
          '<input id="strat-ql-verse-start" type="number" min="1" max="' + (maxV || '') + '" value="1" required>' +
        '</div>' +
        '<div class="form-group">' +
          '<label for="strat-ql-verse-end">Versículo final</label>' +
          '<input id="strat-ql-verse-end" type="number" min="1" max="' + (maxV || '') + '" value="' + (maxV || '') + '" required>' +
        '</div>' +
        '<div class="form-group">' +
          '<label for="strat-ql-status">Estado</label>' +
          '<select id="strat-ql-status" required>' + statusOptsHtml + '</select>' +
        '</div>' +
        '<div class="form-group full">' +
          '<label for="strat-ql-notes">Notas (opcional)</label>' +
          '<textarea id="strat-ql-notes" rows="2" placeholder="Observaciones o reflexiones de la lectura..."></textarea>' +
        '</div>' +
      '</div>' +
      '<div id="strat-ql-verse-hint" class="hint">' + (maxV ? 'Rango permitido: 1 a ' + maxV + ' versículos.' : '') + '</div>' +
      '<div class="actions">' +
        '<button type="submit" class="btn btn-primary btn-sm">Guardar registro</button>' +
        '<button type="button" id="btn-cancel-strat-ql" class="btn btn-sm">Cancelar</button>' +
      '</div>' +
    '</form>' +
    '<div style="margin-top:0.85rem;padding-top:0.75rem;border-top:1px solid var(--border);">' +
      '<div style="font-size:0.82rem;font-weight:600;color:var(--text-muted);">Registros de este libro</div>' +
      logsHtml +
    '</div>';
  }

  function renderEstrategias(snapshot) {
    var all = BT.StrategyService.listStrategies();
    var sel = $('strategy-select');
    var active = BT.StrategyService.getActiveStrategyProgress(snapshot);
    sel.innerHTML = all.map(function (s) {
      return '<option value="' + s.id + '"' + (active && s.id === active.strategy.id ? ' selected' : '') + '>' +
        escapeHtml(s.name) +
      '</option>';
    }).join('');

    $('btn-delete-strategy').style.display = all.length > 1 ? 'inline-flex' : 'none';
    if (!active) {
      $('strategy-desc').textContent = '';
      $('strategy-stages-container').innerHTML = '<div class="empty-state">No hay estrategias registradas.</div>';
      state.strategyQuickLogBookId = null;
      return;
    }

    $('strategy-desc').textContent = active.strategy.description || '';
    var container = $('strategy-stages-container');
    container.innerHTML = active.stages.map(function (st) {
      var booksHtml = st.books.map(function (b) {
        var isExpanded = state.strategyQuickLogBookId === b.bookId;
        var cls = (b.completed ? 'chap-box done' : (b.readVerses > 0 ? 'chap-box partial' : 'chap-box')) +
          (isExpanded ? ' strategy-book-expanded' : '');

        if (isExpanded) {
          return '<div class="' + cls + '" style="grid-column:1 / -1;text-align:left;padding:0.85rem 1rem;cursor:default;">' +
            '<div data-toggle-book-id="' + b.bookId + '" role="button" tabindex="0" style="display:flex;justify-content:space-between;align-items:baseline;flex-wrap:wrap;gap:0.5rem;cursor:pointer;" title="Clic para cerrar">' +
              '<div style="font-weight:700;font-size:0.98rem;">' + escapeHtml(b.bookName) + '</div>' +
              '<div style="font-size:0.78rem;color:var(--text-muted);">' +
                b.completedChapters + '/' + b.totalChapters + ' cap. · ' + b.readVerses + '/' + b.totalVerses + ' vers. (' + b.versePercent + '%) · ▴' +
              '</div>' +
            '</div>' +
            buildInlineQuickLogHtml(b, snapshot) +
          '</div>';
        }

        return '<div class="' + cls + '" data-toggle-book-id="' + b.bookId + '" role="button" tabindex="0" style="text-align:left;padding:0.5rem 0.6rem;cursor:pointer;" title="Clic para registrar lectura de ' + escapeHtml(b.bookName) + '">' +
          '<div style="font-weight:600;">' + escapeHtml(b.bookName) + '</div>' +
          '<div style="font-size:0.74rem;color:var(--text-muted);">' + b.completedChapters + '/' + b.totalChapters + ' cap. · ' + b.versePercent + '%</div>' +
        '</div>';
      }).join('');

      return '<div style="margin-top:1rem;padding-top:0.85rem;border-top:1px solid var(--border);">' +
        '<div style="display:flex;justify-content:space-between;align-items:baseline;flex-wrap:wrap;gap:0.5rem;">' +
          '<strong>' + escapeHtml(st.name) + '</strong>' +
          '<span class="hint" style="margin:0;">' + st.completedChapters + '/' + st.totalChapters + ' cap. · ' + st.versePercent + '% vers.</span>' +
        '</div>' +
        '<div class="progress-bar"><div class="progress-fill" style="width:' + Math.min(100, st.versePercent) + '%"></div></div>' +
        '<div class="books-grid" style="margin-top:0.65rem;">' + booksHtml + '</div>' +
      '</div>';
    }).join('');

    container.querySelectorAll('[data-toggle-book-id]').forEach(function (el) {
      el.addEventListener('click', function () {
        var bookId = Number(this.dataset.toggleBookId);
        state.strategyQuickLogBookId = state.strategyQuickLogBookId === bookId ? null : bookId;
        renderEstrategias(snapshot);
        if (state.strategyQuickLogBookId) {
          var expanded = container.querySelector('.strategy-book-expanded');
          if (expanded) expanded.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
        }
      });
    });

    container.querySelectorAll('[data-strat-del]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var id = Number(this.dataset.stratDel);
        var row = BT.ReadingRepo.getById(id);
        if (!row) return;
        if (!global.confirm('¿Eliminar el registro "' + row.reference_text + '" (' + row.read_date + ')?')) return;
        BT.ReadingService.deleteLog(id).then(function () {
          showToast('Registro eliminado.');
        }).catch(function (err) {
          showToast(err.message, true);
        });
      });
    });

    var qlForm = $('strategy-quick-log-form');
    if (qlForm) {
      var chSel = $('strat-ql-chapter');
      if (chSel) chSel.addEventListener('change', updateStratQuickLogVerseRange);
      var cancelBtn = $('btn-cancel-strat-ql');
      if (cancelBtn) {
        cancelBtn.addEventListener('click', function () {
          state.strategyQuickLogBookId = null;
          renderEstrategias(snapshot);
        });
      }
      qlForm.addEventListener('submit', function (e) {
        e.preventDefault();
        if (!state.strategyQuickLogBookId) return;
        var payload = {
          book_id: state.strategyQuickLogBookId,
          chapter_id: $('strat-ql-chapter').value,
          verse_start: $('strat-ql-verse-start').value,
          verse_end: $('strat-ql-verse-end').value,
          read_date: $('strat-ql-date').value,
          status_id: $('strat-ql-status').value,
          notes: $('strat-ql-notes').value
        };
        BT.ReadingService.createLog(payload).then(function () {
          state.strategyQuickLogBookId = null;
          showToast('Lectura registrada correctamente.');
        }).catch(function (err) {
          showToast(err.message, true);
        });
      });
    }
  }

  function renderAll() {
    var snapshot = BT.ReadingService.getProgressSnapshot();
    renderResumen(snapshot);
    renderEstrategias(snapshot);
    renderCatalogo(snapshot);
    renderHistorial();
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function bindEvents() {
    document.querySelectorAll('.nav-btn').forEach(function (btn) {
      btn.addEventListener('click', function () { switchView(this.dataset.view); });
    });

    $('log-book').addEventListener('change', function () {
      populateChaptersForBook(this.value, null);
    });
    $('log-chapter').addEventListener('change', updateVerseHint);
    $('log-cancel-edit').addEventListener('click', resetForm);

    $('log-form').addEventListener('submit', function (e) {
      e.preventDefault();
      var payload = {
        book_id: $('log-book').value,
        chapter_id: $('log-chapter').value,
        verse_start: $('log-verse-start').value,
        verse_end: $('log-verse-end').value,
        read_date: $('log-date').value,
        status_id: $('log-status').value,
        notes: $('log-notes').value
      };
      var op = state.editingId
        ? BT.ReadingService.updateLog(state.editingId, payload)
        : BT.ReadingService.createLog(payload);

      op.then(function () {
        showToast(state.editingId ? 'Registro actualizado.' : 'Lectura registrada correctamente.');
        resetForm();
      }).catch(function (err) {
        showToast(err.message, true);
      });
    });

    ['filter-testament', 'filter-book', 'filter-status', 'filter-from', 'filter-to'].forEach(function (id) {
      $(id).addEventListener('change', renderHistorial);
    });

    $('catalog-testament').addEventListener('change', function () {
      state.catalogTestamentFilter = this.value;
      renderCatalogo(BT.ReadingService.getProgressSnapshot());
    });

    $('strategy-select').addEventListener('change', function () {
      BT.StrategyService.activateStrategy(this.value).then(function () {
        showToast('Estrategia activa actualizada.');
      }).catch(function (err) {
        showToast(err.message, true);
      });
    });

    $('btn-new-strategy').addEventListener('click', function () {
      $('new-strategy-card').style.display = 'block';
      $('strat-name').focus();
    });

    $('btn-cancel-strategy').addEventListener('click', function () {
      $('new-strategy-card').style.display = 'none';
      $('strategy-form').reset();
    });

    $('btn-delete-strategy').addEventListener('click', function () {
      var id = Number($('strategy-select').value);
      if (!global.confirm('¿Eliminar esta estrategia? Tu historial de lectura NO se verá afectado.')) return;
      BT.StrategyService.deleteStrategy(id).then(function () {
        showToast('Estrategia eliminada.');
      }).catch(function (err) {
        showToast(err.message, true);
      });
    });

    $('strategy-form').addEventListener('submit', function (e) {
      e.preventDefault();
      var name = $('strat-name').value;
      var desc = $('strat-desc').value;
      var stageName = $('strat-stage-name').value.trim() || 'Etapa 1';
      var selected = Array.prototype.slice.call($('strat-books').selectedOptions).map(function (o) {
        return Number(o.value);
      });
      if (!selected.length) {
        showToast('Selecciona al menos un libro.', true);
        return;
      }
      BT.StrategyService.createStrategy(name, desc, [{ name: stageName, bookIds: selected }]).then(function () {
        $('new-strategy-card').style.display = 'none';
        $('strategy-form').reset();
        showToast('Estrategia creada.');
      }).catch(function (err) {
        showToast(err.message, true);
      });
    });

    $('btn-export').addEventListener('click', function () {
      try {
        var name = BT.BackupService.exportDatabase();
        showToast('Respaldo exportado: ' + name);
      } catch (err) {
        showToast(err.message, true);
      }
    });

    $('input-import').addEventListener('change', function () {
      var file = this.files[0];
      if (!file) return;
      if (!global.confirm('Importar "' + file.name + '" reemplazará todos los datos actuales. ¿Continuar?')) {
        this.value = '';
        return;
      }
      var self = this;
      BT.BackupService.importDatabaseFile(file).then(function () {
        self.value = '';
        showToast('Respaldo restaurado correctamente.');
      }).catch(function (err) {
        self.value = '';
        showToast(err.message, true);
      });
    });

    BT.Events.on('data:changed', renderAll);
  }

  BT.App = {
    init: function () {
      BT.SQLiteClient.init().then(function () {
        populateSelects();
        bindEvents();
        renderAll();
      }).catch(function (err) {
        console.error(err);
        showToast('Error al iniciar SQLite: ' + err.message, true);
      });
    }
  };

  document.addEventListener('DOMContentLoaded', function () {
    BT.App.init();
  });
})(window);
