// src/render/PlatformArtFactory.js (v3.3 — Bộ vẽ 36 hệ máy Isometric 2.5D Pixel Art chuẩn Kairosoft)
const OUTLINE = '#141622';

const PLATFORM_STYLES = {
  // === GĐ 1–2: RETRO CONSOLE & PC ===
  atari_2600:       { type: 'console_cart', top: '#27272a', left: '#18181b', right: '#09090b', trim: '#b45309', cart: '#ef4444', pad: '#18181b', btn: '#ef4444', padType: 'joystick' },
  apple_ii:         { type: 'pc_retro',     top: '#e7e5e4', left: '#d6d3d1', right: '#a8a29e', screen: '#14532d', code: '#4ade80', accent: '#22c55e' },
  commodore_64:     { type: 'pc_retro',     top: '#d6ccc2', left: '#b0a191', right: '#8c7a6b', screen: '#1e3a8a', code: '#93c5fd', accent: '#ef4444' },
  nes:              { type: 'console_cart', top: '#e2e8f0', left: '#cbd5e1', right: '#94a3b8', trim: '#334155', cart: '#ef4444', pad: '#e2e8f0', btn: '#dc2626', padType: 'rect' },
  sega_genesis:     { type: 'console_cart', top: '#27272a', left: '#18181b', right: '#09090b', trim: '#dc2626', cart: '#3b82f6', pad: '#1f2937', btn: '#facc15', padType: 'round' },
  game_boy:         { type: 'handheld_vert',top: '#e2e8f0', left: '#cbd5e1', right: '#94a3b8', screen: '#8bac0f', screenDark: '#306230', btn: '#be185d' },
  snes:             { type: 'console_cart', top: '#cbd5e1', left: '#94a3b8', right: '#64748b', trim: '#7c3aed', cart: '#a855f7', pad: '#cbd5e1', btn: '#7c3aed', padType: 'round' },

  // === GĐ 3: 3D & HANDHELD ===
  ps1:              { type: 'console_disc', top: '#cbd5e1', left: '#94a3b8', right: '#64748b', lid: '#e2e8f0', led: '#22c55e', pad: '#cbd5e1', btn: '#3b82f6' },
  sega_saturn:      { type: 'console_disc', top: '#334155', left: '#1e293b', right: '#0f172a', lid: '#475569', led: '#22c55e', pad: '#334155', btn: '#38bdf8' },
  virtual_boy:      { type: 'vr_headset',   top: '#dc2626', left: '#b91c1c', right: '#7f1d1d', visor: '#ef4444', glow: '#fca5a5', stand: true },
  pc_win95:         { type: 'pc_modern',    top: '#f1f5f9', left: '#cbd5e1', right: '#94a3b8', screen: '#0284c7', code: '#fef08a', led: '#22c55e' },
  n64:              { type: 'console_cart', top: '#334155', left: '#1e293b', right: '#0f172a', trim: '#2563eb', cart: '#facc15', pad: '#475569', btn: '#facc15', padType: 'round' },
  ps2:              { type: 'console_disc', top: '#1e293b', left: '#0f172a', right: '#020617', lid: '#334155', led: '#3b82f6', pad: '#1e293b', btn: '#3b82f6' },
  gba:              { type: 'handheld_wide',top: '#6366f1', left: '#4f46e5', right: '#3730a3', screen: '#38bdf8', screenDark: '#0369a1', btn: '#e2e8f0' },
  nintendo_ds:      { type: 'handheld_dual',top: '#e2e8f0', left: '#cbd5e1', right: '#94a3b8', screen: '#38bdf8', btn: '#64748b' },
  psp:              { type: 'handheld_wide',top: '#1e293b', left: '#0f172a', right: '#020617', screen: '#0ea5e9', screenDark: '#0c4a6e', btn: '#94a3b8' },
  xbox_360:         { type: 'console_tower',top: '#f8fafc', left: '#e2e8f0', right: '#cbd5e1', core: '#94a3b8', led: '#22c55e', pad: '#f8fafc', btn: '#22c55e' },

  // === GĐ 4: HD, MOBILE & DIGITAL ===
  ps3:              { type: 'console_disc', top: '#18181b', left: '#09090b', right: '#000000', lid: '#3f3f46', led: '#38bdf8', pad: '#18181b', btn: '#ef4444' },
  wii:              { type: 'console_tower',top: '#ffffff', left: '#e2e8f0', right: '#cbd5e1', core: '#38bdf8', led: '#06b6d4', pad: '#ffffff', btn: '#38bdf8' },
  ios_android:      { type: 'mobile',       top: '#334155', left: '#1e293b', right: '#0f172a', screen: '#0ea5e9', accent: '#f43f5e' },
  pc_steam:         { type: 'pc_modern',    top: '#1e293b', left: '#0f172a', right: '#020617', screen: '#1d4ed8', code: '#38bdf8', led: '#22d3ee', rgb: true },
  wii_u:            { type: 'handheld_wide',top: '#f8fafc', left: '#e2e8f0', right: '#cbd5e1', screen: '#0284c7', screenDark: '#0369a1', btn: '#38bdf8' },
  ps4:              { type: 'console_disc', top: '#1e293b', left: '#0f172a', right: '#020617', lid: '#334155', led: '#2563eb', pad: '#1e293b', btn: '#3b82f6' },
  xbox_one:         { type: 'console_disc', top: '#18181b', left: '#09090b', right: '#020617', lid: '#27272a', led: '#22c55e', pad: '#18181b', btn: '#22c55e' },

  // === GĐ 5–6: HYBRID, NEXT-GEN & VR/XR ===
  vr_gen1:          { type: 'vr_headset',   top: '#334155', left: '#1e293b', right: '#0f172a', visor: '#0ea5e9', glow: '#7dd3fc' },
  nintendo_switch:  { type: 'hybrid_switch',joyL: '#06b6d4', joyR: '#ef4444', body: '#1e293b', screen: '#2563eb' },
  meta_quest_2:     { type: 'vr_headset',   top: '#f8fafc', left: '#e2e8f0', right: '#cbd5e1', visor: '#1e293b', glow: '#38bdf8' },
  ps5:              { type: 'console_tower',top: '#ffffff', left: '#e2e8f0', right: '#cbd5e1', core: '#0f172a', led: '#3b82f6', pad: '#ffffff', btn: '#3b82f6' },
  xbox_series:      { type: 'console_tower',top: '#18181b', left: '#09090b', right: '#020617', core: '#22c55e', led: '#22c55e', pad: '#18181b', btn: '#22c55e' },
  steam_deck:       { type: 'handheld_wide',top: '#27272a', left: '#18181b', right: '#09090b', screen: '#0284c7', screenDark: '#0f172a', btn: '#38bdf8' },
  psvr2:            { type: 'vr_headset',   top: '#f8fafc', left: '#cbd5e1', right: '#94a3b8', visor: '#0f172a', glow: '#3b82f6' },
  meta_quest_3:     { type: 'vr_headset',   top: '#f8fafc', left: '#e2e8f0', right: '#cbd5e1', visor: '#334155', glow: '#22d3ee', mrPills: true },
  apple_vision_pro: { type: 'vr_headset',   top: '#e2e8f0', left: '#cbd5e1', right: '#94a3b8', visor: '#020617', glow: '#a855f7', skiGoggle: true },
  nintendo_switch_2:{ type: 'hybrid_switch',joyL: '#0284c7', joyR: '#f97316', body: '#0f172a', screen: '#38bdf8' },
  samsung_galaxy_xr:{ type: 'vr_headset',   top: '#94a3b8', left: '#64748b', right: '#475569', visor: '#0f172a', glow: '#38bdf8' },
  valve_steam_frame:{ type: 'vr_headset',   top: '#1e293b', left: '#0f172a', right: '#020617', visor: '#090d16', glow: '#f97316', mrPills: true }
};

