// src/render/OfficeCanvas.js (v2.2 — Biển hiệu Tên Công ty theo Kỷ nguyên + Tủ cúp GOTY Pixel)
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
    this.trophyCaseCache = new Map();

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

    ctx.fillStyle = 'rgba(0, 0, 0, 0.32)';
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
    ctx.fillRect(30, 58, 36, 10);
    ctx.fillStyle = '#fbbf24';
    ctx.fillRect(31, 59, 34, 8);
    ctx.fillStyle = '#18181b';
    ctx.font = 'bold 6px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('GOTY HALL', 48, 65);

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
    const rawName = (studioName || 'GAME STUDIO').trim().toUpperCase();
    const displayText = rawName.length > 26 ? `${rawName.slice(0, 25)}…` : rawName;

    ctx.save();
    ctx.font = 'bold 14px "Segoe UI", Arial, sans-serif';
    const textW = ctx.measureText(displayText).width;
    const signW = Math.max(150, Math.min(340, Math.round(textW + 40)));
    const signH = 30;
    const signX = Math.round(pTop.x - signW / 2);
    const signY = Math.round(pTop.y - 116);

    // Dây/Giá treo nối từ biển hiệu xuống đỉnh tường văn phòng
    ctx.fillStyle = '#475569';
    ctx.fillRect(signX + 18, signY + signH, 3, 12);
    ctx.fillRect(signX + signW - 21, signY + signH, 3, 12);

    // Bóng đổ nhẹ phía sau biển hiệu
    ctx.fillStyle = 'rgba(0, 0, 0, 0.42)';
    this._roundRect(ctx, signX + 3, signY + 4, signW, signH, 6);
    ctx.fill();

    // Phong cách biển hiệu tiến hóa theo kỷ nguyên
    let bg = '#4a2e16';
    let border = '#d97706';
    let textColor = '#fef3c7';
    let accentDot = '#fbbf24';

    if (eraIdx >= 2 && eraIdx <= 3) {
      bg = '#1e293b';
      border = '#60a5fa';
      textColor = '#f8fafc';
      accentDot = '#38bdf8';
    } else if (eraIdx >= 4) {
      bg = '#0f172a';
      border = '#a855f7';
      textColor = '#f5d0fe';
      accentDot = '#22d3ee';
      ctx.shadowColor = 'rgba(168, 85, 247, 0.55)';
      ctx.shadowBlur = 10;
    }

    ctx.fillStyle = bg;
    this._roundRect(ctx, signX, signY, signW, signH, 6);
    ctx.fill();

    ctx.lineWidth = 2.5;
    ctx.strokeStyle = border;
    ctx.stroke();
    ctx.shadowBlur = 0;

    // Ốc vít / Đèn trang trí hai bên biển hiệu
    ctx.fillStyle = accentDot;
    ctx.beginPath();
    ctx.arc(signX + 12, signY + signH / 2, 3, 0, Math.PI * 2);
    ctx.arc(signX + signW - 12, signY + signH / 2, 3, 0, Math.PI * 2);
    ctx.fill();

    // Tên công ty sắc nét ở chính giữa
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

    this._drawRoom(ctx, officeLvl, eraIdx, state.studio.name);

    const visibleStaff = state.staff
      .slice(0, 12)
      .map(emp => {
        const desk = this.desks[emp.deskSlot % this.desks.length];
        return { emp, desk };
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
      ctx.font = 'bold 14px "Segoe UI", Arial, sans-serif';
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
    ctx.font = '600 13px "Segoe UI", Arial, sans-serif';
    ctx.textAlign = 'right';
    ctx.fillStyle = 'rgba(203, 213, 225, 0.78)';
    ctx.fillText(`🏢 ${state.studio.name} • ${officeName}`, this.W - 18, this.H - 14);
    ctx.restore();
  }

  _drawRoom(ctx, officeLvl, eraIdx, studioName) {
    const gridSize = officeLvl === 1 ? 7 : officeLvl === 2 ? 8 : 9;
    const pTop = this._toIso(0, 0);
    const pRight = this._toIso(gridSize, 0);
    const pBottom = this._toIso(gridSize, gridSize);
    const pLeft = this._toIso(0, gridSize);

    ctx.fillStyle = eraIdx >= 4 ? '#1e2640' : '#25293e';
    ctx.beginPath();
    ctx.moveTo(pLeft.x, pLeft.y);
    ctx.lineTo(pTop.x, pTop.y);
    ctx.lineTo(pTop.x, pTop.y - 84);
    ctx.lineTo(pLeft.x, pLeft.y - 84);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = eraIdx >= 4 ? '#181f36' : '#1e2236';
    ctx.beginPath();
    ctx.moveTo(pTop.x, pTop.y);
    ctx.lineTo(pRight.x, pRight.y);
    ctx.lineTo(pRight.x, pRight.y - 84);
    ctx.lineTo(pTop.x, pTop.y - 84);
    ctx.closePath();
    ctx.fill();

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

    ctx.strokeStyle = '#3f4b73';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(pTop.x, pTop.y);
    ctx.lineTo(pRight.x, pRight.y);
    ctx.lineTo(pBottom.x, pBottom.y);
    ctx.lineTo(pLeft.x, pLeft.y);
    ctx.closePath();
    ctx.stroke();

    // Tủ cúp GOTY Pixel chi tiết trên tường trái
    const trophies = this.store.getState().studio.gotyTrophies || 0;
    const caseCanvas = this._getTrophyCaseCanvas(trophies);
    ctx.save();
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(caseCanvas, Math.round(pTop.x - 155), Math.round(pTop.y - 68), 96, 72);
    ctx.restore();

    // Chậu cây & Cửa sổ
    ctx.fillStyle = '#854d0e';
    ctx.fillRect(pTop.x - 10, pTop.y - 44, 20, 22);
    ctx.fillStyle = '#16a34a';
    ctx.fillRect(pTop.x - 18, pTop.y - 68, 36, 26);
    ctx.fillStyle = '#4ade80';
    ctx.fillRect(pTop.x - 10, pTop.y - 76, 20, 12);

    ctx.fillStyle = '#38bdf8';
    ctx.fillRect(pTop.x + 56, pTop.y - 54, 24, 32);
    ctx.fillRect(pTop.x + 86, pTop.y - 40, 24, 32);

    // Biển hiệu tên công ty treo trên văn phòng
    this._drawStudioSignboard(ctx, pTop, studioName, eraIdx);
  }

  _drawWorkstation(ctx, emp, desk, isWorking, eraIdx, isVRProject) {
    const isTraining = !!emp.training;
    const isTired = emp.stamina < 30;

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

    ctx.fillStyle = '#784824';
    ctx.fillRect(desk.x - 34, desk.y - 10, 68, 16);
    ctx.fillStyle = '#573317';
    ctx.fillRect(desk.x - 34, desk.y + 6, 68, 10);
    ctx.strokeStyle = '#1e130a';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(desk.x - 34, desk.y - 10, 68, 26);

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

    const label = isTraining ? `${emp.name} (Đi học)` : emp.name;
    ctx.save();
    ctx.font = 'bold 12px "Segoe UI", Arial, sans-serif';
    const textW = ctx.measureText(label).width;
    const pillW = Math.max(66, textW + 24);
    const pillH = 22;
    const pillX = Math.round(desk.x - pillW / 2);
    const pillY = Math.round(desk.y + 18);

    ctx.fillStyle = 'rgba(11, 15, 28, 0.92)';
    this._roundRect(ctx, pillX, pillY, pillW, pillH, 5);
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