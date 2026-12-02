// src/render/OfficeCanvas.js
import { SpriteFactory } from './SpriteFactory.js';

const W = 480;
const H = 270;
const TILE_W = 40;
const TILE_H = 20;

function iso(gx, gy, ox = 240, oy = 64) {
  return {
    x: Math.floor(ox + (gx - gy) * (TILE_W / 2)),
    y: Math.floor(oy + (gx + gy) * (TILE_H / 2))
  };
}

export class OfficeCanvas {
  constructor(canvas, store, bus, dataPack = null) {
    this.canvas = canvas;
    this.canvas.width = W;
    this.canvas.height = H;
    this.ctx = canvas.getContext('2d');
    this.ctx.imageSmoothingEnabled = false;

    this.store = store;
    this.bus = bus;
    this.data = dataPack;
    this.sprites = new SpriteFactory();

    this.particles = [];
    this.bubbles = [];
    this.animTime = 0;

    // 12 vị trí bàn trên sàn Isometric
    this.deskSlots = [
      [1, 1], [3, 1], [1, 3], [3, 3],
      [5, 1], [5, 3], [1, 5], [3, 5],
      [5, 5], [7, 1], [7, 3], [7, 5]
    ];

    this._bindEvents();
  }

  _bindEvents() {
    this.bus.on('POINTS_GENERATED', ({ deskSlot, type, amount }) => {
      const [gx, gy] = this.deskSlots[deskSlot % this.deskSlots.length];
      const pos = iso(gx, gy);
      const colors = { code: '#60a5fa', art: '#f472b6', design: '#f4c639', audio: '#c084fc', bug_fix: '#4ade80' };
      const icons = { code: '</>', art: 'ART', design: 'DES', audio: '♪', bug_fix: 'FIX' };
      this.particles.push({
        x: pos.x + (Math.random() * 12 - 6),
        y: pos.y - 24,
        text: `${icons[type] || ''} +${amount}`,
        color: colors[type] || '#fff',
        life: 1150
      });
    });

    this.bus.on('IDEA_BUBBLE_SPAWNED', (b) => {
      const [gx, gy] = this.deskSlots[b.deskSlot % this.deskSlots.length];
      const pos = iso(gx, gy);
      this.bubbles.push({ ...b, x: pos.x, y: pos.y - 36, ttl: 6000, maxTtl: 6000 });
    });

    this.canvas.addEventListener('click', (e) => {
      const rect = this.canvas.getBoundingClientRect();
      const vx = ((e.clientX - rect.left) / rect.width) * W;
      const vy = ((e.clientY - rect.top) / rect.height) * H;
      for (let i = this.bubbles.length - 1; i >= 0; i--) {
        const b = this.bubbles[i];
        if (Math.hypot(vx - b.x, vy - b.y) <= 14) {
          this.bubbles.splice(i, 1);
          this.bus.emit('IDEA_BUBBLE_CLICKED', b);
          return;
        }
      }
    });
  }

  update(dt, speed) {
    this.animTime += dt * (speed > 0 ? 1 : 0.25);

    for (let i = this.particles.length - 1; i >= 0; i--) {
      this.particles[i].y -= (18 * dt) / 1000;
      this.particles[i].life -= dt;
      if (this.particles[i].life <= 0) this.particles.splice(i, 1);
    }

    if (speed > 0) {
      for (let i = this.bubbles.length - 1; i >= 0; i--) {
        this.bubbles[i].ttl -= dt;
        if (this.bubbles[i].ttl <= 0) {
          const expired = this.bubbles.splice(i, 1)[0];
          this.bus.emit('IDEA_BUBBLE_EXPIRED', expired);
        }
      }
    }
  }

