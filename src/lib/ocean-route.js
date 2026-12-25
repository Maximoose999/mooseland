// Ocean routing for ship legs. The globe's Earth texture doubles as a land
// mask: every pixel is classified by how blue it is, then ships are routed
// across the water cells with A*, never across land.

const GRID_W = 720;
const GRID_H = 360;
const MAX_ITERATIONS = 200000;
const MAX_DETOUR = 3;

const clamp = (value, lo, hi) => Math.max(lo, Math.min(hi, value));
const wrapX = (x) => ((x % GRID_W) + GRID_W) % GRID_W;

// Chokepoints ships really use. Canals and narrow straits vanish at this
// resolution, so they are opened back up by hand.
const STRAITS = [
  { from: [31.25, 32.3], to: [29.95, 32.55] },
  { from: [9.4, -79.9], to: [8.9, -79.5] },
  { from: [36.1, -5.4], to: [35.9, -5.9] },
  { from: [12.7, 43.3], to: [12.3, 43.6] },
  { from: [26.7, 56.3], to: [26.2, 56.9] },
  { from: [2.5, 101.5], to: [1.2, 103.6] },
  { from: [-5.9, 105.7], to: [-6.4, 105.9] },
  { from: [41.25, 29.05], to: [40.95, 29.0] },
  { from: [-52.6, -70.5], to: [-52.9, -69.5] },
];

const KNOWN_WATER = [
  [0, -150],
  [-30, -20],
  [20, 70],
  [-40, 100],
];

const KNOWN_LAND = [
  [25, 10],
  [55, 40],
  [-20, 130],
  [40, -100],
];

function otsu(hist, total) {
  let sum = 0;
  for (let i = 0; i < hist.length; i += 1) sum += i * hist[i];
  let sumB = 0;
  let weightB = 0;
  let best = 0;
  let bestVariance = -1;
  for (let t = 0; t < hist.length; t += 1) {
    weightB += hist[t];
    if (weightB === 0) continue;
    const weightF = total - weightB;
    if (weightF === 0) break;
    sumB += t * hist[t];
    const meanB = sumB / weightB;
    const meanF = (sum - sumB) / weightF;
    const variance = weightB * weightF * (meanB - meanF) * (meanB - meanF);
    if (variance > bestVariance) {
      bestVariance = variance;
      best = t;
    }
  }
  return best;
}

function toCell(lat, lng) {
  const x = Math.floor(((lng + 180) / 360) * GRID_W);
  const y = Math.floor(((90 - lat) / 180) * GRID_H);
  return { x: wrapX(x), y: clamp(y, 0, GRID_H - 1) };
}

const cellLat = (y) => 90 - ((y + 0.5) / GRID_H) * 180;
const cellLng = (x) => ((x + 0.5) / GRID_W) * 360 - 180;
const cellIndex = (x, y) => y * GRID_W + wrapX(x);

function isWater(mask, x, y) {
  if (y < 0 || y >= GRID_H) return false;
  return mask[cellIndex(x, y)] === 1;
}

function isCoastal(mask, x, y) {
  return (
    !isWater(mask, x + 1, y) ||
    !isWater(mask, x - 1, y) ||
    !isWater(mask, x, y + 1) ||
    !isWater(mask, x, y - 1)
  );
}

function carve(mask, a, b, radius) {
  const steps = 240;
  for (let s = 0; s <= steps; s += 1) {
    const t = s / steps;
    const cell = toCell(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t);
    for (let dy = -radius; dy <= radius; dy += 1) {
      for (let dx = -radius; dx <= radius; dx += 1) {
        const y = cell.y + dy;
        if (y < 0 || y >= GRID_H) continue;
        mask[cellIndex(cell.x + dx, y)] = 1;
      }
    }
  }
}

function plausible(water) {
  const share = water.reduce((sum, value) => sum + value, 0) / water.length;
  if (share < 0.35 || share > 0.93) return false;
  const waterHits = KNOWN_WATER.filter(([lat, lng]) => {
    const cell = toCell(lat, lng);
    return isWater(water, cell.x, cell.y);
  }).length;
  const landHits = KNOWN_LAND.filter(([lat, lng]) => {
    const cell = toCell(lat, lng);
    return !isWater(water, cell.x, cell.y);
  }).length;
  return waterHits >= 3 && landHits >= 3;
}