export class PlatformArtFactory {
  constructor() {
    this.cache = new Map();
  }

  getPlatformArtDataURL(plat) {
    if (!plat) return '';
    const key = `${plat.id}|${plat.category}|${plat.is_vr ? 'vr' : 'std'}`;
    if (this.cache.has(key)) return this.cache.get(key);

    const W = 64;
    const H = 64;
    const c = document.createElement('canvas');
    c.width = W;
    c.height = H;
    const ctx = c.getContext('2d');
    ctx.imageSmoothingEnabled = false;

    this._drawBackdrop(ctx, W, H, plat.is_vr || plat.category === 'vr');

    const style = PLATFORM_STYLES[plat.id] || this._fallbackStyle(plat);
    switch (style.type) {
      case 'console_cart':  this._drawConsoleCart(ctx, style); break;
      case 'console_disc':  this._drawConsoleDisc(ctx, style); break;
      case 'console_tower': this._drawConsoleTower(ctx, style); break;
      case 'handheld_vert': this._drawHandheldVert(ctx, style); break;
      case 'handheld_wide': this._drawHandheldWide(ctx, style); break;
      case 'handheld_dual': this._drawHandheldDual(ctx, style); break;
      case 'hybrid_switch': this._drawHybridSwitch(ctx, style); break;
      case 'pc_retro':      this._drawPCRetro(ctx, style); break;
      case 'pc_modern':     this._drawPCModern(ctx, style); break;
      case 'mobile':        this._drawMobile(ctx, style); break;
      case 'vr_headset':    this._drawVRHeadset(ctx, style); break;
      default:              this._drawConsoleCart(ctx, style); break;
    }

    // Khung viền pixel tinh tế
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 1;
    ctx.strokeRect(0.5, 0.5, W - 1, H - 1);

    const url = c.toDataURL();
    this.cache.set(key, url);
    return url;
  }