  render() {
    const ctx = this.ctx;
    const state = this.store.getState();
    const eraIdx = state.clock.eraIndex;
    const officeLv = state.studio.officeLevel;

    // 1. Phông nền đổi tông nhẹ theo kỷ nguyên (Ấm 80s -> Hiện đại 2020s)
    const bgByEra = ['#181624', '#161929', '#141b2d', '#131d2b', '#111a28', '#0f172a', '#0c1222'];
    ctx.fillStyle = bgByEra[eraIdx] || '#141726';
    ctx.fillRect(0, 0, W, H);

    // 2. Sàn Isometric + Tường sau văn phòng
    const gridSize = officeLv === 1 ? 5 : officeLv === 2 ? 7 : 8;
    this._drawBackWalls(ctx, gridSize, officeLv);
    this._drawFloor(ctx, gridSize, officeLv);

    // 3. Nội thất trang trí (Tủ cúp GOTY, Máy pha cà phê, Tủ Server)
    this._drawTrophyShelf(ctx, state.studio.gotyTrophies);
    this._drawOfficeProps(ctx, officeLv);

    // Kiểm tra dự án hiện tại có phải hệ máy VR không
    const isVRProject = !!(state.activeProject && this.data &&
      state.activeProject.platformIds.some(pid => this.data.platformsMap.get(pid)?.is_vr));

    // 4. Vẽ Bàn + Nhân vật 32x32 sắp xếp đúng chiều sâu Isometric (gx + gy)
    const visibleStaff = state.staff.slice(0, 12).map(emp => {
      const [gx, gy] = this.deskSlots[emp.deskSlot % this.deskSlots.length];
      return { emp, gx, gy, depth: gx + gy };
    }).sort((a, b) => a.depth - b.depth);

    for (const item of visibleStaff) {
      const pos = iso(item.gx, item.gy);
      this._drawDeskWithChar(ctx, pos.x, pos.y, item.emp, !!state.activeProject, eraIdx, isVRProject);
    }

    // 5. Bong bóng Ý tưởng & Hạt điểm bay lên
    this._drawBubbles(ctx);
    this._drawParticles(ctx);
  }

  _drawBackWalls(ctx, gridSize, officeLv) {
    const top = iso(0, 0);
    const left = iso(0, gridSize);
    const right = iso(gridSize, 0);
    const wallH = 38;

    // Tường trái
    ctx.fillStyle = officeLv === 1 ? '#2c293d' : '#25304a';
    ctx.beginPath();
    ctx.moveTo(top.x, top.y - TILE_H / 2);
    ctx.lineTo(left.x, left.y - TILE_H / 2);
    ctx.lineTo(left.x, left.y - TILE_H / 2 - wallH);
    ctx.lineTo(top.x, top.y - TILE_H / 2 - wallH);
    ctx.closePath();
    ctx.fill();

    // Tường phải
    ctx.fillStyle = officeLv === 1 ? '#232033' : '#1e273e';
    ctx.beginPath();
    ctx.moveTo(top.x, top.y - TILE_H / 2);
    ctx.lineTo(right.x, right.y - TILE_H / 2);
    ctx.lineTo(right.x, right.y - TILE_H / 2 - wallH);
    ctx.lineTo(top.x, top.y - TILE_H / 2 - wallH);
    ctx.closePath();
    ctx.fill();

    // Cửa sổ nhỏ phát sáng trên tường phải
    ctx.fillStyle = '#38bdf8';
    ctx.fillRect(top.x + 26, top.y - 26, 22, 12);
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(top.x + 36, top.y - 26, 2, 12);
  }

  _drawFloor(ctx, gridSize, officeLv) {
    const palA = ['#332e47', '#2b3552', '#26394f', '#2d4054'][officeLv - 1];
    const palB = ['#2a263b', '#232c45', '#1f3042', '#253647'][officeLv - 1];

    for (let gx = 0; gx < gridSize; gx++) {
      for (let gy = 0; gy < gridSize; gy++) {
        const p = iso(gx, gy);
        ctx.fillStyle = (gx + gy) % 2 === 0 ? palA : palB;
        ctx.beginPath();
        ctx.moveTo(p.x, p.y - TILE_H / 2);
        ctx.lineTo(p.x + TILE_W / 2, p.y);
        ctx.lineTo(p.x, p.y + TILE_H / 2);
        ctx.lineTo(p.x - TILE_W / 2, p.y);
        ctx.closePath();
        ctx.fill();
      }
    }
  }

