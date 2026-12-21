// src/graphics/EnvironmentRenderer.js — Môi trường đa lớp Parallax, ánh sáng môi trường, văn phòng Isometric 32-bit
import {
  BUF_W,
  BUF_H,
  OUTLINE,
  ISO_GRID,
  isoToBuf,
  pxLine,
  pxIsoTile,
  pxWallQuad
} from './constants.js';

// Ánh sáng theo mùa (Tháng 1-3: Xuân, 4-6: Hạ, 7-9: Thu, 10-12: Đông)
const SEASON_TINTS = [
  { name: 'spring', sunCol: '#fef08a', glowCol: 'rgba(254, 240, 138, 0.20)', beamCol: 'rgba(255, 251, 214, 0.11)', hillFar: '#60a5fa', hillMid: '#3b82f6', cityFar: '#1e3a8a', cityNear: '#1e293b' },
  { name: 'summer', sunCol: '#fde047', glowCol: 'rgba(253, 224, 71, 0.24)',  beamCol: 'rgba(254, 249, 195, 0.14)', hillFar: '#38bdf8', hillMid: '#0284c7', cityFar: '#1d4ed8', cityNear: '#1e3a5f' },
  { name: 'autumn', sunCol: '#fb923c', glowCol: 'rgba(251, 146, 60, 0.24)',  beamCol: 'rgba(254, 215, 170, 0.14)', hillFar: '#818cf8', hillMid: '#6366f1', cityFar: '#312e81', cityNear: '#1e1b4b' },
  { name: 'winter', sunCol: '#e0f2fe', glowCol: 'rgba(186, 230, 253, 0.22)', beamCol: 'rgba(224, 242, 254, 0.12)', hillFar: '#93c5fd', hillMid: '#64748b', cityFar: '#334155', cityNear: '#1e293b' }
];

// Dữ liệu skyline thành phố pixel (lặp vô hạn theo parallax)
const CITY_FAR_BUILDINGS = [
  { x: 0, w: 22, h: 36 }, { x: 24, w: 16, h: 52 }, { x: 42, w: 28, h: 40 },
  { x: 72, w: 18, h: 64 }, { x: 92, w: 24, h: 46 }, { x: 120, w: 20, h: 58 },
  { x: 144, w: 30, h: 38 }, { x: 178, w: 18, h: 68 }, { x: 200, w: 26, h: 48 },
  { x: 230, w: 20, h: 54 }, { x: 254, w: 28, h: 42 }, { x: 286, w: 16, h: 62 },
  { x: 306, w: 24, h: 44 }, { x: 334, w: 22, h: 56 }, { x: 360, w: 30, h: 38 },
  { x: 394, w: 18, h: 66 }, { x: 416, w: 26, h: 50 }, { x: 446, w: 24, h: 44 }
];

const CITY_NEAR_BUILDINGS = [
  { x: 8, w: 24, h: 28, antenna: true }, { x: 40, w: 32, h: 36, antenna: false },
  { x: 82, w: 22, h: 44, antenna: true }, { x: 116, w: 28, h: 32, antenna: false },
  { x: 158, w: 34, h: 40, antenna: true }, { x: 204, w: 24, h: 30, antenna: false },
  { x: 244, w: 30, h: 46, antenna: true }, { x: 290, w: 26, h: 34, antenna: false },
  { x: 330, w: 32, h: 42, antenna: true }, { x: 376, w: 24, h: 28, antenna: false },
  { x: 414, w: 34, h: 38, antenna: true }, { x: 454, w: 22, h: 32, antenna: false }
];

export class EnvironmentRenderer {
  constructor(furnitureFactory) {
    this.furniture = furnitureFactory;
    this.roomCache = new Map();

    // Đa lớp mây parallax (xa -> gần)
    this.farClouds = [
      { x: 40, y: 18, w: 36, speed: 1.6 },
      { x: 210, y: 14, w: 44, speed: 1.3 },
      { x: 370, y: 22, w: 32, speed: 1.8 }
    ];
    this.nearClouds = [
      { x: 24, y: 10, w: 48, speed: 5.5 },
      { x: 190, y: 7, w: 60, speed: 4.0 },
      { x: 355, y: 15, w: 44, speed: 6.4 }
    ];

    // Đàn chim pixel bay ngang trời
    this.birds = [
      { x: 60, y: 34, speed: 14, phase: 0 },
      { x: 72, y: 38, speed: 14, phase: 1.4 },
      { x: 310, y: 26, speed: 11, phase: 2.8 }
    ];

    // Hạt bụi ánh nắng lơ lửng trong văn phòng
    this.dustMotes = Array.from({ length: 14 }, (_, i) => ({
      x: 90 + ((i * 29) % 300),
      y: 75 + ((i * 23) % 130),
      vx: 2.5 + (i % 3) * 1.2,
      vy: -1.5 - (i % 2) * 1.0,
      phase: i * 0.9
    }));

    this.parallaxFarX = 0;
    this.parallaxNearX = 0;
  }

