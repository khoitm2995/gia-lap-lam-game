// src/render/OfficeCanvas.js (v3.4 — Pixel Buffer 384x216 chuẩn Kairosoft + PixelFurnitureFactory + Zoom sát + Pháo hoa)
import { StaffSpriteFactory } from './StaffSpriteFactory.js';
import { PixelFurnitureFactory } from './PixelFurnitureFactory.js';

export const DESKS_PER_FLOOR = 15;

const BUF_W = 384;
const BUF_H = 216;
const OUTLINE = '#181825';

const DEPT_COLORS = {
  engineering: { trim: '#38bdf8', chair: '#2563eb', rug: 'rgba(56, 189, 248, 0.22)', label: 'Lập trình' },
  art:         { trim: '#f472b6', chair: '#db2777', rug: 'rgba(244, 114, 182, 0.22)', label: 'Đồ họa' },
  design:      { trim: '#fbbf24', chair: '#d97706', rug: 'rgba(251, 191, 36, 0.24)', label: 'Thiết kế' },
  audio:       { trim: '#a78bfa', chair: '#7c3aed', rug: 'rgba(167, 139, 250, 0.22)', label: 'Âm thanh' },
  qa:          { trim: '#4ade80', chair: '#16a34a', rug: 'rgba(74, 222, 128, 0.22)', label: 'Kiểm thử' }
};

const FLOOR_THEMES = {
  1: { tileA: '#d6d3d1', tileB: '#c7c2be', wallL: '#e7e5e4', wallR: '#d6d3d1', skyTop: '#60a5fa', skyBot: '#bae6fd' }, // Gara ấm
  2: { tileA: '#dcfce7', tileB: '#bbf7d0', wallL: '#f8fafc', wallR: '#e2e8f0', skyTop: '#38bdf8', skyBot: '#bae6fd' }, // Văn phòng xanh Kairosoft
  3: { tileA: '#fef3c7', tileB: '#fde68a', wallL: '#fffbeb', wallR: '#fef3c7', skyTop: '#38bdf8', skyBot: '#e0f2fe' }, // Tầng Cao ốc
  4: { tileA: '#e0f2fe', tileB: '#bae6fd', wallL: '#f8fafc', wallR: '#e2e8f0', skyTop: '#2563eb', skyBot: '#93c5fd' }  // Studio Campus
};

const SPEECH_WORK = ['Tuyệt vời!', 'Đột phá!', 'Cháy quá!', 'Code mượt!', 'Sạch Bug!', 'Ý tưởng hay!'];
const SPEECH_TIRED = ['Buồn ngủ...', 'Cần cà phê!', 'Mỏi tay quá'];

// Tọa độ lưới (gx, gy) trên sàn 11x10 cho 15 bàn / tầng (5 cụm × 3 bàn xếp sát ấm cúng kiểu Kairosoft)
const CLUSTER_DESK_COORDS = [
  // Hàng trên: 3 cụm (Lập trình, Đồ họa, Thiết kế)
  { gx: 2.0, gy: 1.8 }, { gx: 2.0, gy: 3.1 }, { gx: 2.0, gy: 4.4 }, // Lập trình (0-2)
  { gx: 4.6, gy: 1.8 }, { gx: 4.6, gy: 3.1 }, { gx: 4.6, gy: 4.4 }, // Đồ họa (3-5)
  { gx: 7.2, gy: 1.8 }, { gx: 7.2, gy: 3.1 }, { gx: 7.2, gy: 4.4 }, // Thiết kế (6-8)

  // Hàng dưới: 2 cụm (Âm thanh, Kiểm thử QA)
  { gx: 2.8, gy: 6.4 }, { gx: 2.8, gy: 7.7 }, { gx: 2.8, gy: 9.0 }, // Âm thanh (9-11)
  { gx: 6.4, gy: 6.4 }, { gx: 6.4, gy: 7.7 }, { gx: 6.4, gy: 9.0 }  // Kiểm thử QA (12-14)
];

// Tọa độ 5 bàn cho Gara (Cấp 1) — tụm ấm cúng giữa phòng
const GARAGE_DESK_COORDS = [
  { gx: 3.2, gy: 2.8 }, { gx: 3.2, gy: 4.4 }, { gx: 3.2, gy: 6.0 },
  { gx: 6.2, gy: 3.4 }, { gx: 6.2, gy: 5.2 }
];

