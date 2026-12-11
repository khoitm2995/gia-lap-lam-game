// src/render/StaffSpriteFactory.js (v3.4 — Chibi Pixel Art thuần điểm ảnh cho Pixel Buffer 384x216 + Chân dung 48x48 đồng bộ)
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

export class StaffSpriteFactory {
  constructor() {
    this.portraitCache = new Map();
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
  drawSeatedStaff(ctx, emp, x, y, opts = {}) {
    const { isWorking = false, isVR = false, isCelebrating = false, time = 0 } = opts;
    const p = this._getProfile(emp);
    const isTired = (emp.stamina || 100) < 30;
    const shirtMain = p.isLegendary ? '#f59e0b' : p.outfit.main;
    const shirtShade = p.isLegendary ? '#b45309' : p.outfit.shade;

    const px = Math.round(x);
    const py = Math.round(y);

    // 1. Ghế xoay có bánh xe phía sau lưng
    ctx.fillStyle = 'rgba(15, 23, 42, 0.25)';
    ctx.fillRect(px - 4, py + 4, 10, 2);
    ctx.fillStyle = O;
    ctx.fillRect(px, py + 1, 2, 4);
    ctx.fillRect(px - 3, py + 4, 8, 2);
    // Tựa lưng ghế màu theo phòng ban
    this._pxBox(ctx, px + 1, py - 9, 6, 11, p.outfit.chair);

    // 2. Chân & Thân áo Chibi gọn (10x9)
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(px - 6, py, 7, 3);
    this._pxBox(ctx, px - 5, py - 9, 10, 10, shirtMain);
    ctx.fillStyle = shirtShade;
    ctx.fillRect(px + 1, py - 8, 3, 8);

    // Cổ áo / cà vạt
    if (p.outfit.acc === 'tie') {
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(px - 4, py - 8, 3, 3);
      ctx.fillStyle = '#dc2626';
      ctx.fillRect(px - 3, py - 7, 1, 5);
    }

    // 3. Tay: Giơ 2 tay ăn mừng hoặc gõ phím nhấp nhô
    if (isCelebrating) {
      const wave = Math.round(Math.sin(time * 16 + p.seed));
      this._pxBox(ctx, px - 8, py - 16 + wave, 4, 8, p.skin.base);
      this._pxBox(ctx, px + 4, py - 16 - wave, 4, 8, p.skin.base);
    } else {
      const armShift = isWorking && !emp.training && !isTired
        ? (Math.floor(time * 12 + p.seed) % 2)
        : 0;
      this._pxBox(ctx, px - 9, py - 6 + armShift, 5, 3, p.skin.base);
    }

    // 4. Đầu Chibi tròn trịa (11x10)
    this._pxBox(ctx, px - 5, py - 19, 11, 11, p.skin.base);
    ctx.fillStyle = p.skin.shade;
    ctx.fillRect(px - 4, py - 10, 9, 1);

    // 5. Tóc 2 tông màu (Nữ có đuôi tóc dài sau gáy)
    this._pxBox(ctx, px - 6, py - 21, 13, 5, p.hair.base);
    ctx.fillStyle = p.hair.hi;
    ctx.fillRect(px - 4, py - 20, 7, 2);
    if (p.isFemale) {
      this._pxBox(ctx, px + 3, py - 17, 4, 9, p.hair.base);
    }

    // 6. Mắt / Kính VR / Giọt mồ hôi
    if (isVR) {
      this._pxBox(ctx, px - 6, py - 16, 8, 4, '#22d3ee');
    } else if (isTired && !isCelebrating) {
      ctx.fillStyle = O;
      ctx.fillRect(px - 4, py - 14, 2, 1);
      ctx.fillRect(px - 1, py - 14, 2, 1);
      ctx.fillStyle = '#38bdf8';
      ctx.fillRect(px + 3, py - 17, 2, 3);
    } else {
      ctx.fillStyle = O;
      ctx.fillRect(px - 4, py - 15, 2, 2);
      ctx.fillRect(px - 1, py - 15, 2, 2);
      ctx.fillStyle = 'rgba(244, 114, 182, 0.55)';
      ctx.fillRect(px - 4, py - 12, 1, 1);
      ctx.fillRect(px + 1, py - 12, 1, 1);
    }

    // 7. Phụ kiện đặc trưng trên đầu/tai
    if (p.outfit.acc === 'headphones') {
      this._pxBox(ctx, px + 1, py - 17, 4, 5, '#a855f7');
    } else if (p.outfit.acc === 'beret_or_band' && p.altAcc) {
      this._pxBox(ctx, px - 6, py - 23, 12, 3, '#ec4899');
    } else if (p.outfit.acc === 'visor' || (p.outfit.acc === 'glasses_or_cap' && !p.altAcc)) {
      ctx.fillStyle = O;
      ctx.fillRect(px - 8, py - 21, 13, 3);
      ctx.fillStyle = p.outfit.main;
      ctx.fillRect(px - 7, py - 20, 11, 2);
    }

    // 8. Chấm sao vàng trên đầu cho Nhân sự Huyền thoại
    if (p.isLegendary) {
      this._pxBox(ctx, px - 2, py - 25, 4, 4, '#facc15');
    }
  }
}