  _drawDeskWithChar(ctx, x, y, emp, hasProject, eraIdx, isVRProject) {
    // 1. Ghế xoay sau lưng nhân vật
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(x - 6, y - 8, 12, 10);

    // 2. Nhân vật Pixel Art 32x32 (vẽ chính giữa bàn)
    if (!emp.training) {
      let frame = 'idle';
      if (emp.stamina < 30) {
        frame = 'tired';
      } else if (hasProject) {
        frame = (Math.floor(this.animTime / 200 + emp.deskSlot) % 2 === 0) ? 'type1' : 'type2';
      }
      const sprite = this.sprites.getCharacterSprite(emp, frame, isVRProject && hasProject);
      ctx.drawImage(sprite, Math.floor(x - 16), Math.floor(y - 28));
    } else {
      ctx.fillStyle = '#f4c639';
      ctx.font = 'bold 7px monospace';
      ctx.textAlign = 'center';
      ctx.fillText('🎓 ĐI HỌC', x, y - 16);
    }

    // 3. Mặt bàn gỗ phía trước (tạo chiều sâu như nhân vật đang ngồi sau bàn)
    ctx.fillStyle = '#5c3d28';
    ctx.fillRect(x - 14, y - 2, 28, 7);
    ctx.fillStyle = '#8b5e3c';
    ctx.fillRect(x - 14, y - 4, 28, 3);

    // 4. Màn hình máy tính tiến hóa theo kỷ nguyên
    const screenGlow = (hasProject && !emp.training)
      ? (Math.floor(this.animTime / 350 + emp.deskSlot) % 2 === 0 ? '#6ee7b7' : '#38bdf8')
      : '#334155';

    if (eraIdx <= 2) {
      // GĐ 1-3 (1977-2005): Màn hình CRT vỏ kem cổ điển
      ctx.fillStyle = '#d6d3c4';
      ctx.fillRect(x - 6, y - 11, 12, 8);
      ctx.fillStyle = screenGlow;
      ctx.fillRect(x - 4, y - 10, 8, 5);
    } else if (eraIdx <= 4) {
      // GĐ 4-5 (2006-2022): Màn hình phẳng LCD kép
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(x - 10, y - 11, 9, 6);
      ctx.fillRect(x + 1, y - 11, 9, 6);
      ctx.fillStyle = screenGlow;
      ctx.fillRect(x - 9, y - 10, 7, 4);
      ctx.fillRect(x + 2, y - 10, 7, 4);
    } else {
      // GĐ 6-7 (2023+): Màn hình Ultrawide + Đèn viền RGB
      ctx.fillStyle = '#090d16';
      ctx.fillRect(x - 11, y - 11, 22, 7);
      ctx.fillStyle = screenGlow;
      ctx.fillRect(x - 10, y - 10, 20, 5);
      ctx.fillStyle = '#ec4899';
      ctx.fillRect(x - 10, y - 4, 20, 1);
    }

    // 5. Nhãn tên ngắn gọn dưới chân bàn
    ctx.fillStyle = '#0b0d17';
    ctx.fillRect(x - 14, y + 6, 28, 8);
    ctx.fillStyle = emp.stamina < 30 ? '#f87171' : '#e2e8f0';
    ctx.font = '7px monospace';
    ctx.textAlign = 'center';
    ctx.fillText(emp.name.split(' ').pop(), x, y + 12);
  }

