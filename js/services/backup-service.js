/**
 * Servicio de exportación e importación de respaldos SQLite locales (.sqlite).
 * Permite descargar una copia de seguridad o restaurarla validando su esquema.
 */
(function (global) {
  'use strict';

  var BT = (global.BibleTracker = global.BibleTracker || {});

  BT.BackupService = {
    /** Exporta la base SQLite actual como un archivo `.sqlite` descargable. */
    exportDatabase: function () {
      var bytes = BT.SQLiteClient.exportBytes();
      var blob = new Blob([bytes], { type: 'application/x-sqlite3' });
      var url = URL.createObjectURL(blob);
      var today = new Date().toISOString().slice(0, 10);
      var filename = BT.Config.BACKUP_PREFIX + '-' + today + '.sqlite';

      var a = document.createElement('a');
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      setTimeout(function () {
        URL.revokeObjectURL(url);
      }, 1000);

      return filename;
    },

    importDatabaseFile: function (file) {
      return new Promise(function (resolve, reject) {
        if (!file) {
          reject(new Error('No se seleccionó ningún archivo.'));
          return;
        }
        var reader = new FileReader();
        reader.onload = function (e) {
          try {
            var bytes = new Uint8Array(e.target.result);
            var meta = BT.SQLiteClient.validateBackup(bytes);
            BT.SQLiteClient.replaceWithBytes(bytes).then(function () {
              BT.Events.emit('data:changed', { action: 'import', meta: meta });
              resolve(meta);
            }).catch(reject);
          } catch (err) {
            reject(err);
          }
        };
        reader.onerror = function () {
          reject(new Error('Error al leer el archivo seleccionado.'));
        };
        reader.readAsArrayBuffer(file);
      });
    }
  };
})(window);
