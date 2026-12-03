// src/render/PixelSpriteFactory.js
export class PixelSpriteFactory {
  constructor() {
    this.spriteCache = new Map();
    this.portraitCache = new Map();
  }

  _hashString(str = '') {
    let h = 2166136261;
    for (let i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return h >>> 0;
  }

  _getPalette(staff = {}) {
    const seed = this._hashString(`${staff.id || ''}|${staff.name || ''}|${staff.department || ''}`);
    const hairs = ['#1e293b', '#78350f', '#b45309', '#991b1b', '#4c1d95', '#0f766e', '#d97706'];
    const skins = ['#fde68a', '#fcd34d', '#f5cba7', '#e0ac69', '#d49b6a'];
    const deptShirts = {
      engineering: ['#2563eb', '#1d4ed8', '#0284c7'],
      art: ['#db2777', '#be185d', '#9333ea'],
      design: ['#d97706', '#ca8a04', '#ea580c'],
      audio: ['#7c3aed', '#6d28d9', '#4f46e5'],
      qa: ['#059669', '#0d9488', '#16a34a']
    };

    const shirts = deptShirts[staff.department] || ['#3b82f6', '#22c55e', '#f59e0b'];
    return {
      hair: hairs[seed % hairs.length],
      skin: skins[(seed >>> 3) % skins.length],
      shirt: shirts[(seed >>> 6) % shirts.length],
      pants: '#1e293b',
      outline: '#0b0f1c'
    };
  }

  _drawCharacterCanvas(staff = {}, animState = 'idle', frame = 0, isVR = false, size = 32, portraitOnly = false) {
    const c = document.createElement('canvas');
    c.width = size;
    c.height = size;
    const ctx = c.getContext('2d');
    ctx.imageSmoothingEnabled = false;

    const pal = this._getPalette(staff);
    const scale = size / 32;
    const p = (x, y, w, h, color) => {
      ctx.fillStyle = color;
      ctx.fillRect(
        Math.round(x * scale),
        Math.round(y * scale),
        Math.max(1, Math.round(w * scale)),
        Math.max(1, Math.round(h * scale))
      );
    };

    const bob = animState === 'working' && frame % 2 === 1 ? 1 : animState === 'tired' ? 1 : 0;

    if (portraitOnly) {
      // Chân dung phóng to phần đầu & vai
      p(6, 4 + bob, 20, 22, pal.outline);
      p(7, 5 + bob, 18, 20, pal.skin);
      p(7, 4 + bob, 18, 6, pal.hair);
      p(7, 8 + bob, 3, 6, pal.hair);
      p(22, 8 + bob, 3, 6, pal.hair);

      if (animState === 'tired') {
        p(10, 14 + bob, 4, 2, pal.outline);
        p(18, 14 + bob, 4, 2, pal.outline);
      } else {
        p(11, 13 + bob, 2, 4, pal.outline);
        p(19, 13 + bob, 2, 4, pal.outline);
      }

      if (isVR) {
        p(7, 11 + bob, 18, 6, '#0f172a');
        p(9, 12 + bob, 14, 4, '#22d3ee');
      }

      if (staff.isLegendary) {
        p(11, 1 + bob, 10, 3, '#fbbf24');
      }

      p(5, 24 + bob, 22, 8, pal.shirt);
      return c;
    }

    // Bóng chân trên sàn
    p(7, 28, 18, 3, 'rgba(0, 0, 0, 0.32)');

    // Chân & giày
    const legOffset = animState === 'working' ? (frame % 2 === 0 ? 0 : 1) : 0;
    p(10, 22 + legOffset, 4, 7, pal.pants);
    p(18, 22 - legOffset, 4, 7, pal.pants);
    p(9, 27 + legOffset, 5, 2, '#0f172a');
    p(18, 27 - legOffset, 5, 2, '#0f172a');

    // Thân áo
    p(9, 14 + bob, 14, 9, pal.shirt);
    p(9, 14 + bob, 14, 1, pal.outline);

    // Tay
    const armShift = animState === 'working' ? (frame % 2 === 0 ? -1 : 1) : 0;
    p(6, 15 + bob + armShift, 3, 7, pal.skin);
    p(23, 15 + bob - armShift, 3, 7, pal.skin);

    // Đầu & tóc
    p(10, 4 + bob, 12, 10, pal.skin);
    p(10, 3 + bob, 12, 4, pal.hair);
    p(9, 6 + bob, 2, 4, pal.hair);
    p(21, 6 + bob, 2, 4, pal.hair);

    // Mắt / kính VR
    if (isVR) {
      p(10, 7 + bob, 12, 4, '#0f172a');
      p(12, 8 + bob, 8, 2, '#38bdf8');
    } else if (animState === 'tired') {
      p(12, 9 + bob, 2, 1, pal.outline);
      p(18, 9 + bob, 2, 1, pal.outline);
    } else {
      p(12, 8 + bob, 2, 2, pal.outline);
      p(18, 8 + bob, 2, 2, pal.outline);
    }

    // Mũ / biểu tượng trạng thái trên đầu
    if (staff.isLegendary) {
      p(12, 0 + bob, 8, 2, '#fbbf24');
    } else if (animState === 'training') {
      p(13, 0 + bob, 6, 2, '#c084fc');
    } else if (animState === 'tired') {
      p(21, 1 + bob, 4, 4, '#f87171');
    }

    return c;
  }

  getSprite(staff = {}, animState = 'idle', frame = 0, isVR = false) {
    const key = `spr|${staff.id || staff.name || ''}|${staff.department || ''}|${animState}|${frame}|${isVR ? 1 : 0}|${staff.isLegendary ? 1 : 0}`;
    if (!this.spriteCache.has(key)) {
      this.spriteCache.set(key, this._drawCharacterCanvas(staff, animState, frame, isVR, 32, false));
    }
    return this.spriteCache.get(key);
  }

  getPortraitDataURL(staff = {}, animState = 'idle', isVR = false) {
    const key = `por|${staff.id || staff.name || ''}|${staff.department || ''}|${animState}|${isVR ? 1 : 0}|${staff.isLegendary ? 1 : 0}`;
    if (!this.portraitCache.has(key)) {
      const c = this._drawCharacterCanvas(staff, animState, 0, isVR, 48, true);
      this.portraitCache.set(key, c.toDataURL());
    }
    return this.portraitCache.get(key);
  }
}