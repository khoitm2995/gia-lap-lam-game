// src/render/OfficeCanvas.js (v2.8.4 — 15 bàn/tầng, chuyển 4 tầng = 60 NV, hover & click trực tiếp nhân viên)
import { SpriteFactory } from './SpriteFactory.js';

const DEPT_COLORS = {
  engineering: '#0284c7',
  art: '#db2777',
  design: '#d97706',
  audio: '#7c3aed',
  qa: '#16a34a'
};

export const DEPT_LABELS_VI = {
  engineering: 'Lập trình',
  art: 'Đồ họa',
  design: 'Thiết kế',
  audio: 'Âm thanh',
  qa: 'Kiểm thử (QA)'
};

export const DESKS_PER_FLOOR = 15;

export class OfficeCanvas {
  constructor(canvas, store, bus, dataPack) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.store = store;
    this.bus = bus;
    this.data = dataPack;
    this.sprites = new SpriteFactory();
    this.trophyCaseCache = new Map();

    this.W = 960;
    this.H = 540;
    this.canvas.width = this.W;
    this.canvas.height = this.H;

    this.particles = [];
    this.animTimer = 0;
    this.lastOfficeLevel = 1;
    this.currentFloor = 1; // Tầng đang xem (1..4)
    this.hoveredEmpId = null;
    this.hitboxes = [];
    this.desks = this._buildDeskLayout(1);

