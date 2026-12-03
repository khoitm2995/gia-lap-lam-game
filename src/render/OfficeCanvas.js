// src/render/OfficeCanvas.js (v2.6 — Bố trí bàn đồng đều trong phòng & Việt hóa nhãn hiển thị)
import { PixelSpriteFactory } from './PixelSpriteFactory.js';

const DEPT_VI = {
  engineering: 'Lập trình',
  art: 'Đồ họa',
  design: 'Thiết kế',
  audio: 'Âm thanh',
  qa: 'Kiểm thử'
};

export class OfficeCanvas {
  constructor(canvasEl, store, bus, dataPack) {
    this.canvas = canvasEl;
    this.ctx = canvasEl.getContext('2d');
    this.store = store;
    this.bus = bus;
    this.data = dataPack;
    this.sprites = new PixelSpriteFactory();

    this.W = canvasEl.width || 960;
    this.H = canvasEl.height || 540;
    this.time = 0;
    this._cachedLayoutKey = '';
    this._cachedDesks = [];

    this._bindEvents();
  }

  _ensureBubbles(state) {
    if (!state) return [];
    if (!Array.isArray(state.bubbles)) {
      state.bubbles = [];
    }
    return state.bubbles;
  }

  _getOfficeDesks(officeLv, maxStaff) {
    const count = Math.max(1, maxStaff || 4);
    const key = `${this.W}x${this.H}|lv:${officeLv}|n:${count}`;
    if (this._cachedLayoutKey === key && this._cachedDesks.length === count) {
      return this._cachedDesks;
    }

    // Xác định vùng sàn an toàn bên trong khung (chừa tường trên, lề trái/phải và thẻ tên dưới bàn)
    const padX = Math.max(85, Math.round(this.W * 0.12));
    const topFloorY = Math.max(150, Math.round(this.H * 0.28));
    const bottomFloorY = Math.max(topFloorY + 90, this.H - 68);

    const usableW = Math.max(160, this.W - padX * 2);
    const usableH = Math.max(90, bottomFloorY - topFloorY);

    const cols = count <= 4 ? 2 : count <= 9 ? 3 : count <= 16 ? 4 : 6;
    const rows = Math.max(1, Math.ceil(count / cols));

    const desks = [];
    for (let i = 0; i < count; i++) {
      const r = Math.floor(i / cols);
      const c = i % cols;

      // Căn giữa số lượng bàn ở hàng cuối nếu hàng cuối chưa đủ cột
      const itemsInRow = r === rows - 1 ? count - r * cols : cols;
      const rowSpanW = itemsInRow > 1 ? Math.min(usableW, (itemsInRow - 1) * 155) : 0;
      const startX = this.W / 2 - rowSpanW / 2;
      const stepX = itemsInRow > 1 ? rowSpanW / (itemsInRow - 1) : 0;
      const stepY = rows > 1 ? usableH / (rows - 1) : 0;

      const x = Math.round(itemsInRow === 1 ? this.W / 2 : startX + c * stepX);
      const y = Math.round(rows === 1 ? (topFloorY + bottomFloorY) / 2 : topFloorY + r * stepY);

      desks.push({ slot: i, x, y });
    }

    this._cachedLayoutKey = key;
    this._cachedDesks = desks;
    return desks;
  }

  _bindEvents() {
    this.canvas.addEventListener('click', (e) => {
      const rect = this.canvas.getBoundingClientRect();
      const scaleX = this.W / Math.max(1, rect.width);
      const scaleY = this.H / Math.max(1, rect.height);
      const mx = (e.clientX - rect.left) * scaleX;
      const my = (e.clientY - rect.top) * scaleY;

      const state = this.store.getState();
      const bubbles = this._ensureBubbles(state);
      for (let i = bubbles.length - 1; i >= 0; i--) {
        const b = bubbles[i];
        const dx = mx - b.x;
        const dy = my - b.y;
        if (dx * dx + dy * dy <= 24 * 24) {
          bubbles.splice(i, 1);
          this.bus.emit('IDEA_BUBBLE_CLICKED', b);
          return;
        }
      }
    });
  }

