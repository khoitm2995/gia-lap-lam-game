// src/render/StaffSpriteFactory.js — Nhân vật Chibi 32-bit Kairosoft nâng cấp & Chân dung Pixel khối 32x32 phóng 2x (64x64)
const O = '#1b1926'; // Viền mực 1px sắc nét

const SKIN_TONES = [
  { hi: '#fff4e0', base: '#fbd6ae', shade: '#e2a676', deep: '#b8784e' },
  { hi: '#ffeed8', base: '#f7c496', shade: '#d89668', deep: '#a86a42' },
  { hi: '#fff6e8', base: '#fce0bf', shade: '#e2b588', deep: '#ba865c' },
  { hi: '#f2cca6', base: '#dfa374', shade: '#ba7d50', deep: '#8b5733' }
];

const HAIR_PALETTES = [
  { base: '#272a40', hi: '#616894', hi2: '#8e96c4', lo: '#141624' }, // Đen xanh anime
  { base: '#733e1f', hi: '#b56c3d', hi2: '#dfa06e', lo: '#48220d' }, // Nâu hạt dẻ Kairosoft
  { base: '#96311c', hi: '#d65d38', hi2: '#f5956c', lo: '#5a190c' }, // Nâu đỏ ấm
  { base: '#c98824', hi: '#f5c256', hi2: '#fef08a', lo: '#8c5812' }, // Vàng mật ong
  { base: '#2b4099', hi: '#5e78e0', hi2: '#93c5fd', lo: '#19255c' }, // Xanh lam đậm
  { base: '#db3288', hi: '#ff7ec2', hi2: '#fbcfe8', lo: '#941856' }  // Hồng rực (Art)
];

const DEPT_OUTFITS = {
  engineering: { main: '#2563eb', shade: '#1d4ed8', hi: '#60a5fa', trim: '#dbeafe', bg1: '#dbeafe', bg2: '#bfdbfe', chair: '#e05a2b', acc: 'cap_or_glasses' },
  art:         { main: '#db2777', shade: '#9d174d', hi: '#f472b6', trim: '#fce7f3', bg1: '#fce7f3', bg2: '#fbcfe8', chair: '#e05a2b', acc: 'beret_or_band' },
  design:      { main: '#475569', shade: '#334155', hi: '#64748b', trim: '#fef08a', bg1: '#ffedd5', bg2: '#fed7aa', chair: '#e05a2b', acc: 'blazer_tie' },
  audio:       { main: '#7c3aed', shade: '#5b21b6', hi: '#a78bfa', trim: '#ede9fe', bg1: '#ede9fe', bg2: '#ddd6fe', chair: '#e05a2b', acc: 'headphones' },
  qa:          { main: '#16a34a', shade: '#166534', hi: '#4ade80', trim: '#dcfce7', bg1: '#dcfce7', bg2: '#bbf7d0', chair: '#e05a2b', acc: 'visor' }
};

// Gốc (điểm ngồi) của sprite nhân viên 32-bit trên buffer 480x270
const SEAT_OX = 20;
const SEAT_OY = 41;
const SEAT_W = 42;
const SEAT_H = 58;

// Lưới đầu Chibi 18x15 bo tròn mềm mại, nhìn xiên 3/4 xuống-phải chuẩn Kairosoft
const HEAD_GRID = [
  '.....oooooooo.....',
  '...ooHHHHHHHHoo...',
  '..oHHhh2222hhHHo..',
  '..oLLHHHHHHHHHHo..',
  '.oLLHHHHHHHHHHHHo.',
  '.oLLHHsssssssHHHo.',
  '.oLLHSssssssssHHo.',
  '.oLLHSsssssssssHo.',
  '.oLLSSsssssssssso.',
  '.oLLSSsssssssssso.',
  '..oLSSssssssssso..',
  '...oSSssssssssso..',
  '....oSSssssssSo...',
  '.....ooSSSSSoo....',
  '.......ooooo......'
];

export class StaffSpriteFactory {
  constructor() {
    this.portraitCache = new Map();
    this.seatCache = new Map();
  }