export function buildWaterMask(image) {
  try {
    const canvas = document.createElement("canvas");
    canvas.width = GRID_W;
    canvas.height = GRID_H;
    const ctx = canvas.getContext("2d", { willReadFrequently: true });
    if (!ctx) return null;
    ctx.drawImage(image, 0, 0, GRID_W, GRID_H);
    const { data } = ctx.getImageData(0, 0, GRID_W, GRID_H);

    const total = GRID_W * GRID_H;
    const blueness = new Float32Array(total);
    const hist = new Uint32Array(512);
    for (let i = 0; i < total; i += 1) {
      const value = data[i * 4 + 2] - (data[i * 4] + data[i * 4 + 1]) / 2;
      blueness[i] = value;
      hist[Math.round(value) + 255] += 1;
    }

    // The automatic split is tried first; the fixed thresholds are there in
    // case the texture's colour balance shifts the histogram.
    const candidates = [otsu(hist, total) - 255, 8, 20, 34];
    for (let c = 0; c < candidates.length; c += 1) {
      const water = new Uint8Array(total);
      for (let i = 0; i < total; i += 1) {
        water[i] = blueness[i] > candidates[c] ? 1 : 0;
      }
      STRAITS.forEach((strait) => carve(water, strait.from, strait.to, 1));
      if (plausible(water)) return water;
    }

    return null;
  } catch {
    return null;
  }
}

class MinHeap {
  constructor() {
    this.items = [];
    this.priorities = [];
  }

  get size() {
    return this.items.length;
  }

  swap(a, b) {
    const item = this.items[a];
    this.items[a] = this.items[b];
    this.items[b] = item;
    const priority = this.priorities[a];
    this.priorities[a] = this.priorities[b];
    this.priorities[b] = priority;
  }

  push(item, priority) {
    this.items.push(item);
    this.priorities.push(priority);
    let index = this.items.length - 1;
    while (index > 0) {
      const parent = (index - 1) >> 1;
      if (this.priorities[parent] <= this.priorities[index]) break;
      this.swap(parent, index);
      index = parent;
    }
  }

  pop() {
    const top = this.items[0];
    const lastItem = this.items.pop();
    const lastPriority = this.priorities.pop();
    if (this.items.length) {
      this.items[0] = lastItem;
      this.priorities[0] = lastPriority;
      let index = 0;
      for (;;) {
        const left = index * 2 + 1;
        const right = left + 1;
        let smallest = index;
        if (left < this.items.length && this.priorities[left] < this.priorities[smallest]) {
          smallest = left;
        }
        if (right < this.items.length && this.priorities[right] < this.priorities[smallest]) {
          smallest = right;
        }
        if (smallest === index) break;
        this.swap(smallest, index);
        index = smallest;
      }
    }
    return top;
  }
}