    this._bindEvents();
  }

  getUnlockedFloors(officeLvl = null) {
    const lvl = officeLvl ?? this.store.getState().studio.officeLevel ?? 1;
    const maxStaff = this.data?.officeLevels[lvl - 1]?.maxStaff || 5;
    return Math.max(1, Math.min(4, Math.ceil(maxStaff / DESKS_PER_FLOOR)));
  }

  setFloor(floorNum) {
    const unlocked = this.getUnlockedFloors();
    const target = Math.max(1, Math.min(unlocked, Number(floorNum) || 1));
    if (target !== this.currentFloor) {
      this.currentFloor = target;
      this.particles = [];
      this.hoveredEmpId = null;
      this.bus.emit('FLOOR_CHANGED', this.currentFloor);
    }
  }

  _getGridSize(officeLvl = 1) {
    return officeLvl === 1 ? 8 : officeLvl === 2 ? 9 : 10;
  }

  _buildDeskLayout(officeLvl = 1) {
    const gridSize = this._getGridSize(officeLvl);
    // 15 vị trí ngồi gọn trong lòng phòng, né phòng họp Cấp 3-4 (gx >= 7) và Lounge Cấp 4 (gx <= 3, gy >= 7)
    const slots = [
      // 5 vị trí đầu ở trung tâm (đẹp ngay từ Gara Cấp 1)
      { gx: 2.7, gy: 2.0 }, { gx: 4.1, gy: 2.0 }, { gx: 5.5, gy: 2.0 },
      { gx: 2.7, gy: 3.4 }, { gx: 4.1, gy: 3.4 },
      // 10 vị trí mở rộng phủ đều 15 bàn/tầng
      { gx: 5.5, gy: 3.4 },
      { gx: 2.7, gy: 4.8 }, { gx: 4.1, gy: 4.8 }, { gx: 5.5, gy: 4.8 },
      { gx: 1.4, gy: 2.0 }, { gx: 1.4, gy: 3.4 }, { gx: 1.4, gy: 4.8 },
      { gx: 2.6, gy: 6.2 }, { gx: 4.1, gy: 6.2 }, { gx: 5.5, gy: 6.2 }
    ];

    return slots.map((c, idx) => {
      const iso = this._toIso(c.gx, c.gy, gridSize);
      return { slot: idx, gx: c.gx, gy: c.gy, x: iso.x, y: iso.y };
    });
  }

  _toIso(gx, gy, gridSize = 8) {
    const originX = this.W / 2;
    const isLarge = gridSize >= 10;
    const originY = isLarge ? 84 : gridSize === 9 ? 98 : 114;
    const tileW = isLarge ? 42 : 45;
    const tileH = isLarge ? 21 : 22.5;
    return {
      x: Math.round(originX + (gx - gy) * tileW),
      y: Math.round(originY + (gx + gy) * tileH)
    };
  }

  _getCanvasMousePos(e) {
    const rect = this.canvas.getBoundingClientRect();
    const scaleX = this.W / rect.width;
    const scaleY = this.H / rect.height;
    return {
      mx: (e.clientX - rect.left) * scaleX,
      my: (e.clientY - rect.top) * scaleY
    };
  }

  _hitTestStaff(mx, my) {
    // Duyệt ngược để ưu tiên nhân viên đứng phía trước nếu chạm chồng nhẹ
    for (let i = this.hitboxes.length - 1; i >= 0; i--) {
      const hb = this.hitboxes[i];
      if (mx >= hb.x && mx <= hb.x + hb.w && my >= hb.y && my <= hb.y + hb.h) {
        return hb;
      }
    }
    return null;
  }

  _getTrophyCaseCanvas(trophyCount = 0) {
    const bucket = Math.min(8, Math.max(0, trophyCount));
    const key = `case_${bucket}`;
    if (this.trophyCaseCache.has(key)) return this.trophyCaseCache.get(key);

    const c = document.createElement('canvas');
    c.width = 96;
    c.height = 72;
    const ctx = c.getContext('2d');
    ctx.imageSmoothingEnabled = false;

    const O = '#3b2615';
    const W_LIGHT = '#b87a46';
    const W_MID = '#8c552b';
    const W_DARK = '#593318';

    ctx.fillStyle = 'rgba(0, 0, 0, 0.2)';
    ctx.fillRect(10, 12, 80, 56);

    ctx.fillStyle = O;
    ctx.fillRect(6, 6, 80, 58);
    ctx.fillStyle = W_MID;
    ctx.fillRect(8, 8, 76, 54);
    ctx.fillStyle = W_LIGHT;
    ctx.fillRect(8, 8, 76, 3);
    ctx.fillRect(8, 8, 3, 54);
    ctx.fillStyle = W_DARK;
    ctx.fillRect(8, 59, 76, 3);
    ctx.fillRect(81, 8, 3, 54);

    const shelves = [
      { x: 13, y: 13, w: 66, h: 19 },
      { x: 13, y: 37, w: 66, h: 20 }
    ];

    shelves.forEach((sh, sIdx) => {
      ctx.fillStyle = O;
      ctx.fillRect(sh.x - 1, sh.y - 1, sh.w + 2, sh.h + 2);
      ctx.fillStyle = '#293548';
      ctx.fillRect(sh.x, sh.y, sh.w, sh.h);
      ctx.fillStyle = '#475569';
      ctx.fillRect(sh.x, sh.y, sh.w, 3);
      ctx.fillStyle = W_LIGHT;
      ctx.fillRect(sh.x, sh.y + sh.h - 3, sh.w, 3);

      const perShelf = sIdx === 0 ? Math.min(4, bucket) : Math.max(0, bucket - 4);
      for (let i = 0; i < perShelf; i++) {
        const tx = sh.x + 8 + i * 15;
        const ty = sh.y + sh.h - 16;
        const isGold = (sIdx * 4 + i) % 3 !== 2;
        this._drawPixelTrophy(ctx, tx, ty, isGold ? 'gold' : 'silver', O);
      }

      ctx.fillStyle = 'rgba(255, 255, 255, 0.22)';
      ctx.fillRect(sh.x + 4, sh.y + 4, 8, sh.h - 8);
    });

    ctx.fillStyle = O;
    ctx.fillRect(28, 58, 40, 10);
    ctx.fillStyle = '#fbbf24';
    ctx.fillRect(29, 59, 38, 8);
    ctx.fillStyle = '#18181b';
    ctx.font = 'bold 6px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('TỦ CÚP GOTY', 48, 65);

    this.trophyCaseCache.set(key, c);
    return c;
  }

  _drawPixelTrophy(ctx, x, y, tier, outline) {
    const main = tier === 'gold' ? '#fbbf24' : '#e2e8f0';
    const hi = tier === 'gold' ? '#fef08a' : '#ffffff';
    const sh = tier === 'gold' ? '#b45309' : '#64748b';

    ctx.fillStyle = outline;
    ctx.fillRect(x, y + 10, 10, 4);
    ctx.fillStyle = sh;
    ctx.fillRect(x + 1, y + 11, 8, 2);
    ctx.fillStyle = outline;
    ctx.fillRect(x + 1, y + 1, 8, 7);
    ctx.fillStyle = main;
    ctx.fillRect(x + 2, y + 2, 4, 5);
    ctx.fillStyle = hi;
    ctx.fillRect(x + 2, y + 2, 2, 3);
    ctx.fillStyle = sh;
    ctx.fillRect(x + 5, y + 3, 1, 4);
    ctx.fillStyle = main;
    ctx.fillRect(x + 4, y + 8, 2, 2);
  }

  _bindEvents() {
    this.bus.on('POINTS_GENERATED', ({ deskSlot, type, amount }) => {
      const slotNum = typeof deskSlot === 'number' ? deskSlot : 0;
      const floorOfSlot = Math.floor(slotNum / DESKS_PER_FLOOR) + 1;
      if (floorOfSlot !== this.currentFloor) return;

      const desk = this.desks[slotNum % DESKS_PER_FLOOR];
      if (!desk) return;
      const colorMap = {
        code: '#0284c7',
        art: '#db2777',
        design: '#d97706',
        audio: '#7c3aed',
        bug_fix: '#16a34a'
      };
      const labelMap = {
        code: `+${amount} Lập trình`,
        art: `+${amount} Đồ họa`,
        design: `+${amount} Thiết kế`,
        audio: `+${amount} Âm thanh`,
        bug_fix: `-${amount} Lỗi`
      };
      this.particles.push({
        x: desk.x + (Math.random() * 24 - 12),
        y: desk.y - 52,
        text: labelMap[type] || `+${amount}`,
        color: colorMap[type] || '#0f172a',
        ttl: 1200
      });
    });

    this.canvas.addEventListener('mousemove', (e) => {
      const { mx, my } = this._getCanvasMousePos(e);
      const hit = this._hitTestStaff(mx, my);
      this.hoveredEmpId = hit ? hit.empId : null;
      this.canvas.style.cursor = hit ? 'pointer' : 'default';
    });

    this.canvas.addEventListener('mouseleave', () => {
      this.hoveredEmpId = null;
      this.canvas.style.cursor = 'default';
    });

    this.canvas.addEventListener('click', (e) => {
      const { mx, my } = this._getCanvasMousePos(e);
      const hit = this._hitTestStaff(mx, my);
      if (hit) {
        this.bus.emit('STAFF_CLICKED', hit.empId);
      }
    });
  }

  update(dt, speed) {
    if (speed > 0) this.animTimer += dt * (0.7 + speed * 0.25);

    for (let i = this.particles.length - 1; i >= 0; i--) {
      this.particles[i].y -= dt * 0.028;
      this.particles[i].ttl -= dt;
      if (this.particles[i].ttl <= 0) this.particles.splice(i, 1);
    }
  }

  render() {
    const ctx = this.ctx;
    const state = this.store.getState();
    const eraIdx = state.clock.eraIndex;
    const officeLvl = state.studio.officeLevel;

    if (officeLvl !== this.lastOfficeLevel) {
      this.lastOfficeLevel = officeLvl;
      this.desks = this._buildDeskLayout(officeLvl);
      const unlocked = this.getUnlockedFloors(officeLvl);
      if (this.currentFloor > unlocked) this.currentFloor = unlocked;
    }

    const isWorking = !!state.activeProject;
    const primaryPlat = isWorking && this.data
      ? this.data.platformsMap.get(state.activeProject.platformIds[0])
      : null;
    const isVRProject = !!primaryPlat?.is_vr;

    const bgGrad = ctx.createRadialGradient(this.W / 2, this.H / 2, 60, this.W / 2, this.H / 2, 580);
    bgGrad.addColorStop(0, '#fdf4e3');
    bgGrad.addColorStop(1, '#ecd9ba');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, this.W, this.H);

    // 1. Vẽ tường sau, sàn thảm & nội thất cố định
    this._drawRoomBackAndFloor(ctx, officeLvl, eraIdx);

    // 2. Lọc nhân viên thuộc tầng đang xem (15 bàn/tầng)
    const floorStaff = state.staff
      .map((emp, idx) => {
        const rawSlot = typeof emp.deskSlot === 'number' ? emp.deskSlot : idx;
        const empFloor = Math.floor(rawSlot / DESKS_PER_FLOOR) + 1;
        const localSlot = rawSlot % DESKS_PER_FLOOR;
        return { emp, empFloor, desk: this.desks[localSlot] };
      })
      .filter(item => item.empFloor === this.currentFloor && item.desk)
      .sort((a, b) => a.desk.y - b.desk.y);

    this.hitboxes = [];
    for (const { emp, desk } of floorStaff) {
      const isHovered = emp.id === this.hoveredEmpId;
      this._drawWorkstation(ctx, emp, desk, isWorking, eraIdx, isVRProject, isHovered);
      this.hitboxes.push({
        empId: emp.id,
        x: desk.x - 32,
        y: desk.y - 56,
        w: 64,
        h: 88
      });
    }

    // Nếu tầng đang xem chưa có ai ngồi
    if (floorStaff.length === 0) {
      ctx.save();
      ctx.font = '700 14px "Be Vietnam Pro", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = 'rgba(15, 23, 42, 0.72)';
      ctx.fillText(`Tầng ${this.currentFloor} đang trống — Hãy tuyển thêm nhân sự để lấp đầy khu vực này!`, this.W / 2, this.H / 2 + 12);
      ctx.restore();
    }

    // 3. Nội thất tiền cảnh Cấp 4
    if (officeLvl >= 4) {
      this._drawCampusLounge(ctx, this._getGridSize(officeLvl));
    }

    // 4. Tường cắt lớp mặt trước + Cửa ra vào + Tên công ty 3D
    this._drawCutawayFrontWall(ctx, officeLvl, state.studio.name);

    // 5. Điểm nổi khi làm việc
    for (const p of this.particles) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, Math.min(1, p.ttl / 1000));
      ctx.font = 'bold 13px "Be Vietnam Pro", sans-serif';
      ctx.textAlign = 'center';
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 3.5;
      ctx.strokeText(p.text, p.x, p.y);
      ctx.fillStyle = p.color;
      ctx.fillText(p.text, p.x, p.y);
      ctx.restore();
    }

    // 6. Nhãn tầng & gợi ý click nhân viên ở mép dưới
    const officeInfo = this.data?.officeLevels[officeLvl - 1];
    const officeName = officeInfo?.name || `Văn phòng Cấp ${officeLvl}`;
    const unlockedFloors = this.getUnlockedFloors(officeLvl);

    ctx.save();
    ctx.font = '700 12.5px "Be Vietnam Pro", sans-serif';
    ctx.textAlign = 'right';
    ctx.fillStyle = '#5c4630';
    ctx.fillText(
      `🏢 ${state.studio.name} • ${officeName} — Tầng ${this.currentFloor}/${unlockedFloors} (${floorStaff.length}/${DESKS_PER_FLOOR} bàn)`,
      this.W - 18,
      this.H - 14
    );

    ctx.textAlign = 'left';
    ctx.fillStyle = '#64748b';
    ctx.font = '600 12px "Be Vietnam Pro", sans-serif';
    ctx.fillText('💡 Click vào nhân viên bất kỳ để xem chỉ số, đào tạo hoặc sa thải', 18, this.H - 14);
    ctx.restore();
  }

  _drawRoomBackAndFloor(ctx, officeLvl, eraIdx) {
    const gridSize = this._getGridSize(officeLvl);
    const pTop = this._toIso(0, 0, gridSize);
    const pRight = this._toIso(gridSize, 0, gridSize);
    const pBottom = this._toIso(gridSize, gridSize, gridSize);
    const pLeft = this._toIso(0, gridSize, gridSize);
    const wallH = officeLvl >= 3 ? 78 : 84;

    ctx.fillStyle = 'rgba(92, 68, 38, 0.16)';
    ctx.beginPath();
    ctx.moveTo(pTop.x, pTop.y + 12);
    ctx.lineTo(pRight.x + 10, pRight.y + 12);
    ctx.lineTo(pBottom.x, pBottom.y + 16);
    ctx.lineTo(pLeft.x - 10, pLeft.y + 12);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = officeLvl >= 4 ? '#f1ede4' : officeLvl === 3 ? '#ede5d2' : '#e8dcc0';
    ctx.beginPath();
    ctx.moveTo(pLeft.x, pLeft.y);
    ctx.lineTo(pTop.x, pTop.y);
    ctx.lineTo(pTop.x, pTop.y - wallH);
    ctx.lineTo(pLeft.x, pLeft.y - wallH);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = officeLvl >= 4 ? '#e2dbcc' : officeLvl === 3 ? '#dfd5be' : '#d9caa7';
    ctx.beginPath();
    ctx.moveTo(pTop.x, pTop.y);
    ctx.lineTo(pRight.x, pRight.y);
    ctx.lineTo(pRight.x, pRight.y - wallH);
    ctx.lineTo(pTop.x, pTop.y - wallH);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = officeLvl >= 4 ? '#b45309' : '#64748b';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(pLeft.x, pLeft.y - wallH);
    ctx.lineTo(pTop.x, pTop.y - wallH);
    ctx.lineTo(pRight.x, pRight.y - wallH);
    ctx.stroke();

    const floorPalettes = {
      1: ['#3eb8a3', '#36ad98'],
      2: ['#35b59f', '#2ea893'],
      3: ['#3b9fb8', '#3392aa'],
      4: ['#3b7eb8', '#3372a8']
    };
    const [tileA, tileB] = floorPalettes[officeLvl] || floorPalettes[1];

    for (let gx = 0; gx < gridSize; gx++) {
      for (let gy = 0; gy < gridSize; gy++) {
        const c1 = this._toIso(gx, gy, gridSize);
        const c2 = this._toIso(gx + 1, gy, gridSize);
        const c3 = this._toIso(gx + 1, gy + 1, gridSize);
        const c4 = this._toIso(gx, gy + 1, gridSize);

        const isMeetingZone = officeLvl >= 3 && gx >= 7 && gy >= 1 && gy <= 5;
        const isLoungeZone = officeLvl >= 4 && gx <= 3 && gy >= 7;

        if (isMeetingZone) {
          ctx.fillStyle = (gx + gy) % 2 === 0 ? '#5b8fa8' : '#50829b';
        } else if (isLoungeZone) {
          ctx.fillStyle = (gx + gy) % 2 === 0 ? '#c49a6c' : '#b88d5e';
        } else {
          ctx.fillStyle = (gx + gy) % 2 === 0 ? tileA : tileB;
        }

        ctx.beginPath();
        ctx.moveTo(c1.x, c1.y);
        ctx.lineTo(c2.x, c2.y);
        ctx.lineTo(c3.x, c3.y);
        ctx.lineTo(c4.x, c4.y);
        ctx.closePath();
        ctx.fill();
      }
    }

    ctx.strokeStyle = officeLvl >= 3 ? '#475569' : '#8b6f4e';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(pLeft.x, pLeft.y);
    ctx.lineTo(pTop.x, pTop.y);
    ctx.lineTo(pRight.x, pRight.y);
    ctx.stroke();

    this._drawIsoWindow(ctx, pTop.x - 235, pTop.y + 68, -1, officeLvl >= 3);
    this._drawIsoWindow(ctx, pTop.x - 155, pTop.y + 28, -1, officeLvl >= 3);
    this._drawIsoWindow(ctx, pTop.x - 75, pTop.y - 12, -1, officeLvl >= 3);

    this._drawIsoWindow(ctx, pTop.x + 110, pTop.y + 8, 1, officeLvl >= 3);
    this._drawIsoWindow(ctx, pTop.x + 190, pTop.y + 48, 1, officeLvl >= 3);

    // Chỉ đặt Tủ cúp GOTY ở Tầng 1 (sảnh chính), các tầng trên thay bằng biển tên Tầng
    if (this.currentFloor === 1) {
      const trophies = this.store.getState().studio.gotyTrophies || 0;
      const caseCanvas = this._getTrophyCaseCanvas(trophies);
      ctx.save();
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(caseCanvas, Math.round(pTop.x - 165), Math.round(pTop.y - 44), 84, 63);
      ctx.restore();
    } else {
      ctx.save();
      ctx.fillStyle = '#0f172a';
      this._roundRect(ctx, pTop.x - 156, pTop.y - 30, 74, 26, 6);
      ctx.fill();
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.fillStyle = '#fbbf24';
      ctx.font = '800 12px "Be Vietnam Pro", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(`TẦNG ${this.currentFloor}`, pTop.x - 119, pTop.y - 17);
      ctx.restore();
    }

    this._drawPottedPlant(ctx, pTop.x - 275, pTop.y + 112);
    this._drawPottedPlant(ctx, pTop.x - 24, pTop.y + 4);
    this._drawWaterCooler(ctx, pTop.x + 62, pTop.y + 16);
    this._drawCoffeeTable(ctx, pTop.x + 112, pTop.y + 52);

    if (officeLvl >= 2 && officeLvl < 3) {
      this._drawBookshelf(ctx, pTop.x + 248, pTop.y + 88);
    }

    if (officeLvl >= 3) {
      this._drawMeetingRoom(ctx, gridSize, officeLvl >= 4);
    }

    if (officeLvl >= 4) {
      const srv1 = this._toIso(0.5, 2.2, gridSize);
      const srv2 = this._toIso(0.5, 3.3, gridSize);
      this._drawServerRack(ctx, srv1.x, srv1.y);
      this._drawServerRack(ctx, srv2.x, srv2.y);
    }
  }

  _drawMeetingRoom(ctx, gridSize, isCampusLED) {
    const gStart = this._toIso(7.0, 1.0, gridSize);
    const gEnd = this._toIso(7.0, 5.2, gridSize);
    const glassH = 44;

    ctx.save();
    ctx.fillStyle = 'rgba(186, 230, 253, 0.34)';
    ctx.beginPath();
    ctx.moveTo(gStart.x, gStart.y);
    ctx.lineTo(gEnd.x, gEnd.y);
    ctx.lineTo(gEnd.x, gEnd.y - glassH);
    ctx.lineTo(gStart.x, gStart.y - glassH);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = '#0284c7';
    ctx.lineWidth = 2;
    ctx.stroke();

    const wb = this._toIso(8.8, 0.3, gridSize);
    ctx.fillStyle = isCampusLED ? '#0f172a' : '#f8fafc';
    ctx.beginPath();
    ctx.moveTo(wb.x - 28, wb.y - 22);
    ctx.lineTo(wb.x + 22, wb.y + 3);
    ctx.lineTo(wb.x + 22, wb.y - 25);
    ctx.lineTo(wb.x - 28, wb.y - 50);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = isCampusLED ? '#38bdf8' : '#64748b';
    ctx.lineWidth = 2;
    ctx.stroke();

    if (isCampusLED) {
      ctx.strokeStyle = '#4ade80';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(wb.x - 20, wb.y - 26);
      ctx.lineTo(wb.x - 6, wb.y - 28);
      ctx.lineTo(wb.x + 4, wb.y - 16);
      ctx.lineTo(wb.x + 15, wb.y - 14);
      ctx.stroke();
    } else {
      ctx.fillStyle = '#fbbf24';
      ctx.fillRect(wb.x - 16, wb.y - 34, 8, 6);
      ctx.fillStyle = '#38bdf8';
      ctx.fillRect(wb.x - 4, wb.y - 27, 8, 6);
      ctx.fillStyle = '#f472b6';
      ctx.fillRect(wb.x + 7, wb.y - 20, 8, 6);
    }

    const mt = this._toIso(8.4, 3.1, gridSize);
    this._drawMiniChair(ctx, mt.x - 12, mt.y - 18, '#c2410c');
    this._drawMiniChair(ctx, mt.x + 14, mt.y - 6, '#c2410c');

    ctx.fillStyle = 'rgba(15, 23, 42, 0.22)';
    ctx.beginPath();
    ctx.ellipse(mt.x, mt.y + 10, 34, 15, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#7c2d12';
    ctx.fillRect(mt.x - 18, mt.y + 2, 4, 10);
    ctx.fillRect(mt.x + 14, mt.y + 2, 4, 10);

    ctx.fillStyle = isCampusLED ? '#475569' : '#9a4f1f';
    ctx.beginPath();
    ctx.moveTo(mt.x, mt.y - 16);
    ctx.lineTo(mt.x + 34, mt.y);
    ctx.lineTo(mt.x, mt.y + 16);
    ctx.lineTo(mt.x - 34, mt.y);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = isCampusLED ? '#1e293b' : '#451a03';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    ctx.fillStyle = '#fef08a';
    ctx.fillRect(mt.x - 10, mt.y - 4, 8, 5);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(mt.x + 4, mt.y - 1, 9, 5);

    this._drawMiniChair(ctx, mt.x - 18, mt.y + 14, '#c2410c');
    this._drawMiniChair(ctx, mt.x + 12, mt.y + 22, '#c2410c');
    ctx.restore();
  }

  _drawMiniChair(ctx, x, y, color) {
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(x - 1, y + 3, 2, 7);
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.ellipse(x, y + 2, 7, 4, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(x - 5, y - 6, 10, 6);
  }

  _drawServerRack(ctx, x, y) {
    const blink = Math.floor(this.animTimer / 350) % 2 === 0;
    ctx.save();
    ctx.fillStyle = 'rgba(15, 23, 42, 0.25)';
    ctx.beginPath();
    ctx.ellipse(x, y + 8, 16, 7, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#0f172a';
    ctx.fillRect(x - 13, y - 40, 26, 46);
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(x - 11, y - 38, 22, 42);
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 1.2;
    ctx.strokeRect(x - 13, y - 40, 26, 46);

    for (let i = 0; i < 4; i++) {
      const ly = y - 33 + i * 9;
      ctx.fillStyle = '#334155';
      ctx.fillRect(x - 9, ly, 18, 5);
      ctx.fillStyle = (i + (blink ? 1 : 0)) % 2 === 0 ? '#22c55e' : '#38bdf8';
      ctx.fillRect(x - 7, ly + 1.5, 3, 2);
      ctx.fillStyle = (i + (blink ? 0 : 1)) % 2 === 0 ? '#a855f7' : '#f59e0b';
      ctx.fillRect(x - 2, ly + 1.5, 3, 2);
    }
    ctx.restore();
  }

  _drawCampusLounge(ctx, gridSize) {
    const pos = this._toIso(2.1, 8.2, gridSize);
    ctx.save();
    ctx.fillStyle = 'rgba(15, 23, 42, 0.2)';
    ctx.beginPath();
    ctx.ellipse(pos.x, pos.y + 12, 34, 14, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#1d4ed8';
    this._roundRect(ctx, pos.x - 28, pos.y - 18, 44, 18, 5);
    ctx.fill();
    ctx.fillStyle = '#3b82f6';
    this._roundRect(ctx, pos.x - 26, pos.y - 6, 44, 13, 4);
    ctx.fill();
    ctx.strokeStyle = '#1e3a8a';
    ctx.lineWidth = 1.2;
    ctx.stroke();

    ctx.fillStyle = '#fbbf24';
    ctx.fillRect(pos.x - 21, pos.y - 12, 9, 7);
    ctx.fillRect(pos.x + 4, pos.y - 12, 9, 7);

    const tv = this._toIso(3.4, 8.7, gridSize);
    ctx.fillStyle = '#78350f';
    ctx.fillRect(tv.x - 14, tv.y - 6, 28, 12);
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(tv.x - 13, tv.y - 24, 26, 17);
    ctx.fillStyle = Math.floor(this.animTimer / 500) % 2 === 0 ? '#38bdf8' : '#818cf8';
    ctx.fillRect(tv.x - 11, tv.y - 22, 22, 13);
    ctx.restore();
  }

  _drawIsoWindow(ctx, x, y, dir, isModern = false) {
    const w = 52;
    const h = 32;
    const dy = dir * 26;

    ctx.save();
    ctx.fillStyle = isModern ? '#334155' : '#64748b';
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + w, y + dy);
    ctx.lineTo(x + w, y + dy - h);
    ctx.lineTo(x, y - h);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = isModern ? '#7dd3fc' : '#bae6fd';
    ctx.beginPath();
    ctx.moveTo(x + 3, y - 3);
    ctx.lineTo(x + w - 3, y + dy - 3);
    ctx.lineTo(x + w - 3, y + dy - h + 3);
    ctx.lineTo(x + 3, y - h + 3);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = isModern ? '#64748b' : '#4ade80';
    ctx.beginPath();
    ctx.moveTo(x + 4, y - 4);
    ctx.lineTo(x + w - 4, y + dy - 4);
    ctx.lineTo(x + w - 4, y + dy - 14);
    ctx.lineTo(x + 4, y - 14);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = '#475569';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x + w / 2, y + dy / 2);
    ctx.lineTo(x + w / 2, y + dy / 2 - h);
    ctx.stroke();
    ctx.restore();
  }

  _drawPottedPlant(ctx, x, y) {
    ctx.fillStyle = 'rgba(0,0,0,0.18)';
    ctx.beginPath();
    ctx.ellipse(x, y + 6, 14, 6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#9a3412';
    ctx.fillRect(x - 8, y - 10, 16, 15);
    ctx.fillStyle = '#c2410c';
    ctx.fillRect(x - 10, y - 12, 20, 4);
    ctx.fillStyle = '#15803d';
    ctx.beginPath();
    ctx.arc(x - 6, y - 20, 9, 0, Math.PI * 2);
    ctx.arc(x + 6, y - 20, 9, 0, Math.PI * 2);
    ctx.arc(x, y - 28, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#4ade80';
    ctx.beginPath();
    ctx.arc(x - 2, y - 29, 5, 0, Math.PI * 2);
    ctx.fill();
  }

  _drawWaterCooler(ctx, x, y) {
    ctx.fillStyle = 'rgba(0,0,0,0.15)';
    ctx.beginPath();
    ctx.ellipse(x, y + 14, 12, 5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(x - 8, y - 14, 16, 28);
    ctx.strokeStyle = '#94a3b8';
    ctx.lineWidth = 1;
    ctx.strokeRect(x - 8, y - 14, 16, 28);
    ctx.fillStyle = '#ef4444';
    ctx.fillRect(x - 4, y - 6, 3, 4);
    ctx.fillStyle = '#3b82f6';
    ctx.fillRect(x + 1, y - 6, 3, 4);
    ctx.fillStyle = '#7dd3fc';
    ctx.fillRect(x - 6, y - 28, 12, 14);
    ctx.fillStyle = '#e0f2fe';
    ctx.fillRect(x - 4, y - 26, 3, 10);
  }

  _drawCoffeeTable(ctx, x, y) {
    ctx.fillStyle = 'rgba(0,0,0,0.18)';
    ctx.beginPath();
    ctx.ellipse(x, y + 14, 20, 9, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#78350f';
    ctx.fillRect(x - 3, y - 2, 6, 16);
    ctx.fillStyle = '#92400e';
    ctx.beginPath();
    ctx.ellipse(x, y - 4, 20, 10, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#451a03';
    ctx.lineWidth = 1.2;
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(x - 8, y - 8, 4, 5);
    ctx.fillRect(x + 5, y - 6, 4, 5);
  }

  _drawBookshelf(ctx, x, y) {
    ctx.fillStyle = '#78350f';
    ctx.fillRect(x - 16, y - 42, 32, 46);
    ctx.strokeStyle = '#451a03';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(x - 16, y - 42, 32, 46);
    const colors = ['#ef4444', '#3b82f6', '#eab308', '#22c55e', '#a855f7'];
    for (let row = 0; row < 3; row++) {
      const ry = y - 34 + row * 13;
      ctx.fillStyle = '#451a03';
      ctx.fillRect(x - 13, ry + 7, 26, 2);
      for (let b = 0; b < 5; b++) {
        ctx.fillStyle = colors[(row + b) % colors.length];
        ctx.fillRect(x - 12 + b * 5, ry, 4, 7);
      }
    }
  }

  _drawCutawayFrontWall(ctx, officeLvl, studioName) {
    const gridSize = this._getGridSize(officeLvl);
    const pLeft = this._toIso(0, gridSize, gridSize);
    const pBottom = this._toIso(gridSize, gridSize, gridSize);
    const pRight = this._toIso(gridSize, 0, gridSize);
    const frontWallH = gridSize >= 10 ? 36 : 48;

    ctx.fillStyle = officeLvl >= 4 ? '#d8cfb8' : '#c9b896';
    ctx.beginPath();
    ctx.moveTo(pLeft.x, pLeft.y);
    ctx.lineTo(pBottom.x, pBottom.y);
    ctx.lineTo(pBottom.x, pBottom.y + frontWallH);
    ctx.lineTo(pLeft.x, pLeft.y + frontWallH);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = officeLvl >= 4 ? '#c2b69a' : '#b4a17e';
    ctx.beginPath();
    ctx.moveTo(pBottom.x, pBottom.y);
    ctx.lineTo(pRight.x, pRight.y);
    ctx.lineTo(pRight.x, pRight.y + 16);
    ctx.lineTo(pBottom.x, pBottom.y + frontWallH);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = officeLvl >= 4 ? '#b45309' : '#64748b';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.moveTo(pLeft.x, pLeft.y);
    ctx.lineTo(pBottom.x, pBottom.y);
    ctx.lineTo(pRight.x, pRight.y);
    ctx.stroke();

    const dx = pLeft.x + 28;
    const dy = pLeft.y + 14;
    const doorH = gridSize >= 10 ? 24 : 32;
    ctx.save();
    ctx.fillStyle = officeLvl >= 3 ? '#7dd3fc' : '#8b5a2b';
    ctx.beginPath();
    ctx.moveTo(dx, dy + 4);
    ctx.lineTo(dx + 44, dy + 26);
    ctx.lineTo(dx + 44, dy + 26 + doorH);
    ctx.lineTo(dx, dy + 4 + doorH);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = officeLvl >= 3 ? '#0369a1' : '#451a03';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(dx + 22, dy + 15);
    ctx.lineTo(dx + 22, dy + 15 + doorH);
    ctx.stroke();
    ctx.restore();

    const displayName = (studioName || 'Xưởng Game Việt').trim().slice(0, 26);
    const angle = Math.atan2(pBottom.y - pLeft.y, pBottom.x - pLeft.x);
    const tx = pLeft.x + (pBottom.x - pLeft.x) * 0.54;
    const ty = pLeft.y + (pBottom.y - pLeft.y) * 0.54 + (gridSize >= 10 ? 21 : 27);

    ctx.save();
    ctx.translate(tx, ty);
    ctx.transform(1, Math.tan(angle), 0, 1, 0, 0);
    ctx.font = '800 17px "Be Vietnam Pro", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineWidth = 3.5;
    ctx.strokeStyle = '#ffffff';
    ctx.strokeText(displayName, 0, 0);
    ctx.fillStyle = officeLvl >= 4 ? '#b45309' : '#0284c7';
    ctx.fillText(displayName, 0, 0);
    ctx.restore();
  }

  _drawWorkstation(ctx, emp, desk, isWorking, eraIdx, isVRProject, isHovered = false) {
    const isTraining = !!emp.training;
    const isTired = emp.stamina < 30;

    // Vòng sáng tương tác khi rê chuột vào nhân viên
    if (isHovered) {
      ctx.save();
      ctx.fillStyle = 'rgba(250, 204, 21, 0.28)';
      ctx.strokeStyle = '#f59e0b';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.ellipse(desk.x, desk.y + 12, 42, 16, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    ctx.fillStyle = 'rgba(15, 23, 42, 0.22)';
    ctx.beginPath();
    ctx.ellipse(desk.x, desk.y + 14, 34, 11, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#334155';
    this._roundRect(ctx, desk.x - 12, desk.y - 33, 24, 16, 4);
    ctx.fill();

    if (!isTraining) {
      let frame = 'idle';
      if (isTired) frame = 'tired';
      else if (isWorking) frame = Math.floor(this.animTimer / 220) % 2 === 0 ? 'type1' : 'type2';

      const sprite = this.sprites.getCharacterSprite(emp, frame, isWorking && isVRProject);
      ctx.save();
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(sprite, Math.round(desk.x - 30), Math.round(desk.y - 56), 60, 60);
      ctx.restore();
    }

    // Bàn gỗ gọn 64px để 15 bàn thoáng đẹp
    ctx.fillStyle = '#451a03';
    ctx.fillRect(desk.x - 28, desk.y + 11, 5, 8);
    ctx.fillRect(desk.x + 23, desk.y + 11, 5, 8);

    ctx.fillStyle = '#9a4f1f';
    ctx.fillRect(desk.x - 32, desk.y - 10, 64, 15);
    ctx.fillStyle = '#b45f28';
    ctx.fillRect(desk.x - 32, desk.y - 10, 64, 3);
    ctx.fillStyle = '#6c3412';
    ctx.fillRect(desk.x - 32, desk.y + 5, 64, 9);
    ctx.strokeStyle = isHovered ? '#fbbf24' : '#3b1806';
    ctx.lineWidth = isHovered ? 2 : 1.4;
    ctx.strokeRect(desk.x - 32, desk.y - 10, 64, 24);

    // Thùng máy PC
    ctx.fillStyle = eraIdx <= 2 ? '#e2e8f0' : '#1e293b';
    ctx.fillRect(desk.x + 18, desk.y - 25, 10, 17);
    ctx.strokeStyle = '#475569';
    ctx.lineWidth = 1;
    ctx.strokeRect(desk.x + 18, desk.y - 25, 10, 17);

    // Màn hình máy tính theo kỷ nguyên
    if (eraIdx <= 1) {
      ctx.fillStyle = '#e2e8f0';
      ctx.fillRect(desk.x - 16, desk.y - 27, 26, 19);
      ctx.fillStyle = isWorking && !isTraining ? '#22c55e' : '#334155';
      ctx.fillRect(desk.x - 12, desk.y - 24, 18, 13);
    } else if (eraIdx <= 3) {
      ctx.fillStyle = '#334155';
      ctx.fillRect(desk.x - 18, desk.y - 29, 32, 19);
      ctx.fillStyle = isWorking && !isTraining ? '#38bdf8' : '#0f172a';
      ctx.fillRect(desk.x - 15, desk.y - 26, 26, 13);
    } else {
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(desk.x - 22, desk.y - 30, 38, 20);
      ctx.fillStyle = isWorking && !isTraining ? '#818cf8' : '#1e293b';
      ctx.fillRect(desk.x - 19, desk.y - 27, 32, 14);
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 1.2;
      ctx.strokeRect(desk.x - 22, desk.y - 30, 38, 20);
    }

    // Nhãn tên + Bậc nhân viên
    const label = isTraining ? `${emp.name} (Học)` : `${emp.name} [${emp.rank}]`;
    ctx.save();
    ctx.font = '700 11px "Be Vietnam Pro", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineWidth = 3.2;
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.94)';
    ctx.strokeText(label, desk.x, desk.y + 24);
    ctx.fillStyle = isTraining ? '#0284c7' : (DEPT_COLORS[emp.department] || '#1e293b');
    ctx.fillText(label, desk.x, desk.y + 24);

    if (isHovered) {
      ctx.fillStyle = '#0f172a';
      this._roundRect(ctx, desk.x - 42, desk.y - 74, 84, 18, 6);
      ctx.fill();
      ctx.fillStyle = '#fef08a';
      ctx.font = '700 10px "Be Vietnam Pro", sans-serif';
      ctx.fillText('👆 Xem / Đào tạo', desk.x, desk.y - 65);
    }
    ctx.restore();
  }

  _roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r);
    ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r);
    ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();
  }
}