  render(dt) {
    this.time += dt;
    const ctx = this.ctx;
    const state = this.store.getState();
    const officeLv = state.studio.officeLevel || 1;

    ctx.imageSmoothingEnabled = false;
    ctx.clearRect(0, 0, this.W, this.H);

    this._drawRoomBackground(ctx, officeLv, state);
    this._drawCompanySignboard(ctx, officeLv, state.studio?.name || 'PixelForge Studio');
    this._drawDecorations(ctx, officeLv, state);

    const officeCfg = this.data.officeLevels[officeLv - 1] || this.data.officeLevels[0];
    const maxDesks = officeCfg.maxStaff;
    const desks = this._getOfficeDesks(officeLv, maxDesks);
    const isWorking = Boolean(state.activeProject);
    const primaryPlat = state.activeProject
      ? this.data.platformsMap.get(state.activeProject.platformIds[0])
      : null;
    const isVR = Boolean(primaryPlat?.is_vr);

    for (let i = 0; i < maxDesks; i++) {
      const d = desks[i];
      const staff = state.staff.find(s => s.deskSlot === i) || state.staff[i];
      this._drawDeskAndStaff(ctx, d, staff, isWorking, isVR, state.clock.eraIndex);
    }

    this._updateAndDrawBubbles(ctx, dt, state);
  }

  _drawRoomBackground(ctx, lv, state) {
    const wallColors = ['#2d2622', '#263042', '#1e2b45', '#17233c'];
    const floorColors = ['#3b332e', '#323d52', '#283652', '#1f2d47'];
    const tileColors = ['#463c36', '#3a475e', '#30405e', '#263654'];
    const wallH = Math.max(105, Math.round(this.H * 0.22));

    ctx.fillStyle = wallColors[lv - 1] || wallColors[0];
    ctx.fillRect(0, 0, this.W, wallH);

    ctx.fillStyle = '#0f1322';
    ctx.fillRect(0, wallH - 4, this.W, 6);

    ctx.fillStyle = floorColors[lv - 1] || floorColors[0];
    ctx.fillRect(0, wallH + 2, this.W, this.H - wallH - 2);

    ctx.fillStyle = tileColors[lv - 1] || tileColors[0];
    for (let y = wallH + 2; y < this.H; y += 32) {
      for (let x = 0; x < this.W; x += 64) {
        if (((Math.floor(x / 64)) + (Math.floor(y / 32))) % 2 === 0) {
          ctx.fillRect(x, y, 64, 32);
        }
      }
    }

    const isNight = (state.clock.week % 2 === 0);
    const winX = Math.max(190, Math.round(this.W * 0.25));
    const winW = Math.min(160, Math.max(110, Math.round(this.W * 0.16)));
    ctx.fillStyle = '#0d111e';
    ctx.fillRect(winX, 18, winW, 62);
    ctx.fillStyle = isNight ? '#172554' : '#38bdf8';
    ctx.fillRect(winX + 4, 22, winW - 8, 54);

    if (isNight) {
      ctx.fillStyle = '#fef08a';
      ctx.fillRect(winX + 18, 32, 4, 4);
      ctx.fillRect(winX + 64, 40, 3, 3);
      ctx.fillRect(winX + 108, 30, 4, 4);
    } else {
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(winX + 20, 32, 28, 8);
      ctx.fillRect(winX + 86, 44, 32, 8);
    }

    ctx.fillStyle = '#0d111e';
    ctx.fillRect(winX + Math.floor(winW / 2) - 2, 22, 4, 54);
    ctx.fillRect(winX + 4, 48, winW - 8, 4);
  }

