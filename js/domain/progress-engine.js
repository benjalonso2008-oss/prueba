/**
 * Motor de cálculo de progreso bíblico sin doble conteo.
 * Fusiona intervalos de versículos solapados o contiguos para obtener
 * el progreso real por capítulo, libro, testamento y Biblia completa.
 */
(function (global) {
  'use strict';

  var BT = (global.BibleTracker = global.BibleTracker || {});

  /** Fusiona intervalos [inicio, fin] solapados o adyacentes en rangos disjuntos. */
  function mergeIntervals(intervals) {
    if (!intervals || !intervals.length) return [];
    var sorted = intervals.slice().sort(function (a, b) {
      return a[0] - b[0] || a[1] - b[1];
    });
    var merged = [sorted[0].slice()];
    for (var i = 1; i < sorted.length; i++) {
      var last = merged[merged.length - 1];
      var cur = sorted[i];
      if (cur[0] <= last[1] + 1) {
        if (cur[1] > last[1]) last[1] = cur[1];
      } else {
        merged.push(cur.slice());
      }
    }
    return merged;
  }

  function countUniqueVerses(intervals) {
    var merged = mergeIntervals(intervals);
    var total = 0;
    for (var i = 0; i < merged.length; i++) {
      total += merged[i][1] - merged[i][0] + 1;
    }
    return { uniqueVerses: total, merged: merged };
  }

  function pct(part, total) {
    if (!total) return 0;
    return Math.round((part / total) * 1000) / 10;
  }

  BT.ProgressEngine = {
    mergeIntervals: mergeIntervals,
    countUniqueVerses: countUniqueVerses,

    computeAll: function (chapters, ranges) {
      var rangesByChapter = {};
      for (var i = 0; i < ranges.length; i++) {
        var r = ranges[i];
        if (!rangesByChapter[r.chapter_id]) rangesByChapter[r.chapter_id] = [];
        rangesByChapter[r.chapter_id].push([r.verse_start, r.verse_end]);
      }

      var bible = { readVerses: 0, totalVerses: 0, completedChapters: 0, totalChapters: 0 };
      var byTestament = {};
      var byBook = {};
      var byChapter = {};

      for (var j = 0; j < chapters.length; j++) {
        var ch = chapters[j];
        var res = countUniqueVerses(rangesByChapter[ch.id] || []);
        var isCompleted = res.uniqueVerses >= ch.verse_count && ch.verse_count > 0;

        byChapter[ch.id] = {
          chapterId: ch.id,
          bookId: ch.book_id,
          chapterNumber: ch.chapter_number,
          readVerses: res.uniqueVerses,
          totalVerses: ch.verse_count,
          percent: pct(res.uniqueVerses, ch.verse_count),
          completed: isCompleted,
          intervals: res.merged
        };

        if (!byBook[ch.book_id]) {
          byBook[ch.book_id] = { readVerses: 0, totalVerses: 0, completedChapters: 0, totalChapters: 0 };
        }
        if (!byTestament[ch.testament_id]) {
          byTestament[ch.testament_id] = { readVerses: 0, totalVerses: 0, completedChapters: 0, totalChapters: 0 };
        }

        byBook[ch.book_id].readVerses += res.uniqueVerses;
        byBook[ch.book_id].totalVerses += ch.verse_count;
        byBook[ch.book_id].totalChapters += 1;
        if (isCompleted) byBook[ch.book_id].completedChapters += 1;

        byTestament[ch.testament_id].readVerses += res.uniqueVerses;
        byTestament[ch.testament_id].totalVerses += ch.verse_count;
        byTestament[ch.testament_id].totalChapters += 1;
        if (isCompleted) byTestament[ch.testament_id].completedChapters += 1;

        bible.readVerses += res.uniqueVerses;
        bible.totalVerses += ch.verse_count;
        bible.totalChapters += 1;
        if (isCompleted) bible.completedChapters += 1;
      }

      bible.versePercent = pct(bible.readVerses, bible.totalVerses);
      bible.chapterPercent = pct(bible.completedChapters, bible.totalChapters);

      Object.keys(byTestament).forEach(function (tid) {
        var t = byTestament[tid];
        t.versePercent = pct(t.readVerses, t.totalVerses);
        t.chapterPercent = pct(t.completedChapters, t.totalChapters);
      });

      Object.keys(byBook).forEach(function (bid) {
        var b = byBook[bid];
        b.versePercent = pct(b.readVerses, b.totalVerses);
        b.chapterPercent = pct(b.completedChapters, b.totalChapters);
      });

      return {
        bible: bible,
        byTestament: byTestament,
        byBook: byBook,
        byChapter: byChapter
      };
    }
  };
})(window);
