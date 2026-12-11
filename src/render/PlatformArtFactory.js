// src/render/PlatformArtFactory.js (v4.0 — 36 Hệ máy Isometric 32-bit Pixel Art thuần pixel không mờ răng cưa, chuẩn phong cách hình mẫu Kairosoft)
const O = '#1b1926';

const PLATFORM_STYLES = {
  // === GĐ 1–2: RETRO CONSOLE & PC ===
  atari_2600:       { type: 'console_cart', top: '#2b2b36', left: '#1a1a24', right: '#0e0e14', trim: '#b45309', cart: '#ef4444', pad: '#27272a', btn: '#ef4444', padType: 'joystick' },
  apple_ii:         { type: 'pc_retro',     top: '#efeae0', left: '#d4cdc0', right: '#a8a092', screen: '#14532d', code: '#4ade80', accent: '#22c55e' },
  commodore_64:     { type: 'pc_retro',     top: '#d8cfc4', left: '#b5a695', right: '#8c7d6d', screen: '#1e3a8a', code: '#93c5fd', accent: '#ef4444' },
  nes:              { type: 'console_cart', top: '#f1f5f9', left: '#cbd5e1', right: '#94a3b8', trim: '#b91c1c', cart: '#ef4444', pad: '#f1f5f9', btn: '#dc2626', padType: 'rect' },
  sega_genesis:     { type: 'console_cart', top: '#2d3142', left: '#1d202d', right: '#11131c', trim: '#dc2626', cart: '#3b82f6', pad: '#232736', btn: '#facc15', padType: 'round' },
  game_boy:         { type: 'handheld_vert',top: '#ecece6', left: '#cfd1c8', right: '#9fa399', screen: '#9bbc0f', screenDark: '#306230', btn: '#be185d' },
  snes:             { type: 'console_cart', top: '#e2e8f0', left: '#cbd5e1', right: '#94a3b8', trim: '#7c3aed', cart: '#f97316', pad: '#e2e8f0', btn: '#7c3aed', padType: 'round' },

  // === GĐ 3: 3D & HANDHELD ===
  ps1:              { type: 'console_disc', top: '#dbe2ea', left: '#b0bcc9', right: '#8391a1', lid: '#edf2f7', led: '#22c55e', pad: '#dbe2ea', btn: '#3b82f6' },
  sega_saturn:      { type: 'console_disc', top: '#3b4252', left: '#272c38', right: '#181c24', lid: '#4c566a', led: '#22c55e', pad: '#3b4252', btn: '#38bdf8' },
  virtual_boy:      { type: 'vr_headset',   top: '#dc2626', left: '#b91c1c', right: '#7f1d1d', visor: '#ef4444', glow: '#fca5a5', stand: true },
  pc_win95:         { type: 'pc_modern',    top: '#f1f0e8', left: '#d4d2c7', right: '#a3a196', screen: '#0284c7', code: '#fef08a', led: '#22c55e' },
  n64:              { type: 'console_cart', top: '#384152', left: '#262c38', right: '#161a24', trim: '#2563eb', cart: '#facc15', pad: '#475569', btn: '#facc15', padType: 'round' },
  ps2:              { type: 'console_disc', top: '#252a38', left: '#171b26', right: '#0d1018', lid: '#374151', led: '#3b82f6', pad: '#252a38', btn: '#3b82f6' },
  gba:              { type: 'handheld_wide',top: '#6366f1', left: '#4f46e5', right: '#3730a3', screen: '#38bdf8', screenDark: '#0369a1', btn: '#e2e8f0' },
  nintendo_ds:      { type: 'handheld_dual',top: '#f472b6', left: '#db2777', right: '#9d174d', screen: '#7dd3fc', btn: '#fce7f3' },
  psp:              { type: 'handheld_wide',top: '#334155', left: '#1e293b', right: '#0f172a', screen: '#38bdf8', screenDark: '#0369a1', btn: '#cbd5e1' },
  xbox_360:         { type: 'console_tower',top: '#f8fafc', left: '#e2e8f0', right: '#cbd5e1', core: '#94a3b8', led: '#22c55e', pad: '#f8fafc', btn: '#22c55e' },

  // === GĐ 4: HD, MOBILE & DIGITAL ===
  ps3:              { type: 'console_disc', top: '#27272a', left: '#18181b', right: '#09090b', lid: '#3f3f46', led: '#38bdf8', pad: '#27272a', btn: '#ef4444' },
  wii:              { type: 'console_tower',top: '#ffffff', left: '#e2e8f0', right: '#cbd5e1', core: '#38bdf8', led: '#06b6d4', pad: '#ffffff', btn: '#38bdf8' },
  ios_android:      { type: 'mobile',       top: '#334155', left: '#1e293b', right: '#0f172a', screen: '#38bdf8', accent: '#f43f5e' },
  pc_steam:         { type: 'pc_modern',    top: '#273042', left: '#1a2130', right: '#0f1420', screen: '#1d4ed8', code: '#38bdf8', led: '#22d3ee', rgb: true },
  wii_u:            { type: 'handheld_wide',top: '#f8fafc', left: '#e2e8f0', right: '#cbd5e1', screen: '#38bdf8', screenDark: '#0284c7', btn: '#0284c7' },
  ps4:              { type: 'console_disc', top: '#242b3d', left: '#171c29', right: '#0c101a', lid: '#334155', led: '#2563eb', pad: '#242b3d', btn: '#3b82f6' },
  xbox_one:         { type: 'console_disc', top: '#24272c', left: '#171a1e', right: '#0c0e11', lid: '#333840', led: '#22c55e', pad: '#24272c', btn: '#22c55e' },

  // === GĐ 5–6: HYBRID, NEXT-GEN & VR/XR ===
  vr_gen1:          { type: 'vr_headset',   top: '#334155', left: '#1e293b', right: '#0f172a', visor: '#0ea5e9', glow: '#7dd3fc' },
  nintendo_switch:  { type: 'hybrid_switch',joyL: '#06b6d4', joyR: '#ef4444', body: '#1e293b', screen: '#38bdf8' },
  meta_quest_2:     { type: 'vr_headset',   top: '#f8fafc', left: '#e2e8f0', right: '#cbd5e1', visor: '#1e293b', glow: '#38bdf8' },
  ps5:              { type: 'console_tower',top: '#ffffff', left: '#e2e8f0', right: '#cbd5e1', core: '#0f172a', led: '#3b82f6', pad: '#ffffff', btn: '#3b82f6' },
  xbox_series:      { type: 'console_tower',top: '#24272c', left: '#171a1e', right: '#0c0e11', core: '#22c55e', led: '#22c55e', pad: '#24272c', btn: '#22c55e' },
  steam_deck:       { type: 'handheld_wide',top: '#2e3340', left: '#1e222b', right: '#11141b', screen: '#0ea5e9', screenDark: '#0c4a6e', btn: '#38bdf8' },
  psvr2:            { type: 'vr_headset',   top: '#f8fafc', left: '#cbd5e1', right: '#94a3b8', visor: '#0f172a', glow: '#3b82f6' },
  meta_quest_3:     { type: 'vr_headset',   top: '#f8fafc', left: '#e2e8f0', right: '#cbd5e1', visor: '#334155', glow: '#22d3ee', mrPills: true },
  apple_vision_pro: { type: 'vr_headset',   top: '#e2e8f0', left: '#cbd5e1', right: '#94a3b8', visor: '#020617', glow: '#a855f7', skiGoggle: true },
  nintendo_switch_2:{ type: 'hybrid_switch',joyL: '#0284c7', joyR: '#f97316', body: '#0f172a', screen: '#38bdf8' },
  samsung_galaxy_xr:{ type: 'vr_headset',   top: '#94a3b8', left: '#64748b', right: '#475569', visor: '#0f172a', glow: '#38bdf8' },
  valve_steam_frame:{ type: 'vr_headset',   top: '#273042', left: '#1a2130', right: '#0f1420', visor: '#090d16', glow: '#f97316', mrPills: true }
};

