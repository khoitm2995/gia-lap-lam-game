// src/engine/ProjectEngine.js (v2.3 — Tác động của Hoang mang nội bộ: Chậm điểm, Tăng Bug, Kéo dài thời gian)
export const HEADCOUNT_RULES = {
  indie: { eng: 1, art: 1, scaleFactor: 1.0, baseWeeks: 14, baseDevCost: 1500, order: 1 },
  aa:    { eng: 3, art: 2, scaleFactor: 2.6, baseWeeks: 24, baseDevCost: 12000, order: 2 },
  aaa:   { eng: 6, art: 5, scaleFactor: 6.0, baseWeeks: 36, baseDevCost: 55000, order: 3 }
};

const RANK_OUTPUT_MULT = {
  F: 0.28,
  E: 0.42,
  D: 0.62,
  C: 0.85,
  B: 1.12,
  A: 1.42,
  S: 1.75
};

export class ProjectEngine {
  constructor(store, data, bus) {
    this.store = store;
    this.data = data;
    this.bus = bus;
  }

  addNote(text, kind = 'info') {
    const state = this.store.getState();
    if (!Array.isArray(state.logs)) state.logs = [];
    const c = state.clock;
    state.logs.unshift({
      time: `${c.year} • T${c.month}/W${c.week}`,
      kind,
      text
    });
    if (state.logs.length > 80) state.logs.length = 80;
    this.bus.emit('LOG_UPDATED', state.logs);
  }

  _resolveMechanic(mechanicIdOrName) {
    if (!mechanicIdOrName) return this.data.combosConfig.mechanics[0];
    return this.data.mechanicsMap.get(mechanicIdOrName) ||
      this.data.combosConfig.mechanics.find(m => m.name === mechanicIdOrName) ||
      this.data.combosConfig.mechanics[0];
  }

  _resolvePlayMode(modeId) {
    return this.data.playModesMap.get(modeId || 'offline') || this.data.playModes[0];
  }

  validateProjectStart(scale, platformIds, mechanicId = null, playModeId = 'offline', genreId = null) {
    const state = this.store.getState();
    const year = state.clock.year;
    const rule = HEADCOUNT_RULES[scale] || HEADCOUNT_RULES.indie;
    const activeStaff = state.staff.filter(s => !s.training);
    const errors = [];

    if (!platformIds.length) errors.push('Phải chọn ít nhất 1 hệ máy.');

    if (genreId) {
      const genreObj = this.data.genresMap.get(genreId);
      if (genreObj?.unlock_year && year < genreObj.unlock_year) {
        errors.push(`Thể loại "${genreObj.name}" chỉ khả dụng từ năm ${genreObj.unlock_year} (Hiện tại: ${year}).`);
      }
    }

    const playMode = this._resolvePlayMode(playModeId);
    if (year < playMode.unlock_year) {
      errors.push(`Chế độ "${playMode.name}" chưa khả dụng (Chỉ mở từ năm ${playMode.unlock_year} khi hạ tầng mạng xuất hiện).`);
    }

    if (mechanicId) {
      const mech = this._resolveMechanic(mechanicId);
      if (year < mech.unlock_year) {
        errors.push(`Cơ chế "${mech.name}" chưa thể làm năm ${year} (Cần tối thiểu năm ${mech.unlock_year} để đủ phần cứng & dung lượng).`);
      }
      const minScaleRule = HEADCOUNT_RULES[mech.min_scale] || HEADCOUNT_RULES.indie;
      if (rule.order < minScaleRule.order) {
        errors.push(`Cơ chế "${mech.name}" yêu cầu quy mô tối thiểu ${mech.min_scale.toUpperCase()} (Hiện chọn: ${scale.toUpperCase()}).`);
      }
      if (mech.req_tech) {
        const hasTech = activeStaff.some(s => s.certifiedTechs.includes(mech.req_tech));
        if (!hasTech) {
          const techName = this.data.techMap.get(mech.req_tech)?.name || mech.req_tech;
          errors.push(`Cơ chế "${mech.name}" cần ít nhất 1 nhân sự có chứng chỉ [${techName}].`);
        }
      }
    }

    for (const pid of platformIds) {
      const plat = this.data.platformsMap.get(pid);
      if (!state.studio.ownedDevKits.includes(pid)) {
        errors.push(`Chưa mua Dev Kit của ${plat.name}.`);
        continue;
      }

      const qualEng = activeStaff.filter(s =>
        s.department === 'engineering' &&
        s.certifiedTechs.includes(plat.req_code_tech) &&
        (!plat.req_vr_tech || s.certifiedTechs.includes(plat.req_vr_tech))
      );
      const qualArt = activeStaff.filter(s =>
        s.department === 'art' &&
        s.certifiedTechs.includes(plat.req_gfx_tech)
      );

      if (qualEng.length < rule.eng) {
        const reqNames = [this.data.techMap.get(plat.req_code_tech).name];
        if (plat.req_vr_tech) reqNames.push(this.data.techMap.get(plat.req_vr_tech).name);
        errors.push(`${plat.name}: Cần ≥ ${rule.eng} Lập trình viên có [${reqNames.join(' + ')}] (Hiện có ${qualEng.length}).`);
      }
      if (qualArt.length < rule.art) {
        const gfxName = this.data.techMap.get(plat.req_gfx_tech).name;
        errors.push(`${plat.name}: Cần ≥ ${rule.art} Họa sĩ có [${gfxName}] (Hiện có ${qualArt.length}).`);
      }
    }

    return { ok: errors.length === 0, errors };
  }

