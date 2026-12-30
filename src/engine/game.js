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
  var MAX_GUESSES = 6;

  function findConditionById(id, conditions) {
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

  function createRoundState(params) {
    var opts = params || {};
    var condition = opts.condition;
    if (!condition || typeof condition.id !== 'string') {
      throw new Error('createRoundState requires a valid condition object.');
    }

    return {
      mode: opts.mode === 'practice' ? 'practice' : 'daily',
      dateKey: opts.dateKey || null,
      caseNumber: opts.caseNumber !== undefined ? opts.caseNumber : null,
      targetId: condition.id,
      guesses: [],
      cluesRevealed: 1,
      status: 'playing'
    };
  }

  function getVisibleClues(condition, cluesRevealed) {
    if (!condition || !Array.isArray(condition.clues)) {
      return [];
    }
    var count = typeof cluesRevealed === 'number' ? Math.floor(cluesRevealed) : 1;
    if (count < 0) {
      count = 0;
    }
    if (count > condition.clues.length) {
      count = condition.clues.length;
    }
    return condition.clues.slice(0, count);
  }

  function compareConditionAttributes(guessCondition, targetCondition) {
    if (!guessCondition || !targetCondition) {
      return {
        isExactMatch: false,
        bodySystemMatch: false,
        causeTypeMatch: false,
        contagiousMatch: false,
        sharedSymptoms: []
      };
    }

    var targetTags = Array.isArray(targetCondition.symptomTags) ? targetCondition.symptomTags : [];
    var guessTags = Array.isArray(guessCondition.symptomTags) ? guessCondition.symptomTags : [];
    var sharedSymptoms = [];

    for (var i = 0; i < guessTags.length; i++) {
      var tag = guessTags[i];
      if (targetTags.indexOf(tag) !== -1 && sharedSymptoms.indexOf(tag) === -1) {
        sharedSymptoms.push(tag);
      }
    }

    return {
      isExactMatch: guessCondition.id === targetCondition.id,
      bodySystemMatch: guessCondition.bodySystem === targetCondition.bodySystem,
      causeTypeMatch: guessCondition.causeType === targetCondition.causeType,
      contagiousMatch: guessCondition.contagious === targetCondition.contagious,
      sharedSymptoms: sharedSymptoms
    };
  }

  function submitGuess(state, guessId, conditions) {
    var list = Array.isArray(conditions) ? conditions : DEFAULT_CONDITIONS;

    if (!state || state.status !== 'playing') {
      return {
        state: state,
        outcome: state ? state.status : 'playing',
        error: 'ROUND_COMPLETE'
      };
    }

    var guessCondition = findConditionById(guessId, list);
    var targetCondition = findConditionById(state.targetId, list);

    if (!guessCondition || !targetCondition) {
      return {
        state: state,
        outcome: state.status,
        error: 'UNKNOWN_CONDITION'
      };
    }

    for (var i = 0; i < state.guesses.length; i++) {
      var existing = state.guesses[i];
      if (existing && existing.type === 'guess' && existing.conditionId === guessId) {
        return {
          state: state,
          outcome: state.status,
          error: 'DUPLICATE_GUESS'
        };
      }
    }

    var comparison = compareConditionAttributes(guessCondition, targetCondition);
    var guessRecord = {
      type: 'guess',
      conditionId: guessCondition.id,
      name: guessCondition.name,
      bodySystem: guessCondition.bodySystem,
      causeType: guessCondition.causeType,
      contagious: guessCondition.contagious,
      comparison: comparison
    };

    var nextGuesses = state.guesses.concat([guessRecord]);
    var nextStatus = 'playing';
    var nextCluesRevealed = state.cluesRevealed;

    if (guessId === state.targetId) {
      nextStatus = 'won';
    } else if (nextGuesses.length >= MAX_GUESSES) {
      nextStatus = 'lost';
      nextCluesRevealed = 5;
    } else {
      nextCluesRevealed = Math.min(5, nextGuesses.length + 1);
    }

    var nextState = {
      mode: state.mode,
      dateKey: state.dateKey,
      caseNumber: state.caseNumber,
      targetId: state.targetId,
      guesses: nextGuesses,
      cluesRevealed: nextCluesRevealed,
      status: nextStatus
    };

    return {
      state: nextState,
      outcome: nextStatus
    };
  }

  function skipForClue(state, conditions) {
    // Keep signature aligned with spec; conditions is unused here.
    void conditions;

    if (!state || state.status !== 'playing') {
      return {
        state: state,
        outcome: state ? state.status : 'playing',
        error: 'ROUND_COMPLETE'
      };
    }

    if (state.cluesRevealed >= 5) {
      return {
        state: state,
        outcome: state.status,
        error: 'ALL_CLUES_REVEALED'
      };
    }

    var skipRecord = {
      type: 'skip',
      label: 'Requested next clue'
    };

    var nextGuesses = state.guesses.concat([skipRecord]);
    var nextCluesRevealed = Math.min(5, state.cluesRevealed + 1);
    var nextStatus = nextGuesses.length >= MAX_GUESSES ? 'lost' : 'playing';

    var nextState = {
      mode: state.mode,
      dateKey: state.dateKey,
      caseNumber: state.caseNumber,
      targetId: state.targetId,
      guesses: nextGuesses,
      cluesRevealed: nextCluesRevealed,
      status: nextStatus
    };

    return {
      state: nextState,
      outcome: nextStatus
    };
  }

  function searchConditions(query, conditions, excludeIds) {
    if (typeof query !== 'string' || !query.trim()) {
      return [];
    }

    var list = Array.isArray(conditions) ? conditions : DEFAULT_CONDITIONS;
    var excluded = Array.isArray(excludeIds) ? excludeIds : [];
    var needle = query.trim().toLowerCase();

    var matches = [];

    for (var i = 0; i < list.length; i++) {
      var c = list[i];
      if (!c || excluded.indexOf(c.id) !== -1) {
        continue;
      }

      var nameLower = typeof c.name === 'string' ? c.name.toLowerCase() : '';
      var rank = -1;

      if (nameLower.indexOf(needle) === 0) {
        rank = 0;
      } else if (nameLower.indexOf(needle) !== -1) {
        rank = 1;
      } else if (Array.isArray(c.aliases)) {
        for (var a = 0; a < c.aliases.length; a++) {
          var aliasLower = typeof c.aliases[a] === 'string' ? c.aliases[a].toLowerCase() : '';
          if (!aliasLower) {
            continue;
          }
          if (aliasLower.indexOf(needle) === 0) {
            rank = 2;
            break;
          }
          if (aliasLower.indexOf(needle) !== -1) {
            rank = 3;
          }
        }
      }

      if (rank !== -1) {
        matches.push({ condition: c, rank: rank });
      }
    }

    matches.sort(function (a, b) {
      if (a.rank !== b.rank) {
        return a.rank - b.rank;
      }
      return a.condition.name.localeCompare(b.condition.name);
    });

    var result = [];
    for (var m = 0; m < matches.length; m++) {
      result.push(matches[m].condition);
    }
    return result;
  }

  function buildShareText(state, targetCondition) {
    void targetCondition;
    if (!state) {
      return '';
    }

    var header = state.mode === 'daily'
      ? 'ClueClinic — Case #' + state.caseNumber + ' (' + state.dateKey + ')'
      : 'ClueClinic — Practice Case';

    var resultLine = state.status === 'won'
      ? 'Solved in ' + state.guesses.length + '/' + MAX_GUESSES
      : 'Stumped (X/' + MAX_GUESSES + ')';

    var rows = [];
    var guesses = Array.isArray(state.guesses) ? state.guesses : [];
    for (var i = 0; i < guesses.length; i++) {
      var entry = guesses[i];
      if (!entry) {
        continue;
      }
      if (entry.type === 'skip') {
        rows.push('⏭️ Clue unlocked');
      } else if (entry.comparison) {
        var cmp = entry.comparison;
        rows.push(
          (cmp.bodySystemMatch ? '🟩' : '⬜') +
          (cmp.causeTypeMatch ? '🟩' : '⬜') +
          (cmp.contagiousMatch ? '🟩' : '⬜') +
          (cmp.isExactMatch ? ' 🎯' : '')
        );
      }
    }

    var footer = 'System · Cause · Contagious';
    return [header, resultLine].concat(rows, [footer]).join('\n');
  }

  function cloneStats(stats) {
    var base = stats || {};
    var dist = Array.isArray(base.distribution) && base.distribution.length === MAX_GUESSES
      ? base.distribution.slice()
      : [0, 0, 0, 0, 0, 0];

    return {
      played: typeof base.played === 'number' ? base.played : 0,
      won: typeof base.won === 'number' ? base.won : 0,
      currentStreak: typeof base.currentStreak === 'number' ? base.currentStreak : 0,
      maxStreak: typeof base.maxStreak === 'number' ? base.maxStreak : 0,
      distribution: dist,
      lastCompletedDate: base.lastCompletedDate || null
    };
  }

  function parseUtcDay(dateKey) {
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

    return Math.floor(ms / 86400000);
  }

  function updateStatsAfterRound(stats, state) {
    var next = cloneStats(stats);

    if (!state || state.mode !== 'daily' || state.status === 'playing') {
      return next;
    }

    if (state.dateKey && next.lastCompletedDate === state.dateKey) {
      return next;
    }

    next.played += 1;

    if (state.status === 'won') {
      next.won += 1;
      var guessCount = Array.isArray(state.guesses) ? state.guesses.length : 0;
      if (guessCount >= 1 && guessCount <= MAX_GUESSES) {
        next.distribution[guessCount - 1] += 1;
      }
    }

    var curDay = parseUtcDay(state.dateKey);
    var prevDay = parseUtcDay(next.lastCompletedDate);

    if (prevDay === null) {
      next.lastCompletedDate = state.dateKey || next.lastCompletedDate;
      if (state.status === 'won') {
        next.currentStreak = 1;
        if (next.currentStreak > next.maxStreak) {
          next.maxStreak = next.currentStreak;
        }
      } else {
        next.currentStreak = 0;
      }
    } else if (curDay !== null) {
      var dayDiff = curDay - prevDay;
      if (dayDiff >= 1) {
        next.lastCompletedDate = state.dateKey;
        if (state.status === 'won') {
          next.currentStreak = (dayDiff === 1) ? next.currentStreak + 1 : 1;
          if (next.currentStreak > next.maxStreak) {
            next.maxStreak = next.currentStreak;
          }
        } else {
          next.currentStreak = 0;
        }
      }
      // If dayDiff < 0 (past archive date), leave currentStreak, maxStreak, and lastCompletedDate untouched.
    }

    return next;
  }

  return {
    MAX_GUESSES: MAX_GUESSES,
    createRoundState: createRoundState,
    getVisibleClues: getVisibleClues,
    compareConditionAttributes: compareConditionAttributes,
    submitGuess: submitGuess,
    skipForClue: skipForClue,
    searchConditions: searchConditions,
    buildShareText: buildShareText,
    updateStatsAfterRound: updateStatsAfterRound
  };
});
