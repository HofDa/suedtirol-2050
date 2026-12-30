// Distances in ground metres. Keep a single spacing grid across road fragments,
// including opposite carriageways and the spokes of roundabouts.
export function streetLights(roads, free, height, limit) {
  const lamps = [], grid = new Map(), spacing = 18;
  function crowded(x, z, i, j) {
    for (let a = i - 1; a <= i + 1; a++) for (let b = j - 1; b <= j + 1; b++) {
      const bucket = grid.get(a * 100003 + b);
      if (bucket?.some(l => (l.x - x) ** 2 + (l.z - z) ** 2 < spacing ** 2)) return true;
    }
    return false;
  }
  for (const r of roads) {
    if (!r.car || r.bridge || r.c === 'motorway' || r.c === 'trunk') continue;
    let next = 13, side = 1;
    for (let k = 1; k < r.pts.length; k++) {
      const a = r.pts[k - 1], b = r.pts[k], dx = b.x - a.x, dz = b.z - a.z;
      const len = Math.hypot(dx, dz);
      if (!len) continue;
      for (; next <= len; next += 32) {
        for (const sign of [side, -side]) {
          const nx = -dz / len * sign, nz = dx / len * sign;
          const x = a.x + dx * next / len + nx * (r.w / 2 + 1.15);
          const z = a.z + dz * next / len + nz * (r.w / 2 + 1.15);
          const i = Math.floor(x / spacing), j = Math.floor(z / spacing);
          if (crowded(x, z, i, j) || !free(x, z)) continue;
          const l = {x, z, y: height(x, z), dx: -nx, dz: -nz};
          const key = i * 100003 + j;
          if (!grid.has(key)) grid.set(key, []);
          grid.get(key).push(l);
          lamps.push(l);
          if (lamps.length >= limit) return lamps;
          side = -sign;
          break;
        }
      }
      next -= len;
    }
  }
  return lamps;
}

// Move only the rendered trunk. The discovery pin retains the source coordinates.
export function treePosition(spot, free) {
  if (free(spot.x, spot.z)) return {x: spot.x, z: spot.z};
  for (let r = 1; r <= 14; r++) {
    for (let i = 0; i < 6 * r; i++) {
      const angle = i * Math.PI / (3 * r);
      const x = spot.x + r * Math.cos(angle), z = spot.z + r * Math.sin(angle);
      if (free(x, z)) return {x, z};
    }
  }
  return null;
}

// The forest cells of the whole square are often more than a tablet can draw.
// Woods around the start stay complete, those further out are thinned evenly
// in all directions and their trees grow a little, so the canopy stays closed.
export function thinForest(woods, budget, near = 800) {
  if (woods.length <= budget) return woods;
  const close = [], far = [];
  for (const t of woods) (Math.hypot(t.x, t.z) < near ? close : far).push(t);
  const pick = (list, room) => {
    const share = Math.max(0, room) / (list.length || 1);
    if (share >= 1) return list;
    // every tree moves the sum on by its share; a whole step keeps one
    const grow = Math.min(1.4, share ** -.3), out = [];
    for (let i = 0; i < list.length; i++) if (Math.floor((i + 1) * share) > Math.floor(i * share)) out.push({...list[i], s: list[i].s * grow});
    return out;
  };
  const inner = pick(close, budget);
  return [...inner, ...pick(far, budget - inner.length)];
}