  _getSeasonTint(month = 1) {
    const idx = Math.floor(((Math.max(1, Number(month) || 1) - 1) % 12) / 3);
    return SEASON_TINTS[idx] || SEASON_TINTS[0];
  }

  // Nền trời đa lớp Parallax 32-bit (Bầu trời dithering -> Mặt trời -> Núi xa -> Thành phố 2 lớp -> Chim & Mây)
  drawSky(ctx, theme, dt, time = 0, st = null) {
    const month = st?.clock?.month || 1;
    const officeLevel = st?.studio?.officeLevel || 1;
    const eraIdx = st?.clock?.eraIndex || 0;
    const season = this._getSeasonTint(month);

    // 1. Dải trời phân tầng 32-bit + dither kẻ caro
    const bands = [
      { y: 0, h: 42, col: theme.skyTop },
      { y: 42, h: 60, col: theme.skyMid },
      { y: 102, h: 168, col: theme.skyBot }
    ];
    for (const b of bands) {
      ctx.fillStyle = b.col;
      ctx.fillRect(0, b.y, BUF_W, b.h);
    }

    // Dither giữa các tầng trời (pattern 4px sắc nét)
    ctx.fillStyle = theme.skyMid;
    for (let x = 0; x < BUF_W; x += 2) {
      ctx.fillRect(x, 40, 1, 1);
      ctx.fillRect(x + 1, 41, 1, 1);
    }
    ctx.fillStyle = theme.skyBot;
    for (let x = 0; x < BUF_W; x += 2) {
      ctx.fillRect(x, 100, 1, 1);
      ctx.fillRect(x + 1, 101, 1, 1);
    }

    // 2. Mặt trời pixel với hào quang đa lớp
    const sunX = 54;
    const sunY = 26;
    const pulse = Math.round(Math.sin(time * 2.2) * 1);
    ctx.fillStyle = season.glowCol;
    ctx.fillRect(sunX - 16 - pulse, sunY - 16 - pulse, 32 + pulse * 2, 32 + pulse * 2);
    ctx.fillRect(sunX - 11, sunY - 11, 22, 22);
    ctx.fillStyle = season.sunCol;
    ctx.fillRect(sunX - 7, sunY - 7, 14, 14);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(sunX - 5, sunY - 5, 8, 8);
    ctx.fillRect(sunX - 6, sunY - 2, 12, 4);

    // 3. Lớp Mây Xa (tốc độ chậm, mờ nhẹ tạo chiều sâu)
    for (const cl of this.farClouds) {
      cl.x += cl.speed * dt;
      if (cl.x > BUF_W + 20) cl.x = -cl.w - 14;
      const cx = Math.round(cl.x);
      const cy = Math.round(cl.y);
      ctx.fillStyle = 'rgba(224, 242, 254, 0.55)';
      ctx.fillRect(cx, cy + 3, cl.w, 4);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.72)';
      ctx.fillRect(cx + 4, cy + 1, cl.w - 10, 4);
    }

    // 4. Lớp Núi Xa (Parallax siêu chậm)
    this.parallaxFarX = (this.parallaxFarX + 1.2 * dt) % BUF_W;
    this.parallaxNearX = (this.parallaxNearX + 2.8 * dt) % BUF_W;

    const horizonY = 176;
    ctx.fillStyle = season.hillFar;
    for (let x = 0; x < BUF_W; x += 2) {
      const wx = x + this.parallaxFarX * 0.4;
      const h = Math.round(22 + Math.sin(wx * 0.018) * 14 + Math.cos(wx * 0.041) * 7);
      ctx.fillRect(x, horizonY - h, 2, h + 96);
    }

