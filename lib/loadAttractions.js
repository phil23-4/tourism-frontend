import { loadAttraction } from './data';

export async function loadAttractions() {
  const { attractions } = await loadAttraction();
  return attractions;
}
