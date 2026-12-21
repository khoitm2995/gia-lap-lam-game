// src/render/BoxArtFactory.js (v4.0 — Bìa hộp Game 32-bit Pixel Art 64x84 với dither, ánh bóng vỏ hộp & đồ họa chủ đề chi tiết)
const O = '#1b1926';

const PLATFORM_THEMES = {
  nintendo: { bar: '#dc2626', accent: '#fef08a', label: 'NINTENDO' },
  sony:     { bar: '#1d4ed8', accent: '#93c5fd', label: 'PLAYSTATION' },
  xbox:     { bar: '#15803d', accent: '#86efac', label: 'XBOX' },
  sega:     { bar: '#1e3a8a', accent: '#60a5fa', label: 'SEGA' },
  atari:    { bar: '#b45309', accent: '#fde68a', label: 'ATARI' },
  vr:       { bar: '#7e22ce', accent: '#22d3ee', label: 'VR / XR' },
  mobile:   { bar: '#0f766e', accent: '#5eead4', label: 'MOBILE' },
  pc:       { bar: '#334155', accent: '#cbd5e1', label: 'PC DIGITAL' }
};

function getPlatformTheme(plat) {
  if (!plat) return PLATFORM_THEMES.pc;
  if (plat.is_vr || plat.category === 'vr') return PLATFORM_THEMES.vr;
  const id = plat.id || '';
  if (id.includes('nes') || id.includes('snes') || id.includes('n64') || id.includes('wii') || id.includes('switch') || id.includes('game_boy') || id.includes('gba') || id.includes('ds')) {
    return { ...PLATFORM_THEMES.nintendo, label: plat.name.replace('Nintendo ', '').slice(0, 11).toUpperCase() };
  }
  if (id.includes('ps') || id === 'psp') {
    return { ...PLATFORM_THEMES.sony, label: plat.name.replace('Sony ', '').slice(0, 11).toUpperCase() };
  }
  if (id.includes('xbox')) return { ...PLATFORM_THEMES.xbox, label: plat.name.slice(0, 11).toUpperCase() };
  if (id.includes('sega')) return { ...PLATFORM_THEMES.sega, label: plat.name.slice(0, 11).toUpperCase() };
  if (id.includes('atari')) return PLATFORM_THEMES.atari;
  if (plat.category === 'mobile') return PLATFORM_THEMES.mobile;
  return { ...PLATFORM_THEMES.pc, label: plat.name.slice(0, 11).toUpperCase() };
}

function hashStr(s) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

export class BoxArtFactory {
  constructor() {
    this.cache = new Map();
  }

  getBoxArtDataURL(game, primaryPlatform) {
    const score = game.reviews?.meta ?? '';
    const hasGoty = (game.awardsWon?.length || 0) > 0;
    const key = `v40|${game.id || game.title}|${game.theme}|${primaryPlatform?.id}|${score}|${hasGoty}`;
    if (this.cache.has(key)) return this.cache.get(key);

    const url = this._renderCover(game, primaryPlatform, score, hasGoty);
    this.cache.set(key, url);
    return url;
  }

  _ditherBand(ctx, y, w, col) {
    ctx.fillStyle = col;
    for (let x = 0; x < w; x += 2) {
      ctx.fillRect(x, y, 1, 1);
      ctx.fillRect(x + 1, y + 1, 1, 1);
    }
  }

