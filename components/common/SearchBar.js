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
          ${isFocused ? 'ring-2  ring-yellow-500' : 'ring-1  ring-gray-600'}
          bg-neutral-800/90 backdrop-blur-sm rounded-xl`}
      >
        <MagnifyingGlassIcon className="h-5 w-5 text-gray-400 absolute left-4" />

        <input
          ref={inputRef}
          type="text" // Changed from "search" to remove browser's clear button
          value={query}
          onChange={handleInputChange}
          onFocus={() => setIsFocused(true)}
          onBlur={() => setIsFocused(false)}
          placeholder={placeholder}
          className="w-full bg-transparent pl-12 pr-12 py-3 text-gray-200 
          focus:outline-none focus:ring-0 text-base"
          aria-label={label}
        />

        {query && (
          <button
            onClick={handleClear}
            className="absolute right-4 p-1 text-gray-400 hover:text-gray-200 
              transition-colors rounded-full hover:bg-neutral-700"
            aria-label="Clear search"
          >
            <XMarkIcon className="h-4 w-4" />
          </button>
        )}
      </div>
    </div>
  );
}
