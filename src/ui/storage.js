(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.ClueClinic = root.ClueClinic || {};
    Object.assign(root.ClueClinic, factory());
  }
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  var STORAGE_KEYS = {
    ROUNDS: 'clueclinic_daily_rounds_v1',
    STATS: 'clueclinic_stats_v1'
  };

  var memoryStore = Object.create(null);

  function safeGetItem(key) {
    try {
      if (typeof localStorage !== 'undefined' && localStorage !== null) {
        var val = localStorage.getItem(key);
        if (val !== null) {
          return val;
        }
      }
    } catch (_err) {
      // Restricted context fallback
    }
    return Object.prototype.hasOwnProperty.call(memoryStore, key) ? memoryStore[key] : null;
  }

  function safeSetItem(key, value) {
    memoryStore[key] = value;
    try {
      if (typeof localStorage !== 'undefined' && localStorage !== null) {
        localStorage.setItem(key, value);
      }
    } catch (_err) {
      // Restricted context fallback already updated in memoryStore
    }
  }

  function safeParseJson(raw, fallback) {
    if (typeof raw !== 'string' || !raw) {
      return fallback;
    }
    try {
      var parsed = JSON.parse(raw);
      return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed : fallback;
    } catch (_err) {
      return fallback;
    }
  }

  function getDefaultStats() {
    return {
      played: 0,
      won: 0,
      currentStreak: 0,
      maxStreak: 0,
      distribution: [0, 0, 0, 0, 0, 0],
      lastCompletedDate: null
    };
  }

  function normalizeStats(candidate) {
    var defaults = getDefaultStats();
    if (!candidate || typeof candidate !== 'object' || Array.isArray(candidate)) {
      return defaults;
    }

    var dist = defaults.distribution.slice();
    if (Array.isArray(candidate.distribution)) {
      for (var i = 0; i < 6; i++) {
        var n = Number(candidate.distribution[i]);
        dist[i] = Number.isFinite(n) && n >= 0 ? Math.floor(n) : 0;
      }
    }

    var played = Number(candidate.played);
    var won = Number(candidate.won);
    var currentStreak = Number(candidate.currentStreak);
    var maxStreak = Number(candidate.maxStreak);

    return {
      played: Number.isFinite(played) && played >= 0 ? Math.floor(played) : 0,
      won: Number.isFinite(won) && won >= 0 ? Math.floor(won) : 0,
      currentStreak: Number.isFinite(currentStreak) && currentStreak >= 0 ? Math.floor(currentStreak) : 0,
      maxStreak: Number.isFinite(maxStreak) && maxStreak >= 0 ? Math.floor(maxStreak) : 0,
      distribution: dist,
      lastCompletedDate: typeof candidate.lastCompletedDate === 'string' && candidate.lastCompletedDate
        ? candidate.lastCompletedDate
        : null
    };
  }

  function loadDailyRoundsMap() {
    var raw = safeGetItem(STORAGE_KEYS.ROUNDS);
    return safeParseJson(raw, {});
  }

  function loadDailyRound(dateKey) {
    if (typeof dateKey !== 'string' || !dateKey) {
      return null;
    }
    var roundsMap = loadDailyRoundsMap();
    var round = roundsMap[dateKey];
    if (!round || typeof round !== 'object' || Array.isArray(round)) {
      return null;
    }
    if (round.mode !== 'daily' || typeof round.targetId !== 'string') {
      return null;
    }
    return round;
  }

  function saveDailyRound(dateKey, state) {
    if (typeof dateKey !== 'string' || !dateKey) {
      return false;
    }
    if (!state || typeof state !== 'object' || state.mode !== 'daily') {
      return false;
    }
    var roundsMap = loadDailyRoundsMap();
    roundsMap[dateKey] = state;
    try {
      safeSetItem(STORAGE_KEYS.ROUNDS, JSON.stringify(roundsMap));
      return true;
    } catch (_err) {
      return false;
    }
  }

  function loadStats() {
    var raw = safeGetItem(STORAGE_KEYS.STATS);
    var parsed = safeParseJson(raw, null);
    return normalizeStats(parsed);
  }

  function saveStats(stats) {
    var normalized = normalizeStats(stats);
    try {
      safeSetItem(STORAGE_KEYS.STATS, JSON.stringify(normalized));
      return normalized;
    } catch (_err) {
      return normalized;
    }
  }

  return {
    STORAGE_KEYS: STORAGE_KEYS,
    getDefaultStats: getDefaultStats,
    loadDailyRound: loadDailyRound,
    saveDailyRound: saveDailyRound,
    loadStats: loadStats,
    saveStats: saveStats
  };
});
