// src/render/OfficeCanvas.js (v4.0 — Đồ họa 32-bit Isometric Pixel Art sắc nét tỷ lệ 2x chuẩn 480x270 -> 960x540 + Biển tên Công ty siêu rõ nét)
import { StaffSpriteFactory } from './StaffSpriteFactory.js';
import { PixelFurnitureFactory } from './PixelFurnitureFactory.js';

export const DESKS_PER_FLOOR = 15;

// Tỷ lệ nguyên chuẩn 2x lên 960x540 -> mỗi pixel là khối 2x2 sắc nét tuyệt đối, không vỡ mixel!
const BUF_W = 480;
const BUF_H = 270;
const SCALE = 2;
const OUTLINE = '#1b1926';

const DEPT_COLORS = {
  engineering: { trim: '#2563eb', chair: '#2563eb', rug: 'rgba(37, 99, 235, 0.16)', label: 'Lập trình' },
  art:         { trim: '#db2777', chair: '#db2777', rug: 'rgba(219, 39, 119, 0.16)', label: 'Đồ họa' },
  design:      { trim: '#ea580c', chair: '#ea580c', rug: 'rgba(234, 88, 12, 0.18)', label: 'Thiết kế' },
  audio:       { trim: '#7c3aed', chair: '#7c3aed', rug: 'rgba(124, 58, 237, 0.16)', label: 'Âm thanh' },
  qa:          { trim: '#16a34a', chair: '#16a34a', rug: 'rgba(22, 163, 74, 0.16)', label: 'Kiểm thử' }
};

// Bảng màu 32-bit Kairosoft tươi sáng lấy cảm hứng trực tiếp từ hình mẫu Game Dev Story
const FLOOR_THEMES = {
  1: {
    tileA: '#e0f4d8', tileB: '#c8e8be', tileSeam: '#b0d8a8',
    meetA: '#dcf2ff', meetB: '#c3e5fb',
    woodA: '#b57b45', woodB: '#9e6734', woodHi: '#ca915a',
    wallL: '#eef6ff', wallR: '#d8e6f5', wainscotL: '#c2dcf5', wainscotR: '#adcbe8',
    slabL: '#6e849e', slabR: '#4c5f78',
    skyTop: '#2563eb', skyMid: '#60a5fa', skyBot: '#c7ecff'
  },
  2: {
    tileA: '#d9f5cf', tileB: '#bceab2', tileSeam: '#a5db9b',
    meetA: '#d6f0ff', meetB: '#bde2fc',
    woodA: '#ab703b', woodB: '#945d2d', woodHi: '#c4874f',
    wallL: '#f2f8ff', wallR: '#dce8f6', wainscotL: '#bfe0f7', wainscotR: '#a7cce8',
    slabL: '#647d99', slabR: '#445870',
    skyTop: '#1d4ed8', skyMid: '#38bdf8', skyBot: '#bae6fd'
  },
  3: {
    tileA: '#def7d6', tileB: '#c2edb8', tileSeam: '#a7d99e',
    meetA: '#fef3c7', meetB: '#fde68a',
    woodA: '#a86b35', woodB: '#8f5727', woodHi: '#c2844c',
    wallL: '#fffdf5', wallR: '#f3ecd8', wainscotL: '#d9e8f5', wainscotR: '#bfd4e6',
    slabL: '#78716c', slabR: '#57534e',
    skyTop: '#0284c7', skyMid: '#38bdf8', skyBot: '#e0f2fe'
  },
  4: {
    tileA: '#d8f4e2', tileB: '#bcead0', tileSeam: '#9ddbb8',
    meetA: '#e0e7ff', meetB: '#c7d2fe',
    woodA: '#9e693c', woodB: '#87562e', woodHi: '#b98252',
    wallL: '#f4f9ff', wallR: '#dde9f8', wainscotL: '#93c5fd', wainscotR: '#60a5fa',
    slabL: '#475569', slabR: '#334155',
    skyTop: '#1e40af', skyMid: '#3b82f6', skyBot: '#93c5fd'
  }
};

const SPEECH_WORK = ['Tuyệt vời!', 'Đột phá!', 'Cháy quá!', 'Code mượt!', 'Sạch Bug!', 'Ý tưởng hay!'];
const SPEECH_TIRED = ['Buồn ngủ...', 'Cần cà phê!', 'Mỏi tay quá'];
const SPEECH_STRESSED = ['Căng não quá sếp ơi!', 'Ước gì được đi biển...', 'Làm liên tục mệt quá!', 'Cho team đi xả stress đi sếp!'];

// Tọa độ lưới (gx, gy) trên sàn 11x10 cho 15 bàn / tầng (5 cụm × 3 bàn ấm cúng chuẩn Kairosoft)
const CLUSTER_DESK_COORDS = [
  // Hàng trên: 3 cụm (Lập trình, Đồ họa, Thiết kế)
  { gx: 2.2, gy: 1.9 }, { gx: 2.2, gy: 3.2 }, { gx: 2.2, gy: 4.5 }, // Lập trình (0-2)
  { gx: 4.8, gy: 1.9 }, { gx: 4.8, gy: 3.2 }, { gx: 4.8, gy: 4.5 }, // Đồ họa (3-5)
  { gx: 7.4, gy: 1.9 }, { gx: 7.4, gy: 3.2 }, { gx: 7.4, gy: 4.5 }, // Thiết kế (6-8)

  // Hàng dưới: 2 cụm (Âm thanh, Kiểm thử QA)
  { gx: 3.2, gy: 6.4 }, { gx: 3.2, gy: 7.7 }, { gx: 3.2, gy: 9.0 }, // Âm thanh (9-11)
  { gx: 6.6, gy: 6.4 }, { gx: 6.6, gy: 7.7 }, { gx: 6.6, gy: 9.0 }  // Kiểm thử QA (12-14)
];

// Tọa độ 5 bàn cho Gara (Cấp 1) — tụm ấm cúng giữa phòng
const GARAGE_DESK_COORDS = [
  { gx: 3.3, gy: 2.8 }, { gx: 3.3, gy: 4.4 }, { gx: 3.3, gy: 6.0 },
  { gx: 6.3, gy: 3.4 }, { gx: 6.3, gy: 5.2 }
];