    // 5. Lớp Skyline Thành Phố Xa (phát triển dần theo kỷ nguyên & cấp văn phòng)
    const skylineBoost = Math.min(24, officeLevel * 4 + eraIdx * 2);
    for (const b of CITY_FAR_BUILDINGS) {
      const bx = Math.round((b.x - this.parallaxFarX + BUF_W * 2) % (BUF_W + 30)) - 30;
      const bh = b.h + skylineBoost;
      const by = horizonY + 18 - bh;
      ctx.fillStyle = season.cityFar;
      ctx.fillRect(bx, by, b.w, bh + 80);
      // Cạnh sáng viền mái
      ctx.fillStyle = 'rgba(147, 197, 253, 0.35)';
      ctx.fillRect(bx, by, b.w, 1);
      ctx.fillRect(bx, by, 1, bh);
    }

    // 6. Lớp Skyline Thành Phố Gần (có cửa sổ sáng pixel & ăng-ten)
    for (let i = 0; i < CITY_NEAR_BUILDINGS.length; i++) {
      const b = CITY_NEAR_BUILDINGS[i];
      const bx = Math.round((b.x - this.parallaxNearX + BUF_W * 2) % (BUF_W + 36)) - 36;
      const bh = b.h + Math.round(skylineBoost * 0.7);
      const by = horizonY + 34 - bh;
      ctx.fillStyle = season.cityNear;
      ctx.fillRect(bx, by, b.w, bh + 70);
      ctx.fillStyle = 'rgba(96, 165, 250, 0.25)';
      ctx.fillRect(bx, by, b.w, 1);

      if (b.antenna && (officeLevel >= 2 || eraIdx >= 2)) {
        ctx.fillStyle = season.cityNear;
        ctx.fillRect(bx + Math.floor(b.w / 2), by - 7, 1, 7);
        // Đèn chớp đỏ trên đỉnh ăng-ten
        if (Math.floor(time * 2.5 + i) % 2 === 0) {
          ctx.fillStyle = '#f87171';
          ctx.fillRect(bx + Math.floor(b.w / 2), by - 8, 1, 1);
        }
      }

      // Ô cửa sổ pixel sáng li ti
      ctx.fillStyle = 'rgba(254, 240, 138, 0.48)';
      for (let wy = by + 4; wy < horizonY + 26; wy += 6) {
        for (let wx = bx + 3; wx < bx + b.w - 3; wx += 5) {
          if ((wx + wy + i) % 3 !== 0) {
            ctx.fillRect(wx, wy, 2, 2);
          }
        }
      }
    }

    // 7. Đàn chim pixel nhỏ vỗ cánh
    ctx.fillStyle = '#1e3a8a';
    for (const bird of this.birds) {
      bird.x += bird.speed * dt;
      if (bird.x > BUF_W + 16) bird.x = -16;
      const bx = Math.round(bird.x);
      const by = Math.round(bird.y + Math.sin(time * 3 + bird.phase) * 2);
      const flap = Math.floor(time * 6 + bird.phase) % 2 === 0;
      if (flap) {
        ctx.fillRect(bx - 2, by - 1, 2, 1);
        ctx.fillRect(bx, by, 1, 1);
        ctx.fillRect(bx + 1, by - 1, 2, 1);
      } else {
        ctx.fillRect(bx - 2, by + 1, 2, 1);
        ctx.fillRect(bx, by, 1, 1);
        ctx.fillRect(bx + 1, by + 1, 2, 1);
      }
    }

