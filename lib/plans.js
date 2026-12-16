// Client-side saved trip plans.
//
// A saved plan stores the planner form values, not a frozen copy of the
// itinerary. Reopening it runs the deterministic planner again, so the plan is
// always consistent with the current catalogue and can also be shared as a
// URL. No account or server storage is required.

import { buildPlanQuery, parsePlanQuery } from './planner.js';

export const PLANS_STORAGE_KEY = 'visit-zimbabwe:plans';
export const PLANS_EVENT = 'visit-zimbabwe:plans-changed';
export const MAX_SAVED_PLANS = 20;

export function normalizePlanForm(form = {}) {
  return parsePlanQuery(buildPlanQuery(form));
}

export function planFormKey(form = {}) {
  return JSON.stringify(normalizePlanForm(form));
}

function titleCase(value) {
  return String(value || '')
    .replace(/-/g, ' ')
    .replace(/\b\w/g, (character) => character.toUpperCase());
}

export function defaultPlanName(form = {}) {
  const normalized = normalizePlanForm(form);
  const destination =
    normalized.destination === 'any' ? 'Zimbabwe' : titleCase(normalized.destination);
  return `${normalized.days}-day ${destination} plan`;
}

function isValidPlan(plan) {
  return Boolean(
    plan &&
      typeof plan.id === 'string' &&
      plan.id &&
      typeof plan.name === 'string' &&
      plan.name &&
      plan.form &&
      typeof plan.form === 'object' &&
      !Array.isArray(plan.form)
  );
}

function targetStorage(storage) {
  if (storage) return storage;
  if (typeof window === 'undefined') return null;

  try {
    return window.localStorage;
  } catch (error) {
    return null;
  }
}

function emitPlansChanged() {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(new Event(PLANS_EVENT));
}

export function readPlans(storage) {
  const target = targetStorage(storage);
  if (!target) return [];

  try {
    const raw = target.getItem(PLANS_STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    if (!Array.isArray(parsed)) return [];

    return parsed
      .filter(isValidPlan)
      .map((plan) => ({ ...plan, form: normalizePlanForm(plan.form) }))
      .slice(0, MAX_SAVED_PLANS);
  } catch (error) {
    return [];
  }
}

export function isPlanSaved(plans = [], form = {}) {
  const key = planFormKey(form);
  return plans.some((plan) => planFormKey(plan.form) === key);
}

export function savePlan(form = {}, options = {}) {
  const normalized = normalizePlanForm(form);
  const current = readPlans(options.storage);
  const existing = current.find((plan) => planFormKey(plan.form) === JSON.stringify(normalized));

  if (existing) {
    return { plans: current, plan: existing, saved: true, alreadySaved: true };
  }

  const now = options.now instanceof Date ? options.now : new Date();
  const baseId = options.id || `plan-${now.getTime().toString(36)}`;
  let id = baseId;
  let suffix = 1;
  while (current.some((plan) => plan.id === id)) {
    suffix += 1;
    id = `${baseId}-${suffix}`;
  }

  const plan = {
    id,
    name: options.name || defaultPlanName(normalized),
    createdAt: now.toISOString(),
    form: normalized,
  };
  const next = [plan, ...current].slice(0, MAX_SAVED_PLANS);
  const target = targetStorage(options.storage);

  if (!target) {
    return { plans: current, plan: null, saved: false, alreadySaved: false };
  }

  try {
    target.setItem(PLANS_STORAGE_KEY, JSON.stringify(next));
  } catch (error) {
    return { plans: current, plan: null, saved: false, alreadySaved: false };
  }

  emitPlansChanged();
  return { plans: next, plan, saved: true, alreadySaved: false };
}

export function removePlan(id, storage) {
  const current = readPlans(storage);
  const next = current.filter((plan) => plan.id !== id);
  if (next.length === current.length) return current;

  const target = targetStorage(storage);
  if (!target) return current;

  try {
    target.setItem(PLANS_STORAGE_KEY, JSON.stringify(next));
  } catch (error) {
    return current;
  }

  emitPlansChanged();
  return next;
}
