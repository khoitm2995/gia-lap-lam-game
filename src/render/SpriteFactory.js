// src/render/SpriteFactory.js
// Ma trận Pixel Art 32x32 chuẩn (mỗi dòng đúng 32 ký tự)

const BASE_IDLE_32 = [
  '................................',
  '................................',
  '................................',
  '................................',
  '...........oooooooooo...........',
  '.........ooHHHHHHHHHHoo.........',
  '........oHHhhhhhhHHHHHHo........',
  '........oHHHHHHHHHHHHHHo........',
  '........oHHssssssssssHHo........',
  '........oHssssssssssssHo........',
  '........osssssssssssssso........',
  '........ossswesssswessso........',
  '........ossseesssseessso........',
  '........ossbssssssssbsso........',
  '.........oSssssssssssSo.........',
  '..........ooSSSSSSSSoo..........',
  '...........oocchhccoo...........',
  '.........oocccchhccccoo.........',
  '........occcccchhcccccco........',
  '.......oCccccccccccccccCo.......',
  '.......oCcoCccccccccCoCco.......',
  '.......oCcoCccccccccCoCco.......',
  '.......oSsoCCCCCCCCCCoSso.......',
  '........ooCCCCCCCCCCCCoo........',
  '.........oKKKKKKKKKKKKo.........',
  '.........oPPPPPPPPPPPPo.........',
  '.........oPPPPPooPPPPPo.........',
  '.........oPPPPo..oPPPPo.........',
  '.........oKKKKo..oKKKKo.........',
  '.........oooooo..oooooo.........',
  '........dddddddddddddddd........',
  '................................'
];

// Bảng màu đồng phục theo 5 phòng ban
const DEPT_PALETTES = {
  engineering: { c: '#3b82f6', C: '#1d4ed8', h: '#bfdbfe', P: '#1e293b' },
  art:         { c: '#ec4899', C: '#be185d', h: '#fbcfe8', P: '#3b0764' },
  design:      { c: '#eab308', C: '#a16207', h: '#fef08a', P: '#292524' },
  audio:       { c: '#a855f7', C: '#6b21a8', h: '#e9d5ff', P: '#1f2937' },
  qa:          { c: '#22c55e', C: '#15803d', h: '#bbf7d0', P: '#1e293b' }
};

const SKIN_TONES = [
  { s: '#f8d5b8', S: '#dfa983', b: '#f29c9c' },
  { s: '#f1c29b', S: '#cf956b', b: '#e88e8e' },
  { s: '#d89b6e', S: '#b0744b', b: '#c97468' },
  { s: '#fae0c8', S: '#deb593', b: '#f7a8a8' }
];

const HAIR_TONES = [
  { H: '#1f2436', h: '#3b4466' }, // Đen xanh
  { H: '#5c3420', h: '#8c5335' }, // Nâu hạt dẻ
  { H: '#b45309', h: '#f59e0b' }, // Vàng cam
  { H: '#7f1d1d', h: '#dc2626' }, // Đỏ rượu
  { H: '#334155', h: '#94a3b8' }  // Xám bạc
];