  startProject({ title, scale, theme, genre, mechanic, mechanicId = null, playMode = 'offline', platformIds, isPortFrom = null }) {
    const state = this.store.getState();
    const rule = HEADCOUNT_RULES[scale] || HEADCOUNT_RULES.indie;
    const era = this.data.erasConfig.eras[state.clock.eraIndex];
    const primaryPlat = this.data.platformsMap.get(platformIds[0]);

    const mechObj = this._resolveMechanic(mechanicId || mechanic);
    const modeObj = this._resolvePlayMode(playMode);
    const anx = state.studio.anxiety || 0;
    const timeAnxietyMult = 1 + anx * 0.003; // Tối đa +30% thời gian khi hoang mang 100%

    const portMult = isPortFrom ? (primaryPlat?.is_vr ? 0.55 : 0.35) : 1.0;
    const crossGenMult = 1 + Math.max(0, platformIds.length - 1) * 0.25;
    const baseDevCost = rule.baseDevCost ?? 1500;
    const devCost = Math.round(baseDevCost * era.I_era * portMult * crossGenMult * mechObj.cost_mult * modeObj.cost_mult);

    if (state.finance.cash < devCost) {
      this.bus.emit('TOAST', {
        text: `Không đủ tiền mặt! Cần $${devCost.toLocaleString()} chi phí sản xuất dự án.`,
        kind: 'warn'
      });
      return false;
    }

    state.finance.cash -= devCost;
    const totalWeeks = Math.max(6, Math.round(rule.baseWeeks * portMult * crossGenMult * mechObj.time_mult * modeObj.time_mult * timeAnxietyMult));

    const countTrait = (id) => Math.min(2, state.staff.filter(s => (s.traits || []).includes(id)).length);
    const initSC = Number((countTrait('sound_wizard') * 0.25 + countTrait('narrative_architect') * 0.30).toFixed(2));
    const initTB = Number((countTrait('pixel_artisan') * 0.25 + countTrait('qa_perfectionist') * 0.25).toFixed(2));
    const initGP = Number((countTrait('trend_setter') * 0.25).toFixed(2));
    const initVRComfort = countTrait('opt_master') * 12;
    const bonusHype = countTrait('hype_builder') * 8 + countTrait('acoustic_maestro') * 5;

    state.activeProject = {
      id: `proj_${Date.now()}`,
      title: title.trim() || `Dự án #${state.releasedGames.length + 1}`,
      scale,
      theme,
      genre,
      mechanic: mechObj.name,
      mechanicId: mechObj.id,
      playMode: modeObj.id,
      platformIds,
      isPortFrom,
      devCost,
      totalWeeks,
      weeksElapsed: 0,
      delayCount: 0,
      isPolishMode: false,
      points: isPortFrom
        ? { code: Math.round(isPortFrom.points.code * 0.4), art: Math.round(isPortFrom.points.art * 0.5), design: isPortFrom.points.design, audio: isPortFrom.points.audio }
        : { code: 0, art: 0, design: 0, audio: 0 },
      bugs: 0,
      hype: Math.min(60, Math.round(Math.log10(1 + state.studio.fans) * 8) + bonusHype),
      pitchMods: { PW: 0, TB: initTB, SC: initSC, GP: initGP },
      audienceMult: modeObj.audience_mult,
      vrComfortDelta: initVRComfort,
      easterEgg: false,
      banGotyFromEra5: false,
      lockArtAward: false,
      extraWeeks: modeObj.extra_weeks || 0,
      triggeredMilestones: [],
      usedPitchIds: [],
      currentPitchCardId: null,
      startYear: state.clock.year
    };

    const anxNote = anx > 0 ? ` • Hoang mang ${Math.round(anx)}% làm kéo dài tiến độ!` : '';
    this.addNote(`Khởi tạo "${state.activeProject.title}" (${scale.toUpperCase()} • ${modeObj.name} • ${mechObj.name}, ${totalWeeks} tuần, phí SX -$${devCost.toLocaleString()}).${anxNote}`, anx >= 25 ? 'warn' : 'info');
    this.bus.emit('TOAST', {
      text: `Bắt đầu làm "${state.activeProject.title}" (${totalWeeks} tuần • Phí SX -$${devCost.toLocaleString()})!`,
      kind: 'good'
    });
    this.bus.emit('STATE_CHANGED', state);
    return true;
  }

