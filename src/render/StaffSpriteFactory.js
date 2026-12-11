// src/render/StaffSpriteFactory.js (v4.0 — Nhân vật Chibi 32-bit & Chân dung 64x64 chi tiết chuẩn Kairosoft / Game Dev Story)
const O = '#1b1926'; // Viền mực tối ấm chuẩn 32-bit

const SKIN_TONES = [
  { hi: '#fff1dc', base: '#fbd6ae', shade: '#e2a87a', deep: '#b87b52' },
  { hi: '#ffecd6', base: '#f7c598', shade: '#d9986a', deep: '#aa6c45' },
  { hi: '#fff5e6', base: '#fce0c1', shade: '#e4b78c', deep: '#bd8a60' },
  { hi: '#f2cba5', base: '#dfa476', shade: '#bc7f52', deep: '#8d5935' }
];

const HAIR_PALETTES = [
  { base: '#27293d', hi: '#5a6085', lo: '#141522' }, // Đen xanh anime
  { base: '#6e3b1e', hi: '#a86438', lo: '#47220e' }, // Nâu hạt dẻ (như mẫu!)
  { base: '#8c2d19', hi: '#cc5833', lo: '#57180c' }, // Nâu đỏ ấm
  { base: '#c48323', hi: '#f4be55', lo: '#8c5812' }, // Vàng mật ong
  { base: '#2c3d8f', hi: '#5b72d6', lo: '#1a2459' }, // Xanh lam đậm
  { base: '#d63384', hi: '#ff7ec0', lo: '#911955' }  // Hồng rực (giống cô gái tóc hồng trong mẫu!)
];

const DEPT_OUTFITS = {
  engineering: { main: '#2b6cb0', shade: '#1e4e8c', hi: '#63b3ed', trim: '#bee3f8', bg1: '#dbeafe', bg2: '#bfdbfe', chair: '#e05a2b', acc: 'glasses_or_cap' },
  art:         { main: '#d53f8c', shade: '#97266d', hi: '#f687b3', trim: '#fed7e2', bg1: '#fce7f3', bg2: '#fbcfe8', chair: '#e05a2b', acc: 'beret_or_band' },
  design:      { main: '#2f855a', shade: '#22543d', hi: '#68d391', trim: '#fef08a', bg1: '#dcfce7', bg2: '#bbf7d0', chair: '#d97706', acc: 'tie' },
  audio:       { main: '#6b46c1', shade: '#44337a', hi: '#b794f4', trim: '#e9d8fd', bg1: '#ede9fe', bg2: '#ddd6fe', chair: '#7c3aed', acc: 'headphones' },
  qa:          { main: '#38a169', shade: '#276749', hi: '#9ae6b4', trim: '#f0fff4', bg1: '#d1fae5', bg2: '#a7f3d0', chair: '#dc2626', acc: 'visor' }
};

// Gốc (điểm ngồi) của sprite nhân viên 32-bit trên buffer 480x270
const SEAT_OX = 20;
const SEAT_OY = 40;
const SEAT_W = 40;
const SEAT_H = 56;

