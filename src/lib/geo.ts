// Great-circle distance in km (haversine). Used in the browser (Near me) and on
// the server (sorting providers by distance).
export function distanceKm(a: { lat: number; lng: number }, b: { lat: number; lng: number }): number {
  const rad = (d: number) => (d * Math.PI) / 180;
  const dLat = rad(b.lat - a.lat);
  const dLng = rad(b.lng - a.lng);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * 6371 * Math.asin(Math.sqrt(h));
}

// "?near=13.91,75.07" → a point, or null. Rounded to 2 decimals (~1 km): enough
// to sort by distance, and the viewer's exact position is never needed.
export function parseNear(value: string | string[] | undefined): { lat: number; lng: number } | null {
  if (typeof value !== 'string') return null;
  const [lat, lng] = value.split(',').map(Number);
  if (!Number.isFinite(lat) || !Number.isFinite(lng) || lat < 11.5 || lat > 18.5 || lng < 74 || lng > 78.6) return null;
  return { lat: Math.round(lat * 100) / 100, lng: Math.round(lng * 100) / 100 };
}

export function formatNear(p: { lat: number; lng: number }): string {
  return `${p.lat.toFixed(2)},${p.lng.toFixed(2)}`;
}