  _fallbackStyle(plat) {
    if (plat.is_vr || plat.category === 'vr') return PLATFORM_STYLES.meta_quest_2;
    if (plat.category === 'handheld') return PLATFORM_STYLES.game_boy;
    if (plat.category === 'hybrid') return PLATFORM_STYLES.nintendo_switch;
    if (plat.category === 'pc') return PLATFORM_STYLES.pc_steam;
    if (plat.category === 'mobile') return PLATFORM_STYLES.ios_android;
    return PLATFORM_STYLES.nes;
  }

  _drawBackdrop(ctx, W, H, isVR) {
    // Nền xanh sáng nhẹ phong cách Kairosoft
    ctx.fillStyle = isVR ? '#1e1b4b' : '#dbeafe';
    ctx.fillRect(0, 0, W, H);
    // Sàn gạch nghiêng nhẹ phía dưới
    ctx.fillStyle = isVR ? '#312e81' : '#bfdbfe';
    ctx.fillRect(0, 42, W, 22);
    // Bóng đổ nền
    ctx.fillStyle = isVR ? 'rgba(0,0,0,0.45)' : 'rgba(30,58,138,0.18)';
    this._isoFlat(ctx, 32, 48, 22, 11);
  }

  // Vẽ hình thoi phẳng (mặt trên isometric)
  _isoFlat(ctx, cx, cy, rx, ry) {
    ctx.beginPath();
    ctx.moveTo(cx, cy - ry);
    ctx.lineTo(cx + rx, cy);
    ctx.lineTo(cx, cy + ry);
    ctx.lineTo(cx - rx, cy);
    ctx.closePath();
    ctx.fill();
  }

  // Vẽ khối hộp Isometric 2.5D có viền đen pixel 1px
  _isoBox(ctx, cx, cy, rx, ry, h, topCol, leftCol, rightCol) {
    // Mặt trên
    ctx.fillStyle = topCol;
    this._isoFlat(ctx, cx, cy - h, rx, ry);

    // Mặt trái
    ctx.fillStyle = leftCol;
    ctx.beginPath();
    ctx.moveTo(cx - rx, cy - h);
    ctx.lineTo(cx, cy + ry - h);
    ctx.lineTo(cx, cy + ry);
    ctx.lineTo(cx - rx, cy);
    ctx.closePath();
    ctx.fill();

    // Mặt phải
    ctx.fillStyle = rightCol;
    ctx.beginPath();
    ctx.moveTo(cx + rx, cy - h);
    ctx.lineTo(cx, cy + ry - h);
    ctx.lineTo(cx, cy + ry);
    ctx.lineTo(cx + rx, cy);
    ctx.closePath();
    ctx.fill();

    // Viền đen bao ngoài sắc nét
    ctx.strokeStyle = OUTLINE;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(cx, cy - ry - h);
    ctx.lineTo(cx + rx, cy - h);
    ctx.lineTo(cx + rx, cy);
    ctx.lineTo(cx, cy + ry);
    ctx.lineTo(cx - rx, cy);
    ctx.lineTo(cx - rx, cy - h);
    ctx.closePath();
    ctx.stroke();
  }

