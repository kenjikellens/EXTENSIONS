// Assign closest pairs first. When an eye disappears, its old mask must
// not claim the other eye just because it comes first in the array.
export function matchEyes(current, candidates, maxDistance) {
  const pairs = [];
  for (const eye of current) {
    for (const candidate of candidates) {
      if (eye.side && candidate.side && eye.side !== candidate.side) continue;
      const distance = Math.hypot(eye.cx - candidate.cx, eye.cy - candidate.cy);
      if (distance <= maxDistance) pairs.push({ eye, candidate, distance });
    }
  }
  pairs.sort((a, b) => a.distance - b.distance);
  const matches = new Map();
  const used = new Set();
  for (const { eye, candidate } of pairs) {
    if (matches.has(eye) || used.has(candidate)) continue;
    matches.set(eye, candidate);
    used.add(candidate);
  }
  return matches;
}
