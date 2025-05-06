export default async function handler(req, res) {
  try {
    const { params } = req.query;

    if (!params || params.length < 5) {
      return res.status(400).json({
        status: 'error',
        message: 'Invalid parameters',
      });
    }

    const [distance, _, coordinates, __, unit] = params;
    const [lat, lng] = coordinates.split(',');

    // Make request to your backend API
    const response = await fetch(
      `https://api-tourism.onrender.com/v1/attractions/attractions-within/${distance}/center/${lat},${lng}/unit/${unit}`
    );

    if (!response.ok) {
      throw new Error(`Backend API responded with status: ${response.status}`);
    }

    const data = await response.json();

    // Transform the response to match expected format
    const transformedData = {
      status: 'success',
      data: {
        attractions: Array.isArray(data.attraction)
          ? data.attraction
          : Array.isArray(data.attraction)
            ? data.attraction
            : [],
      },
    };

    res.status(200).json(transformedData);
  } catch (error) {
    console.error('Error in attractions-within API:', error);
    res.status(500).json({
      status: 'error',
      message: 'Failed to fetch attractions',
      error: error.message,
    });
  }
}