  delayProject(extraWeeks = 4) {
    const state = this.store.getState();
    const proj = state.activeProject;
    if (!proj) return;

    proj.totalWeeks += extraWeeks;
    proj.delayCount = (proj.delayCount || 0) + 1;
    proj.isPolishMode = true;

    let hypeNote = '';
    if (proj.delayCount === 1 && proj.bugs >= 12) {
      proj.hype = Math.min(100, proj.hype + 3);
      hypeNote = ' Cộng đồng đánh giá cao việc trau chuốt (+3 Hype).';
    } else if (proj.delayCount >= 2) {
      proj.hype = Math.max(0, proj.hype - 8);
      hypeNote = ' Hoãn nhiều lần khiến fan sốt ruột (-8 Hype).';
    }

    state.meta.pausedByModal = false;
    this.addNote(`Hoãn "${proj.title}" +${extraWeeks} tuần để dọn Bug.${hypeNote}`, 'info');
    this.bus.emit('TOAST', {
      text: `Đã hoãn "${proj.title}" thêm ${extraWeeks} tuần (Chế độ Dọn Bug)!${hypeNote}`,
      kind: 'good'
    });
    this.bus.emit('STATE_CHANGED', state);
  }

  _getSkillOutput(emp, statVal) {
    const rankMult = RANK_OUTPUT_MULT[emp.rank] ?? 0.62;
    const statFactor = Math.pow(Math.max(8, statVal) / 60, 0.85);
    return statVal * 0.24 * rankMult * statFactor;
  }

