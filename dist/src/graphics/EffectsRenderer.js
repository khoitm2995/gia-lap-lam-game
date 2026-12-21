// src/graphics/EffectsRenderer.js — Hệ thống hạt (Particles), vệt chuyển động (Motion Trails), rung màn hình (Screen Shake) & Overlay Hi-Res
import {
  BUF_W,
  BUF_H,
  SCALE,
  OUTLINE,
  DESKS_PER_FLOOR,
  SPEECH_WORK,
  SPEECH_TIRED,
  SPEECH_STRESSED,
  isoToBuf,
  getDeskCoord
} from './constants.js';

const PILLAR_COLORS = {
  code:   ['#38bdf8', '#7dd3fc', '#ffffff'],
  art:    ['#f472b6', '#fbcfe8', '#fef08a'],
  design: ['#facc15', '#fef08a', '#fb923c'],
  audio:  ['#c084fc', '#e9d5ff', '#38bdf8'],
  qa:     ['#4ade80', '#bbf7d0', '#ffffff']
};

export class EffectsRenderer {
  constructor() {
    this.floaters = [];
    this.bubbles = new Map();
    this.particles = [];
    this.rings = [];

    // Trạng thái ăn mừng
    this.celebrationTimer = 0;
    this.celebrationBanner = '';
    this.celebrationNextBurst = 0;

    // Trạng thái rung màn hình (Screen Shake)
    this.shakeTimer = 0;
    this.shakeDuration = 0.01;
    this.shakeIntensity = 0;
    this.shakeOffset = { x: 0, y: 0 };
  }

  get isCelebrating() {
    return this.celebrationTimer > 0;
  }

  // Kích hoạt rung màn hình nhẹ, tự động tắt mượt và snap nguyên pixel
  triggerShake(intensity = 3, duration = 0.25) {
    if (intensity >= this.shakeIntensity || this.shakeTimer <= 0) {
      this.shakeIntensity = intensity;
      this.shakeDuration = Math.max(0.05, duration);
      this.shakeTimer = this.shakeDuration;
    }
  }

  updateShake(dt) {
    if (this.shakeTimer <= 0) {
      this.shakeOffset.x = 0;
      this.shakeOffset.y = 0;
      return this.shakeOffset;
    }
    this.shakeTimer = Math.max(0, this.shakeTimer - dt);
    const decay = this.shakeTimer / this.shakeDuration;
    const amp = this.shakeIntensity * decay;
    // Snap theo bước 2px (1 pixel trên buffer) để không làm mờ nét Pixel Art
    this.shakeOffset.x = Math.round((Math.random() * 2 - 1) * amp) * SCALE;
    this.shakeOffset.y = Math.round((Math.random() * 2 - 1) * amp) * SCALE;
    return this.shakeOffset;
  }

  // Phát tia hạt pixel màu theo trụ cột khi nhân viên tạo điểm
  spawnPointBurst(x, y, pillar, amount = 1) {
    const palette = PILLAR_COLORS[pillar] || PILLAR_COLORS.code;
    const count = amount >= 10 ? 10 : 6;
    for (let i = 0; i < count; i++) {
      const ang = -Math.PI * 0.15 - Math.random() * Math.PI * 0.7;
      const spd = 16 + Math.random() * 34;
      this.particles.push({
        kind: 'pointSpark',
        x,
        y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 8,
        color: palette[i % palette.length],
        size: i % 3 === 0 ? 2 : 1,
        life: 0.42 + Math.random() * 0.28,
        maxLife: 0.7,
        trail: []
      });
    }
    if (amount >= 8) {
      this.rings.push({
        x,
        y,
        r: 2,
        maxR: 13,
        color: palette[0],
        life: 0.28,
        maxLife: 0.28
      });
    }
    if (this.particles.length > 180) {
      this.particles.splice(0, this.particles.length - 180);
    }
  }

