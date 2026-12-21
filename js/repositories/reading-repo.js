/**
 * Repositorio CRUD de registros personales de lectura (`reading_logs`).
 * Todas las operaciones usan consultas SQL parametrizadas contra SQLite.
 */
(function (global) {
  'use strict';

  var BT = (global.BibleTracker = global.BibleTracker || {});

  BT.ReadingRepo = {
    /** Inserta un nuevo registro de lectura y devuelve su ID autogenerado. */
    create: function (entry) {
      BT.SQLiteClient.run(
        'INSERT INTO reading_logs ' +
        '(book_id, chapter_id, verse_start, verse_end, reference_text, read_date, status_id, notes, created_at) ' +
        'VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?);',
        [
          entry.book_id,
          entry.chapter_id,
          entry.verse_start,
          entry.verse_end,
          entry.reference_text,
          entry.read_date,
          entry.status_id,
          entry.notes || null,
          entry.created_at
        ]
      );
      return BT.SQLiteClient.getLastInsertId();
    },

    update: function (id, entry) {
      BT.SQLiteClient.run(
        'UPDATE reading_logs SET ' +
        'book_id = ?, chapter_id = ?, verse_start = ?, verse_end = ?, reference_text = ?, ' +
        'read_date = ?, status_id = ?, notes = ?, updated_at = ? ' +
        'WHERE id = ?;',
        [
          entry.book_id,
          entry.chapter_id,
          entry.verse_start,
          entry.verse_end,
          entry.reference_text,
          entry.read_date,
          entry.status_id,
          entry.notes || null,
          entry.updated_at,
          Number(id)
        ]
      );
    },

    delete: function (id) {
      BT.SQLiteClient.run('DELETE FROM reading_logs WHERE id = ?;', [Number(id)]);
    },

    getById: function (id) {
      return BT.SQLiteClient.queryOne(
        'SELECT r.*, b.name AS book_name, b.testament_id, c.chapter_number, c.verse_count, ' +
        's.code AS status_code, s.label AS status_label ' +
        'FROM reading_logs r ' +
        'JOIN books b ON b.id = r.book_id ' +
        'JOIN chapters c ON c.id = r.chapter_id ' +
        'JOIN reading_statuses s ON s.id = r.status_id ' +
        'WHERE r.id = ?;',
        [Number(id)]
      );
    },

    list: function (filters) {
      filters = filters || {};
      var where = [];
      var params = [];

      if (filters.testamentId) {
        where.push('b.testament_id = ?');
        params.push(Number(filters.testamentId));
      }
      if (filters.bookId) {
        where.push('r.book_id = ?');
        params.push(Number(filters.bookId));
      }
      if (filters.statusId) {
        where.push('r.status_id = ?');
        params.push(Number(filters.statusId));
      }
      if (filters.dateFrom) {
        where.push('r.read_date >= ?');
        params.push(filters.dateFrom);
      }
      if (filters.dateTo) {
        where.push('r.read_date <= ?');
        params.push(filters.dateTo);
      }

      var sql =
        'SELECT r.*, b.name AS book_name, b.abbrev AS book_abbrev, b.testament_id, ' +
        'c.chapter_number, c.verse_count, s.code AS status_code, s.label AS status_label ' +
        'FROM reading_logs r ' +
        'JOIN books b ON b.id = r.book_id ' +
        'JOIN chapters c ON c.id = r.chapter_id ' +
        'JOIN reading_statuses s ON s.id = r.status_id';

      if (where.length) {
        sql += ' WHERE ' + where.join(' AND ');
      }
      sql += ' ORDER BY r.read_date DESC, r.id DESC;';

      return BT.SQLiteClient.query(sql, params);
    },

    /** Devuelve todos los rangos de versículos registrados para el motor de progreso. */
    getAllRanges: function () {
      return BT.SQLiteClient.query(
        'SELECT r.chapter_id, r.book_id, b.testament_id, r.verse_start, r.verse_end ' +
        'FROM reading_logs r JOIN books b ON b.id = r.book_id;'
      );
    },

    /** Cuenta cuántas veces aparece cada capítulo en reading_logs (conteo ilimitado). */
    getChapterReadCounts: function () {
      return BT.SQLiteClient.query(
        'SELECT chapter_id, book_id, COUNT(*) AS read_count FROM reading_logs GROUP BY chapter_id;'
      );
    }
  };
})(window);