export class OfficeCanvas {
  constructor(canvasEl, store, bus, data) {
    this.canvas = canvasEl;
    this.ctx = canvasEl.getContext('2d');
    this.store = store;
    this.bus = bus;
    this.data = data;

    // Pixel Buffer 480x270 (tỷ lệ nguyên đúng 2x lên 960x540 -> siêu sắc nét)
    this.buf = document.createElement('canvas');
    this.buf.width = BUF_W;
    this.buf.height = BUF_H;
    this.bctx = this.buf.getContext('2d');
    this.bctx.imageSmoothingEnabled = false;

    this.sprites = new StaffSpriteFactory();
    this.furniture = new PixelFurnitureFactory();
    this.roomCache = new Map();

    this.currentFloor = 1;
    this.time = 0;
    this._pendingDt = null;

    // Lưới Isometric 2:1 chuẩn pixel art (36x18)
    this.tileW = 36;
    this.tileH = 18;
    this.gridCols = 11;
    this.gridRows = 10;
    this.ox = 232;
    this.oy = 58;

    this.staffHitboxes = [];
    this.floaters = [];
    this.bubbles = new Map();

    // Hiệu ứng ăn mừng
    this.celebrationTimer = 0;
    this.celebrationBanner = '';
    this.celebrationNextBurst = 0;
    this.particles = [];

    this.clouds = [
      { x: 24, y: 12, w: 46, speed: 5 },
      { x: 185, y: 8, w: 58, speed: 3.5 },
      { x: 350, y: 16, w: 42, speed: 6 }
    ];

    this._bindEvents();
  }

  getUnlockedFloors(officeLevel = 1) {
    if (officeLevel >= 4) return 4;
    if (officeLevel === 3) return 2;
    return 1;
  }

  setFloor(floorNum) {
    const lvl = this.store.getState().studio.officeLevel || 1;
    const maxFl = this.getUnlockedFloors(lvl);
    const next = Math.max(1, Math.min(maxFl, Number(floorNum) || 1));
    if (next !== this.currentFloor) {
      this.currentFloor = next;
      this.bus.emit('FLOOR_CHANGED', next);
    }
  }

  _clientToBuf(e) {
    const rect = this.canvas.getBoundingClientRect();
    return {
      mx: ((e.clientX - rect.left) / rect.width) * BUF_W,
      my: ((e.clientY - rect.top) / rect.height) * BUF_H
    };
  }

  _bindEvents() {
    this.canvas.addEventListener('click', (e) => {
      const { mx, my } = this._clientToBuf(e);
      for (let i = this.staffHitboxes.length - 1; i >= 0; i--) {
        const hb = this.staffHitboxes[i];
        if (mx >= hb.x && mx <= hb.x + hb.w && my >= hb.y && my <= hb.y + hb.h) {
          this.bus.emit('STAFF_CLICKED', hb.empId);
          return;
        }
      }
    });

    this.canvas.addEventListener('mousemove', (e) => {
      const { mx, my } = this._clientToBuf(e);
      const hit = this.staffHitboxes.some(hb => mx >= hb.x && mx <= hb.x + hb.w && my >= hb.y && my <= hb.y + hb.h);
      this.canvas.style.cursor = hit ? 'pointer' : 'default';
    });

    this.bus.on('POINTS_GENERATED', (payload) => {
      this._spawnPointFloaters(payload);
    });

    this.bus.on('CELEBRATE_OFFICE', ({ title = '🎉 CHÚC MỪNG!', intensity = 1 } = {}) => {
      this.triggerCelebration(title, intensity);
    });
  }

  _isoToBuf(gx, gy) {
    return {
      x: Math.round(this.ox + (gx - gy) * (this.tileW * 0.5)),
      y: Math.round(this.oy + (gx + gy) * (this.tileH * 0.5))
    };
  }

  _getDeskCoord(slot, officeLevel) {
    const localIdx = slot % DESKS_PER_FLOOR;
    if (officeLevel <= 1) {
      return GARAGE_DESK_COORDS[localIdx % GARAGE_DESK_COORDS.length];
    }
    return CLUSTER_DESK_COORDS[localIdx % CLUSTER_DESK_COORDS.length];
  }

  // Đường thẳng Bresenham 1px sắc nét (không dùng stroke anti-alias)
  _pxLine(ctx, x0, y0, x1, y1, color) {
    ctx.fillStyle = color;
    x0 = Math.round(x0); y0 = Math.round(y0);
    x1 = Math.round(x1); y1 = Math.round(y1);
    const dx = Math.abs(x1 - x0);
    const dy = Math.abs(y1 - y0);
    const sx = x0 < x1 ? 1 : -1;
    const sy = y0 < y1 ? 1 : -1;
    let err = dx - dy;
    while (true) {
      ctx.fillRect(x0, y0, 1, 1);
      if (x0 === x1 && y0 === y1) break;
      const e2 = 2 * err;
      if (e2 > -dy) { err -= dy; x0 += sx; }
      if (e2 < dx) { err += dx; y0 += sy; }
    }
  }

  // Vẽ ô thoi isometric 2:1 chuẩn pixel
  _pxIsoTile(ctx, cx, cy, rx, ry, fill) {
    ctx.fillStyle = fill;
    for (let dy = -ry; dy <= ry; dy++) {
      const span = Math.floor(rx * (1 - Math.abs(dy) / (ry + 0.48)));
      if (span >= 0) ctx.fillRect(cx - span, cy + dy, span * 2 + 1, 1);
    }
  }

  // Vẽ dải tường nghiêng isometric 2:1 thuần pixel từ (x1,y1) tới (x2,y2) cao h
  _pxWallQuad(ctx, x1, y1, x2, y2, topOff, botOff, color) {
    ctx.fillStyle = color;
    const minX = Math.min(x1, x2);
    const maxX = Math.max(x1, x2);
    const span = Math.max(1, maxX - minX);
    for (let x = minX; x <= maxX; x++) {
      const t = (x - x1) / (x2 - x1 || 1);
      const yBase = Math.round(y1 + (y2 - y1) * t);
      const yTop = yBase - topOff;
      const yBot = yBase - botOff;
      if (yBot > yTop) ctx.fillRect(x, yTop, 1, yBot - yTop);
    }
    void span;
  }

  _spawnPointFloaters(payload) {
    const st = this.store.getState();
    if (st.studio?.teamBuilding?.activeTrip) return;
    const officeLevel = st.studio.officeLevel || 1;
    const floorStaff = st.staff.filter((emp, idx) => {
      const slot = typeof emp.deskSlot === 'number' ? emp.deskSlot : idx;
      return Math.floor(slot / DESKS_PER_FLOOR) + 1 === this.currentFloor && !emp.training;
    });
    if (!floorStaff.length) return;

    const addFloater = (pillar, amount, emp) => {
      if (!amount || amount <= 0) return;
      const slot = typeof emp.deskSlot === 'number' ? emp.deskSlot : 0;
      const coord = this._getDeskCoord(slot, officeLevel);
      const pos = this._isoToBuf(coord.gx, coord.gy);
      this.floaters.push({
        x: pos.x - 14 + (Math.random() * 14 - 7),
        y: pos.y - 36,
        vy: -20,
        life: 1.55,
        pillar,
        text: `+${Math.round(amount)}`
      });
    };

    if (payload && typeof payload === 'object') {
      if (payload.pillar && payload.amount) {
        const emp = floorStaff.find(s => s.id === payload.staffId) || floorStaff[Math.floor(Math.random() * floorStaff.length)];
        addFloater(payload.pillar, payload.amount, emp);
      } else {
        ['code', 'art', 'design', 'audio', 'qa'].forEach(p => {
          if (payload[p] > 0) {
            const dept = p === 'code' ? 'engineering' : p;
            const pool = floorStaff.filter(s => s.department === dept);
            const emp = (pool.length ? pool : floorStaff)[Math.floor(Math.random() * (pool.length || floorStaff.length))];
            addFloater(p, payload[p], emp);
          }
        });
      }
    } else {
      const emp = floorStaff[Math.floor(Math.random() * floorStaff.length)];
      const pillar = emp.department === 'engineering' ? 'code' : emp.department;
      addFloater(pillar, Math.max(1, Math.round((emp.stats[pillar] || 20) / 8)), emp);
    }

    if (this.floaters.length > 32) this.floaters.splice(0, this.floaters.length - 32);
  }

