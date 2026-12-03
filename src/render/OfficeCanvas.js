// src/render/OfficeCanvas.js (v2.5 — Đồ họa Văn phòng Cao cấp: Ánh sáng cửa sổ, Sàn theo cấp, Nội thất Kỷ nguyên, Bàn ghế 3D)
import { SpriteFactory } from './SpriteFactory.js';

const DEPT_COLORS = {
  engineering: '#3b82f6',
  art: '#ec4899',
  design: '#eab308',
  audio: '#a855f7',
  qa: '#22c55e'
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
    const gridSize = officeLvl === 1 ? 7 : officeLvl === 2 ? 8 : 9;
    const minCoord = 1.4;
    const maxCoord = gridSize - 1.6;
    const rows = 3;
    const cols = 4;

    const desks = [];
    for (let r = 0; r < rows; r++) {
      const tRow = rows === 1 ? 0.5 : r / (rows - 1);
      const gy = minCoord + tRow * (maxCoord - minCoord);
      for (let c = 0; c < cols; c++) {
        const tCol = cols === 1 ? 0.5 : c / (cols - 1);
        const gx = minCoord + tCol * (maxCoord - minCoord);
        const iso = this._toIso(gx, gy);
        desks.push({
          slot: desks.length,
          gx,
          gy,
          x: Math.max(120, Math.min(this.W - 120, iso.x)),
          y: Math.max(175, Math.min(this.H - 48, iso.y))
        });
      }
    }
    return desks;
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

  _getTrophyCaseCanvas(trophyCount = 0) {
    const bucket = Math.min(8, Math.max(0, trophyCount));
    const key = `case_${bucket}`;
    if (this.trophyCaseCache.has(key)) return this.trophyCaseCache.get(key);

    const c = document.createElement('canvas');
    c.width = 96;
    c.height = 72;
    const ctx = c.getContext('2d');
    ctx.imageSmoothingEnabled = false;

    const O = '#151724';
    const W_LIGHT = '#b87a46';
    const W_MID = '#8c552b';
    const W_DARK = '#593318';

    ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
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
      ctx.fillStyle = '#192038';
      ctx.fillRect(sh.x, sh.y, sh.w, sh.h);
      ctx.fillStyle = '#2d3b66';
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

      ctx.fillStyle = 'rgba(147, 197, 253, 0.16)';
      ctx.fillRect(sh.x + 4, sh.y + 4, 10, sh.h - 8);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.35)';
      ctx.fillRect(sh.x + 6, sh.y + 5, 2, sh.h - 10);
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
    ctx.fillRect(x - 1, y + 2, 2, 4);
    ctx.fillRect(x + 9, y + 2, 2, 4);

    ctx.fillStyle = main;
    ctx.fillRect(x + 2, y + 2, 4, 5);
    ctx.fillStyle = hi;
    ctx.fillRect(x + 2, y + 2, 2, 3);
    ctx.fillStyle = sh;
    ctx.fillRect(x + 5, y + 3, 1, 4);

    ctx.fillStyle = main;
    ctx.fillRect(x + 4, y + 8, 2, 2);
    ctx.fillStyle = '#fef08a';
    ctx.fillRect(x + 3, y - 1, 4, 2);
  }

  _drawStudioSignboard(ctx, pTop, studioName, eraIdx) {
    const rawName = (studioName || 'XƯỞNG GAME').trim().toUpperCase();
    const displayText = rawName.length > 26 ? `${rawName.slice(0, 25)}…` : rawName;

    ctx.save();
    ctx.font = 'bold 14px "Be Vietnam Pro", "Segoe UI", sans-serif';
    const textW = ctx.measureText(displayText).width;
    const signW = Math.max(166, Math.min(360, Math.round(textW + 46)));
    const signH = 32;
    const signX = Math.round(pTop.x - signW / 2);
    const signY = Math.round(pTop.y - 118);

    // Thanh treo kim loại
    ctx.fillStyle = '#64748b';
    ctx.fillRect(signX + 20, signY + signH, 3, 14);
    ctx.fillRect(signX + signW - 23, signY + signH, 3, 14);

    // Bóng đổ
    ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
    this._roundRect(ctx, signX + 3, signY + 5, signW, signH, 8);
    ctx.fill();

    let bgGrad = ctx.createLinearGradient(signX, signY, signX, signY + signH);
    let border = '#f59e0b';
    let textColor = '#fef3c7';
    let accentDot = '#fbbf24';

    if (eraIdx <= 1) {
      bgGrad.addColorStop(0, '#633c1c');
      bgGrad.addColorStop(1, '#3d2410');
    } else if (eraIdx <= 3) {
      bgGrad.addColorStop(0, '#273654');
      bgGrad.addColorStop(1, '#141d33');
      border = '#38bdf8';
      textColor = '#f8fafc';
      accentDot = '#7dd3fc';
    } else {
      bgGrad.addColorStop(0, '#1e1b4b');
      bgGrad.addColorStop(1, '#090d1a');
      border = '#c084fc';
      textColor = '#f5d0fe';
      accentDot = '#22d3ee';
      ctx.shadowColor = 'rgba(192, 132, 252, 0.65)';
      ctx.shadowBlur = 14;
    }

    ctx.fillStyle = bgGrad;
    this._roundRect(ctx, signX, signY, signW, signH, 8);
    ctx.fill();

    ctx.lineWidth = 2.5;
    ctx.strokeStyle = border;
    ctx.stroke();
    ctx.shadowBlur = 0;

    // Viền sáng trên tạo cảm giác 3D
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.22)';
    ctx.lineWidth = 1;
    this._roundRect(ctx, signX + 2, signY + 2, signW - 4, signH - 4, 6);
    ctx.stroke();

    // Đèn trang trí hai bên
    ctx.fillStyle = accentDot;
    ctx.beginPath();
    ctx.arc(signX + 14, signY + signH / 2, 3, 0, Math.PI * 2);
    ctx.arc(signX + signW - 14, signY + signH / 2, 3, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = textColor;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(displayText, signX + signW / 2, signY + signH / 2 + 0.5);
    ctx.restore();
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

    if (officeLvl !== this.lastOfficeLevel) {
      this.lastOfficeLevel = officeLvl;
      this.desks = this._buildDeskLayout(officeLvl);
    }

    const isWorking = !!state.activeProject;
    const primaryPlat = isWorking && this.data
      ? this.data.platformsMap.get(state.activeProject.platformIds[0])
      : null;
    const isVRProject = !!primaryPlat?.is_vr;

    // Nền không gian chuyển sắc dịu mắt
    const bgGrad = ctx.createRadialGradient(this.W / 2, 220, 40, this.W / 2, 280, 560);
    bgGrad.addColorStop(0, eraIdx >= 4 ? '#17203d' : '#181e33');
    bgGrad.addColorStop(1, '#090d1a');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, this.W, this.H);

    this._drawRoom(ctx, officeLvl, eraIdx, state.studio.name);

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

    for (const b of this.bubbles) {
      this._drawBubble(ctx, b);
    }

    for (const p of this.particles) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, Math.min(1, p.ttl / 1000));
      ctx.font = 'bold 13px "Be Vietnam Pro", "Segoe UI", sans-serif';
      ctx.textAlign = 'center';
      ctx.strokeStyle = '#090c16';
      ctx.lineWidth = 3;
      ctx.strokeText(p.text, p.x, p.y);
      ctx.fillStyle = p.color;
      ctx.fillText(p.text, p.x, p.y);
      ctx.restore();
    }

    const officeName = this.data?.officeLevels[officeLvl - 1]?.name || `Văn phòng Cấp ${officeLvl}`;
    ctx.save();
    ctx.font = '600 12.5px "Be Vietnam Pro", "Segoe UI", sans-serif';
    ctx.textAlign = 'right';
    ctx.fillStyle = 'rgba(203, 213, 225, 0.85)';
    ctx.fillText(`🏢 ${state.studio.name} • ${officeName}`, this.W - 18, this.H - 14);
    ctx.restore();
  }

  _drawRoom(ctx, officeLvl, eraIdx, studioName) {
    const gridSize = officeLvl === 1 ? 7 : officeLvl === 2 ? 8 : 9;
    const pTop = this._toIso(0, 0);
    const pRight = this._toIso(gridSize, 0);
    const pBottom = this._toIso(gridSize, gridSize);
    const pLeft = this._toIso(0, gridSize);
    const wallH = 88;

    // Bóng đổ tổng thể dưới khối văn phòng
    ctx.save();
    ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
    ctx.beginPath();
    ctx.moveTo(pTop.x, pTop.y + 18);
    ctx.lineTo(pRight.x + 8, pRight.y + 18);
    ctx.lineTo(pBottom.x, pBottom.y + 22);
    ctx.lineTo(pLeft.x - 8, pLeft.y + 18);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    // Tường trái (gradient chiều sâu)
    const leftWallGrad = ctx.createLinearGradient(pLeft.x, pLeft.y - wallH, pTop.x, pTop.y);
    leftWallGrad.addColorStop(0, eraIdx >= 4 ? '#232e52' : '#2a304a');
    leftWallGrad.addColorStop(1, eraIdx >= 4 ? '#19213c' : '#1f243a');
    ctx.fillStyle = leftWallGrad;
    ctx.beginPath();
    ctx.moveTo(pLeft.x, pLeft.y);
    ctx.lineTo(pTop.x, pTop.y);
    ctx.lineTo(pTop.x, pTop.y - wallH);
    ctx.lineTo(pLeft.x, pLeft.y - wallH);
    ctx.closePath();
    ctx.fill();

    // Tường phải (tối hơn nhẹ tạo khối 3D)
    const rightWallGrad = ctx.createLinearGradient(pTop.x, pTop.y - wallH, pRight.x, pRight.y);
    rightWallGrad.addColorStop(0, eraIdx >= 4 ? '#1b2442' : '#21263d');
    rightWallGrad.addColorStop(1, eraIdx >= 4 ? '#12182d' : '#171b2d');
    ctx.fillStyle = rightWallGrad;
    ctx.beginPath();
    ctx.moveTo(pTop.x, pTop.y);
    ctx.lineTo(pRight.x, pRight.y);
    ctx.lineTo(pRight.x, pRight.y - wallH);
    ctx.lineTo(pTop.x, pTop.y - wallH);
    ctx.closePath();
    ctx.fill();

    // Viền nóc tường 3D
    ctx.strokeStyle = eraIdx >= 4 ? '#6366f1' : '#475569';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(pLeft.x, pLeft.y - wallH);
    ctx.lineTo(pTop.x, pTop.y - wallH);
    ctx.lineTo(pRight.x, pRight.y - wallH);
    ctx.stroke();

    // Bảng màu sàn theo cấp độ văn phòng
    const floorPalettes = {
      1: ['#2b314a', '#23283d'], // Gara
      2: ['#3d312a', '#332822'], // Văn phòng gỗ ấm
      3: ['#24324d', '#1d2840'], // Tầng cao ốc thảm xanh
      4: ['#1d2a47', '#162038']  // Studio Campus hiện đại
    };
    const [tileA, tileB] = floorPalettes[officeLvl] || floorPalettes[1];

    for (let gx = 0; gx < gridSize; gx++) {
      for (let gy = 0; gy < gridSize; gy++) {
        const c1 = this._toIso(gx, gy);
        const c2 = this._toIso(gx + 1, gy);
        const c3 = this._toIso(gx + 1, gy + 1);
        const c4 = this._toIso(gx, gy + 1);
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

    // Dày sàn 3D ở 2 cạnh trước (pLeft -> pBottom -> pRight)
    ctx.fillStyle = '#111626';
    ctx.beginPath();
    ctx.moveTo(pLeft.x, pLeft.y);
    ctx.lineTo(pBottom.x, pBottom.y);
    ctx.lineTo(pBottom.x, pBottom.y + 10);
    ctx.lineTo(pLeft.x, pLeft.y + 10);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#0c101d';
    ctx.beginPath();
    ctx.moveTo(pBottom.x, pBottom.y);
    ctx.lineTo(pRight.x, pRight.y);
    ctx.lineTo(pRight.x, pRight.y + 10);
    ctx.lineTo(pBottom.x, pBottom.y + 10);
    ctx.closePath();
    ctx.fill();

    // Viền sàn phát sáng nhẹ
    ctx.strokeStyle = officeLvl >= 4 ? '#38bdf8' : '#475569';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(pTop.x, pTop.y);
    ctx.lineTo(pRight.x, pRight.y);
    ctx.lineTo(pBottom.x, pBottom.y);
    ctx.lineTo(pLeft.x, pLeft.y);
    ctx.closePath();
    ctx.stroke();

    // Thảm trang trí trung tâm (từ Văn phòng Cấp 2 trở lên)
    if (officeLvl >= 2) {
      const r1 = this._toIso(1.6, 1.6);
      const r2 = this._toIso(gridSize - 1.6, 1.6);
      const r3 = this._toIso(gridSize - 1.6, gridSize - 1.6);
      const r4 = this._toIso(1.6, gridSize - 1.6);
      ctx.fillStyle = officeLvl >= 3 ? 'rgba(56, 189, 248, 0.08)' : 'rgba(251, 191, 36, 0.06)';
      ctx.beginPath();
      ctx.moveTo(r1.x, r1.y);
      ctx.lineTo(r2.x, r2.y);
      ctx.lineTo(r3.x, r3.y);
      ctx.lineTo(r4.x, r4.y);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = officeLvl >= 3 ? 'rgba(56, 189, 248, 0.25)' : 'rgba(251, 191, 36, 0.22)';
      ctx.lineWidth = 1;
      ctx.stroke();
    }

    // Tủ cúp GOTY Pixel trên tường trái
    const trophies = this.store.getState().studio.gotyTrophies || 0;
    const caseCanvas = this._getTrophyCaseCanvas(trophies);
    ctx.save();
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(caseCanvas, Math.round(pTop.x - 155), Math.round(pTop.y - 68), 96, 72);
    ctx.restore();

    // Tủ Server nhấp nháy đèn LED (xuất hiện từ Kỷ nguyên 3 trở đi bên tường trái)
    if (eraIdx >= 2) {
      const sx = pTop.x - 216;
      const sy = pTop.y - 38;
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(sx, sy, 32, 50);
      ctx.strokeStyle = '#334155';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(sx, sy, 32, 50);
      for (let i = 0; i < 4; i++) {
        ctx.fillStyle = '#1e293b';
        ctx.fillRect(sx + 4, sy + 6 + i * 10, 24, 6);
        const blink = Math.floor(this.animTimer / 350 + i) % 2 === 0;
        ctx.fillStyle = blink ? '#22c55e' : '#38bdf8';
        ctx.fillRect(sx + 6, sy + 8 + i * 10, 3, 2);
      }
    }

    // Chậu cây trang trí góc trên giữa
    ctx.fillStyle = 'rgba(0,0,0,0.3)';
    ctx.beginPath();
    ctx.ellipse(pTop.x, pTop.y - 20, 14, 6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#92400e';
    ctx.fillRect(pTop.x - 10, pTop.y - 44, 20, 22);
    ctx.fillStyle = '#b45309';
    ctx.fillRect(pTop.x - 12, pTop.y - 46, 24, 5);
    ctx.fillStyle = '#15803d';
    ctx.fillRect(pTop.x - 18, pTop.y - 68, 36, 24);
    ctx.fillStyle = '#22c55e';
    ctx.fillRect(pTop.x - 12, pTop.y - 76, 24, 14);
    ctx.fillStyle = '#86efac';
    ctx.fillRect(pTop.x - 6, pTop.y - 74, 8, 6);

    // 2 Cửa sổ kính có khung & ánh sáng xiên xuống sàn
    const drawWindow = (wx, wy) => {
      // Tia sáng hắt xuống sàn
      ctx.fillStyle = 'rgba(56, 189, 248, 0.08)';
      ctx.beginPath();
      ctx.moveTo(wx, wy + 34);
      ctx.lineTo(wx + 28, wy + 46);
      ctx.lineTo(wx - 12, wy + 78);
      ctx.lineTo(wx - 40, wy + 64);
      ctx.closePath();
      ctx.fill();

      // Khung cửa sổ
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(wx - 2, wy - 2, 30, 38);
      const winGrad = ctx.createLinearGradient(wx, wy, wx, wy + 34);
      winGrad.addColorStop(0, '#7dd3fc');
      winGrad.addColorStop(1, '#0284c7');
      ctx.fillStyle = winGrad;
      ctx.fillRect(wx, wy, 26, 34);
      // Thanh chia ô kính
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(wx + 12, wy, 2, 34);
      ctx.fillRect(wx, wy + 16, 26, 2);
      // Vệt sáng phản chiếu
      ctx.fillStyle = 'rgba(255, 255, 255, 0.35)';
      ctx.fillRect(wx + 3, wy + 3, 4, 10);
    };
    drawWindow(pTop.x + 56, pTop.y - 54);
    drawWindow(pTop.x + 92, pTop.y - 36);

    // Biển hiệu tên công ty
    this._drawStudioSignboard(ctx, pTop, studioName, eraIdx);
  }

  _drawWorkstation(ctx, emp, desk, isWorking, eraIdx, isVRProject) {
    const isTraining = !!emp.training;
    const isTired = emp.stamina < 30;

    // Bóng đổ dưới cụm bàn ghế
    ctx.fillStyle = 'rgba(0, 0, 0, 0.32)';
    ctx.beginPath();
    ctx.ellipse(desk.x, desk.y + 12, 38, 12, 0, 0, Math.PI * 2);
    ctx.fill();

    // Tựa ghế phía sau nhân viên
    ctx.fillStyle = '#1e293b';
    this._roundRect(ctx, desk.x - 14, desk.y - 34, 28, 18, 4);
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

    // Chân bàn
    ctx.fillStyle = '#3b210e';
    ctx.fillRect(desk.x - 31, desk.y + 12, 5, 8);
    ctx.fillRect(desk.x + 26, desk.y + 12, 5, 8);

    // Mặt bàn & cạnh trước 3D
    ctx.fillStyle = '#8b5329';
    ctx.fillRect(desk.x - 34, desk.y - 10, 68, 16);
    ctx.fillStyle = '#a86938';
    ctx.fillRect(desk.x - 34, desk.y - 10, 68, 3);
    ctx.fillStyle = '#573317';
    ctx.fillRect(desk.x - 34, desk.y + 6, 68, 10);
    ctx.strokeStyle = '#1e130a';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(desk.x - 34, desk.y - 10, 68, 26);

    // Ánh sáng hắt nhẹ từ màn hình khi đang làm dự án
    if (isWorking && !isTraining) {
      const glowColor = eraIdx <= 1 ? 'rgba(34, 197, 94, 0.2)' : eraIdx <= 3 ? 'rgba(56, 189, 248, 0.24)' : 'rgba(168, 85, 247, 0.28)';
      ctx.fillStyle = glowColor;
      ctx.beginPath();
      ctx.ellipse(desk.x, desk.y - 12, 26, 9, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // Màn hình máy tính tiến hóa theo kỷ nguyên
    if (eraIdx <= 1) {
      ctx.fillStyle = '#cbd5e1';
      ctx.fillRect(desk.x - 14, desk.y - 28, 28, 20);
      ctx.fillStyle = isWorking && !isTraining ? '#22c55e' : '#334155';
      ctx.fillRect(desk.x - 10, desk.y - 25, 20, 14);
    } else if (eraIdx <= 3) {
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(desk.x - 18, desk.y - 30, 36, 20);
      ctx.fillStyle = isWorking && !isTraining ? '#38bdf8' : '#0f172a';
      ctx.fillRect(desk.x - 15, desk.y - 27, 30, 14);
    } else {
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(desk.x - 24, desk.y - 32, 48, 22);
      ctx.fillStyle = isWorking && !isTraining ? '#818cf8' : '#1e293b';
      ctx.fillRect(desk.x - 21, desk.y - 29, 42, 16);
      ctx.strokeStyle = '#a855f7';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(desk.x - 24, desk.y - 32, 48, 22);
    }

    // Bảng tên nhân viên
    const label = isTraining ? `${emp.name} (Đang học)` : emp.name;
    ctx.save();
    ctx.font = 'bold 12px "Be Vietnam Pro", "Segoe UI", sans-serif';
    const textW = ctx.measureText(label).width;
    const pillW = Math.max(66, textW + 24);
    const pillH = 22;
    const pillX = Math.round(desk.x - pillW / 2);
    const pillY = Math.round(desk.y + 18);

    ctx.fillStyle = 'rgba(9, 13, 26, 0.92)';
    this._roundRect(ctx, pillX, pillY, pillW, pillH, 6);
    ctx.fill();

    ctx.strokeStyle = isTraining ? '#38bdf8' : (DEPT_COLORS[emp.department] || '#64748b');
    ctx.lineWidth = 1.5;
    ctx.stroke();

    ctx.fillStyle = isTraining ? '#38bdf8' : (DEPT_COLORS[emp.department] || '#cbd5e1');
    ctx.beginPath();
    ctx.arc(pillX + 10, pillY + pillH / 2, 3.5, 0, Math.PI * 2);
    ctx.fill();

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
      idea_yellow: { bg: '#fbbf24', border: '#fef08a', glow: 'rgba(251, 191, 36, 0.45)', icon: '💡' },
      tech_blue:   { bg: '#3b82f6', border: '#bfdbfe', glow: 'rgba(59, 130, 246, 0.45)', icon: '⚙️' },
      art_pink:    { bg: '#ec4899', border: '#fbcfe8', glow: 'rgba(236, 72, 153, 0.45)', icon: '🎨' },
      red_crisis:  { bg: '#ef4444', border: '#fecaca', glow: 'rgba(239, 68, 68, 0.55)', icon: '⚠️' }
    };
    const style = palette[b.kind] || palette.idea_yellow;

    ctx.save();
    ctx.shadowColor = style.glow;
    ctx.shadowBlur = 14;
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