  spawnPointFloaters(st, currentFloor, payload, onStaffHit = null) {
    if (st.studio?.teamBuilding?.activeTrip) return;
    const officeLevel = st.studio.officeLevel || 1;
    const floorStaff = st.staff.filter((emp, idx) => {
      const slot = typeof emp.deskSlot === 'number' ? emp.deskSlot : idx;
      return Math.floor(slot / DESKS_PER_FLOOR) + 1 === currentFloor && !emp.training;
    });
    if (!floorStaff.length) return;

    let maxAmount = 0;

    const addFloater = (pillar, amount, emp) => {
      if (!amount || amount <= 0) return;
      maxAmount = Math.max(maxAmount, amount);
      const slot = typeof emp.deskSlot === 'number' ? emp.deskSlot : 0;
      const coord = getDeskCoord(slot, officeLevel);
      const pos = isoToBuf(coord.gx, coord.gy);
      const fx = pos.x - 14 + (Math.random() * 14 - 7);
      const fy = pos.y - 36;

      this.floaters.push({
        x: fx,
        y: fy,
        vy: -22,
        life: 1.55,
        maxLife: 1.55,
        pillar,
        text: `+${Math.round(amount)}`,
        trail: []
      });

      this.spawnPointBurst(pos.x - 12, pos.y - 24, pillar, amount);
      if (onStaffHit) onStaffHit(emp.id);
    };

    if (payload && typeof payload === 'object') {
      if (payload.pillar && payload.amount) {
        const emp = floorStaff.find(s => s.id === payload.staffId) || floorStaff[Math.floor(Math.random() * floorStaff.length)];
        addFloater(payload.pillar, payload.amount, emp);
      } else if (payload.type && payload.amount) {
        const pillar = payload.type === 'bug_fix' ? 'qa' : payload.type;
        const emp = floorStaff.find(s => s.deskSlot === payload.deskSlot) || floorStaff[Math.floor(Math.random() * floorStaff.length)];
        addFloater(pillar, payload.amount, emp);
      } else {
        ['code', 'art', 'design', 'audio', 'qa'].forEach(p => {
          if (payload[p] > 0) {
            const dept = p === 'code' ? 'engineering' : p;
            const pool = floorStaff.filter(s => s.department === dept);
            const emp = (pool.length ? pool : floorStaff)[Math.floor(Math.random() * (pool.length || floorStaff.length))];
            addFloater(p, payload[p], emp);
          }
        });
      }
    } else {
      const emp = floorStaff[Math.floor(Math.random() * floorStaff.length)];
      const pillar = emp.department === 'engineering' ? 'code' : emp.department;
      addFloater(pillar, Math.max(1, Math.round((emp.stats[pillar] || 20) / 8)), emp);
    }

    // Rung nhẹ màn hình (micro-shake) khi nổ điểm lớn
    if (maxAmount >= 12) {
      this.triggerShake(1.2, 0.14);
    }

    if (this.floaters.length > 32) this.floaters.splice(0, this.floaters.length - 32);
  }

  triggerCelebration(st, title = '🎉 CHÚC MỪNG!', intensity = 1) {
    this.celebrationTimer = intensity >= 2 ? 6.0 : 4.5;
    this.celebrationBanner = title;
    this.celebrationNextBurst = 0;

    // Rung màn hình ăn mừng
    this.triggerShake(intensity >= 2 ? 4.2 : 2.6, intensity >= 2 ? 0.42 : 0.28);

    const colors = ['#facc15', '#ef4444', '#38bdf8', '#4ade80', '#f472b6', '#a855f7'];
    const count = intensity >= 2 ? 72 : 42;
    for (let i = 0; i < count; i++) {
      this.particles.push({
        kind: 'confetti',
        x: Math.random() * BUF_W,
        y: -6 - Math.random() * 60,
        vx: (Math.random() - 0.5) * 32,
        vy: 34 + Math.random() * 40,
        color: colors[i % colors.length],
        size: 2,
        life: 3.5 + Math.random() * 2.0,
        maxLife: 5.5
      });
    }

    const cheers = ['Hoan hô!', 'Tuyệt đỉnh!', 'Cháy quá!', 'Đỉnh cao!'];
    st.staff.slice(0, 4).forEach((emp, idx) => {
      if (!emp.training) {
        this.bubbles.set(emp.id, { text: cheers[idx % cheers.length], life: 3.2 });
      }
    });
  }

