/**
 * Semilla inicial de estrategias de lectura.
 * Inserta el "Plan por Etapas (7 etapas)" la primera vez que se inicia la base de datos.
 */
(function (global) {
  'use strict';

  var BT = (global.BibleTracker = global.BibleTracker || {});

  // Orden pedagógico de los 66 libros agrupados en 7 etapas.
  var DEFAULT_STAGES = [
    { name: 'Etapa 1 — Jesús y la Iglesia', codes: ['JHN', 'MRK', 'LUK', 'MAT', 'ACT'] },
    { name: 'Etapa 2 — Fundamentos de la fe', codes: ['ROM', 'EPH', 'PHP', 'COL', 'GAL', 'JAS', '1PE', '1JN'] },
    { name: 'Etapa 3 — Sabiduría y vida espiritual', codes: ['PSA', 'PRO', 'JOB', 'ECC', 'SNG', 'LAM'] },
    { name: 'Etapa 4 — Pentateuco', codes: ['GEN', 'EXO', 'LEV', 'NUM', 'DEU'] },
    { name: 'Etapa 5 — Historia de Israel', codes: ['JOS', 'JDG', 'RUT', '1SA', '2SA', '1KI', '2KI', '1CH', '2CH', 'EZR', 'NEH', 'EST'] },
    { name: 'Etapa 6 — Los Profetas', codes: ['ISA', 'JER', 'EZK', 'DAN', 'HOS', 'JOL', 'AMO', 'OBA', 'JON', 'MIC', 'NAM', 'HAB', 'ZEP', 'HAG', 'ZEC', 'MAL'] },
    { name: 'Etapa 7 — Madurez cristiana y Apocalipsis', codes: ['1CO', '2CO', '1TH', '2TH', '1TI', '2TI', 'TIT', 'PHM', 'HEB', '2PE', '2JN', '3JN', 'JUD', 'REV'] }
  ];

  BT.SeedStrategies = {
    /** Crea la estrategia predeterminada únicamente si no existen estrategias registradas. */
    ensureDefault: function (db) {
      var res = db.exec('SELECT COUNT(*) AS cnt FROM reading_strategies;');
      var count = (res.length && res[0].values.length) ? res[0].values[0][0] : 0;
      if (count > 0) return false;

      var bookRes = db.exec('SELECT id, code FROM books;');
      var codeToId = {};
      if (bookRes.length) {
        for (var i = 0; i < bookRes[0].values.length; i++) {
          codeToId[bookRes[0].values[i][1]] = bookRes[0].values[i][0];
        }
      }

      db.run('BEGIN TRANSACTION;');
      try {
        db.run(
          'INSERT INTO reading_strategies (name, description, is_active, created_at) VALUES (?, ?, 1, ?);',
          [
            'Plan por Etapas (Jesús → Historia → Madurez)',
            'Estrategia de 7 etapas que recorre los 66 libros de la Biblia en orden pedagógico.',
            new Date().toISOString()
          ]
        );
        var stratId = db.exec('SELECT last_insert_rowid();')[0].values[0][0];

        var insertStage = db.prepare(
          'INSERT INTO strategy_stages (strategy_id, stage_order, name) VALUES (?, ?, ?);'
        );
        var insertBook = db.prepare(
          'INSERT INTO strategy_books (stage_id, book_id, sort_order) VALUES (?, ?, ?);'
        );

        for (var s = 0; s < DEFAULT_STAGES.length; s++) {
          var st = DEFAULT_STAGES[s];
          insertStage.run([stratId, s + 1, st.name]);
          var stageId = db.exec('SELECT last_insert_rowid();')[0].values[0][0];

          for (var b = 0; b < st.codes.length; b++) {
            var bookId = codeToId[st.codes[b]];
            if (bookId) {
              insertBook.run([stageId, bookId, b + 1]);
            }
          }
        }

        insertStage.free();
        insertBook.free();
        db.run('COMMIT;');
        return true;
      } catch (err) {
        db.run('ROLLBACK;');
        throw err;
      }
    }
  };
})(window);
