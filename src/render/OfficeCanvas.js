// src/render/OfficeCanvas.js (v3.3.1 — Văn phòng Isometric 2.5D tự co giãn tỷ lệ + 5 Thảm phân khu + Bố cục thoáng + Pháo hoa Ăn mừng)
import { StaffSpriteFactory } from './StaffSpriteFactory.js';

export const DESKS_PER_FLOOR = 15;

const OUTLINE = '#141622';

const DEPT_COLORS = {
  engineering: { trim: '#38bdf8', label: 'Lập trình' },
  art:         { trim: '#f472b6', label: 'Đồ họa' },
  design:      { trim: '#fbbf24', label: 'Thiết kế' },
  audio:       { trim: '#a78bfa', label: 'Âm thanh' },
  qa:          { trim: '#4ade80', label: 'Kiểm thử' }
};

const FLOOR_THEMES = {
  1: { tileA: '#cbd5e1', tileB: '#bfcbd9', wallL: '#e2e8f0', wallR: '#cbd5e1', skyTop: '#7dd3fc', skyBot: '#bae6fd' }, // Gara
  2: { tileA: '#dcfce7', tileB: '#bbf7d0', wallL: '#f8fafc', wallR: '#e2e8f0', skyTop: '#60a5fa', skyBot: '#bae6fd' }, // Văn phòng Thuê
  3: { tileA: '#fef3c7', tileB: '#fde68a', wallL: '#fffbeb', wallR: '#fef3c7', skyTop: '#38bdf8', skyBot: '#e0f2fe' }, // Tầng Cao ốc
  4: { tileA: '#e0f2fe', tileB: '#bae6fd', wallL: '#f8fafc', wallR: '#e2e8f0', skyTop: '#2563eb', skyBot: '#93c5fd' }  // Studio Campus
};

const SPEECH_WORK = ['Tuyệt vời!', 'Đột phá!', 'Cháy quá!', 'Code mượt!', 'Sạch Bug!', 'Ý tưởng hay!'];
const SPEECH_TIRED = ['Buồn ngủ quá...', 'Cần cà phê...', 'Mỏi tay rồi...'];

// Tọa độ lưới (gx, gy) cho 15 bàn / tầng — xếp dọc theo gy để ghế không đè bàn kế bên
const CLUSTER_DESK_COORDS = [
  // Hàng trên — 3 cụm (Lập trình, Đồ họa, Thiết kế)
  { gx: 2.0, gy: 2.0 }, { gx: 2.0, gy: 3.5 }, { gx: 2.0, gy: 5.0 }, // Lập trình (0-2)
  { gx: 5.0, gy: 2.0 }, { gx: 5.0, gy: 3.5 }, { gx: 5.0, gy: 5.0 }, // Đồ họa (3-5)
  { gx: 8.0, gy: 2.0 }, { gx: 8.0, gy: 3.5 }, { gx: 8.0, gy: 5.0 }, // Thiết kế (6-8)

  // Hàng dưới — 2 cụm (Âm thanh, Kiểm thử QA) cách lối đi giữa rộng rãi
  { gx: 3.0, gy: 7.4 }, { gx: 3.0, gy: 8.9 }, { gx: 3.0, gy: 10.4 }, // Âm thanh (9-11)
  { gx: 7.0, gy: 7.4 }, { gx: 7.0, gy: 8.9 }, { gx: 7.0, gy: 10.4 }  // Kiểm thử QA (12-14)
];

// Tọa độ 5 bàn cho Gara (Cấp 1) — chia 2 dãy thoáng ở giữa phòng
const GARAGE_DESK_COORDS = [
  { gx: 3.2, gy: 3.0 }, { gx: 3.2, gy: 5.0 }, { gx: 3.2, gy: 7.0 },
  { gx: 6.8, gy: 3.8 }, { gx: 6.8, gy: 6.0 }
];

