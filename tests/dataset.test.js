'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');

const {
  BODY_SYSTEMS,
  CAUSE_TYPES,
  SYMPTOM_TAGS,
  CONDITIONS,
  validateDataset
} = require('../src/data/conditions.js');

test('validateDataset passes on the curated CONDITIONS dataset', () => {
  const result = validateDataset(CONDITIONS);
  assert.equal(result.valid, true, `Expected valid dataset, got errors: ${result.errors.join('; ')}`);
  assert.deepEqual(result.errors, []);
});

test('dataset includes at least 36 conditions across all 7 BODY_SYSTEMS and 6 CAUSE_TYPES', () => {
  assert.ok(CONDITIONS.length >= 36, `Expected >= 36 conditions, got ${CONDITIONS.length}`);

  assert.equal(BODY_SYSTEMS.length, 7);
  assert.equal(CAUSE_TYPES.length, 6);
  assert.ok(SYMPTOM_TAGS.length >= 20);

  const usedSystems = new Set(CONDITIONS.map((c) => c.bodySystem));
  for (const sys of BODY_SYSTEMS) {
    assert.ok(usedSystems.has(sys), `Missing condition coverage for bodySystem: ${sys}`);
  }

  const usedCauses = new Set(CONDITIONS.map((c) => c.causeType));
  for (const cause of CAUSE_TYPES) {
    assert.ok(usedCauses.has(cause), `Missing condition coverage for causeType: ${cause}`);
  }
});

test('every condition complies with SYMPTOM_TAGS vocabulary, 5 clues, aliases, and no self-spoiling text', () => {
  const tagSet = new Set(SYMPTOM_TAGS);
  const ids = new Set();
  const names = new Set();

  for (const cond of CONDITIONS) {
    assert.match(cond.id, /^[a-z0-9-]+$/);
    assert.equal(ids.has(cond.id), false, `Duplicate id: ${cond.id}`);
    ids.add(cond.id);

    const normName = cond.name.trim().toLowerCase();
    assert.equal(names.has(normName), false, `Duplicate name: ${cond.name}`);
    names.add(normName);

    assert.ok(cond.aliases.length >= 2, `${cond.id} needs >= 2 aliases`);
    assert.ok(cond.symptomTags.length >= 2 && cond.symptomTags.length <= 5, `${cond.id} needs 2..5 symptomTags`);
    assert.equal(new Set(cond.symptomTags).size, cond.symptomTags.length, `${cond.id} has duplicate symptomTags`);
    for (const tag of cond.symptomTags) {
      assert.ok(tagSet.has(tag), `${cond.id} has unknown symptomTag: ${tag}`);
    }

    assert.equal(cond.clues.length, 5, `${cond.id} must have exactly 5 clues`);
    const baseName = cond.name.split('(')[0].trim().toLowerCase();
    const fieldsToCheck = [cond.patientContext, ...cond.clues];
    for (const text of fieldsToCheck) {
      const lower = text.toLowerCase();
      assert.equal(lower.includes(normName), false, `${cond.id} self-spoils full name in: ${text}`);
      assert.equal(lower.includes(baseName), false, `${cond.id} self-spoils base name "${baseName}" in: ${text}`);
    }
  }
});

