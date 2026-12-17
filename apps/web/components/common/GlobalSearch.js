import dynamic from 'next/dynamic';
import { useEffect, useState } from 'react';
import { MagnifyingGlassIcon } from '@heroicons/react/24/outline';

const SearchDialog = dynamic(() => import('./SearchDialog'), { ssr: false });

export default function GlobalSearch() {
  const [open, setOpen] = useState(false);
  const [shortcut, setShortcut] = useState('Ctrl');

  useEffect(() => {
    if (/mac/i.test(window.navigator.platform)) setShortcut('⌘');
  }, []);

  useEffect(() => {
    const onKeyDown = (event) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        setOpen(true);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="-my-1 inline-flex items-center gap-2 rounded-lg px-3 py-2 text-gray-100 transition-colors hover:bg-white/10 hover:text-yellow-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-yellow-400"
        aria-label="Search attractions, tours and destinations"
      >
        <MagnifyingGlassIcon className="h-5 w-5" aria-hidden="true" />
        <span className="hidden text-sm font-medium xl:inline">Search</span>
        <kbd className="hidden rounded border border-white/20 px-1.5 py-0.5 text-[10px] text-gray-400 2xl:inline">
          {shortcut} K
        </kbd>
      </button>

      {open && <SearchDialog open={open} onClose={() => setOpen(false)} />}
    </>
  );
}
