(function (global) {
  'use strict';

  var BT = (global.BibleTracker = global.BibleTracker || {});
  var Config = BT.Config;

  function openIDB() {
    return new Promise(function (resolve, reject) {
      if (!global.indexedDB) {
        reject(new Error('IndexedDB no está disponible en este navegador.'));
        return;
      }
      var req = global.indexedDB.open(Config.IDB_NAME, 1);
      req.onupgradeneeded = function (e) {
        var db = e.target.result;
        if (!db.objectStoreNames.contains(Config.IDB_STORE)) {
          db.createObjectStore(Config.IDB_STORE);
        }
      };
      req.onsuccess = function (e) {
        resolve(e.target.result);
      };
      req.onerror = function () {
        reject(req.error || new Error('Error al abrir IndexedDB.'));
      };
    });
  }

  BT.Persistence = {
    load: function () {
      return openIDB().then(function (db) {
        return new Promise(function (resolve, reject) {
          var tx = db.transaction(Config.IDB_STORE, 'readonly');
          var store = tx.objectStore(Config.IDB_STORE);
          var req = store.get(Config.IDB_KEY);
          req.onsuccess = function () {
            db.close();
            resolve(req.result ? new Uint8Array(req.result) : null);
          };
          req.onerror = function () {
            db.close();
            reject(req.error || new Error('Error al leer la base de datos.'));
          };
        });
      });
    },

    save: function (uint8Array) {
      return openIDB().then(function (db) {
        return new Promise(function (resolve, reject) {
          var tx = db.transaction(Config.IDB_STORE, 'readwrite');
          var store = tx.objectStore(Config.IDB_STORE);
          var req = store.put(uint8Array, Config.IDB_KEY);
          req.onsuccess = function () {
            db.close();
            resolve(true);
          };
          req.onerror = function () {
            db.close();
            reject(req.error || new Error('Error al guardar la base de datos.'));
          };
        });
      });
    },

    clear: function () {
      return openIDB().then(function (db) {
        return new Promise(function (resolve, reject) {
          var tx = db.transaction(Config.IDB_STORE, 'readwrite');
          var store = tx.objectStore(Config.IDB_STORE);
          var req = store.delete(Config.IDB_KEY);
          req.onsuccess = function () {
            db.close();
            resolve(true);
          };
          req.onerror = function () {
            db.close();
            reject(req.error || new Error('Error al limpiar la base de datos.'));
          };
        });
      });
    }
  };
})(window);