// 5 vùng thảm phân khu (Cấp 2+)
const DEPT_ZONES = [
  { dept: 'engineering', gx: 1.2, gy: 1.2, w: 2.1, h: 3.9 },
  { dept: 'art',         gx: 3.8, gy: 1.2, w: 2.1, h: 3.9 },
  { dept: 'design',      gx: 6.4, gy: 1.2, w: 2.1, h: 3.9 },
  { dept: 'audio',       gx: 2.0, gy: 5.8, w: 2.1, h: 3.9 },
  { dept: 'qa',          gx: 5.6, gy: 5.8, w: 2.1, h: 3.9 }
];

export class OfficeCanvas {
  constructor(canvasEl, store, bus, data) {
    this.canvas = canvasEl;
    this.ctx = canvasEl.getContext('2d');
    this.store = store;
    this.bus = bus;
    this.data = data;

    // Pixel Buffer độ phân giải thấp 384x216 để phóng to sắc nét
    this.buf = document.createElement('canvas');
    this.buf.width = BUF_W;
    this.buf.height = BUF_H;
    this.bctx = this.buf.getContext('2d');
    this.bctx.imageSmoothingEnabled = false;

    this.sprites = new StaffSpriteFactory();
    this.furniture = new PixelFurnitureFactory();

    this.currentFloor = 1;
    this.time = 0;
    this._pendingDt = null;

    // Thông số lưới Isometric zoom sát trong khung 384x216
    this.tileW = 28;
    this.tileH = 14;
    this.gridCols = 11;
    this.gridRows = 10;
    this.ox = Math.round(BUF_W * 0.5);
    this.oy = 46;

    this.staffHitboxes = [];
    this.floaters = [];
    this.bubbles = new Map();

    // Hiệu ứng ăn mừng
    this.celebrationTimer = 0;
    this.celebrationBanner = '';
    this.celebrationNextBurst = 0;
    this.particles = [];

    this.clouds = [
      { x: 20, y: 10, w: 36, speed: 4 },
      { x: 140, y: 6, w: 48, speed: 3 },
      { x: 280, y: 14, w: 34, speed: 5 }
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

  _spawnPointFloaters(payload) {
    const st = this.store.getState();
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
        x: pos.x + (Math.random() * 12 - 6),
        y: pos.y - 24,
        vy: -16,
        life: 1.5,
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

  // Tương thích đầy đủ với GameLoop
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

    // 1. Nền trời xanh & mây pixel
    this._drawSky(ctx, theme, safeDt);

    // 2. Tường cửa sổ, Đồng hồ, Biển tên Công ty & Sàn kẻ ô pixel
    this._drawWalls(ctx, theme, st, officeLevel);
    this._drawFloor(ctx, theme);
    if (officeLevel >= 2) this._drawDeptZones(ctx);

    // 3. Hàng đợi vẽ theo chiều sâu (Nội thất + Bàn + Nhân viên)
    this.staffHitboxes = [];
    const queue = [];
    const eraIdx = st.clock.eraIndex || 0;
    const isWorking = !!st.activeProject || (st.activeContracts && st.activeContracts.length > 0);

    // Đưa nội thất văn phòng vào hàng đợi chiều sâu
    this._enqueueDecor(queue, st, officeLevel);

    // Đưa bàn & nhân viên vào hàng đợi chiều sâu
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

    for (const item of queue) {
      if (item.kind === 'decor') {
        const pos = this._isoToBuf(item.gx, item.gy);
        ctx.drawImage(item.sprite, Math.round(pos.x - item.ax), Math.round(pos.y - item.ay));
      } else {
        this._drawWorkstation(ctx, item);
      }
    }

    // 4. Bong bóng thoại, Điểm bay kèm icon pixel & Pháo hoa Ăn mừng
    this._updateAndDrawBubbles(ctx, st, safeDt, isWorking);
    this._updateAndDrawFloaters(ctx, safeDt);
    this._updateAndDrawCelebration(ctx, safeDt);

    // 5. Phóng to Pixel Buffer 384x216 lên Canvas hiển thị sắc nét
    const out = this.ctx;
    out.imageSmoothingEnabled = false;
    out.clearRect(0, 0, this.canvas.width, this.canvas.height);
    out.drawImage(this.buf, 0, 0, BUF_W, BUF_H, 0, 0, this.canvas.width, this.canvas.height);
  }

  _drawSky(ctx, theme, dt) {
    const grad = ctx.createLinearGradient(0, 0, 0, BUF_H);
    grad.addColorStop(0, theme.skyTop);
    grad.addColorStop(1, theme.skyBot);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, BUF_W, BUF_H);

    ctx.fillStyle = 'rgba(255, 255, 255, 0.78)';
    for (const cl of this.clouds) {
      cl.x += cl.speed * dt;
      if (cl.x > BUF_W + 20) cl.x = -cl.w - 10;
      const cx = Math.round(cl.x);
      const cy = Math.round(cl.y);
      ctx.fillRect(cx, cy + 3, cl.w, 6);
      ctx.fillRect(cx + 5, cy, cl.w - 10, 5);
    }
  }

  _drawWalls(ctx, theme, st, officeLevel) {
    const wallH = 38;
    const pTop = this._isoToBuf(0, 0);
    const pLeft = this._isoToBuf(0, this.gridRows);
    const pRight = this._isoToBuf(this.gridCols, 0);

    // Tường trái
    ctx.fillStyle = theme.wallL;
    ctx.beginPath();
    ctx.moveTo(pTop.x, pTop.y - wallH);
    ctx.lineTo(pLeft.x, pLeft.y - wallH);
    ctx.lineTo(pLeft.x, pLeft.y);
    ctx.lineTo(pTop.x, pTop.y);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = OUTLINE;
    ctx.lineWidth = 1;
    ctx.stroke();

    // Tường phải
    ctx.fillStyle = theme.wallR;
    ctx.beginPath();
    ctx.moveTo(pTop.x, pTop.y - wallH);
    ctx.lineTo(pRight.x, pRight.y - wallH);
    ctx.lineTo(pRight.x, pRight.y);
    ctx.lineTo(pTop.x, pTop.y);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Cửa sổ sáng dọc 2 tường
    const winCount = officeLevel === 1 ? 2 : 3;
    for (let i = 0; i < winCount; i++) {
      const t1 = 0.14 + i * 0.28;
      const t2 = t1 + 0.18;
      this._drawWallWindow(ctx, pTop, pLeft, t1, t2, wallH - 7, 10);
      this._drawWallWindow(ctx, pTop, pRight, t1, t2, wallH - 7, 10);
    }

    // Đồng hồ treo tường tròn màu xanh lá chuẩn Kairosoft
    const clkX = Math.round(pTop.x - 16);
    const clkY = Math.round(pTop.y - 20);
    ctx.fillStyle = OUTLINE;
    ctx.fillRect(clkX - 4, clkY - 4, 8, 8);
    ctx.fillStyle = '#4ade80';
    ctx.fillRect(clkX - 3, clkY - 3, 6, 6);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(clkX - 2, clkY - 2, 4, 4);
    ctx.fillStyle = OUTLINE;
    ctx.fillRect(clkX, clkY - 2, 1, 2);
    ctx.fillRect(clkX, clkY, 2, 1);

    // Biển tên Công ty gọn trên đỉnh tường
    const name = `${st.studio.name || 'Xưởng Game Việt'} • T${this.currentFloor}`;
    ctx.font = 'bold 8px monospace';
    const tw = Math.max(88, Math.round(ctx.measureText(name).width + 12));
    const sx = Math.round(pTop.x - tw / 2);
    const sy = 2;
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(sx, sy, tw, 13);
    ctx.strokeStyle = '#fbbf24';
    ctx.lineWidth = 1;
    ctx.strokeRect(sx + 0.5, sy + 0.5, tw - 1, 12);
    ctx.fillStyle = '#fef08a';
    ctx.textAlign = 'center';
    ctx.fillText(name, pTop.x, sy + 9);
    ctx.textAlign = 'left';
  }

  _drawWallWindow(ctx, pA, pB, t1, t2, topOff, botOff) {
    const x1 = Math.round(pA.x + (pB.x - pA.x) * t1);
    const y1 = Math.round(pA.y + (pB.y - pA.y) * t1);
    const x2 = Math.round(pA.x + (pB.x - pA.x) * t2);
    const y2 = Math.round(pA.y + (pB.y - pA.y) * t2);

    ctx.fillStyle = '#bae6fd';
    ctx.beginPath();
    ctx.moveTo(x1, y1 - topOff);
    ctx.lineTo(x2, y2 - topOff);
    ctx.lineTo(x2, y2 - botOff);
    ctx.lineTo(x1, y1 - botOff);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = '#475569';
    ctx.lineWidth = 1;
    ctx.stroke();

    // Khung chữ thập trong cửa sổ
    const mx = Math.round((x1 + x2) * 0.5);
    const my = Math.round((y1 + y2) * 0.5);
    ctx.beginPath();
    ctx.moveTo(mx, my - topOff);
    ctx.lineTo(mx, my - botOff);
    ctx.stroke();
  }

  _drawFloor(ctx, theme) {
    const cols = this.gridCols;
    const rows = this.gridRows;
    const hw = this.tileW * 0.5;
    const hh = this.tileH * 0.5;

    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const p = this._isoToBuf(c, r);
        ctx.fillStyle = (r + c) % 2 === 0 ? theme.tileA : theme.tileB;
        ctx.beginPath();
        ctx.moveTo(p.x, p.y);
        ctx.lineTo(p.x + hw, p.y + hh);
        ctx.lineTo(p.x, p.y + this.tileH);
        ctx.lineTo(p.x - hw, p.y + hh);
        ctx.closePath();
        ctx.fill();
      }
    }