  _drawCompanySignboard(ctx, lv, rawCompanyName) {
    const name = (rawCompanyName || 'PixelForge Studio').trim() || 'PixelForge Studio';

    const signW = Math.min(310, Math.max(220, Math.round(this.W * 0.32)));
    const signH = 52;
    const signX = Math.floor((this.W - signW) / 2);
    const signY = 20;

    ctx.fillStyle = '#0b0f1c';
    ctx.fillRect(signX + 24, 10, 4, 12);
    ctx.fillRect(signX + signW - 28, 10, 4, 12);
    ctx.fillStyle = lv >= 3 ? '#fbbf24' : '#94a3b8';
    ctx.fillRect(signX + 23, 9, 6, 4);
    ctx.fillRect(signX + signW - 29, 9, 6, 4);

    ctx.fillStyle = 'rgba(0, 0, 0, 0.42)';
    ctx.fillRect(signX + 4, signY + 5, signW, signH);

    const styles = [
      { border: '#78350f', innerBorder: '#b45309', bg: '#291d16', badge: '#d97706', text: '#fef3c7', glow: false },
      { border: '#334155', innerBorder: '#64748b', bg: '#0f172a', badge: '#38bdf8', text: '#f8fafc', glow: false },
      { border: '#1d4ed8', innerBorder: '#38bdf8', bg: '#091326', badge: '#22d3ee', text: '#e0f2fe', glow: true },
      { border: '#b45309', innerBorder: '#fbbf24', bg: '#111827', badge: '#fbbf24', text: '#fef08a', glow: true }
    ];
    const st = styles[Math.min(styles.length - 1, Math.max(0, lv - 1))];

    ctx.fillStyle = '#090c16';
    ctx.fillRect(signX - 2, signY - 2, signW + 4, signH + 4);
    ctx.fillStyle = st.border;
    ctx.fillRect(signX, signY, signW, signH);
    ctx.fillStyle = st.innerBorder;
    ctx.fillRect(signX + 3, signY + 3, signW - 6, signH - 6);
    ctx.fillStyle = st.bg;
    ctx.fillRect(signX + 6, signY + 6, signW - 12, signH - 12);

    ctx.fillStyle = st.badge;
    ctx.fillRect(signX + 8, signY + 8, 3, 3);
    ctx.fillRect(signX + signW - 11, signY + 8, 3, 3);
    ctx.fillRect(signX + 8, signY + signH - 11, 3, 3);
    ctx.fillRect(signX + signW - 11, signY + signH - 11, 3, 3);

    ctx.save();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    ctx.font = 'bold 9px monospace';
    ctx.fillStyle = st.badge;
    const subLabel = lv >= 4 ? '★ TRỤ SỞ CHÍNH ★' : lv === 3 ? '◆ STUDIO GAME ◆' : lv === 2 ? '• VĂN PHÒNG STUDIO •' : 'GARA KHỞI NGHIỆP';
    ctx.fillText(subLabel, signX + signW / 2, signY + 15);

    const maxTextW = signW - 28;
    let fontSize = 15;
    ctx.font = `bold ${fontSize}px monospace`;
    while (fontSize > 10 && ctx.measureText(name).width > maxTextW) {
      fontSize--;
      ctx.font = `bold ${fontSize}px monospace`;
    }

    let displayName = name;
    if (ctx.measureText(displayName).width > maxTextW) {
      while (displayName.length > 3 && ctx.measureText(`${displayName}…`).width > maxTextW) {
        displayName = displayName.slice(0, -1);
      }
      displayName = `${displayName}…`;
    }

    if (st.glow) {
      const pulse = 0.65 + 0.35 * Math.sin(this.time * 3.2);
      ctx.shadowColor = st.badge;
      ctx.shadowBlur = Math.round(8 * pulse);
    }

    ctx.fillStyle = '#090c16';
    ctx.fillText(displayName, signX + signW / 2 + 1, signY + 34 + 1);
    ctx.fillStyle = st.text;
    ctx.fillText(displayName, signX + signW / 2, signY + 34);
    ctx.restore();
  }

  _drawDecorations(ctx, lv, state) {
    ctx.fillStyle = '#5c3a21';
    ctx.fillRect(32, 24, 128, 72);
    ctx.fillStyle = '#3b2313';
    ctx.fillRect(38, 30, 116, 60);

    const trophies = Math.min(10, state.studio.gotyTrophies);
    for (let t = 0; t < trophies; t++) {
      const tx = 46 + (t % 5) * 21;
      const ty = t < 5 ? 39 : 67;
      ctx.fillStyle = '#fbbf24';
      ctx.fillRect(tx, ty, 10, 11);
      ctx.fillStyle = '#b45309';
      ctx.fillRect(tx + 2, ty + 11, 6, 4);
    }

    if (lv >= 2) {
      const plantX = this.W - 68;
      ctx.fillStyle = '#9a3412';
      ctx.fillRect(plantX + 6, 68, 26, 26);
      ctx.fillStyle = '#16a34a';
      ctx.fillRect(plantX, 44, 38, 26);
      ctx.fillStyle = '#22c55e';
      ctx.fillRect(plantX + 6, 36, 26, 12);
    }

    if (lv >= 3) {
      const srvX = this.W - 130;
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(srvX, 26, 46, 70);
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(srvX + 4, 30, 38, 62);
      for (let row = 0; row < 5; row++) {
        const ly = 36 + row * 11;
        ctx.fillStyle = '#334155';
        ctx.fillRect(srvX + 8, ly, 30, 6);
        const blink = Math.floor(this.time * 4 + row) % 2 === 0;
        ctx.fillStyle = blink ? '#22c55e' : '#38bdf8';
        ctx.fillRect(srvX + 11, ly + 2, 3, 2);
        ctx.fillStyle = '#fbbf24';
        ctx.fillRect(srvX + 17, ly + 2, 3, 2);
      }
    }
  }

