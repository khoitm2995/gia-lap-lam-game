// src/graphics/constants.js — Hằng số đồ họa 32-bit Isometric Pixel Art & hàm vẽ pixel cơ bản

export const DESKS_PER_FLOOR = 15;

// Tỷ lệ nguyên chuẩn 2x lên 960x540 -> mỗi pixel là khối 2x2 sắc nét tuyệt đối, không vỡ mixel
export const BUF_W = 480;
export const BUF_H = 270;
export const SCALE = 2;
export const OUTLINE = '#1b1926';

// Thông số lưới Isometric 2:1 chuẩn pixel art (36x18)
export const ISO_GRID = {
  tileW: 36,
  tileH: 18,
  cols: 11,
  rows: 10,
  ox: 232,
  oy: 58
};

export const DEPT_COLORS = {
  engineering: { trim: '#2563eb', chair: '#2563eb', rug: 'rgba(37, 99, 235, 0.16)', label: 'Lập trình' },
  art:         { trim: '#db2777', chair: '#db2777', rug: 'rgba(219, 39, 119, 0.16)', label: 'Đồ họa' },
  design:      { trim: '#ea580c', chair: '#ea580c', rug: 'rgba(234, 88, 12, 0.18)', label: 'Thiết kế' },
  audio:       { trim: '#7c3aed', chair: '#7c3aed', rug: 'rgba(124, 58, 237, 0.16)', label: 'Âm thanh' },
  qa:          { trim: '#16a34a', chair: '#16a34a', rug: 'rgba(22, 163, 74, 0.16)', label: 'Kiểm thử' }
};

// Bảng màu 32-bit Kairosoft tươi sáng theo cấp độ văn phòng
export const FLOOR_THEMES = {
  1: {
    tileA: '#e0f4d8', tileB: '#c8e8be', tileSeam: '#b0d8a8',
    meetA: '#dcf2ff', meetB: '#c3e5fb',
    woodA: '#b57b45', woodB: '#9e6734', woodHi: '#ca915a',
    wallL: '#eef6ff', wallR: '#d8e6f5', wainscotL: '#c2dcf5', wainscotR: '#adcbe8',
    slabL: '#6e849e', slabR: '#4c5f78',
    skyTop: '#2563eb', skyMid: '#60a5fa', skyBot: '#c7ecff'
  },
  2: {
    tileA: '#d9f5cf', tileB: '#bceab2', tileSeam: '#a5db9b',
    meetA: '#d6f0ff', meetB: '#bde2fc',
    woodA: '#ab703b', woodB: '#945d2d', woodHi: '#c4874f',
    wallL: '#f2f8ff', wallR: '#dce8f6', wainscotL: '#bfe0f7', wainscotR: '#a7cce8',
    slabL: '#647d99', slabR: '#445870',
    skyTop: '#1d4ed8', skyMid: '#38bdf8', skyBot: '#bae6fd'
  },
  3: {
    tileA: '#def7d6', tileB: '#c2edb8', tileSeam: '#a7d99e',
    meetA: '#fef3c7', meetB: '#fde68a',
    woodA: '#a86b35', woodB: '#8f5727', woodHi: '#c2844c',
    wallL: '#fffdf5', wallR: '#f3ecd8', wainscotL: '#d9e8f5', wainscotR: '#bfd4e6',
    slabL: '#78716c', slabR: '#57534e',
    skyTop: '#0284c7', skyMid: '#38bdf8', skyBot: '#e0f2fe'
  },
  4: {
    tileA: '#d8f4e2', tileB: '#bcead0', tileSeam: '#9ddbb8',
    meetA: '#e0e7ff', meetB: '#c7d2fe',
    woodA: '#9e693c', woodB: '#87562e', woodHi: '#b98252',
    wallL: '#f4f9ff', wallR: '#dde9f8', wainscotL: '#93c5fd', wainscotR: '#60a5fa',
    slabL: '#475569', slabR: '#334155',
    skyTop: '#1e40af', skyMid: '#3b82f6', skyBot: '#93c5fd'
  }
};

export const SPEECH_WORK = ['Tuyệt vời!', 'Đột phá!', 'Cháy quá!', 'Code mượt!', 'Sạch Bug!', 'Ý tưởng hay!'];
export const SPEECH_TIRED = ['Buồn ngủ...', 'Cần cà phê!', 'Mỏi tay quá'];
export const SPEECH_STRESSED = ['Căng não quá sếp ơi!', 'Ước gì được đi biển...', 'Làm liên tục mệt quá!', 'Cho team đi xả stress đi sếp!'];