  processProjectWeek(currentEra) {
    const state = this.store.getState();
    const proj = state.activeProject;
    if (!proj) return;

    if (!Array.isArray(proj.usedPitchIds)) proj.usedPitchIds = [];

    const primaryPlat = this.data.platformsMap.get(proj.platformIds[0]);
    const modeObj = this._resolvePlayMode(proj.playMode);

    // Ảnh hưởng trực tiếp từ chỉ số Hoang mang nội bộ (0 - 100%)
    const anx = state.studio.anxiety || 0;
    const kAnxiety = Math.max(0.55, 1 - anx * 0.0045); // Giảm tới 45% tốc độ lên điểm
    const bugAnxietyMult = 1 + anx * 0.008;            // Tăng tới +80% tỷ lệ sinh Bug

    let weeklyCode = 0;
    let optSum = 0;
    let engCount = 0;

    for (const emp of state.staff) {
      if (emp.training) continue;

      const traits = emp.traits || [];
      const has = (id) => traits.includes(id);

      const kMorale = 0.60 + 0.006 * emp.morale;
      const kStamina = emp.stamina >= 30 ? 1.0 : 0.55;
      const qualified = this._isStaffQualified(emp, primaryPlat);
      const staminaDrainMult = has('iron_stamina') ? 0.5 : 1.0;

      if (emp.department === 'engineering' && !qualified) continue;

      const qaFixMult = (has('bug_slayer') ? 1.35 : 1.0) * (has('qa_perfectionist') ? 1.20 : 1.0);
      const codeMult = has('algo_genius') ? 1.20 : 1.0;
      const artMult = (has('creative') ? 1.18 : 1.0) * (has('pixel_artisan') ? 1.22 : 1.0);
      const designMult = (has('creative') ? 1.18 : 1.0) * (has('trend_setter') ? 1.20 : 1.0) * (has('narrative_architect') ? 1.15 : 1.0);
      const audioMult = (has('sound_wizard') ? 1.25 : 1.0) * (has('acoustic_maestro') ? 1.22 : 1.0);

      if (proj.isPolishMode) {
        if (emp.department === 'qa') {
          const fixed = Math.max(1, Math.round((this._getSkillOutput(emp, emp.stats.qa) / 4.5) * kStamina * qaFixMult * kAnxiety));
          if (proj.bugs > 0) {
            proj.bugs = Math.max(0, proj.bugs - fixed);
            this.bus.emit('POINTS_GENERATED', { deskSlot: emp.deskSlot, type: 'bug_fix', amount: fixed });
          }
        } else if (emp.department === 'engineering') {
          const fixed = Math.max(1, Math.round((this._getSkillOutput(emp, emp.stats.opt) / 6) * kStamina * qaFixMult * kAnxiety));
          if (proj.bugs > 0) {
            proj.bugs = Math.max(0, proj.bugs - fixed);
            this.bus.emit('POINTS_GENERATED', { deskSlot: emp.deskSlot, type: 'bug_fix', amount: fixed });
          } else {
            const polishCode = Math.max(1, Math.round(this._getSkillOutput(emp, emp.stats.code) * 0.35 * kMorale * codeMult * kAnxiety));
            proj.points.code += polishCode;
            this.bus.emit('POINTS_GENERATED', { deskSlot: emp.deskSlot, type: 'code', amount: polishCode });
          }
        } else {
          const pillar = emp.department;
          const pMult = pillar === 'art' ? artMult : pillar === 'design' ? designMult : pillar === 'audio' ? audioMult : 1.0;
          const bonus = Math.max(1, Math.round(this._getSkillOutput(emp, emp.stats[pillar]) * 0.4 * kMorale * kStamina * pMult * kAnxiety));
          proj.points[pillar] += bonus;
          this.bus.emit('POINTS_GENERATED', { deskSlot: emp.deskSlot, type: pillar, amount: bonus });
        }
        emp.stamina = Math.max(15, emp.stamina - Math.max(1, Math.round(2 * staminaDrainMult)));
        continue;
      }

      const kTech = qualified ? 1.0 : 0.5;
      let pillar = null;
      let delta = 0;

      if (emp.department === 'engineering') {
        pillar = 'code';
        delta = this._getSkillOutput(emp, emp.stats.code) * kMorale * kStamina * kTech * codeMult * kAnxiety;
        weeklyCode += delta;
        optSum += emp.stats.opt;
        engCount++;
      } else if (emp.department === 'art') {
        pillar = 'art';
        delta = this._getSkillOutput(emp, emp.stats.art) * kMorale * kStamina * kTech * artMult * kAnxiety;
      } else if (emp.department === 'design') {
        pillar = 'design';
        delta = this._getSkillOutput(emp, emp.stats.design) * kMorale * kStamina * designMult * kAnxiety;
      } else if (emp.department === 'audio') {
        pillar = 'audio';
        delta = this._getSkillOutput(emp, emp.stats.audio) * kMorale * kStamina * audioMult * kAnxiety;
      } else if (emp.department === 'qa') {
        const fixed = Math.max(1, Math.round((this._getSkillOutput(emp, emp.stats.qa) / 6) * kStamina * qaFixMult * kAnxiety));
        if (proj.bugs > 0) {
          proj.bugs = Math.max(0, proj.bugs - fixed);
          this.bus.emit('POINTS_GENERATED', { deskSlot: emp.deskSlot, type: 'bug_fix', amount: fixed });
        }
        proj.hype = Math.min(100, proj.hype + (has('hype_builder') ? 2.5 : 1.2));
        continue;
      }

      if (pillar && delta > 0) {
        const val = Math.max(1, Math.round(delta));
        proj.points[pillar] += val;

        if (emp.stats.design > 24 && pillar !== 'design') {
          proj.points.design += Math.max(0, Math.round(this._getSkillOutput(emp, emp.stats.design) * 0.14 * kMorale * designMult * kAnxiety));
        }
        if (emp.stats.audio > 18 && pillar !== 'audio') {
          proj.points.audio += Math.max(0, Math.round(this._getSkillOutput(emp, emp.stats.audio) * 0.12 * kMorale * audioMult * kAnxiety));
        }
        emp.stamina = Math.max(10, emp.stamina - Math.max(1, Math.round(3 * staminaDrainMult)));
        this.bus.emit('POINTS_GENERATED', { deskSlot: emp.deskSlot, type: pillar, amount: val });
      }
    }

    if (!proj.isPolishMode) {
      const avgOpt = engCount > 0 ? optSum / engCount : 25;
      const cleanCoderBonus = state.staff.some(s => !s.training && (s.traits || []).includes('clean_coder')) ? 0.72 : 1.0;
      const optMasterBonus = (primaryPlat.dev_difficulty >= 1.3 && state.staff.some(s => !s.training && (s.traits || []).includes('opt_master'))) ? 0.80 : 1.0;
      const newBugs = Math.max(0, Math.round((weeklyCode / 12) * (1.35 - avgOpt / 120) * primaryPlat.dev_difficulty * cleanCoderBonus * optMasterBonus * (modeObj.bug_mult || 1.0) * bugAnxietyMult));
      proj.bugs += newBugs;
    }

    const creativeBonusChance = state.staff.some(s => !s.training && (s.traits || []).includes('creative')) ? 0.10 : 0;
    if (Math.random() < 0.35 + creativeBonusChance) {
      const working = state.staff.filter(s => !s.training);
      if (working.length) {
        const chosen = working[Math.floor(Math.random() * working.length)];
        const hasCreativeChosen = (chosen.traits || []).includes('creative');
        const roll = Math.random();
        // Khi Hoang mang >= 30%, tăng tỷ lệ xuất hiện cảnh báo khủng hoảng đỏ
        const crisisThreshold = anx >= 30 ? 0.72 : 0.85;
        const kind = roll >= crisisThreshold
          ? 'red_crisis'
          : hasCreativeChosen && roll < 0.65
            ? (roll < 0.35 ? 'idea_yellow' : 'art_pink')
            : roll < 0.35 ? 'idea_yellow' : roll < 0.65 ? 'tech_blue' : 'art_pink';
        this.bus.emit('IDEA_BUBBLE_SPAWNED', { id: `bub_${Date.now()}_${Math.random()}`, deskSlot: chosen.deskSlot, kind, eraT: currentEra.T_era });
      }
    }

    proj.weeksElapsed++;
    const pct = Math.min(100, Math.floor((proj.weeksElapsed / proj.totalWeeks) * 100));

    if (!proj.isPortFrom && !proj.isPolishMode) {
      for (const m of [20, 50, 80]) {
        if (pct >= m && !proj.triggeredMilestones.includes(m)) {
          proj.triggeredMilestones.push(m);
          const card = this._pickPitchCard(proj, m, state.clock.eraIndex, primaryPlat.category);
          if (card) {
            proj.currentPitchCardId = card.id;
            const pitcher = this._pickPitcherStaff(card.department);
            state.meta.pausedByModal = true;
            this.bus.emit('PITCH_TRIGGERED', { card, project: proj, pitcher });
            break;
          }
        }
      }
    }

    if (proj.weeksElapsed >= proj.totalWeeks) {
      state.meta.pausedByModal = true;
      this.bus.emit('PROJECT_READY_TO_RELEASE', proj);
    }
  }

