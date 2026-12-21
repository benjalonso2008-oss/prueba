/**
 * Repositorio de estrategias de lectura (`reading_strategies`, `strategy_stages`, `strategy_books`).
 * Administra la creación, activación, consulta y eliminación de planes por etapas.
 */
(function (global) {
  'use strict';

  var BT = (global.BibleTracker = global.BibleTracker || {});

  BT.StrategyRepo = {
    /** Lista todas las estrategias, priorizando la activa al inicio. */
    list: function () {
      return BT.SQLiteClient.query(
        'SELECT id, name, description, is_active, created_at FROM reading_strategies ORDER BY is_active DESC, id ASC;'
      );
    },

    getActive: function () {
      return BT.SQLiteClient.queryOne(
        'SELECT id, name, description, is_active, created_at FROM reading_strategies WHERE is_active = 1 LIMIT 1;'
      ) || BT.SQLiteClient.queryOne(
        'SELECT id, name, description, is_active, created_at FROM reading_strategies ORDER BY id ASC LIMIT 1;'
      );
    },

    getById: function (id) {
      return BT.SQLiteClient.queryOne(
        'SELECT id, name, description, is_active, created_at FROM reading_strategies WHERE id = ?;',
        [Number(id)]
      );
    },

    getStagesWithBooks: function (strategyId) {
      var stages = BT.SQLiteClient.query(
        'SELECT id, strategy_id, stage_order, name FROM strategy_stages WHERE strategy_id = ? ORDER BY stage_order;',
        [Number(strategyId)]
      );
      var rows = BT.SQLiteClient.query(
        'SELECT sb.stage_id, sb.book_id, sb.sort_order, b.name AS book_name, b.abbrev, b.chapter_count ' +
        'FROM strategy_books sb ' +
        'JOIN strategy_stages st ON st.id = sb.stage_id ' +
        'JOIN books b ON b.id = sb.book_id ' +
        'WHERE st.strategy_id = ? ' +
        'ORDER BY st.stage_order, sb.sort_order;',
        [Number(strategyId)]
      );

      var byStage = {};
      for (var i = 0; i < rows.length; i++) {
        var r = rows[i];
        if (!byStage[r.stage_id]) byStage[r.stage_id] = [];
        byStage[r.stage_id].push(r);
      }

      return stages.map(function (st) {
        return {
          id: st.id,
          strategy_id: st.strategy_id,
          stage_order: st.stage_order,
          name: st.name,
          books: byStage[st.id] || []
        };
      });
    },

    setActive: function (strategyId) {
      BT.SQLiteClient.run('UPDATE reading_strategies SET is_active = 0;');
      BT.SQLiteClient.run('UPDATE reading_strategies SET is_active = 1 WHERE id = ?;', [Number(strategyId)]);
    },

    create: function (name, description, stages) {
      BT.SQLiteClient.run(
        'INSERT INTO reading_strategies (name, description, is_active, created_at) VALUES (?, ?, 0, ?);',
        [name, description || null, new Date().toISOString()]
      );
      var stratId = BT.SQLiteClient.getLastInsertId();

      for (var i = 0; i < stages.length; i++) {
        var st = stages[i];
        BT.SQLiteClient.run(
          'INSERT INTO strategy_stages (strategy_id, stage_order, name) VALUES (?, ?, ?);',
          [stratId, i + 1, st.name]
        );
        var stageId = BT.SQLiteClient.getLastInsertId();
        for (var j = 0; j < st.bookIds.length; j++) {
          BT.SQLiteClient.run(
            'INSERT INTO strategy_books (stage_id, book_id, sort_order) VALUES (?, ?, ?);',
            [stageId, Number(st.bookIds[j]), j + 1]
          );
        }
      }
      return stratId;
    },

    /** Actualiza el nombre y la descripción de una estrategia existente. */
    update: function (id, name, description) {
      BT.SQLiteClient.run(
        'UPDATE reading_strategies SET name = ?, description = ? WHERE id = ?;',
        [name, description || null, Number(id)]
      );
    },

    delete: function (strategyId) {
      BT.SQLiteClient.run('DELETE FROM reading_strategies WHERE id = ?;', [Number(strategyId)]);
    }
  };
})(window);
