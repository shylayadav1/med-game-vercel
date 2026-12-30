'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');

const { CONDITIONS } = require('../src/data/conditions.js');
const {
  EPOCH_DATE,
  formatLocalDate,
  parseDateKey,
  getDayIndex,
  getDailyScheduleOrder,
  getDailyCase,
  getCaseById
} = require('../src/engine/daily.js');
const {
  MAX_GUESSES,
  createRoundState,
  getVisibleClues,
  compareConditionAttributes,
  submitGuess,
  skipForClue,
  searchConditions,
  buildShareText,
  updateStatsAfterRound
} = require('../src/engine/game.js');
const {
  STORAGE_KEYS,
  getDefaultStats,
  loadDailyRound,
  saveDailyRound,
  loadStats,
  saveStats
} = require('../src/ui/storage.js');

// ------------------------
// daily.js tests
// ------------------------
test('daily.js date parsing and calendar validation reject invalid dates like 2026-02-30', () => {
  assert.equal(EPOCH_DATE, '2026-01-01');
  assert.equal(formatLocalDate(new Date(2026, 11, 16)), '2026-12-16');

  assert.equal(parseDateKey('2026-02-30'), null);
  assert.equal(parseDateKey('2025-02-29'), null);
  assert.notEqual(parseDateKey('2024-02-29'), null);
  assert.equal(parseDateKey('2026-2-1'), null);
  assert.equal(parseDateKey('not-a-date'), null);
  assert.equal(parseDateKey(null), null);

  assert.equal(getDayIndex('2026-01-01'), 0);
  assert.equal(getDayIndex('2026-01-02'), 1);
  assert.equal(getDayIndex('2025-12-31'), -1);
  assert.equal(getDayIndex('2026-02-30'), null);
});

test('daily.js schedule order is deterministic, complete, and wraps safely across dates', () => {
  const order1 = getDailyScheduleOrder(CONDITIONS);
  const order2 = getDailyScheduleOrder(CONDITIONS);

  assert.deepEqual(order1, order2);
  assert.equal(order1.length, CONDITIONS.length);
  assert.equal(new Set(order1).size, CONDITIONS.length);

  const alphabetical = CONDITIONS.map((c) => c.id);
  assert.notDeepEqual(order1, alphabetical);

  const day1 = getDailyCase('2026-01-01', CONDITIONS);
  assert.equal(day1.caseNumber, 1);
  assert.equal(day1.dateKey, '2026-01-01');
  assert.equal(day1.condition.id, order1[0]);

  const dec16 = getDailyCase('2026-12-16', CONDITIONS);
  assert.equal(dec16.caseNumber, 350);
  assert.equal(dec16.dateKey, '2026-12-16');
  assert.ok(dec16.condition && dec16.condition.id);

  // Same date returns identical case
  assert.equal(getDailyCase('2026-12-16', CONDITIONS).condition.id, dec16.condition.id);

  // Past date before epoch wraps without crashing
  const past = getDailyCase('2025-12-31', CONDITIONS);
  assert.equal(past.caseNumber, 1);
  assert.equal(past.condition.id, order1[order1.length - 1]);

  // Invalid dateKey falls back safely to today's dateKey
  const fallback = getDailyCase('2026-02-30', CONDITIONS);
  assert.equal(fallback.dateKey, formatLocalDate());
  assert.ok(fallback.condition);

  assert.equal(getCaseById('asthma', CONDITIONS).name, 'Asthma');
  assert.equal(getCaseById('nonexistent-case', CONDITIONS), null);
});

