// The globe wears a bright hand-drawn surface instead of satellite imagery.
// Land and water are painted from the same 720x360 land mask the ship router
// uses, so the map and the sea lanes always agree.

const GRID_W = 720;
const GRID_H = 360;

const OCEAN_EQUATOR = [66, 246, 210];
const OCEAN_POLE = [12, 152, 145];
const LAND_WARM = [255, 227, 165];
const LAND_SNOW = [238, 251, 242];
const COAST = [188, 255, 234];

const mix = (a, b, t) => Math.round(a + (b - a) * t);

function createCanvas(width, height) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  return canvas;
}

export function buildGlobeSurface(mask) {
  const cellCanvas = createCanvas(GRID_W, GRID_H);
  const cellCtx = cellCanvas.getContext("2d");
  const image = cellCtx.createImageData(GRID_W, GRID_H);
  const data = image.data;

  const waterAt = (x, y) => {
    if (!mask) return true;
    if (y < 0 || y >= GRID_H) return false;
    const wrapped = ((x % GRID_W) + GRID_W) % GRID_W;
    return mask[y * GRID_W + wrapped] === 1;
  };

  for (let y = 0; y < GRID_H; y += 1) {
    const lat = 90 - ((y + 0.5) / GRID_H) * 180;
    const warmth = 1 - Math.min(1, Math.abs(lat) / 90);
    const snow = Math.min(1, Math.max(0, (Math.abs(lat) - 62) / 20));

    for (let x = 0; x < GRID_W; x += 1) {
      const index = (y * GRID_W + x) * 4;
      let color;

      if (waterAt(x, y)) {
        const coastal =
          !waterAt(x + 1, y) ||
          !waterAt(x - 1, y) ||
          !waterAt(x, y + 1) ||
          !waterAt(x, y - 1);
        color = coastal
          ? COAST
          : [
              mix(OCEAN_POLE[0], OCEAN_EQUATOR[0], warmth),
              mix(OCEAN_POLE[1], OCEAN_EQUATOR[1], warmth),
              mix(OCEAN_POLE[2], OCEAN_EQUATOR[2], warmth),
            ];
      } else {
        color = [
          mix(LAND_WARM[0], LAND_SNOW[0], snow),
          mix(LAND_WARM[1], LAND_SNOW[1], snow),
          mix(LAND_WARM[2], LAND_SNOW[2], snow),
        ];
      }

      data[index] = color[0];
      data[index + 1] = color[1];
      data[index + 2] = color[2];
      data[index + 3] = 255;
    }
  }

  cellCtx.putImageData(image, 0, 0);

  const canvas = createCanvas(GRID_W * 2, GRID_H * 2);
  const ctx = canvas.getContext("2d");
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(cellCanvas, 0, 0, canvas.width, canvas.height);

  ctx.strokeStyle = "rgba(255, 255, 255, 0.10)";
  ctx.lineWidth = 1;
  for (let lng = -180; lng <= 180; lng += 30) {
    const x = ((lng + 180) / 360) * canvas.width;
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, canvas.height);
    ctx.stroke();
  }
  for (let lat = -60; lat <= 60; lat += 30) {
    const y = ((90 - lat) / 180) * canvas.height;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(canvas.width, y);
    ctx.stroke();
  }

  return canvas;
}

function seeded(seed) {
  let value = seed;
  return () => {
    value = (value * 1664525 + 1013904223) % 4294967296;
    return value / 4294967296;
  };
}

export function buildCloudTexture() {
  const width = 1024;
  const height = 512;
  const canvas = createCanvas(width, height);
  const ctx = canvas.getContext("2d");
  const random = seeded(222);

  for (let i = 0; i < 130; i += 1) {
    const x = random() * width;
    const y = random() * height;
    const radius = 16 + random() * 62;
    const alpha = 0.07 + random() * 0.17;
    const fade = Math.sin((y / height) * Math.PI);

    [-width, 0, width].forEach((offset) => {
      const gradient = ctx.createRadialGradient(x + offset, y, radius * 0.15, x + offset, y, radius);
      gradient.addColorStop(0, `rgba(255, 255, 255, ${alpha * fade})`);
      gradient.addColorStop(1, "rgba(255, 255, 255, 0)");
      ctx.fillStyle = gradient;
      ctx.beginPath();
      ctx.arc(x + offset, y, radius, 0, Math.PI * 2);
      ctx.fill();
    });
  }

  return canvas;
}