  _drawTrophyShelf(ctx, count) {
    ctx.fillStyle = '#3b2b20';
    ctx.fillRect(14, 22, 84, 20);
    ctx.fillStyle = '#5c4331';
    ctx.fillRect(16, 24, 80, 16);
    ctx.fillStyle = '#f4c639';
    ctx.font = 'bold 7px monospace';
    ctx.textAlign = 'left';
    ctx.fillText(`TỦ CÚP GOTY (${count})`, 16, 18);

    const shown = Math.min(9, count);
    const shine = Math.floor(this.animTime / 400) % 2 === 0;
    for (let i = 0; i < shown; i++) {
      ctx.fillStyle = '#eab308';
      ctx.fillRect(20 + i * 8, 29, 5, 8);
      ctx.fillStyle = shine ? '#fef08a' : '#fde047';
      ctx.fillRect(21 + i * 8, 30, 2, 4);
    }
  }

  _drawOfficeProps(ctx, officeLv) {
    // Chậu cây Pixel góc trên
    ctx.fillStyle = '#9a3412';
    ctx.fillRect(236, 36, 8, 7);
    ctx.fillStyle = '#15803d';
    ctx.fillRect(234, 26, 12, 10);
    ctx.fillStyle = '#4ade80';
    ctx.fillRect(236, 24, 8, 6);

    // Tủ Server nhấp nháy từ Văn phòng Cấp 2 trở lên
    if (officeLv >= 2) {
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(390, 24, 20, 32);
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(392, 26, 16, 28);
      const blink = Math.floor(this.animTime / 250) % 2 === 0;
      ctx.fillStyle = blink ? '#22c55e' : '#38bdf8';
      ctx.fillRect(394, 29, 3, 2);
      ctx.fillStyle = blink ? '#f43f5e' : '#22c55e';
      ctx.fillRect(394, 35, 3, 2);
      ctx.fillStyle = '#38bdf8';
      ctx.fillRect(394, 41, 10, 2);
    }
  }

  _drawBubbles(ctx) {
    for (const b of this.bubbles) {
      const bob = Math.sin(this.animTime / 140) * 2.5;
      const by = Math.floor(b.y + bob);
      const bg = b.kind === 'idea_yellow' ? '#facc15' : b.kind === 'tech_blue' ? '#60a5fa' : b.kind === 'art_pink' ? '#f472b6' : '#ef4444';

      // Khung bong bóng có đuôi nhọn Pixel
      ctx.fillStyle = '#090b12';
      ctx.fillRect(b.x - 10, by - 10, 20, 20);
      ctx.fillRect(b.x - 2, by + 10, 4, 3);
      ctx.fillStyle = bg;
      ctx.fillRect(b.x - 8, by - 8, 16, 16);

      // Ký hiệu rõ nét
      ctx.fillStyle = '#111';
      ctx.font = 'bold 9px monospace';
      ctx.textAlign = 'center';
      const symbol = b.kind === 'red_crisis' ? '!' : b.kind === 'idea_yellow' ? '★' : b.kind === 'tech_blue' ? '#' : '♦';
      ctx.fillText(symbol, b.x, by + 3);

      // Thanh đếm ngược 6s
      const ratio = Math.max(0, b.ttl / b.maxTtl);
      ctx.fillStyle = '#000';
      ctx.fillRect(b.x - 9, by + 14, 18, 3);
      ctx.fillStyle = ratio < 0.3 ? '#ef4444' : '#fff';
      ctx.fillRect(b.x - 9, by + 14, Math.floor(18 * ratio), 3);
    }
  }

  _drawParticles(ctx) {
    ctx.font = 'bold 8px monospace';
    ctx.textAlign = 'center';
    for (const p of this.particles) {
      ctx.fillStyle = '#000';
      ctx.fillText(p.text, Math.floor(p.x) + 1, Math.floor(p.y) + 1);
      ctx.fillStyle = p.color;
      ctx.fillText(p.text, Math.floor(p.x), Math.floor(p.y));
    }
  }
}