  handleBubbleClicked(bubble) {
    const state = this.store.getState();
    const proj = state.activeProject;
    if (!proj) return;
    const bonus = Math.max(3, Math.round(0.015 * bubble.eraT));

    if (bubble.kind === 'idea_yellow') {
      proj.points.design += bonus;
      this.addNote(`Bắt bong bóng Ý tưởng: +${bonus} điểm Design.`, 'good');
      this.bus.emit('TOAST', { text: `Ý tưởng sáng tạo! +${bonus} điểm Design.`, kind: 'good' });
    } else if (bubble.kind === 'tech_blue') {
      const fixed = Math.min(proj.bugs, 4);
      proj.bugs -= fixed;
      const codeBonus = Math.round(bonus * 0.7);
      proj.points.code += codeBonus;
      this.addNote(`Bắt bong bóng Kỹ thuật: xóa ${fixed} Bug & +${codeBonus} Code.`, 'good');
      this.bus.emit('TOAST', { text: `Cảm hứng kỹ thuật! Xóa ${fixed} Bug & +${codeBonus} Code.`, kind: 'good' });
    } else if (bubble.kind === 'art_pink') {
      const audBonus = Math.round(bonus * 0.5);
      proj.points.art += bonus;
      proj.points.audio += audBonus;
      this.addNote(`Bắt bong bóng Mỹ thuật: +${bonus} Art & +${audBonus} Audio.`, 'good');
      this.bus.emit('TOAST', { text: `Thăng hoa mỹ thuật! +${bonus} Art.`, kind: 'good' });
    } else if (bubble.kind === 'red_crisis') {
      this.addNote(`Xử lý kịp cảnh báo khủng hoảng đỏ, tránh phát sinh Bug.`, 'good');
      this.bus.emit('TOAST', { text: `Đã xử lý kịp sự cố khủng hoảng cho nhân viên!`, kind: 'good' });
    }
  }