  _renderCover(game, plat, score, hasGoty) {
    const W = 64;
    const H = 84;
    const c = document.createElement('canvas');
    c.width = W;
    c.height = H;
    const ctx = c.getContext('2d');
    ctx.imageSmoothingEnabled = false;

    const pTheme = getPlatformTheme(plat);
    const seed = hashStr(`${game.title}|${game.theme}|${game.genre}`);

    // 1. Nền tranh Pixel Art 32-bit theo Chủ đề
    this._drawThemeBackdrop(ctx, game.theme, seed, W, H);

    // 2. Dải thương hiệu Hệ máy phía trên
    ctx.fillStyle = pTheme.bar;
    ctx.fillRect(2, 2, W - 4, 10);
    ctx.fillStyle = 'rgba(255,255,255,0.22)';
    ctx.fillRect(2, 2, W - 4, 3);
    ctx.fillStyle = pTheme.accent;
    ctx.fillRect(2, 12, W - 4, 2);
    ctx.fillStyle = O;
    ctx.fillRect(2, 14, W - 4, 1);

    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 6px monospace';
    ctx.textAlign = 'center';
    ctx.fillText(pTheme.label, W / 2, 9);

    // 3. Khung tên Game 32-bit phía dưới
    ctx.fillStyle = O;
    ctx.fillRect(3, 54, W - 6, 26);
    ctx.fillStyle = pTheme.accent;
    ctx.fillRect(4, 55, W - 8, 24);
    ctx.fillStyle = '#101528';
    ctx.fillRect(5, 56, W - 10, 22);

    const words = (game.title || 'UNTITLED').toUpperCase().split(/\s+/);
    let line1 = '';
    let line2 = '';
    for (const w of words) {
      if ((line1 + ' ' + w).trim().length <= 10) line1 = (line1 + ' ' + w).trim();
      else if ((line2 + ' ' + w).trim().length <= 10) line2 = (line2 + ' ' + w).trim();
    }
    if (!line1) line1 = (game.title || 'GAME').slice(0, 10).toUpperCase();

    ctx.font = 'bold 7px monospace';
    ctx.textAlign = 'center';
    if (line2) {
      ctx.fillStyle = '#f8fafc';
      ctx.fillText(line1, W / 2, 65);
      ctx.fillStyle = '#facc15';
      ctx.fillText(line2, W / 2, 74);
    } else {
      ctx.fillStyle = '#ffffff';
      ctx.fillText(line1, W / 2, 70);
    }

    // 4. Huy hiệu điểm Review & Nhãn GOTY
    if (score !== '') {
      const badgeColor = score >= 8.5 ? '#22c55e' : score >= 6.5 ? '#facc15' : '#ef4444';
      ctx.fillStyle = O;
      ctx.fillRect(W - 20, 16, 17, 11);
      ctx.fillStyle = badgeColor;
      ctx.fillRect(W - 19, 17, 15, 9);
      ctx.fillStyle = '#090b12';
      ctx.font = 'bold 6px monospace';
      ctx.fillText(String(score), W - 11.5, 24);
    }

    if (hasGoty) {
      ctx.fillStyle = O;
      ctx.fillRect(3, 16, 23, 10);
      ctx.fillStyle = '#facc15';
      ctx.fillRect(4, 17, 21, 8);
      ctx.fillStyle = '#1b1926';
      ctx.font = 'bold 6px monospace';
      ctx.fillText('GOTY', 14.5, 23);
    }

    // 5. Vệt ánh sáng bóng nhựa hộp đĩa + Viền hộp pixel 32-bit
    ctx.fillStyle = 'rgba(255,255,255,0.12)';
    for (let i = 0; i < 36; i++) {
      ctx.fillRect(3 + i, 15 + Math.floor(i * 0.4), 3, 1);
    }
    // Gáy hộp bên trái
    ctx.fillStyle = 'rgba(255,255,255,0.22)';
    ctx.fillRect(3, 2, 2, H - 4);
    ctx.fillStyle = 'rgba(0,0,0,0.28)';
    ctx.fillRect(5, 2, 1, H - 4);

    // Viền ngoài 2px sắc nét
    ctx.fillStyle = O;
    ctx.fillRect(0, 0, W, 2);
    ctx.fillRect(0, H - 2, W, 2);
    ctx.fillRect(0, 0, 2, H);
    ctx.fillRect(W - 2, 0, 2, H);

    return c.toDataURL();
  }

