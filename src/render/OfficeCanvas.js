// src/render/OfficeCanvas.js (v2.4 — Biển hiệu tên công ty động theo cấp văn phòng & nhân vật hoạt họa)
import { PixelSpriteFactory } from './PixelSpriteFactory.js';

export class OfficeCanvas {
  constructor(canvasEl, store, bus, dataPack) {
    this.canvas = canvasEl;
    this.ctx = canvasEl.getContext('2d');
    this.store = store;
    this.bus = bus;
    this.data = dataPack;
    this.sprites = new PixelSpriteFactory();

    this.W = canvasEl.width;
    this.H = canvasEl.height;
    this.desks = this._buildDeskLayout();
    this.time = 0;

    this._bindEvents();
  }

  _buildDeskLayout() {
    const list = [];
    const cols = 4;
    const startX = 110;
    const startY = 175;
    const gapX = 195;
    const gapY = 118;

    for (let r = 0; r < 3; r++) {
      for (let c = 0; c < cols; c++) {
        list.push({
          slot: r * cols + c,
          x: startX + c * gapX,
          y: startY + r * gapY
        });
      }
    }
    return list;
  }

  _bindEvents() {
    this.canvas.addEventListener('click', (e) => {
      const rect = this.canvas.getBoundingClientRect();
      const scaleX = this.W / rect.width;
      const scaleY = this.H / rect.height;
      const mx = (e.clientX - rect.left) * scaleX;
      const my = (e.clientY - rect.top) * scaleY;

      const state = this.store.getState();
      for (let i = state.bubbles.length - 1; i >= 0; i--) {
        const b = state.bubbles[i];
        const dx = mx - b.x;
        const dy = my - b.y;
        if (dx * dx + dy * dy <= 24 * 24) {
          state.bubbles.splice(i, 1);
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
    const officeLv = state.studio.officeLevel;

    ctx.imageSmoothingEnabled = false;
    ctx.clearRect(0, 0, this.W, this.H);

    this._drawRoomBackground(ctx, officeLv, state);
    this._drawCompanySignboard(ctx, officeLv, state.studio?.name || 'PixelForge Studio');
    this._drawDecorations(ctx, officeLv, state);

    const officeCfg = this.data.officeLevels[officeLv - 1];
    const maxDesks = officeCfg.maxStaff;
    const isWorking = Boolean(state.activeProject);
    const primaryPlat = state.activeProject
      ? this.data.platformsMap.get(state.activeProject.platformIds[0])
      : null;
    const isVR = Boolean(primaryPlat?.is_vr);

    for (let i = 0; i < maxDesks; i++) {
      const d = this.desks[i];
      const staff = state.staff.find(s => s.deskSlot === i);
      this._drawDeskAndStaff(ctx, d, staff, isWorking, isVR, state.clock.eraIndex);
    }

    this._updateAndDrawBubbles(ctx, dt, state);
  }

  _drawRoomBackground(ctx, lv, state) {
    const wallColors = ['#2d2622', '#263042', '#1e2b45', '#17233c'];
    const floorColors = ['#3b332e', '#323d52', '#283652', '#1f2d47'];
    const tileColors = ['#463c36', '#3a475e', '#30405e', '#263654'];

    ctx.fillStyle = wallColors[lv - 1];
    ctx.fillRect(0, 0, this.W, 118);

    ctx.fillStyle = '#0f1322';
    ctx.fillRect(0, 114, this.W, 6);

    ctx.fillStyle = floorColors[lv - 1];
    ctx.fillRect(0, 120, this.W, this.H - 120);

    ctx.fillStyle = tileColors[lv - 1];
    for (let y = 120; y < this.H; y += 32) {
      for (let x = 0; x < this.W; x += 64) {
        if (((x / 64) + (y / 32)) % 2 === 0) {
          ctx.fillRect(x, y, 64, 32);
        }
      }
    }

    // Cửa sổ trời đổi màu theo buổi/mùa trong năm
    const isNight = (state.clock.week % 2 === 0);
    const winX = lv >= 2 ? 235 : 250;
    const winW = lv >= 2 ? 150 : 120;
    ctx.fillStyle = '#0d111e';
    ctx.fillRect(winX, 20, winW, 66);
    ctx.fillStyle = isNight ? '#172554' : '#38bdf8';
    ctx.fillRect(winX + 4, 24, winW - 8, 58);

    if (isNight) {
      ctx.fillStyle = '#fef08a';
      ctx.fillRect(winX + 18, 34, 4, 4);
      ctx.fillRect(winX + 64, 42, 3, 3);
      ctx.fillRect(winX + 108, 32, 4, 4);
    } else {
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(winX + 20, 34, 28, 8);
      ctx.fillRect(winX + 86, 46, 32, 8);
    }

    // Khung song cửa sổ
    ctx.fillStyle = '#0d111e';
    ctx.fillRect(winX + Math.floor(winW / 2) - 2, 24, 4, 58);
    ctx.fillRect(winX + 4, 51, winW - 8, 4);
  }

  _drawCompanySignboard(ctx, lv, rawCompanyName) {
    const name = (rawCompanyName || 'PixelForge Studio').trim() || 'PixelForge Studio';

    // Vị trí biển hiệu chính giữa bức tường phía trên
    const signW = 290;
    const signH = 54;
    const signX = Math.floor((this.W - signW) / 2);
    const signY = 24;

    // Dây treo / giá đỡ gắn tường
    ctx.fillStyle = '#0b0f1c';
    ctx.fillRect(signX + 24, 14, 4, 12);
    ctx.fillRect(signX + signW - 28, 14, 4, 12);
    ctx.fillStyle = lv >= 3 ? '#fbbf24' : '#94a3b8';
    ctx.fillRect(signX + 23, 13, 6, 4);
    ctx.fillRect(signX + signW - 29, 13, 6, 4);

    // Bóng đổ trên tường
    ctx.fillStyle = 'rgba(0, 0, 0, 0.42)';
    ctx.fillRect(signX + 4, signY + 5, signW, signH);

    // Bảng màu khung biển hiệu nâng cấp theo cấp văn phòng
    const styles = [
      { border: '#78350f', innerBorder: '#b45309', bg: '#291d16', badge: '#d97706', text: '#fef3c7', glow: false },
      { border: '#334155', innerBorder: '#64748b', bg: '#0f172a', badge: '#38bdf8', text: '#f8fafc', glow: false },
      { border: '#1d4ed8', innerBorder: '#38bdf8', bg: '#091326', badge: '#22d3ee', text: '#e0f2fe', glow: true },
      { border: '#b45309', innerBorder: '#fbbf24', bg: '#111827', badge: '#fbbf24', text: '#fef08a', glow: true }
    ];
    const st = styles[Math.min(styles.length - 1, Math.max(0, lv - 1))];

    // Khung ngoài & viền sáng pixel
    ctx.fillStyle = '#090c16';
    ctx.fillRect(signX - 2, signY - 2, signW + 4, signH + 4);
    ctx.fillStyle = st.border;
    ctx.fillRect(signX, signY, signW, signH);
    ctx.fillStyle = st.innerBorder;
    ctx.fillRect(signX + 3, signY + 3, signW - 6, signH - 6);
    ctx.fillStyle = st.bg;
    ctx.fillRect(signX + 6, signY + 6, signW - 12, signH - 12);

    // Đinh tán / đèn góc trang trí
    ctx.fillStyle = st.badge;
    ctx.fillRect(signX + 8, signY + 8, 3, 3);
    ctx.fillRect(signX + signW - 11, signY + 8, 3, 3);
    ctx.fillRect(signX + 8, signY + signH - 11, 3, 3);
    ctx.fillRect(signX + signW - 11, signY + signH - 11, 3, 3);

    // Nhãn nhỏ phía trên tên công ty
    ctx.save();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    ctx.font = 'bold 9px monospace';
    ctx.fillStyle = st.badge;
    const subLabel = lv >= 4 ? '★ GLOBAL HQ ★' : lv === 3 ? '◆ GAME STUDIO ◆' : lv === 2 ? '• STUDIO OFFICE •' : 'GARAGE DEV';
    ctx.fillText(subLabel, signX + signW / 2, signY + 16);

    // Tự động co cỡ chữ & cắt gọn nếu tên công ty quá dài để không tràn khung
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
    ctx.fillText(displayName, signX + signW / 2 + 1, signY + 35 + 1);
    ctx.fillStyle = st.text;
    ctx.fillText(displayName, signX + signW / 2, signY + 35);
    ctx.restore();
  }

  _drawDecorations(ctx, lv, state) {
    // Kệ cúp GOTY bên trái
    ctx.fillStyle = '#5c3a21';
    ctx.fillRect(36, 30, 128, 76);
    ctx.fillStyle = '#3b2313';
    ctx.fillRect(42, 36, 116, 64);

    const trophies = Math.min(10, state.studio.gotyTrophies);
    for (let t = 0; t < trophies; t++) {
      const tx = 50 + (t % 5) * 21;
      const ty = t < 5 ? 45 : 75;
      ctx.fillStyle = '#fbbf24';
      ctx.fillRect(tx, ty, 10, 12);
      ctx.fillStyle = '#b45309';
      ctx.fillRect(tx + 2, ty + 12, 6, 4);
    }

    // Cây xanh & máy pha cà phê từ cấp văn phòng 2 trở lên
    if (lv >= 2) {
      ctx.fillStyle = '#9a3412';
      ctx.fillRect(795, 76, 26, 28);
      ctx.fillStyle = '#16a34a';
      ctx.fillRect(789, 50, 38, 28);
      ctx.fillStyle = '#22c55e';
      ctx.fillRect(795, 42, 26, 14);
    }

    // Tủ Server nhấp nháy đèn ở cấp văn phòng 3+
    if (lv >= 3) {
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(710, 32, 46, 74);
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(714, 36, 38, 66);
      for (let row = 0; row < 5; row++) {
        const ly = 42 + row * 12;
        ctx.fillStyle = '#334155';
        ctx.fillRect(718, ly, 30, 6);
        const blink = Math.floor(this.time * 4 + row) % 2 === 0;
        ctx.fillStyle = blink ? '#22c55e' : '#38bdf8';
        ctx.fillRect(721, ly + 2, 3, 2);
        ctx.fillStyle = '#fbbf24';
        ctx.fillRect(727, ly + 2, 3, 2);
      }
    }
  }

  _drawDeskAndStaff(ctx, desk, staff, isWorking, isVR, eraIdx) {
    const { x, y } = desk;

    // Bóng dưới bàn
    ctx.fillStyle = 'rgba(0,0,0,0.28)';
    ctx.fillRect(x - 42, y + 26, 84, 14);

    // Mặt bàn làm việc
    ctx.fillStyle = '#78553a';
    ctx.fillRect(x - 40, y - 4, 80, 26);
    ctx.fillStyle = '#573b26';
    ctx.fillRect(x - 40, y + 22, 80, 8);

    // Màn hình máy tính theo kỷ nguyên
    if (eraIdx <= 1) {
      ctx.fillStyle = '#cbd5e1';
      ctx.fillRect(x - 16, y - 24, 32, 22);
      ctx.fillStyle = isWorking ? '#1e3a8a' : '#0f172a';
      ctx.fillRect(x - 12, y - 20, 24, 14);
    } else {
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(x - 22, y - 26, 44, 22);
      ctx.fillStyle = isWorking ? '#0284c7' : '#0f172a';
      ctx.fillRect(x - 19, y - 23, 38, 16);
    }

    if (isWorking && staff && !staff.training) {
      ctx.fillStyle = '#38bdf8';
      const lineW = 8 + Math.floor((Math.sin(this.time * 8 + desk.slot) + 1) * 10);
      ctx.fillRect(x - 10, y - 16, lineW, 2);
      ctx.fillStyle = '#fbbf24';
      ctx.fillRect(x - 10, y - 11, 14, 2);
    }

    if (!staff) {
      ctx.fillStyle = 'rgba(255,255,255,0.22)';
      ctx.font = '10px monospace';
      ctx.fillText('TRỐNG', x - 16, y + 13);
      return;
    }

    let animState = 'idle';
    if (staff.training) animState = 'training';
    else if (staff.stamina < 25) animState = 'tired';
    else if (isWorking) animState = 'working';

    const frame = Math.floor(this.time * 5 + desk.slot) % 2;
    const sprite = this.sprites.getSprite(staff, animState, frame, isWorking && isVR);

    ctx.drawImage(sprite, x - 16, y + 6, 32, 32);

    // Bảng tên nhân viên + trạng thái
    ctx.fillStyle = 'rgba(12, 16, 32, 0.84)';
    ctx.fillRect(x - 42, y + 39, 84, 15);
    ctx.fillStyle = staff.training ? '#c084fc' : (staff.stamina < 25 ? '#f87171' : '#f8fafc');
    ctx.font = '10px sans-serif';
    ctx.textAlign = 'center';
    const shortName = staff.name.split(' ').slice(-2).join(' ');
    ctx.fillText(staff.training ? `Học (${staff.training.weeksLeft}w)` : shortName, x, y + 50);
    ctx.textAlign = 'left';
  }

  _updateAndDrawBubbles(ctx, dt, state) {
    for (let i = state.bubbles.length - 1; i >= 0; i--) {
      const b = state.bubbles[i];
      b.ttl -= dt;
      if (b.ttl <= 0) {
        state.bubbles.splice(i, 1);
        this.bus.emit('IDEA_BUBBLE_EXPIRED', b);
        continue;
      }

      const bob = Math.sin(this.time * 5 + i) * 3.5;
      const bx = b.x;
      const by = b.y + bob;

      const palette = {
        blue_code: { bg: '#1d4ed8', border: '#93c5fd', icon: '</>' },
        pink_art: { bg: '#be185d', border: '#f9a8d4', icon: 'ART' },
        gold_viral: { bg: '#b45309', border: '#fde047', icon: '★!' },
        red_crisis: { bg: '#b91c1c', border: '#fca5a5', icon: 'BUG!' }
      }[b.kind] || { bg: '#334155', border: '#fff', icon: '!' };

      // Vòng đếm ngược quanh bong bóng
      const ratio = Math.max(0, b.ttl / b.maxTtl);
      ctx.beginPath();
      ctx.arc(bx, by, 21, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * ratio);
      ctx.strokeStyle = palette.border;
      ctx.lineWidth = 3;
      ctx.stroke();

      // Thân bong bóng
      ctx.beginPath();
      ctx.arc(bx, by, 17, 0, Math.PI * 2);
      ctx.fillStyle = palette.bg;
      ctx.fill();

      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 10px monospace';
      ctx.textAlign = 'center';
      ctx.fillText(palette.icon, bx, by + 4);
      ctx.textAlign = 'left';
    }
  }
}