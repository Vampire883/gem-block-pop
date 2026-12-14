import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';

// Pure Node.js RGBA -> PNG encoder (zero external dependencies!)
function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    c ^= buf[i];
    for (let k = 0; k < 8; k++) {
      c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
  }
  return (c ^ 0xffffffff) >>> 0;
}

function makeChunk(type, data) {
  const typeBuf = Buffer.from(type, 'ascii');
  const lenBuf = Buffer.alloc(4);
  lenBuf.writeUInt32BE(data.length, 0);
  const crcBuf = Buffer.alloc(4);
  crcBuf.writeUInt32BE(crc32(Buffer.concat([typeBuf, data])), 0);
  return Buffer.concat([lenBuf, typeBuf, data, crcBuf]);
}

function encodePNG(width, height, rgba) {
  const raw = Buffer.alloc(height * (1 + width * 4));
  for (let y = 0; y < height; y++) {
    const rowStart = y * (1 + width * 4);
    raw[rowStart] = 0; // filter none
    rgba.copy(raw, rowStart + 1, y * width * 4, (y + 1) * width * 4);
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // RGBA
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;

  const compressed = zlib.deflateSync(raw, { level: 9 });
  const sig = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  return Buffer.concat([
    sig,
    makeChunk('IHDR', ihdr),
    makeChunk('IDAT', compressed),
    makeChunk('IEND', Buffer.alloc(0)),
  ]);
}

function lerp(a, b, t) {
  return a + (b - a) * Math.max(0, Math.min(1, t));
}

// Signed distance to a rounded rectangle centered at (cx, cy) with half-size (hw, hh) and radius r
function sdRoundRect(px, py, cx, cy, hw, hh, r) {
  const dx = Math.abs(px - cx) - (hw - r);
  const dy = Math.abs(py - cy) - (hh - r);
  const outside = Math.hypot(Math.max(dx, 0), Math.max(dy, 0));
  const inside = Math.min(Math.max(dx, dy), 0);
  return outside + inside - r;
}

function blendPixel(buf, idx, r, g, b, a) {
  if (a <= 0) return;
  const srcA = a / 255;
  const dstA = buf[idx + 3] / 255;
  const outA = srcA + dstA * (1 - srcA);
  if (outA <= 0) return;
  buf[idx] = Math.round((r * srcA + buf[idx] * dstA * (1 - srcA)) / outA);
  buf[idx + 1] = Math.round((g * srcA + buf[idx + 1] * dstA * (1 - srcA)) / outA);
  buf[idx + 2] = Math.round((b * srcA + buf[idx + 2] * dstA * (1 - srcA)) / outA);
  buf[idx + 3] = Math.round(outA * 255);
}

const GEM_PALETTES = {
  ruby: { top: [255, 112, 146], bot: [205, 20, 68], rim: [254, 180, 198] },
  sapphire: { top: [96, 175, 255], bot: [28, 92, 228], rim: [175, 218, 255] },
  amber: { top: [254, 224, 78], bot: [230, 118, 12], rim: [255, 244, 170] },
  emerald: { top: [82, 232, 138], bot: [18, 152, 68], rim: [170, 248, 198] },
  amethyst: { top: [198, 132, 252], bot: [126, 34, 206], rim: [233, 213, 255] },
  cyan: { top: [56, 226, 242], bot: [8, 135, 168], rim: [175, 248, 255] },
};

function drawGemBlock(buf, w, h, cx, cy, size, palette) {
  const half = size / 2;
  const rad = size * 0.22;
  const minX = Math.max(0, Math.floor(cx - half - 4));
  const maxX = Math.min(w - 1, Math.ceil(cx + half + 4));
  const minY = Math.max(0, Math.floor(cy - half - 4));
  const maxY = Math.min(h - 1, Math.ceil(cy + half + 6));

  for (let y = minY; y <= maxY; y++) {
    for (let x = minX; x <= maxX; x++) {
      const idx = (y * w + x) * 4;

      // Soft drop shadow
      const dShadow = sdRoundRect(x, y - size * 0.06, cx, cy, half, half, rad);
      if (dShadow < 2) {
        const sa = Math.max(0, Math.min(1, (2 - dShadow) / 4)) * 115;
        blendPixel(buf, idx, 5, 4, 18, sa);
      }

      const d = sdRoundRect(x, y, cx, cy, half, half, rad);
      if (d <= 0.75) {
        const cov = Math.max(0, Math.min(1, 0.75 - d));
        const ty = (y - (cy - half)) / size;
        const tx = (x - (cx - half)) / size;
        const t = Math.max(0, Math.min(1, ty * 0.75 + tx * 0.25));

        let r = lerp(palette.top[0], palette.bot[0], t);
        let g = lerp(palette.top[1], palette.bot[1], t);
        let b = lerp(palette.top[2], palette.bot[2], t);

        // Bottom 3D bevel darken
        if (ty > 0.82) {
          r *= 0.72;
          g *= 0.72;
          b *= 0.72;
        }

        // Outer crisp rim highlight
        if (d > -1.8) {
          const rimMix = (d + 1.8) / 1.8;
          r = lerp(r, palette.rim[0], rimMix * 0.55);
          g = lerp(g, palette.rim[1], rimMix * 0.55);
          b = lerp(b, palette.rim[2], rimMix * 0.55);
        }

        // Top glossy capsule shine
        const shineH = size * 0.13;
        const shineW = size * 0.34;
        const dShine = sdRoundRect(
          x,
          y,
          cx,
          cy - half + size * 0.2,
          shineW,
          shineH,
          shineH * 0.85
        );
        if (dShine < 0.8) {
          const sCov = Math.max(0, Math.min(1, 0.8 - dShine)) * 0.44;
          r = lerp(r, 255, sCov);
          g = lerp(g, 255, sCov);
          b = lerp(b, 255, sCov);
        }

        blendPixel(buf, idx, r, g, b, cov * 255);
      }
    }
  }
}

function renderIcon(size, mode = 'square') {
  // mode: 'square' | 'round' | 'foreground'
  const buf = Buffer.alloc(size * size * 4, 0);
  const center = size / 2;

  if (mode !== 'foreground') {
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        const idx = (y * size + x) * 4;
        let cov = 1;
        if (mode === 'round') {
          const dist = Math.hypot(x + 0.5 - center, y + 0.5 - center) - (size * 0.48);
          cov = Math.max(0, Math.min(1, 0.75 - dist));
        } else if (mode === 'rounded-square') {
          const d = sdRoundRect(x + 0.5, y + 0.5, center, center, size * 0.49, size * 0.49, size * 0.21);
          cov = Math.max(0, Math.min(1, 0.75 - d));
        }
        if (cov <= 0) continue;

        const radial = Math.hypot(x - center, y - size * 0.28) / (size * 0.85);
        const r = Math.round(lerp(42, 13, radial));
        const g = Math.round(lerp(36, 11, radial));
        const b = Math.round(lerp(108, 38, radial));
        buf[idx] = r;
        buf[idx + 1] = g;
        buf[idx + 2] = b;
        buf[idx + 3] = Math.round(cov * 255);
      }
    }
  }

  // Draw 2x2 Gem Block cluster in center
  const scale = mode === 'foreground' ? 0.52 : 0.72;
  const clusterSpan = size * scale;
  const tileSize = clusterSpan * 0.455;
  const offset = clusterSpan * 0.265;

  drawGemBlock(buf, size, size, center - offset, center - offset, tileSize, GEM_PALETTES.ruby);
  drawGemBlock(buf, size, size, center + offset, center - offset, tileSize, GEM_PALETTES.sapphire);
  drawGemBlock(buf, size, size, center - offset, center + offset, tileSize, GEM_PALETTES.amber);
  drawGemBlock(buf, size, size, center + offset, center + offset, tileSize, GEM_PALETTES.emerald);

  return encodePNG(size, size, buf);
}

