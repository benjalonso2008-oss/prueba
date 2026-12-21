/**
 * Utilidades de dominio para formatear y validar referencias bíblicas y fechas ISO.
 */
(function (global) {
  'use strict';

  var BT = (global.BibleTracker = global.BibleTracker || {});

  BT.ReferenceParser = {
    /** Formatea una referencia legible, ej. "Juan 3:16" o "Génesis 1:1-31". */
    format: function (bookName, chapterNumber, verseStart, verseEnd) {
      if (verseStart === verseEnd) {
        return bookName + ' ' + chapterNumber + ':' + verseStart;
      }
      return bookName + ' ' + chapterNumber + ':' + verseStart + '-' + verseEnd;
    },

    /** Valida que el rango de versículos sea entero, coherente y esté dentro del capítulo. */
    validateRange: function (verseStart, verseEnd, maxVerses) {
      var start = Number(verseStart);
      var end = Number(verseEnd);
      if (!Number.isInteger(start) || !Number.isInteger(end)) {
        return 'Los versículos deben ser números enteros.';
      }
      if (start < 1) {
        return 'El versículo inicial debe ser mayor o igual a 1.';
      }
      if (end < start) {
        return 'El versículo final no puede ser menor que el inicial.';
      }
      if (end > maxVerses) {
        return 'El capítulo solo tiene ' + maxVerses + ' versículos.';
      }
      return null;
    },

    validateDateISO: function (dateStr) {
      if (!/^\d{4}-\d{2}-\d{2}$/.test(dateStr || '')) {
        return 'La fecha debe tener formato válido (YYYY-MM-DD).';
      }
      var d = new Date(dateStr + 'T00:00:00');
      if (isNaN(d.getTime())) {
        return 'La fecha ingresada no es válida.';
      }
      return null;
    }
  };
})(window);
