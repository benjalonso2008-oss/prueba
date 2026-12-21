/**
 * Definición del esquema relacional SQLite de la aplicación.
 * Mantiene separados el catálogo bíblico (testaments, books, chapters),
 * los registros personales (reading_logs), metadatos y estrategias de lectura.
 */
(function (global) {
  'use strict';

  var BT = (global.BibleTracker = global.BibleTracker || {});
  var Config = BT.Config;

  BT.Schema = {
    /** Crea las tablas, índices y datos base necesarios de forma idempotente. */
    apply: function (db) {
      db.run(
        'CREATE TABLE IF NOT EXISTS testaments (' +
          'id INTEGER PRIMARY KEY,' +
          'code TEXT NOT NULL UNIQUE,' +
          'name TEXT NOT NULL,' +
          'sort_order INTEGER NOT NULL' +
        ');'
      );

      db.run(
        'CREATE TABLE IF NOT EXISTS books (' +
          'id INTEGER PRIMARY KEY,' +
          'testament_id INTEGER NOT NULL REFERENCES testaments(id),' +
          'code TEXT NOT NULL UNIQUE,' +
          'name TEXT NOT NULL,' +
          'abbrev TEXT NOT NULL,' +
          'sort_order INTEGER NOT NULL,' +
          'chapter_count INTEGER NOT NULL' +
        ');'
      );

      db.run(
        'CREATE TABLE IF NOT EXISTS chapters (' +
          'id INTEGER PRIMARY KEY,' +
          'book_id INTEGER NOT NULL REFERENCES books(id),' +
          'chapter_number INTEGER NOT NULL,' +
          'verse_count INTEGER NOT NULL,' +
          'UNIQUE(book_id, chapter_number)' +
        ');'
      );

      db.run(
        'CREATE TABLE IF NOT EXISTS reading_statuses (' +
          'id INTEGER PRIMARY KEY,' +
          'code TEXT NOT NULL UNIQUE,' +
          'label TEXT NOT NULL' +
        ');'
      );

      db.run(
        'CREATE TABLE IF NOT EXISTS reading_logs (' +
          'id INTEGER PRIMARY KEY AUTOINCREMENT,' +
          'book_id INTEGER NOT NULL REFERENCES books(id),' +
          'chapter_id INTEGER NOT NULL REFERENCES chapters(id),' +
          'verse_start INTEGER NOT NULL CHECK (verse_start >= 1),' +
          'verse_end INTEGER NOT NULL CHECK (verse_end >= verse_start),' +
          'reference_text TEXT NOT NULL,' +
          'read_date TEXT NOT NULL,' +
          'status_id INTEGER NOT NULL REFERENCES reading_statuses(id),' +
          'notes TEXT,' +
          'created_at TEXT NOT NULL,' +
          'updated_at TEXT' +
        ');'
      );

      db.run('CREATE INDEX IF NOT EXISTS idx_reading_logs_chapter ON reading_logs(chapter_id);');
      db.run('CREATE INDEX IF NOT EXISTS idx_reading_logs_date ON reading_logs(read_date DESC);');

      db.run(
        'CREATE TABLE IF NOT EXISTS schema_meta (' +
          'key TEXT PRIMARY KEY,' +
          'value TEXT NOT NULL' +
        ');'
      );

      db.run(
        'INSERT OR IGNORE INTO schema_meta (key, value) VALUES (?, ?), (?, ?);',
        ['schema_version', Config.SCHEMA_VERSION, 'canon_version', Config.CANON_VERSION]
      );

      db.run(
        'INSERT OR IGNORE INTO reading_statuses (id, code, label) VALUES ' +
          '(1, "READ", "Leído"), ' +
          '(2, "IN_PROGRESS", "En progreso"), ' +
          '(3, "REREAD", "Relectura");'
      );

      db.run(
        'CREATE TABLE IF NOT EXISTS reading_strategies (' +
          'id INTEGER PRIMARY KEY AUTOINCREMENT,' +
          'name TEXT NOT NULL,' +
          'description TEXT,' +
          'is_active INTEGER NOT NULL DEFAULT 0,' +
          'created_at TEXT NOT NULL' +
        ');'
      );

      db.run(
        'CREATE TABLE IF NOT EXISTS strategy_stages (' +
          'id INTEGER PRIMARY KEY AUTOINCREMENT,' +
          'strategy_id INTEGER NOT NULL REFERENCES reading_strategies(id) ON DELETE CASCADE,' +
          'stage_order INTEGER NOT NULL,' +
          'name TEXT NOT NULL' +
        ');'
      );

      db.run(
        'CREATE TABLE IF NOT EXISTS strategy_books (' +
          'id INTEGER PRIMARY KEY AUTOINCREMENT,' +
          'stage_id INTEGER NOT NULL REFERENCES strategy_stages(id) ON DELETE CASCADE,' +
          'book_id INTEGER NOT NULL REFERENCES books(id),' +
          'sort_order INTEGER NOT NULL,' +
          'UNIQUE(stage_id, book_id)' +
        ');'
      );
    }
  };
})(window);