  update(dt = 0.016) {
    this._pendingDt = Math.min(0.1, Number(dt) || 0.016);
  }

  draw(dt) {
    this.render(dt);
  }

  render(dt) {
    const safeDt = Math.min(0.1, Number(dt ?? this._pendingDt) || 0.016);
    this._pendingDt = null;
    this.time += safeDt;

    const st = this.store.getState();
    const officeLevel = st.studio.officeLevel || 1;
    const unlocked = this.getUnlockedFloors(officeLevel);
    if (this.currentFloor > unlocked) this.currentFloor = unlocked;

    const ctx = this.bctx;
    ctx.imageSmoothingEnabled = false;
    const theme = FLOOR_THEMES[officeLevel] || FLOOR_THEMES[1];

    // 1. Nền trời 32-bit dithering & mây pixel trôi êm
    this._drawSky(ctx, theme, safeDt);

    // 2. Phòng văn phòng Isometric 32-bit đã cache (Tường, Cửa sổ, Đồng hồ, Poster, Sàn caro xanh/gỗ/xanh dương)
    const roomLayer = this._getRoomBackdrop(officeLevel, theme);
    ctx.drawImage(roomLayer, 0, 0);

    // 3. Hàng đợi vẽ theo chiều sâu (Nội thất + Bàn + Nhân viên)
    this.staffHitboxes = [];
    const queue = [];
    const eraIdx = st.clock.eraIndex || 0;
    const isWorking = !!st.activeProject || (st.activeContracts && st.activeContracts.length > 0);

    this._enqueueDecor(queue, st, officeLevel);

    const totalSlotsOnFloor = officeLevel <= 1 ? 5 : DESKS_PER_FLOOR;
    const startSlot = (this.currentFloor - 1) * DESKS_PER_FLOOR;
    const empBySlot = new Map();
    st.staff.forEach((emp, idx) => {
      const slot = typeof emp.deskSlot === 'number' ? emp.deskSlot : idx;
      if (slot >= startSlot && slot < startSlot + totalSlotsOnFloor) {
        empBySlot.set(slot, emp);
      }
    });

    for (let i = 0; i < totalSlotsOnFloor; i++) {
      const slot = startSlot + i;
      const coord = this._getDeskCoord(slot, officeLevel);
      const emp = empBySlot.get(slot) || null;
      const deptKey = officeLevel <= 1
        ? ['engineering', 'art', 'design', 'audio', 'qa'][i % 5]
        : ['engineering', 'art', 'design', 'audio', 'qa'][Math.floor(i / 3) % 5];

      queue.push({
        kind: 'workstation',
        depth: coord.gx + coord.gy,
        coord,
        emp,
        deptKey,
        eraIdx,
        isWorking
      });
    }

    queue.sort((a, b) => a.depth - b.depth);

    const statusTags = [];
    for (const item of queue) {
      if (item.kind === 'decor') {
        const pos = this._isoToBuf(item.gx, item.gy);
        ctx.drawImage(item.sprite, Math.round(pos.x - item.ax), Math.round(pos.y - item.ay));
      } else {
        this._drawWorkstation(ctx, item, statusTags);
      }
    }

    // 4. Hạt pháo hoa & giấy màu pixel trên buffer
    this._updateParticlesOnBuf(ctx, safeDt);

    // 5. Phóng to Pixel Buffer 480x270 lên 960x540 (tỷ lệ nguyên đúng 2x siêu sắc nét!)
    const out = this.ctx;
    out.imageSmoothingEnabled = false;
    out.clearRect(0, 0, this.canvas.width, this.canvas.height);
    out.drawImage(this.buf, 0, 0, BUF_W, BUF_H, 0, 0, this.canvas.width, this.canvas.height);

    // 6. Lớp Overlay độ phân giải cao (960x540) — BẢNG TÊN CÔNG TY SIÊU RÕ CHỮ + Bong bóng thoại + Điểm bay + Banner
    this._drawCrispStatusTags(out, statusTags);
    this._updateAndDrawBubblesHiRes(out, st, safeDt, isWorking);
    this._updateAndDrawFloatersHiRes(out, safeDt);
    this._drawSharpCompanyNameplate(out, st);
    this._drawCelebrationBannerHiRes(out);
  }

  // ================= NỀN TRỜI 32-BIT PIXEL DITHERING & MÂY =================
  _drawSky(ctx, theme, dt) {
    // Dải trời phân tầng 32-bit + hàng dither kẻ caro chuyển màu mượt kiểu GBA/DS
    const bands = [
      { y: 0, h: 48, col: theme.skyTop },
      { y: 48, h: 66, col: theme.skyMid },
      { y: 114, h: 156, col: theme.skyBot }
    ];
    for (const b of bands) {
      ctx.fillStyle = b.col;
      ctx.fillRect(0, b.y, BUF_W, b.h);
    }
    // Dải chuyển sắc dither pixel 2px giữa các tầng trời
    ctx.fillStyle = theme.skyMid;
    for (let x = 0; x < BUF_W; x += 2) {
      ctx.fillRect(x, 46, 1, 1);
      ctx.fillRect(x + 1, 47, 1, 1);
    }
    ctx.fillStyle = theme.skyBot;
    for (let x = 0; x < BUF_W; x += 2) {
      ctx.fillRect(x, 112, 1, 1);
      ctx.fillRect(x + 1, 113, 1, 1);
    }

    // Mây pixel 3 tông bồng bềnh
    for (const cl of this.clouds) {
      cl.x += cl.speed * dt;
      if (cl.x > BUF_W + 24) cl.x = -cl.w - 16;
      const cx = Math.round(cl.x);
      const cy = Math.round(cl.y);
      ctx.fillStyle = 'rgba(186, 230, 253, 0.9)';
      ctx.fillRect(cx + 2, cy + 8, cl.w - 4, 4);
      ctx.fillStyle = '#e0f2fe';
      ctx.fillRect(cx, cy + 4, cl.w, 6);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(cx + 5, cy + 1, cl.w - 12, 6);
      ctx.fillRect(cx + 12, cy - 2, Math.max(8, cl.w - 26), 5);
    }
  }

