export function getDistanceInMeters(lat1, lon1, lat2, lon2) {
  const R = 6371000;
  const toRad = (value) => (value * Math.PI) / 180;

  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);

  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) *
      Math.cos(toRad(lat2)) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);

  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));

  return Math.round(R * c);
}

export function formatPremisesDistance(distance, allowedRadius) {
  const allowed = Number(allowedRadius) || 100;
  const dist = Math.round(Number(distance) || 0);
  const outside = Math.max(0, dist - allowed);

  if (outside > 0) {
    return `You are ${dist}m from hostel center — ${outside}m outside the allowed ${allowed}m premises`;
  }

  return `You are ${dist}m from hostel center (within ${allowed}m allowed premises)`;
}
