/**
 * Configuración global de la aplicación Seguimiento de Lectura Bíblica.
 * Centraliza constantes de versión, canon bíblico, IndexedDB y prefijo de respaldos.
 */
(function (global) {
  'use strict';

  var BT = (global.BibleTracker = global.BibleTracker || {});

  BT.Config = {
    APP_NAME: 'Seguimiento de Lectura Bíblica',
    SCHEMA_VERSION: '1',
    CANON_VERSION: 'RVR1960',
    IDB_NAME: 'BibleTrackerDB',
    IDB_STORE: 'sqlite_files',
    IDB_KEY: 'main_db',
    BACKUP_PREFIX: 'biblia-respaldo'
  };
})(window);
