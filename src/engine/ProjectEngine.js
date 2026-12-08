// src/engine/ProjectEngine.js (v2.9.1 — Chặn tạo/chuyển hệ trùng hệ máy + Siết AP 8 + Tia chớp 4 ô)
export const HEADCOUNT_RULES = {
  indie: { eng: 1, art: 1, scaleFactor: 1.0, baseWeeks: 14, baseDevCost: 1500, order: 1, maxFloors: 2 },
  aa:    { eng: 3, art: 2, scaleFactor: 2.6, baseWeeks: 24, baseDevCost: 12000, order: 2, maxFloors: 3 },
  aaa:   { eng: 6, art: 5, scaleFactor: 6.0, baseWeeks: 36, baseDevCost: 55000, order: 3, maxFloors: 4 }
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
export const BRAINSTORM_FLOOR_MULTS = [1.0, 1.25, 1.55, 1.90];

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

  // Lấy toàn bộ hệ máy mà 1 tựa game (kể cả các bản Port cùng gốc) đã phát hành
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

  validateProjectStart(scale, platformIds, mechanicId = null, playModeId = 'offline', genreId = null, isPortFrom = null, title = '') {
    const state = this.store.getState();
    const year = state.clock.year;
    const rule = HEADCOUNT_RULES[scale] || HEADCOUNT_RULES.indie;
    const activeStaff = state.staff.filter(s => !s.training);
    const errors = [];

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

  startProject({ title, scale, theme, genre, mechanic, mechanicId = null, playMode = 'offline', platformIds, isPortFrom = null }) {
    const state = this.store.getState();
    if (state.activeContracts && state.activeContracts.length > 0) {
      this.bus.emit('TOAST', {
        text: 'Đang làm Hợp đồng Gia công! Hãy hoàn thành hợp đồng trước khi làm game mới.',
        kind: 'warn'
      });
      return false;
    }

    const rule = HEADCOUNT_RULES[scale] || HEADCOUNT_RULES.indie;
    const era = this.data.erasConfig.eras[state.clock.eraIndex];
    const primaryPlat = this.data.platformsMap.get(platformIds[0]);

    const mechObj = this._resolveMechanic(mechanicId || mechanic);
    const modeObj = this._resolvePlayMode(playMode);
    const anx = state.studio.anxiety || 0;
    const timeAnxietyMult = 1 + anx * 0.003;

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
      rootGameId: isPortFrom ? (isPortFrom.rootGameId || isPortFrom.id) : null,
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
      usedPitchDepts: [],
      currentPitchCardId: null,
      currentPitchDept: null,
      startYear: state.clock.year,
      brainstorm: {
        ap: 0,
        maxAp: 100,
        floor: 1,
        maxFloors: rule.maxFloors || 2,
        totalDug: 0,
        grid: null
      }
    };

    this.ensureBrainstormBoard();

    const anxNote = anx > 0 ? ` • Hoang mang ${Math.round(anx)}% làm kéo dài tiến độ!` : '';
    this.addNote(`Khởi tạo "${state.activeProject.title}" (${scale.toUpperCase()} • ${modeObj.name} • ${mechObj.name}, ${totalWeeks} tuần, phí SX -$${devCost.toLocaleString()}).${anxNote}`, anx >= 25 ? 'warn' : 'info');
    this.bus.emit('TOAST', {
      text: `Bắt đầu làm "${state.activeProject.title}" (${totalWeeks} tuần • Phí SX -$${devCost.toLocaleString()})!`,
      kind: 'good'
    });
    this.bus.emit('STATE_CHANGED', state);
    return true;
  }

  // ================= HỆ THỐNG ĐÀO NÃO 9x9 (SIẾT AP & TIA CHỚP 4 Ô) =================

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
      hasCleanCoder: hasTrait('clean_coder'),
      hasHypeBuilder: hasTrait('hype_builder'),
      blockerCost: hasTrait('bug_slayer') ? 10 : 20
    };
  }

  ensureBrainstormBoard() {
    const state = this.store.getState();
    const proj = state.activeProject;
    if (!proj) return null;

    const rule = HEADCOUNT_RULES[proj.scale] || HEADCOUNT_RULES.indie;
    if (!proj.brainstorm) {
      proj.brainstorm = {
        ap: 0,
        maxAp: 100,
        floor: 1,
        maxFloors: rule.maxFloors || 2,
        totalDug: 0,
        grid: null
      };
    }
    if (!Array.isArray(proj.brainstorm.grid) || proj.brainstorm.grid.length !== BOARD_SIZE) {
      proj.brainstorm.grid = this._generateFragmentBoard(proj.brainstorm.floor, proj.brainstorm.maxFloors);
    }
    return proj.brainstorm;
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

  _generateFragmentBoard(floor = 1, maxFloors = 2) {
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

    const blockerChance = Math.min(0.28, (0.04 + ctx.anx * 0.0024) * (ctx.hasCleanCoder ? 0.65 : 1.0));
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

  _calcPillarTileYield(pillar, tier, isGold, floor, ctx) {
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
    return Math.max(1, Math.round(baseEra * staffingMult * statMult * avgSpecCertMult * traitMult * tierMult * floorMult * ctx.kAnxiety));
  }

  _revealNeighbors(grid, r, c) {
    for (const [dr, dc] of DIRS_8) {
      const nr = r + dr;
      const nc = c + dc;
      if (nr >= 0 && nr < BOARD_SIZE && nc >= 0 && nc < BOARD_SIZE) {
        if (grid[nr][nc].state === 'fog') {
          grid[nr][nc].state = 'available';
        }
      }
    }
  }

  _collectSingleTile(proj, tile, ctx) {
    const floor = proj.brainstorm.floor;
    if (tile.kind === 'pillar' || tile.kind === 'gold') {
      const isGold = tile.kind === 'gold';
      const amount = this._calcPillarTileYield(tile.pillar, tile.tier, isGold, floor, ctx);

      if (tile.pillar === 'qa') {
        const fixAmt = Math.max(1, Math.round(amount * 0.35));
        const fixed = Math.min(proj.bugs, fixAmt);
        proj.bugs = Math.max(0, proj.bugs - fixed);
        const hypeGain = isGold ? (ctx.hasHypeBuilder ? 5 : 3) : 1;
        proj.hype = Math.min(100, proj.hype + hypeGain);
        return fixed > 0
          ? `Xóa ${fixed} Lỗi & +${hypeGain} Thu hút`
          : `Kiểm thử sạch sẽ (+${hypeGain} Thu hút)`;
      } else {
        proj.points[tile.pillar] += amount;
        if (isGold) {
          const hypeGain = ctx.hasHypeBuilder ? 5 : 3;
          proj.hype = Math.min(100, proj.hype + hypeGain);
          return `🌟 Đột phá +${amount} ${PILLAR_NAMES_VI[tile.pillar]} & +${hypeGain} Thu hút`;
        }
        return `+${amount} ${PILLAR_NAMES_VI[tile.pillar]}${tile.tier === 2 ? ' (Cấp cao)' : ''}`;
      }
    }

    if (tile.kind === 'blocker') {
      const fixed = Math.min(proj.bugs, 1);
      proj.bugs = Math.max(0, proj.bugs - fixed);
      return fixed > 0 ? `Phá Tắc nghẽn (-${fixed} Lỗi)` : 'Đã thông đường Tắc nghẽn';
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
        bs.ap = Math.min(bs.maxAp, bs.ap + 2);
        bs.grid = this._generateFragmentBoard(bs.floor, bs.maxFloors);
        const mult = BRAINSTORM_FLOOR_MULTS[Math.min(BRAINSTORM_FLOOR_MULTS.length - 1, bs.floor - 1)];
        const msg = `🌀 Xuống Tầng tư duy ${bs.floor}/${bs.maxFloors} (Thưởng ${mult}x • Tặng +2 AP)!`;
        this.addNote(`Đào não "${proj.title}": ${msg}`, 'good');
        this.bus.emit('STATE_CHANGED', state);
        return { ok: true, msg, kind: 'good', descended: true };
      }
    }

    tile.state = 'dug';
    this._revealNeighbors(bs.grid, r, c);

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
      const gained = [];
      for (const { nb, nr, nc } of picked) {
        nb.state = 'dug';
        this._revealNeighbors(bs.grid, nr, nc);
        const resText = this._collectSingleTile(proj, nb, ctx);
        if (resText) gained.push(resText);
      }
      const msg = gained.length ? `⚡ Nối mạch (${picked.length} ô): ${gained.join(' • ')}` : '⚡ Đã kích hoạt Tia chớp mở rộng sương mù!';
      this.addNote(`Đào não "${proj.title}": ${msg}`, 'good');
      this.bus.emit('STATE_CHANGED', state);
      return { ok: true, msg, kind: 'good' };
    }

    const resText = this._collectSingleTile(proj, tile, ctx);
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
      const specCertMult = this._getSpecialtyCertMult(emp);

      if (emp.department === 'engineering' && !qualified) continue;

      const qaFixMult = (has('bug_slayer') ? 1.35 : 1.0) * (has('qa_perfectionist') ? 1.20 : 1.0) * (emp.department === 'qa' ? specCertMult : 1.0);
      const codeMult = has('algo_genius') ? 1.20 : 1.0;
      const artMult = (has('creative') ? 1.18 : 1.0) * (has('pixel_artisan') ? 1.22 : 1.0);
      const designMult = (has('creative') ? 1.18 : 1.0) * (has('trend_setter') ? 1.20 : 1.0) * (has('narrative_architect') ? 1.15 : 1.0) * (emp.department === 'design' ? specCertMult : 1.0);
      const audioMult = (has('sound_wizard') ? 1.25 : 1.0) * (has('acoustic_maestro') ? 1.22 : 1.0) * (emp.department === 'audio' ? specCertMult : 1.0);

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
        proj.hype = Math.min(100, proj.hype + (has('hype_builder') ? 2.5 : 1.2) * specCertMult);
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
      if (state.studio.recentPitchIds.length > 6) state.studio.recentPitchIds.length = 6;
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
    }

    const parts = [];
    if (choice.timeMod) parts.push(`Lịch: ${choice.timeMod > 0 ? '+' : ''}${Math.round(choice.timeMod * 100)}%`);
    if (choice.bugDelta) parts.push(`Lỗi: ${choice.bugDelta > 0 ? '+' : ''}${choice.bugDelta}`);
    if (choice.hypeDelta) parts.push(`Thu hút: ${choice.hypeDelta > 0 ? '+' : ''}${choice.hypeDelta}`);
    if (choice.morale) parts.push(`Hài lòng: ${choice.morale > 0 ? '+' : ''}${choice.morale}`);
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