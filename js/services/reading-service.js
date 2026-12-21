/**
 * Servicio de aplicación para la gestión de registros de lectura y cálculo de progreso.
 * Coordina validación de dominio, persistencia en IndexedDB y emisión de eventos `data:changed`.
 */
(function (global) {
  'use strict';

  var BT = (global.BibleTracker = global.BibleTracker || {});

  /** Valida los datos ingresados por el usuario y construye el objeto listo para SQLite. */
  function validateAndBuild(input) {
    var book = BT.CatalogRepo.getBookById(input.book_id);
    if (!book) throw new Error('Selecciona un libro válido.');

    var chapter = BT.CatalogRepo.getChapterById(input.chapter_id);
    if (!chapter || chapter.book_id !== book.id) {
      throw new Error('Selecciona un capítulo válido para el libro elegido.');
    }

    var rangeError = BT.ReferenceParser.validateRange(
      input.verse_start,
      input.verse_end,
      chapter.verse_count
    );
    if (rangeError) throw new Error(rangeError);

    var dateError = BT.ReferenceParser.validateDateISO(input.read_date);
    if (dateError) throw new Error(dateError);

    var vStart = Number(input.verse_start);
    var vEnd = Number(input.verse_end);
    var refText = BT.ReferenceParser.format(book.name, chapter.chapter_number, vStart, vEnd);

    return {
      book_id: book.id,
      chapter_id: chapter.id,
      verse_start: vStart,
      verse_end: vEnd,
      reference_text: refText,
      read_date: input.read_date,
      status_id: Number(input.status_id || 1),
      notes: (input.notes || '').trim() || null
    };
  }

  BT.ReadingService = {
    createLog: function (input) {
      var entry = validateAndBuild(input);
      entry.created_at = new Date().toISOString();
      var id = BT.ReadingRepo.create(entry);
      return BT.SQLiteClient.persist().then(function () {
        BT.Events.emit('data:changed', { action: 'create', id: id });
        return id;
      });
    },

    updateLog: function (id, input) {
      var entry = validateAndBuild(input);
      entry.updated_at = new Date().toISOString();
      BT.ReadingRepo.update(id, entry);
      return BT.SQLiteClient.persist().then(function () {
        BT.Events.emit('data:changed', { action: 'update', id: id });
        return id;
      });
    },

    deleteLog: function (id) {
      BT.ReadingRepo.delete(id);
      return BT.SQLiteClient.persist().then(function () {
        BT.Events.emit('data:changed', { action: 'delete', id: id });
        return true;
      });
    },

    listLogs: function (filters) {
      return BT.ReadingRepo.list(filters);
    },

    getProgressSnapshot: function () {
      var chapters = BT.CatalogRepo.getAllChaptersWithMeta();
      var ranges = BT.ReadingRepo.getAllRanges();
      return BT.ProgressEngine.computeAll(chapters, ranges);
    }
  };
})(window);
