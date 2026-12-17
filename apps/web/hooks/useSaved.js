import { useEffect, useState } from 'react';
import { isSavedIn, readSaved, SAVED_EVENT, toggleSaved } from '../lib/saved';

export function useSaved() {
  const [saved, setSaved] = useState([]);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    const sync = () => {
      setSaved(readSaved());
      setLoaded(true);
    };
    sync();

    window.addEventListener('storage', sync);
    window.addEventListener(SAVED_EVENT, sync);
    return () => {
      window.removeEventListener('storage', sync);
      window.removeEventListener(SAVED_EVENT, sync);
    };
  }, []);

  const toggle = (item) => setSaved(toggleSaved(item));
  const isSaved = (item) => isSavedIn(saved, item);

  return { saved, toggle, isSaved, loaded };
}
