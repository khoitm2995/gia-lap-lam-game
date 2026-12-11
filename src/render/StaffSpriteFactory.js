// src/render/StaffSpriteFactory.js (v3.3 — Nhân sự Chibi Pixel Art chuẩn Kairosoft + Dáng giơ tay Ăn mừng + Đồng bộ Portrait & Văn phòng)
const OUTLINE = '#141622';

const SKIN_TONES = [
  { base: '#fde68a', shade: '#f5cb78' },
  { base: '#fed7aa', shade: '#f3b781' },
  { base: '#ffedd5', shade: '#f5cfa8' },
  { base: '#e6b88a', shade: '#cf9b69' }
];

const HAIR_PALETTES = [
  { base: '#1e293b', hi: '#334155' }, // Đen than
  { base: '#5c3317', hi: '#7c4722' }, // Nâu hạt dẻ
  { base: '#7c2d12', hi: '#9a3412' }, // Nâu đỏ
  { base: '#b45309', hi: '#d97706' }, // Vàng nâu
  { base: '#312e81', hi: '#4338ca' }, // Xanh đen anime
  { base: '#be185d', hi: '#ec4899' }  // Hồng nổi (hay gặp ở Đồ họa)
];

const DEPT_OUTFITS = {
  engineering: { main: '#2563eb', shade: '#1d4ed8', trim: '#93c5fd', bg: '#dbeafe', acc: 'glasses_or_cap' },
  art:         { main: '#db2777', shade: '#be185d', trim: '#fbcfe8', bg: '#fce7f3', acc: 'beret_or_band' },
  design:      { main: '#d97706', shade: '#b45309', trim: '#fef08a', bg: '#fef3c7', acc: 'tie' },
  audio:       { main: '#7c3aed', shade: '#6d28d9', trim: '#ddd6fe', bg: '#ede9fe', acc: 'headphones' },
  qa:          { main: '#16a34a', shade: '#15803d', trim: '#bbf7d0', bg: '#dcfce7', acc: 'visor' }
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

  // ================= 1. ẢNH CHÂN DUNG (PORTRAIT 48x48) =================
  getPortraitDataURL(emp, mood = 'idle', isVR = false) {
    if (!emp) return '';
    const key = `${emp.id || emp.name}|${emp.department}|${emp.gender}|${emp.isLegendary ? 1 : 0}|${mood}|${isVR ? 1 : 0}`;
    if (this.portraitCache.has(key)) return this.portraitCache.get(key);

    const W = 48;
    const H = 48;
    const c = document.createElement('canvas');
    c.width = W;
    c.height = H;
    const ctx = c.getContext('2d');
    ctx.imageSmoothingEnabled = false;

    const p = this._getProfile(emp);

    // Nền chân dung theo phòng ban (Huyền thoại có nền vàng kim)
    ctx.fillStyle = p.isLegendary ? '#fef3c7' : p.outfit.bg;
    ctx.fillRect(0, 0, W, H);

    // Họa tiết sọc chéo nhẹ phía sau
    ctx.fillStyle = p.isLegendary ? 'rgba(245, 158, 11, 0.16)' : 'rgba(15, 23, 42, 0.05)';
    for (let i = -H; i < W; i += 8) {
      ctx.fillRect(i, 0, 3, H);
    }

    // Thân áo & vai (y: 30..47)
    const shirtMain = p.isLegendary ? '#f59e0b' : p.outfit.main;
    const shirtShade = p.isLegendary ? '#b45309' : p.outfit.shade;

    ctx.fillStyle = OUTLINE;
    ctx.fillRect(11, 31, 26, 17);
    ctx.fillStyle = shirtMain;
    ctx.fillRect(12, 32, 24, 16);
    ctx.fillStyle = shirtShade;
    ctx.fillRect(12, 32, 4, 16);
    ctx.fillRect(32, 32, 4, 16);

    // Cổ áo sơ mi / cà vạt / dây hoodie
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

    // Tóc dài phía sau cho nhân viên Nữ
    if (p.isFemale) {
      ctx.fillStyle = OUTLINE;
      ctx.fillRect(10, 14, 28, 22);
      ctx.fillStyle = p.hair.base;
      ctx.fillRect(11, 15, 26, 20);
    }

    // Cổ
    ctx.fillStyle = p.skin.shade;
    ctx.fillRect(21, 29, 6, 4);

    // Đầu Chibi (x: 13..35, y: 10..30)
    ctx.fillStyle = OUTLINE;
    ctx.fillRect(13, 10, 22, 20);
    ctx.fillStyle = p.skin.base;
    ctx.fillRect(14, 11, 20, 18);
    // Đổ bóng cằm & má
    ctx.fillStyle = p.skin.shade;
    ctx.fillRect(14, 26, 20, 3);
    // Má hồng nhẹ
    ctx.fillStyle = 'rgba(244, 114, 182, 0.45)';
    ctx.fillRect(15, 22, 3, 2);
    ctx.fillRect(30, 22, 3, 2);

    // Mái tóc phía trên
    ctx.fillStyle = OUTLINE;
    ctx.fillRect(12, 7, 24, 9);
    ctx.fillStyle = p.hair.base;
    ctx.fillRect(13, 8, 22, 7);
    ctx.fillStyle = p.hair.hi;
    ctx.fillRect(15, 9, 14, 3);
    // Tóc mai hai bên
    ctx.fillStyle = p.hair.base;
    ctx.fillRect(13, 14, 3, p.isFemale ? 12 : 6);
    ctx.fillRect(32, 14, 3, p.isFemale ? 12 : 6);

    // Mắt & Biểu cảm
    if (isVR) {
      // Kính VR ôm ngang mắt
      ctx.fillStyle = OUTLINE;
      ctx.fillRect(13, 17, 22, 8);
      ctx.fillStyle = '#334155';
      ctx.fillRect(14, 18, 20, 6);
      ctx.fillStyle = '#22d3ee';
      ctx.fillRect(16, 19, 16, 4);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(18, 20, 4, 2);
    } else if (mood === 'tired') {
      // Mắt nhắm mệt mỏi + giọt mồ hôi xanh
      ctx.fillStyle = OUTLINE;
      ctx.fillRect(17, 20, 4, 2);
      ctx.fillRect(27, 20, 4, 2);
      ctx.fillRect(22, 25, 4, 1);
      ctx.fillStyle = '#38bdf8';
      ctx.fillRect(32, 15, 3, 4);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(33, 16, 1, 1);
    } else {
      // Mắt 2 điểm sáng chuẩn Kairosoft
      ctx.fillStyle = OUTLINE;
      ctx.fillRect(18, 19, 3, 4);
      ctx.fillRect(27, 19, 3, 4);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(18, 19, 1, 1);
      ctx.fillRect(27, 19, 1, 1);
      // Miệng cười nhẹ
      ctx.fillStyle = '#b45309';
      ctx.fillRect(22, 25, 4, 1);
    }

    // Phụ kiện đặc trưng theo phòng ban
    this._drawPortraitAccessory(ctx, p, isVR);

    // Ngôi sao Huyền thoại góc trên phải
    if (p.isLegendary) {
      ctx.fillStyle = OUTLINE;
      ctx.fillRect(37, 3, 8, 8);
      ctx.fillStyle = '#facc15';
      ctx.fillRect(38, 4, 6, 6);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(39, 5, 2, 2);
    }

    // Khung viền chân dung
    ctx.strokeStyle = p.isLegendary ? '#f59e0b' : '#475569';
    ctx.lineWidth = 2;
    ctx.strokeRect(1, 1, W - 2, H - 2);

    const url = c.toDataURL();
    this.portraitCache.set(key, url);
    return url;
  }

  _drawPortraitAccessory(ctx, p, isVR) {
    const acc = p.outfit.acc;
    if (acc === 'glasses_or_cap') {
      if (p.altAcc && !isVR) {
        // Kính cận
        ctx.strokeStyle = OUTLINE;
        ctx.lineWidth = 1;
        ctx.strokeRect(16.5, 18.5, 6, 5);
        ctx.strokeRect(25.5, 18.5, 6, 5);
        ctx.fillStyle = OUTLINE;
        ctx.fillRect(23, 20, 2, 1);
      } else {
        // Mũ lưỡi trai xanh
        ctx.fillStyle = OUTLINE;
        ctx.fillRect(11, 5, 26, 7);
        ctx.fillStyle = '#0284c7';
        ctx.fillRect(12, 6, 22, 5);
        ctx.fillStyle = '#38bdf8';
        ctx.fillRect(12, 10, 26, 2);
      }
    } else if (acc === 'beret_or_band') {
      if (p.altAcc) {
        // Mũ họa sĩ Beret
        ctx.fillStyle = OUTLINE;
        ctx.fillRect(11, 4, 25, 7);
        ctx.fillStyle = '#ec4899';
        ctx.fillRect(12, 5, 23, 5);
        ctx.fillStyle = '#fbcfe8';
        ctx.fillRect(22, 3, 3, 2);
      } else {
        // Băng đô thời trang
        ctx.fillStyle = '#f43f5e';
        ctx.fillRect(13, 10, 22, 3);
        ctx.fillStyle = '#fef08a';
        ctx.fillRect(29, 9, 4, 4);
      }
    } else if (acc === 'headphones') {
      // Tai nghe chụp tai lớn
      ctx.fillStyle = OUTLINE;
      ctx.fillRect(10, 16, 4, 10);
      ctx.fillRect(34, 16, 4, 10);
      ctx.fillRect(12, 5, 24, 3);
      ctx.fillStyle = '#a855f7';
      ctx.fillRect(11, 17, 2, 8);
      ctx.fillRect(35, 17, 2, 8);
      ctx.fillStyle = '#e9d5ff';
      ctx.fillRect(14, 6, 20, 1);
    } else if (acc === 'visor') {
      // Mũ kết QA xanh lá
      ctx.fillStyle = OUTLINE;
      ctx.fillRect(11, 6, 26, 6);
      ctx.fillStyle = '#16a34a';
      ctx.fillRect(12, 7, 22, 4);
      ctx.fillStyle = '#86efac';
      ctx.fillRect(10, 10, 24, 2);
    }
  }

  // ================= 2. NHÂN VIÊN NGỒI LÀM VIỆC TRÊN CANVAS =================
  drawSeatedStaff(ctx, emp, x, y, opts = {}) {
    const { isWorking = false, isVR = false, isCelebrating = false, time = 0 } = opts;
    const p = this._getProfile(emp);
    const isTired = (emp.stamina || 100) < 30;
    const shirtMain = p.isLegendary ? '#f59e0b' : p.outfit.main;
    const shirtShade = p.isLegendary ? '#b45309' : p.outfit.shade;

    // 1. Tựa ghế xoay phía sau
    ctx.fillStyle = '#334155';
    ctx.fillRect(x - 4, y - 5, 11, 11);
    ctx.strokeStyle = OUTLINE;
    ctx.lineWidth = 1;
    ctx.strokeRect(x - 4.5, y - 5.5, 12, 12);

    // 2. Chân & Thân áo Chibi
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(x - 7, y + 2, 8, 4);
    ctx.fillStyle = shirtMain;
    ctx.fillRect(x - 6, y - 10, 12, 12);
    ctx.fillStyle = shirtShade;
    ctx.fillRect(x + 2, y - 10, 4, 12);
    ctx.strokeRect(x - 6.5, y - 10.5, 13, 13);

    // Cà vạt / chi tiết áo
    if (p.outfit.acc === 'tie') {
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(x - 5, y - 10, 4, 4);
      ctx.fillStyle = '#dc2626';
      ctx.fillRect(x - 4, y - 8, 2, 5);
    }

    // 3. Tay: Giơ hai tay ăn mừng khi thắng giải/điểm cao, hoặc gõ phím nhấp nhô
    if (isCelebrating) {
      const wave = Math.round(Math.sin(time * 16 + p.seed) * 1.5);
      ctx.fillStyle = p.skin.base;
      ctx.fillRect(x - 10, y - 19 + wave, 4, 9);
      ctx.strokeRect(x - 10.5, y - 19.5 + wave, 5, 10);
      ctx.fillRect(x + 6, y - 19 - wave, 4, 9);
      ctx.strokeRect(x + 5.5, y - 19.5 - wave, 5, 10);
    } else {
      const armShift = isWorking && !emp.training && !isTired
        ? (Math.floor(time * 12 + p.seed) % 2)
        : 0;
      ctx.fillStyle = p.skin.base;
      ctx.fillRect(x - 10, y - 6 + armShift, 5, 3);
      ctx.strokeRect(x - 10.5, y - 6.5 + armShift, 6, 4);
    }

    // 4. Đầu Chibi
    ctx.fillStyle = p.skin.base;
    ctx.fillRect(x - 6, y - 22, 12, 12);
    ctx.fillStyle = p.skin.shade;
    ctx.fillRect(x - 6, y - 12, 12, 2);
    ctx.strokeRect(x - 6.5, y - 22.5, 13, 13);

    // 5. Tóc (Nữ có tóc dài sau gáy)
    ctx.fillStyle = p.hair.base;
    ctx.fillRect(x - 7, y - 24, 14, 5);
    ctx.fillStyle = p.hair.hi;
    ctx.fillRect(x - 5, y - 23, 8, 2);
    if (p.isFemale) {
      ctx.fillStyle = p.hair.base;
      ctx.fillRect(x + 4, y - 20, 4, 11);
      ctx.strokeRect(x + 3.5, y - 20.5, 5, 12);
    }
    ctx.strokeRect(x - 7.5, y - 24.5, 15, 6);

    // 6. Mắt / Kính VR
    if (isVR) {
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(x - 7, y - 18, 9, 5);
      ctx.fillStyle = '#22d3ee';
      ctx.fillRect(x - 6, y - 17, 6, 3);
    } else if (isTired && !isCelebrating) {
      ctx.fillStyle = OUTLINE;
      ctx.fillRect(x - 5, y - 16, 3, 1);
      ctx.fillRect(x - 1, y - 16, 2, 1);
      ctx.fillStyle = '#38bdf8';
      ctx.fillRect(x + 4, y - 20, 2, 3);
    } else {
      ctx.fillStyle = OUTLINE;
      ctx.fillRect(x - 4, y - 17, 2, 3);
      ctx.fillRect(x - 1, y - 17, 2, 3);
    }

    // 7. Phụ kiện nhỏ trên đầu/tai theo phòng ban
    if (p.outfit.acc === 'headphones') {
      ctx.fillStyle = '#a855f7';
      ctx.fillRect(x + 1, y - 20, 4, 6);
      ctx.strokeRect(x + 0.5, y - 20.5, 5, 7);
    } else if (p.outfit.acc === 'beret_or_band' && p.altAcc) {
      ctx.fillStyle = '#ec4899';
      ctx.fillRect(x - 7, y - 26, 13, 3);
      ctx.strokeRect(x - 7.5, y - 26.5, 14, 4);
    } else if (p.outfit.acc === 'visor' || (p.outfit.acc === 'glasses_or_cap' && !p.altAcc)) {
      ctx.fillStyle = p.outfit.main;
      ctx.fillRect(x - 9, y - 24, 14, 3);
    }

    // 8. Chấm sao vàng cho Huyền thoại
    if (p.isLegendary) {
      ctx.fillStyle = '#facc15';
      ctx.fillRect(x - 2, y - 28, 4, 4);
      ctx.strokeRect(x - 2.5, y - 28.5, 5, 5);
    }
  }
}