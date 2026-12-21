// src/graphics/OfficeRenderer.js — Bộ điều phối đồ họa chính (Buffer 480x270 -> 960x540, Screen Shake, Hover Glow, Hitbox giữ nguyên)
import {
  BUF_W,
  BUF_H,
  DESKS_PER_FLOOR,
  FLOOR_THEMES,
  getDeskCoord
} from './constants.js';
import { StaffSpriteFactory } from './StaffSpriteFactory.js';
import { PixelFurnitureFactory } from './PixelFurnitureFactory.js';
import { BoxArtFactory } from './BoxArtFactory.js';
import { PlatformArtFactory } from './PlatformArtFactory.js';
import { EnvironmentRenderer } from './EnvironmentRenderer.js';
import { CharacterRenderer } from './CharacterRenderer.js';
import { EffectsRenderer } from './EffectsRenderer.js';

export { DESKS_PER_FLOOR };

export class OfficeRenderer {
  constructor(canvasEl, store, bus, data) {
    this.canvas = canvasEl;
    this.ctx = canvasEl.getContext('2d');
    this.store = store;
    this.bus = bus;
    this.data = data;

    // Pixel Buffer 480x270 (tỷ lệ nguyên đúng 2x lên 960x540)
    this.buf = document.createElement('canvas');
    this.buf.width = BUF_W;
    this.buf.height = BUF_H;
    this.bctx = this.buf.getContext('2d');
    this.bctx.imageSmoothingEnabled = false;

    // Các factory đồ họa & renderer chuyên biệt
    this.sprites = new StaffSpriteFactory();
    this.furniture = new PixelFurnitureFactory();
    this.boxArt = new BoxArtFactory();
    this.platformArt = new PlatformArtFactory();

    this.environment = new EnvironmentRenderer(this.furniture);
    this.characters = new CharacterRenderer(this.sprites, this.furniture, this.data);
    this.effects = new EffectsRenderer();

    this.currentFloor = 1;
    this.time = 0;
    this._pendingDt = null;
    this.staffHitboxes = [];
    this.hoveredEmpId = null;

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

  getStaffPortraitDataURL(emp, mood = 'idle', isVR = false) {
    return this.characters.getPortraitDataURL(emp, mood, isVR);
  }

  getBoxArtDataURL(game, primaryPlat) {
    return this.boxArt.getBoxArtDataURL(game, primaryPlat);
  }

  getPlatformArtDataURL(plat) {
    return this.platformArt.getPlatformArtDataURL(plat);
  }

  triggerCelebration(title = '🎉 CHÚC MỪNG!', intensity = 1) {
    this.effects.triggerCelebration(this.store.getState(), title, intensity);
  }

  triggerShake(intensity = 3, duration = 0.25) {
    this.effects.triggerShake(intensity, duration);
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
      let hitId = null;
      for (let i = this.staffHitboxes.length - 1; i >= 0; i--) {
        const hb = this.staffHitboxes[i];
        if (mx >= hb.x && mx <= hb.x + hb.w && my >= hb.y && my <= hb.y + hb.h) {
          hitId = hb.empId;
          break;
        }
      }
      this.hoveredEmpId = hitId;
      this.canvas.style.cursor = hitId ? 'pointer' : 'default';
    });

    this.canvas.addEventListener('mouseleave', () => {
      this.hoveredEmpId = null;
      this.canvas.style.cursor = 'default';
    });

    this.bus.on('POINTS_GENERATED', (payload) => {
      this.effects.spawnPointFloaters(
        this.store.getState(),
        this.currentFloor,
        payload,
        (empId) => this.characters.triggerStaffPop(empId)
      );
    });

    this.bus.on('CELEBRATE_OFFICE', ({ title = '🎉 CHÚC MỪNG!', intensity = 1 } = {}) => {
      this.triggerCelebration(title, intensity);
    });

    this.bus.on('PROJECT_READY_TO_RELEASE', () => {
      this.triggerShake(2.4, 0.24);
    });

    this.bus.on('GAME_OVER', () => {
      this.triggerShake(5.5, 0.5);
    });
  }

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
    this.characters.update(safeDt);

    const st = this.store.getState();
    const officeLevel = st.studio.officeLevel || 1;
    const unlocked = this.getUnlockedFloors(officeLevel);
    if (this.currentFloor > unlocked) this.currentFloor = unlocked;

    const ctx = this.bctx;
    ctx.imageSmoothingEnabled = false;
    const theme = FLOOR_THEMES[officeLevel] || FLOOR_THEMES[1];

    // 1. Môi trường đa lớp Parallax: Bầu trời dithering, mặt trời, núi xa, skyline thành phố, chim & 2 tầng mây
    this.environment.drawSky(ctx, theme, safeDt, this.time, st);

    // 2. Phòng văn phòng Isometric 32-bit đã cache
    const roomLayer = this.environment.getRoomBackdrop(officeLevel, theme);
    ctx.drawImage(roomLayer, 0, 0);

    // 3. Hàng đợi vẽ theo chiều sâu (Nội thất trang trí có đổ bóng + Bàn + Nhân viên đa lớp)
    this.staffHitboxes = [];
    const queue = [];
    const eraIdx = st.clock.eraIndex || 0;
    const isWorking = !!st.activeProject || (st.activeContracts && st.activeContracts.length > 0);

    this.environment.enqueueDecor(queue, st, officeLevel);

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
      const coord = getDeskCoord(slot, officeLevel);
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

    const statusTags = [];
    const renderCtx = {
      time: this.time,
      isCelebrating: this.effects.isCelebrating,
      hoveredEmpId: this.hoveredEmpId,
      statusTags,
      staffHitboxes: this.staffHitboxes
    };

    for (const item of queue) {
      if (item.kind === 'decor') {
        this.environment.drawDecorItem(ctx, item, this.time);
      } else {
        this.characters.drawWorkstation(ctx, item, st, renderCtx);
      }
    }

    // 4. Ánh sáng môi trường (tia nắng cửa sổ, kim đồng hồ chạy, hạt bụi ánh nắng)
    this.environment.drawAmbientLighting(ctx, safeDt, this.time, st);

    // 5. Hệ thống hạt pháo hoa, tia điểm & vòng sóng pixel trên buffer
    this.effects.updateParticlesOnBuf(ctx, safeDt, this.time);

    // 6. Phóng to Pixel Buffer 480x270 lên 960x540 kèm Screen Shake nguyên pixel
    const shake = this.effects.updateShake(safeDt);
    const out = this.ctx;
    out.imageSmoothingEnabled = false;
    out.clearRect(0, 0, this.canvas.width, this.canvas.height);
    out.drawImage(this.buf, 0, 0, BUF_W, BUF_H, shake.x, shake.y, this.canvas.width, this.canvas.height);

    // 7. Lớp Overlay độ phân giải cao (960x540)
    this.effects.drawCrispStatusTags(out, statusTags);
    this.effects.updateAndDrawBubblesHiRes(out, st, this.currentFloor, safeDt, isWorking);
    this.effects.updateAndDrawFloatersHiRes(out, safeDt);
    this.effects.drawSharpCompanyNameplate(out, st, this.currentFloor);
    this.effects.drawCelebrationBannerHiRes(out, this.canvas.width);
  }
}

export { OfficeRenderer as OfficeCanvas };
