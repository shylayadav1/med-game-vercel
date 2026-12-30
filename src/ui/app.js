(function (ClueClinic) {
  'use strict';

  if (!ClueClinic) {
    return;
  }

  var BODY_SYSTEMS = ClueClinic.BODY_SYSTEMS;
  var CONDITIONS = ClueClinic.CONDITIONS;
  var formatLocalDate = ClueClinic.formatLocalDate;
  var parseDateKey = ClueClinic.parseDateKey;
  var getDailyCase = ClueClinic.getDailyCase;
  var getCaseById = ClueClinic.getCaseById;

  var MAX_GUESSES = ClueClinic.MAX_GUESSES;
  var createRoundState = ClueClinic.createRoundState;
  var getVisibleClues = ClueClinic.getVisibleClues;
  var submitGuess = ClueClinic.submitGuess;
  var skipForClue = ClueClinic.skipForClue;
  var searchConditions = ClueClinic.searchConditions;
  var buildShareText = ClueClinic.buildShareText;
  var updateStatsAfterRound = ClueClinic.updateStatsAfterRound;

  var loadDailyRound = ClueClinic.loadDailyRound;
  var saveDailyRound = ClueClinic.saveDailyRound;
  var loadStats = ClueClinic.loadStats;
  var saveStats = ClueClinic.saveStats;

  // DOM References
  var caseHeaderEl = document.getElementById('case-header');
  var guessPipsEl = document.getElementById('guess-pips');
  var guessesCounterEl = document.getElementById('guesses-counter');
  var statusBannerEl = document.getElementById('status-banner');
  var patientContextEl = document.getElementById('patient-context');
  var cluesProgressEl = document.getElementById('clues-progress');
  var clueItemEls = [
    document.getElementById('clue-item-1'),
    document.getElementById('clue-item-2'),
    document.getElementById('clue-item-3'),
    document.getElementById('clue-item-4'),
    document.getElementById('clue-item-5')
  ];

  var diagnosisPanelEl = document.getElementById('diagnosis-panel');
  var guessFormEl = document.getElementById('guess-form');
  var comboboxWrapEl = document.getElementById('combobox-wrap');
  var guessInputEl = document.getElementById('guess-input');
  var autocompleteListEl = document.getElementById('autocomplete-listbox');
  var inputFeedbackEl = document.getElementById('input-feedback');
  var submitGuessBtnEl = document.getElementById('submit-guess-btn');
  var skipClueBtnEl = document.getElementById('skip-clue-btn');

  var browseToggleBtnEl = document.getElementById('browse-toggle-btn');
  var browseDrawerEl = document.getElementById('browse-drawer');

  var outcomePanelEl = document.getElementById('outcome-panel');
  var historySectionEl = document.getElementById('history-section');
  var guessHistoryEl = document.getElementById('guess-history');

  var howToPlayBtnEl = document.getElementById('how-to-play-btn');
  var statsBtnEl = document.getElementById('stats-btn');
  var practiceBtnEl = document.getElementById('practice-btn');
  var howToPlayModalEl = document.getElementById('how-to-play-modal');
  var statsModalEl = document.getElementById('stats-modal');
  var statsModalBodyEl = document.getElementById('stats-modal-body');

  // Application State
  var roundState = null;
  var targetCondition = null;
  var currentMatches = [];
  var isListOpen = false;
  var activeIndex = -1;
  var isBrowseOpen = false;
  var practiceSeenIds = [];
  var activeModalEl = null;
  var lastModalTriggerEl = null;

  function formatDisplayDate(dateKey) {
    if (typeof dateKey !== 'string') {
      return '';
    }
    var parts = dateKey.split('-');
    if (parts.length !== 3) {
      return dateKey;
    }
    var year = Number(parts[0]);
    var month = Number(parts[1]);
    var day = Number(parts[2]);
    var months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    if (!Number.isFinite(year) || month < 1 || month > 12 || !Number.isFinite(day)) {
      return dateKey;
    }
    return months[month - 1] + ' ' + day + ', ' + year;
  }

  function showStatusBanner(message) {
    if (!message) {
      statusBannerEl.textContent = '';
      statusBannerEl.hidden = true;
      return;
    }
    statusBannerEl.textContent = message;
    statusBannerEl.hidden = false;
  }

  function setInputFeedback(message, isInfo) {
    if (!message) {
      inputFeedbackEl.textContent = '';
      inputFeedbackEl.hidden = true;
      inputFeedbackEl.classList.remove('is-info');
      return;
    }
    inputFeedbackEl.textContent = message;
    inputFeedbackEl.hidden = false;
    inputFeedbackEl.classList.toggle('is-info', Boolean(isInfo));
  }

  function getGuessedIds() {
    if (!roundState || !Array.isArray(roundState.guesses)) {
      return [];
    }
    var ids = [];
    for (var i = 0; i < roundState.guesses.length; i++) {
      var g = roundState.guesses[i];
      if (g && g.type === 'guess' && g.conditionId) {
        ids.push(g.conditionId);
      }
    }
    return ids;
  }

  function loadOrStartDailyRound(dateKey) {
    var daily = getDailyCase(dateKey, CONDITIONS);
    var saved = loadDailyRound(daily.dateKey);
    if (
      saved &&
      saved.mode === 'daily' &&
      saved.dateKey === daily.dateKey &&
      saved.targetId === daily.condition.id
    ) {
      targetCondition = daily.condition;
      roundState = saved;
      return;
    }
    targetCondition = daily.condition;
    roundState = createRoundState({
      mode: 'daily',
      dateKey: daily.dateKey,
      caseNumber: daily.caseNumber,
      condition: daily.condition
    });
  }

  function startPracticeRound(specificCondition) {
    var chosen = specificCondition || null;
    if (!chosen) {
      var currentId = targetCondition ? targetCondition.id : null;
      var pool = CONDITIONS.filter(function (c) {
        return c.id !== currentId && practiceSeenIds.indexOf(c.id) === -1;
      });
      if (pool.length === 0) {
        practiceSeenIds = currentId ? [currentId] : [];
        pool = CONDITIONS.filter(function (c) {
          return c.id !== currentId;
        });
      }
      if (pool.length === 0) {
        pool = CONDITIONS;
      }
      var idx = Math.floor(Math.random() * pool.length);
      chosen = pool[idx];
    }

    if (chosen && practiceSeenIds.indexOf(chosen.id) === -1) {
      practiceSeenIds.push(chosen.id);
    }

    targetCondition = chosen;
    roundState = createRoundState({
      mode: 'practice',
      dateKey: formatLocalDate(),
      caseNumber: null,
      condition: chosen
    });
  }

  function initFromUrl() {
    var params;
    try {
      params = new URLSearchParams(window.location.search || '');
    } catch (_err) {
      params = null;
    }

    var caseParam = params ? params.get('case') : null;
    var dateParam = params ? params.get('date') : null;

    if (caseParam !== null && caseParam.trim() !== '') {
      var foundCase = getCaseById(caseParam.trim(), CONDITIONS);
      if (foundCase) {
        showStatusBanner('');
        startPracticeRound(foundCase);
        return;
      }
      showStatusBanner("We couldn't find that case ID, so today's daily case is loaded instead.");
      loadOrStartDailyRound(formatLocalDate());
      return;
    }

    if (dateParam !== null && dateParam.trim() !== '') {
      var trimmedDate = dateParam.trim();
      if (parseDateKey(trimmedDate) !== null) {
        showStatusBanner('');
        loadOrStartDailyRound(trimmedDate);
        return;
      }
      showStatusBanner("That date wasn't valid, so today's daily case is loaded instead.");
      loadOrStartDailyRound(formatLocalDate());
      return;
    }

    showStatusBanner('');
    loadOrStartDailyRound(formatLocalDate());
  }

  function persistIfDaily() {
    if (!roundState || roundState.mode !== 'daily') {
      return;
    }
    saveDailyRound(roundState.dateKey, roundState);
    if (roundState.status !== 'playing') {
      var nextStats = updateStatsAfterRound(loadStats(), roundState);
      saveStats(nextStats);
    }
  }

  // Theme Helpers & Inline Decorative SVGs (aria-hidden, no <title>/<text>)
  var SYSTEM_CLASS_MAP = {
    'Respiratory': 'sys-respiratory',
    'Digestive': 'sys-digestive',
    'Skin & Eyes': 'sys-skin',
    'Ears, Nose & Mouth': 'sys-ears',
    'Brain & Nerves': 'sys-brain',
    'Immune & Blood': 'sys-immune',
    'Bones & Muscles': 'sys-bones'
  };

  function createInlineSvg(size, viewBox, shapes, strokeWidth) {
    var svgNS = 'http://www.w3.org/2000/svg';
    var svg = document.createElementNS(svgNS, 'svg');
    svg.setAttribute('width', String(size));
    svg.setAttribute('height', String(size));
    svg.setAttribute('viewBox', viewBox);
    svg.setAttribute('fill', 'none');
    svg.setAttribute('stroke', 'currentColor');
    svg.setAttribute('stroke-width', String(strokeWidth || 2));
    svg.setAttribute('stroke-linecap', 'round');
    svg.setAttribute('stroke-linejoin', 'round');
    svg.setAttribute('aria-hidden', 'true');

    for (var i = 0; i < shapes.length; i++) {
      var shape = shapes[i];
      var el = document.createElementNS(svgNS, shape.tag);
      var attrs = shape.attrs || {};
      var keys = Object.keys(attrs);
      for (var k = 0; k < keys.length; k++) {
        el.setAttribute(keys[k], String(attrs[keys[k]]));
      }
      svg.appendChild(el);
    }

    return svg;
  }

  function createClueStatusIcon(stateKind) {
    var wrap = document.createElement('span');
    wrap.className = 'clue-status-icon';
    wrap.setAttribute('aria-hidden', 'true');

    var shapes;
    if (stateKind === 'revealed') {
      shapes = [
        { tag: 'circle', attrs: { cx: 12, cy: 12, r: 9 } },
        { tag: 'path', attrs: { d: 'M8.5 12.5l2.3 2.3 4.7-5.1' } }
      ];
    } else if (stateKind === 'review') {
      shapes = [
        { tag: 'path', attrs: { d: 'M6.5 3H19v18H6.5A2.5 2.5 0 0 1 4 18.5v-13A2.5 2.5 0 0 1 6.5 3z' } },
        { tag: 'path', attrs: { d: 'M8.5 8h7' } },
        { tag: 'path', attrs: { d: 'M8.5 12h5' } },
        { tag: 'path', attrs: { d: 'M4 17.5A2.5 2.5 0 0 1 6.5 15H19' } }
      ];
    } else {
      shapes = [
        { tag: 'rect', attrs: { x: 5, y: 11, width: 14, height: 10, rx: 2.5 } },
        { tag: 'path', attrs: { d: 'M8 11V7.5a4 4 0 0 1 8 0V11' } },
        { tag: 'circle', attrs: { cx: 12, cy: 16, r: 1 } }
      ];
    }

    wrap.appendChild(createInlineSvg(16, '0 0 24 24', shapes, 2));
    return wrap;
  }

  function createSystemIcon(systemName) {
    var wrap = document.createElement('span');
    wrap.className = 'system-icon';
    wrap.setAttribute('aria-hidden', 'true');

    var shapesBySystem = {
      'Respiratory': [
        { tag: 'path', attrs: { d: 'M12 3v7' } },
        { tag: 'path', attrs: { d: 'M12 10c-2-1-5-1.5-6.5.5C4 12.5 3.5 17 5 19c1 1.3 3.5 1 4.5-.5.6-.9.8-2.5.8-4.5' } },
        { tag: 'path', attrs: { d: 'M12 10c2-1 5-1.5 6.5.5 1.5 2 2 6.5.5 8.5-1 1.3-3.5 1-4.5-.5-.6-.9-.8-2.5-.8-4.5' } }
      ],
      'Digestive': [
        { tag: 'path', attrs: { d: 'M12 6c1.5-2 4-2.5 5.5-1.5 2 1.3 2.5 4.5 1.5 8.5-1 4-3.5 7-6 7-1.2 0-1.8-.6-2-.6s-.8.6-2 .6c-2.5 0-5-3-6-7-1-4-.5-7.2 1.5-8.5C6 3.5 8.5 4 10 6z' } },
        { tag: 'path', attrs: { d: 'M12 6c0-2 1-3.5 2.5-4' } }
      ],
      'Skin & Eyes': [
        { tag: 'path', attrs: { d: 'M2 12s3.8-6 10-6 10 6 10 6-3.8 6-10 6-10-6-10-6z' } },
        { tag: 'circle', attrs: { cx: 12, cy: 12, r: 3 } }
      ],
      'Ears, Nose & Mouth': [
        { tag: 'path', attrs: { d: 'M6 8.5a6.5 6.5 0 1 1 13 0c0 6-6 6-6 10a3.5 3.5 0 1 1-7 0' } },
        { tag: 'path', attrs: { d: 'M15 8.5a2.5 2.5 0 0 0-5 0v1a2 2 0 1 1 0 4' } }
      ],
      'Brain & Nerves': [
        { tag: 'path', attrs: { d: 'M9.5 18h5' } },
        { tag: 'path', attrs: { d: 'M10 21h4' } },
        { tag: 'path', attrs: { d: 'M12 3a6 6 0 0 0-3.8 10.6c.7.6 1.3 1.5 1.5 2.4h4.6c.2-.9.8-1.8 1.5-2.4A6 6 0 0 0 12 3z' } },
        { tag: 'path', attrs: { d: 'M12 7v3l2 1.5' } }
      ],
      'Immune & Blood': [
        { tag: 'path', attrs: { d: 'M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z' } },
        { tag: 'path', attrs: { d: 'M12 8v6' } },
        { tag: 'path', attrs: { d: 'M9 11h6' } }
      ],
      'Bones & Muscles': [
        { tag: 'path', attrs: { d: 'M17 4a2.2 2.2 0 0 1 3 3 2.2 2.2 0 0 1-2.5 3.6L10.6 17.5A2.2 2.2 0 0 1 7 20a2.2 2.2 0 0 1-3-3 2.2 2.2 0 0 1 2.5-3.6l6.9-6.9A2.2 2.2 0 0 1 17 4z' } }
      ]
    };

    var shapes = shapesBySystem[systemName] || [
      { tag: 'circle', attrs: { cx: 12, cy: 12, r: 7 } },
      { tag: 'path', attrs: { d: 'M12 9v6M9 12h6' } }
    ];

    wrap.appendChild(createInlineSvg(16, '0 0 24 24', shapes, 1.9));
    return wrap;
  }

  function createOutcomeEmblem(won) {
    var wrap = document.createElement('span');
    wrap.className = 'outcome-emblem';
    wrap.setAttribute('aria-hidden', 'true');

    var shapes = won
      ? [
          { tag: 'path', attrs: { d: 'M6 5v5a5 5 0 0 0 10 0V5' } },
          { tag: 'path', attrs: { d: 'M11 15v3.5a4.5 4.5 0 0 0 9 0V16' } },
          { tag: 'circle', attrs: { cx: 20, cy: 14, r: 2.2 } },
          { tag: 'path', attrs: { d: 'M21.5 3.5l.7 1.8 1.8.7-1.8.7-.7 1.8-.7-1.8-1.8-.7 1.8-.7z' } }
        ]
      : [
          { tag: 'path', attrs: { d: 'M4 7a2.5 2.5 0 0 1 2.5-2.5H14v17H6.5A2.5 2.5 0 0 0 4 24V7z' } },
          { tag: 'path', attrs: { d: 'M24 7a2.5 2.5 0 0 0-2.5-2.5H14v17h7.5A2.5 2.5 0 0 1 24 24V7z' } },
          { tag: 'path', attrs: { d: 'M7.5 10H10.5M7.5 13.5H10.5M17.5 10H20.5M17.5 13.5H20.5' } }
        ];

    wrap.appendChild(createInlineSvg(26, '0 0 28 28', shapes, 2));
    return wrap;
  }

  function renderGuessPips() {
    if (!guessPipsEl) {
      return;
    }
    guessPipsEl.innerHTML = '';
    var guesses = (roundState && Array.isArray(roundState.guesses)) ? roundState.guesses : [];
    for (var i = 0; i < MAX_GUESSES; i++) {
      var pip = document.createElement('span');
      var cls = 'guess-pip';
      if (i < guesses.length) {
        var entry = guesses[i];
        if (entry && entry.type === 'skip') {
          cls += ' is-skip';
        } else if (entry && entry.comparison && entry.comparison.isExactMatch) {
          cls += ' is-won';
        } else {
          cls += ' is-used';
        }
      }
      pip.className = cls;
      guessPipsEl.appendChild(pip);
    }
  }

  // Rendering Functions
  function renderHeader() {
    if (roundState.mode === 'daily') {
      caseHeaderEl.textContent = 'Case #' + roundState.caseNumber + ' · ' + formatDisplayDate(roundState.dateKey);
      practiceBtnEl.textContent = 'Practice';
      practiceBtnEl.setAttribute('aria-label', 'Switch to Practice mode');
    } else {
      caseHeaderEl.textContent = 'Practice Case';
      practiceBtnEl.textContent = "Today's Case";
      practiceBtnEl.setAttribute('aria-label', "Return to Today's Daily Case");
    }

    renderGuessPips();
    guessesCounterEl.textContent = 'Guesses: ' + roundState.guesses.length + ' / ' + MAX_GUESSES;
  }

  function renderCaseSheet() {
    patientContextEl.textContent = targetCondition.patientContext;

    var isFinished = roundState.status !== 'playing';
    var visibleCount = isFinished ? 5 : roundState.cluesRevealed;
    var visibleClues = getVisibleClues(targetCondition, visibleCount);

    cluesProgressEl.textContent = isFinished
      ? 'All 5 clues unlocked for review'
      : roundState.cluesRevealed + ' of 5 clues unlocked';

    for (var i = 0; i < 5; i++) {
      var li = clueItemEls[i];
      li.innerHTML = '';
      var badge = document.createElement('span');
      badge.className = 'clue-badge';

      var text = document.createElement('p');
      text.className = 'clue-text';

      var statusIcon;
      if (i < visibleClues.length) {
        var isPostGameReview = isFinished && i >= roundState.cluesRevealed;
        li.className = 'clue-item ' + (isPostGameReview ? 'is-review' : 'is-revealed');
        statusIcon = createClueStatusIcon(isPostGameReview ? 'review' : 'revealed');
        badge.textContent = isPostGameReview ? 'Clue ' + (i + 1) + ' (Review)' : 'Clue ' + (i + 1);
        text.textContent = visibleClues[i];
      } else {
        li.className = 'clue-item is-locked';
        statusIcon = createClueStatusIcon('locked');
        badge.textContent = 'Clue ' + (i + 1);
        text.textContent = 'Unlocks after guess ' + i;
      }

      li.appendChild(statusIcon);
      li.appendChild(badge);
      li.appendChild(text);
    }
  }

  function renderControls() {
    var isPlaying = roundState.status === 'playing';
    diagnosisPanelEl.hidden = !isPlaying;

    if (!isPlaying || roundState.cluesRevealed >= 5) {
      skipClueBtnEl.disabled = true;
      skipClueBtnEl.textContent = 'All 5 clues unlocked';
    } else {
      skipClueBtnEl.disabled = false;
      skipClueBtnEl.textContent = 'Unlock Next Clue (uses 1 guess)';
    }

    if (isPlaying && isBrowseOpen) {
      renderBrowseDrawer();
    }
  }

  function renderBrowseDrawer() {
    browseDrawerEl.innerHTML = '';
    var guessedIds = getGuessedIds();

    for (var s = 0; s < BODY_SYSTEMS.length; s++) {
      var systemName = BODY_SYSTEMS[s];
      var systemConditions = CONDITIONS.filter(function (c) {
        return c.bodySystem === systemName;
      }).sort(function (a, b) {
        return a.name.localeCompare(b.name);
      });

      if (systemConditions.length === 0) {
        continue;
      }

      var group = document.createElement('div');
      var sysClass = SYSTEM_CLASS_MAP[systemName] || '';
      group.className = 'system-group' + (sysClass ? ' ' + sysClass : '');

      var groupHeader = document.createElement('div');
      groupHeader.className = 'system-group-header';
      groupHeader.appendChild(createSystemIcon(systemName));

      var title = document.createElement('h4');
      title.className = 'system-group-title';
      title.textContent = systemName;
      groupHeader.appendChild(title);
      group.appendChild(groupHeader);

      var chipList = document.createElement('div');
      chipList.className = 'system-chip-list';

      for (var j = 0; j < systemConditions.length; j++) {
        (function (cond) {
          var chip = document.createElement('button');
          chip.type = 'button';
          chip.className = 'condition-chip';
          chip.textContent = cond.name;
          chip.disabled = guessedIds.indexOf(cond.id) !== -1 || roundState.status !== 'playing';
          chip.addEventListener('click', function () {
            handleConditionSubmission(cond.id);
          });
          chipList.appendChild(chip);
        })(systemConditions[j]);
      }

      group.appendChild(chipList);
      browseDrawerEl.appendChild(group);
    }
  }

  function renderGuessHistory() {
    var guesses = roundState.guesses || [];
    if (guesses.length === 0) {
      historySectionEl.hidden = true;
      guessHistoryEl.innerHTML = '';
      return;
    }

    historySectionEl.hidden = false;
    guessHistoryEl.innerHTML = '';

    for (var i = 0; i < guesses.length; i++) {
      var entry = guesses[i];
      var li = document.createElement('li');

      if (entry.type === 'skip') {
        li.className = 'guess-row is-skip';
        var skipNum = document.createElement('span');
        skipNum.className = 'guess-num';
        skipNum.textContent = 'Turn ' + (i + 1);
        var skipLabel = document.createElement('span');
        skipLabel.className = 'skip-label';
        skipLabel.textContent = entry.label || 'Unlocked next clue';
        li.appendChild(skipNum);
        li.appendChild(skipLabel);
        guessHistoryEl.appendChild(li);
        continue;
      }

      var comp = entry.comparison || {};
      li.className = 'guess-row' + (comp.isExactMatch ? ' is-exact' : '');

      var topRow = document.createElement('div');
      topRow.className = 'guess-row-top';

      var nameEl = document.createElement('span');
      nameEl.className = 'guess-name';
      nameEl.textContent = entry.name + (comp.isExactMatch ? ' ✓' : '');

      var numEl = document.createElement('span');
      numEl.className = 'guess-num';
      numEl.textContent = 'Guess ' + (i + 1);

      topRow.appendChild(nameEl);
      topRow.appendChild(numEl);
      li.appendChild(topRow);

      var pillsRow = document.createElement('div');
      pillsRow.className = 'trait-pills';

      var sysPill = document.createElement('span');
      sysPill.className = 'trait-pill' + (comp.bodySystemMatch ? ' is-match' : '');
      sysPill.textContent = 'System: ' + entry.bodySystem + ' ' + (comp.bodySystemMatch ? '✓' : '✗');

      var causePill = document.createElement('span');
      causePill.className = 'trait-pill' + (comp.causeTypeMatch ? ' is-match' : '');
      causePill.textContent = 'Cause: ' + entry.causeType + ' ' + (comp.causeTypeMatch ? '✓' : '✗');

      var contagPill = document.createElement('span');
      contagPill.className = 'trait-pill' + (comp.contagiousMatch ? ' is-match' : '');
      contagPill.textContent = 'Contagious: ' + (entry.contagious ? 'Yes' : 'No') + ' ' + (comp.contagiousMatch ? '✓' : '✗');

      pillsRow.appendChild(sysPill);
      pillsRow.appendChild(causePill);
      pillsRow.appendChild(contagPill);
      li.appendChild(pillsRow);

      var sharedEl = document.createElement('p');
      sharedEl.className = 'shared-symptoms';
      var sharedList = Array.isArray(comp.sharedSymptoms) ? comp.sharedSymptoms : [];
      sharedEl.textContent = 'Shared symptoms: ' + (sharedList.length > 0 ? sharedList.join(', ') : 'None');
      li.appendChild(sharedEl);

      guessHistoryEl.appendChild(li);
    }
  }

  function renderOutcomePanel() {
    if (roundState.status === 'playing') {
      outcomePanelEl.hidden = true;
      outcomePanelEl.innerHTML = '';
      return;
    }

    var won = roundState.status === 'won';
    outcomePanelEl.hidden = false;
    outcomePanelEl.className = 'outcome-panel' + (won ? '' : ' is-lost');
    outcomePanelEl.innerHTML = '';

    var headerWrap = document.createElement('div');
    headerWrap.className = 'outcome-header';
    headerWrap.appendChild(createOutcomeEmblem(won));

    var headerText = document.createElement('div');
    headerText.className = 'outcome-header-text';

    var kicker = document.createElement('div');
    kicker.className = 'outcome-kicker';
    kicker.textContent = won ? "Doctor's Note · Diagnosis Confirmed" : "Doctor's Note · Case Review";
    headerText.appendChild(kicker);

    var heading = document.createElement('h2');
    heading.className = 'outcome-heading';
    heading.textContent = won
      ? 'Solved in ' + roundState.guesses.length + '/' + MAX_GUESSES + ': ' + targetCondition.name
      : 'Case Review: ' + targetCondition.name;
    headerText.appendChild(heading);

    var subline = document.createElement('p');
    subline.className = 'outcome-subline';
    subline.textContent = won
      ? 'Great detective work! See how the symptoms and body clues connect below.'
      : 'Good effort testing those clues! Read the Doctor\u2019s Note below to add this condition to your detective toolkit.';
    headerText.appendChild(subline);

    headerWrap.appendChild(headerText);
    outcomePanelEl.appendChild(headerWrap);

    var factsRow = document.createElement('div');
    factsRow.className = 'outcome-facts';

    var factSystem = document.createElement('span');
    factSystem.className = 'outcome-tag';
    factSystem.textContent = 'System: ' + targetCondition.bodySystem;

    var factCause = document.createElement('span');
    factCause.className = 'outcome-tag';
    factCause.textContent = 'Cause: ' + targetCondition.causeType;

    var factContag = document.createElement('span');
    factContag.className = 'outcome-tag';
    factContag.textContent = 'Contagious: ' + (targetCondition.contagious ? 'Yes' : 'No');

    factsRow.appendChild(factSystem);
    factsRow.appendChild(factCause);
    factsRow.appendChild(factContag);
    outcomePanelEl.appendChild(factsRow);

    var noteSection = document.createElement('div');
    noteSection.className = 'note-section';

    var expBlock = document.createElement('div');
    expBlock.className = 'note-block';
    var expTitle = document.createElement('h3');
    expTitle.textContent = "What's Happening Inside";
    var expBody = document.createElement('p');
    expBody.textContent = targetCondition.explanation;
    expBlock.appendChild(expTitle);
    expBlock.appendChild(expBody);
    noteSection.appendChild(expBlock);

    var takeBlock = document.createElement('div');
    takeBlock.className = 'note-block';
    var takeTitle = document.createElement('h3');
    takeTitle.textContent = 'Junior Science Takeaway';
    var takeBody = document.createElement('p');
    takeBody.textContent = targetCondition.takeawayFact;
    takeBlock.appendChild(takeTitle);
    takeBlock.appendChild(takeBody);
    noteSection.appendChild(takeBlock);

    var careBlock = document.createElement('div');
    careBlock.className = 'note-block note-care';
    var careTitle = document.createElement('h3');
    careTitle.textContent = 'When to Tell an Adult or Doctor';
    var careBody = document.createElement('p');
    careBody.textContent = targetCondition.careNote;
    careBlock.appendChild(careTitle);
    careBlock.appendChild(careBody);
    noteSection.appendChild(careBlock);

    outcomePanelEl.appendChild(noteSection);

    var actionsRow = document.createElement('div');
    actionsRow.className = 'outcome-actions';

    var copyBtn = document.createElement('button');
    copyBtn.type = 'button';
    copyBtn.className = 'btn btn-primary';
    copyBtn.id = 'copy-result-btn';
    copyBtn.setAttribute('data-testid', 'copy-result-btn');
    copyBtn.textContent = 'Copy Result';

    var isDailyMode = roundState.mode === 'daily';
    var practiceNextBtn = document.createElement('button');
    practiceNextBtn.type = 'button';
    practiceNextBtn.className = 'btn btn-secondary';
    practiceNextBtn.id = 'outcome-practice-btn';
    practiceNextBtn.textContent = isDailyMode ? 'Try a Practice Case' : "Back to Today's Case";

    actionsRow.appendChild(copyBtn);
    actionsRow.appendChild(practiceNextBtn);
    outcomePanelEl.appendChild(actionsRow);

    var copyFeedback = document.createElement('p');
    copyFeedback.className = 'copy-feedback';
    copyFeedback.setAttribute('role', 'status');
    copyFeedback.setAttribute('aria-live', 'polite');
    copyFeedback.hidden = true;
    outcomePanelEl.appendChild(copyFeedback);

    var fallbackWrap = document.createElement('div');
    fallbackWrap.className = 'share-fallback-wrap';
    fallbackWrap.hidden = true;

    var fallbackLabel = document.createElement('label');
    fallbackLabel.className = 'share-fallback-label';
    fallbackLabel.setAttribute('for', 'share-fallback-textarea');
    fallbackLabel.textContent = 'Share text ready — select & copy';

    var fallbackTextarea = document.createElement('textarea');
    fallbackTextarea.id = 'share-fallback-textarea';
    fallbackTextarea.className = 'share-fallback-textarea';
    fallbackTextarea.readOnly = true;

    fallbackWrap.appendChild(fallbackLabel);
    fallbackWrap.appendChild(fallbackTextarea);
    outcomePanelEl.appendChild(fallbackWrap);

    copyBtn.addEventListener('click', function () {
      handleCopyResult(copyBtn, copyFeedback, fallbackWrap, fallbackTextarea);
    });

    practiceNextBtn.addEventListener('click', function () {
      showStatusBanner('');
      setInputFeedback('');
      guessInputEl.value = '';
      closeAutocomplete();
      closeBrowseDrawer();
      if (isDailyMode) {
        startPracticeRound(null);
      } else {
        loadOrStartDailyRound(formatLocalDate());
      }
      renderAll();
    });
  }

  function tryExecCommandCopy(text) {
    var temp = document.createElement('textarea');
    temp.value = text;
    temp.setAttribute('readonly', '');
    temp.style.position = 'fixed';
    temp.style.left = '-9999px';
    temp.style.top = '0';
    document.body.appendChild(temp);
    var copied = false;
    try {
      temp.focus();
      temp.select();
      copied = document.execCommand('copy');
    } catch (_err) {
      copied = false;
    } finally {
      document.body.removeChild(temp);
    }
    return copied;
  }

  function handleCopyResult(copyBtn, feedbackEl, fallbackWrap, fallbackTextarea) {
    var shareText = buildShareText(roundState, targetCondition);

    function showSuccess() {
      fallbackWrap.hidden = true;
      feedbackEl.textContent = 'Copied summary to clipboard!';
      feedbackEl.hidden = false;
      copyBtn.textContent = 'Copied!';
    }

    function showFallback() {
      feedbackEl.hidden = true;
      fallbackTextarea.value = shareText;
      fallbackWrap.hidden = false;
      fallbackTextarea.focus();
      fallbackTextarea.select();
    }

    if (typeof navigator !== 'undefined' && navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
      try {
        Promise.resolve(navigator.clipboard.writeText(shareText))
          .then(function () {
            showSuccess();
          })
          .catch(function () {
            if (tryExecCommandCopy(shareText)) {
              showSuccess();
            } else {
              showFallback();
            }
          });
        return;
      } catch (_err) {
        // Fall through to execCommand
      }
    }

    if (tryExecCommandCopy(shareText)) {
      showSuccess();
    } else {
      showFallback();
    }
  }

  function renderAll() {
    renderHeader();
    renderCaseSheet();
    renderControls();
    renderOutcomePanel();
    renderGuessHistory();
  }

  // Combobox & Autocomplete
  function closeAutocomplete() {
    isListOpen = false;
    activeIndex = -1;
    currentMatches = [];
    autocompleteListEl.hidden = true;
    autocompleteListEl.innerHTML = '';
    guessInputEl.setAttribute('aria-expanded', 'false');
    guessInputEl.setAttribute('aria-activedescendant', '');
  }

  function updateActiveOptionUI() {
    var optionEls = autocompleteListEl.querySelectorAll('[role="option"]');
    for (var i = 0; i < optionEls.length; i++) {
      var isAct = i === activeIndex;
      optionEls[i].classList.toggle('is-active', isAct);
      optionEls[i].setAttribute('aria-selected', isAct ? 'true' : 'false');
      if (isAct) {
        guessInputEl.setAttribute('aria-activedescendant', optionEls[i].id);
        if (typeof optionEls[i].scrollIntoView === 'function') {
          optionEls[i].scrollIntoView({ block: 'nearest' });
        }
      }
    }
    if (activeIndex < 0 || activeIndex >= optionEls.length) {
      guessInputEl.setAttribute('aria-activedescendant', '');
    }
  }

  function openAutocompleteForQuery(query) {
    var trimmed = query.trim();
    if (!trimmed) {
      closeAutocomplete();
      return;
    }

    currentMatches = searchConditions(trimmed, CONDITIONS, getGuessedIds());
    activeIndex = -1;
    isListOpen = true;
    autocompleteListEl.innerHTML = '';

    if (currentMatches.length === 0) {
      var emptyLi = document.createElement('li');
      emptyLi.className = 'autocomplete-empty';
      emptyLi.textContent = 'No matching conditions — try another name or browse below';
      autocompleteListEl.appendChild(emptyLi);
    } else {
      for (var i = 0; i < currentMatches.length; i++) {
        (function (cond, index) {
          var opt = document.createElement('li');
          opt.id = 'ac-option-' + index;
          opt.className = 'autocomplete-option';
          opt.setAttribute('role', 'option');
          opt.setAttribute('aria-selected', 'false');
          opt.setAttribute('data-condition-id', cond.id);

          var nameSpan = document.createElement('span');
          nameSpan.className = 'autocomplete-name';
          nameSpan.textContent = cond.name;

          var sysSpan = document.createElement('span');
          sysSpan.className = 'autocomplete-system';
          sysSpan.textContent = cond.bodySystem;

          opt.appendChild(nameSpan);
          opt.appendChild(sysSpan);

          opt.addEventListener('mousedown', function (ev) {
            ev.preventDefault();
          });

          opt.addEventListener('click', function () {
            handleConditionSubmission(cond.id);
          });

          autocompleteListEl.appendChild(opt);
        })(currentMatches[i], i);
      }
    }

    autocompleteListEl.hidden = false;
    guessInputEl.setAttribute('aria-expanded', 'true');
    guessInputEl.setAttribute('aria-activedescendant', '');
  }

  function resolveTypedCondition(rawText) {
    var norm = rawText.trim().toLowerCase();
    if (!norm) {
      return { status: 'empty' };
    }

    var guessedIds = getGuessedIds();

    // 1. Exact case-insensitive match on name (unguessed)
    var unguessedNameMatches = CONDITIONS.filter(function (c) {
      return guessedIds.indexOf(c.id) === -1 && c.name.toLowerCase() === norm;
    });
    if (unguessedNameMatches.length === 1) {
      return { status: 'match', condition: unguessedNameMatches[0] };
    }

    // 2. Exact case-insensitive match on unique alias (unguessed)
    var unguessedAliasMatches = CONDITIONS.filter(function (c) {
      if (guessedIds.indexOf(c.id) !== -1 || !Array.isArray(c.aliases)) {
        return false;
      }
      return c.aliases.some(function (a) {
        return typeof a === 'string' && a.toLowerCase() === norm;
      });
    });
    if (unguessedAliasMatches.length === 1) {
      return { status: 'match', condition: unguessedAliasMatches[0] };
    }

    // 3. Check if already guessed
    var alreadyGuessed = CONDITIONS.filter(function (c) {
      if (guessedIds.indexOf(c.id) === -1) {
        return false;
      }
      if (c.name.toLowerCase() === norm) {
        return true;
      }
      return Array.isArray(c.aliases) && c.aliases.some(function (a) {
        return typeof a === 'string' && a.toLowerCase() === norm;
      });
    });
    if (alreadyGuessed.length === 1) {
      return { status: 'duplicate', condition: alreadyGuessed[0] };
    }

    return { status: 'ambiguous' };
  }

  function handleConditionSubmission(conditionId) {
    if (!roundState || roundState.status !== 'playing') {
      return;
    }

    var res = submitGuess(roundState, conditionId, CONDITIONS);
    if (res.error) {
      if (res.error === 'DUPLICATE_GUESS') {
        setInputFeedback('You already guessed that condition. Try another one.', false);
      } else {
        setInputFeedback('Pick a condition from the list or browse by body system', true);
      }
      return;
    }

    roundState = res.state;
    guessInputEl.value = '';
    setInputFeedback('');
    closeAutocomplete();
    closeBrowseDrawer();
    persistIfDaily();
    renderAll();

    if (roundState.status === 'playing') {
      guessInputEl.focus();
    }
  }

  function handleFormSubmit() {
    if (!roundState || roundState.status !== 'playing') {
      return;
    }

    if (isListOpen && activeIndex >= 0 && activeIndex < currentMatches.length) {
      handleConditionSubmission(currentMatches[activeIndex].id);
      return;
    }

    var resolved = resolveTypedCondition(guessInputEl.value);
    if (resolved.status === 'match') {
      handleConditionSubmission(resolved.condition.id);
    } else if (resolved.status === 'duplicate') {
      setInputFeedback('You already guessed ' + resolved.condition.name + '. Try another condition.', false);
    } else if (resolved.status === 'empty') {
      setInputFeedback('Pick a condition from the list or browse by body system', true);
    } else {
      setInputFeedback('Pick a condition from the list or browse by body system', true);
    }
  }

  function handleSkipClue() {
    if (!roundState || roundState.status !== 'playing') {
      return;
    }
    var res = skipForClue(roundState, CONDITIONS);
    if (res.error) {
      return;
    }
    roundState = res.state;
    setInputFeedback('');
    closeAutocomplete();
    persistIfDaily();
    renderAll();
  }

  function closeBrowseDrawer() {
    isBrowseOpen = false;
    browseDrawerEl.hidden = true;
    browseToggleBtnEl.setAttribute('aria-expanded', 'false');
  }

  function toggleBrowseDrawer() {
    isBrowseOpen = !isBrowseOpen;
    browseDrawerEl.hidden = !isBrowseOpen;
    browseToggleBtnEl.setAttribute('aria-expanded', isBrowseOpen ? 'true' : 'false');
    if (isBrowseOpen) {
      renderBrowseDrawer();
    }
  }

  // Modals
  function renderStatsModal() {
    var stats = loadStats();
    var winPct = stats.played > 0 ? Math.round((stats.won / stats.played) * 100) : 0;

    statsModalBodyEl.innerHTML = '';

    var grid = document.createElement('div');
    grid.className = 'stats-grid';

    var summaryItems = [
      { label: 'Cases Played', value: String(stats.played) },
      { label: 'Win %', value: winPct + '%' },
      { label: 'Streak', value: String(stats.currentStreak) },
      { label: 'Best Streak', value: String(stats.maxStreak) }
    ];

    for (var i = 0; i < summaryItems.length; i++) {
      var box = document.createElement('div');
      box.className = 'stat-box';
      var valEl = document.createElement('span');
      valEl.className = 'stat-value';
      valEl.textContent = summaryItems[i].value;
      var lblEl = document.createElement('span');
      lblEl.className = 'stat-label';
      lblEl.textContent = summaryItems[i].label;
      box.appendChild(valEl);
      box.appendChild(lblEl);
      grid.appendChild(box);
    }
    statsModalBodyEl.appendChild(grid);

    var distTitle = document.createElement('h3');
    distTitle.className = 'dist-title';
    distTitle.textContent = 'Guess Distribution';
    statsModalBodyEl.appendChild(distTitle);

    var distList = document.createElement('div');
    distList.className = 'dist-list';

    var maxCount = 1;
    for (var d = 0; d < 6; d++) {
      if (stats.distribution[d] > maxCount) {
        maxCount = stats.distribution[d];
      }
    }

    for (var g = 0; g < 6; g++) {
      var count = stats.distribution[g] || 0;
      var row = document.createElement('div');
      row.className = 'dist-row';

      var num = document.createElement('span');
      num.className = 'dist-guess-num';
      num.textContent = String(g + 1);

      var track = document.createElement('div');
      track.className = 'dist-bar-track';

      var fill = document.createElement('div');
      fill.className = 'dist-bar-fill' + (count > 0 ? ' is-nonzero' : '');
      var pct = count > 0 ? Math.max(10, Math.round((count / maxCount) * 100)) : 0;
      fill.style.width = count > 0 ? pct + '%' : '24px';
      fill.textContent = String(count);

      track.appendChild(fill);
      row.appendChild(num);
      row.appendChild(track);
      distList.appendChild(row);
    }

    statsModalBodyEl.appendChild(distList);

    var note = document.createElement('p');
    note.className = 'stats-note';
    note.textContent = 'Daily cases count toward your stats and streak. Practice rounds do not affect daily stats.';
    statsModalBodyEl.appendChild(note);
  }

  function openModal(modalEl, triggerEl) {
    if (activeModalEl && activeModalEl !== modalEl) {
      activeModalEl.hidden = true;
    }
    lastModalTriggerEl = triggerEl || document.activeElement;
    activeModalEl = modalEl;
    if (modalEl === statsModalEl) {
      renderStatsModal();
    }
    modalEl.hidden = false;
    var closeBtn = modalEl.querySelector('.modal-close-btn');
    if (closeBtn) {
      closeBtn.focus();
    }
  }

  function closeModal(modalEl) {
    if (!modalEl || modalEl.hidden) {
      return;
    }
    modalEl.hidden = true;
    if (activeModalEl === modalEl) {
      activeModalEl = null;
    }
    if (lastModalTriggerEl && typeof lastModalTriggerEl.focus === 'function') {
      lastModalTriggerEl.focus();
    }
    lastModalTriggerEl = null;
  }

  // Event Wiring
  guessInputEl.addEventListener('input', function () {
    setInputFeedback('');
    openAutocompleteForQuery(guessInputEl.value);
  });

  guessInputEl.addEventListener('keydown', function (ev) {
    if (ev.key === 'ArrowDown') {
      ev.preventDefault();
      if (!isListOpen && guessInputEl.value.trim()) {
        openAutocompleteForQuery(guessInputEl.value);
      }
      if (currentMatches.length > 0) {
        activeIndex = (activeIndex + 1) % currentMatches.length;
        updateActiveOptionUI();
      }
      return;
    }

    if (ev.key === 'ArrowUp') {
      ev.preventDefault();
      if (!isListOpen && guessInputEl.value.trim()) {
        openAutocompleteForQuery(guessInputEl.value);
      }
      if (currentMatches.length > 0) {
        activeIndex = activeIndex <= 0 ? currentMatches.length - 1 : activeIndex - 1;
        updateActiveOptionUI();
      }
      return;
    }

    if (ev.key === 'Escape') {
      if (isListOpen) {
        ev.preventDefault();
        closeAutocomplete();
      }
      return;
    }

    if (ev.key === 'Enter') {
      ev.preventDefault();
      handleFormSubmit();
    }
  });

  guessFormEl.addEventListener('submit', function (ev) {
    ev.preventDefault();
    handleFormSubmit();
  });

  skipClueBtnEl.addEventListener('click', handleSkipClue);

  browseToggleBtnEl.addEventListener('click', toggleBrowseDrawer);

  document.addEventListener('click', function (ev) {
    if (isListOpen && comboboxWrapEl && !comboboxWrapEl.contains(ev.target)) {
      closeAutocomplete();
    }
  });

  howToPlayBtnEl.addEventListener('click', function () {
    openModal(howToPlayModalEl, howToPlayBtnEl);
  });

  statsBtnEl.addEventListener('click', function () {
    openModal(statsModalEl, statsBtnEl);
  });

  practiceBtnEl.addEventListener('click', function () {
    showStatusBanner('');
    setInputFeedback('');
    guessInputEl.value = '';
    closeAutocomplete();
    closeBrowseDrawer();

    if (roundState && roundState.mode === 'daily') {
      startPracticeRound(null);
    } else {
      loadOrStartDailyRound(formatLocalDate());
    }
    renderAll();
  });

  var modalBackdrops = [howToPlayModalEl, statsModalEl];
  for (var m = 0; m < modalBackdrops.length; m++) {
    (function (backdropEl) {
      backdropEl.addEventListener('click', function (ev) {
        if (ev.target === backdropEl) {
          closeModal(backdropEl);
        }
      });
    })(modalBackdrops[m]);
  }

  var closeBtns = document.querySelectorAll('[data-close-modal]');
  for (var b = 0; b < closeBtns.length; b++) {
    (function (btn) {
      btn.addEventListener('click', function () {
        var targetId = btn.getAttribute('data-close-modal');
        var modal = document.getElementById(targetId);
        closeModal(modal);
      });
    })(closeBtns[b]);
  }

  document.addEventListener('keydown', function (ev) {
    if (ev.key === 'Escape' && activeModalEl && !activeModalEl.hidden) {
      ev.preventDefault();
      closeModal(activeModalEl);
    }
  });

  // Boot
  initFromUrl();
  renderAll();
})(window.ClueClinic);
