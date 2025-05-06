export async function loadAttractions() {
  // fetch attractions from external API endpoint
  const res = await fetch(`https://api-tourism.onrender.com/v1/attractions`);

  const data = await res.json();
  return data.attraction.results;
}
