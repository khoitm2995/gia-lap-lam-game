// src/engine/ProjectEngine.js (v3.2 — Cân bằng cộng dồn clean_coder 2 người + fast_learner +8% năng suất + 150 dòng Ghi chú)
export const HEADCOUNT_RULES = {
  indie: { eng: 1, art: 1, scaleFactor: 1.0, baseWeeks: 14, baseDevCost: 1500, order: 1, maxFloors: 3, maxMarketing: 2 },
  aa:    { eng: 3, art: 2, scaleFactor: 2.6, baseWeeks: 22, baseDevCost: 18000, order: 2, maxFloors: 4, maxMarketing: 3 },
  aaa:   { eng: 6, art: 5, scaleFactor: 6.0, baseWeeks: 36, baseDevCost: 145000, order: 3, maxFloors: 5, maxMarketing: 4 }
};

const RANK_OUTPUT_MULT = {
  F: 0.22,
  E: 0.34,
  D: 0.52,
  C: 0.76,
  B: 1.05,
  A: 1.38,
  S: 1.75
};

const RANK_AP_RATE = {
  F: 1.5,
  E: 2.2,
  D: 3.0,
  C: 4.0,
  B: 5.5,
  A: 7.0,
  S: 9.0
};

const RANK_SCORE = { F: 1, E: 2, D: 3, C: 4, B: 5, A: 6, S: 7 };
export const BRAINSTORM_FLOOR_MULTS = [1.0, 1.25, 1.55, 1.90, 2.25];

const BOARD_SIZE = 9;
const BOARD_CENTER = 4;
const WALL_COUNT = 12;
const DIRS_8 = [
  [-1, -1], [-1, 0], [-1, 1],
  [ 0, -1],          [ 0, 1],
  [ 1, -1], [ 1, 0], [ 1, 1]
];