test('medical accuracy spot-checks across all 7 body systems and non-specialist framing', () => {
  const byId = new Map(CONDITIONS.map((c) => [c.id, c]));

  const spotChecks = [
    // Respiratory
    { id: 'common-cold', bodySystem: 'Respiratory', causeType: 'Viral', contagious: true, requiredTags: ['Runny Nose', 'Sneezing'] },
    { id: 'strep-throat', bodySystem: 'Respiratory', causeType: 'Bacterial', contagious: true, requiredTags: ['Sore Throat', 'Fever'] },
    { id: 'asthma', bodySystem: 'Respiratory', causeType: 'Allergy / Immune', contagious: false, requiredTags: ['Wheezing', 'Shortness of Breath'] },
    // Digestive
    { id: 'stomach-flu', bodySystem: 'Digestive', causeType: 'Viral', contagious: true, requiredTags: ['Vomiting', 'Diarrhea'] },
    { id: 'food-poisoning', bodySystem: 'Digestive', causeType: 'Bacterial', contagious: false, requiredTags: ['Nausea', 'Vomiting'] },
    { id: 'appendicitis', bodySystem: 'Digestive', causeType: 'Internal / Body Process', contagious: false, requiredTags: ['Tummy Pain', 'Fever'] },
    { id: 'lactose-intolerance', bodySystem: 'Digestive', causeType: 'Internal / Body Process', contagious: false, requiredTags: ['Tummy Pain', 'Diarrhea'] },
    { id: 'celiac-disease', bodySystem: 'Digestive', causeType: 'Allergy / Immune', contagious: false, requiredTags: ['Tummy Pain'] },
    // Skin & Eyes
    { id: 'chickenpox', bodySystem: 'Skin & Eyes', causeType: 'Viral', contagious: true, requiredTags: ['Skin Rash', 'Itchy Skin'] },
    { id: 'poison-ivy-rash', bodySystem: 'Skin & Eyes', causeType: 'Allergy / Immune', contagious: false, requiredTags: ['Skin Rash', 'Itchy Skin'] },
    { id: 'sunburn', bodySystem: 'Skin & Eyes', causeType: 'Physical / Environmental', contagious: false, requiredTags: ['Skin Rash'] },
    // Ears, Nose & Mouth
    { id: 'ear-infection', bodySystem: 'Ears, Nose & Mouth', causeType: 'Bacterial', contagious: false, requiredTags: ['Ear Pain', 'Fever'] },
    { id: 'nosebleed', bodySystem: 'Ears, Nose & Mouth', causeType: 'Physical / Environmental', contagious: false, requiredTags: ['Nosebleed'] },
    // Brain & Nerves
    { id: 'migraine', bodySystem: 'Brain & Nerves', causeType: 'Internal / Body Process', contagious: false, requiredTags: ['Headache', 'Light Sensitivity'] },
    { id: 'concussion', bodySystem: 'Brain & Nerves', causeType: 'Physical / Environmental', contagious: false, requiredTags: ['Headache', 'Dizziness'] },
    // Immune & Blood
    { id: 'hay-fever', bodySystem: 'Immune & Blood', causeType: 'Allergy / Immune', contagious: false, requiredTags: ['Sneezing', 'Itchy Eyes'] },
    { id: 'iron-deficiency-anemia', bodySystem: 'Immune & Blood', causeType: 'Nutrition / Lifestyle', contagious: false, requiredTags: ['Tiredness', 'Dizziness'] },
    { id: 'type-1-diabetes', bodySystem: 'Immune & Blood', causeType: 'Allergy / Immune', contagious: false, requiredTags: ['Thirst', 'Tiredness'] },
    { id: 'mono', bodySystem: 'Immune & Blood', causeType: 'Viral', contagious: true, requiredTags: ['Tiredness', 'Sore Throat'] },
    // Bones & Muscles
    { id: 'sprained-ankle', bodySystem: 'Bones & Muscles', causeType: 'Physical / Environmental', contagious: false, requiredTags: ['Joint Pain', 'Swelling'] },
    { id: 'growing-pains', bodySystem: 'Bones & Muscles', causeType: 'Internal / Body Process', contagious: false, requiredTags: ['Muscle Ache'] },
    { id: 'vitamin-d-deficiency', bodySystem: 'Bones & Muscles', causeType: 'Nutrition / Lifestyle', contagious: false, requiredTags: ['Muscle Ache', 'Tiredness'] }
  ];

  for (const check of spotChecks) {
    const cond = byId.get(check.id);
    assert.ok(cond, `Missing spot-check condition: ${check.id}`);
    assert.equal(cond.bodySystem, check.bodySystem, `${check.id} bodySystem mismatch`);
    assert.equal(cond.causeType, check.causeType, `${check.id} causeType mismatch`);
    assert.equal(cond.contagious, check.contagious, `${check.id} contagious mismatch`);
    for (const tag of check.requiredTags) {
      assert.ok(cond.symptomTags.includes(tag), `${check.id} missing expected symptom tag "${tag}"`);
    }
  }

  // Ensure unexplained clinical jargon barriers are not present in player-facing text
  const forbiddenJargon = ['dyspnea', 'lymphadenopathy', 'erythema', 'hyperglycemia'];
  for (const cond of CONDITIONS) {
    const allText = [
      cond.patientContext,
      ...cond.clues,
      cond.explanation,
      cond.takeawayFact,
      cond.careNote
    ].join(' ').toLowerCase();
    for (const term of forbiddenJargon) {
      assert.equal(allText.includes(term), false, `${cond.id} uses unexplained jargon "${term}"`);
    }
  }
});

test('validateDataset rejects malformed or self-spoiling datasets', () => {
  const tooShort = validateDataset(CONDITIONS.slice(0, 5));
  assert.equal(tooShort.valid, false);
  assert.ok(tooShort.errors.some((e) => e.includes('36')));

  const cloned = CONDITIONS.map((c) => ({ ...c, clues: c.clues.slice() }));
  cloned[0].clues[2] = 'This is definitely a Common Cold case.';
  const spoiled = validateDataset(cloned);
  assert.equal(spoiled.valid, false);
  assert.ok(spoiled.errors.some((e) => e.includes('self-spoils')));
});
