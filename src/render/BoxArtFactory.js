// src/render/BoxArtFactory.js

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

  /**
   * Trả về DataURL ảnh bìa game Pixel Art 64x84
   */
  getBoxArtDataURL(game, primaryPlatform) {
    const score = game.reviews?.meta ?? '';
    const hasGoty = (game.awardsWon?.length || 0) > 0;
    const key = `${game.id || game.title}|${game.theme}|${primaryPlatform?.id}|${score}|${hasGoty}`;
    if (this.cache.has(key)) return this.cache.get(key);

    const url = this._renderCover(game, primaryPlatform, score, hasGoty);
    this.cache.set(key, url);
    return url;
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

    // 1. Nền tranh theo Chủ đề (Theme)
    this._drawThemeBackdrop(ctx, game.theme, seed, W, H);

    // 2. Dải thương hiệu Hệ máy phía trên (Top Banner)
    ctx.fillStyle = pTheme.bar;
    ctx.fillRect(0, 0, W, 11);
    ctx.fillStyle = pTheme.accent;
    ctx.fillRect(0, 11, W, 2);

    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 6px monospace';
    ctx.textAlign = 'center';
    ctx.fillText(pTheme.label, W / 2, 8);

    // 3. Khung tên Game phía dưới
    ctx.fillStyle = 'rgba(9, 11, 20, 0.86)';
    ctx.fillRect(3, 55, W - 6, 25);
    ctx.strokeStyle = pTheme.accent;
    ctx.lineWidth = 1;
    ctx.strokeRect(3.5, 55.5, W - 7, 24);

    // Tự động xuống 2 dòng cho tên game
    const words = (game.title || 'UNTITLED').toUpperCase().split(/\s+/);
    let line1 = '';
    let line2 = '';
    for (const w of words) {
      if ((line1 + ' ' + w).trim().length <= 10) line1 = (line1 + ' ' + w).trim();
      else if ((line2 + ' ' + w).trim().length <= 10) line2 = (line2 + ' ' + w).trim();
    }
    if (!line1) line1 = (game.title || 'GAME').slice(0, 10).toUpperCase();

    ctx.fillStyle = '#f8fafc';
    ctx.font = 'bold 7px monospace';
    ctx.textAlign = 'center';
    if (line2) {
      ctx.fillText(line1, W / 2, 65);
      ctx.fillStyle = '#f4c639';
      ctx.fillText(line2, W / 2, 74);
    } else {
      ctx.fillText(line1, W / 2, 70);
    }

    // 4. Huy hiệu điểm Review (góc phải) & Nhãn GOTY (góc trái)
    if (score !== '') {
      const badgeColor = score >= 8.5 ? '#22c55e' : score >= 6.5 ? '#eab308' : '#ef4444';
      ctx.fillStyle = '#090b12';
      ctx.fillRect(W - 19, 15, 17, 11);
      ctx.fillStyle = badgeColor;
      ctx.fillRect(W - 18, 16, 15, 9);
      ctx.fillStyle = '#090b12';
      ctx.font = 'bold 6px monospace';
      ctx.fillText(String(score), W - 10.5, 23);
    }

    if (hasGoty) {
      ctx.fillStyle = '#f4c639';
      ctx.fillRect(3, 15, 22, 9);
      ctx.fillStyle = '#111';
      ctx.font = 'bold 6px monospace';
      ctx.fillText('GOTY', 14, 22);
    }

    // 5. Viền hộp đĩa/băng Pixel
    ctx.strokeStyle = '#090b14';
    ctx.lineWidth = 2;
    ctx.strokeRect(1, 1, W - 2, H - 2);

    return c.toDataURL();
  }

  _drawThemeBackdrop(ctx, theme, seed, W, H) {
    const t = (theme || '').toLowerCase();

    if (t.includes('cyberpunk') || t.includes('neon')) {
      // Bầu trời tím-cyan + dãy cao ốc neon
      ctx.fillStyle = '#1e1038';
      ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = '#f43f5e';
      ctx.fillRect(20, 20, 24, 24);
      ctx.fillStyle = '#fb923c';
      ctx.fillRect(22, 22, 20, 12);
      // Cao ốc
      ctx.fillStyle = '#0f172a';
      [4, 14, 26, 38, 50].forEach((bx, i) => {
        const bh = 22 + ((seed + i * 7) % 18);
        ctx.fillRect(bx, 58 - bh, 10, bh);
        ctx.fillStyle = i % 2 === 0 ? '#22d3ee' : '#f472b6';
        ctx.fillRect(bx + 2, 60 - bh, 2, 3);
        ctx.fillRect(bx + 6, 65 - bh, 2, 3);
        ctx.fillStyle = '#0f172a';
      });
    } else if (t.includes('giả tưởng') || t.includes('đế chế') || t.includes('thần thoại')) {
      // Bầu trời đêm + lâu đài & thanh kiếm sáng
      ctx.fillStyle = '#172554';
      ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = '#fde047';
      ctx.fillRect(44, 18, 10, 10);
      ctx.fillStyle = '#334155';
      ctx.fillRect(14, 34, 36, 24);
      ctx.fillRect(14, 28, 8, 8);
      ctx.fillRect(28, 24, 8, 12);
      ctx.fillRect(42, 28, 8, 8);
      // Kiếm ánh sáng trung tâm
      ctx.fillStyle = '#e2e8f0';
      ctx.fillRect(31, 18, 2, 26);
      ctx.fillStyle = '#f4c639';
      ctx.fillRect(26, 38, 12, 3);
    } else if (t.includes('vũ trụ')) {
      // Không gian sao + hành tinh có vành đai
      ctx.fillStyle = '#090d1f';
      ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = '#ffffff';
      for (let i = 0; i < 18; i++) {
        ctx.fillRect((seed * (i + 3) * 13) % W, 14 + ((seed * (i + 1) * 7) % 42), 1, 1);
      }
      ctx.fillStyle = '#38bdf8';
      ctx.fillRect(22, 24, 20, 20);
      ctx.fillStyle = '#f472b6';
      ctx.fillRect(14, 33, 36, 3);
    } else if (t.includes('nông trại') || t.includes('học đường')) {
      // Trời xanh + đồi cỏ + nhà mái đỏ
      ctx.fillStyle = '#38bdf8';
      ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = '#fde047';
      ctx.fillRect(46, 17, 10, 10);
      ctx.fillStyle = '#22c55e';
      ctx.fillRect(0, 42, W, 42);
      ctx.fillStyle = '#dc2626';
      ctx.fillRect(18, 30, 22, 16);
      ctx.fillStyle = '#fef3c7';
      ctx.fillRect(26, 36, 6, 10);
    } else if (t.includes('thủy cung')) {
      // Đại dương sâu + cá pixel & bong bóng
      ctx.fillStyle = '#0c4a6e';
      ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = '#0284c7';
      ctx.fillRect(0, 13, W, 24);
      ctx.fillStyle = '#fb923c';
      ctx.fillRect(24, 30, 14, 8);
      ctx.fillRect(38, 28, 5, 12);
      ctx.fillStyle = '#fff';
      ctx.fillRect(27, 32, 2, 2);
      ctx.fillStyle = '#bae6fd';
      ctx.fillRect(18, 24, 2, 2);
      ctx.fillRect(16, 18, 3, 3);
    } else if (t.includes('hậu tận thế') || t.includes('võ hiệp') || t.includes('trinh thám')) {
      // Hoàng hôn đỏ rực + bóng núi & mặt trăng máu
      ctx.fillStyle = '#450a0a';
      ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = '#ef4444';
      ctx.fillRect(18, 18, 28, 28);
      ctx.fillStyle = '#18181b';
      ctx.fillRect(0, 44, W, 40);
      ctx.fillRect(10, 32, 10, 14);
      ctx.fillRect(46, 28, 8, 18);
    } else {
      // Mặc định: Nền hình học Retro đa sắc theo seed
      const hues = ['#1e3a8a', '#312e81', '#064e3b', '#701a75', '#7c2d12'];
      ctx.fillStyle = hues[seed % hues.length];
      ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = 'rgba(255,255,255,0.14)';
      for (let i = 0; i < 6; i++) {
        ctx.fillRect(i * 12, 14 + ((seed + i * 5) % 28), 8, 24);
      }
      ctx.fillStyle = '#f4c639';
      ctx.fillRect(24, 24, 16, 16);
      ctx.fillStyle = '#111827';
      ctx.fillRect(28, 28, 8, 8);
    }
  }
}