// ------------------------
// game.js tests
// ------------------------
test('game.js clue progression, guess evaluation, duplicate rejection, and win/loss transitions', () => {
  assert.equal(MAX_GUESSES, 6);

  const target = getCaseById('asthma', CONDITIONS);
  const wrong1 = getCaseById('common-cold', CONDITIONS);
  const wrong2 = getCaseById('hay-fever', CONDITIONS);
  const wrong3 = getCaseById('strep-throat', CONDITIONS);
  const wrong4 = getCaseById('croup', CONDITIONS);
  const wrong5 = getCaseById('flu', CONDITIONS);
  const wrong6 = getCaseById('migraine', CONDITIONS);

  assert.throws(() => createRoundState({}), /valid condition/);

  let state = createRoundState({
    mode: 'daily',
    dateKey: '2026-12-16',
    caseNumber: 350,
    condition: target
  });

  assert.equal(state.cluesRevealed, 1);
  assert.equal(getVisibleClues(target, state.cluesRevealed).length, 1);

  // Compare attributes check
  const cmp = compareConditionAttributes(wrong1, target);
  assert.equal(cmp.isExactMatch, false);
  assert.equal(cmp.bodySystemMatch, true); // both Respiratory
  assert.equal(cmp.causeTypeMatch, false); // Viral vs Allergy / Immune
  assert.equal(cmp.contagiousMatch, false); // true vs false
  assert.deepEqual(cmp.sharedSymptoms, ['Cough']);

  // Submit wrong guess -> unlocks Clue 2
  let res = submitGuess(state, wrong1.id, CONDITIONS);
  assert.equal(res.error, undefined);
  assert.equal(res.outcome, 'playing');
  state = res.state;
  assert.equal(state.guesses.length, 1);
  assert.equal(state.cluesRevealed, 2);

  // Duplicate guess rejected without incrementing guesses or clues
  const dupRes = submitGuess(state, wrong1.id, CONDITIONS);
  assert.equal(dupRes.error, 'DUPLICATE_GUESS');
  assert.equal(dupRes.state.guesses.length, 1);
  assert.equal(dupRes.state.cluesRevealed, 2);

  // Unknown condition rejected
  const unkRes = submitGuess(state, 'not-a-disease', CONDITIONS);
  assert.equal(unkRes.error, 'UNKNOWN_CONDITION');

  // Winning on guess 2
  const winRes = submitGuess(state, target.id, CONDITIONS);
  assert.equal(winRes.outcome, 'won');
  assert.equal(winRes.state.status, 'won');
  assert.equal(winRes.state.guesses.length, 2);

  // Guessing after round complete rejected
  const afterWin = submitGuess(winRes.state, wrong2.id, CONDITIONS);
  assert.equal(afterWin.error, 'ROUND_COMPLETE');

  // Loss after 6 wrong guesses reveals all 5 clues
  let lossState = createRoundState({ mode: 'daily', dateKey: '2026-12-16', caseNumber: 350, condition: target });
  for (const w of [wrong1, wrong2, wrong3, wrong4, wrong5, wrong6]) {
    lossState = submitGuess(lossState, w.id, CONDITIONS).state;
  }
  assert.equal(lossState.status, 'lost');
  assert.equal(lossState.guesses.length, 6);
  assert.equal(lossState.cluesRevealed, 5);
});

test('game.js skipForClue unlocks clues and rejects ALL_CLUES_REVEALED at 5 clues', () => {
  const target = getCaseById('migraine', CONDITIONS);
  let state = createRoundState({ mode: 'daily', dateKey: '2026-12-16', caseNumber: 350, condition: target });

  for (let expectedClues = 2; expectedClues <= 5; expectedClues++) {
    const res = skipForClue(state, CONDITIONS);
    assert.equal(res.error, undefined);
    state = res.state;
    assert.equal(state.cluesRevealed, expectedClues);
    assert.equal(state.guesses[state.guesses.length - 1].type, 'skip');
  }

  // Attempting to skip when all 5 clues are already shown rejects without consuming a guess
  const beforeLen = state.guesses.length;
  const blocked = skipForClue(state, CONDITIONS);
  assert.equal(blocked.error, 'ALL_CLUES_REVEALED');
  assert.equal(blocked.state.guesses.length, beforeLen);
  assert.equal(blocked.state.cluesRevealed, 5);
});

test('game.js searchConditions ranks name prefix > name substring > aliases, excludes guessed, and never spoils clues', () => {
  assert.deepEqual(searchConditions('', CONDITIONS), []);
  assert.deepEqual(searchConditions('   ', CONDITIONS), []);

  // Prefix match vs substring vs alias
  const earMatches = searchConditions('ear', CONDITIONS);
  assert.ok(earMatches.length >= 2);
  assert.equal(earMatches[0].id, 'ear-infection'); // starts with "Ear"

  // Alias match (e.g., "pertussis" -> Whooping Cough)
  const pertussisMatches = searchConditions('pertussis', CONDITIONS);
  assert.equal(pertussisMatches.length, 1);
  assert.equal(pertussisMatches[0].id, 'whooping-cough');

  // Exclude IDs works
  const excluded = searchConditions('pertussis', CONDITIONS, ['whooping-cough']);
  assert.deepEqual(excluded, []);

  // Clue-only / symptom-only terms do NOT match (no-clue-spoil invariant)
  assert.deepEqual(searchConditions('urushiol', CONDITIONS), []);
  assert.deepEqual(searchConditions('dewdrops', CONDITIONS), []);
  assert.deepEqual(searchConditions('Light Sensitivity', CONDITIONS), []);
  assert.deepEqual(searchConditions('circadian', CONDITIONS), []);
});