  // ================= CACHE PHÒNG VĂN PHÒNG ISOMETRIC 32-BIT (KHÔNG RĂNG CƯA MỜ!) =================
  _getRoomBackdrop(officeLevel, theme) {
    const key = `room4_${officeLevel}`;
    if (this.roomCache.has(key)) return this.roomCache.get(key);

    const c = document.createElement('canvas');
    c.width = BUF_W;
    c.height = BUF_H;
    const ctx = c.getContext('2d');
    ctx.imageSmoothingEnabled = false;

    const wallH = 48;
    const pTop = this._isoToBuf(0, 0);
    const pLeft = this._isoToBuf(0, this.gridRows);
    const pRight = this._isoToBuf(this.gridCols, 0);
    const pBot = this._isoToBuf(this.gridCols, this.gridRows);

    // 1. TƯỜNG TRÁI & TƯỜNG PHẢI (thuần pixel 2:1, có chân tường + lam tường xanh)
    this._pxWallQuad(ctx, pLeft.x, pLeft.y, pTop.x, pTop.y, wallH, 0, theme.wallL);
    this._pxWallQuad(ctx, pLeft.x, pLeft.y, pTop.x, pTop.y, 16, 0, theme.wainscotL);
    this._pxWallQuad(ctx, pLeft.x, pLeft.y, pTop.x, pTop.y, 3, 0, '#94a3b8');

    this._pxWallQuad(ctx, pTop.x, pTop.y, pRight.x, pRight.y, wallH, 0, theme.wallR);
    this._pxWallQuad(ctx, pTop.x, pTop.y, pRight.x, pRight.y, 16, 0, theme.wainscotR);
    this._pxWallQuad(ctx, pTop.x, pTop.y, pRight.x, pRight.y, 3, 0, '#64748b');

    // Gờ đỉnh tường trắng dày 3px kiểu Kairosoft
    this._pxWallQuad(ctx, pLeft.x, pLeft.y, pTop.x, pTop.y, wallH + 3, wallH, '#ffffff');
    this._pxWallQuad(ctx, pTop.x, pTop.y, pRight.x, pRight.y, wallH + 3, wallH, '#e2e8f0');

    // Cửa sổ kính sáng với khung nhôm & ánh sáng chéo pixel
    const winCount = officeLevel === 1 ? 2 : 3;
    for (let i = 0; i < winCount; i++) {
      const t1 = 0.14 + i * 0.27;
      const t2 = t1 + 0.17;
      this._drawPixelWindow(ctx, pLeft, pTop, t1, t2, wallH - 7, 15, true);
      this._drawPixelWindow(ctx, pTop, pRight, t1, t2, wallH - 7, 15, false);
    }

    // Đồng hồ tròn màu xanh lá trên tường trái (biểu tượng quen thuộc từ ảnh mẫu!)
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
    ctx.fillStyle = OUTLINE;
    ctx.fillRect(clkX, clkY - 2, 1, 3);
    ctx.fillRect(clkX, clkY, 3, 1);
    ctx.fillStyle = '#ef4444';
    ctx.fillRect(clkX, clkY, 1, 1);

    // Poster game pixel treo trên tường phải gần góc
    this._pxWallQuad(ctx, pTop.x + 10, pTop.y + 5, pTop.x + 26, pTop.y + 13, 36, 20, OUTLINE);
    this._pxWallQuad(ctx, pTop.x + 11, pTop.y + 5, pTop.x + 25, pTop.y + 12, 35, 21, '#38bdf8');
    this._pxWallQuad(ctx, pTop.x + 13, pTop.y + 6, pTop.x + 23, pTop.y + 11, 32, 26, '#facc15');
    this._pxWallQuad(ctx, pTop.x + 15, pTop.y + 7, pTop.x + 21, pTop.y + 10, 25, 22, '#ef4444');

    // Đường viền tường mực 1px sắc nét
    this._pxLine(ctx, pLeft.x, pLeft.y - wallH - 3, pTop.x, pTop.y - wallH - 3, OUTLINE);
    this._pxLine(ctx, pTop.x, pTop.y - wallH - 3, pRight.x, pRight.y - wallH - 3, OUTLINE);
    this._pxLine(ctx, pLeft.x, pLeft.y - wallH - 3, pLeft.x, pLeft.y, OUTLINE);
    this._pxLine(ctx, pRight.x, pRight.y - wallH - 3, pRight.x, pRight.y, OUTLINE);
    this._pxLine(ctx, pTop.x, pTop.y - wallH, pTop.x, pTop.y, '#94a3b8');

    // 2. SÀN KẺ Ô ISOMETRIC 32-BIT (Khu thảm xanh mint + Khu họp xanh dương + Sảnh lát gỗ sồi!)
    const hw = this.tileW / 2;
    const hh = this.tileH / 2;

    for (let r = 0; r < this.gridRows; r++) {
      for (let c = 0; c < this.gridCols; c++) {
        const p = this._isoToBuf(c, r);
        const cx = p.x;
        const cy = p.y + hh;

        const isMeetZone = (c <= 2 && r <= 2); // Góc trên-trái: Khu họp lát gạch xanh sáng (y hình mẫu!)
        const isWoodZone = (c <= 1 && r >= 6); // Góc dưới-trái: Sảnh tiếp tân lát gỗ sồi ấm (y hình mẫu!)

        if (isWoodZone) {
          this._pxIsoTile(ctx, cx, cy, hw, hh, (r + c) % 2 === 0 ? theme.woodA : theme.woodB);
          // Vân ván sàn gỗ sọc song song isometric
          this._pxLine(ctx, cx - hw + 4, cy - 2, cx + 2, cy - hh + 2, theme.woodHi);
          this._pxLine(ctx, cx - 2, cy + hh - 2, cx + hw - 4, cy + 2, '#73451d');
        } else if (isMeetZone) {
          this._pxIsoTile(ctx, cx, cy, hw, hh, (r + c) % 2 === 0 ? theme.meetA : theme.meetB);
        } else {
          this._pxIsoTile(ctx, cx, cy, hw, hh, (r + c) % 2 === 0 ? theme.tileA : theme.tileB);
        }

        // Bóng đổ góc chân tường (Ambient Occlusion 32-bit giúp phòng có chiều sâu nổi bật!)
        if (r === 0) {
          this._pxLine(ctx, cx, cy - hh, cx + hw, cy, 'rgba(30, 58, 138, 0.14)');
          this._pxLine(ctx, cx, cy - hh + 1, cx + hw - 2, cy, 'rgba(30, 58, 138, 0.08)');
        }
        if (c === 0) {
          this._pxLine(ctx, cx - hw, cy, cx, cy - hh, 'rgba(30, 58, 138, 0.16)');
          this._pxLine(ctx, cx - hw + 2, cy, cx, cy - hh + 1, 'rgba(30, 58, 138, 0.09)');
        }
      }
    }

    // Đường phân cách khu họp xanh & khu gỗ với thảm xanh chính
    const m1 = this._isoToBuf(3, 0);
    const m2 = this._isoToBuf(3, 3);
    const m3 = this._isoToBuf(0, 3);
    this._pxLine(ctx, m1.x, m1.y, m2.x, m2.y, '#7dd3fc');
    this._pxLine(ctx, m2.x, m2.y, m3.x, m3.y, '#7dd3fc');

    const w1 = this._isoToBuf(0, 6);
    const w2 = this._isoToBuf(2, 6);
    const w3 = this._isoToBuf(2, 10);
    this._pxLine(ctx, w1.x, w1.y, w2.x, w2.y, '#6b3e18');
    this._pxLine(ctx, w2.x, w2.y, w3.x, w3.y, '#6b3e18');

    // 3. VIỀN ĐẾ SÀN 3D DÀY 10PX SẮC NÉT
    const slabH = 10;
    this._pxWallQuad(ctx, pLeft.x, pLeft.y + slabH, pBot.x, pBot.y + slabH, slabH, 0, theme.slabL);
    this._pxWallQuad(ctx, pBot.x, pBot.y + slabH, pRight.x, pRight.y + slabH, slabH, 0, theme.slabR);
    // Dải gờ sáng sát mép sàn
    this._pxLine(ctx, pLeft.x, pLeft.y + 1, pBot.x, pBot.y + 1, '#cbd5e1');
    this._pxLine(ctx, pBot.x, pBot.y + 1, pRight.x, pRight.y + 1, '#94a3b8');
    // Viền đen bao ngoài toàn bộ nền sàn
    this._pxLine(ctx, pLeft.x, pLeft.y, pBot.x, pBot.y, OUTLINE);
    this._pxLine(ctx, pBot.x, pBot.y, pRight.x, pRight.y, OUTLINE);
    this._pxLine(ctx, pLeft.x, pLeft.y + slabH, pBot.x, pBot.y + slabH, OUTLINE);
    this._pxLine(ctx, pBot.x, pBot.y + slabH, pRight.x, pRight.y + slabH, OUTLINE);
    this._pxLine(ctx, pLeft.x, pLeft.y, pLeft.x, pLeft.y + slabH, OUTLINE);
    this._pxLine(ctx, pRight.x, pRight.y, pRight.x, pRight.y + slabH, OUTLINE);
    this._pxLine(ctx, pBot.x, pBot.y, pBot.x, pBot.y + slabH, OUTLINE);
    // Đường chân tường nối sàn
    this._pxLine(ctx, pLeft.x, pLeft.y, pTop.x, pTop.y, OUTLINE);
    this._pxLine(ctx, pTop.x, pTop.y, pRight.x, pRight.y, OUTLINE);

    this.roomCache.set(key, c);
    return c;
  }