    // Viền sàn 3D dày
    const pLeft = this._isoToBuf(0, rows);
    const pBot = this._isoToBuf(cols, rows);
    const pRight = this._isoToBuf(cols, 0);

    ctx.fillStyle = '#64748b';
    ctx.beginPath();
    ctx.moveTo(pLeft.x, pLeft.y);
    ctx.lineTo(pBot.x, pBot.y);
    ctx.lineTo(pBot.x, pBot.y + 7);
    ctx.lineTo(pLeft.x, pLeft.y + 7);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#475569';
    ctx.beginPath();
    ctx.moveTo(pBot.x, pBot.y);
    ctx.lineTo(pRight.x, pRight.y);
    ctx.lineTo(pRight.x, pRight.y + 7);
    ctx.lineTo(pBot.x, pBot.y + 7);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = OUTLINE;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(pLeft.x, pLeft.y);
    ctx.lineTo(pBot.x, pBot.y);
    ctx.lineTo(pRight.x, pRight.y);
    ctx.stroke();
  }

  _drawDeptZones(ctx) {
    for (const z of DEPT_ZONES) {
      const info = DEPT_COLORS[z.dept];
      if (!info) continue;
      const p1 = this._isoToBuf(z.gx, z.gy);
      const p2 = this._isoToBuf(z.gx + z.w, z.gy);
      const p3 = this._isoToBuf(z.gx + z.w, z.gy + z.h);
      const p4 = this._isoToBuf(z.gx, z.gy + z.h);

      ctx.fillStyle = info.rug;
      ctx.beginPath();
      ctx.moveTo(p1.x, p1.y);
      ctx.lineTo(p2.x, p2.y);
      ctx.lineTo(p3.x, p3.y);
      ctx.lineTo(p4.x, p4.y);
      ctx.closePath();
      ctx.fill();
    }
  }

  _enqueueDecor(queue, st, officeLevel) {
    // Luôn có đủ đồ đạc ấm cúng ngay từ Cấp 1 (không bị trống trải)
    queue.push({ kind: 'decor', depth: 1.0, gx: 0.7, gy: 1.2, sprite: this.furniture.getWhiteboardSprite(), ax: 17, ay: 28 });
    queue.push({ kind: 'decor', depth: 2.2, gx: 0.6, gy: 3.2, sprite: this.furniture.getPlantSprite(), ax: 10, ay: 22 });
    queue.push({ kind: 'decor', depth: 4.5, gx: 4.2, gy: 0.6, sprite: this.furniture.getTrophyCabinetSprite(st.studio.gotyTrophies || 0), ax: 18, ay: 22 });
    queue.push({ kind: 'decor', depth: 7.4, gx: 6.8, gy: 0.6, sprite: this.furniture.getBookshelfSprite(), ax: 16, ay: 27 });
    queue.push({ kind: 'decor', depth: 10.6, gx: 0.8, gy: 8.6, sprite: this.furniture.getBoxesSprite(), ax: 13, ay: 18 });

    // Mở rộng thêm nội thất khi lên Văn phòng Cấp 2+
    if (officeLevel >= 2) {
      queue.push({ kind: 'decor', depth: 6.2, gx: 0.7, gy: 5.5, sprite: this.furniture.getVendingSprite(), ax: 13, ay: 29 });
      queue.push({ kind: 'decor', depth: 9.8, gx: 9.2, gy: 0.8, sprite: this.furniture.getPlantSprite(), ax: 10, ay: 22 });
      queue.push({ kind: 'decor', depth: 11.4, gx: 9.5, gy: 2.8, sprite: this.furniture.getBookshelfSprite(), ax: 16, ay: 27 });
    }

    // Khu bàn họp ý tưởng ở góc phải (Cấp 3+)
    if (officeLevel >= 3) {
      queue.push({ kind: 'decor', depth: 15.2, gx: 9.3, gy: 5.8, sprite: this.furniture.getMeetingSetSprite(), ax: 26, ay: 24 });
    }
  }

  _drawWorkstation(ctx, { coord, emp, deptKey, eraIdx, isWorking }) {
    const p = this._isoToBuf(coord.gx, coord.gy);
    const deptCol = DEPT_COLORS[emp?.department || deptKey] || DEPT_COLORS.engineering;
    const screenOn = !!emp && !emp.training;
    const blink = isWorking && (Math.floor(this.time * 4 + coord.gx) % 2 === 0);

    // Điểm ngồi: nhân viên ngồi phía Tây-Bắc (sau-trái) của bàn, mặt hướng Đông-Nam về phía người xem
    const seatX = p.x - 13;
    const seatY = p.y - 6;
    const deskSprite = this.furniture.getDeskSprite(eraIdx, deptCol.trim, screenOn, blink);
    const deskX = Math.round(p.x - 22);
    const deskY = Math.round(p.y - 24);

    if (!emp) {
      // Ghế trống phía sau, rồi tới bàn
      const chairSprite = this.furniture.getChairSprite(deptCol.chair);
      ctx.drawImage(chairSprite, Math.round(seatX - 12), Math.round(seatY - 12));
      ctx.drawImage(deskSprite, deskX, deskY);
      return;
    }

    // 1. Hiệu ứng Bốc lửa Pixel 3 khung hình (nằm sau nhân viên)
    const isOnFire = isWorking && !emp.training && ((emp.morale || 0) >= 85 || emp.isLegendary);
    if (isOnFire) {
      const fireFrame = Math.floor(this.time * 10 + coord.gx);
      const fireSprite = this.furniture.getFireSprite(fireFrame);
      ctx.drawImage(fireSprite, Math.round(seatX - 17), Math.round(seatY - 35));
    }

    // 2. Nhân viên + ghế (vẽ trước bàn để bàn che phần chân)
    const isCelebrating = this.celebrationTimer > 0 && !emp.training;
    const bob = isCelebrating
      ? -Math.abs(Math.round(Math.sin(this.time * 14 + coord.gx * 2) * 3))
      : (isWorking && !emp.training ? Math.round(Math.sin(this.time * 10 + coord.gx * 3) * 1) : 0);
    const activeProj = this.store.getState().activeProject;
    const isVR = !!(activeProj && activeProj.platformIds?.some(pid => this.data?.platformsMap?.get(pid)?.is_vr));
    const staffOpts = { isWorking, isVR, isCelebrating, time: this.time };

    this.sprites.drawSeatedStaff(ctx, emp, seatX, seatY + bob, staffOpts);

    // 3. Bàn + màn hình
    ctx.drawImage(deskSprite, deskX, deskY);

    // 4. Tay gõ phím / giơ tay (vẽ sau bàn để nằm trên mặt bàn)
    this.sprites.drawStaffArms(ctx, emp, seatX, seatY + bob, staffOpts);

    // 5. Nhãn nhỏ HỌC / MỆT
    const labelY = seatY - 38;
    if (emp.training) {
      ctx.fillStyle = '#0284c7';
      ctx.fillRect(seatX - 9, labelY, 18, 7);
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 6px monospace';
      ctx.textAlign = 'center';
      ctx.fillText('HỌC', seatX, labelY + 6);
      ctx.textAlign = 'left';
    } else if ((emp.stamina || 100) < 30) {
      ctx.fillStyle = '#dc2626';
      ctx.fillRect(seatX - 8, labelY, 16, 7);
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 6px monospace';
      ctx.textAlign = 'center';
      ctx.fillText('MỆT', seatX, labelY + 6);
      ctx.textAlign = 'left';
    }

    // 6. Lưu vùng click mở Hồ sơ chi tiết (tọa độ trên buffer 384x216)
    this.staffHitboxes.push({
      empId: emp.id,
      x: seatX - 12,
      y: seatY - 28,
      w: 24,
      h: 34
    });
  }

  _updateAndDrawBubbles(ctx, st, dt, isWorking) {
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
        const pool = (emp.stamina || 100) < 30 ? SPEECH_TIRED : SPEECH_WORK;
        this.bubbles.set(emp.id, {
          text: pool[Math.floor(Math.random() * pool.length)],
          life: 2.5
        });
      }
    }

    for (const [empId, b] of this.bubbles.entries()) {
      const idx = st.staff.findIndex(s => s.id === empId);
      if (idx === -1) continue;
      const emp = st.staff[idx];
      const slot = typeof emp.deskSlot === 'number' ? emp.deskSlot : idx;
      if (Math.floor(slot / DESKS_PER_FLOOR) + 1 !== this.currentFloor) continue;

      const coord = this._getDeskCoord(slot, officeLevel);
      const pos = this._isoToBuf(coord.gx, coord.gy);
      const bx = pos.x - 13;
      const by = pos.y - 36;

      ctx.font = 'bold 7px monospace';
      const w = Math.round(ctx.measureText(b.text).width + 8);
      const rx = Math.round(bx - w / 2);
      const ry = Math.round(by - 10);

      ctx.fillStyle = '#ffffff';
      ctx.fillRect(rx, ry, w, 11);
      ctx.strokeStyle = OUTLINE;
      ctx.lineWidth = 1;
      ctx.strokeRect(rx + 0.5, ry + 0.5, w - 1, 10);

      ctx.fillStyle = '#0f172a';
      ctx.textAlign = 'center';
      ctx.fillText(b.text, bx, ry + 8);
      ctx.textAlign = 'left';
    }
  }

  _updateAndDrawFloaters(ctx, dt) {
    for (let i = this.floaters.length - 1; i >= 0; i--) {
      const f = this.floaters[i];
      f.y += f.vy * dt;
      f.life -= dt;
      if (f.life <= 0) {
        this.floaters.splice(i, 1);
        continue;
      }

      const alpha = Math.min(1, f.life / 0.45);
      ctx.save();
      ctx.globalAlpha = alpha;
      const fx = Math.round(f.x);
      const fy = Math.round(f.y);

      this._drawPillarPixelIcon(ctx, fx - 10, fy - 7, f.pillar);

      ctx.font = 'bold 9px monospace';
      ctx.lineWidth = 2;
      ctx.strokeStyle = OUTLINE;
      ctx.strokeText(f.text, fx, fy);
      ctx.fillStyle = '#ffffff';
      ctx.fillText(f.text, fx, fy);
      ctx.restore();
    }
  }

  _drawPillarPixelIcon(ctx, x, y, pillar) {
    ctx.strokeStyle = OUTLINE;
    ctx.lineWidth = 1;
    if (pillar === 'code') {
      ctx.fillStyle = '#3b82f6';
      ctx.fillRect(x, y, 7, 7);
      ctx.strokeRect(x + 0.5, y + 0.5, 6, 6);
      ctx.fillStyle = '#e2e8f0';
      ctx.fillRect(x + 2, y + 1, 3, 3);
    } else if (pillar === 'art') {
      ctx.fillStyle = '#f472b6';
      ctx.fillRect(x, y + 1, 7, 6);
      ctx.strokeRect(x + 0.5, y + 1.5, 6, 5);
      ctx.fillStyle = '#fef08a';
      ctx.fillRect(x + 2, y + 3, 2, 2);
    } else if (pillar === 'design') {
      ctx.fillStyle = '#facc15';
      ctx.fillRect(x, y + 1, 8, 5);
      ctx.strokeRect(x + 0.5, y + 1.5, 7, 4);
      ctx.fillStyle = '#ef4444';
      ctx.fillRect(x + 5, y + 3, 2, 2);
    } else if (pillar === 'audio') {
      ctx.fillStyle = '#a855f7';
      ctx.fillRect(x + 3, y, 2, 6);
      ctx.fillRect(x + 3, y, 4, 2);
      ctx.fillRect(x + 1, y + 4, 3, 3);
    } else {
      ctx.fillStyle = '#4ade80';
      ctx.fillRect(x + 1, y + 1, 6, 6);
      ctx.strokeRect(x + 1.5, y + 1.5, 5, 5);
    }
  }

  triggerCelebration(title = '🎉 CHÚC MỪNG!', intensity = 1) {
    this.celebrationTimer = intensity >= 2 ? 6.0 : 4.5;
    this.celebrationBanner = title;
    this.celebrationNextBurst = 0;

    const colors = ['#facc15', '#ef4444', '#38bdf8', '#4ade80', '#f472b6', '#a855f7'];
    const count = intensity >= 2 ? 55 : 32;
    for (let i = 0; i < count; i++) {
      this.particles.push({
        kind: 'confetti',
        x: Math.random() * BUF_W,
        y: -6 - Math.random() * 60,
        vx: (Math.random() - 0.5) * 28,
        vy: 30 + Math.random() * 35,
        color: colors[i % colors.length],
        size: 2,
        life: 3.5 + Math.random() * 2.0
      });
    }

    const st = this.store.getState();
    const cheers = ['Hoan hô!', 'Tuyệt đỉnh!', 'Cháy quá!', 'Đỉnh cao!'];
    st.staff.slice(0, 3).forEach((emp, idx) => {
      if (!emp.training) {
        this.bubbles.set(emp.id, { text: cheers[idx % cheers.length], life: 3.2 });
      }
    });
  }

  _spawnFireworkBurst() {
    const cx = BUF_W * (0.18 + Math.random() * 0.64);
    const cy = BUF_H * (0.12 + Math.random() * 0.28);
    const palette = ['#facc15', '#fb7185', '#38bdf8', '#4ade80', '#c084fc', '#fb923c'];
    const baseCol = palette[Math.floor(Math.random() * palette.length)];
    const rays = 14;
    for (let i = 0; i < rays; i++) {
      const ang = (Math.PI * 2 * i) / rays + (Math.random() * 0.15);
      const spd = 25 + Math.random() * 40;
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

  _updateAndDrawCelebration(ctx, dt) {
    if (this.celebrationTimer > 0) {
      this.celebrationTimer = Math.max(0, this.celebrationTimer - dt);
      this.celebrationNextBurst -= dt;
      if (this.celebrationNextBurst <= 0) {
        this._spawnFireworkBurst();
        this.celebrationNextBurst = 0.55 + Math.random() * 0.35;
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
        p.vy += 55 * dt;
        p.vx *= 0.98;
      } else {
        p.x += (p.vx + Math.sin(this.time * 6 + i) * 10) * dt;
        p.y += p.vy * dt;
      }

      ctx.save();
      ctx.globalAlpha = Math.min(1, p.life / 0.35);
      ctx.fillStyle = p.color;
      ctx.fillRect(Math.round(p.x), Math.round(p.y), p.size, p.size);
      ctx.restore();
    }

    if (this.celebrationTimer > 0 && this.celebrationBanner) {
      ctx.save();
      ctx.font = 'bold 8px monospace';
      const tw = Math.max(130, Math.round(ctx.measureText(this.celebrationBanner).width + 16));
      const bx = Math.round((BUF_W - tw) / 2);
      const by = 18;
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(bx, by, tw, 15);
      ctx.strokeStyle = '#facc15';
      ctx.lineWidth = 1;
      ctx.strokeRect(bx + 0.5, by + 0.5, tw - 1, 14);
      ctx.fillStyle = '#fef08a';
      ctx.textAlign = 'center';
      ctx.fillText(this.celebrationBanner, BUF_W / 2, by + 10);
      ctx.restore();
    }
  }
}