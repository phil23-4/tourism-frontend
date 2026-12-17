import { useEffect, useState } from 'react';

import {
  PLANS_EVENT,
  isPlanSaved,
  readPlans,
  removePlan,
  savePlan,
} from '../lib/plans';

export function useSavedPlans() {
  const [plans, setPlans] = useState([]);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    const sync = () => {
      setPlans(readPlans());
      setLoaded(true);
    };
    sync();

    window.addEventListener('storage', sync);
    window.addEventListener(PLANS_EVENT, sync);
    return () => {
      window.removeEventListener('storage', sync);
      window.removeEventListener(PLANS_EVENT, sync);
    };
  }, []);

  const save = (form, options) => {
    const outcome = savePlan(form, options);
    if (outcome.saved) setPlans(outcome.plans);
    return outcome;
  };

  const remove = (id) => {
    const next = removePlan(id);
    setPlans(next);
    return next;
  };

  const isSaved = (form) => isPlanSaved(plans, form);

  return { plans, save, remove, isSaved, loaded };
}