    // 8. Lớp Mây Gần 3 tông bồng bềnh (tốc độ nhanh hơn)
    for (const cl of this.nearClouds) {
      cl.x += cl.speed * dt;
      if (cl.x > BUF_W + 24) cl.x = -cl.w - 16;
      const cx = Math.round(cl.x);
      const cy = Math.round(cl.y);
      ctx.fillStyle = 'rgba(186, 230, 253, 0.92)';
      ctx.fillRect(cx + 2, cy + 8, cl.w - 4, 4);
      ctx.fillStyle = '#e0f2fe';
      ctx.fillRect(cx, cy + 4, cl.w, 6);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(cx + 5, cy + 1, cl.w - 12, 6);
      ctx.fillRect(cx + 12, cy - 2, Math.max(8, cl.w - 26), 5);
    }
  }

  // Luồng sáng cửa sổ & hạt bụi ánh nắng phủ lên phòng văn phòng (Ambient Lighting)
  drawAmbientLighting(ctx, dt, time, st) {
    const season = this._getSeasonTint(st?.clock?.month || 1);
    const pTop = isoToBuf(0, 0);
    const pLeft = isoToBuf(0, ISO_GRID.rows);

    // 1. Tia nắng chéo từ cửa sổ tường trái rọi xuống sàn
    ctx.save();
    ctx.fillStyle = season.beamCol;
    const winCount = (st?.studio?.officeLevel || 1) === 1 ? 2 : 3;
    for (let i = 0; i < winCount; i++) {
      const t = 0.22 + i * 0.27;
      const wx = Math.round(pLeft.x + (pTop.x - pLeft.x) * t);
      const wy = Math.round(pLeft.y + (pTop.y - pLeft.y) * t);
      for (let step = 0; step < 34; step += 2) {
        const sx = wx + step;
        const sy = wy - 14 + Math.round(step * 0.55);
        const w = 18 - Math.floor(step * 0.2);
        if (w > 2) ctx.fillRect(sx, sy, w, 2);
      }
    }

    // 2. Kim đồng hồ chuyển động sống động trên tường trái
    const clkX = pTop.x - 24;
    const clkY = pTop.y - 25;
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(clkX - 2, clkY - 2, 5, 5);
    const tick = Math.floor(time * 2) % 4;
    ctx.fillStyle = OUTLINE;
    ctx.fillRect(clkX, clkY - 2, 1, 2);
    if (tick === 0) ctx.fillRect(clkX, clkY, 2, 1);
    else if (tick === 1) ctx.fillRect(clkX, clkY, 1, 2);
    else if (tick === 2) ctx.fillRect(clkX - 2, clkY, 2, 1);
    else ctx.fillRect(clkX, clkY - 2, 1, 2);
    ctx.fillStyle = '#ef4444';
    ctx.fillRect(clkX, clkY, 1, 1);

    // 3. Hạt bụi ánh nắng lơ lửng dịu mắt
    for (const m of this.dustMotes) {
      m.x += m.vx * dt;
      m.y += (m.vy + Math.sin(time * 1.8 + m.phase) * 1.4) * dt;
      if (m.x > 395) m.x = 85;
      if (m.y < 65) m.y = 205;
      const alpha = 0.25 + 0.35 * (0.5 + 0.5 * Math.sin(time * 2.5 + m.phase));
      ctx.fillStyle = `rgba(255, 253, 224, ${alpha.toFixed(2)})`;
      ctx.fillRect(Math.round(m.x), Math.round(m.y), 1, 1);
    }
    ctx.restore();
  }

  // Cache phòng văn phòng Isometric 32-bit
  getRoomBackdrop(officeLevel, theme) {
    const key = `room5_${officeLevel}`;
    if (this.roomCache.has(key)) return this.roomCache.get(key);

    const c = document.createElement('canvas');
    c.width = BUF_W;
    c.height = BUF_H;
    const ctx = c.getContext('2d');
    ctx.imageSmoothingEnabled = false;

    const wallH = 48;
    const pTop = isoToBuf(0, 0);
    const pLeft = isoToBuf(0, ISO_GRID.rows);
    const pRight = isoToBuf(ISO_GRID.cols, 0);
    const pBot = isoToBuf(ISO_GRID.cols, ISO_GRID.rows);

    // Bóng đổ nổi khối của toàn bộ sàn văn phòng lên bầu trời
    const slabH = 10;
    pxWallQuad(ctx, pLeft.x + 2, pLeft.y + slabH + 5, pBot.x + 2, pBot.y + slabH + 5, 4, 0, 'rgba(15, 23, 42, 0.24)');
    pxWallQuad(ctx, pBot.x + 2, pBot.y + slabH + 5, pRight.x + 2, pRight.y + slabH + 5, 4, 0, 'rgba(15, 23, 42, 0.24)');

    // 1. Tường trái & tường phải (thuần pixel 2:1, có chân tường + lam tường xanh)
    pxWallQuad(ctx, pLeft.x, pLeft.y, pTop.x, pTop.y, wallH, 0, theme.wallL);
    pxWallQuad(ctx, pLeft.x, pLeft.y, pTop.x, pTop.y, 16, 0, theme.wainscotL);
    pxWallQuad(ctx, pLeft.x, pLeft.y, pTop.x, pTop.y, 3, 0, '#94a3b8');

    pxWallQuad(ctx, pTop.x, pTop.y, pRight.x, pRight.y, wallH, 0, theme.wallR);
    pxWallQuad(ctx, pTop.x, pTop.y, pRight.x, pRight.y, 16, 0, theme.wainscotR);
    pxWallQuad(ctx, pTop.x, pTop.y, pRight.x, pRight.y, 3, 0, '#64748b');

    // Gờ đỉnh tường trắng dày 3px
    pxWallQuad(ctx, pLeft.x, pLeft.y, pTop.x, pTop.y, wallH + 3, wallH, '#ffffff');
    pxWallQuad(ctx, pTop.x, pTop.y, pRight.x, pRight.y, wallH + 3, wallH, '#e2e8f0');

    // Cửa sổ kính sáng với khung nhôm & ánh sáng chéo pixel
    const winCount = officeLevel === 1 ? 2 : 3;
    for (let i = 0; i < winCount; i++) {
      const t1 = 0.14 + i * 0.27;
      const t2 = t1 + 0.17;
      this._drawPixelWindow(ctx, pLeft, pTop, t1, t2, wallH - 7, 15, true);
      this._drawPixelWindow(ctx, pTop, pRight, t1, t2, wallH - 7, 15, false);
    }

    // Đồng hồ tròn màu xanh lá trên tường trái
    const clkX = pTop.x - 24;
    const clkY = pTop.y - 25;
    ctx.fillStyle = OUTLINE;
    ctx.fillRect(clkX - 5, clkY - 5, 11, 11);
    ctx.fillStyle = '#22c55e';
    ctx.fillRect(clkX - 4, clkY - 4, 9, 9);
    ctx.fillStyle = '#86efac';
    ctx.fillRect(clkX - 4, clkY - 4, 4, 2);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(clkX - 3, clkY - 3, 7, 7);

    // Poster game pixel treo trên tường phải gần góc
    pxWallQuad(ctx, pTop.x + 10, pTop.y + 5, pTop.x + 26, pTop.y + 13, 36, 20, OUTLINE);
    pxWallQuad(ctx, pTop.x + 11, pTop.y + 5, pTop.x + 25, pTop.y + 12, 35, 21, '#38bdf8');
    pxWallQuad(ctx, pTop.x + 13, pTop.y + 6, pTop.x + 23, pTop.y + 11, 32, 26, '#facc15');
    pxWallQuad(ctx, pTop.x + 15, pTop.y + 7, pTop.x + 21, pTop.y + 10, 25, 22, '#ef4444');

    // Đường viền tường mực 1px sắc nét
    pxLine(ctx, pLeft.x, pLeft.y - wallH - 3, pTop.x, pTop.y - wallH - 3, OUTLINE);
    pxLine(ctx, pTop.x, pTop.y - wallH - 3, pRight.x, pRight.y - wallH - 3, OUTLINE);
    pxLine(ctx, pLeft.x, pLeft.y - wallH - 3, pLeft.x, pLeft.y, OUTLINE);
    pxLine(ctx, pRight.x, pRight.y - wallH - 3, pRight.x, pRight.y, OUTLINE);
    pxLine(ctx, pTop.x, pTop.y - wallH, pTop.x, pTop.y, '#94a3b8');

    // 2. Sàn kẻ ô Isometric 32-bit (Khu thảm xanh mint + Khu họp xanh dương + Sảnh lát gỗ sồi)
    const hw = ISO_GRID.tileW / 2;
    const hh = ISO_GRID.tileH / 2;

    for (let r = 0; r < ISO_GRID.rows; r++) {
      for (let col = 0; col < ISO_GRID.cols; col++) {
        const p = isoToBuf(col, r);
        const cx = p.x;
        const cy = p.y + hh;

        const isMeetZone = (col <= 2 && r <= 2);
        const isWoodZone = (col <= 1 && r >= 6);

        if (isWoodZone) {
          pxIsoTile(ctx, cx, cy, hw, hh, (r + col) % 2 === 0 ? theme.woodA : theme.woodB);
          pxLine(ctx, cx - hw + 4, cy - 2, cx + 2, cy - hh + 2, theme.woodHi);
          pxLine(ctx, cx - 2, cy + hh - 2, cx + hw - 4, cy + 2, '#73451d');
        } else if (isMeetZone) {
          pxIsoTile(ctx, cx, cy, hw, hh, (r + col) % 2 === 0 ? theme.meetA : theme.meetB);
        } else {
          pxIsoTile(ctx, cx, cy, hw, hh, (r + col) % 2 === 0 ? theme.tileA : theme.tileB);
        }

        // Bóng đổ góc chân tường (Ambient Occlusion 32-bit)
        if (r === 0) {
          pxLine(ctx, cx, cy - hh, cx + hw, cy, 'rgba(30, 58, 138, 0.16)');
          pxLine(ctx, cx, cy - hh + 1, cx + hw - 2, cy, 'rgba(30, 58, 138, 0.09)');
        }
        if (col === 0) {
          pxLine(ctx, cx - hw, cy, cx, cy - hh, 'rgba(30, 58, 138, 0.18)');
          pxLine(ctx, cx - hw + 2, cy, cx, cy - hh + 1, 'rgba(30, 58, 138, 0.10)');
        }
      }
    }

    // Đường phân cách khu họp xanh & khu gỗ với thảm xanh chính
    const m1 = isoToBuf(3, 0);
    const m2 = isoToBuf(3, 3);
    const m3 = isoToBuf(0, 3);
    pxLine(ctx, m1.x, m1.y, m2.x, m2.y, '#7dd3fc');
    pxLine(ctx, m2.x, m2.y, m3.x, m3.y, '#7dd3fc');

    const w1 = isoToBuf(0, 6);
    const w2 = isoToBuf(2, 6);
    const w3 = isoToBuf(2, 10);
    pxLine(ctx, w1.x, w1.y, w2.x, w2.y, '#6b3e18');
    pxLine(ctx, w2.x, w2.y, w3.x, w3.y, '#6b3e18');

    // 3. Viền đế sàn 3D dày 10px sắc nét
    pxWallQuad(ctx, pLeft.x, pLeft.y + slabH, pBot.x, pBot.y + slabH, slabH, 0, theme.slabL);
    pxWallQuad(ctx, pBot.x, pBot.y + slabH, pRight.x, pRight.y + slabH, slabH, 0, theme.slabR);
    pxLine(ctx, pLeft.x, pLeft.y + 1, pBot.x, pBot.y + 1, '#cbd5e1');
    pxLine(ctx, pBot.x, pBot.y + 1, pRight.x, pRight.y + 1, '#94a3b8');
    pxLine(ctx, pLeft.x, pLeft.y, pBot.x, pBot.y, OUTLINE);
    pxLine(ctx, pBot.x, pBot.y, pRight.x, pRight.y, OUTLINE);
    pxLine(ctx, pLeft.x, pLeft.y + slabH, pBot.x, pBot.y + slabH, OUTLINE);
    pxLine(ctx, pBot.x, pBot.y + slabH, pRight.x, pRight.y + slabH, OUTLINE);
    pxLine(ctx, pLeft.x, pLeft.y, pLeft.x, pLeft.y + slabH, OUTLINE);
    pxLine(ctx, pRight.x, pRight.y, pRight.x, pRight.y + slabH, OUTLINE);
    pxLine(ctx, pBot.x, pBot.y, pBot.x, pBot.y + slabH, OUTLINE);
    pxLine(ctx, pLeft.x, pLeft.y, pTop.x, pTop.y, OUTLINE);
    pxLine(ctx, pTop.x, pTop.y, pRight.x, pRight.y, OUTLINE);

    this.roomCache.set(key, c);
    return c;
  }

  _drawPixelWindow(ctx, pA, pB, t1, t2, topOff, botOff, isLeftWall) {
    const x1 = Math.round(pA.x + (pB.x - pA.x) * t1);
    const y1 = Math.round(pA.y + (pB.y - pA.y) * t1);
    const x2 = Math.round(pA.x + (pB.x - pA.x) * t2);
    const y2 = Math.round(pA.y + (pB.y - pA.y) * t2);

    pxWallQuad(ctx, x1, y1, x2, y2, topOff + 1, botOff - 1, '#475569');
    const ix1 = x1 + (x2 > x1 ? 1 : -1);
    const ix2 = x2 - (x2 > x1 ? 1 : -1);
    pxWallQuad(ctx, ix1, y1, ix2, y2, topOff, botOff, '#bae6fd');
    pxWallQuad(ctx, ix1, y1, ix2, y2, topOff, Math.round((topOff + botOff) * 0.52), '#7dd3fc');

    const gx1 = Math.round(x1 + (x2 - x1) * 0.28);
    const gy1 = Math.round(y1 + (y2 - y1) * 0.28);
    const gx2 = Math.round(x1 + (x2 - x1) * 0.44);
    const gy2 = Math.round(y1 + (y2 - y1) * 0.44);
    pxWallQuad(ctx, gx1, gy1, gx2, gy2, topOff - 2, botOff + 2, 'rgba(255,255,255,0.68)');

    const mx = Math.round((x1 + x2) * 0.5);
    const my = Math.round((y1 + y2) * 0.5);
    ctx.fillStyle = '#64748b';
    ctx.fillRect(mx, my - topOff, 1, topOff - botOff);

    pxLine(ctx, x1, y1 - botOff + 1, x2, y2 - botOff + 1, isLeftWall ? '#ffffff' : '#e2e8f0');
  }

  enqueueDecor(queue, st, officeLevel) {
    queue.push({ kind: 'decor', depth: 1.0, gx: 0.75, gy: 1.35, sprite: this.furniture.getWhiteboardSprite(), ax: 22, ay: 34, shadowRx: 14, shadowRy: 6 });
    queue.push({ kind: 'decor', depth: 2.3, gx: 0.65, gy: 3.4, sprite: this.furniture.getPlantSprite(), ax: 13, ay: 29, shadowRx: 9, shadowRy: 4 });
    queue.push({ kind: 'decor', depth: 4.5, gx: 4.3, gy: 0.65, sprite: this.furniture.getTrophyCabinetSprite(st.studio.gotyTrophies || 0), ax: 23, ay: 28, shadowRx: 15, shadowRy: 6, glow: (st.studio.gotyTrophies || 0) > 0 });
    queue.push({ kind: 'decor', depth: 7.4, gx: 6.9, gy: 0.65, sprite: this.furniture.getBookshelfSprite(), ax: 20, ay: 35, shadowRx: 14, shadowRy: 6 });
    queue.push({ kind: 'decor', depth: 9.8, gx: 1.1, gy: 8.6, sprite: this.furniture.getReceptionDeskSprite(), ax: 24, ay: 29, shadowRx: 17, shadowRy: 7 });
    queue.push({ kind: 'decor', depth: 11.4, gx: 8.9, gy: 8.5, sprite: this.furniture.getBoxesSprite(), ax: 18, ay: 24, shadowRx: 12, shadowRy: 5 });

    if (officeLevel >= 2) {
      queue.push({ kind: 'decor', depth: 6.0, gx: 0.7, gy: 5.4, sprite: this.furniture.getVendingSprite(), ax: 16, ay: 36, shadowRx: 12, shadowRy: 5 });
      queue.push({ kind: 'decor', depth: 9.9, gx: 9.3, gy: 0.85, sprite: this.furniture.getPlantSprite(), ax: 13, ay: 29, shadowRx: 9, shadowRy: 4 });
      queue.push({ kind: 'decor', depth: 11.8, gx: 9.6, gy: 2.8, sprite: this.furniture.getBookshelfSprite(), ax: 20, ay: 35, shadowRx: 14, shadowRy: 6 });
    }

    if (officeLevel >= 3) {
      queue.push({ kind: 'decor', depth: 15.6, gx: 9.4, gy: 5.9, sprite: this.furniture.getMeetingSetSprite(), ax: 33, ay: 30, shadowRx: 22, shadowRy: 9 });
    }
  }

  // Vẽ vật thể trang trí kèm đổ bóng pixel & viền sáng cúp vàng
  drawDecorItem(ctx, item, time) {
    const pos = isoToBuf(item.gx, item.gy);
    if (item.shadowRx && item.shadowRy) {
      pxIsoTile(ctx, pos.x, pos.y + 1, item.shadowRx, item.shadowRy, 'rgba(20, 22, 36, 0.18)');
    }
    if (item.glow) {
      const pulse = 0.18 + 0.12 * Math.sin(time * 4.5);
      pxIsoTile(ctx, pos.x, pos.y - 6, 16, 8, `rgba(250, 204, 21, ${pulse.toFixed(2)})`);
    }
    ctx.drawImage(item.sprite, Math.round(pos.x - item.ax), Math.round(pos.y - item.ay));
  }
}