  handleBubbleExpired(bubble) {
    const proj = this.store.getState().activeProject;
    if (!proj) return;
    if (bubble.kind === 'red_crisis') {
      proj.bugs += 8;
      this.addNote(`Bỏ lỡ cảnh báo đỏ! Dự án phát sinh +8 Bug.`, 'warn');
      this.bus.emit('TOAST', { text: `Bỏ lỡ cảnh báo đỏ! Dự án phát sinh +8 Bug.`, kind: 'warn' });
    } else {
      const label = bubble.kind === 'idea_yellow' ? 'Ý tưởng' : bubble.kind === 'tech_blue' ? 'Kỹ thuật' : 'Mỹ thuật';
      this.addNote(`Bỏ lỡ bong bóng ${label} (hết thời gian).`, 'warn');
    }
  }

  applyPitchChoice(choice, eraIndex) {
    const state = this.store.getState();
    const proj = state.activeProject;
    if (!proj) return;

    if (!Array.isArray(proj.usedPitchIds)) proj.usedPitchIds = [];
    if (proj.currentPitchCardId && !proj.usedPitchIds.includes(proj.currentPitchCardId)) {
      proj.usedPitchIds.push(proj.currentPitchCardId);
    }
    proj.currentPitchCardId = null;

    if (choice.timeMod) {
      proj.totalWeeks = Math.max(proj.weeksElapsed + 1, Math.round(proj.totalWeeks * (1 + choice.timeMod)));
    }
    proj.bugs = Math.max(0, proj.bugs + (choice.bugDelta || 0));
    proj.hype = Math.max(0, Math.min(100, proj.hype + (choice.hypeDelta || 0)));
    proj.audienceMult *= (choice.audienceMult || 1.0);
    proj.vrComfortDelta += (choice.vrComfortDelta || 0);
    if (choice.easterEgg) proj.easterEgg = true;
    if (choice.banGotyFromEra5 && eraIndex >= 4) proj.banGotyFromEra5 = true;
    if (choice.lockArtAward) proj.lockArtAward = true;
    if (choice.extraWeeks) proj.extraWeeks += choice.extraWeeks;

    const mods = choice.eraMods[eraIndex] || {};
    for (const k of ['PW', 'TB', 'SC', 'GP']) {
      if (mods[k]) proj.pitchMods[k] += mods[k];
    }

    for (const s of state.staff) {
      s.morale = Math.max(10, Math.min(100, s.morale + (choice.morale || 0)));
    }

    const parts = [];
    if (choice.timeMod) parts.push(`Lịch: ${choice.timeMod > 0 ? '+' : ''}${Math.round(choice.timeMod * 100)}%`);
    if (choice.bugDelta) parts.push(`Bug: ${choice.bugDelta > 0 ? '+' : ''}${choice.bugDelta}`);
    if (choice.hypeDelta) parts.push(`Hype: ${choice.hypeDelta > 0 ? '+' : ''}${choice.hypeDelta}`);
    if (choice.morale) parts.push(`Morale: ${choice.morale > 0 ? '+' : ''}${choice.morale}`);
    this.addNote(`Quyết định "${choice.label}"${parts.length ? ` (${parts.join(', ')})` : ''}.`, 'info');

    state.meta.pausedByModal = false;
    this.bus.emit('STATE_CHANGED', state);
  }

