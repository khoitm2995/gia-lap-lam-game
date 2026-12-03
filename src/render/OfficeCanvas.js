// src/render/OfficeCanvas.js (v2.6 — Đồ họa Isometric 2.5D Tông Sáng kiểu Game Dev Tycoon)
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

    this.bubbles = [];
    this.particles = [];
    this.animTimer = 0;
    this.lastOfficeLevel = 1;
    this.desks = this._buildDeskLayout(1);

    this._bindEvents();
  }

  _buildDeskLayout(officeLvl = 1) {
    // Bố trí 12 chỗ ngồi thành 2 cụm bàn đảo cân đối nằm gọn bên trong lòng phòng
    const gridSize = officeLvl === 1 ? 8 : officeLvl === 2 ? 9 : 10;
    const slots = [
      // Cụm đảo trung tâm (Hàng trên)
      { gx: 2.3, gy: 2.3 }, { gx: 3.7, gy: 2.3 }, { gx: 5.1, gy: 2.3 },
      // Cụm đảo trung tâm (Hàng giữa)
      { gx: 2.3, gy: 4.1 }, { gx: 3.7, gy: 4.1 }, { gx: 5.1, gy: 4.1 },
      // Cụm bàn mở rộng (Hàng dưới)
      { gx: 2.3, gy: 5.9 }, { gx: 3.7, gy: 5.9 }, { gx: 5.1, gy: 5.9 },
      // Khu vực góc phải
      { gx: Math.min(gridSize - 2.1, 6.5), gy: 2.7 },
      { gx: Math.min(gridSize - 2.1, 6.5), gy: 4.4 },
      { gx: Math.min(gridSize - 2.1, 6.5), gy: 6.1 }
    ];

    return slots.map((c, idx) => {
      const iso = this._toIso(c.gx, c.gy, gridSize);
      return { slot: idx, gx: c.gx, gy: c.gy, x: iso.x, y: iso.y };
    });
  }

  _toIso(gx, gy, gridSize = 8) {
    const originX = this.W / 2;
    const originY = gridSize >= 10 ? 96 : gridSize === 9 ? 108 : 118;
    const tileW = 46;
    const tileH = 23;
    return {
      x: Math.round(originX + (gx - gy) * tileW),
      y: Math.round(originY + (gx + gy) * tileH)
    };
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
    this.bus.on('IDEA_BUBBLE_SPAWNED', (b) => {
      const desk = this.desks[b.deskSlot % this.desks.length];
      if (!desk) return;
      this.bubbles.push({
        ...b,
        x: desk.x,
        y: desk.y - 68,
        ttl: 6000
      });
    });

    this.bus.on('POINTS_GENERATED', ({ deskSlot, type, amount }) => {
      const desk = this.desks[deskSlot % this.desks.length];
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

    this.canvas.addEventListener('click', (e) => {
      const rect = this.canvas.getBoundingClientRect();
      const scaleX = this.W / rect.width;
      const scaleY = this.H / rect.height;
      const mx = (e.clientX - rect.left) * scaleX;
      const my = (e.clientY - rect.top) * scaleY;

      for (let i = this.bubbles.length - 1; i >= 0; i--) {
        const b = this.bubbles[i];
        const dist = Math.hypot(mx - b.x, my - b.y);
        if (dist <= 26) {
          this.bubbles.splice(i, 1);
          this.bus.emit('IDEA_BUBBLE_CLICKED', b);
          break;
        }
      }
    });
  }

  update(dt, speed) {
    if (speed > 0) this.animTimer += dt * (0.7 + speed * 0.25);

    for (let i = this.bubbles.length - 1; i >= 0; i--) {
      this.bubbles[i].ttl -= dt;
      if (this.bubbles[i].ttl <= 0) {
        const expired = this.bubbles.splice(i, 1)[0];
        this.bus.emit('IDEA_BUBBLE_EXPIRED', expired);
      }
    }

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
    }

    const isWorking = !!state.activeProject;
    const primaryPlat = isWorking && this.data
      ? this.data.platformsMap.get(state.activeProject.platformIds[0])
      : null;
    const isVRProject = !!primaryPlat?.is_vr;

    // 1. Nền kem sáng sạch sẽ kiểu Game Dev Tycoon
    const bgGrad = ctx.createRadialGradient(this.W / 2, this.H / 2, 60, this.W / 2, this.H / 2, 580);
    bgGrad.addColorStop(0, '#fdf4e3');
    bgGrad.addColorStop(1, '#ecd9ba');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, this.W, this.H);

    // 2. Vẽ phòng, tường sau, sàn thảm xanh ngọc & nội thất cố định
    this._drawRoomBackAndFloor(ctx, officeLvl, eraIdx);

    // 3. Vẽ nhân viên & cụm bàn làm việc theo thứ tự chiều sâu Y
    const visibleStaff = state.staff
      .slice(0, this.desks.length)
      .map((emp, idx) => {
        const slotIndex = typeof emp.deskSlot === 'number'
          ? (emp.deskSlot % this.desks.length)
          : idx;
        return { emp, desk: this.desks[slotIndex] };
      })
      .sort((a, b) => a.desk.y - b.desk.y);

    for (const { emp, desk } of visibleStaff) {
      this._drawWorkstation(ctx, emp, desk, isWorking, eraIdx, isVRProject);
    }

    // 4. Vẽ tường cắt lớp mặt trước (Cutaway Wall) + Cửa ra vào 2 cánh + Tên công ty nghiêng 3D
    this._drawCutawayFrontWall(ctx, officeLvl, state.studio.name);

    // 5. Bong bóng ý tưởng & điểm nổi
    for (const b of this.bubbles) {
      this._drawBubble(ctx, b);
    }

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

    // Nhãn cấp văn phòng nhỏ gọn góc dưới phải
    const officeName = this.data?.officeLevels[officeLvl - 1]?.name || `Văn phòng Cấp ${officeLvl}`;
    ctx.save();
    ctx.font = '700 12.5px "Be Vietnam Pro", sans-serif';
    ctx.textAlign = 'right';
    ctx.fillStyle = '#5c4630';
    ctx.fillText(`🏢 ${state.studio.name} • ${officeName}`, this.W - 18, this.H - 14);
    ctx.restore();
  }

  _drawRoomBackAndFloor(ctx, officeLvl, eraIdx) {
    const gridSize = officeLvl === 1 ? 8 : officeLvl === 2 ? 9 : 10;
    const pTop = this._toIso(0, 0, gridSize);
    const pRight = this._toIso(gridSize, 0, gridSize);
    const pBottom = this._toIso(gridSize, gridSize, gridSize);
    const pLeft = this._toIso(0, gridSize, gridSize);
    const wallH = 84;

    // Bóng đổ mềm dưới khối văn phòng
    ctx.fillStyle = 'rgba(92, 68, 38, 0.16)';
    ctx.beginPath();
    ctx.moveTo(pTop.x, pTop.y + 12);
    ctx.lineTo(pRight.x + 10, pRight.y + 12);
    ctx.lineTo(pBottom.x, pBottom.y + 16);
    ctx.lineTo(pLeft.x - 10, pLeft.y + 12);
    ctx.closePath();
    ctx.fill();

    // Tường sau bên trái (màu kem ấm)
    ctx.fillStyle = '#e8dcc0';
    ctx.beginPath();
    ctx.moveTo(pLeft.x, pLeft.y);
    ctx.lineTo(pTop.x, pTop.y);
    ctx.lineTo(pTop.x, pTop.y - wallH);
    ctx.lineTo(pLeft.x, pLeft.y - wallH);
    ctx.closePath();
    ctx.fill();

    // Tường sau bên phải (tối hơn một chút tạo góc sáng)
    ctx.fillStyle = '#d9caa7';
    ctx.beginPath();
    ctx.moveTo(pTop.x, pTop.y);
    ctx.lineTo(pRight.x, pRight.y);
    ctx.lineTo(pRight.x, pRight.y - wallH);
    ctx.lineTo(pTop.x, pTop.y - wallH);
    ctx.closePath();
    ctx.fill();

    // Viền dày trên đỉnh tường sau (xám đá)
    ctx.strokeStyle = '#64748b';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(pLeft.x, pLeft.y - wallH);
    ctx.lineTo(pTop.x, pTop.y - wallH);
    ctx.lineTo(pRight.x, pRight.y - wallH);
    ctx.stroke();

    // Sàn thảm xanh ngọc đặc trưng kiểu Game Dev Tycoon (có biến thể nhẹ theo cấp)
    const floorPalettes = {
      1: ['#3eb8a3', '#36ad98'], // Thảm xanh ngọc tươi
      2: ['#35b59f', '#2ea893'], // Xanh ngọc đậm sang hơn
      3: ['#3b9fb8', '#3392aa'], // Xanh biển văn phòng hiện đại
      4: ['#4a8ec2', '#4082b5']  // Xanh cao cấp Campus
    };
    const [tileA, tileB] = floorPalettes[officeLvl] || floorPalettes[1];

    for (let gx = 0; gx < gridSize; gx++) {
      for (let gy = 0; gy < gridSize; gy++) {
        const c1 = this._toIso(gx, gy, gridSize);
        const c2 = this._toIso(gx + 1, gy, gridSize);
        const c3 = this._toIso(gx + 1, gy + 1, gridSize);
        const c4 = this._toIso(gx, gy + 1, gridSize);
        ctx.fillStyle = (gx + gy) % 2 === 0 ? tileA : tileB;
        ctx.beginPath();
        ctx.moveTo(c1.x, c1.y);
        ctx.lineTo(c2.x, c2.y);
        ctx.lineTo(c3.x, c3.y);
        ctx.lineTo(c4.x, c4.y);
        ctx.closePath();
        ctx.fill();
      }
    }

    // Phào chân tường gỗ nâu
    ctx.strokeStyle = '#8b6f4e';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(pLeft.x, pLeft.y);
    ctx.lineTo(pTop.x, pTop.y);
    ctx.lineTo(pRight.x, pRight.y);
    ctx.stroke();

    // Dãy cửa sổ kính nhìn ra cây xanh trên tường sau trái & phải
    this._drawIsoWindow(ctx, pTop.x - 240, pTop.y + 72, -1);
    this._drawIsoWindow(ctx, pTop.x - 160, pTop.y + 32, -1);
    this._drawIsoWindow(ctx, pTop.x - 80, pTop.y - 8, -1);

    this._drawIsoWindow(ctx, pTop.x + 115, pTop.y + 8, 1);
    this._drawIsoWindow(ctx, pTop.x + 195, pTop.y + 48, 1);

    // Tủ cúp GOTY trên tường trái
    const trophies = this.store.getState().studio.gotyTrophies || 0;
    const caseCanvas = this._getTrophyCaseCanvas(trophies);
    ctx.save();
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(caseCanvas, Math.round(pTop.x - 165), Math.round(pTop.y - 44), 84, 63);
    ctx.restore();

    // Cây xanh góc phòng & Góc giải khát (Bình nước lọc + Bàn tròn)
    this._drawPottedPlant(ctx, pTop.x - 285, pTop.y + 118);
    this._drawPottedPlant(ctx, pTop.x - 26, pTop.y + 2);
    this._drawWaterCooler(ctx, pTop.x + 68, pTop.y + 16);
    this._drawCoffeeTable(ctx, pTop.x + 118, pTop.y + 54);

    // Tủ hồ sơ & Kệ sách dọc tường phải (cho văn phòng Cấp 2+)
    if (officeLvl >= 2) {
      this._drawBookshelf(ctx, pTop.x + 255, pTop.y + 92);
    }
  }

  _drawIsoWindow(ctx, x, y, dir) {
    // dir = -1 (tường trái nghiêng lên phải), dir = 1 (tường phải nghiêng xuống phải)
    const w = 52;
    const h = 32;
    const dy = dir * 26;

    ctx.save();
    // Khung cửa sổ
    ctx.fillStyle = '#64748b';
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + w, y + dy);
    ctx.lineTo(x + w, y + dy - h);
    ctx.lineTo(x, y - h);
    ctx.closePath();
    ctx.fill();

    // Kính xanh trời + tán cây bên ngoài
    ctx.fillStyle = '#bae6fd';
    ctx.beginPath();
    ctx.moveTo(x + 3, y - 3);
    ctx.lineTo(x + w - 3, y + dy - 3);
    ctx.lineTo(x + w - 3, y + dy - h + 3);
    ctx.lineTo(x + 3, y - h + 3);
    ctx.closePath();
    ctx.fill();

    // Tán cây xanh mờ phía sau cửa sổ
    ctx.fillStyle = '#4ade80';
    ctx.beginPath();
    ctx.moveTo(x + 4, y - 4);
    ctx.lineTo(x + w - 4, y + dy - 4);
    ctx.lineTo(x + w - 4, y + dy - 14);
    ctx.lineTo(x + 4, y - 14);
    ctx.closePath();
    ctx.fill();

    // Thanh chia giữa cửa sổ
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
    // Thân máy trắng
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(x - 8, y - 14, 16, 28);
    ctx.strokeStyle = '#94a3b8';
    ctx.lineWidth = 1;
    ctx.strokeRect(x - 8, y - 14, 16, 28);
    // Vòi nóng lạnh
    ctx.fillStyle = '#ef4444';
    ctx.fillRect(x - 4, y - 6, 3, 4);
    ctx.fillStyle = '#3b82f6';
    ctx.fillRect(x + 1, y - 6, 3, 4);
    // Bình nước xanh trên đỉnh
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
    // Vài ly cà phê nhỏ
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
    const gridSize = officeLvl === 1 ? 8 : officeLvl === 2 ? 9 : 10;
    const pLeft = this._toIso(0, gridSize, gridSize);
    const pBottom = this._toIso(gridSize, gridSize, gridSize);
    const pRight = this._toIso(gridSize, 0, gridSize);
    const frontWallH = 54;

    // Mặt tường ngoài bên trái (có cửa ra vào 2 cánh + Tên công ty nghiêng 3D)
    ctx.fillStyle = '#c9b896';
    ctx.beginPath();
    ctx.moveTo(pLeft.x, pLeft.y);
    ctx.lineTo(pBottom.x, pBottom.y);
    ctx.lineTo(pBottom.x, pBottom.y + frontWallH);
    ctx.lineTo(pLeft.x, pLeft.y + frontWallH);
    ctx.closePath();
    ctx.fill();

    // Mặt tường ngoài bên phải (mỏng hơn, tạo chiều sâu khối hộp)
    ctx.fillStyle = '#b4a17e';
    ctx.beginPath();
    ctx.moveTo(pBottom.x, pBottom.y);
    ctx.lineTo(pRight.x, pRight.y);
    ctx.lineTo(pRight.x, pRight.y + 18);
    ctx.lineTo(pBottom.x, pBottom.y + frontWallH);
    ctx.closePath();
    ctx.fill();

    // Viền cắt lớp xám trên đỉnh tường mặt trước
    ctx.strokeStyle = '#64748b';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.moveTo(pLeft.x, pLeft.y);
    ctx.lineTo(pBottom.x, pBottom.y);
    ctx.lineTo(pRight.x, pRight.y);
    ctx.stroke();

    // Cửa ra vào 2 cánh bằng gỗ ngay đầu tường trái
    const dx = pLeft.x + 28;
    const dy = pLeft.y + 14;
    ctx.save();
    ctx.fillStyle = '#8b5a2b';
    ctx.beginPath();
    ctx.moveTo(dx, dy + 6);
    ctx.lineTo(dx + 46, dy + 29);
    ctx.lineTo(dx + 46, dy + 29 + 34);
    ctx.lineTo(dx, dy + 6 + 34);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#451a03';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    // Đường chia 2 cánh cửa
    ctx.beginPath();
    ctx.moveTo(dx + 23, dy + 17.5);
    ctx.lineTo(dx + 23, dy + 17.5 + 34);
    ctx.stroke();
    ctx.restore();

    // TÊN CÔNG TY NGHIÊNG 3D THEO TƯỜNG NGOÀI (Giống chữ "Greenheart Games" trong ảnh mẫu)
    const displayName = (studioName || 'Xưởng Game Việt').trim().slice(0, 26);
    const angle = Math.atan2(pBottom.y - pLeft.y, pBottom.x - pLeft.x);
    const tx = pLeft.x + (pBottom.x - pLeft.x) * 0.54;
    const ty = pLeft.y + (pBottom.y - pLeft.y) * 0.54 + 30;

    ctx.save();
    ctx.translate(tx, ty);
    ctx.transform(1, Math.tan(angle), 0, 1, 0, 0);
    ctx.font = '800 18px "Be Vietnam Pro", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineWidth = 3.5;
    ctx.strokeStyle = '#ffffff';
    ctx.strokeText(displayName, 0, 0);
    ctx.fillStyle = '#0284c7';
    ctx.fillText(displayName, 0, 0);
    ctx.restore();
  }

  _drawWorkstation(ctx, emp, desk, isWorking, eraIdx, isVRProject) {
    const isTraining = !!emp.training;
    const isTired = emp.stamina < 30;

    // Bóng đổ mềm dưới bàn
    ctx.fillStyle = 'rgba(15, 23, 42, 0.22)';
    ctx.beginPath();
    ctx.ellipse(desk.x, desk.y + 14, 38, 12, 0, 0, Math.PI * 2);
    ctx.fill();

    // Ghế xoay văn phòng
    ctx.fillStyle = '#334155';
    this._roundRect(ctx, desk.x - 13, desk.y - 34, 26, 17, 4);
    ctx.fill();

    if (!isTraining) {
      let frame = 'idle';
      if (isTired) frame = 'tired';
      else if (isWorking) frame = Math.floor(this.animTimer / 220) % 2 === 0 ? 'type1' : 'type2';

      const sprite = this.sprites.getCharacterSprite(emp, frame, isWorking && isVRProject);
      ctx.save();
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(sprite, Math.round(desk.x - 32), Math.round(desk.y - 58), 64, 64);
      ctx.restore();
    }

    // Chân bàn & Bàn gỗ nâu đỏ ấm áp
    ctx.fillStyle = '#451a03';
    ctx.fillRect(desk.x - 31, desk.y + 12, 5, 8);
    ctx.fillRect(desk.x + 26, desk.y + 12, 5, 8);

    ctx.fillStyle = '#9a4f1f';
    ctx.fillRect(desk.x - 35, desk.y - 10, 70, 16);
    ctx.fillStyle = '#b45f28';
    ctx.fillRect(desk.x - 35, desk.y - 10, 70, 3);
    ctx.fillStyle = '#6c3412';
    ctx.fillRect(desk.x - 35, desk.y + 6, 70, 9);
    ctx.strokeStyle = '#3b1806';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(desk.x - 35, desk.y - 10, 70, 25);

    // Thùng máy PC đặt bên cạnh bàn
    ctx.fillStyle = eraIdx <= 2 ? '#e2e8f0' : '#1e293b';
    ctx.fillRect(desk.x + 20, desk.y - 26, 11, 18);
    ctx.strokeStyle = '#475569';
    ctx.lineWidth = 1;
    ctx.strokeRect(desk.x + 20, desk.y - 26, 11, 18);

    // Màn hình máy tính theo kỷ nguyên
    if (eraIdx <= 1) {
      ctx.fillStyle = '#e2e8f0';
      ctx.fillRect(desk.x - 16, desk.y - 28, 28, 20);
      ctx.fillStyle = isWorking && !isTraining ? '#22c55e' : '#334155';
      ctx.fillRect(desk.x - 12, desk.y - 25, 20, 14);
    } else if (eraIdx <= 3) {
      ctx.fillStyle = '#334155';
      ctx.fillRect(desk.x - 19, desk.y - 30, 34, 20);
      ctx.fillStyle = isWorking && !isTraining ? '#38bdf8' : '#0f172a';
      ctx.fillRect(desk.x - 16, desk.y - 27, 28, 14);
    } else {
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(desk.x - 24, desk.y - 31, 42, 21);
      ctx.fillStyle = isWorking && !isTraining ? '#818cf8' : '#1e293b';
      ctx.fillRect(desk.x - 21, desk.y - 28, 36, 15);
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 1.2;
      ctx.strokeRect(desk.x - 24, desk.y - 31, 42, 21);
    }

    // Nhãn tên nhân viên viết gọn, rõ nét trên nền sàn
    const label = isTraining ? `${emp.name} (Đang học)` : emp.name;
    ctx.save();
    ctx.font = '700 12px "Be Vietnam Pro", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineWidth = 3.5;
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.92)';
    ctx.strokeText(label, desk.x, desk.y + 27);
    ctx.fillStyle = isTraining ? '#0284c7' : (DEPT_COLORS[emp.department] || '#1e293b');
    ctx.fillText(label, desk.x, desk.y + 27);
    ctx.restore();
  }

  _drawBubble(ctx, b) {
    const bob = Math.sin(this.animTimer / 160) * 4;
    const y = b.y + bob;
    const palette = {
      idea_yellow: { bg: '#fbbf24', border: '#ffffff', icon: '💡' },
      tech_blue:   { bg: '#0ea5e9', border: '#ffffff', icon: '⚙️' },
      art_pink:    { bg: '#ec4899', border: '#ffffff', icon: '🎨' },
      red_crisis:  { bg: '#ef4444', border: '#ffffff', icon: '⚠️' }
    };
    const style = palette[b.kind] || palette.idea_yellow;

    ctx.save();
    ctx.shadowColor = 'rgba(15, 23, 42, 0.28)';
    ctx.shadowBlur = 8;
    ctx.beginPath();
    ctx.arc(b.x, y, 20, 0, Math.PI * 2);
    ctx.fillStyle = style.bg;
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = style.border;
    ctx.stroke();

    ctx.font = '16px "Segoe UI Emoji", Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(style.icon, b.x, y + 1);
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