const PILLAR_TO_DEPT = {
  code: 'engineering',
  art: 'art',
  design: 'design',
  audio: 'audio',
  qa: 'qa'
};
const PILLAR_NAMES_VI = {
  code: 'Lập trình',
  art: 'Đồ họa',
  design: 'Thiết kế',
  audio: 'Âm thanh',
  qa: 'Kiểm thử'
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
    if (state.logs.length > 150) state.logs.length = 150;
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

  _getSpecialtyCertMult(emp) {
    let bonus = 0;
    for (const tid of (emp.certifiedTechs || [])) {
      const node = this.data.techMap.get(tid);
      if (node && node.department === emp.department && node.outputBonus) {
        bonus += node.outputBonus;
      }
    }
    return 1 + bonus;
  }

  // Cộng dồn Code Sạch tối đa 2 người: 1 người giảm 22% (0.78), 2 người giảm tổng 35% (0.65)
  _getCleanCoderMult(activeStaff) {
    const count = Math.min(2, activeStaff.filter(s => (s.traits || []).includes('clean_coder')).length);
    if (count >= 2) return 0.65;
    if (count === 1) return 0.78;
    return 1.0;
  }

  getReleasedPlatformsForGame(gameObj) {
    if (!gameObj) return new Set();
    const state = this.store.getState();
    const rootId = gameObj.rootGameId || gameObj.id;
    const used = new Set();
    for (const g of state.releasedGames) {
      if ((g.rootGameId || g.id) === rootId) {
        for (const pid of (g.platformIds || [])) used.add(pid);
      }
    }
    return used;
  }

  getEligibleSequelBases() {
    const state = this.store.getState();
    const byFranchise = new Map();

    for (const g of state.releasedGames) {
      if (g.isPortFrom) continue;
      const fid = g.franchiseId || g.id;
      const existing = byFranchise.get(fid);
      const curNum = g.sequelNumber || 1;
      if (!existing || curNum > (existing.sequelNumber || 1)) {
        byFranchise.set(fid, g);
      }
    }

    return [...byFranchise.values()]
      .filter(g => (g.reviews?.meta || 0) >= 7.5)
      .sort((a, b) => b.year - a.year || (b.reviews?.meta || 0) - (a.reviews?.meta || 0));
  }

  getSequelPreview(prevGame) {
    if (!prevGame) return null;
    const state = this.store.getState();
    const yearGap = state.clock.year - (prevGame.year || state.clock.year);
    const prevMeta = prevGame.reviews?.meta || 7.5;
    const nextNum = (prevGame.sequelNumber || 1) + 1;

    const cleanBase = (prevGame.title || 'Game').replace(/\s+\d+$/, '').trim();
    const suggestedTitle = `${cleanBase} ${nextNum}`;

    const isMilking = yearGap < 2;
    const isAnticipated = yearGap >= 3;

    let hypeBonus = Math.round((prevMeta - 6.0) * 8);
    if (isMilking) hypeBonus -= 15;
    if (isAnticipated) hypeBonus += 8;

    let audienceMult = Number((1.12 + Math.max(0, prevMeta - 7.5) * 0.08).toFixed(2));
    if (isMilking) audienceMult = Number((audienceMult * 0.75).toFixed(2));

    const designCarryover = Math.round((prevGame.points?.design || 0) * 0.10);

    return {
      franchiseId: prevGame.franchiseId || prevGame.id,
      nextNum,
      suggestedTitle,
      yearGap,
      prevMeta,
      isMilking,
      isAnticipated,
      hypeBonus,
      audienceMult,
      designCarryover
    };
  }

  runMarketingCampaign(campaignId) {
    const state = this.store.getState();
    const proj = state.activeProject;
    if (!proj) return { ok: false, msg: 'Không có dự án nào đang phát triển.' };

    const camp = this.data.marketingMap?.get(campaignId);
    if (!camp) return { ok: false, msg: 'Không tìm thấy gói Marketing này.' };

    const era = this.data.erasConfig.eras[state.clock.eraIndex];
    const rule = HEADCOUNT_RULES[proj.scale] || HEADCOUNT_RULES.indie;
    const maxMkt = rule.maxMarketing || 2;

    if (!Array.isArray(proj.usedMarketingIds)) proj.usedMarketingIds = [];
    if (proj.usedMarketingIds.includes(campaignId)) {
      return { ok: false, msg: 'Chiến dịch này đã được triển khai cho dự án hiện tại.' };
    }
    if (proj.usedMarketingIds.length >= maxMkt) {
      return { ok: false, msg: `Dự án quy mô ${proj.scale.toUpperCase()} chỉ chạy tối đa ${maxMkt} chiến dịch Marketing.` };
    }
    if (state.clock.year < camp.unlock_year) {
      return { ok: false, msg: `Chiến dịch này chỉ mở từ năm ${camp.unlock_year}.` };
    }

    const pct = Math.min(100, Math.round((proj.weeksElapsed / Math.max(1, proj.totalWeeks)) * 100));
    if (pct < (camp.minProgressPct || 0)) {
      return { ok: false, msg: `Cần tiến độ dự án đạt tối thiểu ${camp.minProgressPct}% (Hiện tại: ${pct}%).` };
    }

    const cost = Math.round(camp.baseCost * era.I_era);
    if (state.finance.cash < cost) {
      return { ok: false, msg: `Không đủ tiền mặt! Cần $${cost.toLocaleString()}.` };
    }

    state.finance.cash -= cost;
    proj.usedMarketingIds.push(campaignId);
    proj.marketingSpend = (proj.marketingSpend || 0) + cost;

    const hasHypeBuilder = state.staff.some(s => !s.training && (s.traits || []).includes('hype_builder'));
    let hypeGain = camp.hypeGain;
    let extraNote = '';

    if (campaignId === 'mkt_influencer' && hasHypeBuilder) {
      hypeGain += 10;
      extraNote = ' (+10 nhờ Chuyên Gia Truyền Thông)';
    }

    if (camp.bugRiskThreshold && proj.bugs > camp.bugRiskThreshold) {
      hypeGain = Math.max(5, hypeGain - 18);
      extraNote = ` (⚠ Bị chê giật lag do còn ${proj.bugs} Lỗi!)`;
    }

    proj.hype = Math.min(100, Math.round(proj.hype + hypeGain));
    proj.audienceMult = Number(((proj.audienceMult || 1.0) * (1 + camp.audienceBonus)).toFixed(3));

    const msg = `📣 Chạy "${camp.name}" (-$${cost.toLocaleString()}): +${hypeGain} Thu hút, +${Math.round(camp.audienceBonus * 100)}% tệp mua${extraNote}.`;
    this.addNote(`Marketing "${proj.title}": ${msg}`, extraNote.includes('⚠') ? 'warn' : 'good');
    this.bus.emit('TOAST', { text: msg, kind: extraNote.includes('⚠') ? 'warn' : 'good' });
    this.bus.emit('STATE_CHANGED', state);
    return { ok: true, msg };
  }

  getUnlockedScales() {
    const state = this.store.getState();
    const era = this.data.erasConfig.eras[state.clock.eraIndex] || this.data.erasConfig.eras[0];
    const unlocked = new Set(era.unlocked_scales || ['indie']);
    const officeLevel = state.studio.officeLevel || 1;
    if (officeLevel >= 2) unlocked.add('aa');
    if (officeLevel >= 3) unlocked.add('aaa');
    return ['indie', 'aa', 'aaa'].filter(s => unlocked.has(s));
  }

  validateProjectStart(scale, platformIds, mechanicId = null, playModeId = 'offline', genreId = null, isPortFrom = null, title = '') {
    const state = this.store.getState();
    const year = state.clock.year;
    const rule = HEADCOUNT_RULES[scale] || HEADCOUNT_RULES.indie;
    const activeStaff = state.staff.filter(s => !s.training);
    const errors = [];

    if (!isPortFrom && !this.getUnlockedScales().includes(scale)) {
      const reqOffice = scale === 'aaa' ? 'Văn phòng Cấp 3 (30 người) hoặc GĐ 3' : 'Văn phòng Cấp 2 (15 người) hoặc GĐ 2';
      errors.push(`Quy mô ${scale.toUpperCase()} chưa mở khóa! Hãy nâng cấp ${reqOffice}.`);
    }

    if (state.activeContracts && state.activeContracts.length > 0) {
      errors.push('Đang thực hiện Hợp đồng Gia công! Hãy hoàn thành hợp đồng trước khi làm game mới.');
    }

    if (!platformIds.length) errors.push('Phải chọn ít nhất 1 hệ máy.');

    if (isPortFrom) {
      const existingPlats = this.getReleasedPlatformsForGame(isPortFrom);
      for (const pid of platformIds) {
        if (existingPlats.has(pid)) {
          const pName = this.data.platformsMap.get(pid)?.name || pid;
          errors.push(`"${isPortFrom.title}" đã phát hành trên ${pName}, không thể tạo lại trên hệ máy này!`);
        }
      }
    } else if (title && title.trim()) {
      const cleanTitle = title.trim().toLowerCase();
      for (const pid of platformIds) {
        const dup = state.releasedGames.some(g =>
          (g.title || '').trim().toLowerCase() === cleanTitle &&
          (g.platformIds || []).includes(pid)
        );
        if (dup) {
          const pName = this.data.platformsMap.get(pid)?.name || pid;
          errors.push(`Game "${title.trim()}" đã tồn tại trên ${pName}! Hãy đổi tên khác hoặc chọn hệ máy khác.`);
        }
      }
    }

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
        errors.push(`Chưa mua Bộ phát triển của ${plat.name}.`);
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

  calcProjectCostAndWeeks({ scale, platformIds = [], mechanicId = null, mechanic = null, playMode = 'offline', isPortFrom = null }) {
    const state = this.store.getState();
    const rule = HEADCOUNT_RULES[scale] || HEADCOUNT_RULES.indie;
    const era = this.data.erasConfig.eras[state.clock.eraIndex];
    const mechObj = this._resolveMechanic(mechanicId || mechanic);
    const modeObj = this._resolvePlayMode(playMode);
    const anx = state.studio.anxiety || 0;
    const timeAnxietyMult = 1 + anx * 0.003;

    const validPids = Array.isArray(platformIds) ? platformIds : [];
    const extraPlats = Math.max(0, validPids.length - 1);
    const hasVR = validPids.some(pid => !!this.data.platformsMap.get(pid)?.is_vr);
    const isPort = !!isPortFrom;
    const baseDevCost = rule.baseDevCost ?? 1500;

    if (isPort) {
      const portMult = hasVR ? 0.55 : 0.35;
      const portMultiCostMult = 1 + extraPlats * 0.45;
      const extraWeeksPerPlat = scale === 'aaa' ? 4 : (scale === 'aa' ? 3 : 2);
      const cost = Math.round(baseDevCost * era.I_era * portMult * portMultiCostMult * mechObj.cost_mult * modeObj.cost_mult);
      const basePortWeeks = Math.max(6, Math.round(rule.baseWeeks * portMult * mechObj.time_mult * modeObj.time_mult * timeAnxietyMult));
      const weeks = basePortWeeks + extraPlats * extraWeeksPerPlat;
      return { cost, weeks, mech: mechObj, mode: modeObj, hasVR, extraPlats, extraWeeksPerPlat };
    }

    const crossGenMult = 1 + extraPlats * 0.25;
    const cost = Math.round(baseDevCost * era.I_era * crossGenMult * mechObj.cost_mult * modeObj.cost_mult);
    const weeks = Math.max(6, Math.round(rule.baseWeeks * crossGenMult * mechObj.time_mult * modeObj.time_mult * timeAnxietyMult));
    return { cost, weeks, mech: mechObj, mode: modeObj, hasVR, extraPlats, extraWeeksPerPlat: 0 };
  }

  startProject({ title, scale, theme, genre, mechanic, mechanicId = null, playMode = 'offline', platformIds, isPortFrom = null, sequelOf = null }) {
    const state = this.store.getState();
    if (state.activeContracts && state.activeContracts.length > 0) {
      this.bus.emit('TOAST', {
        text: 'Đang làm Hợp đồng Gia công! Hãy hoàn thành hợp đồng trước khi làm game mới.',
        kind: 'warn'
      });
      return false;
    }

    const rule = HEADCOUNT_RULES[scale] || HEADCOUNT_RULES.indie;
    const anx = state.studio.anxiety || 0;
    const { cost: devCost, weeks: totalWeeks, mech: mechObj, mode: modeObj } = this.calcProjectCostAndWeeks({
      scale,
      platformIds,
      mechanicId,
      mechanic,
      playMode,
      isPortFrom
    });

    if (state.finance.cash < devCost) {
      this.bus.emit('TOAST', {
        text: `Không đủ tiền mặt! Cần $${devCost.toLocaleString()} chi phí sản xuất dự án.`,
        kind: 'warn'
      });
      return false;
    }

    state.finance.cash -= devCost;

    const countTrait = (id) => Math.min(2, state.staff.filter(s => (s.traits || []).includes(id)).length);
    const initSC = Number((countTrait('sound_wizard') * 0.25 + countTrait('narrative_architect') * 0.30).toFixed(2));
    const initTB = Number((countTrait('pixel_artisan') * 0.25 + countTrait('qa_perfectionist') * 0.25).toFixed(2));
    const initGP = Number((countTrait('trend_setter') * 0.25).toFixed(2));
    const initVRComfort = countTrait('opt_master') * 12;
    const bonusHype = countTrait('hype_builder') * 8 + countTrait('acoustic_maestro') * 5;

    const seqInfo = sequelOf ? this.getSequelPreview(sequelOf) : null;
    let isUpgradedSequel = false;
    if (sequelOf) {
      const prevRule = HEADCOUNT_RULES[sequelOf.scale] || HEADCOUNT_RULES.indie;
      const upgradedScale = rule.order > prevRule.order;
      const upgradedMech = mechObj.name !== sequelOf.mechanic;
      const prevMaxYear = Math.max(...(sequelOf.platformIds || []).map(pid => this.data.platformsMap.get(pid)?.release_year || 1977));
      const curMaxYear = Math.max(...platformIds.map(pid => this.data.platformsMap.get(pid)?.release_year || 1977));
      const upgradedPlat = curMaxYear > prevMaxYear;
      isUpgradedSequel = upgradedScale || upgradedMech || upgradedPlat;
    }

    const baseHype = Math.min(60, Math.round(Math.log10(1 + state.studio.fans) * 8) + bonusHype);
    const startHype = Math.max(0, Math.min(85, baseHype + (seqInfo ? seqInfo.hypeBonus : 0)));
    const startAudienceMult = Number(((modeObj.audience_mult || 1.0) * (seqInfo ? seqInfo.audienceMult : 1.0)).toFixed(3));

    const initPoints = isPortFrom
      ? { code: Math.round(isPortFrom.points.code * 0.4), art: Math.round(isPortFrom.points.art * 0.5), design: isPortFrom.points.design, audio: isPortFrom.points.audio }
      : { code: 0, art: 0, design: seqInfo ? seqInfo.designCarryover : 0, audio: 0 };

    state.activeProject = {
      id: `proj_${Date.now()}`,
      title: title.trim() || `Dự án #${state.releasedGames.length + 1}`,
      scale,
      theme: sequelOf ? sequelOf.theme : theme,
      genre: sequelOf ? sequelOf.genre : genre,
      mechanic: mechObj.name,
      mechanicId: mechObj.id,
      playMode: modeObj.id,
      platformIds,
      isPortFrom,
      rootGameId: isPortFrom ? (isPortFrom.rootGameId || isPortFrom.id) : null,
      isSequel: !!sequelOf,
      franchiseId: sequelOf ? seqInfo.franchiseId : null,
      sequelNumber: sequelOf ? seqInfo.nextNum : 1,
      sequelOfId: sequelOf ? sequelOf.id : null,
      sequelYearGap: seqInfo ? seqInfo.yearGap : 0,
      isMilking: seqInfo ? seqInfo.isMilking : false,
      isAnticipatedSequel: seqInfo ? seqInfo.isAnticipated : false,
      isUpgradedSequel,
      usedMarketingIds: [],
      marketingSpend: 0,
      devCost,
      totalWeeks,
      weeksElapsed: 0,
      delayCount: 0,
      isPolishMode: false,
      points: initPoints,
      bugs: 0,
      bugAccumulator: 0,
      hype: startHype,
      pitchMods: { PW: 0, TB: initTB, SC: initSC, GP: initGP },
      audienceMult: startAudienceMult,
      vrComfortDelta: initVRComfort,
      easterEgg: false,
      banGotyFromEra5: false,
      lockArtAward: false,
      extraWeeks: modeObj.extra_weeks || 0,
      triggeredMilestones: [],
      usedPitchIds: [],
      usedPitchDepts: [],
      currentPitchCardId: null,
      currentPitchDept: null,
      startYear: state.clock.year,
      brainstorm: {
        ap: 0,
        maxAp: 100,
        floor: 1,
        maxFloors: rule.maxFloors || 3,
        totalDug: 0,
        streakPillar: null,
        streakCount: 0,
        activeStreaks: {},
        grid: null
      }
    };

    this.ensureBrainstormBoard();

    const seqTag = sequelOf
      ? ` • Phần ${seqInfo.nextNum}${seqInfo.isMilking ? ' (⚠ Cảnh báo Vắt sữa!)' : ''}`
      : '';
    const anxNote = anx > 0 ? ` • Hoang mang ${Math.round(anx)}% làm kéo dài tiến độ!` : '';
    this.addNote(`Khởi tạo "${state.activeProject.title}" (${scale.toUpperCase()} • ${modeObj.name} • ${mechObj.name}${seqTag}, ${totalWeeks} tuần, phí SX -$${devCost.toLocaleString()}).${anxNote}`, (anx >= 25 || seqInfo?.isMilking) ? 'warn' : 'info');
    this.bus.emit('TOAST', {
      text: `Bắt đầu làm "${state.activeProject.title}"${seqTag} (${totalWeeks} tuần • Phí SX -$${devCost.toLocaleString()})!`,
      kind: seqInfo?.isMilking ? 'warn' : 'good'
    });
    this.bus.emit('STATE_CHANGED', state);
    return true;
  }

  // ================= HỆ THỐNG ĐÀO NÃO 9x9 (v3.2) =================

  getBrainstormContext() {
    const state = this.store.getState();
    const era = this.data.erasConfig.eras[state.clock.eraIndex];
    const active = state.staff.filter(s => !s.training);
    const anx = state.studio.anxiety || 0;

    const deptInfo = {};
    for (const pillar of ['code', 'art', 'design', 'audio', 'qa']) {
      const dept = PILLAR_TO_DEPT[pillar];
      const members = active.filter(s => s.department === dept);
      const count = members.length;
      const avgStat = count > 0
        ? members.reduce((sum, m) => sum + (m.stats[pillar] || 20), 0) / count
        : 20;
      const avgRankScore = count > 0
        ? members.reduce((sum, m) => sum + (RANK_SCORE[m.rank] || 2), 0) / count
        : 1;
      deptInfo[pillar] = { dept, count, avgStat, avgRankScore, members };
    }

    const hasTrait = (id) => active.some(s => (s.traits || []).includes(id));

    let rawAp = 0;
    for (const s of active) {
      const base = RANK_AP_RATE[s.rank] || 2.2;
      const staminaBonus = (s.traits || []).includes('iron_stamina') ? 1.2 : 1.0;
      rawAp += base * staminaBonus;
    }

    const officeApMult = this.data.officeLevels[state.studio.officeLevel - 1]?.buffs?.apRateMult || 1.0;
    const dampedAp = rawAp <= 8 ? rawAp : 8 + Math.sqrt(rawAp - 8) * 1.15;
    const weeklyAp = Math.max(1, Math.round(dampedAp * officeApMult * Math.max(0.65, 1 - anx * 0.0035)));

    const rawWeights = {};
    let weightSum = 0;
    for (const pillar of ['code', 'art', 'design', 'audio', 'qa']) {
      const c = deptInfo[pillar].count;
      rawWeights[pillar] = c === 0 ? 0.08 : (0.18 + Math.min(0.32, Math.sqrt(c) * 0.14));
      weightSum += rawWeights[pillar];
    }
    const weights = {};
    for (const pillar of ['code', 'art', 'design', 'audio', 'qa']) {
      weights[pillar] = Math.min(0.45, rawWeights[pillar] / weightSum);
    }

    return {
      era,
      active,
      anx,
      deptInfo,
      weeklyAp,
      weights,
      kAnxiety: Math.max(0.55, 1 - anx * 0.0045),
      hasCreative: hasTrait('creative'),
      hasBugSlayer: hasTrait('bug_slayer'),
      cleanCoderMult: this._getCleanCoderMult(active),
      hasHypeBuilder: hasTrait('hype_builder'),
      blockerCost: hasTrait('bug_slayer') ? 10 : 20
    };
  }

  ensureBrainstormBoard() {
    const state = this.store.getState();
    const proj = state.activeProject;
    if (!proj) return null;

    const rule = HEADCOUNT_RULES[proj.scale] || HEADCOUNT_RULES.indie;
    const targetMaxFloors = rule.maxFloors || 3;
    if (!proj.brainstorm) {
      proj.brainstorm = {
        ap: 0,
        maxAp: 100,
        floor: 1,
        maxFloors: targetMaxFloors,
        totalDug: 0,
        streakPillar: null,
        streakCount: 0,
        activeStreaks: {},
        grid: null
      };
    } else {
      if ((proj.brainstorm.maxFloors || 2) < targetMaxFloors) {
        proj.brainstorm.maxFloors = targetMaxFloors;
      }
      if (typeof proj.brainstorm.streakCount !== 'number') {
        proj.brainstorm.streakPillar = null;
        proj.brainstorm.streakCount = 0;
      }
      if (!proj.brainstorm.activeStreaks || typeof proj.brainstorm.activeStreaks !== 'object') {
        proj.brainstorm.activeStreaks = (proj.brainstorm.streakPillar && proj.brainstorm.streakCount >= 1)
          ? { [proj.brainstorm.streakPillar]: proj.brainstorm.streakCount }
          : {};
      }
    }
    if (!Array.isArray(proj.brainstorm.grid) || proj.brainstorm.grid.length !== BOARD_SIZE) {
      proj.brainstorm.grid = this._generateFragmentBoard(proj.brainstorm.floor, proj.brainstorm.maxFloors);
    }
    return proj.brainstorm;
  }

  _syncLegacyStreak(bs) {
    const entries = Object.entries(bs.activeStreaks || {}).filter(([, cnt]) => cnt >= 1);
    if (!entries.length) {
      bs.streakPillar = null;
      bs.streakCount = 0;
      return;
    }
    entries.sort((a, b) => b[1] - a[1]);
    bs.streakPillar = entries[0][0];
    bs.streakCount = entries[0][1];
  }

  _getStreakBonus(count) {
    if (count >= 3) {
      return { mult: 1.30, tag: ` 🔥 Chuỗi x${count} (+30%)` };
    }
    if (count === 2) {
      return { mult: 1.15, tag: ' 🔥 Chuỗi x2 (+15%)' };
    }
    return { mult: 1.0, tag: '' };
  }

  _pickWeightedPillar(weights, onlyActiveDeptInfo = null) {
    const keys = ['code', 'art', 'design', 'audio', 'qa'].filter(k => !onlyActiveDeptInfo || onlyActiveDeptInfo[k].count > 0);
    if (!keys.length) return 'code';
    const total = keys.reduce((s, k) => s + (weights[k] || 0.1), 0);
    let r = Math.random() * total;
    for (const k of keys) {
      r -= (weights[k] || 0.1);
      if (r <= 0) return k;
    }
    return keys[0];
  }

  _areAllOpenCellsConnected(wallSet) {
    const visited = new Set([`${BOARD_CENTER},${BOARD_CENTER}`]);
    const queue = [[BOARD_CENTER, BOARD_CENTER]];
    let idx = 0;

    while (idx < queue.length) {
      const [r, c] = queue[idx++];
      for (const [dr, dc] of DIRS_8) {
        const nr = r + dr;
        const nc = c + dc;
        if (nr < 0 || nr >= BOARD_SIZE || nc < 0 || nc >= BOARD_SIZE) continue;
        const key = `${nr},${nc}`;
        if (wallSet.has(key) || visited.has(key)) continue;
        visited.add(key);
        queue.push([nr, nc]);
      }
    }

    const expectedOpen = BOARD_SIZE * BOARD_SIZE - wallSet.size;
    return visited.size === expectedOpen;
  }

  _generateFragmentBoard(floor = 1, maxFloors = 3) {
    const ctx = this.getBrainstormContext();
    const grid = [];

    let portalPos = null;
    if (floor < maxFloors) {
      const edgeCells = [];
      for (let r = 0; r < BOARD_SIZE; r++) {
        for (let c = 0; c < BOARD_SIZE; c++) {
          const dist8 = Math.max(Math.abs(r - BOARD_CENTER), Math.abs(c - BOARD_CENTER));
          if (dist8 >= 3) edgeCells.push([r, c]);
        }
      }
      portalPos = edgeCells[Math.floor(Math.random() * edgeCells.length)];
    }

    const candidates = [];
    for (let r = 0; r < BOARD_SIZE; r++) {
      for (let c = 0; c < BOARD_SIZE; c++) {
        const dist8 = Math.max(Math.abs(r - BOARD_CENTER), Math.abs(c - BOARD_CENTER));
        if (dist8 <= 1) continue;
        if (portalPos && portalPos[0] === r && portalPos[1] === c) continue;
        candidates.push([r, c]);
      }
    }
    for (let i = candidates.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [candidates[i], candidates[j]] = [candidates[j], candidates[i]];
    }

    const wallSet = new Set();
    for (const [r, c] of candidates) {
      if (wallSet.size >= WALL_COUNT) break;
      const key = `${r},${c}`;
      wallSet.add(key);
      if (!this._areAllOpenCellsConnected(wallSet)) {
        wallSet.delete(key);
      }
    }

    const avgTeamRank = ctx.active.length
      ? ctx.active.reduce((s, e) => s + (RANK_SCORE[e.rank] || 2), 0) / ctx.active.length
      : 2;

    const blockerChance = Math.min(0.28, (0.04 + ctx.anx * 0.0024) * ctx.cleanCoderMult);
    const goldChance = Math.min(0.18, 0.035 + Math.max(0, avgTeamRank - 2) * 0.016 + (ctx.hasCreative ? 0.05 : 0));
    const lightningChance = Math.min(0.12, 0.035 + Math.max(0, avgTeamRank - 3) * 0.012 + (ctx.hasCreative ? 0.03 : 0));

    for (let r = 0; r < BOARD_SIZE; r++) {
      const row = [];
      for (let c = 0; c < BOARD_SIZE; c++) {
        if (r === BOARD_CENTER && c === BOARD_CENTER) {
          row.push({ r, c, kind: 'center', pillar: null, tier: 1, state: 'dug', cost: 0 });
          continue;
        }

        if (wallSet.has(`${r},${c}`)) {
          row.push({ r, c, kind: 'wall', pillar: null, tier: 1, state: 'wall', cost: 0 });
          continue;
        }

        const isAdjacentCenter = Math.max(Math.abs(r - BOARD_CENTER), Math.abs(c - BOARD_CENTER)) === 1;
        const initState = isAdjacentCenter ? 'available' : 'fog';

        if (portalPos && portalPos[0] === r && portalPos[1] === c) {
          row.push({ r, c, kind: 'portal', pillar: null, tier: 1, state: initState, cost: 10 });
          continue;
        }

        const roll = Math.random();
        if (!isAdjacentCenter && roll < blockerChance) {
          row.push({ r, c, kind: 'blocker', pillar: null, tier: 1, state: initState, cost: ctx.blockerCost });
        } else if (roll < blockerChance + lightningChance) {
          row.push({ r, c, kind: 'lightning', pillar: null, tier: 1, state: initState, cost: 10 });
        } else if (roll < blockerChance + lightningChance + goldChance && ctx.active.length > 0) {
          const goldPillar = this._pickWeightedPillar(ctx.weights, ctx.deptInfo);
          row.push({ r, c, kind: 'gold', pillar: goldPillar, tier: 2, state: initState, cost: 10 });
        } else {
          const pillar = this._pickWeightedPillar(ctx.weights, null);
          const info = ctx.deptInfo[pillar];
          const highTierChance = info.count > 0
            ? Math.min(0.38, (info.count >= 3 ? 0.18 : 0) + Math.max(0, info.avgRankScore - 3) * 0.06)
            : 0;
          const tier = Math.random() < highTierChance ? 2 : 1;
          row.push({ r, c, kind: 'pillar', pillar, tier, state: initState, cost: 10 });
        }
      }
      grid.push(row);
    }

    return grid;
  }

  _calcPillarTileYield(pillar, tier, isGold, floor, ctx, streakMult = 1.0) {
    const info = ctx.deptInfo[pillar];
    const floorMult = BRAINSTORM_FLOOR_MULTS[Math.min(BRAINSTORM_FLOOR_MULTS.length - 1, Math.max(0, floor - 1))];
    const baseEra = Math.max(2, ctx.era.T_era * 0.012);

    const staffingMult = info.count === 0
      ? 0.5
      : (1 + 0.22 * Math.sqrt(info.count - 1));
    const statMult = info.count === 0
      ? 0.72
      : Math.max(0.65, info.avgStat / 46);

    const avgSpecCertMult = info.count > 0
      ? info.members.reduce((sum, m) => sum + this._getSpecialtyCertMult(m), 0) / info.count
      : 1.0;

    let traitMult = 1.0;
    const hasDeptTrait = (id) => info.members.some(m => (m.traits || []).includes(id));
    if (pillar === 'code' && hasDeptTrait('algo_genius')) traitMult *= 1.20;
    if (pillar === 'art' && (hasDeptTrait('pixel_artisan') || hasDeptTrait('creative'))) traitMult *= 1.20;
    if (pillar === 'design' && (hasDeptTrait('trend_setter') || hasDeptTrait('narrative_architect') || hasDeptTrait('creative'))) traitMult *= 1.20;
    if (pillar === 'audio' && (hasDeptTrait('sound_wizard') || hasDeptTrait('acoustic_maestro'))) traitMult *= 1.22;
    if (pillar === 'qa' && (hasDeptTrait('bug_slayer') || hasDeptTrait('qa_perfectionist'))) traitMult *= 1.25;

    const tierMult = isGold ? 2.0 : (tier === 2 ? 1.55 : 1.0);
    return Math.max(1, Math.round(baseEra * staffingMult * statMult * avgSpecCertMult * traitMult * tierMult * floorMult * streakMult * ctx.kAnxiety));
  }

  _revealNeighbors(grid, r, c, radius = 1) {
    for (let dr = -radius; dr <= radius; dr++) {
      for (let dc = -radius; dc <= radius; dc++) {
        if (dr === 0 && dc === 0) continue;
        const nr = r + dr;
        const nc = c + dc;
        if (nr >= 0 && nr < BOARD_SIZE && nc >= 0 && nc < BOARD_SIZE) {
          if (grid[nr][nc].state === 'fog') {
            grid[nr][nc].state = 'available';
          }
        }
      }
    }
  }

  _collectSingleTile(proj, tile, ctx, streakMode = 'single', lightningState = null) {
    const bs = proj.brainstorm;
    const floor = bs.floor;

    if (tile.kind === 'pillar' || tile.kind === 'gold') {
      const isGold = tile.kind === 'gold';

      let streakMult = 1.0;
      let streakTag = '';
      if (streakMode === 'single') {
        const prevCount = (bs.activeStreaks && bs.activeStreaks[tile.pillar]) || 0;
        const nextCount = prevCount + 1;
        bs.activeStreaks = { [tile.pillar]: nextCount };
        this._syncLegacyStreak(bs);
        const bonus = this._getStreakBonus(nextCount);
        streakMult = bonus.mult;
        streakTag = bonus.tag;
      } else if (streakMode === 'lightning' && lightningState) {
        const p = tile.pillar;
        const base = typeof lightningState.nextStreaks[p] === 'number'
          ? lightningState.nextStreaks[p]
          : (lightningState.prevStreaks[p] || 0);
        const nextCount = base + 1;
        lightningState.nextStreaks[p] = nextCount;
        const bonus = this._getStreakBonus(nextCount);
        streakMult = bonus.mult;
        streakTag = bonus.tag;
      }

      const amount = this._calcPillarTileYield(tile.pillar, tile.tier, isGold, floor, ctx, streakMult);

      if (tile.pillar === 'qa') {
        if (proj.bugs > 0) {
          const fixAmt = Math.max(1, Math.round(amount * 0.45));
          const fixed = Math.min(proj.bugs, fixAmt);
          proj.bugs = Math.max(0, proj.bugs - fixed);
          const hypeGain = isGold ? (ctx.hasHypeBuilder ? 5 : 3) : 1;
          proj.hype = Math.min(100, proj.hype + hypeGain);
          return `🔍 Xóa ${fixed} Lỗi & +${hypeGain} Thu hút${streakTag}`;
        } else {
          const four = ['code', 'art', 'design', 'audio'];
          let lowest = four[0];
          for (const k of four) {
            if ((proj.points[k] || 0) < (proj.points[lowest] || 0)) lowest = k;
          }
          const polishAmt = Math.max(1, Math.round(amount * 0.75));
          proj.points[lowest] += polishAmt;
          const hypeGain = isGold ? (ctx.hasHypeBuilder ? 6 : 4) : 2;
          proj.hype = Math.min(100, proj.hype + hypeGain);
          return `🔍 Tối ưu QA: +${polishAmt} ${PILLAR_NAMES_VI[lowest]} & +${hypeGain} Thu hút${streakTag}`;
        }
      } else {
        proj.points[tile.pillar] += amount;

        let bugAdded = 0;
        if (tile.pillar === 'code' || isGold) {
          const baseBugChance = isGold ? 0.30 : 0.22;
          const finalChance = baseBugChance * ctx.cleanCoderMult;
          if (Math.random() < finalChance) {
            proj.bugs += 1;
            bugAdded = 1;
          }
        }
        const bugTag = bugAdded ? ' (+1 Lỗi)' : '';

        if (isGold) {
          const hypeGain = ctx.hasHypeBuilder ? 5 : 3;
          proj.hype = Math.min(100, proj.hype + hypeGain);
          return `🌟 Đột phá +${amount} ${PILLAR_NAMES_VI[tile.pillar]} & +${hypeGain} Thu hút${streakTag}${bugTag}`;
        }
        return `+${amount} ${PILLAR_NAMES_VI[tile.pillar]}${tile.tier === 2 ? ' (Cấp cao)' : ''}${streakTag}${bugTag}`;
      }
    }

    if (tile.kind === 'blocker') {
      this._revealNeighbors(bs.grid, tile.r, tile.c, 2);
      if (proj.bugs > 0) {
        const fixed = Math.min(proj.bugs, 3);
        proj.bugs = Math.max(0, proj.bugs - fixed);
        return `🚧 Phá Tắc nghẽn: -${fixed} Lỗi & mở rộng tầm nhìn 2 ô!`;
      } else {
        proj.hype = Math.min(100, proj.hype + 3);
        return '🚧 Phá Tắc nghẽn: +3 Thu hút & mở rộng tầm nhìn 2 ô!';
      }
    }

    return '';
  }

  digFragmentTile(r, c) {
    const state = this.store.getState();
    const proj = state.activeProject;
    if (!proj) return { ok: false, msg: 'Không có dự án đang chạy.' };

    const bs = this.ensureBrainstormBoard();
    const tile = bs.grid?.[r]?.[c];
    if (!tile || tile.kind === 'wall') return { ok: false, msg: 'Ô Giới hạn không thể mở!' };
    if (tile.state !== 'available') return { ok: false, msg: 'Chỉ có thể đào các ô sáng viền kế cận.' };

    const ctx = this.getBrainstormContext();
    const cost = tile.kind === 'blocker' ? ctx.blockerCost : (tile.cost || 10);
    if (bs.ap < cost) {
      return { ok: false, msg: `Không đủ Điểm Ý tưởng! Cần ${cost} AP (Hiện có ${bs.ap} AP).` };
    }

    bs.ap -= cost;
    bs.totalDug++;

    if (tile.kind === 'portal') {
      if (bs.floor < bs.maxFloors) {
        bs.floor++;
        bs.ap = Math.min(bs.maxAp, bs.ap + 5);
        // Giữ nguyên chuỗi Combo hiện tại khi bước qua Cổng Tầng
        bs.grid = this._generateFragmentBoard(bs.floor, bs.maxFloors);
        const mult = BRAINSTORM_FLOOR_MULTS[Math.min(BRAINSTORM_FLOOR_MULTS.length - 1, bs.floor - 1)];
        const hasStreak = Object.values(bs.activeStreaks || {}).some(v => v >= 1);
        const streakKeepNote = hasStreak ? ' • 🔥 Giữ nguyên chuỗi Combo!' : '';
        const msg = `🌀 Xuống Tầng tư duy ${bs.floor}/${bs.maxFloors} (Thưởng ${mult}x • Tặng +5 AP${streakKeepNote})!`;
        this.addNote(`Đào não "${proj.title}": ${msg}`, 'good');
        this.bus.emit('STATE_CHANGED', state);
        return { ok: true, msg, kind: 'good', descended: true };
      }
    }

    tile.state = 'dug';
    this._revealNeighbors(bs.grid, r, c, tile.kind === 'blocker' ? 2 : 1);

    if (tile.kind === 'blocker') {
      bs.activeStreaks = {};
      bs.streakPillar = null;
      bs.streakCount = 0;
    }

    if (tile.kind === 'lightning') {
      const candidates = [];
      for (const [dr, dc] of DIRS_8) {
        const nr = r + dr;
        const nc = c + dc;
        if (nr >= 0 && nr < BOARD_SIZE && nc >= 0 && nc < BOARD_SIZE) {
          const nb = bs.grid[nr][nc];
          if (nb.state !== 'dug' && nb.kind !== 'wall' && nb.kind !== 'portal' && nb.kind !== 'center') {
            candidates.push({ nb, nr, nc });
          }
        }
      }
      for (let i = candidates.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [candidates[i], candidates[j]] = [candidates[j], candidates[i]];
      }
      const picked = candidates.slice(0, 4);
      const lightningState = {
        prevStreaks: { ...(bs.activeStreaks || {}) },
        nextStreaks: {}
      };
      const gained = [];
      for (const { nb, nr, nc } of picked) {
        nb.state = 'dug';
        this._revealNeighbors(bs.grid, nr, nc, 1);
        const resText = this._collectSingleTile(proj, nb, ctx, 'lightning', lightningState);
        if (resText) gained.push(resText);
      }
      if (Object.keys(lightningState.nextStreaks).length > 0) {
        bs.activeStreaks = lightningState.nextStreaks;
        this._syncLegacyStreak(bs);
      }
      const msg = gained.length ? `⚡ Nối mạch (${picked.length} ô): ${gained.join(' • ')}` : '⚡ Đã kích hoạt Tia chớp mở rộng sương mù!';
      this.addNote(`Đào não "${proj.title}": ${msg}`, 'good');
      this.bus.emit('STATE_CHANGED', state);
      return { ok: true, msg, kind: 'good' };
    }

    const resText = this._collectSingleTile(proj, tile, ctx, 'single');
    this.addNote(`Đào não "${proj.title}": ${resText}.`, tile.kind === 'gold' ? 'good' : 'info');
    this.bus.emit('STATE_CHANGED', state);
    return { ok: true, msg: resText, kind: tile.kind === 'gold' ? 'good' : 'info' };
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
      hypeNote = ' Cộng đồng đánh giá cao việc trau chuốt (+3 Thu hút).';
    } else if (proj.delayCount >= 2) {
      proj.hype = Math.max(0, proj.hype - 8);
      hypeNote = ' Hoãn nhiều lần khiến người hâm mộ sốt ruột (-8 Thu hút).';
    }

    state.meta.pausedByModal = false;
    this.addNote(`Hoãn "${proj.title}" +${extraWeeks} tuần để dọn Lỗi.${hypeNote}`, 'info');
    this.bus.emit('TOAST', {
      text: `Đã hoãn "${proj.title}" thêm ${extraWeeks} tuần (Chế độ Dọn Lỗi)!${hypeNote}`,
      kind: 'good'
    });
    this.bus.emit('STATE_CHANGED', state);
  }

  _getSkillOutput(emp, statVal) {
    const rankMult = RANK_OUTPUT_MULT[emp.rank] ?? 0.52;
    const statFactor = Math.pow(Math.max(8, statVal) / 60, 0.85);
    return statVal * 0.24 * rankMult * statFactor;
  }

  processProjectWeek(currentEra) {
    const state = this.store.getState();
    const proj = state.activeProject;
    if (!proj) return;

    if (!Array.isArray(proj.usedPitchIds)) proj.usedPitchIds = [];
    if (!Array.isArray(proj.usedPitchDepts)) proj.usedPitchDepts = [];
    const bs = this.ensureBrainstormBoard();

    const primaryPlat = this.data.platformsMap.get(proj.platformIds[0]);
    const modeObj = this._resolvePlayMode(proj.playMode);

    const anx = state.studio.anxiety || 0;
    const kAnxiety = Math.max(0.55, 1 - anx * 0.0045);
    const bugAnxietyMult = 1 + anx * 0.008;

    const activeAll = state.staff.filter(s => !s.training);
    const avgStress = activeAll.length
      ? activeAll.reduce((sum, s) => sum + (Number(s.stress) || 0), 0) / activeAll.length
      : 0;
    const bugStressMult = avgStress >= 85 ? 1.45 : avgStress >= 65 ? 1.25 : avgStress >= 35 ? 1.10 : 1.0;

    const hasDedicatedDesign = activeAll.some(s => s.department === 'design');
    const hasDedicatedAudio = activeAll.some(s => s.department === 'audio');
    if (!proj.subPointAcc) proj.subPointAcc = { design: 0, audio: 0 };

    let weeklyCode = 0;
    let optSum = 0;
    let engCount = 0;

    for (const emp of state.staff) {
      if (emp.training) continue;

      const traits = emp.traits || [];
      const has = (id) => traits.includes(id);

      const empStress = Math.max(0, Math.min(100, Number(emp.stress) || 0));
      const kStress = empStress < 35 ? 1.0 : empStress < 65 ? (1 - (empStress - 35) * 0.005) : empStress < 85 ? (0.85 - (empStress - 65) * 0.01) : 0.55;
      const kMorale = 0.60 + 0.006 * emp.morale;
      const kStamina = emp.stamina >= 30 ? 1.0 : 0.55;
      const kWorkHealth = kStamina * kStress;
      const qualified = this._isStaffQualified(emp, primaryPlat);
      const staminaDrainMult = has('iron_stamina') ? 0.5 : 1.0;
      const specCertMult = this._getSpecialtyCertMult(emp);
      // Học Nhanh Hiểu Rộng (+8% năng suất làm việc để không bị "chết ô" cuối game)
      const fastLearnBoost = has('fast_learner') ? 1.08 : 1.0;

      if (emp.department === 'engineering' && !qualified) continue;

      const qaFixMult = (has('bug_slayer') ? 1.35 : 1.0) * (has('qa_perfectionist') ? 1.20 : 1.0) * (emp.department === 'qa' ? specCertMult : 1.0) * fastLearnBoost;
      const codeMult = (has('algo_genius') ? 1.20 : 1.0) * fastLearnBoost;
      const artMult = (has('creative') ? 1.18 : 1.0) * (has('pixel_artisan') ? 1.22 : 1.0) * fastLearnBoost;
      const designMult = (has('creative') ? 1.18 : 1.0) * (has('trend_setter') ? 1.20 : 1.0) * (has('narrative_architect') ? 1.15 : 1.0) * (emp.department === 'design' ? specCertMult : 1.0) * fastLearnBoost;
      const audioMult = (has('sound_wizard') ? 1.25 : 1.0) * (has('acoustic_maestro') ? 1.22 : 1.0) * (emp.department === 'audio' ? specCertMult : 1.0) * fastLearnBoost;

      if (proj.isPolishMode) {
        if (emp.department === 'qa') {
          const fixed = Math.max(1, Math.round((this._getSkillOutput(emp, emp.stats.qa) / 4.5) * kWorkHealth * qaFixMult * kAnxiety));
          if (proj.bugs > 0) {
            proj.bugs = Math.max(0, proj.bugs - fixed);
            this.bus.emit('POINTS_GENERATED', { deskSlot: emp.deskSlot, type: 'bug_fix', amount: fixed });
          }
        } else if (emp.department === 'engineering') {
          const fixed = Math.max(1, Math.round((this._getSkillOutput(emp, emp.stats.opt) / 6) * kWorkHealth * qaFixMult * kAnxiety));
          if (proj.bugs > 0) {
            proj.bugs = Math.max(0, proj.bugs - fixed);
            this.bus.emit('POINTS_GENERATED', { deskSlot: emp.deskSlot, type: 'bug_fix', amount: fixed });
          } else {
            const polishCode = Math.max(1, Math.round(this._getSkillOutput(emp, emp.stats.code) * 0.35 * kMorale * kStress * codeMult * kAnxiety));
            proj.points.code += polishCode;
            this.bus.emit('POINTS_GENERATED', { deskSlot: emp.deskSlot, type: 'code', amount: polishCode });
          }
        } else {
          const pillar = emp.department;
          const pMult = pillar === 'art' ? artMult : pillar === 'design' ? designMult : pillar === 'audio' ? audioMult : fastLearnBoost;
          const bonus = Math.max(1, Math.round(this._getSkillOutput(emp, emp.stats[pillar]) * 0.4 * kMorale * kWorkHealth * pMult * kAnxiety));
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
        delta = this._getSkillOutput(emp, emp.stats.code) * kMorale * kWorkHealth * kTech * codeMult * kAnxiety;
        weeklyCode += delta;
        optSum += emp.stats.opt;
        engCount++;
      } else if (emp.department === 'art') {
        pillar = 'art';
        delta = this._getSkillOutput(emp, emp.stats.art) * kMorale * kWorkHealth * kTech * artMult * kAnxiety;
      } else if (emp.department === 'design') {
        pillar = 'design';
        delta = this._getSkillOutput(emp, emp.stats.design) * kMorale * kWorkHealth * designMult * kAnxiety;
      } else if (emp.department === 'audio') {
        pillar = 'audio';
        delta = this._getSkillOutput(emp, emp.stats.audio) * kMorale * kWorkHealth * audioMult * kAnxiety;
      } else if (emp.department === 'qa') {
        const fixed = Math.max(1, Math.round((this._getSkillOutput(emp, emp.stats.qa) / 6) * kWorkHealth * qaFixMult * kAnxiety));
        if (proj.bugs > 0) {
          proj.bugs = Math.max(0, proj.bugs - fixed);
          this.bus.emit('POINTS_GENERATED', { deskSlot: emp.deskSlot, type: 'bug_fix', amount: fixed });
        }
        proj.hype = Math.min(100, proj.hype + (has('hype_builder') ? 2.5 : 1.2) * specCertMult);
        continue;
      }

      if (pillar && delta > 0) {
        const val = Math.max(1, Math.round(delta));
        proj.points[pillar] += val;

        if (emp.stats.design >= 18 && pillar !== 'design') {
          const desShare = hasDedicatedDesign ? 0.14 : 0.42;
          proj.subPointAcc.design += this._getSkillOutput(emp, emp.stats.design) * desShare * kMorale * kStress * designMult * kAnxiety;
          const addDes = Math.floor(proj.subPointAcc.design);
          if (addDes > 0) {
            proj.points.design += addDes;
            proj.subPointAcc.design -= addDes;
          }
        }
        if (emp.stats.audio >= 14 && pillar !== 'audio') {
          const audShare = hasDedicatedAudio ? 0.12 : 0.38;
          proj.subPointAcc.audio += this._getSkillOutput(emp, emp.stats.audio) * audShare * kMorale * kStress * audioMult * kAnxiety;
          const addAud = Math.floor(proj.subPointAcc.audio);
          if (addAud > 0) {
            proj.points.audio += addAud;
            proj.subPointAcc.audio -= addAud;
          }
        }
        emp.stamina = Math.max(10, emp.stamina - Math.max(1, Math.round(3 * staminaDrainMult)));
        this.bus.emit('POINTS_GENERATED', { deskSlot: emp.deskSlot, type: pillar, amount: val });
      }
    }

    if (!proj.isPolishMode) {
      const activeWorkers = state.staff.filter(s => !s.training);
      const avgOpt = engCount > 0 ? optSum / engCount : 25;
      const cleanCoderBonus = this._getCleanCoderMult(activeWorkers);
      const optMasterBonus = (primaryPlat.dev_difficulty >= 1.3 && activeWorkers.some(s => (s.traits || []).includes('opt_master'))) ? 0.80 : 1.0;
      const rawBugs = (weeklyCode / 8.5 + 0.35) * (1.35 - avgOpt / 120) * primaryPlat.dev_difficulty * cleanCoderBonus * optMasterBonus * (modeObj.bug_mult || 1.0) * bugAnxietyMult * bugStressMult;
      proj.bugAccumulator = (proj.bugAccumulator || 0) + Math.max(0, rawBugs);
      const newBugs = Math.floor(proj.bugAccumulator);
      if (newBugs > 0) {
        proj.bugs += newBugs;
        proj.bugAccumulator -= newBugs;
      }
    }

    const bsCtx = this.getBrainstormContext();
    bs.ap = Math.min(bs.maxAp, bs.ap + bsCtx.weeklyAp);

    proj.weeksElapsed++;
    const pct = Math.min(100, Math.floor((proj.weeksElapsed / proj.totalWeeks) * 100));

    if (!proj.isPortFrom && !proj.isPolishMode) {
      for (const m of [20, 50, 80]) {
        if (pct >= m && !proj.triggeredMilestones.includes(m)) {
          proj.triggeredMilestones.push(m);
          const card = this._pickPitchCard(proj, m, state.clock.eraIndex, primaryPlat.category);
          if (card) {
            proj.currentPitchCardId = card.id;
            proj.currentPitchDept = card.department;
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

  applyPitchChoice(choice, eraIndex) {
    const state = this.store.getState();
    const proj = state.activeProject;
    if (!proj) return;

    if (!Array.isArray(proj.usedPitchIds)) proj.usedPitchIds = [];
    if (!Array.isArray(proj.usedPitchDepts)) proj.usedPitchDepts = [];
    if (!Array.isArray(state.studio.recentPitchIds)) state.studio.recentPitchIds = [];

    if (proj.currentPitchCardId && !proj.usedPitchIds.includes(proj.currentPitchCardId)) {
      proj.usedPitchIds.push(proj.currentPitchCardId);
      state.studio.recentPitchIds.unshift(proj.currentPitchCardId);
      if (state.studio.recentPitchIds.length > 12) state.studio.recentPitchIds.length = 12;
    }
    if (proj.currentPitchDept && !proj.usedPitchDepts.includes(proj.currentPitchDept)) {
      proj.usedPitchDepts.push(proj.currentPitchDept);
    }
    proj.currentPitchCardId = null;
    proj.currentPitchDept = null;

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
      if (choice.stressDelta) {
        s.stress = Math.max(0, Math.min(100, Number(((Number(s.stress) || 0) + choice.stressDelta).toFixed(1))));
      }
    }

    const parts = [];
    if (choice.timeMod) parts.push(`Lịch: ${choice.timeMod > 0 ? '+' : ''}${Math.round(choice.timeMod * 100)}%`);
    if (choice.bugDelta) parts.push(`Lỗi: ${choice.bugDelta > 0 ? '+' : ''}${choice.bugDelta}`);
    if (choice.hypeDelta) parts.push(`Thu hút: ${choice.hypeDelta > 0 ? '+' : ''}${choice.hypeDelta}`);
    if (choice.morale) parts.push(`Hài lòng: ${choice.morale > 0 ? '+' : ''}${choice.morale}`);
    if (choice.stressDelta) parts.push(`Stress: ${choice.stressDelta > 0 ? '+' : ''}${choice.stressDelta}%`);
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
    const sameDeptActive = staff.filter(s => s.department === dept && !s.training);
    if (sameDeptActive.length) {
      return sameDeptActive[Math.floor(Math.random() * sameDeptActive.length)];
    }
    const sameDeptAll = staff.filter(s => s.department === dept);
    if (sameDeptAll.length) {
      return sameDeptAll[Math.floor(Math.random() * sameDeptAll.length)];
    }
    const active = staff.filter(s => !s.training);
    if (active.length) {
      return active[Math.floor(Math.random() * active.length)];
    }
    return staff.length ? staff[Math.floor(Math.random() * staff.length)] : null;
  }

  _pickBalancedCardFromPool(pool, recentSet) {
    if (!pool.length) return null;

    const freshPool = pool.filter(c => !recentSet.has(c.id));
    const finalPool = freshPool.length ? freshPool : pool;

    const byDept = new Map();
    for (const card of finalPool) {
      if (!byDept.has(card.department)) byDept.set(card.department, []);
      byDept.get(card.department).push(card);
    }
    const depts = [...byDept.keys()];
    const chosenDept = depts[Math.floor(Math.random() * depts.length)];
    const deptCards = byDept.get(chosenDept);
    return deptCards[Math.floor(Math.random() * deptCards.length)];
  }

  _pickPitchCard(proj, milestone, eraIndex, platCategory) {
    const state = this.store.getState();
    const used = new Set(proj.usedPitchIds || []);
    const usedDepts = new Set(proj.usedPitchDepts || []);
    const recent = new Set(state.studio.recentPitchIds || []);

    const workingStaff = state.staff.filter(s => !s.training);
    const activeDeptSet = new Set((workingStaff.length ? workingStaff : state.staff).map(s => s.department));

    const baseValid = this.data.pitchCards.filter(c =>
      eraIndex >= c.minEra &&
      eraIndex <= c.maxEra &&
      c.categories.includes(platCategory) &&
      !used.has(c.id)
    );

    const byActiveDepts = baseValid.filter(c => activeDeptSet.has(c.department));

    const tier1 = byActiveDepts.filter(c => c.milestone === milestone && !usedDepts.has(c.department));
    if (tier1.length) return this._pickBalancedCardFromPool(tier1, recent);

    const tier2 = byActiveDepts.filter(c => c.milestone === milestone);
    if (tier2.length) return this._pickBalancedCardFromPool(tier2, recent);

    const tier3 = byActiveDepts.filter(c => !usedDepts.has(c.department));
    if (tier3.length) return this._pickBalancedCardFromPool(tier3, recent);

    if (byActiveDepts.length) return this._pickBalancedCardFromPool(byActiveDepts, recent);

    return this._pickBalancedCardFromPool(baseValid, recent);
  }
}