import test from 'node:test';
import assert from 'node:assert/strict';

import {
  MAX_SAVED_PLANS,
  PLANS_STORAGE_KEY,
  defaultPlanName,
  isPlanSaved,
  normalizePlanForm,
  planFormKey,
  readPlans,
  removePlan,
  savePlan,
} from '../../lib/plans.js';

function memoryStorage(initial = null) {
  const data = new Map();
  if (initial !== null && initial !== undefined) {
    data.set(PLANS_STORAGE_KEY, initial);
  }

  return {
    getItem: (key) => data.get(key) ?? null,
    setItem: (key, value) => data.set(key, value),
  };
}

const form = {
  days: '5',
  destination: 'victoria-falls',
  pace: 'balanced',
  interests: ['wildlife'],
  budget: '',
};

test('normalizePlanForm clamps values and orders interests consistently', () => {
  assert.deepEqual(
    normalizePlanForm({
      days: '99',
      destination: 'victoria-falls',
      pace: 'relaxed',
      interests: ['water', 'wildlife'],
      budget: '300',
    }),
    {
      days: '21',
      destination: 'victoria-falls',
      pace: 'relaxed',
      interests: ['wildlife', 'water'],
      budget: '300',
    }
  );
});

test('planFormKey treats equivalent forms as the same plan', () => {
  assert.equal(
    planFormKey(form),
    planFormKey({ ...form, interests: ['wildlife'] })
  );
  assert.equal(
    planFormKey({ ...form, interests: ['water', 'wildlife'] }),
    planFormKey({ ...form, interests: ['wildlife', 'water'] })
  );
  assert.notEqual(planFormKey(form), planFormKey({ ...form, days: '6' }));
});

test('readPlans tolerates missing, corrupt and invalid entries', () => {
  assert.deepEqual(readPlans(memoryStorage()), []);
  assert.deepEqual(readPlans(memoryStorage('{not json')), []);
  assert.deepEqual(readPlans(memoryStorage(JSON.stringify({ not: 'an array' }))), []);

  const stored = JSON.stringify([
    { id: 'p1', name: 'Valid plan', form },
    { id: 'p2', name: 'Missing form' },
    { name: 'Missing id', form },
    { id: 'p3', name: 'Old days', form: { ...form, days: '99' } },
  ]);
  const plans = readPlans(memoryStorage(stored));

  assert.deepEqual(
    plans.map((plan) => plan.id),
    ['p1', 'p3']
  );
  assert.equal(plans[1].form.days, '21');
});

test('savePlan persists a plan and refuses to duplicate the same choices', () => {
  const storage = memoryStorage();
  const when = new Date('2026-12-16T10:00:00.000Z');
  const saved = savePlan(form, {
    storage,
    id: 'p1',
    name: 'My falls plan',
    now: when,
  });

  assert.equal(saved.saved, true);
  assert.equal(saved.alreadySaved, false);
  assert.equal(saved.plan.id, 'p1');
  assert.equal(saved.plan.name, 'My falls plan');
  assert.equal(saved.plan.createdAt, when.toISOString());
  assert.deepEqual(readPlans(storage), [saved.plan]);
  assert.equal(isPlanSaved(readPlans(storage), form), true);

  const duplicate = savePlan(
    { ...form, interests: ['wildlife'] },
    { storage, id: 'p2', name: 'Duplicate', now: new Date('2026-12-17T10:00:00.000Z') }
  );

  assert.equal(duplicate.saved, true);
  assert.equal(duplicate.alreadySaved, true);
  assert.equal(duplicate.plan.id, 'p1');
  assert.equal(readPlans(storage).length, 1);
});

test('savePlan uses a readable fallback name and unique ids', () => {
  const storage = memoryStorage();
  const when = new Date('2026-12-16T10:00:00.000Z');
  const first = savePlan(form, { storage, now: when });
  const second = savePlan(
    { ...form, days: '6' },
    { storage, now: when }
  );

  assert.equal(first.plan.name, '5-day Victoria Falls plan');
  assert.notEqual(first.plan.id, second.plan.id);
  assert.equal(defaultPlanName({ days: '3', destination: 'any' }), '3-day Zimbabwe plan');
});

test('newer plans come first and removePlan deletes one plan', () => {
  const storage = memoryStorage();
  savePlan(form, { storage, id: 'p1', name: 'First' });
  savePlan(
    { ...form, destination: 'any', days: '3', pace: 'relaxed', interests: [] },
    { storage, id: 'p2', name: 'Second' }
  );

  assert.deepEqual(
    readPlans(storage).map((plan) => plan.id),
    ['p2', 'p1']
  );

  const remaining = removePlan('p2', storage);
  assert.deepEqual(
    remaining.map((plan) => plan.id),
    ['p1']
  );
  assert.deepEqual(
    readPlans(storage).map((plan) => plan.id),
    ['p1']
  );
  assert.deepEqual(removePlan('unknown', storage), remaining);
});

test('savePlan reports failure when storage is unavailable', () => {
  const failing = {
    getItem: () => null,
    setItem: () => {
      throw new Error('quota exceeded');
    },
  };
  const outcome = savePlan(form, { storage: failing, name: 'No storage' });

  assert.equal(outcome.saved, false);
  assert.equal(outcome.plan, null);
  assert.deepEqual(outcome.plans, []);
});

test('saved plans are capped to the most recent entries', () => {
  const storage = memoryStorage();

  for (let index = 1; index <= MAX_SAVED_PLANS + 2; index += 1) {
    savePlan(
      { ...form, budget: String(index) },
      { storage, id: `p${index}`, name: `Plan ${index}` }
    );
  }

  const plans = readPlans(storage);
  assert.equal(plans.length, MAX_SAVED_PLANS);
  assert.equal(plans[0].id, `p${MAX_SAVED_PLANS + 2}`);
});
