// src/render/OfficeCanvas.js (v1.4 — High-DPI Crisp Text + Sharp Pixel Art)
import { SpriteFactory } from './SpriteFactory.js';

const DEPT_COLORS = {
  engineering: '#3b82f6',
  art: '#ec4899',
  design: '#eab308',
  audio: '#a855f7',
  qa: '#22c55e'
};

export class OfficeCanvas {
  constructor(canvas, store, bus, dataPack) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.store = store;
    this.bus = bus;
    this.data = dataPack;
    this.sprites = new SpriteFactory();

    // Nâng độ phân giải nội bộ lên 960x540 để chữ cực nét, không bị vỡ pixel
    this.W = 960;
    this.H = 540;
    this.canvas.width = this.W;
    this.canvas.height = this.H;

    this.bubbles = [];
    this.particles = [];
    this.animTimer = 0;
    this.desks = this._buildDeskLayout();

    this._bindEvents();
  }

  _buildDeskLayout() {
    // 12 vị trí bàn làm việc theo lưới Isometric cân đối trên sân khấu 960x540
    const coords = [
      { gx: 1.5, gy: 1.5 }, { gx: 3.3, gy: 1.5 }, { gx: 5.1, gy: 1.5 }, { gx: 6.9, gy: 1.5 },
      { gx: 1.5, gy: 3.5 }, { gx: 3.3, gy: 3.5 }, { gx: 5.1, gy: 3.5 }, { gx: 6.9, gy: 3.5 },
      { gx: 1.5, gy: 5.5 }, { gx: 3.3, gy: 5.5 }, { gx: 5.1, gy: 5.5 }, { gx: 6.9, gy: 5.5 }
    ];
    return coords.map((c, idx) => {
      const iso = this._toIso(c.gx, c.gy);
      return { slot: idx, x: iso.x, y: iso.y };
    });
  }

  _toIso(gx, gy) {
    const originX = this.W / 2;
    const originY = 128;
    const tileW = 48;
    const tileH = 24;
    return {
      x: Math.round(originX + (gx - gy) * tileW),
      y: Math.round(originY + (gx + gy) * tileH)
    };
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
        code: '#60a5fa',
        art: '#f472b6',
        design: '#fbbf24',
        audio: '#c084fc',
        bug_fix: '#4ade80'
      };
      this.particles.push({
        x: desk.x + (Math.random() * 24 - 12),
        y: desk.y - 52,
        text: type === 'bug_fix' ? `-${amount} Bug` : `+${amount}`,
        color: colorMap[type] || '#ffffff',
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
    const isWorking = !!state.activeProject;
    const primaryPlat = isWorking && this.data
      ? this.data.platformsMap.get(state.activeProject.platformIds[0])
      : null;
    const isVRProject = !!primaryPlat?.is_vr;

    ctx.clearRect(0, 0, this.W, this.H);

    // 1. Nền phòng Isometric
    this._drawRoom(ctx, officeLvl, eraIdx);

    // 2. Sắp xếp nhân viên theo chiều sâu Isometric (y tăng dần) để không bị đè hình
    const visibleStaff = state.staff
      .slice(0, 12)
      .map(emp => {
        const desk = this.desks[emp.deskSlot % this.desks.length];
        return { emp, desk };
      })
      .sort((a, b) => a.desk.y - b.desk.y);

    // Vẽ bàn, nhân vật pixel sắc nét và bảng tên chữ nét căng
    for (const { emp, desk } of visibleStaff) {
      this._drawWorkstation(ctx, emp, desk, isWorking, eraIdx, isVRProject);
    }

    // 3. Bong bóng ý tưởng (Click được)
    for (const b of this.bubbles) {
      this._drawBubble(ctx, b);
    }

    // 4. Hạt điểm bay lên
    for (const p of this.particles) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, Math.min(1, p.ttl / 1000));
      ctx.font = 'bold 14px "Segoe UI", Arial, sans-serif';
      ctx.textAlign = 'center';
      ctx.strokeStyle = '#090c16';
      ctx.lineWidth = 3;
      ctx.strokeText(p.text, p.x, p.y);
      ctx.fillStyle = p.color;
      ctx.fillText(p.text, p.x, p.y);
      ctx.restore();
    }

    // 5. Nhãn tên văn phòng góc dưới phải
    const officeName = this.data?.officeLevels[officeLvl - 1]?.name || `Văn phòng Cấp ${officeLvl}`;
    ctx.save();
    ctx.font = '600 13px "Segoe UI", Arial, sans-serif';
    ctx.textAlign = 'right';
    ctx.fillStyle = 'rgba(203, 213, 225, 0.75)';
    ctx.fillText(`🏢 ${officeName}`, this.W - 18, this.H - 14);
    ctx.restore();
  }

  _drawRoom(ctx, officeLvl, eraIdx) {
    const gridSize = officeLvl === 1 ? 7 : officeLvl === 2 ? 8 : 9;
    const pTop = this._toIso(0, 0);
    const pRight = this._toIso(gridSize, 0);
    const pBottom = this._toIso(gridSize, gridSize);
    const pLeft = this._toIso(0, gridSize);

    // Tường trái
    ctx.fillStyle = eraIdx >= 4 ? '#1e2640' : '#25293e';
    ctx.beginPath();
    ctx.moveTo(pLeft.x, pLeft.y);
    ctx.lineTo(pTop.x, pTop.y);
    ctx.lineTo(pTop.x, pTop.y - 84);
    ctx.lineTo(pLeft.x, pLeft.y - 84);
    ctx.closePath();
    ctx.fill();

    // Tường phải
    ctx.fillStyle = eraIdx >= 4 ? '#181f36' : '#1e2236';
    ctx.beginPath();
    ctx.moveTo(pTop.x, pTop.y);
    ctx.lineTo(pRight.x, pRight.y);
    ctx.lineTo(pRight.x, pRight.y - 84);
    ctx.lineTo(pTop.x, pTop.y - 84);
    ctx.closePath();
    ctx.fill();

    // Sàn gạch caro Isometric
    for (let gx = 0; gx < gridSize; gx++) {
      for (let gy = 0; gy < gridSize; gy++) {
        const c1 = this._toIso(gx, gy);
        const c2 = this._toIso(gx + 1, gy);
        const c3 = this._toIso(gx + 1, gy + 1);
        const c4 = this._toIso(gx, gy + 1);
        ctx.fillStyle = (gx + gy) % 2 === 0 ? '#2b314a' : '#23283d';
        ctx.beginPath();
        ctx.moveTo(c1.x, c1.y);
        ctx.lineTo(c2.x, c2.y);
        ctx.lineTo(c3.x, c3.y);
        ctx.lineTo(c4.x, c4.y);
        ctx.closePath();
        ctx.fill();
      }
    }

    // Viền sàn
    ctx.strokeStyle = '#3f4b73';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(pTop.x, pTop.y);
    ctx.lineTo(pRight.x, pRight.y);
    ctx.lineTo(pBottom.x, pBottom.y);
    ctx.lineTo(pLeft.x, pLeft.y);
    ctx.closePath();
    ctx.stroke();

    // Trang trí: Chậu cây, Cửa sổ trời & Kệ cúp GOTY
    ctx.fillStyle = '#854d0e';
    ctx.fillRect(pTop.x - 10, pTop.y - 44, 20, 22);
    ctx.fillStyle = '#16a34a';
    ctx.fillRect(pTop.x - 18, pTop.y - 68, 36, 26);
    ctx.fillStyle = '#4ade80';
    ctx.fillRect(pTop.x - 10, pTop.y - 76, 20, 12);

    // Cửa sổ
    ctx.fillStyle = '#38bdf8';
    ctx.fillRect(pTop.x + 56, pTop.y - 54, 24, 32);
    ctx.fillRect(pTop.x + 86, pTop.y - 40, 24, 32);

    // Kệ cúp GOTY (nếu đã đạt giải)
    const trophies = this.store.getState().studio.gotyTrophies || 0;
    if (trophies > 0) {
      ctx.fillStyle = '#78350f';
      ctx.fillRect(pTop.x - 95, pTop.y - 26, 56, 7);
      const count = Math.min(4, trophies);
      for (let i = 0; i < count; i++) {
        ctx.fillStyle = '#fbbf24';
        ctx.fillRect(pTop.x - 90 + i * 13, pTop.y - 38, 8, 12);
      }
    }
  }

  _drawWorkstation(ctx, emp, desk, isWorking, eraIdx, isVRProject) {
    const isTraining = !!emp.training;
    const isTired = emp.stamina < 30;

    // 1. Nhân vật Pixel 32x32 phóng to 2x (64x64px) sắc cạnh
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

    // 2. Bàn làm việc
    ctx.fillStyle = '#784824';
    ctx.fillRect(desk.x - 34, desk.y - 10, 68, 16);
    ctx.fillStyle = '#573317';
    ctx.fillRect(desk.x - 34, desk.y + 6, 68, 10);
    ctx.strokeStyle = '#1e130a';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(desk.x - 34, desk.y - 10, 68, 26);

    // 3. Màn hình máy tính theo kỷ nguyên
    if (eraIdx <= 1) {
      // CRT dày thập niên 70-80
      ctx.fillStyle = '#cbd5e1';
      ctx.fillRect(desk.x - 14, desk.y - 28, 28, 20);
      ctx.fillStyle = isWorking && !isTraining ? '#22c55e' : '#334155';
      ctx.fillRect(desk.x - 10, desk.y - 25, 20, 14);
    } else if (eraIdx <= 3) {
      // Màn hình phẳng LCD
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(desk.x - 18, desk.y - 30, 36, 20);
      ctx.fillStyle = isWorking && !isTraining ? '#38bdf8' : '#0f172a';
      ctx.fillRect(desk.x - 15, desk.y - 27, 30, 14);
    } else {
      // Màn hình đôi siêu rộng RGB (GĐ 5-7)
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(desk.x - 24, desk.y - 32, 48, 22);
      ctx.fillStyle = isWorking && !isTraining ? '#818cf8' : '#1e293b';
      ctx.fillRect(desk.x - 21, desk.y - 29, 42, 16);
      ctx.strokeStyle = '#a855f7';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(desk.x - 24, desk.y - 32, 48, 22);
    }

    // 4. Bảng tên nhân viên độ phân giải cao (Chữ nét căng, có chấm màu phòng ban)
    const label = isTraining ? `${emp.name} (Đi học)` : emp.name;
    ctx.save();
    ctx.font = 'bold 12px "Segoe UI", Arial, sans-serif';
    const textW = ctx.measureText(label).width;
    const pillW = Math.max(66, textW + 24);
    const pillH = 22;
    const pillX = Math.round(desk.x - pillW / 2);
    const pillY = Math.round(desk.y + 18);

    // Nền thẻ tên bo góc tối màu tương phản cao
    ctx.fillStyle = 'rgba(11, 15, 28, 0.92)';
    this._roundRect(ctx, pillX, pillY, pillW, pillH, 5);
    ctx.fill();

    ctx.strokeStyle = isTraining ? '#38bdf8' : (DEPT_COLORS[emp.department] || '#64748b');
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // Chấm tròn màu phòng ban bên trái tên
    ctx.fillStyle = isTraining ? '#38bdf8' : (DEPT_COLORS[emp.department] || '#cbd5e1');
    ctx.beginPath();
    ctx.arc(pillX + 10, pillY + pillH / 2, 3.5, 0, Math.PI * 2);
    ctx.fill();

    // Chữ tên nhân vật sắc nét
    ctx.fillStyle = isTraining ? '#7dd3fc' : '#f8fafc';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, pillX + 18, pillY + pillH / 2 + 0.5);
    ctx.restore();
  }

  _drawBubble(ctx, b) {
    const bob = Math.sin(this.animTimer / 160) * 4;
    const y = b.y + bob;
    const palette = {
      idea_yellow: { bg: '#fbbf24', border: '#fef08a', icon: '💡' },
      tech_blue:   { bg: '#3b82f6', border: '#bfdbfe', icon: '⚙️' },
      art_pink:    { bg: '#ec4899', border: '#fbcfe8', icon: '🎨' },
      red_crisis:  { bg: '#ef4444', border: '#fecaca', icon: '⚠️' }
    };
    const style = palette[b.kind] || palette.idea_yellow;

    ctx.save();
    ctx.beginPath();
    ctx.arc(b.x, y, 20, 0, Math.PI * 2);
    ctx.fillStyle = style.bg;
    ctx.fill();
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