  _drawPixelWindow(ctx, pA, pB, t1, t2, topOff, botOff, isLeftWall) {
    const x1 = Math.round(pA.x + (pB.x - pA.x) * t1);
    const y1 = Math.round(pA.y + (pB.y - pA.y) * t1);
    const x2 = Math.round(pA.x + (pB.x - pA.x) * t2);
    const y2 = Math.round(pA.y + (pB.y - pA.y) * t2);

    // Khung nhôm tối bên ngoài
    this._pxWallQuad(ctx, x1, y1, x2, y2, topOff + 1, botOff - 1, '#475569');
    // Kính xanh trời phân tầng 2 tông
    const ix1 = x1 + (x2 > x1 ? 1 : -1);
    const ix2 = x2 - (x2 > x1 ? 1 : -1);
    this._pxWallQuad(ctx, ix1, y1, ix2, y2, topOff, botOff, '#bae6fd');
    this._pxWallQuad(ctx, ix1, y1, ix2, y2, topOff, Math.round((topOff + botOff) * 0.52), '#7dd3fc');

    // Ánh sáng phản chiếu trắng chéo trên kính
    const gx1 = Math.round(x1 + (x2 - x1) * 0.28);
    const gy1 = Math.round(y1 + (y2 - y1) * 0.28);
    const gx2 = Math.round(x1 + (x2 - x1) * 0.44);
    const gy2 = Math.round(y1 + (y2 - y1) * 0.44);
    this._pxWallQuad(ctx, gx1, gy1, gx2, gy2, topOff - 2, botOff + 2, 'rgba(255,255,255,0.65)');

    // Thanh đố giữa cửa sổ
    const mx = Math.round((x1 + x2) * 0.5);
    const my = Math.round((y1 + y2) * 0.5);
    ctx.fillStyle = '#64748b';
    ctx.fillRect(mx, my - topOff, 1, topOff - botOff);

    // Bệ cửa sổ sáng
    this._pxLine(ctx, x1, y1 - botOff + 1, x2, y2 - botOff + 1, isLeftWall ? '#ffffff' : '#e2e8f0');
  }

  _enqueueDecor(queue, st, officeLevel) {
    // Luôn đầy đặn, ấm cúng & giàu chi tiết như hình mẫu ngay từ Cấp 1!
    queue.push({ kind: 'decor', depth: 1.0, gx: 0.75, gy: 1.35, sprite: this.furniture.getWhiteboardSprite(), ax: 22, ay: 34 });
    queue.push({ kind: 'decor', depth: 2.3, gx: 0.65, gy: 3.4, sprite: this.furniture.getPlantSprite(), ax: 13, ay: 29 });
    queue.push({ kind: 'decor', depth: 4.5, gx: 4.3, gy: 0.65, sprite: this.furniture.getTrophyCabinetSprite(st.studio.gotyTrophies || 0), ax: 23, ay: 28 });
    queue.push({ kind: 'decor', depth: 7.4, gx: 6.9, gy: 0.65, sprite: this.furniture.getBookshelfSprite(), ax: 20, ay: 35 });
    queue.push({ kind: 'decor', depth: 9.8, gx: 1.1, gy: 8.6, sprite: this.furniture.getReceptionDeskSprite(), ax: 24, ay: 29 });
    queue.push({ kind: 'decor', depth: 11.4, gx: 8.9, gy: 8.5, sprite: this.furniture.getBoxesSprite(), ax: 18, ay: 24 });

    if (officeLevel >= 2) {
      queue.push({ kind: 'decor', depth: 6.0, gx: 0.7, gy: 5.4, sprite: this.furniture.getVendingSprite(), ax: 16, ay: 36 });
      queue.push({ kind: 'decor', depth: 9.9, gx: 9.3, gy: 0.85, sprite: this.furniture.getPlantSprite(), ax: 13, ay: 29 });
      queue.push({ kind: 'decor', depth: 11.8, gx: 9.6, gy: 2.8, sprite: this.furniture.getBookshelfSprite(), ax: 20, ay: 35 });
    }

    if (officeLevel >= 3) {
      queue.push({ kind: 'decor', depth: 15.6, gx: 9.4, gy: 5.9, sprite: this.furniture.getMeetingSetSprite(), ax: 33, ay: 30 });
    }
  }