function renderSplash(w, h) {
  const buf = Buffer.alloc(w * h * 4, 0);
  const cx = w / 2;
  const cy = h / 2;
  const maxR = Math.hypot(w, h) * 0.6;

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const idx = (y * w + x) * 4;
      const t = Math.hypot(x - cx, y - cy * 0.85) / maxR;
      buf[idx] = Math.round(lerp(38, 11, t));
      buf[idx + 1] = Math.round(lerp(33, 10, t));
      buf[idx + 2] = Math.round(lerp(98, 31, t));
      buf[idx + 3] = 255;
    }
  }

  const logoSpan = Math.min(w, h) * 0.28;
  const tileSize = logoSpan * 0.45;
  const offset = logoSpan * 0.265;

  drawGemBlock(buf, w, h, cx - offset, cy - offset, tileSize, GEM_PALETTES.ruby);
  drawGemBlock(buf, w, h, cx + offset, cy - offset, tileSize, GEM_PALETTES.sapphire);
  drawGemBlock(buf, w, h, cx - offset, cy + offset, tileSize, GEM_PALETTES.amber);
  drawGemBlock(buf, w, h, cx + offset, cy + offset, tileSize, GEM_PALETTES.emerald);

  return encodePNG(w, h, buf);
}

function renderFeatureGraphic(w = 1024, h = 500) {
  const buf = Buffer.alloc(w * h * 4, 0);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const idx = (y * w + x) * 4;
      const t = Math.hypot(x - w * 0.5, y - h * 0.4) / (w * 0.65);
      buf[idx] = Math.round(lerp(46, 12, t));
      buf[idx + 1] = Math.round(lerp(38, 11, t));
      buf[idx + 2] = Math.round(lerp(116, 36, t));
      buf[idx + 3] = 255;
    }
  }

  // Decorative 4x3 mosaic of glowing gem blocks centered cleanly
  const layout = [
    ['ruby', 'amber', 'sapphire', 'emerald'],
    ['amethyst', 'ruby', 'cyan', 'amber'],
    ['sapphire', 'emerald', 'amethyst', 'ruby'],
  ];
  const tile = 96;
  const gap = 12;
  const totalW = 4 * tile + 3 * gap;
  const totalH = 3 * tile + 2 * gap;
  const startX = (w - totalW) / 2 + tile / 2;
  const startY = (h - totalH) / 2 + tile / 2;

  for (let r = 0; r < 3; r++) {
    for (let c = 0; c < 4; c++) {
      const key = layout[r][c];
      drawGemBlock(
        buf,
        w,
        h,
        startX + c * (tile + gap),
        startY + r * (tile + gap),
        tile,
        GEM_PALETTES[key]
      );
    }
  }

  return encodePNG(w, h, buf);
}

