/**
 * Cliente SQLite en el navegador (basado en sql-asm.js).
 * Administra la inicialización, consultas parametrizadas, exportación,
 * validación de respaldos y persistencia automática en IndexedDB.
 */
(function (global) {
  'use strict';

  var BT = (global.BibleTracker = global.BibleTracker || {});
  var SQLModule = null;
  var db = null;

  /** Convierte todas las filas de un statement preparado en un arreglo de objetos. */
  function rowsFromStmt(stmt) {
    var rows = [];
    while (stmt.step()) {
      rows.push(stmt.getAsObject());
    }
    stmt.free();
    return rows;
  }

  BT.SQLiteClient = {
    /** Inicializa el motor SQLite, carga los datos de IndexedDB o siembra la BD nueva. */
    init: function () {
      if (typeof global.initSqlJs !== 'function') {
        return Promise.reject(new Error('No se encontró sql-asm.js (initSqlJs).'));
      }
      return global.initSqlJs().then(function (SQL) {
        SQLModule = SQL;
        return BT.Persistence.load();
      }).then(function (savedBytes) {
        if (savedBytes && savedBytes.byteLength > 0) {
          db = new SQLModule.Database(savedBytes);
          db.run('PRAGMA foreign_keys = ON;');
          BT.Schema.apply(db);
          if (BT.SeedStrategies && BT.SeedStrategies.ensureDefault(db)) {
            return BT.SQLiteClient.persist();
          }
        } else {
          db = new SQLModule.Database();
          db.run('PRAGMA foreign_keys = ON;');
          BT.Schema.apply(db);
          BT.SeedCatalog.seed(db);
          if (BT.SeedStrategies) {
            BT.SeedStrategies.ensureDefault(db);
          }
          return BT.SQLiteClient.persist();
        }
      });
    },

    query: function (sql, params) {
      var stmt = db.prepare(sql);
      if (params && params.length) {
        stmt.bind(params);
      }
      return rowsFromStmt(stmt);
    },

    queryOne: function (sql, params) {
      var rows = this.query(sql, params);
      return rows.length ? rows[0] : null;
    },

    run: function (sql, params) {
      db.run(sql, params || []);
    },

    persist: function () {
      var bytes = db.export();
      return BT.Persistence.save(bytes);
    },

    exportBytes: function () {
      return db.export();
    },

    validateBackup: function (bytes) {
      if (!SQLModule) {
        throw new Error('Motor SQLite no inicializado.');
      }
      var tempDb = new SQLModule.Database(bytes);
      try {
        var metaStmt = tempDb.prepare('SELECT key, value FROM schema_meta;');
        var meta = rowsFromStmt(metaStmt);
        var map = {};
        meta.forEach(function (r) { map[r.key] = r.value; });
        if (!map.schema_version) {
          throw new Error('El archivo no contiene metadatos de esquema válidos.');
        }
        return map;
      } finally {
        tempDb.close();
      }
    },

    replaceWithBytes: function (bytes) {
      var newDb = new SQLModule.Database(bytes);
      newDb.run('PRAGMA foreign_keys = ON;');
      if (db) {
        db.close();
      }
      db = newDb;
      return this.persist();
    },

    getLastInsertId: function () {
      var row = this.queryOne('SELECT last_insert_rowid() AS id;');
      return row ? row.id : null;
    }
  };
})(window);
