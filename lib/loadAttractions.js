export async function loadAttractions() {
  // fetch attractions from external API endpoint
  const res = await fetch(`http://localhost:3000/v1/attractions`);

  const data = await res.json();
  return data.attraction.results;
}
