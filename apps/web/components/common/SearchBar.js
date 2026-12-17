import { MagnifyingGlassIcon, XMarkIcon } from '@heroicons/react/24/solid';
import { useState, useRef } from 'react';

export default function SearchBar({
  onSearch,
  className,
  placeholder,
  query,
  onClear,
  label = 'Search',
}) {
  const [isFocused, setIsFocused] = useState(false);
  const inputRef = useRef(null);
  const searchTimeout = useRef(null);

  const handleClear = () => {
    if (searchTimeout.current) {
      clearTimeout(searchTimeout.current);
      searchTimeout.current = null;
    }
    onClear();
  };

  // Handle input changes with debouncing
  const handleInputChange = (e) => {
    const value = e.target.value;

    // Clear existing timeout
    if (searchTimeout.current) {
      clearTimeout(searchTimeout.current);
    }

    // Set new timeout for search
    searchTimeout.current = setTimeout(() => {
      onSearch(value);
    }, 300);
  };


  return (
    <div className={`relative ${className}`}>
      <div
        className={`relative flex items-center transition-all duration-200 
          ${isFocused ? 'ring-2 ring-ink' : 'ring-1 ring-[#e3dfd7]'}
          rounded-full border border-transparent bg-white shadow-sm`}
      >
        <MagnifyingGlassIcon className="absolute left-5 h-5 w-5 text-ink-muted" />

        <input
          ref={inputRef}
          type="text" // Changed from "search" to remove browser's clear button
          value={query}
          onChange={handleInputChange}
          onFocus={() => setIsFocused(true)}
          onBlur={() => setIsFocused(false)}
          placeholder={placeholder}
          className="w-full border-0 bg-transparent py-3.5 pl-12 pr-12 text-base text-ink 
          placeholder:text-ink-muted focus:outline-none focus:ring-0"
          aria-label={label}
        />

        {query && (
          <button
            onClick={handleClear}
            className="absolute right-4 rounded-full p-1.5 text-ink-muted transition-colors hover:bg-[#f1efe9] hover:text-ink"
            aria-label="Clear search"
          >
            <XMarkIcon className="h-4 w-4" />
          </button>
        )}
      </div>
    </div>
  );
}