  _drawDeskAndStaff(ctx, desk, staff, isWorking, isVR, eraIdx) {
    const { x, y } = desk;

    ctx.fillStyle = 'rgba(0,0,0,0.28)';
    ctx.fillRect(x - 42, y + 24, 84, 12);

    ctx.fillStyle = '#78553a';
    ctx.fillRect(x - 40, y - 6, 80, 24);
    ctx.fillStyle = '#573b26';
    ctx.fillRect(x - 40, y + 18, 80, 7);

    if (eraIdx <= 1) {
      ctx.fillStyle = '#cbd5e1';
      ctx.fillRect(x - 16, y - 24, 32, 20);
      ctx.fillStyle = isWorking ? '#1e3a8a' : '#0f172a';
      ctx.fillRect(x - 12, y - 20, 24, 12);
    } else {
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(x - 22, y - 26, 44, 20);
      ctx.fillStyle = isWorking ? '#0284c7' : '#0f172a';
      ctx.fillRect(x - 19, y - 23, 38, 14);
    }

    if (isWorking && staff && !staff.training) {
      ctx.fillStyle = '#38bdf8';
      const lineW = 8 + Math.floor((Math.sin(this.time * 8 + desk.slot) + 1) * 10);
      ctx.fillRect(x - 10, y - 17, lineW, 2);
      ctx.fillStyle = '#fbbf24';
      ctx.fillRect(x - 10, y - 12, 14, 2);
    }

    if (!staff) {
      ctx.fillStyle = 'rgba(255,255,255,0.26)';
      ctx.font = '10px monospace';
      ctx.textAlign = 'center';
      ctx.fillText('TRỐNG', x, y + 10);
      ctx.textAlign = 'left';
      return;
    }

    let animState = 'idle';
    if (staff.training) animState = 'training';
    else if (staff.stamina < 25) animState = 'tired';
    else if (isWorking) animState = 'working';

    const frame = Math.floor(this.time * 5 + desk.slot) % 2;
    const sprite = this.sprites.getSprite(staff, animState, frame, isWorking && isVR);

    ctx.drawImage(sprite, x - 16, y + 4, 32, 32);

    const deptLabel = DEPT_VI[staff.department] || 'Nhân sự';
    ctx.fillStyle = 'rgba(12, 16, 32, 0.88)';
    ctx.fillRect(x - 48, y + 36, 96, 17);
    ctx.fillStyle = staff.training ? '#c084fc' : (staff.stamina < 25 ? '#f87171' : '#f8fafc');
    ctx.font = '10px sans-serif';
    ctx.textAlign = 'center';
    const shortName = staff.name.split(' ').slice(-2).join(' ');
    const statusText = staff.training
      ? `Đang học (${staff.training.weeksLeft}w)`
      : `${shortName} • ${deptLabel}`;
    ctx.fillText(statusText, x, y + 48);
    ctx.textAlign = 'left';
  }

  _updateAndDrawBubbles(ctx, dt, state) {
    const bubbles = this._ensureBubbles(state);
    for (let i = bubbles.length - 1; i >= 0; i--) {
      const b = bubbles[i];
      b.ttl -= dt;
      if (b.ttl <= 0) {
        bubbles.splice(i, 1);
        this.bus.emit('IDEA_BUBBLE_EXPIRED', b);
        continue;
      }

      const bob = Math.sin(this.time * 5 + i) * 3.5;
      const bx = b.x;
      const by = b.y + bob;

      const palette = {
        blue_code: { bg: '#1d4ed8', border: '#93c5fd', icon: 'CODE' },
        pink_art: { bg: '#be185d', border: '#f9a8d4', icon: 'HỌA' },
        gold_viral: { bg: '#b45309', border: '#fde047', icon: 'Ý TƯỞNG' },
        red_crisis: { bg: '#b91c1c', border: '#fca5a5', icon: 'LỖI!' }
      }[b.kind] || { bg: '#334155', border: '#fff', icon: '!' };

      const ratio = Math.max(0, b.ttl / b.maxTtl);
      ctx.beginPath();
      ctx.arc(bx, by, 21, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * ratio);
      ctx.strokeStyle = palette.border;
      ctx.lineWidth = 3;
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(bx, by, 17, 0, Math.PI * 2);
      ctx.fillStyle = palette.bg;
      ctx.fill();

      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 9px monospace';
      ctx.textAlign = 'center';
      ctx.fillText(palette.icon, bx, by + 3);
      ctx.textAlign = 'left';
    }
  }
}