const root = process.cwd();
const resDir = path.join(root, 'android', 'app', 'src', 'main', 'res');

const mipmaps = [
  { folder: 'mipmap-mdpi', size: 48, fg: 108 },
  { folder: 'mipmap-hdpi', size: 72, fg: 162 },
  { folder: 'mipmap-xhdpi', size: 96, fg: 216 },
  { folder: 'mipmap-xxhdpi', size: 144, fg: 324 },
  { folder: 'mipmap-xxxhdpi', size: 192, fg: 432 },
];

for (const m of mipmaps) {
  const dir = path.join(resDir, m.folder);
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, 'ic_launcher.png'), renderIcon(m.size, 'rounded-square'));
  fs.writeFileSync(path.join(dir, 'ic_launcher_round.png'), renderIcon(m.size, 'round'));
  fs.writeFileSync(path.join(dir, 'ic_launcher_foreground.png'), renderIcon(m.fg, 'foreground'));
}

const splashTargets = [
  { folder: 'drawable', w: 480, h: 800 },
  { folder: 'drawable-port-mdpi', w: 320, h: 480 },
  { folder: 'drawable-port-hdpi', w: 480, h: 800 },
  { folder: 'drawable-port-xhdpi', w: 720, h: 1280 },
  { folder: 'drawable-port-xxhdpi', w: 960, h: 1600 },
  { folder: 'drawable-port-xxxhdpi', w: 1280, h: 1920 },
  { folder: 'drawable-land-mdpi', w: 480, h: 320 },
  { folder: 'drawable-land-hdpi', w: 800, h: 480 },
  { folder: 'drawable-land-xhdpi', w: 1280, h: 720 },
  { folder: 'drawable-land-xxhdpi', w: 1600, h: 960 },
  { folder: 'drawable-land-xxxhdpi', w: 1920, h: 1280 },
];

for (const s of splashTargets) {
  const dir = path.join(resDir, s.folder);
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, 'splash.png'), renderSplash(s.w, s.h));
}

// Play Store Upload Assets (512x512 High-Res Icon + 1024x500 Feature Graphic)
const storeDir = path.join(root, 'play-store-assets');
fs.mkdirSync(storeDir, { recursive: true });
fs.writeFileSync(path.join(storeDir, 'icon-512x512.png'), renderIcon(512, 'square'));
fs.writeFileSync(path.join(storeDir, 'feature-graphic-1024x500.png'), renderFeatureGraphic(1024, 500));

const pubDir = path.join(root, 'public');
fs.mkdirSync(pubDir, { recursive: true });
fs.writeFileSync(path.join(pubDir, 'icon-192.png'), renderIcon(192, 'rounded-square'));
fs.writeFileSync(path.join(pubDir, 'icon-512.png'), renderIcon(512, 'rounded-square'));

console.log('Generated all Android launcher icons, splash screens, PWA icons, and Play Store graphics!');