  // Dây tay cầm uốn lượn đặc trưng Kairosoft
  _drawCord(ctx, x1, y1, x2, y2) {
    ctx.strokeStyle = OUTLINE;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.bezierCurveTo(x1 - 6, y1 + 4, x2 + 6, y2 - 6, x2, y2);
    ctx.stroke();
  }

  // Tay cầm đặt trước máy
  _drawPad(ctx, x, y, bodyCol, btnCol, padType = 'rect') {
    if (padType === 'joystick') {
      this._isoBox(ctx, x, y, 8, 4, 3, bodyCol, '#0f172a', '#020617');
      ctx.fillStyle = OUTLINE;
      ctx.fillRect(x - 1, y - 10, 3, 7);
      ctx.fillStyle = btnCol;
      ctx.fillRect(x - 2, y - 12, 5, 4);
      ctx.fillRect(x + 3, y - 4, 2, 2);
      return;
    }
    this._isoBox(ctx, x, y, 10, 5, 3, bodyCol, '#64748b', '#475569');
    // Phím chữ thập D-pad
    ctx.fillStyle = OUTLINE;
    ctx.fillRect(x - 6, y - 4, 4, 1);
    ctx.fillRect(x - 5, y - 5, 2, 3);
    // Nút bấm màu
    ctx.fillStyle = btnCol;
    ctx.fillRect(x + 2, y - 4, 2, 2);
    ctx.fillRect(x + 5, y - 5, 2, 2);
  }

  // 1. Console cắm băng (Atari, NES, Genesis, SNES, N64)
  _drawConsoleCart(ctx, s) {
    this._isoBox(ctx, 36, 36, 18, 9, 8, s.top, s.left, s.right);
    // Dải trang trí mặt trên
    ctx.fillStyle = s.trim;
    this._isoFlat(ctx, 36, 28, 12, 3);
    // Băng game cắm nhô lên
    this._isoBox(ctx, 36, 25, 8, 3, 7, s.cart, s.cart, OUTLINE);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(33, 20, 6, 3);
    // Dây + tay cầm phía trước
    this._drawCord(ctx, 25, 39, 17, 46);
    this._drawPad(ctx, 18, 52, s.pad, s.btn, s.padType);
  }

  // 2. Console đĩa (PS1, Saturn, PS2, PS3, PS4, Xbox One)
  _drawConsoleDisc(ctx, s) {
    this._isoBox(ctx, 36, 37, 19, 10, 7, s.top, s.left, s.right);
    // Nắp khay đĩa tròn/vuông trên mặt
    ctx.fillStyle = s.lid;
    this._isoFlat(ctx, 36, 30, 9, 5);
    ctx.strokeStyle = OUTLINE;
    ctx.beginPath();
    ctx.moveTo(36, 25); ctx.lineTo(45, 30); ctx.lineTo(36, 35); ctx.lineTo(27, 30); ctx.closePath();
    ctx.stroke();
    // Đèn LED trạng thái
    ctx.fillStyle = s.led;
    ctx.fillRect(46, 36, 4, 2);
    // Dây + tay cầm
    this._drawCord(ctx, 24, 40, 17, 47);
    this._drawPad(ctx, 18, 53, s.pad, s.btn, 'round');
  }