  _drawWorkstation(ctx, { coord, emp, deptKey, eraIdx, isWorking }, statusTags) {
    const p = this._isoToBuf(coord.gx, coord.gy);
    const deptCol = DEPT_COLORS[emp?.department || deptKey] || DEPT_COLORS.engineering;
    const isTeamBuilding = !!this.store.getState().studio?.teamBuilding?.activeTrip;
    const isAway = !emp || !!emp.training || isTeamBuilding;
    const screenOn = !isAway;
    const blink = !isAway && isWorking && (Math.floor(this.time * 4 + coord.gx) % 2 === 0);

    // Nhân viên & ghế ngồi phía TRÊN-TRÁI (NW) của bàn, quay mặt XUỐNG-PHẢI (SE) về phía màn hình (chuẩn mẫu Game Dev Story!)
    const chairX = p.x - 14;
    const chairY = p.y - 6;

    const deskSprite = this.furniture.getDeskSprite(eraIdx, deptCol.trim, screenOn, blink);
    const monitorSprite = this.furniture.getMonitorSprite(eraIdx, screenOn, blink);

    if (isAway) {
      // Ghế xoay trống khi chưa có nhân viên, nhân viên đi đào tạo, hoặc cả công ty đi Team Building
      const chairSprite = this.furniture.getChairSprite(deptCol.chair);
      ctx.drawImage(chairSprite, Math.round(chairX - 12), Math.round(chairY - 19));
      ctx.drawImage(deskSprite, Math.round(p.x - 28), Math.round(p.y - 28));
      ctx.drawImage(monitorSprite, Math.round(p.x - 28), Math.round(p.y - 28));
      return;
    }

    // 1. Hiệu ứng Bốc lửa Pixel 4 khung hình bao quanh ghế & nhân viên (không bốc lửa khi đang quá stress)
    const empStress = Number(emp.stress) || 0;
    const isOnFire = isWorking && empStress < 65 && ((emp.morale || 0) >= 85 || emp.isLegendary);
    if (isOnFire) {
      const fireFrame = Math.floor(this.time * 11 + coord.gx);
      const fireSprite = this.furniture.getFireSprite(fireFrame);
      ctx.drawImage(fireSprite, Math.round(chairX - 22), Math.round(chairY - 50));
    }

    // 2. Ghế xoay + Thân/Đầu nhân viên Chibi (nằm phía sau bàn để chân nấp tự nhiên dưới gầm bàn!)
    const isCelebrating = this.celebrationTimer > 0;
    const bob = isCelebrating
      ? -Math.abs(Math.round(Math.sin(this.time * 14 + coord.gx * 2) * 3.5))
      : (isWorking ? Math.round(Math.sin(this.time * 10 + coord.gx * 3) * 1) : 0);
    const activeProj = this.store.getState().activeProject;
    const isVR = !!(activeProj && activeProj.platformIds?.some(pid => this.data?.platformsMap?.get(pid)?.is_vr));

    const staffOpts = { isWorking, isVR, isCelebrating, time: this.time };
    this.sprites.drawSeatedStaff(ctx, emp, chairX, chairY - 2 + bob, { ...staffOpts, skipArms: true });

    // 3. Vẽ Mặt bàn + Bàn phím đặt phía trước thân dưới nhân viên
    ctx.drawImage(deskSprite, Math.round(p.x - 28), Math.round(p.y - 28));

    // 4. Vẽ Tay nhân viên vươn lên gõ phím TRÊN mặt bàn (hoặc giơ cao ăn mừng)
    this.sprites.drawStaffArms(ctx, emp, chairX, chairY - 2 + bob, staffOpts);

    // 5. Vẽ Màn hình ở góc dưới-phải mặt bàn (quay mặt về phía nhân viên)
    ctx.drawImage(monitorSprite, Math.round(p.x - 28), Math.round(p.y - 28));

    // 6. Lưu nhãn KIỆT SỨC / STRESS / MỆT để vẽ siêu rõ ở lớp Hi-Res 960x540
    if (empStress >= 85) {
      statusTags.push({ x: chairX * SCALE, y: (chairY - 38) * SCALE, text: 'KIỆT SỨC', bg: '#b91c1c' });
    } else if (empStress >= 65) {
      statusTags.push({ x: chairX * SCALE, y: (chairY - 38) * SCALE, text: 'STRESS', bg: '#ea580c' });
    } else if ((emp.stamina || 100) < 30) {
      statusTags.push({ x: chairX * SCALE, y: (chairY - 38) * SCALE, text: 'MỆT', bg: '#dc2626' });
    }

    // 7. Vùng click mở Hồ sơ chi tiết (tọa độ trên buffer 480x270)
    this.staffHitboxes.push({
      empId: emp.id,
      x: chairX - 15,
      y: chairY - 34,
      w: 32,
      h: 40
    });
  }

