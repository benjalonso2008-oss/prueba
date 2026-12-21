/**
 * Servicio de aplicación para estrategias y planes de lectura por etapas.
 * Calcula el avance por etapa/libro, determina la siguiente lectura pendiente
 * y coordina la persistencia y notificación de cambios.
 */
(function (global) {
  'use strict';

  var BT = (global.BibleTracker = global.BibleTracker || {});

  /** Calcula un porcentaje redondeado a 1 decimal. */
  function pct(part, total) {
    if (!total) return 0;
    return Math.round((part / total) * 1000) / 10;
  }

  BT.StrategyService = {
    listStrategies: function () {
      return BT.StrategyRepo.list();
    },

    getActiveStrategyProgress: function (snapshot) {
      var active = BT.StrategyRepo.getActive();
      if (!active) return null;

      snapshot = snapshot || BT.ReadingService.getProgressSnapshot();
      var stages = BT.StrategyRepo.getStagesWithBooks(active.id);
      var nextPending = null;

      var enrichedStages = stages.map(function (st) {
        var readVerses = 0;
        var totalVerses = 0;
        var completedChapters = 0;
        var totalChapters = 0;

        var books = st.books.map(function (b) {
          var bp = snapshot.byBook[b.book_id] || {
            readVerses: 0,
            totalVerses: 0,
            completedChapters: 0,
            totalChapters: b.chapter_count,
            versePercent: 0
          };
          readVerses += bp.readVerses;
          totalVerses += bp.totalVerses;
          completedChapters += bp.completedChapters;
          totalChapters += bp.totalChapters;

          var isComplete = bp.totalChapters > 0 && bp.completedChapters >= bp.totalChapters;
          if (!nextPending && !isComplete) {
            var chapters = BT.CatalogRepo.getChaptersByBook(b.book_id);
            var nextChapter = null;
            for (var c = 0; c < chapters.length; c++) {
              var cp = snapshot.byChapter[chapters[c].id];
              if (!cp || !cp.completed) {
                nextChapter = {
                  chapterId: chapters[c].id,
                  chapterNumber: chapters[c].chapter_number,
                  readVerses: cp ? cp.readVerses : 0,
                  totalVerses: chapters[c].verse_count
                };
                break;
              }
            }
            nextPending = {
              stageName: st.name,
              bookId: b.book_id,
              bookName: b.book_name,
              nextChapter: nextChapter
            };
          }

          return {
            bookId: b.book_id,
            bookName: b.book_name,
            abbrev: b.abbrev,
            chapterCount: b.chapter_count,
            readVerses: bp.readVerses,
            totalVerses: bp.totalVerses,
            completedChapters: bp.completedChapters,
            totalChapters: bp.totalChapters,
            versePercent: bp.versePercent,
            completed: isComplete
          };
        });

        return {
          id: st.id,
          name: st.name,
          stageOrder: st.stage_order,
          readVerses: readVerses,
          totalVerses: totalVerses,
          completedChapters: completedChapters,
          totalChapters: totalChapters,
          versePercent: pct(readVerses, totalVerses),
          books: books
        };
      });

      return {
        strategy: active,
        stages: enrichedStages,
        nextPending: nextPending
      };
    },

    activateStrategy: function (strategyId) {
      var target = BT.StrategyRepo.getById(strategyId);
      if (!target) throw new Error('Estrategia no encontrada.');
      BT.StrategyRepo.setActive(strategyId);
      return BT.SQLiteClient.persist().then(function () {
        BT.Events.emit('data:changed', { action: 'strategy_activate', id: strategyId });
        return target;
      });
    },

    createStrategy: function (name, description, stages) {
      name = (name || '').trim();
      if (!name) throw new Error('Ingresa un nombre para la estrategia.');
      if (!stages || !stages.length) throw new Error('Agrega al menos una etapa con libros.');

      var id = BT.StrategyRepo.create(name, (description || '').trim(), stages);
      return BT.SQLiteClient.persist().then(function () {
        BT.Events.emit('data:changed', { action: 'strategy_create', id: id });
        return id;
      });
    },

    /** Actualiza el nombre y la descripción de una estrategia, persiste y notifica cambios. */
    updateStrategy: function (strategyId, name, description) {
      name = (name || '').trim();
      if (!name) throw new Error('Ingresa un nombre para la estrategia.');
      var target = BT.StrategyRepo.getById(strategyId);
      if (!target) throw new Error('Estrategia no encontrada.');
      BT.StrategyRepo.update(strategyId, name, (description || '').trim());
      return BT.SQLiteClient.persist().then(function () {
        BT.Events.emit('data:changed', { action: 'strategy_update', id: strategyId });
        return true;
      });
    },

    deleteStrategy: function (strategyId) {
      var all = BT.StrategyRepo.list();
      if (all.length <= 1) {
        throw new Error('No puedes eliminar la única estrategia existente.');
      }
      var target = BT.StrategyRepo.getById(strategyId);
      if (!target) throw new Error('Estrategia no encontrada.');
      BT.StrategyRepo.delete(strategyId);
      if (target.is_active) {
        var remaining = BT.StrategyRepo.list();
        if (remaining.length) BT.StrategyRepo.setActive(remaining[0].id);
      }
      return BT.SQLiteClient.persist().then(function () {
        BT.Events.emit('data:changed', { action: 'strategy_delete', id: strategyId });
        return true;
      });
    }
  };
})(window);