  // 3. Console dáng tháp đứng (PS5, Xbox Series, Wii, Xbox 360)
  _drawConsoleTower(ctx, s) {
    this._isoBox(ctx, 39, 44, 10, 6, 26, s.top, s.left, s.right);
    // Lõi giữa / khe đĩa phát sáng
    ctx.fillStyle = s.core;
    ctx.fillRect(38, 18, 3, 24);
    ctx.fillStyle = s.led;
    ctx.fillRect(39, 20, 2, 16);
    // Tay cầm không dây đặt cạnh
    this._drawPad(ctx, 18, 50, s.pad, s.btn, 'round');
  }

  // 4. Máy cầm tay dáng đứng (Game Boy)
  _drawHandheldVert(ctx, s) {
    this._isoBox(ctx, 32, 46, 12, 5, 28, s.top, s.left, s.right);
    // Màn hình
    ctx.fillStyle = '#334155';
    ctx.fillRect(23, 21, 14, 12);
    ctx.fillStyle = s.screen;
    ctx.fillRect(25, 23, 10, 8);
    ctx.fillStyle = s.screenDark;
    ctx.fillRect(27, 25, 6, 4);
    // Phím D-pad & nút bấm
    ctx.fillStyle = OUTLINE;
    ctx.fillRect(24, 38, 5, 2);
    ctx.fillRect(25, 37, 2, 5);
    ctx.fillStyle = s.btn;
    ctx.fillRect(33, 37, 3, 3);
    ctx.fillRect(36, 39, 3, 3);
  }

  // 5. Máy cầm tay dáng ngang (GBA, PSP, Wii U, Steam Deck)
  _drawHandheldWide(ctx, s) {
    this._isoBox(ctx, 32, 42, 22, 8, 12, s.top, s.left, s.right);
    // Màn hình rộng
    ctx.fillStyle = OUTLINE;
    ctx.fillRect(20, 26, 24, 13);
    ctx.fillStyle = s.screen;
    ctx.fillRect(22, 28, 20, 9);
    ctx.fillStyle = s.screenDark;
    ctx.fillRect(24, 30, 8, 5);
    // Nút 2 bên
    ctx.fillStyle = OUTLINE;
    ctx.fillRect(14, 31, 4, 2);
    ctx.fillRect(15, 30, 2, 4);
    ctx.fillStyle = s.btn;
    ctx.fillRect(46, 30, 2, 2);
    ctx.fillRect(48, 32, 2, 2);
  }

  // 6. Máy cầm tay gập 2 màn hình (Nintendo DS)
  _drawHandheldDual(ctx, s) {
    // Đế dưới
    this._isoBox(ctx, 32, 46, 16, 8, 5, s.top, s.left, s.right);
    ctx.fillStyle = s.screen;
    this._isoFlat(ctx, 32, 41, 9, 4);
    // Màn hình trên mở nghiêng
    this._isoBox(ctx, 32, 34, 15, 4, 13, s.top, s.left, s.right);
    ctx.fillStyle = OUTLINE;
    ctx.fillRect(22, 20, 18, 11);
    ctx.fillStyle = s.screen;
    ctx.fillRect(24, 22, 14, 7);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(26, 23, 4, 2);
  }

  // 7. Máy lai Hybrid (Nintendo Switch / Switch 2)
  _drawHybridSwitch(ctx, s) {
    // Thân máy chính
    this._isoBox(ctx, 32, 42, 16, 6, 14, s.body, '#0f172a', '#020617');
    // Joy-Con trái & phải
    ctx.fillStyle = s.joyL;
    ctx.fillRect(10, 24, 7, 17);
    ctx.strokeStyle = OUTLINE;
    ctx.strokeRect(10.5, 24.5, 6, 16);
    ctx.fillStyle = s.joyR;
    ctx.fillRect(47, 24, 7, 17);
    ctx.strokeRect(47.5, 24.5, 6, 16);
    // Màn hình sáng
    ctx.fillStyle = s.screen;
    ctx.fillRect(19, 26, 26, 13);
    ctx.fillStyle = '#fef08a';
    ctx.fillRect(23, 30, 8, 4);
    // Cần analog 2 bên
    ctx.fillStyle = OUTLINE;
    ctx.fillRect(12, 28, 3, 3);
    ctx.fillRect(49, 34, 3, 3);
  }