  _isStaffQualified(emp, plat) {
    if (emp.department === 'engineering') {
      return emp.certifiedTechs.includes(plat.req_code_tech) &&
        (!plat.req_vr_tech || emp.certifiedTechs.includes(plat.req_vr_tech));
    }
    if (emp.department === 'art') {
      return emp.certifiedTechs.includes(plat.req_gfx_tech);
    }
    return true;
  }

  _pickPitcherStaff(dept) {
    const staff = this.store.getState().staff;
    const sameDept = staff.filter(s => s.department === dept && !s.training);
    if (sameDept.length) return sameDept[Math.floor(Math.random() * sameDept.length)];
    const active = staff.filter(s => !s.training);
    return active[0] || staff[0] || null;
  }

  _pickPitchCard(proj, milestone, eraIndex, platCategory) {
    const used = new Set(proj.usedPitchIds || []);

    let candidates = this.data.pitchCards.filter(c =>
      c.milestone === milestone &&
      eraIndex >= c.minEra &&
      eraIndex <= c.maxEra &&
      c.categories.includes(platCategory) &&
      !used.has(c.id)
    );

    if (!candidates.length) {
      candidates = this.data.pitchCards.filter(c =>
        eraIndex >= c.minEra &&
        eraIndex <= c.maxEra &&
        c.categories.includes(platCategory) &&
        !used.has(c.id)
      );
    }

    if (!candidates.length) return null;
    return candidates[Math.floor(Math.random() * candidates.length)];
  }
}