  // ================= BẢNG TÊN CÔNG TY SIÊU RÕ NÉT (VẼ TRỰC TIẾP TRÊN 960x540!) =================
  _drawSharpCompanyNameplate(out, st) {
    const pTop = this._isoToBuf(0, 0);
    const cx = Math.round(pTop.x * SCALE);
    const y = 10;
    const studioName = (st.studio.name || 'Xưởng Game Việt').trim();
    const floorTag = `Tầng ${this.currentFloor}`;

    out.save();
    out.font = "800 15px 'Be Vietnam Pro', system-ui, sans-serif";
    const nameW = Math.ceil(out.measureText(studioName).width);
    out.font = "700 12px 'JetBrains Mono', monospace";
    const floorW = Math.ceil(out.measureText(floorTag).width);

    const padX = 18;
    const gap = 14;
    const badgeW = floorW + 14;
    const w = Math.max(210, nameW + badgeW + gap + padX * 2);
    const h = 34;
    const x = Math.round(cx - w / 2);

    // Bóng đổ pixel cứng dưới biển hiệu
    out.fillStyle = 'rgba(20, 22, 36, 0.35)';
    out.fillRect(x + 4, y + 4, w, h);

    // Khung viền pixel 32-bit (Đen đậm -> Vàng kim -> Nền xanh hải quân sâu)
    out.fillStyle = OUTLINE;
    out.fillRect(x, y, w, h);
    out.fillStyle = '#f59e0b';
    out.fillRect(x + 2, y + 2, w - 4, h - 4);
    out.fillStyle = '#fef08a';
    out.fillRect(x + 2, y + 2, w - 4, 2);
    out.fillStyle = '#b45309';
    out.fillRect(x + 2, y + h - 4, w - 4, 2);

    // Lòng bảng xanh navy tương phản cực cao để chữ trắng/vàng nổi bật rõ từng dấu tiếng Việt
    out.fillStyle = '#141e38';
    out.fillRect(x + 4, y + 4, w - 8, h - 8);
    out.fillStyle = '#1e2c52';
    out.fillRect(x + 4, y + 4, w - 8, 12);

    // 4 đinh tán pixel vàng 4 góc bảng
    out.fillStyle = '#fde047';
    out.fillRect(x + 7, y + 7, 3, 3);
    out.fillRect(x + w - 10, y + 7, 3, 3);
    out.fillRect(x + 7, y + h - 10, 3, 3);
    out.fillRect(x + w - 10, y + h - 10, 3, 3);

    // Tên Công ty siêu rõ nét (font Be Vietnam Pro 15px bold trên 960x540)
    const contentLeft = x + Math.round((w - (nameW + gap + badgeW)) / 2);
    out.textBaseline = 'middle';
    out.textAlign = 'left';
    out.font = "800 15px 'Be Vietnam Pro', system-ui, sans-serif";
    out.fillStyle = '#090d1a';
    out.fillText(studioName, contentLeft + 1, y + Math.round(h / 2) + 2);
    out.fillStyle = '#ffffff';
    out.fillText(studioName, contentLeft, y + Math.round(h / 2) + 1);

    // Huy hiệu Tầng sắc nét kế bên
    const bx = contentLeft + nameW + gap;
    const by = y + 7;
    const bh = h - 14;
    out.fillStyle = '#f59e0b';
    out.fillRect(bx, by, badgeW, bh);
    out.fillStyle = '#fef08a';
    out.fillRect(bx, by, badgeW, 2);
    out.fillStyle = '#141e38';
    out.font = "800 12px 'JetBrains Mono', monospace";
    out.textAlign = 'center';
    out.fillText(floorTag, bx + Math.round(badgeW / 2), y + Math.round(h / 2) + 1);

    out.restore();
  }

  _drawCrispStatusTags(out, tags) {
    if (!tags.length) return;
    out.save();
    out.font = "800 11px 'Be Vietnam Pro', system-ui, sans-serif";
    out.textAlign = 'center';
    out.textBaseline = 'middle';
    for (const t of tags) {
      const w = Math.max(38, Math.ceil(out.measureText(t.text).width + 12));
      const h = 18;
      const rx = Math.round(t.x - w / 2);
      const ry = Math.round(t.y - h / 2);
      out.fillStyle = OUTLINE;
      out.fillRect(rx, ry, w, h);
      out.fillStyle = t.bg;
      out.fillRect(rx + 2, ry + 2, w - 4, h - 4);
      out.fillStyle = '#ffffff';
      out.fillText(t.text, Math.round(t.x), ry + Math.round(h / 2) + 1);
    }
    out.restore();
  }

  _updateAndDrawBubblesHiRes(out, st, dt, isWorking) {
    if (st.studio?.teamBuilding?.activeTrip) {
      this.bubbles.clear();
      return;
    }
    const officeLevel = st.studio.officeLevel || 1;

    for (const [id, b] of this.bubbles.entries()) {
      b.life -= dt;
      if (b.life <= 0) this.bubbles.delete(id);
    }

    if (isWorking && this.bubbles.size < 2 && Math.random() < dt * 0.45) {
      const floorStaff = st.staff.filter((emp, idx) => {
        const slot = typeof emp.deskSlot === 'number' ? emp.deskSlot : idx;
        return Math.floor(slot / DESKS_PER_FLOOR) + 1 === this.currentFloor && !emp.training && !this.bubbles.has(emp.id);
      });
      if (floorStaff.length) {
        const emp = floorStaff[Math.floor(Math.random() * floorStaff.length)];
        const pool = (Number(emp.stress) || 0) >= 65
          ? SPEECH_STRESSED
          : ((emp.stamina || 100) < 30 ? SPEECH_TIRED : SPEECH_WORK);
        this.bubbles.set(emp.id, {
          text: pool[Math.floor(Math.random() * pool.length)],
          life: 2.5
        });
      }
    }

    if (!this.bubbles.size) return;

    out.save();
    out.font = "700 12px 'Be Vietnam Pro', system-ui, sans-serif";
    out.textAlign = 'center';
    out.textBaseline = 'middle';

    for (const [empId, b] of this.bubbles.entries()) {
      const idx = st.staff.findIndex(s => s.id === empId);
      if (idx === -1) continue;
      const emp = st.staff[idx];
      const slot = typeof emp.deskSlot === 'number' ? emp.deskSlot : idx;
      if (Math.floor(slot / DESKS_PER_FLOOR) + 1 !== this.currentFloor) continue;

      const coord = this._getDeskCoord(slot, officeLevel);
      const pos = this._isoToBuf(coord.gx, coord.gy);
      const bx = Math.round((pos.x - 14) * SCALE);
      const by = Math.round((pos.y - 44) * SCALE);

      const w = Math.ceil(out.measureText(b.text).width + 18);
      const h = 24;
      const rx = Math.round(bx - w / 2);
      const ry = Math.round(by - h);

      // Bong bóng thoại khung pixel cứng kiểu Game Dev Story + đuôi tam giác pixel
      out.fillStyle = 'rgba(20, 22, 36, 0.25)';
      out.fillRect(rx + 2, ry + 2, w, h);
      out.fillStyle = OUTLINE;
      out.fillRect(rx, ry, w, h);
      out.fillStyle = '#ffffff';
      out.fillRect(rx + 2, ry + 2, w - 4, h - 4);
      out.fillStyle = '#e2e8f0';
      out.fillRect(rx + 2, ry + h - 4, w - 4, 2);
      // Đuôi chỉ xuống nhân viên
      out.fillStyle = OUTLINE;
      out.fillRect(bx - 4, ry + h, 8, 4);
      out.fillRect(bx - 2, ry + h + 4, 4, 2);
      out.fillStyle = '#ffffff';
      out.fillRect(bx - 2, ry + h - 2, 4, 4);

      out.fillStyle = '#0f172a';
      out.fillText(b.text, bx, ry + Math.round(h / 2));
    }
    out.restore();
  }