  _hash(str = '') {
    let h = 2166136261;
    for (let i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return Math.abs(h);
  }

  _getProfile(emp) {
    const seed = this._hash(`${emp?.id || ''}|${emp?.name || 'dev'}`);
    const skin = SKIN_TONES[seed % SKIN_TONES.length];
    const hairIdx = emp?.department === 'art' && (seed % 2 === 0)
      ? 5
      : (seed >> 3) % (HAIR_PALETTES.length - 1);
    const hair = HAIR_PALETTES[hairIdx];
    const outfit = DEPT_OUTFITS[emp?.department] || DEPT_OUTFITS.engineering;
    const altAcc = ((seed >> 6) % 2) === 0;
    const isFemale = emp?.gender === 'female';
    const isLegendary = !!emp?.isLegendary;
    const hairStyle = isFemale ? (2 + ((seed >> 8) % 3)) : ((seed >> 8) % 3); // 0..2 nam, 2..4 nữ

    return { seed, skin, hair, outfit, altAcc, isFemale, isLegendary, hairStyle };
  }

  _shade(hex, amt) {
    const n = parseInt(hex.slice(1), 16);
    const f = (v) => Math.max(0, Math.min(255, Math.round(v + amt * (amt < 0 ? v : 255 - v))));
    const r = f((n >> 16) & 255), g = f((n >> 8) & 255), b = f(n & 255);
    return '#' + ((1 << 24) | (r << 16) | (g << 8) | b).toString(16).slice(1);
  }

  _r(ctx, x, y, w, h, c) {
    ctx.fillStyle = c;
    ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
  }

  _stampGrid(ctx, grid, ox, oy, pal) {
    for (let y = 0; y < grid.length; y++) {
      const row = grid[y];
      for (let x = 0; x < row.length; x++) {
        const ch = row[x];
        if (ch === '.' || !pal[ch]) continue;
        ctx.fillStyle = pal[ch];
        ctx.fillRect(ox + x, oy + y, 1, 1);
      }
    }
  }

  // ================= 1. CHÂN DUNG PIXEL KHỐI 32x32 PHÓNG NGUYÊN 2x -> 64x64 (CHUẨN ẢNH MẪU KAIROSOFT!) =================
  getPortraitDataURL(emp, mood = 'idle', isVR = false) {
    if (!emp) return '';
    const resolvedMood = mood !== 'idle'
      ? mood
      : ((Number(emp.stress) || 0) >= 65 ? 'stressed' : ((emp.stamina ?? 100) < 30 ? 'tired' : 'idle'));
    const key = `v50|${emp.id || emp.name}|${emp.department}|${emp.gender}|${emp.isLegendary ? 1 : 0}|${resolvedMood}|${isVR ? 1 : 0}`;
    if (this.portraitCache.has(key)) return this.portraitCache.get(key);

    // Vẽ trên lưới pixel 32x32 chuẩn mực rồi phóng nguyên 2x lên 64x64 (mỗi điểm ảnh sắc lẹm!)
    const G = 32;
    const raw = document.createElement('canvas');
    raw.width = G;
    raw.height = G;
    const ctx = raw.getContext('2d');
    ctx.imageSmoothingEnabled = false;

    const p = this._getProfile(emp);

    // 1. Nền caro pastel Kairosoft
    const bgA = p.isLegendary ? '#fef3c7' : p.outfit.bg1;
    const bgB = p.isLegendary ? '#fde68a' : p.outfit.bg2;
    for (let y = 0; y < G; y += 4) {
      for (let x = 0; x < G; x += 4) {
        this._r(ctx, x, y, 4, 4, ((x / 4 + y / 4) % 2 === 0) ? bgA : bgB);
      }
    }
    // Khung hào quang sáng sau đầu
    this._r(ctx, 5, 4, 22, 19, 'rgba(255,255,255,0.42)');

    // 2. Tóc dài phía sau cho Nữ (trước khi vẽ áo để tóc rủ tự nhiên sau vai)
    if (p.isFemale) {
      this._r(ctx, 5, 9, 22, 16, O);
      this._r(ctx, 6, 10, 20, 14, p.hair.base);
      this._r(ctx, 6, 18, 20, 6, p.hair.lo);
      this._r(ctx, 7, 11, 2, 9, p.hair.hi);
      this._r(ctx, 23, 11, 2, 9, p.hair.hi);
    }

    // 3. Vai & Áo đồng phục 3 sắc độ
    this._r(ctx, 6, 21, 20, 11, O);
    this._r(ctx, 7, 20, 18, 2, O);
    this._r(ctx, 7, 21, 18, 11, p.outfit.main);
    this._r(ctx, 7, 21, 3, 11, p.outfit.hi);
    this._r(ctx, 22, 21, 3, 11, p.outfit.shade);
    this._r(ctx, 10, 22, 1, 10, p.outfit.shade);
    this._r(ctx, 21, 22, 1, 10, p.outfit.shade);

    // Cổ áo sơ mi trắng + chi tiết phòng ban
    this._r(ctx, 13, 21, 6, 5, '#ffffff');
    this._r(ctx, 12, 21, 1, 3, O);
    this._r(ctx, 19, 21, 1, 3, O);

    if (p.outfit.acc === 'blazer_tie') {
      this._r(ctx, 15, 22, 2, 9, '#dc2626');
      this._r(ctx, 15, 22, 1, 7, '#fca5a5');
    } else if (emp.department === 'engineering') {
      this._r(ctx, 14, 23, 1, 5, p.outfit.trim);
      this._r(ctx, 17, 23, 1, 5, p.outfit.trim);
    } else if (p.isFemale) {
      this._r(ctx, 14, 23, 4, 2, '#ef4444');
      this._r(ctx, 15, 23, 2, 1, '#fef08a');
    } else {
      this._r(ctx, 15, 24, 2, 1, '#fef08a');
      this._r(ctx, 15, 27, 2, 1, '#fef08a');
    }

    // 4. Cổ & Tai
    this._r(ctx, 13, 19, 6, 3, O);
    this._r(ctx, 14, 19, 4, 2, p.skin.shade);
    this._r(ctx, 6, 12, 2, 4, O);
    this._r(ctx, 7, 13, 1, 2, p.skin.shade);
    this._r(ctx, 24, 12, 2, 4, O);
    this._r(ctx, 24, 13, 1, 2, p.skin.shade);

    // 5. Khuôn mặt Chibi bo tròn 3 sắc độ
    this._r(ctx, 8, 6, 16, 14, O);
    this._r(ctx, 9, 5, 14, 15, O);
    this._r(ctx, 9, 6, 14, 13, p.skin.base);
    this._r(ctx, 9, 18, 14, 1, p.skin.shade);
    this._r(ctx, 21, 9, 2, 9, p.skin.shade);
    this._r(ctx, 10, 8, 5, 1, p.skin.hi);
    // Má hồng ấm áp
    this._r(ctx, 9, 15, 3, 1, '#f9a8d4');
    this._r(ctx, 20, 15, 3, 1, '#f9a8d4');

    // 6. Mái tóc khối gọn + dải sáng 2 tông trên đỉnh đầu
    this._r(ctx, 7, 4, 18, 6, O);
    this._r(ctx, 8, 3, 16, 6, O);
    this._r(ctx, 8, 4, 16, 5, p.hair.base);
    this._r(ctx, 10, 5, 11, 1, p.hair.hi);
    this._r(ctx, 11, 4, 7, 1, p.hair.hi2);
    // Lọn mái rủ xuống trán & hai bên mai
    this._r(ctx, 8, 9, 2, p.isFemale ? 8 : 4, p.hair.base);
    this._r(ctx, 22, 9, 2, p.isFemale ? 8 : 4, p.hair.base);
    this._r(ctx, 11, 9, 2, 2, p.hair.base);
    this._r(ctx, 15, 9, 3, 1, p.hair.base);
    this._r(ctx, 19, 9, 2, 2, p.hair.base);

    // 7. Mắt dọc Kairosoft (2x3px có điểm sáng trắng) & Biểu cảm
    const EYE = '#14121f';
    if (isVR) {
      this._r(ctx, 8, 11, 16, 5, O);
      this._r(ctx, 9, 12, 14, 3, '#0ea5e9');
      this._r(ctx, 10, 12, 6, 1, '#e0f2fe');
      this._r(ctx, 20, 12, 3, 3, '#0369a1');
    } else if (resolvedMood === 'tired') {
      this._r(ctx, 11, 13, 3, 1, EYE);
      this._r(ctx, 18, 13, 3, 1, EYE);
      this._r(ctx, 11, 14, 3, 1, '#a78bfa');
      this._r(ctx, 18, 14, 3, 1, '#a78bfa');
      this._r(ctx, 15, 16, 2, 2, '#9a3412');
      // Giọt mồ hôi xanh
      this._r(ctx, 22, 9, 2, 3, '#38bdf8');
      this._r(ctx, 22, 9, 1, 1, '#e0f2fe');
    } else if (resolvedMood === 'stressed') {
      this._r(ctx, 11, 11, 3, 1, O);
      this._r(ctx, 18, 11, 3, 1, O);
      this._r(ctx, 12, 12, 2, 3, EYE);
      this._r(ctx, 18, 12, 2, 3, EYE);
      this._r(ctx, 14, 16, 4, 1, '#9a3412');
      this._r(ctx, 22, 9, 2, 3, '#38bdf8');
    } else {
      // Mắt dọc sáng long lanh
      this._r(ctx, 11, 12, 2, 3, EYE);
      this._r(ctx, 19, 12, 2, 3, EYE);
      this._r(ctx, 11, 12, 1, 1, '#ffffff');
      this._r(ctx, 19, 12, 1, 1, '#ffffff');
      // Miệng cười nhẹ hồng ấm
      this._r(ctx, 15, 16, 2, 1, '#e11d48');
    }

    // 8. Phụ kiện 5 phòng ban cực rõ
    if (!isVR) {
      if (p.outfit.acc === 'cap_or_glasses') {
        if (p.altAcc) {
          // Mũ lưỡi trai xanh-trắng (y hệt nhân vật đội mũ trong ảnh 3!)
          this._r(ctx, 7, 3, 18, 5, O);
          this._r(ctx, 8, 4, 16, 3, '#2563eb');
          this._r(ctx, 14, 4, 4, 2, '#ffffff');
          this._r(ctx, 6, 7, 20, 2, O);
          this._r(ctx, 7, 7, 18, 1, '#60a5fa');
        } else {
          // Kính cận viền đen
          this._r(ctx, 9, 11, 6, 5, O);
          this._r(ctx, 17, 11, 6, 5, O);
          this._r(ctx, 10, 12, 4, 3, 'rgba(186,230,253,0.45)');
          this._r(ctx, 18, 12, 4, 3, 'rgba(186,230,253,0.45)');
          this._r(ctx, 11, 12, 2, 3, EYE);
          this._r(ctx, 19, 12, 2, 3, EYE);
          this._r(ctx, 11, 12, 1, 1, '#ffffff');
          this._r(ctx, 19, 12, 1, 1, '#ffffff');
          this._r(ctx, 15, 13, 2, 1, O);
        }
      } else if (p.outfit.acc === 'beret_or_band') {
        if (p.isFemale && p.altAcc) {
          // Băng đô đỏ chấm trắng (giống nhân vật nữ góc phải ảnh 2!)
          this._r(ctx, 8, 5, 16, 2, '#ef4444');
          this._r(ctx, 11, 5, 2, 1, '#ffffff');
          this._r(ctx, 19, 5, 2, 1, '#ffffff');
        } else {
          // Mũ họa sĩ Beret
          this._r(ctx, 7, 2, 19, 5, O);
          this._r(ctx, 8, 3, 17, 3, '#be185d');
          this._r(ctx, 10, 3, 8, 1, '#f472b6');
        }
      } else if (p.outfit.acc === 'blazer_tie') {
        // Kính Thiết kế
        this._r(ctx, 10, 11, 5, 4, O);
        this._r(ctx, 17, 11, 5, 4, O);
        this._r(ctx, 11, 12, 3, 2, '#e0f2fe');
        this._r(ctx, 18, 12, 3, 2, '#e0f2fe');
        this._r(ctx, 12, 12, 1, 2, EYE);
        this._r(ctx, 19, 12, 1, 2, EYE);
        this._r(ctx, 15, 12, 2, 1, O);
      } else if (p.outfit.acc === 'headphones') {
        this._r(ctx, 6, 2, 20, 2, '#334155');
        this._r(ctx, 5, 10, 3, 6, O);
        this._r(ctx, 6, 11, 1, 4, '#a855f7');
        this._r(ctx, 24, 10, 3, 6, O);
        this._r(ctx, 25, 11, 1, 4, '#a855f7');
      } else if (p.outfit.acc === 'visor') {
        this._r(ctx, 7, 7, 18, 3, O);
        this._r(ctx, 8, 8, 16, 1, '#4ade80');
      }
    }

    // 9. Sao vàng Huyền thoại
    if (p.isLegendary) {
      this._r(ctx, 25, 2, 5, 5, O);
      this._r(ctx, 26, 3, 3, 3, '#facc15');
      this._r(ctx, 27, 3, 1, 1, '#ffffff');
    }

    // Phóng nguyên 2x (32x32 -> 64x64) nearest-neighbor
    const out = document.createElement('canvas');
    out.width = 64;
    out.height = 64;
    const octx = out.getContext('2d');
    octx.imageSmoothingEnabled = false;
    octx.drawImage(raw, 0, 0, G, G, 0, 0, 64, 64);

    const url = out.toDataURL('image/png');
    this.portraitCache.set(key, url);
    return url;
  }

  // ================= 2. VẼ GHẾ XOAY CAM ĐỎ SAU LƯNG NHÂN VIÊN =================
  _drawSeatChair(ctx, px, py, chairCol) {
    const hi = this._shade(chairCol, 0.34);
    const lo = this._shade(chairCol, -0.32);

    // Bóng & Chân sao 5 bánh
    this._r(ctx, px - 6, py + 7, 14, 3, 'rgba(15,23,42,0.22)');
    this._r(ctx, px - 1, py + 3, 3, 4, O);
    this._r(ctx, px, py + 3, 1, 4, '#94a3b8');
    this._r(ctx, px - 6, py + 6, 13, 2, O);
    this._r(ctx, px - 5, py + 6, 11, 1, '#64748b');
    this._r(ctx, px - 6, py + 8, 2, 2, O);
    this._r(ctx, px + 5, py + 8, 2, 2, O);

    // Đệm ghế
    this._r(ctx, px - 6, py - 1, 13, 5, O);
    this._r(ctx, px - 5, py, 11, 3, chairCol);
    this._r(ctx, px - 5, py, 11, 1, hi);
    this._r(ctx, px - 5, py + 2, 11, 1, lo);

    // Tựa lưng phía sau-trái (NW)
    this._r(ctx, px - 10, py - 15, 7, 15, O);
    this._r(ctx, px - 9, py - 14, 5, 13, chairCol);
    this._r(ctx, px - 9, py - 14, 2, 11, hi);
    this._r(ctx, px - 5, py - 13, 1, 12, lo);
  }

  _getSeatedBase(emp, p, mood, isVR, isCelebrating) {
    const key = `v50|${emp.id || emp.name}|${emp.department}|${emp.gender}|${p.isLegendary ? 1 : 0}|${mood}|${isVR ? 1 : 0}|${isCelebrating ? 1 : 0}`;
    if (this.seatCache.has(key)) return this.seatCache.get(key);

    const cv = document.createElement('canvas');
    cv.width = SEAT_W;
    cv.height = SEAT_H;
    const ctx = cv.getContext('2d');
    ctx.imageSmoothingEnabled = false;

    const px = SEAT_OX;
    const py = SEAT_OY;
    const shirt = p.outfit.main;
    const shirtLo = p.outfit.shade;
    const shirtHi = p.outfit.hi;
    const dept = emp.department;
    const hx = px - 9;
    const hy = py - 29;

    // 1. Ghế xoay cam đỏ chuẩn Kairosoft
    this._drawSeatChair(ctx, px, py, p.outfit.chair);

    // 2. Chân & giày thể thao gọn gàng
    const pants = '#1e293b';
    this._r(ctx, px - 3, py - 2, 14, 6, O);
    this._r(ctx, px - 2, py - 1, 12, 4, pants);
    this._r(ctx, px - 2, py - 1, 12, 1, '#475569');
    this._r(ctx, px + 6, py + 1, 6, 8, O);
    this._r(ctx, px + 7, py + 2, 4, 5, pants);
    this._r(ctx, px + 6, py + 6, 8, 5, O);
    this._r(ctx, px + 7, py + 7, 6, 3, p.isLegendary ? '#facc15' : '#f8fafc');
    this._r(ctx, px + 7, py + 9, 6, 1, '#94a3b8');
    this._r(ctx, px + 9, py + 7, 2, 1, shirt);

    // 3. Tóc sau cho Nữ (đuôi tóc / tóc dài rủ sau vai)
    if (p.isFemale) {
      this._r(ctx, px - 10, py - 18, 7, 15, O);
      this._r(ctx, px - 9, py - 17, 5, 13, p.hair.base);
      this._r(ctx, px - 8, py - 16, 2, 9, p.hair.hi);
      this._r(ctx, px - 6, py - 11, 2, 7, p.hair.lo);
      if (p.hairStyle === 4) {
        // Búi tóc nhỏ phía sau
        this._r(ctx, px - 12, py - 24, 5, 5, O);
        this._r(ctx, px - 11, py - 23, 3, 3, p.hair.base);
        this._r(ctx, px - 11, py - 23, 2, 1, p.hair.hi);
      }
    }

    // 4. Thân áo 3 sắc độ + chi tiết cổ áo/phòng ban
    this._r(ctx, px - 6, py - 13, 13, 14, O);
    this._r(ctx, px - 5, py - 14, 11, 1, O);
    this._r(ctx, px - 5, py - 13, 11, 13, shirt);
    this._r(ctx, px - 5, py - 13, 3, 12, shirtHi);
    this._r(ctx, px + 3, py - 13, 3, 12, shirtLo);
    this._r(ctx, px - 5, py - 1, 11, 1, shirtLo);
    // Cổ áo sơ mi trắng hướng SE
    this._r(ctx, px, py - 13, 5, 3, '#ffffff');
    this._r(ctx, px + 1, py - 10, 3, 1, '#cbd5e1');

    if (dept === 'design') {
      this._r(ctx, px + 2, py - 11, 2, 8, '#dc2626');
      this._r(ctx, px + 2, py - 11, 1, 6, '#fca5a5');
    } else if (dept === 'engineering') {
      this._r(ctx, px, py - 9, 1, 5, p.outfit.trim);
      this._r(ctx, px + 3, py - 9, 1, 5, p.outfit.trim);
    } else if (dept === 'art') {
      this._r(ctx, px - 5, py - 6, 11, 2, '#fbcfe8');
      this._r(ctx, px + 1, py - 10, 2, 2, '#fef08a');
    } else if (dept === 'qa') {
      this._r(ctx, px - 5, py - 6, 11, 1, p.outfit.trim);
      this._r(ctx, px - 5, py - 4, 11, 1, p.outfit.trim);
    } else if (dept === 'audio') {
      this._r(ctx, px, py - 8, 3, 3, '#e9d5ff');
    }
    if (p.isLegendary) {
      this._r(ctx, px, py - 9, 4, 4, '#facc15');
      this._r(ctx, px + 1, py - 8, 2, 2, '#ffffff');
    }

    // 5. Cổ
    this._r(ctx, px - 2, py - 15, 5, 3, O);
    this._r(ctx, px - 1, py - 15, 3, 2, p.skin.shade);

    // 6. Đầu Chibi 18x15 với 2 tông highlight tóc
    const pal = {
      o: O, H: p.hair.base, h: p.hair.hi, '2': p.hair.hi2, L: p.hair.lo, s: p.skin.base, S: p.skin.shade
    };
    this._stampGrid(ctx, HEAD_GRID, hx, hy, pal);

    // Biến thể mái tóc (6 kiểu đa dạng)
    if (p.hairStyle === 1) {
      // Tóc dựng nhọn năng động
      this._r(ctx, hx + 5, hy - 3, 3, 4, O);
      this._r(ctx, hx + 9, hy - 2, 3, 3, O);
      this._r(ctx, hx + 6, hy - 2, 2, 3, p.hair.base);
      this._r(ctx, hx + 10, hy - 1, 2, 2, p.hair.base);
      this._r(ctx, hx + 6, hy - 2, 1, 1, p.hair.hi2);
    } else if (p.isFemale) {
      // Mái bồng mềm mại cho nữ
      this._r(ctx, hx + 8, hy + 5, 6, 2, p.hair.base);
      this._r(ctx, hx + 8, hy + 5, 3, 1, p.hair.hi);
    } else {
      this._r(ctx, hx + 10, hy + 5, 4, 1, p.hair.base);
    }

    // 7. Mắt có điểm sáng trắng & Biểu cảm khuôn mặt rõ nét
    const EYE = '#14121f';
    if (isVR) {
      this._r(ctx, hx + 5, hy + 6, 12, 6, O);
      this._r(ctx, hx + 6, hy + 7, 10, 4, '#0ea5e9');
      this._r(ctx, hx + 7, hy + 7, 5, 1, '#ecfeff');
      this._r(ctx, hx + 14, hy + 7, 2, 4, '#0369a1');
      this._r(ctx, hx + 2, hy + 7, 3, 2, '#334155');
    } else if (isCelebrating) {
      // Mắt cười ^ ^ + miệng mở vui vẻ
      this._r(ctx, hx + 6, hy + 8, 1, 1, EYE);
      this._r(ctx, hx + 7, hy + 7, 1, 1, EYE);
      this._r(ctx, hx + 8, hy + 8, 1, 1, EYE);
      this._r(ctx, hx + 12, hy + 8, 1, 1, EYE);
      this._r(ctx, hx + 13, hy + 7, 1, 1, EYE);
      this._r(ctx, hx + 14, hy + 8, 1, 1, EYE);
      this._r(ctx, hx + 5, hy + 10, 2, 1, '#f472b6');
      this._r(ctx, hx + 14, hy + 10, 2, 1, '#f472b6');
      this._r(ctx, hx + 10, hy + 11, 3, 2, '#e11d48');
    } else if (mood === 'tired') {
      this._r(ctx, hx + 6, hy + 8, 3, 1, EYE);
      this._r(ctx, hx + 12, hy + 8, 3, 1, EYE);
      this._r(ctx, hx + 6, hy + 9, 3, 1, '#a78bfa');
      this._r(ctx, hx + 12, hy + 9, 3, 1, '#a78bfa');
      this._r(ctx, hx + 10, hy + 11, 3, 2, '#9a3412');
      // Giọt mồ hôi xanh
      this._r(ctx, hx + 2, hy + 4, 3, 4, O);
      this._r(ctx, hx + 3, hy + 5, 1, 2, '#38bdf8');
    } else if (mood === 'stressed') {
      this._r(ctx, hx + 6, hy + 6, 3, 1, O);
      this._r(ctx, hx + 12, hy + 6, 3, 1, O);
      this._r(ctx, hx + 7, hy + 7, 2, 3, EYE);
      this._r(ctx, hx + 12, hy + 7, 2, 3, EYE);
      this._r(ctx, hx + 9, hy + 11, 4, 1, '#9a3412');
      this._r(ctx, hx + 2, hy + 4, 3, 4, O);
      this._r(ctx, hx + 3, hy + 5, 1, 2, '#38bdf8');
    } else {
      // Mắt dọc 2x3px sắc nét có điểm sáng trắng 1px
      this._r(ctx, hx + 7, hy + 7, 2, 3, EYE);
      this._r(ctx, hx + 12, hy + 7, 2, 3, EYE);
      this._r(ctx, hx + 7, hy + 7, 1, 1, '#ffffff');
      this._r(ctx, hx + 12, hy + 7, 1, 1, '#ffffff');
      // Má hồng & miệng cười nhẹ
      this._r(ctx, hx + 5, hy + 10, 2, 1, '#f9a8d4');
      this._r(ctx, hx + 14, hy + 10, 2, 1, '#f9a8d4');
      this._r(ctx, hx + 10, hy + 11, 2, 1, '#e11d48');
    }

    // 8. Phụ kiện 5 phòng ban đồng bộ 100% với chân dung
    if (!isVR) {
      if (p.outfit.acc === 'cap_or_glasses') {
        if (p.altAcc) {
          this._r(ctx, hx + 2, hy - 1, 15, 6, O);
          this._r(ctx, hx + 3, hy, 13, 4, '#2563eb');
          this._r(ctx, hx + 9, hy + 1, 4, 2, '#ffffff');
          this._r(ctx, hx + 8, hy + 4, 11, 2, O);
          this._r(ctx, hx + 9, hy + 4, 9, 1, '#60a5fa');
        } else {
          this._r(ctx, hx + 6, hy + 6, 4, 5, O);
          this._r(ctx, hx + 11, hy + 6, 4, 5, O);
          this._r(ctx, hx + 7, hy + 7, 2, 3, '#bae6fd');
          this._r(ctx, hx + 12, hy + 7, 2, 3, '#bae6fd');
          this._r(ctx, hx + 7, hy + 7, 2, 3, EYE);
          this._r(ctx, hx + 12, hy + 7, 2, 3, EYE);
          this._r(ctx, hx + 7, hy + 7, 1, 1, '#ffffff');
          this._r(ctx, hx + 12, hy + 7, 1, 1, '#ffffff');
          this._r(ctx, hx + 10, hy + 8, 1, 1, O);
        }
      } else if (p.outfit.acc === 'beret_or_band') {
        if (p.isFemale && p.altAcc) {
          this._r(ctx, hx + 3, hy + 3, 12, 2, '#ef4444');
          this._r(ctx, hx + 6, hy + 3, 2, 1, '#ffffff');
          this._r(ctx, hx + 11, hy + 3, 2, 1, '#ffffff');
        } else {
          this._r(ctx, hx + 1, hy - 2, 15, 5, O);
          this._r(ctx, hx + 2, hy - 1, 13, 3, '#be185d');
          this._r(ctx, hx + 4, hy - 1, 6, 1, '#f472b6');
        }
      } else if (p.outfit.acc === 'blazer_tie') {
        this._r(ctx, hx + 6, hy + 6, 4, 5, O);
        this._r(ctx, hx + 11, hy + 6, 4, 5, O);
        this._r(ctx, hx + 7, hy + 7, 2, 3, '#e0f2fe');
        this._r(ctx, hx + 12, hy + 7, 2, 3, '#e0f2fe');
        this._r(ctx, hx + 8, hy + 7, 1, 3, EYE);
        this._r(ctx, hx + 13, hy + 7, 1, 3, EYE);
        this._r(ctx, hx + 10, hy + 8, 1, 1, O);
      } else if (p.outfit.acc === 'headphones') {
        this._r(ctx, hx + 3, hy - 1, 12, 2, '#334155');
        this._r(ctx, hx + 1, hy + 5, 4, 6, O);
        this._r(ctx, hx + 2, hy + 6, 2, 4, '#a855f7');
        this._r(ctx, hx + 2, hy + 6, 1, 2, '#e9d5ff');
      } else if (p.outfit.acc === 'visor') {
        this._r(ctx, hx + 4, hy + 3, 14, 4, O);
        this._r(ctx, hx + 5, hy + 4, 12, 2, '#4ade80');
        this._r(ctx, hx + 6, hy + 4, 6, 1, '#bbf7d0');
      }
    }

    const res = { canvas: cv };
    this.seatCache.set(key, res);
    return res;
  }

  // ================= 3. VẼ NHÂN VIÊN NGỒI & TAY GÕ PHÍM / ĂN MỪNG =================
  drawSeatedStaff(ctx, emp, x, y, opts = {}) {
    if (!emp) return;
    const p = this._getProfile(emp);
    const mood = (Number(emp.stress) || 0) >= 65
      ? 'stressed'
      : ((emp.stamina ?? 100) < 30 ? 'tired' : 'idle');
    const isVR = !!opts.isVR;
    const isCelebrating = !!opts.isCelebrating;

    const base = this._getSeatedBase(emp, p, mood, isVR, isCelebrating);
    ctx.drawImage(base.canvas, Math.round(x) - SEAT_OX, Math.round(y) - SEAT_OY);

    if (!opts.skipArms) {
      this.drawStaffArms(ctx, emp, x, y, opts);
    }
  }

  drawStaffArms(ctx, emp, x, y, opts = {}) {
    if (!emp) return;
    const p = this._getProfile(emp);
    const px = Math.round(x);
    const py = Math.round(y);
    const t = opts.time || 0;
    const isWorking = !!opts.isWorking;
    const isCelebrating = !!opts.isCelebrating;

    if (isCelebrating) {
      // Hai tay giơ cao ăn mừng vẫy nhịp nhàng (giống nhân vật ăn mừng trong ảnh 3!)
      const wave = Math.floor(t * 10) % 2;
      // Tay trái
      this._r(ctx, px - 10, py - 22 - wave, 5, 9, O);
      this._r(ctx, px - 9, py - 21 - wave, 3, 7, p.outfit.main);
      this._r(ctx, px - 9, py - 21 - wave, 3, 2, p.skin.base);
      // Tay phải
      this._r(ctx, px + 6, py - 22 + wave, 5, 9, O);
      this._r(ctx, px + 7, py - 21 + wave, 3, 7, p.outfit.main);
      this._r(ctx, px + 7, py - 21 + wave, 3, 2, p.skin.base);
      return;
    }

    // Tay gõ phím luân phiên 4 nhịp mượt mà
    const phase = isWorking ? (Math.floor(t * 14 + (p.seed % 5)) % 4) : 0;
    const dyL = phase === 1 ? -1 : 0;
    const dyR = phase === 3 ? -1 : 0;

    // Tay sau (trên-phải)
    this._r(ctx, px + 3, py - 10 + dyL, 9, 4, O);
    this._r(ctx, px + 4, py - 9 + dyL, 5, 2, p.outfit.main);
    this._r(ctx, px + 9, py - 9 + dyL, 2, 2, p.skin.base);

    // Tay trước (dưới-phải)
    this._r(ctx, px + 1, py - 7 + dyR, 10, 4, O);
    this._r(ctx, px + 2, py - 6 + dyR, 6, 2, p.outfit.hi);
    this._r(ctx, px + 8, py - 6 + dyR, 2, 2, p.skin.base);
  }
}