function nearestWater(mask, cell, radius = 10) {
  if (isWater(mask, cell.x, cell.y)) return cell;
  let best = null;
  let bestDistance = Infinity;
  for (let r = 1; r <= radius; r += 1) {
    for (let dy = -r; dy <= r; dy += 1) {
      for (let dx = -r; dx <= r; dx += 1) {
        if (Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue;
        const y = cell.y + dy;
        if (y < 0 || y >= GRID_H) continue;
        if (!isWater(mask, cell.x + dx, y)) continue;
        const distance = dx * dx + dy * dy;
        if (distance < bestDistance) {
          bestDistance = distance;
          best = { x: wrapX(cell.x + dx), y };
        }
      }
    }
    if (best) return best;
  }
  return null;
}

function segmentClear(mask, a, b) {
  let dx = b.x - a.x;
  if (dx > GRID_W / 2) dx -= GRID_W;
  if (dx < -GRID_W / 2) dx += GRID_W;
  const dy = b.y - a.y;
  const steps = Math.max(2, Math.ceil(Math.max(Math.abs(dx), Math.abs(dy)) * 3));
  for (let s = 1; s < steps; s += 1) {
    const t = s / steps;
    const x = wrapX(Math.round(a.x + dx * t));
    const y = clamp(Math.round(a.y + dy * t), 0, GRID_H - 1);
    if (!mask[y * GRID_W + x]) return false;
  }
  return true;
}

function stringPull(mask, cells) {
  const out = [cells[0]];
  let index = 0;
  while (index < cells.length - 1) {
    let best = index + 1;
    for (let next = index + 2; next < cells.length; next += 1) {
      if (!segmentClear(mask, cells[index], cells[next])) break;
      best = next;
    }
    out.push(cells[best]);
    index = best;
  }
  return out;
}

function cellDistance(a, b) {
  let dx = b.x - a.x;
  if (dx > GRID_W / 2) dx -= GRID_W;
  if (dx < -GRID_W / 2) dx += GRID_W;
  const lat = cellLat(Math.round((a.y + b.y) / 2));
  const stepX = (360 / GRID_W) * Math.cos((lat * Math.PI) / 180);
  return Math.hypot(dx * stepX, b.y - a.y);
}

function search(mask, from, to) {
  if (!mask || !from || !to) return null;

  const start = nearestWater(mask, toCell(Number(from.lat), Number(from.lng)));
  const goal = nearestWater(mask, toCell(Number(to.lat), Number(to.lng)));
  if (!start || !goal) return null;

  const startIndex = start.y * GRID_W + start.x;
  const goalIndex = goal.y * GRID_W + goal.x;
  if (startIndex === goalIndex) return null;

  const total = GRID_W * GRID_H;
  const gScore = new Float32Array(total).fill(Infinity);
  const cameFrom = new Int32Array(total).fill(-1);
  const closed = new Uint8Array(total);
  const heap = new MinHeap();

  gScore[startIndex] = 0;
  heap.push(startIndex, 0);

  let iterations = 0;
  let found = false;

  while (heap.size) {
    const current = heap.pop();
    if (closed[current]) continue;
    if (current === goalIndex) {
      found = true;
      break;
    }
    closed[current] = 1;
    iterations += 1;
    if (iterations > MAX_ITERATIONS) return null;

    const cx = current % GRID_W;
    const cy = (current - cx) / GRID_W;
    const stepX = (360 / GRID_W) * Math.max(0.08, Math.cos((cellLat(cy) * Math.PI) / 180));
    const stepY = 180 / GRID_H;

    for (let dy = -1; dy <= 1; dy += 1) {
      const ny = cy + dy;
      if (ny < 0 || ny >= GRID_H) continue;
      for (let dx = -1; dx <= 1; dx += 1) {
        if (dx === 0 && dy === 0) continue;
        const nx = wrapX(cx + dx);
        const neighbour = ny * GRID_W + nx;
        if (!mask[neighbour] || closed[neighbour]) continue;

        const distance = Math.hypot(dx * stepX, dy * stepY);
        const tentative = gScore[current] + distance * (isCoastal(mask, nx, ny) ? 1.15 : 1);
        if (tentative >= gScore[neighbour]) continue;

        gScore[neighbour] = tentative;
        cameFrom[neighbour] = current;

        let goalDx = goal.x - nx;
        if (goalDx > GRID_W / 2) goalDx -= GRID_W;
        if (goalDx < -GRID_W / 2) goalDx += GRID_W;
        heap.push(neighbour, tentative + Math.hypot(goalDx * stepX, (goal.y - ny) * stepY));
      }
    }
  }

  if (!found) return null;

  const cells = [];
  let cursor = goalIndex;
  while (cursor !== -1) {
    const x = cursor % GRID_W;
    cells.push({ x, y: (cursor - x) / GRID_W });
    if (cursor === startIndex) break;
    cursor = cameFrom[cursor];
  }
  cells.reverse();
  if (cells.length < 2) return null;

  const simplified = stringPull(mask, cells);

  let length = 0;
  for (let i = 1; i < simplified.length; i += 1) {
    length += cellDistance(simplified[i - 1], simplified[i]);
  }
  const direct = cellDistance(simplified[0], simplified[simplified.length - 1]);
  if (direct > 0 && length > direct * MAX_DETOUR) return null;

  return simplified.map((cell) => ({ lat: cellLat(cell.y), lng: cellLng(cell.x) }));
}

// Opens the coastal land cells so a narrow strait the coarse mask closed can
// still be threaded, rather than falling back to a line over a continent.
function relax(mask) {
  const out = mask.slice();
  for (let y = 1; y < GRID_H - 1; y += 1) {
    for (let x = 0; x < GRID_W; x += 1) {
      if (mask[y * GRID_W + x]) continue;
      if (isCoastal(mask, x, y)) out[y * GRID_W + x] = 1;
    }
  }
  return out;
}

// Returns an ocean-only path between two places, or null when it cannot be
// found (the caller then draws a plain arc).
export function routeOceanPath(mask, from, to) {
  if (!mask || !from || !to) return null;
  const strict = search(mask, from, to);
  if (strict) return strict;
  return search(relax(mask), from, to);
}