// Tọa độ lưới (gx, gy) trên sàn 11x10 cho 15 bàn / tầng (5 cụm × 3 bàn)
export const CLUSTER_DESK_COORDS = [
  // Hàng trên: 3 cụm (Lập trình, Đồ họa, Thiết kế)
  { gx: 2.2, gy: 1.9 }, { gx: 2.2, gy: 3.2 }, { gx: 2.2, gy: 4.5 }, // Lập trình (0-2)
  { gx: 4.8, gy: 1.9 }, { gx: 4.8, gy: 3.2 }, { gx: 4.8, gy: 4.5 }, // Đồ họa (3-5)
  { gx: 7.4, gy: 1.9 }, { gx: 7.4, gy: 3.2 }, { gx: 7.4, gy: 4.5 }, // Thiết kế (6-8)

  // Hàng dưới: 2 cụm (Âm thanh, Kiểm thử QA)
  { gx: 3.2, gy: 6.4 }, { gx: 3.2, gy: 7.7 }, { gx: 3.2, gy: 9.0 }, // Âm thanh (9-11)
  { gx: 6.6, gy: 6.4 }, { gx: 6.6, gy: 7.7 }, { gx: 6.6, gy: 9.0 }  // Kiểm thử QA (12-14)
];

// Tọa độ 5 bàn cho Gara (Cấp 1) — tụm ấm cúng giữa phòng
export const GARAGE_DESK_COORDS = [
  { gx: 3.3, gy: 2.8 }, { gx: 3.3, gy: 4.4 }, { gx: 3.3, gy: 6.0 },
  { gx: 6.3, gy: 3.4 }, { gx: 6.3, gy: 5.2 }
];

export function isoToBuf(gx, gy) {
  return {
    x: Math.round(ISO_GRID.ox + (gx - gy) * (ISO_GRID.tileW * 0.5)),
    y: Math.round(ISO_GRID.oy + (gx + gy) * (ISO_GRID.tileH * 0.5))
  };
}

export function getDeskCoord(slot, officeLevel) {
  const localIdx = slot % DESKS_PER_FLOOR;
  if (officeLevel <= 1) {
    return GARAGE_DESK_COORDS[localIdx % GARAGE_DESK_COORDS.length];
  }
  return CLUSTER_DESK_COORDS[localIdx % CLUSTER_DESK_COORDS.length];
}

// Đường thẳng Bresenham 1px sắc nét (không dùng stroke anti-alias)
export function pxLine(ctx, x0, y0, x1, y1, color) {
  ctx.fillStyle = color;
  x0 = Math.round(x0); y0 = Math.round(y0);
  x1 = Math.round(x1); y1 = Math.round(y1);
  const dx = Math.abs(x1 - x0);
  const dy = Math.abs(y1 - y0);
  const sx = x0 < x1 ? 1 : -1;
  const sy = y0 < y1 ? 1 : -1;
  let err = dx - dy;
  while (true) {
    ctx.fillRect(x0, y0, 1, 1);
    if (x0 === x1 && y0 === y1) break;
    const e2 = 2 * err;
    if (e2 > -dy) { err -= dy; x0 += sx; }
    if (e2 < dx) { err += dx; y0 += sy; }
  }
}

// Vẽ ô thoi isometric 2:1 chuẩn pixel
export function pxIsoTile(ctx, cx, cy, rx, ry, fill) {
  ctx.fillStyle = fill;
  for (let dy = -ry; dy <= ry; dy++) {
    const span = Math.floor(rx * (1 - Math.abs(dy) / (ry + 0.48)));
    if (span >= 0) ctx.fillRect(cx - span, cy + dy, span * 2 + 1, 1);
  }
}

// Vẽ dải tường nghiêng isometric 2:1 thuần pixel từ (x1,y1) tới (x2,y2) cao h
export function pxWallQuad(ctx, x1, y1, x2, y2, topOff, botOff, color) {
  ctx.fillStyle = color;
  const minX = Math.min(x1, x2);
  const maxX = Math.max(x1, x2);
  for (let x = minX; x <= maxX; x++) {
    const t = (x - x1) / (x2 - x1 || 1);
    const yBase = Math.round(y1 + (y2 - y1) * t);
    const yTop = yBase - topOff;
    const yBot = yBase - botOff;
    if (yBot > yTop) ctx.fillRect(x, yTop, 1, yBot - yTop);
  }
}
