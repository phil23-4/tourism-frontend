export async function loadDestinations() {
  try {
    const res = await fetch(`http://localhost:3000/v1/destinations`);

    if (!res.ok) {
      throw new Error('Failed to fetch destinations');
    }

    const data = await res.json();
    return data.results || [];
  } catch (error) {
    console.error('Error loading destinations:', error);
    return [];
  }
}

export async function loadAttraction({ filters = {} } = {}) {
  try {
    // Convert filters to query string
    const filterParams = Object.entries(filters)
      .flatMap(([section, values]) =>
        Object.entries(values)
          .filter(([_, checked]) => checked)
          .map(([value]) => `${section}=${value}`)
      )
      .join('&');

    const url = `http://localhost:3000/v1/attractions?${filterParams}`;
    console.log('Fetching attractions from:', url);

    const response = await fetch(url, {
      headers: {
        'Cache-Control': 'max-age=0, s-maxage=3600',
      },
    });

    if (!response.ok) {
      throw new Error(`Failed to fetch attractions: ${response.status}`);
    }

    const data = await response.json(); // Fixed: changed res to response
    console.log('API Response:', data);

    if (!data || !data.attractions) {
      console.error('Invalid API response structure:', data);
      throw new Error('Invalid API response structure');
    }

    return {
      attractions: data.attractions.results || [],
      totalPages: data.totalPages || 1,
      currentPage: data.page || 1,
    };
  } catch (error) {
    console.error('Error loading attractions:', error);
    return {
      attractions: [],
      totalPages: 1,
      currentPage: 1,
    };
  }
}

// Add this function alongside your existing data loading functions
export async function loadTours() {
  try {
    const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/v1/tours`);
    if (!response.ok) throw new Error('Failed to fetch tours');

    const data = await response.json();
    return {
      tours: data.tour.results || [],
      totalPages: Math.ceil((data.tour.results || []).length / 9), // 9 items per page
    };
  } catch (error) {
    console.error('Error loading tours:', error);
    return { tours: [], totalPages: 1 };
  }
}
