(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory(require('../data/conditions.js'));
  } else {
    root.ClueClinic = root.ClueClinic || {};
    Object.assign(root.ClueClinic, factory(root.ClueClinic));
  }
})(typeof globalThis !== 'undefined' ? globalThis : this, function (deps) {
  'use strict';

  var DEFAULT_CONDITIONS = (deps && Array.isArray(deps.CONDITIONS)) ? deps.CONDITIONS : [];
  var EPOCH_DATE = '2026-01-01';
  var MS_PER_DAY = 86400000;

  function pad2(n) {
    return n < 10 ? '0' + n : String(n);
  }

  function formatLocalDate(date) {
    var d = (date instanceof Date && !isNaN(date.getTime())) ? date : new Date();
    var year = d.getFullYear();
    var month = pad2(d.getMonth() + 1);
    var day = pad2(d.getDate());
    return year + '-' + month + '-' + day;
  }

  function parseDateKey(dateKey) {
    if (typeof dateKey !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(dateKey)) {
      return null;
    }
    var parts = dateKey.split('-');
    var y = Number(parts[0]);
    var m = Number(parts[1]);
    var day = Number(parts[2]);

    var ms = Date.UTC(y, m - 1, day);
    var d = new Date(ms);

    if (
      d.getUTCFullYear() !== y ||
      d.getUTCMonth() !== m - 1 ||
      d.getUTCDate() !== day
    ) {
      return null;
    }

    return Math.floor(ms / MS_PER_DAY);
  }

  function getDayIndex(dateKey, epoch) {
    if (epoch === undefined) {
      epoch = EPOCH_DATE;
    }
    var targetDay = parseDateKey(dateKey);
    var epochDay = parseDateKey(epoch);
    if (targetDay === null || epochDay === null) {
      return null;
    }
    return targetDay - epochDay;
  }

  function createMulberry32(seed) {
    var a = seed >>> 0;
    return function () {
      a = (a + 0x6D2B79F5) | 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function getDailyScheduleOrder(conditions) {
    var list = Array.isArray(conditions) ? conditions : DEFAULT_CONDITIONS;
    if (list.length === 0) {
      return [];
    }

    var ids = [];
    for (var i = 0; i < list.length; i++) {
      if (list[i] && typeof list[i].id === 'string') {
        ids.push(list[i].id);
      }
    }

    var rand = createMulberry32(20260101);
    for (var j = ids.length - 1; j > 0; j--) {
      var k = Math.floor(rand() * (j + 1));
      var tmp = ids[j];
      ids[j] = ids[k];
      ids[k] = tmp;
    }

    return ids;
  }

  function getCaseById(id, conditions) {
    var list = Array.isArray(conditions) ? conditions : DEFAULT_CONDITIONS;
    if (typeof id !== 'string' || !id) {
      return null;
    }
    for (var i = 0; i < list.length; i++) {
      if (list[i] && list[i].id === id) {
        return list[i];
      }
    }
    return null;
  }

  function getDailyCase(dateKey, conditions) {
    var list = Array.isArray(conditions) ? conditions : DEFAULT_CONDITIONS;
    var resolvedDateKey = (parseDateKey(dateKey) !== null) ? dateKey : formatLocalDate();
    var dayIndex = getDayIndex(resolvedDateKey);
    var caseNumber = Math.max(1, dayIndex + 1);

    if (list.length === 0) {
      return {
        caseNumber: caseNumber,
        dateKey: resolvedDateKey,
        condition: null
      };
    }

    var order = getDailyScheduleOrder(list);
    var len = order.length;
    var scheduleIndex = ((dayIndex % len) + len) % len;
    var condition = getCaseById(order[scheduleIndex], list);

    return {
      caseNumber: caseNumber,
      dateKey: resolvedDateKey,
      condition: condition
    };
  }

  return {
    EPOCH_DATE: EPOCH_DATE,
    formatLocalDate: formatLocalDate,
    parseDateKey: parseDateKey,
    getDayIndex: getDayIndex,
    getDailyScheduleOrder: getDailyScheduleOrder,
    getDailyCase: getDailyCase,
    getCaseById: getCaseById
  };
});