  _drawThemeBackdrop(ctx, theme, seed, W, H) {
    const t = (theme || '').toLowerCase();

    if (t.includes('cyberpunk') || t.includes('neon')) {
      ctx.fillStyle = '#1b0f36';
      ctx.fillRect(0, 0, W, H);
      this._ditherBand(ctx, 28, W, '#3b155e');
      ctx.fillStyle = '#3b155e';
      ctx.fillRect(0, 30, W, 26);
      // Mặt trời Synthwave kẻ sọc
      ctx.fillStyle = '#f43f5e';
      ctx.fillRect(20, 18, 24, 22);
      ctx.fillStyle = '#fb923c';
      ctx.fillRect(22, 20, 20, 10);
      ctx.fillStyle = '#1b0f36';
      ctx.fillRect(20, 32, 24, 2);
      ctx.fillRect(20, 36, 24, 2);
      // Cao ốc neon
      [4, 14, 26, 38, 50].forEach((bx, i) => {
        const bh = 20 + ((seed + i * 7) % 18);
        ctx.fillStyle = '#0f172a';
        ctx.fillRect(bx, 56 - bh, 10, bh);
        ctx.fillStyle = i % 2 === 0 ? '#22d3ee' : '#f472b6';
        ctx.fillRect(bx + 2, 58 - bh, 2, 3);
        ctx.fillRect(bx + 6, 62 - bh, 2, 3);
      });
    } else if (t.includes('giả tưởng') || t.includes('đế chế') || t.includes('thần thoại')) {
      ctx.fillStyle = '#172554';
      ctx.fillRect(0, 0, W, H);
      this._ditherBand(ctx, 32, W, '#1e3a8a');
      ctx.fillStyle = '#1e3a8a';
      ctx.fillRect(0, 34, W, 24);
      // Trăng vàng
      ctx.fillStyle = '#fef08a';
      ctx.fillRect(45, 18, 10, 10);
      ctx.fillStyle = '#facc15';
      ctx.fillRect(47, 20, 6, 6);
      // Lâu đài đá có đổ bóng
      ctx.fillStyle = '#334155';
      ctx.fillRect(14, 34, 36, 22);
      ctx.fillRect(14, 27, 8, 8);
      ctx.fillRect(28, 22, 8, 14);
      ctx.fillRect(42, 27, 8, 8);
      ctx.fillStyle = '#64748b';
      ctx.fillRect(14, 27, 2, 28);
      ctx.fillRect(28, 22, 2, 30);
      // Kiếm ánh sáng trung tâm
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(31, 17, 2, 26);
      ctx.fillStyle = '#facc15';
      ctx.fillRect(26, 38, 12, 3);
    } else if (t.includes('vũ trụ')) {
      ctx.fillStyle = '#090d1f';
      ctx.fillRect(0, 0, W, H);
      for (let i = 0; i < 22; i++) {
        ctx.fillStyle = i % 3 === 0 ? '#7dd3fc' : '#ffffff';
        ctx.fillRect((seed * (i + 3) * 13) % W, 14 + ((seed * (i + 1) * 7) % 42), 1, 1);
      }
      ctx.fillStyle = '#0284c7';
      ctx.fillRect(22, 22, 20, 20);
      ctx.fillStyle = '#38bdf8';
      ctx.fillRect(24, 24, 14, 14);
      ctx.fillStyle = '#bae6fd';
      ctx.fillRect(26, 26, 6, 6);
      ctx.fillStyle = '#f472b6';
      ctx.fillRect(12, 32, 40, 3);
      ctx.fillStyle = '#fbcfe8';
      ctx.fillRect(16, 32, 32, 1);
    } else if (t.includes('nông trại') || t.includes('học đường')) {
      ctx.fillStyle = '#38bdf8';
      ctx.fillRect(0, 0, W, H);
      this._ditherBand(ctx, 28, W, '#7dd3fc');
      ctx.fillStyle = '#7dd3fc';
      ctx.fillRect(0, 30, W, 14);
      ctx.fillStyle = '#fef08a';
      ctx.fillRect(46, 17, 10, 10);
      ctx.fillStyle = '#22c55e';
      ctx.fillRect(0, 40, W, 44);
      ctx.fillStyle = '#4ade80';
      ctx.fillRect(0, 40, W, 4);
      // Nhà mái đỏ 32-bit
      ctx.fillStyle = O;
      ctx.fillRect(17, 29, 24, 18);
      ctx.fillStyle = '#dc2626';
      ctx.fillRect(18, 30, 22, 6);
      ctx.fillStyle = '#fef3c7';
      ctx.fillRect(19, 36, 20, 10);
      ctx.fillStyle = '#92400e';
      ctx.fillRect(26, 39, 6, 7);
    } else if (t.includes('thủy cung')) {
      ctx.fillStyle = '#0c4a6e';
      ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = '#0284c7';
      ctx.fillRect(0, 13, W, 22);
      this._ditherBand(ctx, 35, W, '#0c4a6e');
      ctx.fillStyle = '#fb923c';
      ctx.fillRect(24, 29, 14, 9);
      ctx.fillStyle = '#fdba74';
      ctx.fillRect(26, 30, 10, 3);
      ctx.fillStyle = '#f97316';
      ctx.fillRect(38, 27, 5, 13);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(27, 32, 2, 2);
      ctx.fillStyle = '#bae6fd';
      ctx.fillRect(18, 24, 2, 2);
      ctx.fillRect(16, 18, 3, 3);
    } else if (t.includes('hậu tận thế') || t.includes('võ hiệp') || t.includes('trinh thám')) {
      ctx.fillStyle = '#450a0a';
      ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = '#dc2626';
      ctx.fillRect(18, 17, 28, 28);
      ctx.fillStyle = '#f87171';
      ctx.fillRect(22, 20, 20, 10);
      ctx.fillStyle = '#18181b';
      ctx.fillRect(0, 44, W, 40);
      ctx.fillRect(10, 31, 10, 15);
      ctx.fillRect(46, 27, 8, 19);
    } else {
      const hues = ['#1d4ed8', '#4338ca', '#047857', '#a21caf', '#b45309'];
      ctx.fillStyle = hues[seed % hues.length];
      ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = 'rgba(255,255,255,0.16)';
      for (let i = 0; i < 6; i++) {
        ctx.fillRect(i * 11, 14 + ((seed + i * 5) % 24), 8, 26);
      }
      ctx.fillStyle = O;
      ctx.fillRect(22, 23, 20, 20);
      ctx.fillStyle = '#facc15';
      ctx.fillRect(24, 25, 16, 16);
      ctx.fillStyle = '#fef9c3';
      ctx.fillRect(25, 26, 6, 6);
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(28, 29, 8, 8);
    }
  }
}