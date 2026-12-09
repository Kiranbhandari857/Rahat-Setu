function haversineKm(lat1, lng1, lat2, lng2) {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLng = ((lng2 - lng1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLng / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

export async function fetchRoadRoute(start, end) {
  if (!start?.lat || !start?.lng || !end?.lat || !end?.lng) return null;

  try {
    const url = `https://router.project-osrm.org/route/v1/driving/${start.lng},${start.lat};${end.lng},${end.lat}?overview=full&geometries=geojson`;
    const res = await fetch(url);
    const data = await res.json();

    if (data.code === 'Ok' && data.routes?.length > 0) {
      const route = data.routes[0];
      // Flip GeoJSON [lng, lat] pairs to Leaflet [lat, lng] pairs
      const coordinates = route.geometry.coordinates.map(([lng, lat]) => [lat, lng]);
      return {
        distanceKm: Number((route.distance / 1000).toFixed(2)),
        durationMin: Math.max(1, Math.round(route.duration / 60)),
        coordinates,
        isFallback: false,
      };
    }
  } catch {
    // Fall through to hill-road estimate if network/OSRM is unreachable
  }

  // Fallback: straight line with a 1.45x mountain road winding factor (~35 km/h avg)
  const straightKm = haversineKm(start.lat, start.lng, end.lat, end.lng);
  const estRoadKm = Number((straightKm * 1.45).toFixed(2));
  return {
    distanceKm: estRoadKm,
    durationMin: Math.max(1, Math.round((estRoadKm / 35) * 60)),
    coordinates: [
      [start.lat, start.lng],
      [end.lat, end.lng],
    ],
    isFallback: true,
  };
}