// Vùng thảm phân khu cho 5 phòng ban (hiện từ Văn phòng Cấp 2+)
const DEPT_ZONES = [
  { dept: 'engineering', gx: 1.2, gy: 1.4, w: 2.2, h: 4.4, color: 'rgba(56, 189, 248, 0.16)' },
  { dept: 'art',         gx: 4.2, gy: 1.4, w: 2.2, h: 4.4, color: 'rgba(244, 114, 182, 0.16)' },
  { dept: 'design',      gx: 7.2, gy: 1.4, w: 2.2, h: 4.4, color: 'rgba(251, 191, 36, 0.18)' },
  { dept: 'audio',       gx: 2.2, gy: 6.8, w: 2.2, h: 4.4, color: 'rgba(167, 139, 250, 0.16)' },
  { dept: 'qa',          gx: 6.2, gy: 6.8, w: 2.2, h: 4.4, color: 'rgba(74, 222, 128, 0.16)' }
];

export class OfficeCanvas {
  constructor(canvasEl, store, bus, data) {
    this.canvas = canvasEl;
    this.ctx = canvasEl.getContext('2d');
    this.store = store;
    this.bus = bus;
    this.data = data;

    this.sprites = new StaffSpriteFactory();
    this.currentFloor = 1;
    this.time = 0;
    this._pendingDt = null;

    this.tileW = 46;
    this.tileH = 23;
    this.gridCols = 12;
    this.gridRows = 12;

    this.staffHitboxes = [];
    this.floaters = [];
    this.bubbles = new Map();

    // Hiệu ứng ăn mừng (Pháo hoa, Pháo giấy & Băng rôn)
    this.celebrationTimer = 0;
    this.celebrationBanner = '';
    this.celebrationNextBurst = 0;
    this.particles = [];

    this.clouds = [
      { x: 60, y: 26, w: 64, speed: 6 },
      { x: 260, y: 18, w: 86, speed: 4.5 },
      { x: 520, y: 34, w: 58, speed: 7 },
      { x: 760, y: 20, w: 74, speed: 5 }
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

  _bindEvents() {
    this.canvas.addEventListener('click', (e) => {
      const rect = this.canvas.getBoundingClientRect();
      const scaleX = this.canvas.width / rect.width;
      const scaleY = this.canvas.height / rect.height;
      const mx = (e.clientX - rect.left) * scaleX;
      const my = (e.clientY - rect.top) * scaleY;

      for (let i = this.staffHitboxes.length - 1; i >= 0; i--) {
        const hb = this.staffHitboxes[i];
        if (mx >= hb.x && mx <= hb.x + hb.w && my >= hb.y && my <= hb.y + hb.h) {
          this.bus.emit('STAFF_CLICKED', hb.empId);
          return;
        }
      }
    });

    this.canvas.addEventListener('mousemove', (e) => {
      const rect = this.canvas.getBoundingClientRect();
      const scaleX = this.canvas.width / rect.width;
      const scaleY = this.canvas.height / rect.height;
      const mx = (e.clientX - rect.left) * scaleX;
      const my = (e.clientY - rect.top) * scaleY;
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

  _updateIsoMetrics() {
    const W = this.canvas.width || 800;
    const H = this.canvas.height || 460;
    const maxTileWByWidth = Math.floor((W * 0.88) / this.gridCols);
    const maxTileWByHeight = Math.floor(((H - 110) * 2) / this.gridRows);
    const rawW = Math.max(36, Math.min(64, maxTileWByWidth, maxTileWByHeight));
    this.tileW = rawW - (rawW % 2);
    this.tileH = this.tileW / 2;
  }

  _getOrigin() {
    const W = this.canvas.width;
    const H = this.canvas.height;
    const diamondH = this.gridRows * this.tileH;
    const wallH = 68;
    const topMargin = Math.max(wallH + 14, Math.round((H - diamondH) * 0.5 + 18));
    return {
      ox: Math.round(W * 0.5),
      oy: topMargin
    };
  }

  _isoToScreen(gx, gy) {
    const { ox, oy } = this._getOrigin();
    return {
      x: Math.round(ox + (gx - gy) * (this.tileW * 0.5)),
      y: Math.round(oy + (gx + gy) * (this.tileH * 0.5))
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
      const pos = this._isoToScreen(coord.gx, coord.gy);
      this.floaters.push({
        x: pos.x + (Math.random() * 18 - 9),
        y: pos.y - 34,
        vy: -26,
        life: 1.5,
        maxLife: 1.5,
        pillar,
        text: `+${Math.round(amount)}`
      });
    };

    if (payload && typeof payload === 'object') {
      if (payload.pillar && payload.amount) {
        const emp = floorStaff.find(s => s.id === payload.staffId) || floorStaff[Math.floor(Math.random() * floorStaff.length)];
        addFloater(payload.pillar, payload.amount, emp);
      } else {
        const pillars = ['code', 'art', 'design', 'audio', 'qa'];
        pillars.forEach(p => {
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

    if (this.floaters.length > 36) this.floaters.splice(0, this.floaters.length - 36);
  }

  // Hỗ trợ đủ update(dt), draw(dt) và render(dt) cho GameLoop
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

    const ctx = this.ctx;
    const W = this.canvas.width;
    const H = this.canvas.height;
    ctx.imageSmoothingEnabled = false;
    this._updateIsoMetrics();

    const theme = FLOOR_THEMES[officeLevel] || FLOOR_THEMES[1];

    // 1. Nền trời xanh & mây trôi Kairosoft
    this._drawSky(ctx, W, H, theme, safeDt);

    // 2. Sàn Isometric kẻ ô, 2 tường cửa sổ & Thảm phân khu phòng ban
    this._drawWalls(ctx, theme, st, officeLevel);
    this._drawFloor(ctx, theme);
    if (officeLevel >= 2) this._drawDeptZones(ctx);

    // 3. Nội thất văn phòng theo Cấp
    this._drawOfficeDecor(ctx, st, officeLevel);

    // 4. Chuẩn bị danh sách vẽ có chiều sâu (Bàn + Nhân viên)
    this.staffHitboxes = [];
    const renderQueue = [];
    const totalSlotsOnFloor = officeLevel <= 1 ? 5 : DESKS_PER_FLOOR;
    const startSlot = (this.currentFloor - 1) * DESKS_PER_FLOOR;
    const eraIdx = st.clock.eraIndex || 0;
    const isWorking = !!st.activeProject || (st.activeContracts && st.activeContracts.length > 0);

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

      renderQueue.push({
        depth: coord.gx + coord.gy,
        coord,
        emp,
        deptKey,
        eraIdx,
        isWorking
      });
    }

    renderQueue.sort((a, b) => a.depth - b.depth);

    for (const item of renderQueue) {
      this._drawWorkstation(ctx, item);
    }

    // 5. Bong bóng thoại, Điểm bay kèm icon pixel & Hiệu ứng Ăn mừng
    this._updateAndDrawBubbles(ctx, st, safeDt, isWorking);
    this._updateAndDrawFloaters(ctx, safeDt);
    this._updateAndDrawCelebration(ctx, W, H, safeDt);
  }

  _drawSky(ctx, W, H, theme, dt) {
    const grad = ctx.createLinearGradient(0, 0, 0, H);
    grad.addColorStop(0, theme.skyTop);
    grad.addColorStop(1, theme.skyBot);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, W, H);

    ctx.fillStyle = 'rgba(255, 255, 255, 0.72)';
    for (const cl of this.clouds) {
      cl.x += cl.speed * dt;
      if (cl.x > W + 40) cl.x = -cl.w - 20;
      const cx = Math.round(cl.x);
      const cy = Math.round(cl.y);
      ctx.fillRect(cx, cy + 6, cl.w, 10);
      ctx.fillRect(cx + 10, cy, cl.w - 20, 8);
      ctx.fillRect(cx + 18, cy - 4, cl.w - 38, 6);
    }
  }

  _drawFloor(ctx, theme) {
    const cols = this.gridCols;
    const rows = this.gridRows;

    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const p = this._isoToScreen(c, r);
        const hw = this.tileW * 0.5;
        const hh = this.tileH * 0.5;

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

    // Viền nền sàn 3D dày phía dưới
    const pLeft = this._isoToScreen(0, rows);
    const pBot = this._isoToScreen(cols, rows);
    const pRight = this._isoToScreen(cols, 0);

    ctx.fillStyle = '#475569';
    ctx.beginPath();
    ctx.moveTo(pLeft.x, pLeft.y);
    ctx.lineTo(pBot.x, pBot.y);
    ctx.lineTo(pBot.x, pBot.y + 12);
    ctx.lineTo(pLeft.x, pLeft.y + 12);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#334155';
    ctx.beginPath();
    ctx.moveTo(pBot.x, pBot.y);
    ctx.lineTo(pRight.x, pRight.y);
    ctx.lineTo(pRight.x, pRight.y + 12);
    ctx.lineTo(pBot.x, pBot.y + 12);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = OUTLINE;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(pLeft.x, pLeft.y);
    ctx.lineTo(pBot.x, pBot.y);
    ctx.lineTo(pRight.x, pRight.y);
    ctx.stroke();
  }

_drawDeptZones(ctx) {
    for (const z of DEPT_ZONES) {
      const p1 = this._isoToScreen(z.gx, z.gy);
      const p2 = this._isoToScreen(z.gx + z.w, z.gy);
      const p3 = this._isoToScreen(z.gx + z.w, z.gy + z.h);
      const p4 = this._isoToScreen(z.gx, z.gy + z.h);

      // Vẽ thảm phân khu
      ctx.fillStyle = z.color;
      ctx.beginPath();
      ctx.moveTo(p1.x, p1.y);
      ctx.lineTo(p2.x, p2.y);
      ctx.lineTo(p3.x, p3.y);
      ctx.lineTo(p4.x, p4.y);
      ctx.closePath();
      ctx.fill();

      ctx.strokeStyle = 'rgba(15, 23, 42, 0.16)';
      ctx.lineWidth = 1;
      ctx.stroke();

      // Nhãn tên nhỏ nằm gọn ngay mép trước của thảm (không bị bàn ghế che)
      const deptInfo = DEPT_COLORS[z.dept];
      if (deptInfo) {
        const lx = Math.round((p3.x + p4.x) * 0.5);
        const ly = Math.round((p3.y + p4.y) * 0.5);

        ctx.save();
        ctx.font = 'bold 9px monospace';
        const textW = ctx.measureText(deptInfo.label).width;
        const boxW = Math.round(textW + 16);
        const boxH = 14;
        const bx = Math.round(lx - boxW / 2);
        const by = Math.round(ly - boxH / 2);

        // Nền tối viền màu phòng ban
        ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
        ctx.fillRect(bx, by, boxW, boxH);
        ctx.strokeStyle = deptInfo.trim;
        ctx.lineWidth = 1;
        ctx.strokeRect(bx + 0.5, by + 0.5, boxW - 1, boxH - 1);

        // Chấm màu nhận diện bên trái chữ
        ctx.fillStyle = deptInfo.trim;
        ctx.fillRect(bx + 4, by + 5, 4, 4);

        // Tên phòng ban
        ctx.fillStyle = '#f8fafc';
        ctx.textAlign = 'left';
        ctx.fillText(deptInfo.label, bx + 11, by + 10);
        ctx.restore();
      }
    }
  }

  _drawWalls(ctx, theme, st, officeLevel) {
    const wallH = 68;
    const pTop = this._isoToScreen(0, 0);
    const pLeft = this._isoToScreen(0, this.gridRows);
    const pRight = this._isoToScreen(this.gridCols, 0);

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
    ctx.lineWidth = 1.5;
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
      const t1 = 0.16 + i * 0.26;
      const t2 = t1 + 0.17;
      this._drawWallWindow(ctx, pTop, pLeft, t1, t2, wallH - 14, 18);
      this._drawWallWindow(ctx, pTop, pRight, t1, t2, wallH - 14, 18);
    }

    // Biển tên Công ty gắn trên góc tường trên cùng
    const signX = pTop.x;
    const signY = pTop.y - wallH + 14;
    const name = `${st.studio.name || 'Xưởng Game Việt'} • Tầng ${this.currentFloor}`;
    ctx.font = 'bold 11px monospace';
    const tw = Math.max(120, ctx.measureText(name).width + 20);
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(Math.round(signX - tw / 2), signY - 12, Math.round(tw), 20);
    ctx.strokeStyle = '#fbbf24';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(Math.round(signX - tw / 2) + 0.5, signY - 11.5, Math.round(tw) - 1, 19);
    ctx.fillStyle = '#fef08a';
    ctx.textAlign = 'center';
    ctx.fillText(name, signX, signY + 2);
    ctx.textAlign = 'left';
  }

  _drawWallWindow(ctx, pA, pB, t1, t2, topOff, botOff) {
    const x1 = pA.x + (pB.x - pA.x) * t1;
    const y1 = pA.y + (pB.y - pA.y) * t1;
    const x2 = pA.x + (pB.x - pA.x) * t2;
    const y2 = pA.y + (pB.y - pA.y) * t2;

    ctx.fillStyle = '#bae6fd';
    ctx.beginPath();
    ctx.moveTo(x1, y1 - topOff);
    ctx.lineTo(x2, y2 - topOff);
    ctx.lineTo(x2, y2 - botOff);
    ctx.lineTo(x1, y1 - botOff);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = '#475569';
    ctx.lineWidth = 1.2;
    ctx.stroke();

    const mx = (x1 + x2) * 0.5;
    const my = (y1 + y2) * 0.5;
    ctx.beginPath();
    ctx.moveTo(mx, my - topOff);
    ctx.lineTo(mx, my - botOff);
    ctx.stroke();
  }

  _drawOfficeDecor(ctx, st, officeLevel) {
    // 1. Bảng trắng tiến độ ở tường trái
    const wb = this._isoToScreen(1.2, 0.5);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(wb.x - 18, wb.y - 44, 34, 22);
    ctx.strokeStyle = OUTLINE;
    ctx.lineWidth = 1.2;
    ctx.strokeRect(wb.x - 18, wb.y - 44, 34, 22);
    ctx.fillStyle = '#ef4444';
    ctx.fillRect(wb.x - 14, wb.y - 38, 12, 3);
    ctx.fillStyle = '#3b82f6';
    ctx.fillRect(wb.x - 14, wb.y - 32, 22, 3);
    ctx.fillStyle = '#22c55e';
    ctx.fillRect(wb.x - 14, wb.y - 27, 17, 3);

    // 2. Chậu cây xanh ở góc phòng
    this._drawPlant(ctx, 0.6, 1.8);
    if (officeLevel >= 2) this._drawPlant(ctx, 10.8, 1.2);
    if (officeLevel >= 3) this._drawPlant(ctx, 0.8, 10.2);

    // 3. Máy bán nước tự động đỏ đặc trưng Kairosoft (Cấp 2+)
    if (officeLevel >= 2) {
      const vm = this._isoToScreen(0.8, 5.2);
      this._isoBox(ctx, vm.x, vm.y, 12, 6, 28, '#ef4444', '#dc2626', '#991b1b');
      ctx.fillStyle = '#fef08a';
      ctx.fillRect(vm.x - 6, vm.y - 24, 9, 10);
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(vm.x - 6, vm.y - 10, 9, 5);
    }

    // 4. Tủ trưng bày Cúp GOTY ở tường phải
    const shelf = this._isoToScreen(5.2, 0.6);
    this._isoBox(ctx, shelf.x, shelf.y, 20, 8, 14, '#b45309', '#92400e', '#78350f');
    const trophies = Math.min(5, st.studio.gotyTrophies || 0);
    for (let i = 0; i < trophies; i++) {
      const tx = shelf.x - 12 + i * 6;
      const ty = shelf.y - 20 + i * 1.5;
      ctx.fillStyle = '#facc15';
      ctx.fillRect(tx, ty, 4, 5);
      ctx.fillStyle = '#eab308';
      ctx.fillRect(tx + 1, ty + 5, 2, 3);
      ctx.strokeStyle = OUTLINE;
      ctx.lineWidth = 0.8;
      ctx.strokeRect(tx, ty, 4, 5);
    }

    // 5. Khu tiếp khách Sofa ở góc phải thoáng (Cấp 3+)
    if (officeLevel >= 3) {
      const sf = this._isoToScreen(9.8, 3.2);
      this._isoBox(ctx, sf.x, sf.y, 16, 8, 9, '#92400e', '#78350f', '#451a03');
      this._isoBox(ctx, sf.x + 12, sf.y + 10, 12, 6, 6, '#e2e8f0', '#cbd5e1', '#94a3b8');
    }
  }

  _drawPlant(ctx, gx, gy) {
    const p = this._isoToScreen(gx, gy);
    this._isoBox(ctx, p.x, p.y, 7, 4, 8, '#b45309', '#92400e', '#78350f');
    ctx.fillStyle = '#16a34a';
    ctx.fillRect(p.x - 7, p.y - 20, 14, 10);
    ctx.fillStyle = '#22c55e';
    ctx.fillRect(p.x - 5, p.y - 24, 10, 8);
    ctx.strokeStyle = OUTLINE;
    ctx.lineWidth = 1;
    ctx.strokeRect(p.x - 7, p.y - 20, 14, 10);
  }

  _drawWorkstation(ctx, { coord, emp, deptKey, eraIdx, isWorking }) {
    const p = this._isoToScreen(coord.gx, coord.gy);
    const deptCol = DEPT_COLORS[emp?.department || deptKey] || DEPT_COLORS.engineering;

    // 1. Bàn làm việc Isometric
    this._isoBox(ctx, p.x, p.y, 18, 9, 11, '#f1f5f9', '#cbd5e1', '#94a3b8');
    ctx.fillStyle = deptCol.trim;
    ctx.fillRect(p.x - 14, p.y - 10, 10, 2);

    // 2. Màn hình máy tính (tiến hóa từ CRT dày sang màn hình phẳng LED)
    const isRetro = eraIdx <= 2;
    const screenOn = !!emp && !emp.training;
    const scrGlow = screenOn
      ? (isWorking ? (Math.floor(this.time * 4) % 2 === 0 ? '#38bdf8' : '#7dd3fc') : '#60a5fa')
      : '#1e293b';

    if (isRetro) {
      this._isoBox(ctx, p.x - 4, p.y - 12, 7, 5, 10, '#e2e8f0', '#cbd5e1', '#94a3b8');
      ctx.fillStyle = scrGlow;
      ctx.fillRect(p.x - 2, p.y - 20, 7, 6);
    } else {
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(p.x - 5, p.y - 24, 13, 10);
      ctx.strokeStyle = OUTLINE;
      ctx.lineWidth = 1;
      ctx.strokeRect(p.x - 5, p.y - 24, 13, 10);
      ctx.fillStyle = scrGlow;
      ctx.fillRect(p.x - 3, p.y - 22, 9, 6);
    }

    // 3. Ghế xoay & Nhân viên
    const chairX = p.x + 11;
    const chairY = p.y + 6;

    if (!emp) {
      this._isoBox(ctx, chairX, chairY, 6, 3, 6, '#64748b', '#475569', '#334155');
      return;
    }

    // Hiệu ứng Bốc lửa (On Fire) khi Hài lòng >= 85% hoặc Huyền thoại đang làm dự án
    const isOnFire = isWorking && !emp.training && ((emp.morale || 0) >= 85 || emp.isLegendary);
    if (isOnFire) {
      this._drawFireAura(ctx, chairX, chairY - 6);
    }

    // Vẽ nhân viên Chibi chuẩn Kairosoft đồng bộ với ảnh chân dung
    const isCelebrating = this.celebrationTimer > 0 && !emp.training;
    const bob = isCelebrating
      ? -Math.abs(Math.round(Math.sin(this.time * 14 + coord.gx * 2) * 4))
      : (isWorking && !emp.training ? Math.round(Math.sin(this.time * 10 + coord.gx * 3) * 1.5) : 0);
    const activeProj = this.store.getState().activeProject;
    const isVR = !!(activeProj && activeProj.platformIds?.some(pid => this.data?.platformsMap?.get(pid)?.is_vr));

    this.sprites.drawSeatedStaff(ctx, emp, chairX, chairY - 4 + bob, {
      isWorking,
      isVR,
      isCelebrating,
      time: this.time
    });

    // Thanh nhỏ báo đang đi học hoặc mệt
    if (emp.training) {
      ctx.fillStyle = '#0284c7';
      ctx.fillRect(chairX - 10, chairY - 36, 20, 9);
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 7px monospace';
      ctx.textAlign = 'center';
      ctx.fillText('HỌC', chairX, chairY - 29);
      ctx.textAlign = 'left';
    } else if ((emp.stamina || 100) < 30) {
      ctx.fillStyle = '#dc2626';
      ctx.fillRect(chairX - 8, chairY - 36, 16, 9);
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 7px monospace';
      ctx.textAlign = 'center';
      ctx.fillText('MỆT', chairX, chairY - 29);
      ctx.textAlign = 'left';
    }

    // Lưu vùng click mở Hồ sơ chi tiết
    this.staffHitboxes.push({
      empId: emp.id,
      x: chairX - 16,
      y: chairY - 34,
      w: 32,
      h: 40
    });
  }

  _drawFireAura(ctx, x, y) {
    const f = Math.sin(this.time * 14 + x) * 3;
    ctx.save();
    ctx.globalAlpha = 0.85;
    ctx.fillStyle = '#ef4444';
    ctx.beginPath();
    ctx.moveTo(x - 14, y + 6);
    ctx.quadraticCurveTo(x - 16, y - 16, x - 3, y - 34 + f);
    ctx.quadraticCurveTo(x + 6, y - 20, x + 10, y - 30 - f);
    ctx.quadraticCurveTo(x + 16, y - 10, x + 14, y + 6);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#facc15';
    ctx.beginPath();
    ctx.moveTo(x - 8, y + 4);
    ctx.quadraticCurveTo(x - 9, y - 10, x, y - 24 - f * 0.7);
    ctx.quadraticCurveTo(x + 9, y - 10, x + 8, y + 4);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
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
          life: 2.6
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
      const pos = this._isoToScreen(coord.gx, coord.gy);
      const bx = pos.x + 12;
      const by = pos.y - 42;

      ctx.font = 'bold 10px sans-serif';
      const w = ctx.measureText(b.text).width + 12;
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(Math.round(bx - w / 2), by - 14, Math.round(w), 16);
      ctx.strokeStyle = OUTLINE;
      ctx.lineWidth = 1.2;
      ctx.strokeRect(Math.round(bx - w / 2), by - 14, Math.round(w), 16);

      ctx.fillStyle = '#0f172a';
      ctx.textAlign = 'center';
      ctx.fillText(b.text, bx, by - 3);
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

      const alpha = Math.min(1, f.life / 0.5);
      ctx.save();
      ctx.globalAlpha = alpha;
      const fx = Math.round(f.x);
      const fy = Math.round(f.y);

      this._drawPillarPixelIcon(ctx, fx - 14, fy - 9, f.pillar);

      ctx.font = 'bold 12px monospace';
      ctx.lineWidth = 3;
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
      ctx.fillRect(x, y, 10, 10);
      ctx.strokeRect(x, y, 10, 10);
      ctx.fillStyle = '#e2e8f0';
      ctx.fillRect(x + 2, y + 1, 6, 4);
    } else if (pillar === 'art') {
      ctx.fillStyle = '#f472b6';
      ctx.fillRect(x, y + 1, 10, 8);
      ctx.strokeRect(x, y + 1, 10, 8);
      ctx.fillStyle = '#fef08a';
      ctx.fillRect(x + 2, y + 3, 2, 2);
      ctx.fillStyle = '#38bdf8';
      ctx.fillRect(x + 6, y + 3, 2, 2);
    } else if (pillar === 'design') {
      ctx.fillStyle = '#facc15';
      ctx.fillRect(x, y + 2, 11, 7);
      ctx.strokeRect(x, y + 2, 11, 7);
      ctx.fillStyle = OUTLINE;
      ctx.fillRect(x + 2, y + 5, 3, 1);
      ctx.fillStyle = '#ef4444';
      ctx.fillRect(x + 7, y + 4, 2, 2);
    } else if (pillar === 'audio') {
      ctx.fillStyle = '#a855f7';
      ctx.fillRect(x + 4, y, 2, 8);
      ctx.fillRect(x + 4, y, 5, 2);
      ctx.fillRect(x + 1, y + 6, 4, 4);
    } else {
      ctx.fillStyle = '#4ade80';
      ctx.fillRect(x + 1, y + 1, 7, 7);
      ctx.strokeRect(x + 1, y + 1, 7, 7);
    }
  }

  _isoBox(ctx, cx, cy, rx, ry, h, topCol, leftCol, rightCol) {
    ctx.fillStyle = topCol;
    ctx.beginPath();
    ctx.moveTo(cx, cy - ry - h);
    ctx.lineTo(cx + rx, cy - h);
    ctx.lineTo(cx, cy + ry - h);
    ctx.lineTo(cx - rx, cy - h);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = leftCol;
    ctx.beginPath();
    ctx.moveTo(cx - rx, cy - h);
    ctx.lineTo(cx, cy + ry - h);
    ctx.lineTo(cx, cy + ry);
    ctx.lineTo(cx - rx, cy);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = rightCol;
    ctx.beginPath();
    ctx.moveTo(cx + rx, cy - h);
    ctx.lineTo(cx, cy + ry - h);
    ctx.lineTo(cx, cy + ry);
    ctx.lineTo(cx + rx, cy);
    ctx.closePath();
    ctx.fill();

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

  triggerCelebration(title = '🎉 CHÚC MỪNG!', intensity = 1) {
    this.celebrationTimer = intensity >= 2 ? 6.0 : 4.5;
    this.celebrationBanner = title;
    this.celebrationNextBurst = 0;

    const W = this.canvas.width;
    const colors = ['#facc15', '#ef4444', '#38bdf8', '#4ade80', '#f472b6', '#a855f7'];
    const count = intensity >= 2 ? 70 : 40;
    for (let i = 0; i < count; i++) {
      this.particles.push({
        kind: 'confetti',
        x: Math.random() * W,
        y: -10 - Math.random() * 120,
        vx: (Math.random() - 0.5) * 45,
        vy: 55 + Math.random() * 65,
        color: colors[i % colors.length],
        size: 3 + (i % 3),
        life: 3.5 + Math.random() * 2.5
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

  _spawnFireworkBurst(W, H) {
    const cx = W * (0.18 + Math.random() * 0.64);
    const cy = H * (0.12 + Math.random() * 0.30);
    const palette = ['#facc15', '#fb7185', '#38bdf8', '#4ade80', '#c084fc', '#fb923c'];
    const baseCol = palette[Math.floor(Math.random() * palette.length)];
    const rays = 18;
    for (let i = 0; i < rays; i++) {
      const ang = (Math.PI * 2 * i) / rays + (Math.random() * 0.15);
      const spd = 45 + Math.random() * 75;
      this.particles.push({
        kind: 'spark',
        x: cx,
        y: cy,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd,
        color: i % 3 === 0 ? '#ffffff' : baseCol,
        size: 3,
        life: 0.9 + Math.random() * 0.45
      });
    }
  }

  _updateAndDrawCelebration(ctx, W, H, dt) {
    if (this.celebrationTimer > 0) {
      this.celebrationTimer = Math.max(0, this.celebrationTimer - dt);
      this.celebrationNextBurst -= dt;
      if (this.celebrationNextBurst <= 0) {
        this._spawnFireworkBurst(W, H);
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
        p.vy += 95 * dt;
        p.vx *= 0.98;
      } else {
        p.x += (p.vx + Math.sin(this.time * 6 + i) * 18) * dt;
        p.y += p.vy * dt;
      }

      ctx.save();
      ctx.globalAlpha = Math.min(1, p.life / 0.4);
      ctx.fillStyle = p.color;
      ctx.fillRect(Math.round(p.x), Math.round(p.y), p.size, p.size);
      ctx.restore();
    }

    if (this.celebrationTimer > 0 && this.celebrationBanner) {
      ctx.save();
      ctx.font = 'bold 14px monospace';
      const tw = Math.max(200, ctx.measureText(this.celebrationBanner).width + 28);
      const bx = Math.round((W - tw) / 2);
      const by = 10;
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(bx, by, Math.round(tw), 26);
      ctx.strokeStyle = '#facc15';
      ctx.lineWidth = 2;
      ctx.strokeRect(bx + 1, by + 1, Math.round(tw) - 2, 24);
      ctx.fillStyle = '#fef08a';
      ctx.textAlign = 'center';
      ctx.fillText(this.celebrationBanner, W / 2, by + 18);
      ctx.restore();
    }
  }
}