export class PlatformArtFactory {
  constructor() {
    this.cache = new Map();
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

  _pxLine(ctx, x0, y0, x1, y1, color) {
    ctx.fillStyle = color;
    x0 = Math.round(x0); y0 = Math.round(y0);
    x1 = Math.round(x1); y1 = Math.round(y1);
    const dx = Math.abs(x1 - x0), dy = Math.abs(y1 - y0);
    const sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1;
    let err = dx - dy;
    while (true) {
      ctx.fillRect(x0, y0, 1, 1);
      if (x0 === x1 && y0 === y1) break;
      const e2 = 2 * err;
      if (e2 > -dy) { err -= dy; x0 += sx; }
      if (e2 < dx) { err += dx; y0 += sy; }
    }
  }

  _pxDiamond(ctx, cx, cy, rx, ry, fill) {
    ctx.fillStyle = fill;
    for (let dy = -ry; dy <= ry; dy++) {
      const span = Math.floor(rx * (1 - Math.abs(dy) / (ry + 0.48)));
      if (span >= 0) ctx.fillRect(cx - span, cy + dy, span * 2 + 1, 1);
    }
  }

  // Khối hộp isometric 32-bit thuần pixel 1px (có viền mực, specular highlight & bóng chân khối)
  _pxIsoBox(ctx, cx, cy, rx, ry, h, topC, leftC, rightC) {
    const hi = this._shade(topC, 0.45);
    const seam = this._shade(leftC, -0.25);
    for (let dx = -rx; dx <= rx; dx++) {
      const e = Math.round(ry * (1 - Math.abs(dx) / rx));
      const x = cx + dx;
      const yTop = cy - h - e;
      const yBot = cy - h + e;
      ctx.fillStyle = O;
      ctx.fillRect(x, yTop - 1, 1, (yBot - yTop) + h + 3);
      if (Math.abs(dx) === rx) continue;
      ctx.fillStyle = topC;
      ctx.fillRect(x, yTop, 1, yBot - yTop + 1);
      ctx.fillStyle = hi;
      ctx.fillRect(x, yTop, 1, 1);
      if (h > 0) {
        const sc = dx < 0 ? leftC : (dx === 0 ? seam : rightC);
        ctx.fillStyle = sc;
        ctx.fillRect(x, yBot + 1, 1, h);
        if (h > 2) {
          ctx.fillStyle = this._shade(sc, -0.2);
          ctx.fillRect(x, yBot + h, 1, 1);
        }
      }
    }
  }

  // Dây tay cầm uốn lượn thuần pixel (kiểu dây console trong hình mẫu Kairosoft!)
  _drawPixelCord(ctx, x1, y1, x2, y2) {
    const midX = Math.round((x1 + x2) / 2) - 4;
    const midY = Math.round((y1 + y2) / 2) + 2;
    this._pxLine(ctx, x1, y1, midX, midY - 2, O);
    this._pxLine(ctx, midX, midY - 2, midX + 3, midY + 2, O);
    this._pxLine(ctx, midX + 3, midY + 2, x2, y2, O);
  }

  getPlatformArtDataURL(plat) {
    if (!plat) return '';
    const key = `v40|${plat.id}|${plat.category}|${plat.is_vr ? 'vr' : 'std'}`;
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

    // Khung viền pixel 32-bit chuẩn
    this._r(ctx, 0, 0, W, 2, O);
    this._r(ctx, 0, H - 2, W, 2, O);
    this._r(ctx, 0, 0, 2, H, O);
    this._r(ctx, W - 2, 0, 2, H, O);
    this._r(ctx, 2, 2, W - 4, 1, 'rgba(255,255,255,0.55)');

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
    // Nền xanh trời Kairosoft + caro nhẹ
    const c1 = isVR ? '#1e1b4b' : '#dbeafe';
    const c2 = isVR ? '#27235e' : '#cbe4fd';
    for (let y = 0; y < H; y += 8) {
      for (let x = 0; x < W; x += 8) {
        this._r(ctx, x, y, 8, 8, ((x / 8 + y / 8) % 2 === 0) ? c1 : c2);
      }
    }
    this._r(ctx, 0, 44, W, 20, isVR ? '#312e81' : '#93c5fd');
    this._pxDiamond(ctx, 32, 48, 22, 10, isVR ? 'rgba(0,0,0,0.45)' : 'rgba(30,58,138,0.18)');
  }

  _drawPad(ctx, x, y, bodyCol, btnCol, padType = 'rect') {
    if (padType === 'joystick') {
      this._pxIsoBox(ctx, x, y, 8, 4, 4, bodyCol, '#18181b', '#09090b');
      this._r(ctx, x - 1, y - 11, 3, 7, O);
      this._r(ctx, x, y - 10, 1, 6, '#94a3b8');
      this._r(ctx, x - 2, y - 14, 5, 5, O);
      this._r(ctx, x - 1, y - 13, 3, 3, btnCol);
      this._r(ctx, x - 1, y - 13, 1, 1, '#ffffff');
      this._r(ctx, x + 3, y - 5, 2, 2, '#facc15');
      return;
    }
    this._pxIsoBox(ctx, x, y, 11, 5, 3, bodyCol, this._shade(bodyCol, -0.25), this._shade(bodyCol, -0.4));
    // D-pad
    this._r(ctx, x - 7, y - 4, 5, 1, O);
    this._r(ctx, x - 5, y - 6, 1, 5, O);
    // Nút màu ABXY kiểu SNES/Famicom
    this._r(ctx, x + 2, y - 4, 2, 2, btnCol);
    this._r(ctx, x + 5, y - 6, 2, 2, '#facc15');
    this._r(ctx, x + 5, y - 3, 2, 2, '#22c55e');
  }

  _drawConsoleCart(ctx, s) {
    this._pxIsoBox(ctx, 36, 36, 18, 9, 8, s.top, s.left, s.right);
    // Dải trang trí + khe tản nhiệt pixel
    this._pxDiamond(ctx, 36, 28, 12, 4, s.trim);
    for (let i = 0; i < 4; i++) {
      this._r(ctx, 25 + i * 2, 28 - i, 1, 2, O);
    }
    // Băng game cắm nhô lên có nhãn trắng
    this._pxIsoBox(ctx, 36, 24, 8, 3, 7, s.cart, this._shade(s.cart, -0.2), this._shade(s.cart, -0.4));
    this._r(ctx, 33, 19, 6, 3, '#ffffff');
    this._r(ctx, 34, 20, 4, 1, s.trim);
    // Nút Power & Reset
    this._r(ctx, 44, 34, 3, 2, '#22c55e');
    this._r(ctx, 48, 32, 2, 2, '#ef4444');
    // Dây + tay cầm
    this._drawPixelCord(ctx, 24, 38, 17, 46);
    this._drawPad(ctx, 18, 52, s.pad, s.btn, s.padType);
  }

  _drawConsoleDisc(ctx, s) {
    this._pxIsoBox(ctx, 36, 37, 19, 10, 7, s.top, s.left, s.right);
    // Nắp khay đĩa + đường rãnh pixel
    this._pxDiamond(ctx, 36, 30, 10, 5, O);
    this._pxDiamond(ctx, 36, 30, 9, 4, s.lid);
    this._pxDiamond(ctx, 36, 30, 3, 1, this._shade(s.lid, -0.25));
    // Đèn LED + nút mở khay
    this._r(ctx, 46, 36, 4, 2, s.led);
    this._r(ctx, 24, 34, 3, 2, '#94a3b8');
    // Dây + tay cầm
    this._drawPixelCord(ctx, 24, 40, 17, 47);
    this._drawPad(ctx, 18, 53, s.pad, s.btn, 'round');
  }

  _drawConsoleTower(ctx, s) {
    this._pxIsoBox(ctx, 40, 45, 11, 6, 27, s.top, s.left, s.right);
    // Lõi giữa phát sáng 32-bit
    this._r(ctx, 38, 18, 5, 25, O);
    this._r(ctx, 39, 19, 3, 23, s.core);
    this._r(ctx, 40, 21, 2, 16, s.led);
    this._r(ctx, 40, 22, 1, 6, '#ffffff');
    // Tay cầm không dây
    this._drawPad(ctx, 18, 51, s.pad, s.btn, 'round');
  }

  _drawHandheldVert(ctx, s) {
    this._pxIsoBox(ctx, 32, 47, 13, 5, 30, s.top, s.left, s.right);
    // Viền màn hình xám + màn LCD xanh lá chuẩn Game Boy trong ảnh mẫu!
    this._r(ctx, 21, 18, 18, 15, O);
    this._r(ctx, 22, 19, 16, 13, '#475569');
    this._r(ctx, 24, 21, 12, 9, s.screen);
    this._r(ctx, 26, 23, 6, 4, s.screenDark);
    this._r(ctx, 25, 22, 2, 1, '#d9f99d');
    this._r(ctx, 23, 23, 1, 1, '#ef4444'); // LED pin đỏ
    // D-pad & nút đỏ tím
    this._r(ctx, 23, 37, 5, 2, O);
    this._r(ctx, 25, 35, 2, 6, O);
    this._r(ctx, 33, 37, 3, 3, O);
    this._r(ctx, 34, 38, 2, 2, s.btn);
    this._r(ctx, 37, 35, 3, 3, O);
    this._r(ctx, 38, 36, 2, 2, s.btn);
  }

  _drawHandheldWide(ctx, s) {
    this._pxIsoBox(ctx, 32, 42, 22, 8, 13, s.top, s.left, s.right);
    this._r(ctx, 19, 24, 26, 15, O);
    this._r(ctx, 20, 25, 24, 13, '#1e293b');
    this._r(ctx, 22, 27, 20, 9, s.screen);
    this._r(ctx, 24, 29, 9, 5, s.screenDark);
    this._r(ctx, 23, 28, 4, 1, '#ffffff');
    // D-pad & nút bấm
    this._r(ctx, 13, 30, 5, 2, O);
    this._r(ctx, 15, 28, 2, 6, O);
    this._r(ctx, 46, 29, 3, 3, s.btn);
    this._r(ctx, 49, 32, 3, 3, '#facc15');
  }

  _drawHandheldDual(ctx, s) {
    this._pxIsoBox(ctx, 32, 47, 16, 8, 5, s.top, s.left, s.right);
    this._pxDiamond(ctx, 32, 42, 9, 4, s.screen);
    this._pxIsoBox(ctx, 32, 34, 15, 4, 14, s.top, s.left, s.right);
    this._r(ctx, 21, 18, 20, 12, O);
    this._r(ctx, 22, 19, 18, 10, '#1e293b');
    this._r(ctx, 24, 21, 14, 6, s.screen);
    this._r(ctx, 25, 22, 5, 2, '#ffffff');
  }

  _drawHybridSwitch(ctx, s) {
    this._pxIsoBox(ctx, 32, 42, 16, 6, 15, s.body, '#0f172a', '#020617');
    // Joy-Con trái & phải 32-bit
    this._r(ctx, 9, 23, 9, 19, O);
    this._r(ctx, 10, 24, 7, 17, s.joyL);
    this._r(ctx, 10, 24, 2, 16, this._shade(s.joyL, 0.35));
    this._r(ctx, 46, 23, 9, 19, O);
    this._r(ctx, 47, 24, 7, 17, s.joyR);
    this._r(ctx, 47, 24, 2, 16, this._shade(s.joyR, 0.35));
    // Màn hình sáng
    this._r(ctx, 19, 25, 26, 15, O);
    this._r(ctx, 20, 26, 24, 13, s.screen);
    this._r(ctx, 22, 28, 8, 2, '#ffffff');
    this._r(ctx, 24, 31, 10, 5, '#fef08a');
    // Analog sticks
    this._r(ctx, 12, 27, 3, 3, O);
    this._r(ctx, 49, 34, 3, 3, O);
  }

  _drawPCRetro(ctx, s) {
    this._pxIsoBox(ctx, 38, 30, 13, 7, 15, s.top, s.left, s.right);
    this._r(ctx, 28, 16, 16, 12, O);
    this._r(ctx, 29, 17, 14, 10, s.screen);
    this._r(ctx, 31, 19, 8, 2, s.code);
    this._r(ctx, 31, 23, 10, 2, s.code);
    this._pxIsoBox(ctx, 28, 48, 17, 8, 6, s.top, s.left, s.right);
    this._pxDiamond(ctx, 28, 42, 12, 5, '#475569');
    this._r(ctx, 39, 44, 4, 2, s.accent);
  }

  _drawPCModern(ctx, s) {
    this._pxIsoBox(ctx, 48, 45, 9, 6, 23, s.top, s.left, s.right);
    this._r(ctx, 42, 27, 4, 13, O);
    this._r(ctx, 43, 28, 2, 11, s.led);
    if (s.rgb) {
      this._r(ctx, 43, 33, 2, 6, '#f43f5e');
    }
    this._pxIsoBox(ctx, 24, 36, 14, 4, 16, s.top, s.left, s.right);
    this._r(ctx, 13, 19, 20, 14, O);
    this._r(ctx, 14, 20, 18, 12, s.screen);
    this._r(ctx, 16, 22, 10, 2, s.code);
    this._r(ctx, 16, 26, 13, 2, '#ffffff');
    this._pxIsoBox(ctx, 24, 52, 14, 5, 2, s.top, s.left, s.right);
  }

  _drawMobile(ctx, s) {
    this._pxIsoBox(ctx, 32, 49, 13, 5, 31, s.top, s.left, s.right);
    this._r(ctx, 22, 18, 18, 26, O);
    this._r(ctx, 23, 19, 16, 24, s.screen);
    this._r(ctx, 25, 22, 5, 5, '#facc15');
    this._r(ctx, 32, 22, 5, 5, s.accent);
    this._r(ctx, 25, 29, 5, 5, '#4ade80');
    this._r(ctx, 32, 29, 5, 5, '#a855f7');
    this._r(ctx, 28, 38, 6, 2, '#ffffff');
  }

  _drawVRHeadset(ctx, s) {
    if (s.stand) {
      this._pxLine(ctx, 32, 39, 21, 53, O);
      this._pxLine(ctx, 33, 39, 22, 53, '#64748b');
      this._pxLine(ctx, 32, 39, 43, 53, O);
      this._pxLine(ctx, 31, 39, 42, 53, '#64748b');
    }
    // Dây đeo vòng pixel
    this._r(ctx, 14, 26, 36, 4, O);
    this._r(ctx, 15, 27, 34, 2, '#64748b');
    // Khối kính chính 32-bit
    this._pxIsoBox(ctx, 30, 39, 16, 8, 13, s.top, s.left, s.right);
    this._r(ctx, 16, 26, 24, 12, O);
    this._r(ctx, 17, 27, 22, 10, s.visor);
    // Ánh sáng phản chiếu
    if (s.mrPills) {
      this._r(ctx, 20, 30, 3, 5, s.glow);
      this._r(ctx, 27, 30, 3, 5, s.glow);
      this._r(ctx, 34, 30, 3, 5, s.glow);
    } else {
      this._r(ctx, 19, 29, 7, 3, s.glow);
      this._r(ctx, 29, 29, 7, 3, s.glow);
      this._r(ctx, 20, 29, 3, 1, '#ffffff');
    }
  }
}