// src/graphics/CharacterRenderer.js — Vẽ nhân vật & bàn làm việc đa lớp: Đổ bóng, viền sáng (glow), squash & stretch, nghiêng người & motion trail
import { DEPT_COLORS, SCALE, isoToBuf, pxIsoTile } from './constants.js';

export class CharacterRenderer {
  constructor(staffSpriteFactory, furnitureFactory, data) {
    this.sprites = staffSpriteFactory;
    this.furniture = furnitureFactory;
    this.data = data;
    // Bộ đếm nhún (squash & stretch) cho từng nhân viên khi bật điểm
    this.popTimers = new Map();
  }

  triggerStaffPop(empId) {
    if (!empId) return;
    this.popTimers.set(empId, 0.28);
  }

  update(dt) {
    for (const [id, t] of this.popTimers.entries()) {
      const next = t - dt;
      if (next <= 0) this.popTimers.delete(id);
      else this.popTimers.set(id, next);
    }
  }

  getPortraitDataURL(emp, mood = 'idle', isVR = false) {
    return this.sprites.getPortraitDataURL(emp, mood, isVR);
  }

  drawWorkstation(ctx, item, state, renderCtx) {
    const { coord, emp, deptKey, eraIdx, isWorking } = item;
    const { time, isCelebrating, hoveredEmpId, statusTags, staffHitboxes } = renderCtx;

    const p = isoToBuf(coord.gx, coord.gy);
    const deptCol = DEPT_COLORS[emp?.department || deptKey] || DEPT_COLORS.engineering;
    const isTeamBuilding = !!state.studio?.teamBuilding?.activeTrip;
    const isAway = !emp || !!emp.training || isTeamBuilding;
    const screenOn = !isAway;
    const blink = !isAway && isWorking && (Math.floor(time * 4 + coord.gx) % 2 === 0);

    // Nhân viên & ghế ngồi phía TRÊN-TRÁI (NW) của bàn, quay mặt XUỐNG-PHẢI (SE) về phía màn hình
    const chairX = p.x - 14;
    const chairY = p.y - 6;

    // LỚP 1: Thảm vùng phòng ban & Đổ bóng tiếp xúc (Drop Shadow) dưới bàn + ghế
    pxIsoTile(ctx, p.x - 3, p.y + 2, 22, 10, deptCol.rug);
    pxIsoTile(ctx, p.x + 2, p.y + 4, 17, 7, 'rgba(15, 23, 42, 0.22)');
    pxIsoTile(ctx, chairX, chairY + 4, 10, 5, 'rgba(15, 23, 42, 0.22)');

    const deskSprite = this.furniture.getDeskSprite(eraIdx, deptCol.trim, screenOn, blink);
    const monitorSprite = this.furniture.getMonitorSprite(eraIdx, screenOn, blink);

    if (isAway) {
      const chairSprite = this.furniture.getChairSprite(deptCol.chair);
      ctx.drawImage(chairSprite, Math.round(chairX - 12), Math.round(chairY - 19));
      ctx.drawImage(deskSprite, Math.round(p.x - 28), Math.round(p.y - 28));
      ctx.drawImage(monitorSprite, Math.round(p.x - 28), Math.round(p.y - 28));
      return;
    }

    const empStress = Number(emp.stress) || 0;
    const isOnFire = isWorking && empStress < 65 && ((emp.morale || 0) >= 85 || emp.isLegendary);
    const isHovered = hoveredEmpId === emp.id;

    // LỚP 2: Hào quang chân ghế (Viền sáng / Glow) cho nhân viên Huyền thoại, Bốc lửa hoặc đang Hover
    if (isHovered) {
      const hoverPulse = 0.34 + 0.14 * Math.sin(time * 8);
      pxIsoTile(ctx, chairX, chairY + 2, 14, 7, `rgba(56, 189, 248, ${hoverPulse.toFixed(2)})`);
      pxIsoTile(ctx, chairX, chairY + 2, 11, 5, 'rgba(224, 242, 254, 0.45)');
    } else if (isOnFire) {
      const auraPulse = 0.24 + 0.12 * Math.sin(time * 9 + coord.gx);
      pxIsoTile(ctx, chairX, chairY + 2, 13, 6, `rgba(250, 204, 21, ${auraPulse.toFixed(2)})`);
    }

    // Hiệu ứng Bốc lửa Pixel 4 khung hình bao quanh ghế & nhân viên
    if (isOnFire) {
      const fireFrame = Math.floor(time * 11 + coord.gx);
      const fireSprite = this.furniture.getFireSprite(fireFrame);
      ctx.drawImage(fireSprite, Math.round(chairX - 22), Math.round(chairY - 50));
    }

    // LỚP 3: Tính toán chuyển động mượt (Squash & Stretch + Nghiêng người khi làm việc/nhảy)
    const popT = this.popTimers.get(emp.id) || 0;
    let bob = 0;
    let scaleX = 1;
    let scaleY = 1;
    let lean = 0;

    if (isCelebrating) {
      const jumpWave = Math.abs(Math.sin(time * 13 + coord.gx * 2));
      bob = -Math.round(jumpWave * 5.5);
      // Kéo giãn (stretch) khi bật cao, nén (squash) khi tiếp đất
      if (jumpWave > 0.55) {
        scaleX = 0.92;
        scaleY = 1.10;
      } else if (jumpWave < 0.18) {
        scaleX = 1.10;
        scaleY = 0.91;
      }
      lean = Math.sin(time * 13 + coord.gx * 2) * 0.05;
    } else if (popT > 0) {
      // Nhún đàn hồi khi vừa tạo điểm phát triển
      const phase = popT / 0.28;
      const bounce = Math.sin(phase * Math.PI);
      bob = -Math.round(bounce * 2.5);
      scaleX = 1 - bounce * 0.07;
      scaleY = 1 + bounce * 0.09;
    } else if (isWorking) {
      const workWave = Math.sin(time * 9.5 + coord.gx * 3);
      bob = Math.round(workWave * 1);
      // Nghiêng nhẹ người về phía màn hình theo nhịp gõ phím
      lean = 0.035 + workWave * 0.025;
      scaleY = 1 - Math.abs(workWave) * 0.025;
      scaleX = 1 + Math.abs(workWave) * 0.02;
    }

    const activeProj = state.activeProject;
    const isVR = !!(activeProj && activeProj.platformIds?.some(pid => this.data?.platformsMap?.get(pid)?.is_vr));
    const staffOpts = { isWorking, isVR, isCelebrating, time };

    // LỚP 4: Vệt mờ chuyển động (Motion Trail / Afterimage) khi ăn mừng bật nhảy hoặc vừa bật điểm mạnh
    if ((isCelebrating && bob <= -3) || popT > 0.14) {
      ctx.save();
      ctx.globalAlpha = 0.28;
      this.sprites.drawSeatedStaff(ctx, emp, chairX, chairY - 2 + Math.round(bob * 0.35), {
        ...staffOpts,
        skipArms: true
      });
      ctx.restore();
    }

    // LỚP 5: Vẽ nhân viên Chibi với biến đổi Squash & Stretch + Nghiêng người (giữ nguyên trục chân ghế)
    const drawWithTransform = (drawFn) => {
      ctx.save();
      ctx.translate(Math.round(chairX), Math.round(chairY));
      if (lean !== 0) ctx.transform(1, 0, lean, 1, 0, 0);
      if (scaleX !== 1 || scaleY !== 1) ctx.scale(scaleX, scaleY);
      ctx.translate(-Math.round(chairX), -Math.round(chairY));
      drawFn();
      ctx.restore();
    };

    // Viền sáng (Rim Glow) khi Hover lên nhân viên
    if (isHovered) {
      ctx.save();
      ctx.globalAlpha = 0.38;
      drawWithTransform(() => {
        this.sprites.drawSeatedStaff(ctx, emp, chairX - 1, chairY - 3 + bob, { ...staffOpts, skipArms: true });
        this.sprites.drawSeatedStaff(ctx, emp, chairX + 1, chairY - 3 + bob, { ...staffOpts, skipArms: true });
      });
      ctx.restore();
    }

    drawWithTransform(() => {
      this.sprites.drawSeatedStaff(ctx, emp, chairX, chairY - 2 + bob, { ...staffOpts, skipArms: true });
    });

    // LỚP 6: Mặt bàn + Bàn phím đặt phía trước thân dưới nhân viên
    ctx.drawImage(deskSprite, Math.round(p.x - 28), Math.round(p.y - 28));

    // LỚP 7: Tay nhân viên vươn lên gõ phím TRÊN mặt bàn (hoặc giơ cao ăn mừng)
    drawWithTransform(() => {
      this.sprites.drawStaffArms(ctx, emp, chairX, chairY - 2 + bob, staffOpts);
    });

    // LỚP 8: Màn hình + Ánh sáng màn hình hắt nhẹ (Screen Glow)
    ctx.drawImage(monitorSprite, Math.round(p.x - 28), Math.round(p.y - 28));
    if (screenOn && isWorking) {
      const glowAlpha = blink ? 0.16 : 0.09;
      ctx.fillStyle = `rgba(125, 211, 252, ${glowAlpha})`;
      ctx.fillRect(Math.round(p.x - 8), Math.round(p.y - 17), 12, 7);
    }

    // LỚP 9: Nhãn KIỆT SỨC / STRESS / MỆT (vẽ ở lớp Hi-Res 960x540)
    if (empStress >= 85) {
      statusTags.push({ x: chairX * SCALE, y: (chairY - 38) * SCALE, text: 'KIỆT SỨC', bg: '#b91c1c' });
    } else if (empStress >= 65) {
      statusTags.push({ x: chairX * SCALE, y: (chairY - 38) * SCALE, text: 'STRESS', bg: '#ea580c' });
    } else if ((emp.stamina || 100) < 30) {
      statusTags.push({ x: chairX * SCALE, y: (chairY - 38) * SCALE, text: 'MỆT', bg: '#dc2626' });
    }

    // LỚP 10: Vùng click mở Hồ sơ chi tiết — GIỮ NGUYÊN 100% HITBOX
    staffHitboxes.push({
      empId: emp.id,
      x: chairX - 15,
      y: chairY - 34,
      w: 32,
      h: 40
    });
  }
}