test('game.js buildShareText is spoiler-free and formats wins, skips, and losses', () => {
  const target = getCaseById('asthma', CONDITIONS);
  const cold = getCaseById('common-cold', CONDITIONS);

  let state = createRoundState({
    mode: 'daily',
    dateKey: '2026-12-16',
    caseNumber: 350,
    condition: target
  });
  state = submitGuess(state, cold.id, CONDITIONS).state;
  state = skipForClue(state, CONDITIONS).state;
  state = submitGuess(state, target.id, CONDITIONS).state;

  const share = buildShareText(state, target);
  assert.ok(share.includes('ClueClinic — Case #350 (2026-12-16)'));
  assert.ok(share.includes('Solved in 3/6'));
  assert.ok(share.includes('🟩⬜⬜'));
  assert.ok(share.includes('⏭️ Clue unlocked'));
  assert.ok(share.includes('🟩🟩🟩 🎯'));
  assert.ok(share.includes('System · Cause · Contagious'));
  assert.equal(share.toLowerCase().includes('asthma'), false, 'Share text must not spoil the answer');

  // Practice mode share text
  const pState = createRoundState({ mode: 'practice', dateKey: '2026-12-16', caseNumber: null, condition: target });
  const pWon = submitGuess(pState, target.id, CONDITIONS).state;
  const pShare = buildShareText(pWon, target);
  assert.ok(pShare.includes('ClueClinic — Practice Case'));
  assert.ok(pShare.includes('Solved in 1/6'));
});

test('game.js updateStatsAfterRound tracks streaks, distribution, deduplication, and ignores practice mode', () => {
  const target = getCaseById('asthma', CONDITIONS);
  let stats = getDefaultStats();

  // Playing round is ignored
  const playing = createRoundState({ mode: 'daily', dateKey: '2026-12-15', caseNumber: 349, condition: target });
  assert.deepEqual(updateStatsAfterRound(stats, playing), stats);

  // Practice round is ignored even when won
  const practiceWon = submitGuess(
    createRoundState({ mode: 'practice', dateKey: '2026-12-15', caseNumber: null, condition: target }),
    target.id,
    CONDITIONS
  ).state;
  assert.deepEqual(updateStatsAfterRound(stats, practiceWon), stats);

  // Daily win on guess 1
  const winDay1 = submitGuess(playing, target.id, CONDITIONS).state;
  stats = updateStatsAfterRound(stats, winDay1);
  assert.equal(stats.played, 1);
  assert.equal(stats.won, 1);
  assert.equal(stats.currentStreak, 1);
  assert.equal(stats.maxStreak, 1);
  assert.deepEqual(stats.distribution, [1, 0, 0, 0, 0, 0]);
  assert.equal(stats.lastCompletedDate, '2026-12-15');

  // Re-applying same dateKey is a no-op
  assert.deepEqual(updateStatsAfterRound(stats, winDay1), stats);

  // Next day win on guess 2 increments streak
  const day2Playing = createRoundState({ mode: 'daily', dateKey: '2026-12-16', caseNumber: 350, condition: target });
  const day2Wrong = submitGuess(day2Playing, 'common-cold', CONDITIONS).state;
  const day2Win = submitGuess(day2Wrong, target.id, CONDITIONS).state;
  stats = updateStatsAfterRound(stats, day2Win);
  assert.equal(stats.played, 2);
  assert.equal(stats.won, 2);
  assert.equal(stats.currentStreak, 2);
  assert.equal(stats.maxStreak, 2);
  assert.deepEqual(stats.distribution, [1, 1, 0, 0, 0, 0]);

  // Day 3 loss resets currentStreak but preserves maxStreak
  let day3 = createRoundState({ mode: 'daily', dateKey: '2026-12-17', caseNumber: 351, condition: target });
  for (const id of ['common-cold', 'flu', 'strep-throat', 'croup', 'migraine', 'sunburn']) {
    day3 = submitGuess(day3, id, CONDITIONS).state;
  }
  stats = updateStatsAfterRound(stats, day3);
  assert.equal(stats.played, 3);
  assert.equal(stats.won, 2);
  assert.equal(stats.currentStreak, 0);
  assert.equal(stats.maxStreak, 2);
});

