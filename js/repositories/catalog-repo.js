/**
 * Repositorio de solo lectura para el catálogo bíblico de referencia.
 * Expone consultas sobre testamentos, libros, capítulos y estados de lectura.
 */
(function (global) {
  'use strict';

  var BT = (global.BibleTracker = global.BibleTracker || {});

  BT.CatalogRepo = {
    /** Obtiene la lista de testamentos ordenados. */
    getTestaments: function () {
      return BT.SQLiteClient.query(
        'SELECT id, code, name, sort_order FROM testaments ORDER BY sort_order;'
      );
    },

    getBooks: function (testamentId) {
      if (testamentId) {
        return BT.SQLiteClient.query(
          'SELECT b.id, b.testament_id, b.code, b.name, b.abbrev, b.sort_order, b.chapter_count, ' +
          'COALESCE(SUM(c.verse_count), 0) AS verse_count ' +
          'FROM books b LEFT JOIN chapters c ON c.book_id = b.id ' +
          'WHERE b.testament_id = ? GROUP BY b.id ORDER BY b.sort_order;',
          [Number(testamentId)]
        );
      }
      return BT.SQLiteClient.query(
        'SELECT b.id, b.testament_id, b.code, b.name, b.abbrev, b.sort_order, b.chapter_count, ' +
        'COALESCE(SUM(c.verse_count), 0) AS verse_count ' +
        'FROM books b LEFT JOIN chapters c ON c.book_id = b.id ' +
        'GROUP BY b.id ORDER BY b.sort_order;'
      );
    },

    getBookById: function (bookId) {
      return BT.SQLiteClient.queryOne(
        'SELECT id, testament_id, code, name, abbrev, sort_order, chapter_count FROM books WHERE id = ?;',
        [Number(bookId)]
      );
    },

    getChaptersByBook: function (bookId) {
      return BT.SQLiteClient.query(
        'SELECT id, book_id, chapter_number, verse_count FROM chapters WHERE book_id = ? ORDER BY chapter_number;',
        [Number(bookId)]
      );
    },

    getChapterById: function (chapterId) {
      return BT.SQLiteClient.queryOne(
        'SELECT id, book_id, chapter_number, verse_count FROM chapters WHERE id = ?;',
        [Number(chapterId)]
      );
    },

    getStatuses: function () {
      return BT.SQLiteClient.query(
        'SELECT id, code, label FROM reading_statuses ORDER BY id;'
      );
    },

    getAllChaptersWithMeta: function () {
      return BT.SQLiteClient.query(
        'SELECT c.id, c.book_id, b.testament_id, c.chapter_number, c.verse_count ' +
        'FROM chapters c JOIN books b ON b.id = c.book_id ' +
        'ORDER BY b.sort_order, c.chapter_number;'
      );
    }
  };
})(window);