  _updateAndDrawFloatersHiRes(out, dt) {
    if (!this.floaters.length) return;
    out.save();
    out.font = "800 15px 'JetBrains Mono', monospace";
    out.textBaseline = 'middle';
    out.textAlign = 'left';

    for (let i = this.floaters.length - 1; i >= 0; i--) {
      const f = this.floaters[i];
      f.y += f.vy * dt;
      f.life -= dt;
      if (f.life <= 0) {
        this.floaters.splice(i, 1);
        continue;
      }

      const alpha = Math.min(1, f.life / 0.45);
      out.globalAlpha = alpha;
      const fx = Math.round(f.x * SCALE);
      const fy = Math.round(f.y * SCALE);

      this._drawPillarPixelIconHiRes(out, fx - 20, fy - 8, f.pillar);

      out.lineWidth = 4;
      out.lineJoin = 'round';
      out.strokeStyle = OUTLINE;
      out.strokeText(f.text, fx, fy);
      out.fillStyle = '#ffffff';
      out.fillText(f.text, fx, fy);
    }
    out.restore();
  }

  _drawPillarPixelIconHiRes(out, x, y, pillar) {
    const s = 2; // 1 pixel = 2x2 sắc nét đồng bộ với canvas
    const r = (dx, dy, w, h, col) => {
      out.fillStyle = col;
      out.fillRect(x + dx * s, y + dy * s, w * s, h * s);
    };
    if (pillar === 'code') {
      r(0, 0, 8, 8, OUTLINE);
      r(1, 1, 6, 6, '#38bdf8');
      r(2, 2, 4, 3, '#e0f2fe');
      r(2, 5, 4, 1, '#0284c7');
    } else if (pillar === 'art') {
      r(0, 1, 8, 7, OUTLINE);
      r(1, 2, 6, 5, '#f472b6');
      r(2, 3, 2, 2, '#fef08a');
      r(5, 4, 1, 2, '#38bdf8');
    } else if (pillar === 'design') {
      r(0, 1, 9, 6, OUTLINE);
      r(1, 2, 7, 4, '#facc15');
      r(2, 3, 2, 2, '#ffffff');
      r(5, 3, 2, 2, '#ef4444');
    } else if (pillar === 'audio') {
      r(3, 0, 5, 3, OUTLINE);
      r(3, 2, 2, 5, OUTLINE);
      r(1, 4, 4, 4, OUTLINE);
      r(4, 1, 3, 1, '#c084fc');
      r(2, 5, 2, 2, '#a855f7');
    } else {
      r(0, 0, 8, 8, OUTLINE);
      r(1, 1, 6, 6, '#4ade80');
      r(2, 3, 4, 2, '#ffffff');
    }
  }

  triggerCelebration(title = '🎉 CHÚC MỪNG!', intensity = 1) {
    this.celebrationTimer = intensity >= 2 ? 6.0 : 4.5;
    this.celebrationBanner = title;
    this.celebrationNextBurst = 0;

    const colors = ['#facc15', '#ef4444', '#38bdf8', '#4ade80', '#f472b6', '#a855f7'];
    const count = intensity >= 2 ? 64 : 38;
    for (let i = 0; i < count; i++) {
      this.particles.push({
        kind: 'confetti',
        x: Math.random() * BUF_W,
        y: -6 - Math.random() * 60,
        vx: (Math.random() - 0.5) * 32,
        vy: 34 + Math.random() * 40,
        color: colors[i % colors.length],
        size: 2,
        life: 3.5 + Math.random() * 2.0
      });
    }

    const st = this.store.getState();
    const cheers = ['Hoan hô!', 'Tuyệt đỉnh!', 'Cháy quá!', 'Đỉnh cao!'];
    st.staff.slice(0, 4).forEach((emp, idx) => {
      if (!emp.training) {
        this.bubbles.set(emp.id, { text: cheers[idx % cheers.length], life: 3.2 });
      }
    });
  }

  _spawnFireworkBurst() {
    const cx = BUF_W * (0.16 + Math.random() * 0.68);
    const cy = BUF_H * (0.14 + Math.random() * 0.28);
    const palette = ['#facc15', '#fb7185', '#38bdf8', '#4ade80', '#c084fc', '#fb923c'];
    const baseCol = palette[Math.floor(Math.random() * palette.length)];
    const rays = 16;
    for (let i = 0; i < rays; i++) {
      const ang = (Math.PI * 2 * i) / rays + (Math.random() * 0.15);
      const spd = 28 + Math.random() * 44;
      this.particles.push({
        kind: 'spark',
        x: cx,
        y: cy,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd,
        color: i % 3 === 0 ? '#ffffff' : baseCol,
        size: 2,
        life: 0.8 + Math.random() * 0.4
      });
    }
  }

  _updateParticlesOnBuf(ctx, dt) {
    if (this.celebrationTimer > 0) {
      this.celebrationTimer = Math.max(0, this.celebrationTimer - dt);
      this.celebrationNextBurst -= dt;
      if (this.celebrationNextBurst <= 0) {
        this._spawnFireworkBurst();
        this.celebrationNextBurst = 0.5 + Math.random() * 0.35;
      }
    }

    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life -= dt;
      if (p.life <= 0) {
        this.particles.splice(i, 1);
        continue;
      }

      if (p.kind === 'spark') {
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vy += 60 * dt;
        p.vx *= 0.98;
      } else {
        p.x += (p.vx + Math.sin(this.time * 6 + i) * 12) * dt;
        p.y += p.vy * dt;
      }

      ctx.save();
      ctx.globalAlpha = Math.min(1, p.life / 0.35);
      ctx.fillStyle = p.color;
      ctx.fillRect(Math.round(p.x), Math.round(p.y), p.size, p.size);
      ctx.restore();
    }
  }

  _drawCelebrationBannerHiRes(out) {
    if (this.celebrationTimer <= 0 || !this.celebrationBanner) return;
    out.save();
    out.font = "800 15px 'Be Vietnam Pro', system-ui, sans-serif";
    const tw = Math.max(260, Math.ceil(out.measureText(this.celebrationBanner).width + 36));
    const th = 34;
    const bx = Math.round((this.canvas.width - tw) / 2);
    const by = 52;
    out.fillStyle = 'rgba(20, 22, 36, 0.35)';
    out.fillRect(bx + 4, by + 4, tw, th);
    out.fillStyle = OUTLINE;
    out.fillRect(bx, by, tw, th);
    out.fillStyle = '#facc15';
    out.fillRect(bx + 2, by + 2, tw - 4, th - 4);
    out.fillStyle = '#1e293b';
    out.fillRect(bx + 4, by + 4, tw - 8, th - 8);
    out.fillStyle = '#fef08a';
    out.textAlign = 'center';
    out.textBaseline = 'middle';
    out.fillText(this.celebrationBanner, Math.round(this.canvas.width / 2), by + Math.round(th / 2) + 1);
    out.restore();
  }
}