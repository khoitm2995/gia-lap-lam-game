// src/render/StaffSpriteFactory.js (v3.5 — Chibi Pixel Art kiểu Game Dev Story: viền đậm, đổ bóng 3 tông, ghế xoay, tay gõ phím)
const O = '#181825'; // Viền tối pixel chuẩn Kairosoft

const SKIN_TONES = [
  { base: '#fde68a', shade: '#f5cb78' },
  { base: '#fed7aa', shade: '#f3b781' },
  { base: '#ffedd5', shade: '#f5cfa8' },
  { base: '#e6b88a', shade: '#cf9b69' }
];

const HAIR_PALETTES = [
  { base: '#1e293b', hi: '#475569' }, // Đen than
  { base: '#5c3317', hi: '#854d27' }, // Nâu hạt dẻ
  { base: '#7c2d12', hi: '#b45309' }, // Nâu đỏ
  { base: '#b45309', hi: '#f59e0b' }, // Vàng nâu
  { base: '#312e81', hi: '#4f46e5' }, // Xanh đen anime
  { base: '#be185d', hi: '#f472b6' }  // Hồng nổi (hay gặp ở Đồ họa)
];

const DEPT_OUTFITS = {
  engineering: { main: '#2563eb', shade: '#1d4ed8', trim: '#93c5fd', bg: '#dbeafe', chair: '#1d4ed8', acc: 'glasses_or_cap' },
  art:         { main: '#db2777', shade: '#be185d', trim: '#fbcfe8', bg: '#fce7f3', chair: '#be185d', acc: 'beret_or_band' },
  design:      { main: '#d97706', shade: '#b45309', trim: '#fef08a', bg: '#fef3c7', chair: '#b45309', acc: 'tie' },
  audio:       { main: '#7c3aed', shade: '#6d28d9', trim: '#ddd6fe', bg: '#ede9fe', chair: '#6d28d9', acc: 'headphones' },
  qa:          { main: '#16a34a', shade: '#15803d', trim: '#bbf7d0', bg: '#dcfce7', chair: '#15803d', acc: 'visor' }
};

// Gốc (điểm ngồi) của sprite nhân viên trong canvas đã bake: seat = (SEAT_OX, SEAT_OY)
const SEAT_OX = 16;
const SEAT_OY = 32;
const SEAT_W = 32;
const SEAT_H = 46;