  // 8. PC Cổ điển (Apple II, Commodore 64)
  _drawPCRetro(ctx, s) {
    // Màn hình CRT phía sau
    this._isoBox(ctx, 38, 30, 12, 7, 14, s.top, s.left, s.right);
    ctx.fillStyle = s.screen;
    ctx.fillRect(29, 17, 14, 10);
    ctx.fillStyle = s.code;
    ctx.fillRect(31, 19, 8, 2);
    ctx.fillRect(31, 23, 10, 2);
    // Bàn phím liền thân máy phía trước
    this._isoBox(ctx, 28, 47, 16, 8, 5, s.top, s.left, s.right);
    ctx.fillStyle = '#475569';
    this._isoFlat(ctx, 28, 42, 11, 5);
    ctx.fillStyle = s.accent;
    ctx.fillRect(39, 44, 3, 2);
  }

  // 9. PC Hiện đại (Win95, PC Steam)
  _drawPCModern(ctx, s) {
    // Thùng máy đứng bên phải
    this._isoBox(ctx, 48, 44, 8, 6, 22, s.top, s.left, s.right);
    ctx.fillStyle = s.led;
    ctx.fillRect(43, 28, 3, 10);
    if (s.rgb) {
      ctx.fillStyle = '#f43f5e';
      ctx.fillRect(43, 33, 3, 5);
    }
    // Màn hình bên trái
    this._isoBox(ctx, 24, 35, 13, 4, 15, s.top, s.left, s.right);
    ctx.fillStyle = s.screen;
    ctx.fillRect(14, 20, 18, 12);
    ctx.fillStyle = s.code;
    ctx.fillRect(16, 22, 10, 2);
    ctx.fillRect(16, 26, 13, 2);
    // Bàn phím phía trước
    this._isoBox(ctx, 24, 51, 13, 5, 2, s.top, s.left, s.right);
  }

  // 10. Di động (iOS & Android)
  _drawMobile(ctx, s) {
    this._isoBox(ctx, 32, 48, 12, 5, 30, s.top, s.left, s.right);
    ctx.fillStyle = s.screen;
    ctx.fillRect(23, 19, 16, 24);
    // Các icon game nhỏ trên màn hình
    ctx.fillStyle = '#facc15'; ctx.fillRect(25, 22, 4, 4);
    ctx.fillStyle = s.accent;  ctx.fillRect(31, 22, 4, 4);
    ctx.fillStyle = '#4ade80'; ctx.fillRect(25, 29, 4, 4);
    ctx.fillStyle = '#a855f7'; ctx.fillRect(31, 29, 4, 4);
  }

  // 11. Kính VR / XR
  _drawVRHeadset(ctx, s) {
    if (s.stand) {
      // Chân đế Virtual Boy
      ctx.strokeStyle = OUTLINE;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(32, 38); ctx.lineTo(22, 52);
      ctx.moveTo(32, 38); ctx.lineTo(42, 52);
      ctx.stroke();
    }
    // Dây đeo vòng ra sau
    ctx.strokeStyle = '#475569';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.ellipse(34, 30, 20, 10, -0.15, 0, Math.PI * 2);
    ctx.stroke();
    // Khối kính chính
    this._isoBox(ctx, 30, 39, 16, 8, 12, s.top, s.left, s.right);
    // Mặt kính trước
    ctx.fillStyle = s.visor;
    ctx.fillRect(17, 27, 22, 10);
    ctx.strokeStyle = OUTLINE;
    ctx.strokeRect(17.5, 27.5, 21, 9);
    // Ánh sáng phản quang / mắt MR
    ctx.fillStyle = s.glow;
    if (s.mrPills) {
      ctx.fillRect(20, 30, 3, 5);
      ctx.fillRect(27, 30, 3, 5);
      ctx.fillRect(34, 30, 3, 5);
    } else {
      ctx.fillRect(20, 29, 6, 3);
      ctx.fillRect(30, 29, 6, 3);
    }
  }
}