test('game.js updateStatsAfterRound resets streak after a missed day and ignores out-of-order past archive dates', () => {
  const target = getCaseById('asthma', CONDITIONS);
  let stats = getDefaultStats();

  // Win on 2026-12-10 -> streak 1
  const dec10 = submitGuess(
    createRoundState({ mode: 'daily', dateKey: '2026-12-10', caseNumber: 344, condition: target }),
    target.id,
    CONDITIONS
  ).state;
  stats = updateStatsAfterRound(stats, dec10);
  assert.equal(stats.currentStreak, 1);
  assert.equal(stats.maxStreak, 1);
  assert.equal(stats.lastCompletedDate, '2026-12-10');

  // Skip 2026-12-11 (missed day) and win on 2026-12-12 -> currentStreak must reset to 1, not become 2
  const dec12 = submitGuess(
    createRoundState({ mode: 'daily', dateKey: '2026-12-12', caseNumber: 346, condition: target }),
    target.id,
    CONDITIONS
  ).state;
  stats = updateStatsAfterRound(stats, dec12);
  assert.equal(stats.played, 2);
  assert.equal(stats.won, 2);
  assert.equal(stats.currentStreak, 1, 'Missed day (2026-12-11) must reset currentStreak to 1');
  assert.equal(stats.maxStreak, 1);
  assert.equal(stats.lastCompletedDate, '2026-12-12');

  // Playing a past archive date (e.g. ?date=2026-01-01) after 2026-12-12 must not inflate streak or rewind lastCompletedDate
  const jan1 = submitGuess(
    createRoundState({ mode: 'daily', dateKey: '2026-01-01', caseNumber: 1, condition: target }),
    target.id,
    CONDITIONS
  ).state;
  const afterArchive = updateStatsAfterRound(stats, jan1);
  assert.equal(afterArchive.currentStreak, 1, 'Past archive date must not increment currentStreak');
  assert.equal(afterArchive.lastCompletedDate, '2026-12-12', 'Past archive date must not overwrite lastCompletedDate backward');
});

// ------------------------
// storage.js tests
// ------------------------
test('storage.js isolates daily rounds by dateKey, blocks practice mode saves, and recovers from corrupt storage', () => {
  const mockStore = new Map();
  global.localStorage = {
    getItem(k) {
      return mockStore.has(k) ? mockStore.get(k) : null;
    },
    setItem(k, v) {
      mockStore.set(k, String(v));
    }
  };

  try {
    const condA = getCaseById('asthma', CONDITIONS);
    const condB = getCaseById('migraine', CONDITIONS);

    const dailyA = submitGuess(
      createRoundState({ mode: 'daily', dateKey: '2026-12-16', caseNumber: 350, condition: condA }),
      'common-cold',
      CONDITIONS
    ).state;

    const dailyB = createRoundState({ mode: 'daily', dateKey: '2026-12-15', caseNumber: 349, condition: condB });

    assert.equal(saveDailyRound('2026-12-16', dailyA), true);
    assert.equal(saveDailyRound('2026-12-15', dailyB), true);

    assert.equal(loadDailyRound('2026-12-16').targetId, 'asthma');
    assert.equal(loadDailyRound('2026-12-16').guesses.length, 1);
    assert.equal(loadDailyRound('2026-12-15').targetId, 'migraine');
    assert.equal(loadDailyRound('2026-12-15').guesses.length, 0);

    // Practice round must NEVER save into daily storage
    const practiceRound = createRoundState({ mode: 'practice', dateKey: '2026-12-16', caseNumber: null, condition: condB });
    assert.equal(saveDailyRound('2026-12-16', practiceRound), false);
    assert.equal(loadDailyRound('2026-12-16').targetId, 'asthma');

    // Corrupt stats JSON falls back cleanly to defaults
    mockStore.set(STORAGE_KEYS.STATS, '{corrupt json');
    assert.deepEqual(loadStats(), getDefaultStats());

    const savedStats = saveStats({ played: 4, won: 3, currentStreak: 2, maxStreak: 3, distribution: [1, 1, 1, 0, 0, 0], lastCompletedDate: '2026-12-16' });
    assert.equal(savedStats.played, 4);
    assert.equal(loadStats().won, 3);
  } finally {
    delete global.localStorage;
  }
});