// Đầu Chibi 16x11 nhìn nghiêng trái (mặt bên trái, tóc phía sau bên phải). Mắt/miệng/phụ kiện vẽ chồng lên.
const HEAD_GRID = [
  '....oooooooo....',
  '...oHHHHHHHHo...',
  '..oHhhhHHHHHHo..',
  '..oHhhHHHHHHHo..',
  '..oHHHHHHHHHHo..',
  '..oHHsssssHHHo..',
  '..osssssssSHHo..',
  '..osssssssSHHo..',
  '..osssssssSSHo..',
  '...ossssssSSo...',
  '....oSSSSSSo....'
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
    const hairIdx = emp?.department === 'art' && (seed % 3 === 0)
      ? 5
      : (seed >> 3) % (HAIR_PALETTES.length - 1);
    const hair = HAIR_PALETTES[hairIdx];
    const outfit = DEPT_OUTFITS[emp?.department] || DEPT_OUTFITS.engineering;
    const altAcc = ((seed >> 6) % 2) === 0;
    const isFemale = emp?.gender === 'female';
    const isLegendary = !!emp?.isLegendary;

    return { seed, skin, hair, outfit, altAcc, isFemale, isLegendary };
  }

  // Vẽ hình chữ nhật có viền 1px thuần pixel (không bị mờ răng cưa)
  _pxBox(ctx, x, y, w, h, fill, border = O) {
    ctx.fillStyle = border;
    ctx.fillRect(x, y, w, h);
    if (w > 2 && h > 2) {
      ctx.fillStyle = fill;
      ctx.fillRect(x + 1, y + 1, w - 2, h - 2);
    }
  }

  // ================= 1. ẢNH CHÂN DUNG (PORTRAIT 48x48) =================
  getPortraitDataURL(emp, mood = 'idle', isVR = false) {
    if (!emp) return '';
    const key = `v34|${emp.id || emp.name}|${emp.department}|${emp.gender}|${emp.isLegendary ? 1 : 0}|${mood}|${isVR ? 1 : 0}`;
    if (this.portraitCache.has(key)) return this.portraitCache.get(key);

    const W = 48;
    const H = 48;
    const c = document.createElement('canvas');
    c.width = W;
    c.height = H;
    const ctx = c.getContext('2d');
    ctx.imageSmoothingEnabled = false;

    const p = this._getProfile(emp);

    // Nền chân dung theo phòng ban (Huyền thoại nền vàng kim)
    ctx.fillStyle = p.isLegendary ? '#fef3c7' : p.outfit.bg;
    ctx.fillRect(0, 0, W, H);

    // Sọc chéo nhẹ kiểu Kairosoft
    ctx.fillStyle = p.isLegendary ? 'rgba(245, 158, 11, 0.18)' : 'rgba(15, 23, 42, 0.05)';
    for (let i = -H; i < W; i += 8) {
      ctx.fillRect(i, 0, 3, H);
    }

    // Thân áo & vai
    const shirtMain = p.isLegendary ? '#f59e0b' : p.outfit.main;
    const shirtShade = p.isLegendary ? '#b45309' : p.outfit.shade;

    this._pxBox(ctx, 11, 31, 26, 17, shirtMain);
    ctx.fillStyle = shirtShade;
    ctx.fillRect(12, 32, 4, 15);
    ctx.fillRect(32, 32, 4, 15);

    // Cổ áo / cà vạt / dây hoodie
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(20, 32, 8, 5);
    if (p.outfit.acc === 'tie') {
      ctx.fillStyle = '#dc2626';
      ctx.fillRect(23, 34, 2, 11);
      ctx.fillRect(22, 42, 4, 3);
    } else if (emp.department === 'engineering') {
      ctx.fillStyle = p.outfit.trim;
      ctx.fillRect(20, 36, 2, 7);
      ctx.fillRect(26, 36, 2, 7);
    } else if (p.isLegendary) {
      ctx.fillStyle = '#fef08a';
      ctx.fillRect(22, 36, 4, 4);
    }

    // Tóc dài phía sau cho Nữ
    if (p.isFemale) {
      this._pxBox(ctx, 10, 14, 28, 22, p.hair.base);
    }

    // Cổ
    ctx.fillStyle = p.skin.shade;
    ctx.fillRect(21, 29, 6, 4);

    // Đầu Chibi
    this._pxBox(ctx, 13, 10, 22, 20, p.skin.base);
    ctx.fillStyle = p.skin.shade;
    ctx.fillRect(14, 26, 20, 3);
    // Má hồng
    ctx.fillStyle = 'rgba(244, 114, 182, 0.45)';
    ctx.fillRect(15, 22, 3, 2);
    ctx.fillRect(30, 22, 3, 2);

    // Mái tóc
    this._pxBox(ctx, 12, 7, 24, 9, p.hair.base);
    ctx.fillStyle = p.hair.hi;
    ctx.fillRect(15, 9, 14, 3);
    ctx.fillStyle = p.hair.base;
    ctx.fillRect(13, 14, 3, p.isFemale ? 12 : 6);
    ctx.fillRect(32, 14, 3, p.isFemale ? 12 : 6);

    // Mắt & Biểu cảm
    if (isVR) {
      this._pxBox(ctx, 13, 17, 22, 8, '#334155');
      ctx.fillStyle = '#22d3ee';
      ctx.fillRect(16, 19, 16, 4);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(18, 20, 4, 2);
    } else if (mood === 'tired') {
      ctx.fillStyle = O;
      ctx.fillRect(17, 20, 4, 2);
      ctx.fillRect(27, 20, 4, 2);
      ctx.fillRect(22, 25, 4, 1);
      ctx.fillStyle = '#38bdf8';
      ctx.fillRect(32, 15, 3, 4);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(33, 16, 1, 1);
    } else {
      ctx.fillStyle = O;
      ctx.fillRect(18, 19, 3, 4);
      ctx.fillRect(27, 19, 3, 4);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(18, 19, 1, 1);
      ctx.fillRect(27, 19, 1, 1);
      ctx.fillStyle = '#b45309';
      ctx.fillRect(22, 25, 4, 1);
    }

    // Phụ kiện theo phòng ban
    this._drawPortraitAccessory(ctx, p, isVR);

    // Ngôi sao Huyền thoại
    if (p.isLegendary) {
      this._pxBox(ctx, 37, 3, 8, 8, '#facc15');
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(39, 5, 2, 2);
    }

    // Khung viền chân dung 2px thuần pixel
    const borderCol = p.isLegendary ? '#f59e0b' : '#475569';
    ctx.fillStyle = borderCol;
    ctx.fillRect(0, 0, W, 2);
    ctx.fillRect(0, H - 2, W, 2);
    ctx.fillRect(0, 0, 2, H);
    ctx.fillRect(W - 2, 0, 2, H);

    const url = c.toDataURL();
    this.portraitCache.set(key, url);
    return url;
  }

  _drawPortraitAccessory(ctx, p, isVR) {
    const acc = p.outfit.acc;
    if (acc === 'glasses_or_cap') {
      if (p.altAcc && !isVR) {
        ctx.fillStyle = O;
        ctx.fillRect(16, 18, 7, 1); ctx.fillRect(16, 23, 7, 1);
        ctx.fillRect(16, 18, 1, 6); ctx.fillRect(22, 18, 1, 6);
        ctx.fillRect(25, 18, 7, 1); ctx.fillRect(25, 23, 7, 1);
        ctx.fillRect(25, 18, 1, 6); ctx.fillRect(31, 18, 1, 6);
        ctx.fillRect(23, 20, 2, 1);
      } else {
        this._pxBox(ctx, 11, 5, 26, 7, '#0284c7');
        ctx.fillStyle = '#38bdf8';
        ctx.fillRect(12, 10, 26, 2);
      }
    } else if (acc === 'beret_or_band') {
      if (p.altAcc) {
        this._pxBox(ctx, 11, 4, 25, 7, '#ec4899');
        ctx.fillStyle = '#fbcfe8';
        ctx.fillRect(22, 3, 3, 2);
      } else {
        ctx.fillStyle = '#f43f5e';
        ctx.fillRect(13, 10, 22, 3);
        ctx.fillStyle = '#fef08a';
        ctx.fillRect(29, 9, 4, 4);
      }
    } else if (acc === 'headphones') {
      this._pxBox(ctx, 10, 16, 4, 10, '#a855f7');
      this._pxBox(ctx, 34, 16, 4, 10, '#a855f7');
      ctx.fillStyle = O;
      ctx.fillRect(12, 5, 24, 3);
      ctx.fillStyle = '#e9d5ff';
      ctx.fillRect(14, 6, 20, 1);
    } else if (acc === 'visor') {
      this._pxBox(ctx, 11, 6, 26, 6, '#16a34a');
      ctx.fillStyle = '#86efac';
      ctx.fillRect(10, 10, 24, 2);
    }
  }

  // ================= 2. NHÂN VIÊN CHIBI NGỒI LÀM VIỆC (PIXEL BUFFER 384x216) =================
  _shade(hex, amt) {
    const n = parseInt(hex.slice(1), 16);
    const f = (v) => Math.max(0, Math.min(255, Math.round(v + amt * (amt < 0 ? v : 255 - v))));
    const r = f((n >> 16) & 255), g = f((n >> 8) & 255), b = f(n & 255);
    return '#' + ((1 << 24) | (r << 16) | (g << 8) | b).toString(16).slice(1);
  }

  _r(ctx, x, y, w, h, c) {
    ctx.fillStyle = c;
    ctx.fillRect(x, y, w, h);
  }

  // Hộp có viền 1px + highlight cạnh trên-trái + bóng cạnh dưới-phải (đổ bóng 3 tông)
  _shadedBox(ctx, x, y, w, h, fill) {
    this._r(ctx, x, y, w, h, O);
    this._r(ctx, x + 1, y + 1, w - 2, h - 2, fill);
    if (w > 3 && h > 3) {
      this._r(ctx, x + 1, y + 1, w - 2, 1, this._shade(fill, 0.28));
      this._r(ctx, x + 1, y + h - 2, w - 2, 1, this._shade(fill, -0.22));
    }
  }

  // Ghế xoay: tựa lưng bên phải, đệm, trụ, chân sao + 2 bánh xe
  _drawSeatChair(ctx, px, py, color) {
    const hi = this._shade(color, 0.3);
    const lo = this._shade(color, -0.3);
    // bóng + chân sao
    this._r(ctx, px - 5, py + 7, 13, 2, 'rgba(15,23,42,0.22)');
    this._r(ctx, px, py + 3, 2, 3, O);
    this._r(ctx, px - 5, py + 6, 11, 2, O);
    this._r(ctx, px - 4, py + 6, 9, 1, '#64748b');
    this._r(ctx, px - 5, py + 8, 2, 1, '#334155');
    this._r(ctx, px + 4, py + 8, 2, 1, '#334155');
    // tựa lưng bo góc
    this._r(ctx, px + 3, py - 12, 7, 12, O);
    this._r(ctx, px + 4, py - 11, 5, 10, color);
    this._r(ctx, px + 4, py - 11, 1, 10, hi);
    this._r(ctx, px + 8, py - 11, 1, 10, lo);
    this._r(ctx, px + 4, py - 11, 5, 1, hi);
    // đệm ngồi
    this._r(ctx, px - 7, py - 1, 15, 5, O);
    this._r(ctx, px - 6, py, 13, 3, color);
    this._r(ctx, px - 6, py, 13, 1, hi);
    this._r(ctx, px - 6, py + 2, 13, 1, lo);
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
    const key = `${emp.id || emp.name}|${emp.department}|${emp.gender}|${p.isLegendary ? 1 : 0}|${mood}|${isVR ? 1 : 0}`;
    if (this.seatCache.has(key)) return this.seatCache.get(key);

    const cv = document.createElement('canvas');
    cv.width = SEAT_W;
    cv.height = SEAT_H;
    const ctx = cv.getContext('2d');
    ctx.imageSmoothingEnabled = false;

    const px = SEAT_OX;
    const py = SEAT_OY;
    const shirt = p.isLegendary ? '#f59e0b' : p.outfit.main;
    const shirtLo = p.isLegendary ? '#b45309' : p.outfit.shade;
    const shirtHi = this._shade(shirt, 0.3);
    const dept = emp.department;
    const hx = px - 8;   // gốc lưới đầu
    const hy = py - 23;
    const hairStyle = p.isFemale ? 2 : (p.seed >> 6) % 2; // 0 ngắn, 1 dựng, 2 dài (nữ)

    // 1. Ghế (nằm sau người)
    this._drawSeatChair(ctx, px, py, p.outfit.chair);

    // 2. Chân: đùi hướng về bàn, cẳng chân + giày
    const pants = '#1e293b';
    this._r(ctx, px - 9, py - 2, 12, 5, O);
    this._r(ctx, px - 8, py - 1, 10, 3, pants);
    this._r(ctx, px - 8, py - 1, 10, 1, '#334155');
    this._r(ctx, px - 10, py + 1, 5, 7, O);
    this._r(ctx, px - 9, py + 2, 3, 4, pants);
    this._r(ctx, px - 11, py + 5, 6, 4, O);
    this._r(ctx, px - 10, py + 6, 4, 2, p.isLegendary ? '#facc15' : '#f8fafc');
    this._r(ctx, px - 10, py + 7, 4, 1, '#94a3b8');

    // 3. Thân áo (vai bo góc)
    this._r(ctx, px - 5, py - 11, 11, 12, O);
    this._r(ctx, px - 4, py - 12, 9, 1, O);
    this._r(ctx, px - 4, py - 11, 9, 11, shirt);
    this._r(ctx, px - 4, py - 11, 2, 11, shirtHi);
    this._r(ctx, px + 2, py - 11, 3, 11, shirtLo);
    this._r(ctx, px - 4, py - 1, 9, 1, shirtLo);
    // cổ áo trắng
    this._r(ctx, px - 4, py - 11, 4, 2, '#f8fafc');
    this._r(ctx, px - 3, py - 9, 2, 1, '#e2e8f0');

    // chi tiết theo phòng ban
    if (dept === 'design') {
      this._r(ctx, px - 3, py - 9, 2, 6, '#dc2626');
      this._r(ctx, px - 3, py - 9, 2, 1, '#fca5a5');
    } else if (dept === 'engineering') {
      this._r(ctx, px - 3, py - 8, 1, 4, p.outfit.trim);
      this._r(ctx, px - 1, py - 8, 1, 4, p.outfit.trim);
    } else if (dept === 'art') {
      const cols = ['#facc15', '#22d3ee', '#a3e635', '#fb7185'];
      for (let i = 0; i < 4; i++) {
        this._r(ctx, px - 3 + ((p.seed >> (i * 2)) % 6), py - 7 + ((p.seed >> (i + 9)) % 5), 1, 1, cols[i]);
      }
    } else if (dept === 'qa') {
      this._r(ctx, px - 4, py - 5, 9, 1, p.outfit.trim);
      this._r(ctx, px - 4, py - 3, 9, 1, p.outfit.trim);
    } else if (dept === 'audio') {
      this._r(ctx, px - 3, py - 7, 2, 2, '#e9d5ff');
    }
    if (p.isLegendary) {
      this._r(ctx, px - 2, py - 8, 3, 3, '#fef08a');
    }

    // 4. Tóc dài phía sau vai (nữ) — vẽ trước đầu
    if (hairStyle === 2) {
      this._r(ctx, px + 2, py - 14, 5, 12, O);
      this._r(ctx, px + 2, py - 14, 4, 11, p.hair.base);
      this._r(ctx, px + 2, py - 13, 1, 8, p.hair.hi);
      this._r(ctx, px + 3, py - 3, 2, 1, p.hair.hi);
    }

    // 5. Cổ
    this._r(ctx, px - 2, py - 13, 5, 3, O);
    this._r(ctx, px - 1, py - 13, 3, 2, p.skin.shade);

    // 6. Đầu
    const pal = {
      o: O, H: p.hair.base, h: p.hair.hi, s: p.skin.base, S: p.skin.shade
    };
    this._stampGrid(ctx, HEAD_GRID, hx, hy, pal);

    if (hairStyle === 1) {
      // tóc dựng
      this._r(ctx, hx + 5, hy - 2, 2, 2, O);
      this._r(ctx, hx + 9, hy - 3, 2, 3, O);
      this._r(ctx, hx + 5, hy - 1, 2, 1, p.hair.base);
      this._r(ctx, hx + 9, hy - 2, 2, 2, p.hair.base);
      this._r(ctx, hx + 9, hy - 2, 1, 1, p.hair.hi);
    } else if (hairStyle === 2) {
      // mái ngố nữ rủ xuống trán + hai bên má
      this._r(ctx, hx + 3, hy + 5, 5, 1, p.hair.base);
      this._r(ctx, hx + 3, hy + 5, 2, 1, p.hair.hi);
    } else {
      this._r(ctx, hx + 3, hy + 5, 3, 1, p.hair.base);
    }

    // 7. Mặt: mắt, má hồng, miệng
    const EYE = '#111827';
    if (isVR) {
      this._r(ctx, hx + 2, hy + 5, 10, 5, O);
      this._r(ctx, hx + 3, hy + 6, 8, 3, '#22d3ee');
      this._r(ctx, hx + 4, hy + 6, 3, 1, '#ecfeff');
      this._r(ctx, hx + 9, hy + 6, 1, 3, '#0891b2');
      this._r(ctx, hx + 12, hy + 6, 2, 2, '#334155');
    } else if (mood === 'tired') {
      this._r(ctx, hx + 4, hy + 7, 2, 1, EYE);
      this._r(ctx, hx + 7, hy + 7, 2, 1, EYE);
      this._r(ctx, hx + 4, hy + 8, 2, 1, '#a78bfa');
      this._r(ctx, hx + 7, hy + 8, 2, 1, '#a78bfa');
      this._r(ctx, hx + 5, hy + 9, 2, 1, '#9a3412');
      // giọt mồ hôi
      this._r(ctx, hx + 11, hy + 3, 2, 3, O);
      this._r(ctx, hx + 11, hy + 4, 1, 2, '#38bdf8');
      this._r(ctx, hx + 11, hy + 4, 1, 1, '#ffffff');
    } else if (mood === 'happy') {
      // mắt cười ^ ^
      this._r(ctx, hx + 4, hy + 7, 1, 1, EYE);
      this._r(ctx, hx + 5, hy + 6, 1, 1, EYE);
      this._r(ctx, hx + 6, hy + 7, 1, 1, EYE);
      this._r(ctx, hx + 8, hy + 7, 1, 1, EYE);
      this._r(ctx, hx + 9, hy + 6, 1, 1, EYE);
      this._r(ctx, hx + 10, hy + 7, 1, 1, EYE);
      this._r(ctx, hx + 5, hy + 9, 3, 1, '#7f1d1d');
      this._r(ctx, hx + 6, hy + 10, 1, 1, '#ef4444');
    } else {
      this._r(ctx, hx + 4, hy + 6, 2, 3, EYE);
      this._r(ctx, hx + 8, hy + 6, 2, 3, EYE);
      this._r(ctx, hx + 4, hy + 6, 1, 1, '#ffffff');
      this._r(ctx, hx + 8, hy + 6, 1, 1, '#ffffff');
      this._r(ctx, hx + 5, hy + 9, 2, 1, '#b45309');
    }
    if (!isVR) {
      this._r(ctx, hx + 3, hy + 8, 1, 1, 'rgba(244,114,182,0.7)');
      this._r(ctx, hx + 10, hy + 8, 1, 1, 'rgba(244,114,182,0.7)');
    }
    // tai
    this._r(ctx, hx + 11, hy + 7, 2, 2, p.skin.shade);

    // 8. Phụ kiện theo phòng ban
    const acc = p.outfit.acc;
    if (acc === 'glasses_or_cap') {
      if (p.altAcc && !isVR) {
        this._r(ctx, hx + 3, hy + 5, 4, 1, O);
        this._r(ctx, hx + 3, hy + 8, 4, 1, O);
        this._r(ctx, hx + 3, hy + 5, 1, 4, O);
        this._r(ctx, hx + 7, hy + 5, 1, 4, O);
        this._r(ctx, hx + 7, hy + 5, 4, 1, O);
        this._r(ctx, hx + 7, hy + 8, 4, 1, O);
        this._r(ctx, hx + 10, hy + 5, 1, 4, O);
        this._r(ctx, hx + 4, hy + 6, 1, 1, 'rgba(255,255,255,0.6)');
      } else {
        // mũ lưỡi trai, lưỡi trai chĩa về bên trái
        this._r(ctx, hx + 2, hy - 1, 12, 6, O);
        this._r(ctx, hx + 3, hy, 10, 4, p.outfit.main);
        this._r(ctx, hx + 3, hy, 10, 1, this._shade(p.outfit.main, 0.35));
        this._r(ctx, hx - 2, hy + 4, 8, 2, O);
        this._r(ctx, hx - 1, hy + 4, 6, 1, p.outfit.shade);
        this._r(ctx, hx + 7, hy + 1, 3, 1, p.outfit.trim);
      }
    } else if (acc === 'beret_or_band') {
      if (p.altAcc) {
        this._r(ctx, hx + 1, hy - 2, 13, 5, O);
        this._r(ctx, hx + 2, hy - 1, 11, 3, '#ec4899');
        this._r(ctx, hx + 3, hy - 1, 5, 1, '#f9a8d4');
        this._r(ctx, hx + 7, hy - 4, 2, 2, O);
        this._r(ctx, hx + 7, hy - 3, 2, 1, '#be185d');
      } else {
        this._r(ctx, hx + 2, hy + 3, 12, 2, O);
        this._r(ctx, hx + 3, hy + 3, 10, 1, '#f43f5e');
        this._r(ctx, hx + 9, hy + 2, 3, 3, '#fef08a');
        this._r(ctx, hx + 10, hy + 3, 1, 1, '#f97316');
      }
    } else if (acc === 'headphones') {
      this._r(ctx, hx + 2, hy - 1, 12, 1, O);
      this._r(ctx, hx + 3, hy - 1, 10, 1, '#a855f7');
      this._r(ctx, hx + 2, hy, 1, 7, O);
      this._r(ctx, hx + 9, hy + 4, 5, 6, O);
      this._r(ctx, hx + 10, hy + 5, 3, 4, '#a855f7');
      this._r(ctx, hx + 10, hy + 5, 3, 1, '#e9d5ff');
    } else if (acc === 'visor') {
      this._r(ctx, hx + 2, hy + 1, 12, 4, O);
      this._r(ctx, hx + 3, hy + 2, 10, 2, '#16a34a');
      this._r(ctx, hx + 3, hy + 2, 10, 1, '#4ade80');
      this._r(ctx, hx - 3, hy + 4, 9, 2, O);
      this._r(ctx, hx - 2, hy + 4, 7, 1, '#15803d');
    }

    // 9. Sao vàng cho Nhân sự Huyền thoại
    if (p.isLegendary) {
      this._r(ctx, hx + 6, hy - 6, 4, 4, O);
      this._r(ctx, hx + 7, hy - 5, 2, 2, '#facc15');
      this._r(ctx, hx + 7, hy - 5, 1, 1, '#ffffff');
    }

    const res = { canvas: cv };
    this.seatCache.set(key, res);
    return res;
  }

  drawSeatedStaff(ctx, emp, x, y, opts = {}) {
    const { isWorking = false, isVR = false, isCelebrating = false, time = 0 } = opts;
    const p = this._getProfile(emp);
    const isTired = (emp.stamina || 100) < 30;
    const mood = isCelebrating ? 'happy' : (isTired ? 'tired' : 'normal');
    const base = this._getSeatedBase(emp, p, mood, isVR);

    const px = Math.round(x);
    const py = Math.round(y);
    ctx.drawImage(base.canvas, px - SEAT_OX, py - SEAT_OY);

    // Tay (động): gõ phím nhấp nhô hoặc giơ cao ăn mừng
    const shirt = p.isLegendary ? '#f59e0b' : p.outfit.main;
    const shirtLo = p.isLegendary ? '#b45309' : p.outfit.shade;
    const skin = p.skin.base;

    if (isCelebrating) {
      const wave = Math.round(Math.sin(time * 16 + p.seed));
      // tay trái (gần bàn)
      this._r(ctx, px - 10, py - 20 + wave, 4, 11, O);
      this._r(ctx, px - 9, py - 19 + wave, 2, 3, skin);
      this._r(ctx, px - 9, py - 16 + wave, 2, 6, shirt);
      // tay phải
      this._r(ctx, px + 6, py - 20 - wave, 4, 11, O);
      this._r(ctx, px + 7, py - 19 - wave, 2, 3, skin);
      this._r(ctx, px + 7, py - 16 - wave, 2, 6, shirtLo);
    } else {
      const typing = isWorking && !emp.training && !isTired;
      const sh = typing ? (Math.floor(time * 12 + p.seed) % 2) : 0;
      // cánh tay trên + cẳng tay ngang tới bàn phím
      this._r(ctx, px - 5, py - 10, 4, 5, O);
      this._r(ctx, px - 4, py - 9, 2, 3, shirt);
      this._r(ctx, px - 11, py - 8 + sh, 8, 4, O);
      this._r(ctx, px - 10, py - 7 + sh, 6, 2, shirt);
      this._r(ctx, px - 10, py - 7 + sh, 6, 1, this._shade(shirt, 0.28));
      // bàn tay
      this._r(ctx, px - 13, py - 8 + sh, 4, 4, O);
      this._r(ctx, px - 12, py - 7 + sh, 2, 2, skin);
    }
  }
}