  _spawnFireworkBurst() {
    const cx = BUF_W * (0.16 + Math.random() * 0.68);
    const cy = BUF_H * (0.14 + Math.random() * 0.28);
    const palette = ['#facc15', '#fb7185', '#38bdf8', '#4ade80', '#c084fc', '#fb923c'];
    const baseCol = palette[Math.floor(Math.random() * palette.length)];
    const rays = 18;
    for (let i = 0; i < rays; i++) {
      const ang = (Math.PI * 2 * i) / rays + (Math.random() * 0.15);
      const spd = 28 + Math.random() * 48;
      this.particles.push({
        kind: 'spark',
        x: cx,
        y: cy,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd,
        color: i % 3 === 0 ? '#ffffff' : baseCol,
        size: 2,
        life: 0.8 + Math.random() * 0.4,
        maxLife: 1.2,
        trail: []
      });
    }
    this.rings.push({
      x: cx,
      y: cy,
      r: 3,
      maxR: 22,
      color: baseCol,
      life: 0.34,
      maxLife: 0.34
    });
  }

  updateParticlesOnBuf(ctx, dt, time) {
    if (this.celebrationTimer > 0) {
      this.celebrationTimer = Math.max(0, this.celebrationTimer - dt);
      this.celebrationNextBurst -= dt;
      if (this.celebrationNextBurst <= 0) {
        this._spawnFireworkBurst();
        this.celebrationNextBurst = 0.5 + Math.random() * 0.35;
      }
    }

    // Vòng sóng ánh sáng (shockwave pixel rings)
    for (let i = this.rings.length - 1; i >= 0; i--) {
      const rg = this.rings[i];
      rg.life -= dt;
      if (rg.life <= 0) {
        this.rings.splice(i, 1);
        continue;
      }
      const prog = 1 - rg.life / rg.maxLife;
      const r = Math.round(rg.r + (rg.maxR - rg.r) * prog);
      ctx.save();
      ctx.globalAlpha = (1 - prog) * 0.7;
      ctx.fillStyle = rg.color;
      // Vẽ vòng tròn pixel 12 điểm rời rạc sắc nét
      for (let k = 0; k < 12; k++) {
        const a = (Math.PI * 2 * k) / 12;
        ctx.fillRect(Math.round(rg.x + Math.cos(a) * r), Math.round(rg.y + Math.sin(a) * r), 1, 1);
      }
      ctx.restore();
    }

    // Hạt pháo hoa, tia điểm (có motion trail) & giấy màu confetti
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life -= dt;
      if (p.life <= 0) {
        this.particles.splice(i, 1);
        continue;
      }

      if (p.trail) {
        p.trail.push({ x: p.x, y: p.y });
        if (p.trail.length > 5) p.trail.shift();
      }

      if (p.kind === 'spark' || p.kind === 'pointSpark') {
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vy += (p.kind === 'pointSpark' ? 80 : 60) * dt;
        p.vx *= 0.97;
      } else {
        p.x += (p.vx + Math.sin(time * 6 + i) * 12) * dt;
        p.y += p.vy * dt;
      }

      const alpha = Math.min(1, p.life / 0.35);
      ctx.save();

      // Vẽ vệt mờ chuyển động (Motion Trail) phía sau hạt
      if (p.trail && p.trail.length > 1) {
        for (let t = 0; t < p.trail.length; t++) {
          const pt = p.trail[t];
          const ratio = (t + 1) / (p.trail.length + 1);
          ctx.globalAlpha = alpha * ratio * 0.45;
          ctx.fillStyle = p.color;
          ctx.fillRect(Math.round(pt.x), Math.round(pt.y), Math.max(1, p.size - 1), Math.max(1, p.size - 1));
        }
      }

      ctx.globalAlpha = alpha;
      ctx.fillStyle = p.color;
      ctx.fillRect(Math.round(p.x), Math.round(p.y), p.size, p.size);
      ctx.restore();
    }
  }

  // Bảng tên công ty vẽ trực tiếp trên 960x540
  drawSharpCompanyNameplate(out, st, currentFloor) {
    const pTop = isoToBuf(0, 0);
    const cx = Math.round(pTop.x * SCALE);
    const y = 10;
    const studioName = (st.studio.name || 'Xưởng Game Việt').trim();
    const floorTag = `Tầng ${currentFloor}`;

    out.save();
    out.font = "800 15px 'Be Vietnam Pro', system-ui, sans-serif";
    const nameW = Math.ceil(out.measureText(studioName).width);
    out.font = "700 12px 'JetBrains Mono', monospace";
    const floorW = Math.ceil(out.measureText(floorTag).width);

    const padX = 18;
    const gap = 14;
    const badgeW = floorW + 14;
    const w = Math.max(210, nameW + badgeW + gap + padX * 2);
    const h = 34;
    const x = Math.round(cx - w / 2);

    out.fillStyle = 'rgba(20, 22, 36, 0.35)';
    out.fillRect(x + 4, y + 4, w, h);

    out.fillStyle = OUTLINE;
    out.fillRect(x, y, w, h);
    out.fillStyle = '#f59e0b';
    out.fillRect(x + 2, y + 2, w - 4, h - 4);
    out.fillStyle = '#fef08a';
    out.fillRect(x + 2, y + 2, w - 4, 2);
    out.fillStyle = '#b45309';
    out.fillRect(x + 2, y + h - 4, w - 4, 2);

    out.fillStyle = '#141e38';
    out.fillRect(x + 4, y + 4, w - 8, h - 8);
    out.fillStyle = '#1e2c52';
    out.fillRect(x + 4, y + 4, w - 8, 12);

    out.fillStyle = '#fde047';
    out.fillRect(x + 7, y + 7, 3, 3);
    out.fillRect(x + w - 10, y + 7, 3, 3);
    out.fillRect(x + 7, y + h - 10, 3, 3);
    out.fillRect(x + w - 10, y + h - 10, 3, 3);

    const contentLeft = x + Math.round((w - (nameW + gap + badgeW)) / 2);
    out.textBaseline = 'middle';
    out.textAlign = 'left';
    out.font = "800 15px 'Be Vietnam Pro', system-ui, sans-serif";
    out.fillStyle = '#090d1a';
    out.fillText(studioName, contentLeft + 1, y + Math.round(h / 2) + 2);
    out.fillStyle = '#ffffff';
    out.fillText(studioName, contentLeft, y + Math.round(h / 2) + 1);

    const bx = contentLeft + nameW + gap;
    const by = y + 7;
    const bh = h - 14;
    out.fillStyle = '#f59e0b';
    out.fillRect(bx, by, badgeW, bh);
    out.fillStyle = '#fef08a';
    out.fillRect(bx, by, badgeW, 2);
    out.fillStyle = '#141e38';
    out.font = "800 12px 'JetBrains Mono', monospace";
    out.textAlign = 'center';
    out.fillText(floorTag, bx + Math.round(badgeW / 2), y + Math.round(h / 2) + 1);

    out.restore();
  }

  drawCrispStatusTags(out, tags) {
    if (!tags.length) return;
    out.save();
    out.font = "800 11px 'Be Vietnam Pro', system-ui, sans-serif";
    out.textAlign = 'center';
    out.textBaseline = 'middle';
    for (const t of tags) {
      const w = Math.max(38, Math.ceil(out.measureText(t.text).width + 12));
      const h = 18;
      const rx = Math.round(t.x - w / 2);
      const ry = Math.round(t.y - h / 2);
      out.fillStyle = OUTLINE;
      out.fillRect(rx, ry, w, h);
      out.fillStyle = t.bg;
      out.fillRect(rx + 2, ry + 2, w - 4, h - 4);
      out.fillStyle = '#ffffff';
      out.fillText(t.text, Math.round(t.x), ry + Math.round(h / 2) + 1);
    }
    out.restore();
  }

  updateAndDrawBubblesHiRes(out, st, currentFloor, dt, isWorking) {
    if (st.studio?.teamBuilding?.activeTrip) {
      this.bubbles.clear();
      return;
    }
    const officeLevel = st.studio.officeLevel || 1;

    for (const [id, b] of this.bubbles.entries()) {
      b.life -= dt;
      if (b.life <= 0) this.bubbles.delete(id);
    }

    if (isWorking && this.bubbles.size < 2 && Math.random() < dt * 0.45) {
      const floorStaff = st.staff.filter((emp, idx) => {
        const slot = typeof emp.deskSlot === 'number' ? emp.deskSlot : idx;
        return Math.floor(slot / DESKS_PER_FLOOR) + 1 === currentFloor && !emp.training && !this.bubbles.has(emp.id);
      });
      if (floorStaff.length) {
        const emp = floorStaff[Math.floor(Math.random() * floorStaff.length)];
        const pool = (Number(emp.stress) || 0) >= 65
          ? SPEECH_STRESSED
          : ((emp.stamina || 100) < 30 ? SPEECH_TIRED : SPEECH_WORK);
        this.bubbles.set(emp.id, {
          text: pool[Math.floor(Math.random() * pool.length)],
          life: 2.5
        });
      }
    }

    if (!this.bubbles.size) return;

    out.save();
    out.font = "700 12px 'Be Vietnam Pro', system-ui, sans-serif";
    out.textAlign = 'center';
    out.textBaseline = 'middle';

    for (const [empId, b] of this.bubbles.entries()) {
      const idx = st.staff.findIndex(s => s.id === empId);
      if (idx === -1) continue;
      const emp = st.staff[idx];
      const slot = typeof emp.deskSlot === 'number' ? emp.deskSlot : idx;
      if (Math.floor(slot / DESKS_PER_FLOOR) + 1 !== currentFloor) continue;

      const coord = getDeskCoord(slot, officeLevel);
      const pos = isoToBuf(coord.gx, coord.gy);
      const bx = Math.round((pos.x - 14) * SCALE);
      const by = Math.round((pos.y - 44) * SCALE);

      const w = Math.ceil(out.measureText(b.text).width + 18);
      const h = 24;
      const rx = Math.round(bx - w / 2);
      const ry = Math.round(by - h);

      out.fillStyle = 'rgba(20, 22, 36, 0.25)';
      out.fillRect(rx + 2, ry + 2, w, h);
      out.fillStyle = OUTLINE;
      out.fillRect(rx, ry, w, h);
      out.fillStyle = '#ffffff';
      out.fillRect(rx + 2, ry + 2, w - 4, h - 4);
      out.fillStyle = '#e2e8f0';
      out.fillRect(rx + 2, ry + h - 4, w - 4, 2);

      out.fillStyle = OUTLINE;
      out.fillRect(bx - 4, ry + h, 8, 4);
      out.fillRect(bx - 2, ry + h + 4, 4, 2);
      out.fillStyle = '#ffffff';
      out.fillRect(bx - 2, ry + h - 2, 4, 4);

      out.fillStyle = '#0f172a';
      out.fillText(b.text, bx, ry + Math.round(h / 2));
    }
    out.restore();
  }

  updateAndDrawFloatersHiRes(out, dt) {
    if (!this.floaters.length) return;
    out.save();
    out.font = "800 15px 'JetBrains Mono', monospace";
    out.textBaseline = 'middle';
    out.textAlign = 'left';

    for (let i = this.floaters.length - 1; i >= 0; i--) {
      const f = this.floaters[i];
      if (f.trail) {
        f.trail.push({ x: f.x, y: f.y });
        if (f.trail.length > 4) f.trail.shift();
      }

      f.y += f.vy * dt;
      f.vy *= 0.985;
      f.life -= dt;
      if (f.life <= 0) {
        this.floaters.splice(i, 1);
        continue;
      }

      const alpha = Math.min(1, f.life / 0.45);
      const age = (f.maxLife || 1.55) - f.life;
      const popScale = age < 0.14 ? 0.8 + (age / 0.14) * 0.35 : (age < 0.24 ? 1.15 - ((age - 0.14) / 0.10) * 0.15 : 1);

      const fx = Math.round(f.x * SCALE);
      const fy = Math.round(f.y * SCALE);

      // Vệt sáng pixel phía dưới số điểm bay lên (Motion Trail)
      if (f.trail && f.trail.length > 1) {
        const col = (PILLAR_COLORS[f.pillar] || PILLAR_COLORS.code)[0];
        for (let t = 0; t < f.trail.length - 1; t++) {
          const pt = f.trail[t];
          out.globalAlpha = alpha * ((t + 1) / f.trail.length) * 0.32;
          out.fillStyle = col;
          out.fillRect(Math.round(pt.x * SCALE) - 12, Math.round(pt.y * SCALE), 4, 4);
        }
      }

      out.save();
      out.globalAlpha = alpha;
      out.translate(fx, fy);
      if (popScale !== 1) out.scale(popScale, popScale);

      this._drawPillarPixelIconHiRes(out, -20, -8, f.pillar);

      out.lineWidth = 4;
      out.lineJoin = 'round';
      out.strokeStyle = OUTLINE;
      out.strokeText(f.text, 0, 0);
      out.fillStyle = '#ffffff';
      out.fillText(f.text, 0, 0);
      out.restore();
    }
    out.restore();
  }

  _drawPillarPixelIconHiRes(out, x, y, pillar) {
    const s = 2;
    const r = (dx, dy, w, h, col) => {
      out.fillStyle = col;
      out.fillRect(x + dx * s, y + dy * s, w * s, h * s);
    };
    if (pillar === 'code') {
      r(0, 0, 8, 8, OUTLINE);
      r(1, 1, 6, 6, '#38bdf8');
      r(2, 2, 4, 3, '#e0f2fe');
      r(2, 5, 4, 1, '#0284c7');
    } else if (pillar === 'art') {
      r(0, 1, 8, 7, OUTLINE);
      r(1, 2, 6, 5, '#f472b6');
      r(2, 3, 2, 2, '#fef08a');
      r(5, 4, 1, 2, '#38bdf8');
    } else if (pillar === 'design') {
      r(0, 1, 9, 6, OUTLINE);
      r(1, 2, 7, 4, '#facc15');
      r(2, 3, 2, 2, '#ffffff');
      r(5, 3, 2, 2, '#ef4444');
    } else if (pillar === 'audio') {
      r(3, 0, 5, 3, OUTLINE);
      r(3, 2, 2, 5, OUTLINE);
      r(1, 4, 4, 4, OUTLINE);
      r(4, 1, 3, 1, '#c084fc');
      r(2, 5, 2, 2, '#a855f7');
    } else {
      r(0, 0, 8, 8, OUTLINE);
      r(1, 1, 6, 6, '#4ade80');
      r(2, 3, 4, 2, '#ffffff');
    }
  }

  drawCelebrationBannerHiRes(out, canvasWidth) {
    if (this.celebrationTimer <= 0 || !this.celebrationBanner) return;
    out.save();
    out.font = "800 15px 'Be Vietnam Pro', system-ui, sans-serif";
    const tw = Math.max(260, Math.ceil(out.measureText(this.celebrationBanner).width + 36));
    const th = 34;
    const bx = Math.round((canvasWidth - tw) / 2);
    const by = 52;
    out.fillStyle = 'rgba(20, 22, 36, 0.35)';
    out.fillRect(bx + 4, by + 4, tw, th);
    out.fillStyle = OUTLINE;
    out.fillRect(bx, by, tw, th);
    out.fillStyle = '#facc15';
    out.fillRect(bx + 2, by + 2, tw - 4, th - 4);
    out.fillStyle = '#1e293b';
    out.fillRect(bx + 4, by + 4, tw - 8, th - 8);
    out.fillStyle = '#fef08a';
    out.textAlign = 'center';
    out.textBaseline = 'middle';
    out.fillText(this.celebrationBanner, Math.round(canvasWidth / 2), by + Math.round(th / 2) + 1);
    out.restore();
  }
}