function hashString(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

export class SpriteFactory {
  constructor() {
    this.cache = new Map();
    this.portraitCache = new Map();
  }

  /**
   * Trả về offscreen canvas 32x32 đã cache sẵn
   * @param {Object} emp - Đối tượng nhân viên trong Store
   * @param {'idle'|'type1'|'type2'|'tired'} frame - Khung hình animation
   * @param {boolean} wearingVR - True nếu dự án hiện tại là nền tảng VR/XR
   */
  getCharacterSprite(emp, frame, wearingVR = false) {
    const key = `${emp.id}|${emp.department}|${frame}|${wearingVR ? 'vr' : 'flat'}`;
    if (this.cache.has(key)) return this.cache.get(key);

    const canvas = this._bakeCharacter(emp, frame, wearingVR);
    this.cache.set(key, canvas);
    return canvas;
  }

  /**
   * Cắt khung bán thân (24x24px: đầu, phụ kiện, kính VR, vai áo) làm ảnh chân dung sắc nét cho Modal
   */
  getPortraitDataURL(emp, frame = 'idle', wearingVR = false) {
    if (!emp) return '';
    const key = `p|${emp.id}|${emp.department}|${frame}|${wearingVR ? 'vr' : 'flat'}`;
    if (this.portraitCache.has(key)) return this.portraitCache.get(key);

    const fullSprite = this.getCharacterSprite(emp, frame, wearingVR);
    const out = document.createElement('canvas');
    out.width = 24;
    out.height = 24;
    const ctx = out.getContext('2d');
    ctx.imageSmoothingEnabled = false;

    ctx.fillStyle = '#171c30';
    ctx.fillRect(0, 0, 24, 24);
    ctx.drawImage(fullSprite, 4, 1, 24, 24, 0, 0, 24, 24);

    const url = out.toDataURL();
    this.portraitCache.set(key, url);
    return url;
  }

  _bakeCharacter(emp, frame, wearingVR) {
    const hash = hashString(emp.id + emp.name);
    const skin = SKIN_TONES[hash % SKIN_TONES.length];
    const hair = HAIR_TONES[(hash >> 3) % HAIR_TONES.length];
    const hairStyle = (hash >> 6) % 3; // 0: ngắn chuẩn, 1: dựng cá tính, 2: tóc dài
    const dept = DEPT_PALETTES[emp.department] || DEPT_PALETTES.engineering;

    const grid = BASE_IDLE_32.map(row => row.split(''));

    // 1. Biến thể kiểu tóc (Procedural Hair Layer)
    if (hairStyle === 1) {
      this._stampPixels(grid, [
        [12, 2, 'o'], [13, 2, 'o'], [17, 2, 'o'], [18, 2, 'o'],
        [11, 3, 'o'], [12, 3, 'H'], [13, 3, 'h'], [14, 3, 'o'], [16, 3, 'o'], [17, 3, 'H'], [18, 3, 'h'], [19, 3, 'o'],
        [12, 4, 'H'], [13, 4, 'H'], [17, 4, 'H'], [18, 4, 'H']
      ]);
    } else if (hairStyle === 2) {
      for (let y = 10; y <= 17; y++) {
        grid[y][7] = 'o';
        grid[y][8] = 'H';
        grid[y][23] = 'H';
        grid[y][24] = 'o';
      }
      grid[18][8] = 'o';
      grid[18][23] = 'o';
    }

    // 2. Animation tay gõ phím & biểu cảm theo khung hình
    if (frame === 'type1') {
      this._stampPixels(grid, [
        [8, 19, 's'], [9, 19, 's'], [8, 20, 'S'], [9, 20, 'S'],
        [22, 21, 's'], [23, 21, 's'], [22, 22, 'S'], [23, 22, 'S']
      ]);
    } else if (frame === 'type2') {
      this._stampPixels(grid, [
        [8, 21, 's'], [9, 21, 's'], [8, 22, 'S'], [9, 22, 'S'],
        [22, 19, 's'], [23, 19, 's'], [22, 20, 'S'], [23, 20, 'S']
      ]);
    } else if (frame === 'tired') {
      for (const x of [12, 13, 18, 19]) {
        grid[11][x] = 's';
        grid[12][x] = 'o';
      }
      this._stampPixels(grid, [
        [21, 9, 'T'], [21, 10, 't'], [22, 10, 'T'], [21, 11, 'T']
      ]);
    }

    // 3. Phụ kiện đặc trưng phòng ban hoặc Kính VR
    if (wearingVR) {
      for (let y = 10; y <= 13; y++) {
        grid[y][8] = 'o';
        grid[y][23] = 'o';
        for (let x = 9; x <= 22; x++) {
          if (y === 10 || y === 13) grid[y][x] = 'v';
          else grid[y][x] = (x >= 11 && x <= 20) ? 'V' : 'v';
        }
      }
      grid[11][12] = 'w';
      grid[11][13] = 'w';
    } else if (emp.department === 'audio') {
      for (let x = 10; x <= 21; x++) grid[3][x] = 'v';
      for (let y = 4; y <= 13; y++) {
        if (y <= 9) { grid[y][7] = 'v'; grid[y][24] = 'v'; }
        else {
          grid[y][6] = 'o'; grid[y][7] = 'V';
          grid[y][24] = 'V'; grid[y][25] = 'o';
        }
      }
    } else if (emp.department === 'engineering' || emp.department === 'qa') {
      for (const x of [11, 12, 13, 14, 17, 18, 19, 20]) grid[10][x] = 'g';
      grid[11][11] = 'g'; grid[11][14] = 'g'; grid[11][15] = 'g'; grid[11][16] = 'g'; grid[11][17] = 'g'; grid[11][20] = 'g';
    } else if (emp.department === 'art') {
      for (let x = 10; x <= 22; x++) grid[4][x] = 'c';
      for (let x = 12; x <= 23; x++) grid[3][x] = 'C';
      grid[2][16] = 'o'; grid[2][17] = 'o';
    }

    // 4. Bảng ánh xạ ký tự -> mã màu thực
    const colorMap = {
      o: '#10121e',
      H: hair.H,
      h: hair.h,
      s: skin.s,
      S: skin.S,
      b: skin.b,
      e: '#111827',
      w: '#ffffff',
      c: dept.c,
      C: dept.C,
      P: dept.P,
      K: '#18181b',
      d: 'rgba(0, 0, 0, 0.35)',
      t: '#bae6fd',
      T: '#38bdf8',
      g: '#cbd5e1',
      v: '#1e293b',
      V: '#22d3ee'
    };

    const off = document.createElement('canvas');
    off.width = 32;
    off.height = 32;
    const ctx = off.getContext('2d');

    for (let y = 0; y < 32; y++) {
      for (let x = 0; x < 32; x++) {
        const ch = grid[y][x];
        if (ch === '.') continue;
        ctx.fillStyle = colorMap[ch] || '#ff00ff';
        ctx.fillRect(x, y, 1, 1);
      }
    }
    return off;
  }

  _stampPixels(grid, pixels) {
    for (const [x, y, ch] of pixels) {
      if (y >= 0 && y < 32 && x >= 0 && x < 32) grid[y][x] = ch;
    }
  }
}