// Lưới đầu Chibi 32-bit 18x14 nhìn hướng xuống-phải (mặt quay sang phải-trước về phía màn hình, tóc sau bên trái)
const HEAD_GRID = [
  '.....oooooooo.....',
  '...ooHHHHHHHHoo...',
  '..oHHHHhhhhhhHHo..',
  '..oLLHHHHHHhhhHo..',
  '.oLLHHHHHHHHHHHHo.',
  '.oLLHHsssssssHHHo.',
  '.oLLHSssssssssHHo.',
  '.oLLHSsssssssssHo.',
  '.oLLSSsssssssssso.',
  '..oLSSsssssssssso.',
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

    return { seed, skin, hair, outfit, altAcc, isFemale, isLegendary };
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

  _pxBox(ctx, x, y, w, h, fill, border = O) {
    this._r(ctx, x, y, w, h, border);
    if (w > 2 && h > 2) this._r(ctx, x + 1, y + 1, w - 2, h - 2, fill);
  }

  // ================= 1. ẢNH CHÂN DUNG 32-BIT CHI TIẾT (64x64 — Y HÌNH MẪU GÓC DƯỚI PHẢI!) =================
  getPortraitDataURL(emp, mood = 'idle', isVR = false) {
    if (!emp) return '';
    const key = `v40|${emp.id || emp.name}|${emp.department}|${emp.gender}|${emp.isLegendary ? 1 : 0}|${mood}|${isVR ? 1 : 0}`;
    if (this.portraitCache.has(key)) return this.portraitCache.get(key);

    const W = 64;
    const H = 64;
    const c = document.createElement('canvas');
    c.width = W;
    c.height = H;
    const ctx = c.getContext('2d');
    ctx.imageSmoothingEnabled = false;

    const p = this._getProfile(emp);

    // Nền caro pixel 32-bit nhẹ kiểu Kairosoft
    const bgA = p.isLegendary ? '#fef3c7' : p.outfit.bg1;
    const bgB = p.isLegendary ? '#fde68a' : p.outfit.bg2;
    for (let y = 0; y < H; y += 8) {
      for (let x = 0; x < W; x += 8) {
        this._r(ctx, x, y, 8, 8, ((x / 8 + y / 8) % 2 === 0) ? bgA : bgB);
      }
    }
    // Ánh sáng toả nhẹ phía sau đầu
    this._r(ctx, 10, 8, 44, 38, 'rgba(255,255,255,0.35)');

    // Thân áo / Áo khoác nhiều lớp 32-bit
    const shirtMain = p.isLegendary ? '#d97706' : p.outfit.main;
    const shirtShade = p.isLegendary ? '#92400e' : p.outfit.shade;
    const shirtHi = p.isLegendary ? '#fbbf24' : p.outfit.hi;

    // Vai & thân áo
    this._r(ctx, 13, 42, 38, 22, O);
    this._r(ctx, 15, 40, 34, 4, O);
    this._r(ctx, 15, 42, 34, 20, shirtMain);
    // Đổ bóng 3 tông vai áo
    this._r(ctx, 15, 42, 6, 20, shirtHi);
    this._r(ctx, 43, 42, 6, 20, shirtShade);
    this._r(ctx, 21, 44, 2, 18, shirtShade);
    this._r(ctx, 41, 44, 2, 18, shirtShade);

    // Áo sơ mi trắng / cổ áo / cà vạt / cúc áo
    this._r(ctx, 26, 41, 12, 10, '#ffffff');
    this._r(ctx, 26, 41, 12, 2, '#e2e8f0');
    this._r(ctx, 25, 42, 3, 6, O);
    this._r(ctx, 36, 42, 3, 6, O);
    this._r(ctx, 26, 42, 2, 5, '#ffffff');
    this._r(ctx, 36, 42, 2, 5, '#ffffff');

    if (p.outfit.acc === 'tie') {
      this._r(ctx, 30, 44, 4, 16, '#dc2626');
      this._r(ctx, 31, 44, 1, 14, '#fca5a5');
    } else if (emp.department === 'engineering') {
      // Dây hoodie & khóa kéo
      this._r(ctx, 28, 46, 2, 10, p.outfit.trim);
      this._r(ctx, 34, 46, 2, 10, p.outfit.trim);
      this._r(ctx, 31, 49, 2, 13, shirtShade);
    } else if (p.isFemale) {
      // Cổ áo trắng viền đỏ/hồng & nơ nhỏ (rất Kairosoft!)
      this._r(ctx, 29, 45, 6, 4, '#ef4444');
      this._r(ctx, 31, 46, 2, 2, '#fef08a');
    } else {
      this._r(ctx, 31, 47, 2, 2, '#fef08a');
      this._r(ctx, 31, 53, 2, 2, '#fef08a');
    }

    // Tóc dài phía sau cho Nữ (nhiều lớp lọn tóc)
    if (p.isFemale) {
      this._r(ctx, 11, 17, 42, 31, O);
      this._r(ctx, 13, 19, 38, 27, p.hair.base);
      this._r(ctx, 13, 35, 38, 11, p.hair.lo);
      this._r(ctx, 15, 22, 4, 18, p.hair.hi);
      this._r(ctx, 45, 22, 4, 18, p.hair.hi);
    }

    // Cổ có bóng đổ từ cằm
    this._r(ctx, 27, 37, 10, 6, O);
    this._r(ctx, 28, 38, 8, 5, p.skin.shade);
    this._r(ctx, 28, 38, 8, 2, p.skin.deep);

    // Tai hai bên
    this._r(ctx, 13, 25, 4, 6, O);
    this._r(ctx, 14, 26, 2, 4, p.skin.shade);
    this._r(ctx, 47, 25, 4, 6, O);
    this._r(ctx, 48, 26, 2, 4, p.skin.shade);

    // Khuôn mặt bo tròn 32-bit
    this._r(ctx, 16, 13, 32, 26, O);
    this._r(ctx, 18, 11, 28, 28, O);
    this._r(ctx, 18, 13, 28, 24, p.skin.base);
    // Đổ bóng má & cằm + highlight trán
    this._r(ctx, 18, 34, 28, 3, p.skin.shade);
    this._r(ctx, 42, 18, 4, 18, p.skin.shade);
    this._r(ctx, 21, 16, 10, 3, p.skin.hi);
    // Má hồng ấm áp 32-bit
    this._r(ctx, 19, 29, 5, 3, 'rgba(244, 114, 182, 0.5)');
    this._r(ctx, 40, 29, 5, 3, 'rgba(244, 114, 182, 0.5)');

    // Mái tóc 32-bit nhiều lọn & vệt sáng cong
    this._r(ctx, 14, 8, 36, 13, O);
    this._r(ctx, 16, 6, 32, 13, O);
    this._r(ctx, 16, 8, 32, 11, p.hair.base);
    // Vệt bóng sáng trên tóc
    this._r(ctx, 19, 10, 22, 3, p.hair.hi);
    this._r(ctx, 22, 9, 14, 2, this._shade(p.hair.hi, 0.25));
    // Lọn mái rủ tự nhiên xuống trán
    this._r(ctx, 16, 18, 5, p.isFemale ? 16 : 8, p.hair.base);
    this._r(ctx, 43, 18, 5, p.isFemale ? 16 : 8, p.hair.base);
    this._r(ctx, 22, 17, 4, 4, p.hair.base);
    this._r(ctx, 30, 17, 5, 3, p.hair.base);
    this._r(ctx, 38, 17, 4, 4, p.hair.base);
    // Bóng dưới chân tóc
    this._r(ctx, 18, 19, 28, 1, p.skin.shade);

    // Mắt, lông mày & biểu cảm 32-bit
    if (isVR) {
      this._pxBox(ctx, 16, 22, 32, 10, '#1e293b');
      this._r(ctx, 19, 24, 26, 6, '#0ea5e9');
      this._r(ctx, 20, 24, 24, 2, '#67e8f9');
      this._r(ctx, 22, 25, 6, 2, '#ffffff');
    } else if (mood === 'tired') {
      // Mắt mệt + bọng mắt + giọt mồ hôi
      this._r(ctx, 21, 26, 6, 2, O);
      this._r(ctx, 37, 26, 6, 2, O);
      this._r(ctx, 22, 28, 5, 1, '#a78bfa');
      this._r(ctx, 37, 28, 5, 1, '#a78bfa');
      this._r(ctx, 29, 33, 6, 2, '#9a3412');
      this._pxBox(ctx, 44, 18, 5, 7, '#38bdf8');
      this._r(ctx, 45, 20, 2, 2, '#ffffff');
    } else {
      // Lông mày
      this._r(ctx, 22, 21, 5, 1, p.hair.lo);
      this._r(ctx, 37, 21, 5, 1, p.hair.lo);
      // Đôi mắt long lanh kiểu Kairosoft
      this._r(ctx, 22, 23, 5, 6, O);
      this._r(ctx, 37, 23, 5, 6, O);
      this._r(ctx, 23, 27, 3, 2, '#334155');
      this._r(ctx, 38, 27, 3, 2, '#334155');
      this._r(ctx, 23, 24, 2, 2, '#ffffff');
      this._r(ctx, 38, 24, 2, 2, '#ffffff');
      // Mũi & miệng tươi tắn
      this._r(ctx, 31, 29, 2, 1, p.skin.deep);
      this._r(ctx, 29, 32, 6, 2, '#e11d48');
      this._r(ctx, 30, 32, 4, 1, '#fb7185');
    }

    // Phụ kiện theo phòng ban
    this._drawPortraitAccessory(ctx, p, isVR);

    // Huy hiệu sao Huyền thoại góc trên phải
    if (p.isLegendary) {
      this._pxBox(ctx, 49, 4, 11, 11, '#facc15');
      this._r(ctx, 51, 6, 7, 7, '#fde047');
      this._r(ctx, 52, 7, 2, 2, '#ffffff');
      this._r(ctx, 53, 8, 3, 3, '#d97706');
    }

    // Khung viền pixel 32-bit có highlight nội viền
    const frameOuter = p.isLegendary ? '#b45309' : O;
    const frameInner = p.isLegendary ? '#fde047' : '#ffffff';
    this._r(ctx, 0, 0, W, 2, frameOuter);
    this._r(ctx, 0, H - 2, W, 2, frameOuter);
    this._r(ctx, 0, 0, 2, H, frameOuter);
    this._r(ctx, W - 2, 0, 2, H, frameOuter);
    this._r(ctx, 2, 2, W - 4, 1, frameInner);
    this._r(ctx, 2, 2, 1, H - 4, frameInner);

    const url = c.toDataURL();
    this.portraitCache.set(key, url);
    return url;
  }

  _drawPortraitAccessory(ctx, p, isVR) {
    const acc = p.outfit.acc;
    if (acc === 'glasses_or_cap') {
      if (p.altAcc && !isVR) {
        // Kính cận gọng đậm có ánh sáng tròng
        this._r(ctx, 20, 22, 9, 1, O); this._r(ctx, 20, 29, 9, 1, O);
        this._r(ctx, 20, 22, 1, 8, O); this._r(ctx, 28, 22, 1, 8, O);
        this._r(ctx, 35, 22, 9, 1, O); this._r(ctx, 35, 29, 9, 1, O);
        this._r(ctx, 35, 22, 1, 8, O); this._r(ctx, 43, 22, 1, 8, O);
        this._r(ctx, 29, 25, 6, 1, O);
        this._r(ctx, 21, 23, 2, 2, 'rgba(186,230,253,0.6)');
        this._r(ctx, 36, 23, 2, 2, 'rgba(186,230,253,0.6)');
      } else {
        // Mũ lưỡi trai xanh đậm chuẩn lập trình viên Kairosoft
        this._pxBox(ctx, 14, 5, 36, 10, '#2563eb');
        this._r(ctx, 16, 7, 30, 3, '#60a5fa');
        this._r(ctx, 28, 7, 8, 5, '#ffffff');
        this._pxBox(ctx, 11, 12, 42, 4, '#1d4ed8');
      }
    } else if (acc === 'beret_or_band') {
      if (p.altAcc) {
        this._pxBox(ctx, 13, 4, 38, 10, '#ec4899');
        this._r(ctx, 16, 6, 28, 3, '#f9a8d4');
        this._pxBox(ctx, 30, 2, 5, 4, '#be185d');
      } else {
        // Băng đô đỏ sọc trắng giống nhân vật nữ mẫu!
        this._r(ctx, 16, 12, 32, 4, '#dc2626');
        this._r(ctx, 18, 12, 6, 4, '#ffffff');
        this._r(ctx, 30, 12, 6, 4, '#ffffff');
        this._r(ctx, 41, 10, 6, 6, '#ef4444');
        this._r(ctx, 43, 12, 2, 2, '#fef08a');
      }
    } else if (acc === 'headphones') {
      this._pxBox(ctx, 11, 21, 6, 13, '#7c3aed');
      this._r(ctx, 12, 22, 2, 10, '#c4b5fd');
      this._pxBox(ctx, 47, 21, 6, 13, '#7c3aed');
      this._r(ctx, 48, 22, 2, 10, '#c4b5fd');
      this._r(ctx, 14, 5, 36, 4, O);
      this._r(ctx, 16, 6, 32, 2, '#a855f7');
    } else if (acc === 'visor') {
      this._pxBox(ctx, 14, 6, 36, 9, '#16a34a');
      this._r(ctx, 17, 8, 28, 2, '#86efac');
      this._pxBox(ctx, 10, 12, 42, 4, '#15803d');
    }
  }

  // ================= 2. NHÂN VIÊN CHIBI 32-BIT NGỒI LÀM VIỆC (NGỒI GÓC TRÊN-TRÁI, HƯỚNG XUỐNG-PHẢI VỀ BÀN) =================
  _drawSeatChair(ctx, px, py, color) {
    const hi = this._shade(color, 0.36);
    const lo = this._shade(color, -0.32);
    // Bóng + chân sao 5 bánh
    this._r(ctx, px - 9, py + 8, 15, 3, 'rgba(15,23,42,0.22)');
    this._r(ctx, px - 3, py + 4, 3, 4, O);
    this._r(ctx, px - 2, py + 4, 1, 4, '#94a3b8');
    this._r(ctx, px - 8, py + 7, 13, 2, O);
    this._r(ctx, px - 7, py + 7, 11, 1, '#64748b');
    this._r(ctx, px - 8, py + 9, 2, 2, O);
    this._r(ctx, px - 2, py + 9, 2, 2, O);
    this._r(ctx, px + 3, py + 9, 2, 2, O);
    // Tựa lưng cong 32-bit nằm BÊN TRÁI (đỡ lưng nhân viên quay xuống-phải)
    this._r(ctx, px - 12, py - 15, 8, 15, O);
    this._r(ctx, px - 11, py - 14, 6, 13, color);
    this._r(ctx, px - 11, py - 14, 2, 12, hi);
    this._r(ctx, px - 7, py - 13, 2, 12, lo);
    this._r(ctx, px - 11, py - 14, 5, 1, this._shade(color, 0.5));
    // Đệm ngồi hướng sang phải về phía bàn
    this._r(ctx, px - 9, py - 1, 17, 6, O);
    this._r(ctx, px - 8, py, 15, 4, color);
    this._r(ctx, px - 8, py, 15, 1, hi);
    this._r(ctx, px - 8, py + 3, 15, 1, lo);
  }

  _stampGrid(ctx, grid, ox, oy, pal) {
    for (let y = 0; y < grid.length; y++) {
      const row = grid[y];
      for (let x = 0; x < row.length; x++) {
        const ch = row[x];
        if (ch === '.') continue;
        ctx.fillStyle = pal[ch];
        ctx.fillRect(ox + x, oy + y, 1, 1);
      }
    }
  }

  _getSeatedBase(emp, p, mood, isVR) {
    const key = `v41|${emp.id || emp.name}|${emp.department}|${emp.gender}|${p.isLegendary ? 1 : 0}|${mood}|${isVR ? 1 : 0}`;
    if (this.seatCache.has(key)) return this.seatCache.get(key);

    const cv = document.createElement('canvas');
    cv.width = SEAT_W;
    cv.height = SEAT_H;
    const ctx = cv.getContext('2d');
    ctx.imageSmoothingEnabled = false;

    const px = SEAT_OX;
    const py = SEAT_OY;
    const shirt = p.isLegendary ? '#d97706' : p.outfit.main;
    const shirtLo = p.isLegendary ? '#92400e' : p.outfit.shade;
    const shirtHi = p.isLegendary ? '#fbbf24' : p.outfit.hi;
    const dept = emp.department;
    const hx = px - 9;
    const hy = py - 28;
    const hairStyle = p.isFemale ? 2 : (p.seed >> 6) % 2;

    // 1. Ghế xoay nằm phía sau-trái
    this._drawSeatChair(ctx, px, py, p.outfit.chair);

    // 2. Chân & giày thể thao 32-bit vươn sang phải luồn tự nhiên dưới gầm bàn
    const pants = '#1e293b';
    this._r(ctx, px - 3, py - 2, 14, 6, O);
    this._r(ctx, px - 2, py - 1, 12, 4, pants);
    this._r(ctx, px - 2, py - 1, 12, 1, '#475569');
    this._r(ctx, px + 6, py + 1, 6, 8, O);
    this._r(ctx, px + 7, py + 2, 4, 5, pants);
    this._r(ctx, px + 7, py + 2, 1, 5, '#475569');
    // Giày sáng nổi bật
    this._r(ctx, px + 6, py + 6, 8, 5, O);
    this._r(ctx, px + 7, py + 7, 6, 3, p.isLegendary ? '#facc15' : '#f8fafc');
    this._r(ctx, px + 7, py + 9, 6, 1, '#94a3b8');
    this._r(ctx, px + 9, py + 7, 2, 1, shirt);

    // 3. Tóc dài sau lưng cho Nữ (nằm bên trái sau vai)
    if (hairStyle === 2) {
      this._r(ctx, px - 9, py - 18, 6, 15, O);
      this._r(ctx, px - 8, py - 17, 5, 13, p.hair.base);
      this._r(ctx, px - 7, py - 16, 2, 9, p.hair.hi);
      this._r(ctx, px - 5, py - 12, 2, 8, p.hair.lo);
    }

    // 4. Thân áo 32-bit quay hướng trước-phải có cổ áo, nếp gấp & chi tiết phòng ban
    this._r(ctx, px - 6, py - 13, 13, 14, O);
    this._r(ctx, px - 5, py - 14, 11, 1, O);
    this._r(ctx, px - 5, py - 13, 11, 13, shirt);
    this._r(ctx, px - 5, py - 13, 3, 12, shirtHi);
    this._r(ctx, px + 3, py - 13, 3, 12, shirtLo);
    this._r(ctx, px - 5, py - 1, 11, 1, shirtLo);
    // Cổ áo sơ mi trắng hướng trước-phải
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
      this._r(ctx, px, py - 9, 4, 4, '#fef08a');
    }

    // 5. Cổ
    this._r(ctx, px - 2, py - 15, 5, 3, O);
    this._r(ctx, px - 1, py - 15, 3, 2, p.skin.shade);

    // 6. Đầu Chibi 32-bit nhìn hướng xuống-phải
    const pal = {
      o: O, H: p.hair.base, h: p.hair.hi, L: p.hair.lo, s: p.skin.base, S: p.skin.shade
    };
    this._stampGrid(ctx, HEAD_GRID, hx, hy, pal);

    // Biến thể mái tóc
    if (hairStyle === 1) {
      this._r(ctx, hx + 5, hy - 3, 3, 4, O);
      this._r(ctx, hx + 9, hy - 2, 3, 3, O);
      this._r(ctx, hx + 6, hy - 2, 2, 3, p.hair.base);
      this._r(ctx, hx + 10, hy - 1, 2, 2, p.hair.base);
      this._r(ctx, hx + 6, hy - 2, 1, 1, p.hair.hi);
    } else if (hairStyle === 2) {
      this._r(ctx, hx + 8, hy + 5, 6, 2, p.hair.base);
      this._r(ctx, hx + 8, hy + 5, 3, 1, p.hair.hi);
    } else {
      this._r(ctx, hx + 10, hy + 5, 4, 1, p.hair.base);
    }

    // 7. Mắt, má hồng & miệng biểu cảm (quay mặt xuống-phải)
    const EYE = '#14121f';
    if (isVR) {
      this._r(ctx, hx + 5, hy + 6, 12, 6, O);
      this._r(ctx, hx + 6, hy + 7, 10, 4, '#0ea5e9');
      this._r(ctx, hx + 7, hy + 7, 5, 1, '#ecfeff');
      this._r(ctx, hx + 14, hy + 7, 2, 4, '#0369a1');
      this._r(ctx, hx + 2, hy + 7, 3, 2, '#334155');
    } else if (mood === 'tired') {
      this._r(ctx, hx + 6, hy + 8, 3, 1, EYE);
      this._r(ctx, hx + 11, hy + 8, 3, 1, EYE);
      this._r(ctx, hx + 6, hy + 9, 3, 1, '#a78bfa');
      this._r(ctx, hx + 11, hy + 9, 3, 1, '#a78bfa');
      this._r(ctx, hx + 9, hy + 11, 3, 1, '#9a3412');
      // Giọt mồ hôi xanh bên thái dương trái
      this._r(ctx, hx + 2, hy + 4, 3, 4, O);
      this._r(ctx, hx + 3, hy + 5, 1, 2, '#38bdf8');
      this._r(ctx, hx + 3, hy + 5, 1, 1, '#ffffff');
    } else if (mood === 'happy') {
      // Mắt cười rạng rỡ
      this._r(ctx, hx + 6, hy + 8, 1, 1, EYE);
      this._r(ctx, hx + 7, hy + 7, 1, 1, EYE);
      this._r(ctx, hx + 8, hy + 8, 1, 1, EYE);
      this._r(ctx, hx + 11, hy + 8, 1, 1, EYE);
      this._r(ctx, hx + 12, hy + 7, 1, 1, EYE);
      this._r(ctx, hx + 13, hy + 8, 1, 1, EYE);
      this._r(ctx, hx + 8, hy + 10, 4, 2, '#e11d48');
      this._r(ctx, hx + 9, hy + 10, 2, 1, '#ffffff');
    } else {
      this._r(ctx, hx + 7, hy + 7, 2, 3, EYE);
      this._r(ctx, hx + 12, hy + 7, 2, 3, EYE);
      this._r(ctx, hx + 7, hy + 7, 1, 1, '#ffffff');
      this._r(ctx, hx + 12, hy + 7, 1, 1, '#ffffff');
      this._r(ctx, hx + 9, hy + 11, 3, 1, '#be185d');
    }
    if (!isVR) {
      this._r(ctx, hx + 5, hy + 10, 2, 1, 'rgba(244,114,182,0.75)');
      this._r(ctx, hx + 13, hy + 10, 2, 1, 'rgba(244,114,182,0.75)');
    }
    // Tai nằm bên trái đầu
    this._r(ctx, hx + 3, hy + 8, 2, 3, p.skin.shade);

    // 8. Phụ kiện phòng ban 32-bit hướng xuống-phải
    const acc = p.outfit.acc;
    if (acc === 'glasses_or_cap') {
      if (p.altAcc && !isVR) {
        this._r(ctx, hx + 6, hy + 6, 4, 1, O);
        this._r(ctx, hx + 6, hy + 10, 4, 1, O);
        this._r(ctx, hx + 6, hy + 6, 1, 5, O);
        this._r(ctx, hx + 10, hy + 6, 1, 5, O);
        this._r(ctx, hx + 11, hy + 6, 4, 1, O);
        this._r(ctx, hx + 11, hy + 10, 4, 1, O);
        this._r(ctx, hx + 14, hy + 6, 1, 5, O);
        this._r(ctx, hx + 7, hy + 7, 2, 1, 'rgba(186,230,253,0.75)');
        this._r(ctx, hx + 12, hy + 7, 2, 1, 'rgba(186,230,253,0.75)');
      } else {
        // Mũ lưỡi trai xanh Kairosoft (vành mũ hướng sang phải về màn hình!)
        this._r(ctx, hx + 2, hy - 1, 13, 6, O);
        this._r(ctx, hx + 3, hy, 11, 4, '#2563eb');
        this._r(ctx, hx + 3, hy, 11, 1, '#60a5fa');
        this._r(ctx, hx + 11, hy + 4, 9, 2, O);
        this._r(ctx, hx + 12, hy + 4, 7, 1, '#1d4ed8');
        this._r(ctx, hx + 7, hy + 1, 3, 2, '#ffffff');
      }
    } else if (acc === 'beret_or_band') {
      if (p.altAcc) {
        this._r(ctx, hx + 2, hy - 2, 14, 5, O);
        this._r(ctx, hx + 3, hy - 1, 12, 3, '#ec4899');
        this._r(ctx, hx + 4, hy - 1, 6, 1, '#f9a8d4');
        this._r(ctx, hx + 8, hy - 4, 2, 2, O);
      } else {
        this._r(ctx, hx + 2, hy + 3, 13, 2, O);
        this._r(ctx, hx + 3, hy + 3, 11, 1, '#ef4444');
        this._r(ctx, hx + 4, hy + 2, 4, 3, '#fef08a');
      }
    } else if (acc === 'headphones') {
      this._r(ctx, hx + 2, hy - 1, 13, 2, O);
      this._r(ctx, hx + 3, hy - 1, 11, 1, '#a855f7');
      this._r(ctx, hx + 2, hy + 5, 5, 7, O);
      this._r(ctx, hx + 3, hy + 6, 3, 5, '#9333ea');
      this._r(ctx, hx + 3, hy + 6, 3, 1, '#e9d5ff');
    } else if (acc === 'visor') {
      this._r(ctx, hx + 2, hy + 1, 13, 4, O);
      this._r(ctx, hx + 3, hy + 2, 11, 2, '#16a34a');
      this._r(ctx, hx + 3, hy + 2, 11, 1, '#86efac');
      this._r(ctx, hx + 11, hy + 4, 10, 2, O);
      this._r(ctx, hx + 12, hy + 4, 8, 1, '#15803d');
    }

    // 9. Vương miện / sao vàng Huyền thoại
    if (p.isLegendary) {
      this._r(ctx, hx + 6, hy - 6, 6, 5, O);
      this._r(ctx, hx + 7, hy - 5, 4, 3, '#facc15');
      this._r(ctx, hx + 7, hy - 5, 1, 1, '#ffffff');
      this._r(ctx, hx + 9, hy - 5, 1, 1, '#ffffff');
    }

    const res = { canvas: cv };
    this.seatCache.set(key, res);
    return res;
  }

  drawSeatedStaff(ctx, emp, x, y, opts = {}) {
    const { isVR = false, isCelebrating = false, skipArms = false } = opts;
    const p = this._getProfile(emp);
    const isTired = (emp.stamina || 100) < 30 || (Number(emp.stress) || 0) >= 65;
    const mood = isCelebrating ? 'happy' : (isTired ? 'tired' : 'normal');
    const base = this._getSeatedBase(emp, p, mood, isVR);

    const px = Math.round(x);
    const py = Math.round(y);
    ctx.drawImage(base.canvas, px - SEAT_OX, py - SEAT_OY);

    if (!skipArms) {
      this.drawStaffArms(ctx, emp, x, y, opts);
    }
  }

  // Vẽ riêng cánh tay trên mặt bàn để bàn che chân tự nhiên còn tay vẫn đặt gọn trên bàn phím!
  drawStaffArms(ctx, emp, x, y, opts = {}) {
    const { isWorking = false, isCelebrating = false, time = 0 } = opts;
    const p = this._getProfile(emp);
    const isTired = (emp.stamina || 100) < 30 || (Number(emp.stress) || 0) >= 85;
    const px = Math.round(x);
    const py = Math.round(y);

    const shirt = p.isLegendary ? '#d97706' : p.outfit.main;
    const shirtHi = p.isLegendary ? '#fbbf24' : p.outfit.hi;
    const shirtLo = p.isLegendary ? '#92400e' : p.outfit.shade;
    const skin = p.skin.base;

    if (isCelebrating) {
      const wave = Math.round(Math.sin(time * 16 + p.seed) * 1.5);
      // Tay trái giơ cao ăn mừng (\o/)
      this._r(ctx, px - 11, py - 24 + wave, 5, 13, O);
      this._r(ctx, px - 10, py - 23 + wave, 3, 4, skin);
      this._r(ctx, px - 10, py - 19 + wave, 3, 7, shirt);
      this._r(ctx, px - 10, py - 19 + wave, 1, 7, shirtHi);
      // Tay phải giơ cao ăn mừng
      this._r(ctx, px + 7, py - 24 - wave, 5, 13, O);
      this._r(ctx, px + 8, py - 23 - wave, 3, 4, skin);
      this._r(ctx, px + 8, py - 19 - wave, 3, 7, shirtLo);
    } else {
      const typing = isWorking && !emp.training && !isTired;
      const sh = typing ? (Math.floor(time * 12 + p.seed) % 2) : 0;
      // Tay trái buông gọn bên hông tựa ghế
      this._r(ctx, px - 7, py - 11, 4, 8, O);
      this._r(ctx, px - 6, py - 10, 2, 5, shirt);
      this._r(ctx, px - 6, py - 10, 1, 4, shirtHi);
      this._r(ctx, px - 6, py - 5, 2, 1, skin);

      // Vai & cẳng tay phải vươn XUỐNG-PHẢI đặt ngay lên hàng phím trên mặt bàn!
      this._r(ctx, px + 1, py - 12, 5, 6, O);
      this._r(ctx, px + 2, py - 11, 3, 4, shirt);
      this._r(ctx, px + 3, py - 7 + sh, 9, 4, O);
      this._r(ctx, px + 4, py - 6 + sh, 7, 2, shirt);
      this._r(ctx, px + 4, py - 6 + sh, 7, 1, shirtHi);
      // Bàn tay gõ bàn phím
      this._r(ctx, px + 10, py - 6 + sh, 4, 4, O);
      this._r(ctx, px + 11, py - 5 + sh, 2, 2, skin);
    }
  }
}
