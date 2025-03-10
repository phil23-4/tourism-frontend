import { useState, useRef } from 'react';

export function useAttractionFilters(initialAttractions) {
  const [activeFilters, setActiveFilters] = useState({});
  const [activeSort, setActiveSort] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [attractions, setAttractions] = useState(initialAttractions);
  const [currentPage, setCurrentPage] = useState(1);

  const checkboxRefs = useRef(new Map());

  const applyFilters = (attractions, filters, sort) => {
    let results = [...attractions];

    if (!hasActiveFilters(filters) && !sort) {
      return results;
    }

    // Apply filters
    Object.entries(filters).forEach(([filterType, activeValues]) => {
      if (Object.values(activeValues).some((v) => v)) {
        results = results.filter((attraction) =>
          filterMatches(attraction, filterType, activeValues)
        );
      }
    });

    // Apply sort
    if (sort) {
      results = sortAttractions(results, sort);
    }

    return results;
  };

  const clearFilters = () => {
    setIsLoading(true);
    setActiveFilters({
      location: {}, // Initialize all filters to empty objects
      category: {},
      rating: {},
      distance: {},
    });
    setActiveSort('');
    setAttractions(initialAttractions);
    setCurrentPage(1);
    checkboxRefs.current.forEach((checkbox) => {
      if (checkbox) checkbox.checked = false;
    });
    setIsLoading(false);
  };

  return {
    activeFilters,
    setActiveFilters,
    activeSort,
    setActiveSort,
    checkboxRefs,
    applyFilters,
    clearFilters,
  };
}
