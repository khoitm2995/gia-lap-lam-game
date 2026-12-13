// src/engine/SimulationEngine.js (v3.2.3 — Thăng chuẩn từng bậc +10 Giới hạn + Tuyển dụng có trọng số C/B theo Uy tín & Kỷ nguyên)
const LAST_NAMES = [
  'Nguyễn', 'Trần', 'Lê', 'Phạm', 'Hoàng', 'Huỳnh', 'Phan', 'Vũ',
  'Võ', 'Đặng', 'Bùi', 'Đỗ', 'Hồ', 'Ngô', 'Dương', 'Lý', 'Tạ', 'Trương'
];

const MALE_GIVEN_NAMES = [
  'Tuấn Anh', 'Hoàng Nam', 'Quốc Bảo', 'Gia Huy', 'Đức Mạnh', 'Thanh Tùng',
  'Hải Đăng', 'Nhật Minh', 'Trung Kiên', 'Anh Khoa', 'Quang Vinh',
  'Trọng Nghĩa', 'Việt Hoàng', 'Phúc Thịnh', 'Thành Đạt', 'Mạnh Hùng'
];

const FEMALE_GIVEN_NAMES = [
  'Thảo Vy', 'Ngọc Hân', 'Minh Thư', 'Khánh Linh', 'Phương Anh', 'Bảo Trâm',
  'Tường Vi', 'Yến Nhi', 'Kim Ngân', 'Hồng Nhung', 'Cẩm Tú', 'Diệu Linh',
  'Lan Anh', 'Bích Ngọc'
];

const RANK_TRAIT_CHANCE = {
  F: 1 / 7,
  E: 1 / 6,
  D: 1 / 5,
  C: 1 / 4,
  B: 1 / 3,
  A: 1 / 2,
  S: 1.0
};

export const RANK_ORDER = ['F', 'E', 'D', 'C', 'B', 'A', 'S'];
const DEPT_ORDER = ['engineering', 'art', 'design', 'audio', 'qa'];
const DEPT_NAMES_VI = {
  engineering: 'Lập trình',
  art: 'Đồ họa',
  design: 'Thiết kế',
  audio: 'Âm thanh',
  qa: 'Kiểm thử'
};

const MASTERCLASS_BY_RANK = {
  F: { baseCost: 2500,  weeks: 4 },
  E: { baseCost: 5500,  weeks: 5 },
  D: { baseCost: 11000, weeks: 6 },
  C: { baseCost: 20000, weeks: 7 },
  B: { baseCost: 35000, weeks: 8 },
  A: { baseCost: 60000, weeks: 9 },
  S: { baseCost: 80000, weeks: 10 }
};

export const TEAM_BUILDING_CONFIG = {
  cooldownWeeks: 18, // Giãn cách tối thiểu ~4.5 tháng -> trung bình 1-2 lần/năm
  maxPerYear: 2
};

export const TEAM_BUILDING_PACKAGES = [
  {
    id: 'picnic',
    icon: '🏕️',
    name: 'Dã ngoại & BBQ Cuối Tuần',
    badge: '1 tuần • Sau dự án Indie / Nhẹ nhàng',
    desc: 'Cắm trại ngoại ô, nướng BBQ và trò chơi đồng đội giúp cả nhóm giải tỏa nhanh áp lực công việc.',
    weeks: 1,
    baseCost: 450,
    perStaffCost: 180,
    stressReduce: 40,
    moraleGain: 12,
    staminaGain: 35,
    anxietyReduce: 5,
    repGain: 0
  },
  {
    id: 'beach_resort',
    icon: '🏖️',
    name: 'Nghỉ dưỡng Biển & Team Building',
    badge: '1 tuần • Khuyến nghị sau dự án dài hơi',
    desc: 'Kỳ nghỉ bãi biển kèm hoạt động gắn kết phòng ban — lựa chọn chuẩn sau mỗi dự án dài 20+ tuần.',
    weeks: 1,
    baseCost: 1100,
    perStaffCost: 380,
    stressReduce: 70,
    moraleGain: 22,
    staminaGain: 65,
    anxietyReduce: 15,
    repGain: 0
  },
  {
    id: 'grand_retreat',
    icon: '✈️',
    name: 'Du lịch Retreat Cao Cấp Toàn Công Ty',
    badge: '2 tuần • Xả sạch 100% Stress • Đại dự án AAA',
    desc: 'Chuyến du lịch nghỉ dưỡng hạng sang toàn studio, xóa sạch kiệt sức, tăng mạnh tinh thần và nâng uy tín thương hiệu tuyển dụng.',
    weeks: 2,
    baseCost: 2400,
    perStaffCost: 720,
    stressReduce: 100,
    moraleGain: 35,
    staminaGain: 100,
    anxietyReduce: 30,
    repGain: 2
  }
];

export function calcStaffStressFactor(stress = 0) {
  const st = Math.max(0, Math.min(100, Number(stress) || 0));
  if (st < 35) return 1.0;
  if (st < 65) return Number((1 - (st - 35) * 0.005).toFixed(3));
  if (st < 85) return Number((0.85 - (st - 65) * 0.01).toFixed(3));
  return 0.55;
}

export class SimulationEngine {
  constructor(store, data, market, project, reviewSales, bus) {
    this.store = store;
    this.data = data;
    this.market = market;
    this.project = project;
    this.reviewSales = reviewSales;
    this.bus = bus;

    this.market.recalculateShares();
    this.refreshCandidates();
    this.refreshContracts();
  }

  // Số ô kỹ năng tối đa theo Bậc: F-E (1 ô), D-C-B (2 ô), A-S hoặc Huyền thoại (3 ô)
  getMaxTraitsForStaff(emp) {
    if (!emp) return 1;
    if (emp.isLegendary) return 3;
    const idx = RANK_ORDER.indexOf(emp.rank || 'F');
    if (idx >= 5) return 3; // A, S
    if (idx >= 2) return 2; // D, C, B
    return 1;               // F, E
  }

  isRankAtLeast(rank, minRank = 'F') {
    const curIdx = RANK_ORDER.indexOf(rank || 'F');
    const reqIdx = RANK_ORDER.indexOf(minRank || 'F');
    return curIdx >= reqIdx;
  }

  getTraitTeamCount(traitId) {
    const state = this.store.getState();
    return state.staff.filter(s => (s.traits || []).includes(traitId)).length;
  }

  getAnnualInflationMult() {
    const state = this.store.getState();
    const era = this.reviewSales.getCurrentEra();
    if (era.index >= 6) return 1.0;
    const yearsInEra = Math.max(0, state.clock.year - era.start_year);
    return Number(Math.min(1.28, Math.pow(1.025, yearsInEra)).toFixed(4));
  }

  getNextRankInfo(emp) {
    const idx = RANK_ORDER.indexOf(emp.rank);
    if (idx === -1 || idx >= RANK_ORDER.length - 1) return null;
    const nextRank = RANK_ORDER[idx + 1];
    const cfg = this.data.rankConfig[nextRank];
    return { nextRank, reqCap: cfg.cap, nextBaseSalary: cfg.baseSalary };
  }

  getMasterclassInfo(emp) {
    const era = this.reviewSales.getCurrentEra();
    const cfg = MASTERCLASS_BY_RANK[emp.rank] || MASTERCLASS_BY_RANK.C;
    const fastMult = (emp.traits || []).includes('fast_learner') ? 0.70 : 1.0;
    return {
      cost: Math.round(cfg.baseCost * era.I_era),
      weeks: Math.max(2, Math.round(cfg.weeks * fastMult)),
      maxed: (emp.cap || 0) >= 100
    };
  }

  getStaffSalary(emp) {
    const era = this.reviewSales.getCurrentEra();
    const base = this.data.rankConfig[emp.rank].baseSalary;
    const techBonus = Math.min(0.30, 0.05 * emp.certifiedTechs.length);
    const yearBonus = Math.min(0.25, 0.03 * emp.yearsAtCompany);
    return Math.round(base * era.I_era * (1 + techBonus + yearBonus) * emp.salaryMult);
  }

  getFireImpactPreview(emp) {
    const tenure = Math.max(0, emp?.yearsAtCompany || 0);
    const isVeteran = tenure >= 2;
    const anxietyGain = isVeteran ? Math.min(60, 12 + tenure * 8) : 5;
    const moraleDrop = isVeteran ? Math.min(35, 8 + tenure * 4) : 5;
    const projectDelayWeeks = isVeteran ? Math.min(4, Math.floor(tenure / 2)) : 0;
    return { tenure, isVeteran, anxietyGain, moraleDrop, projectDelayWeeks };
  }

  // Xếp bàn theo khu vực phòng ban (Cấp 1: 5 bàn xếp theo thứ tự phòng ban; Cấp 2-4: 15 bàn/tầng = 5 phòng × 3 bàn)
  _assignDepartmentDeskSlot(dept, staffList, officeLevel) {
    const deptIdx = Math.max(0, DEPT_ORDER.indexOf(dept));
    const usedSlots = new Set(staffList.map(s => s.deskSlot));

    if (officeLevel <= 1) {
      if (!usedSlots.has(deptIdx)) return deptIdx;
      for (let i = 0; i < 5; i++) {
        if (!usedSlots.has(i)) return i;
      }
      return staffList.length;
    }

    const unlockedFloors = officeLevel === 2 ? 1 : officeLevel === 3 ? 2 : 4;
    for (let floor = 0; floor < unlockedFloors; floor++) {
      const start = floor * 15 + deptIdx * 3;
      for (let offset = 0; offset < 3; offset++) {
        if (!usedSlots.has(start + offset)) return start + offset;
      }
    }

    const maxDesks = unlockedFloors * 15;
    for (let i = 0; i < maxDesks; i++) {
      if (!usedSlots.has(i)) return i;
    }
    return staffList.length;
  }

  reorganizeDesksByDepartment(notify = false) {
    const state = this.store.getState();
    const officeLevel = state.studio.officeLevel || 1;
    const unlockedFloors = officeLevel <= 1 ? 1 : (officeLevel === 2 ? 1 : officeLevel === 3 ? 2 : 4);
    const maxDesks = officeLevel <= 1 ? 5 : unlockedFloors * 15;

    // Giữ thứ tự ưu tiên theo phòng ban, trong cùng phòng ưu tiên người đang ở tầng thấp hơn
    const sorted = [...state.staff].sort((a, b) => {
      const dDiff = DEPT_ORDER.indexOf(a.department) - DEPT_ORDER.indexOf(b.department);
      if (dDiff !== 0) return dDiff;
      const sa = typeof a.deskSlot === 'number' ? a.deskSlot : 9999;
      const sb = typeof b.deskSlot === 'number' ? b.deskSlot : 9999;
      return sa - sb;
    });

    const prevSlots = new Map(state.staff.map(s => [s.id, s.deskSlot]));
    const usedSlots = new Set();
    const overflow = [];

    // Vòng 1: Xếp đúng khu phòng ban cho tất cả nhân sự trước (ưu tiên dồn từ Tầng 1 lên tầng trên)
    for (const emp of sorted) {
      const deptIdx = Math.max(0, DEPT_ORDER.indexOf(emp.department));
      let assigned = false;

      if (officeLevel <= 1) {
        if (!usedSlots.has(deptIdx)) {
          emp.deskSlot = deptIdx;
          usedSlots.add(deptIdx);
          assigned = true;
        }
      } else {
        for (let floor = 0; floor < unlockedFloors && !assigned; floor++) {
          const start = floor * 15 + deptIdx * 3;
          for (let offset = 0; offset < 3; offset++) {
            const slot = start + offset;
            if (!usedSlots.has(slot)) {
              emp.deskSlot = slot;
              usedSlots.add(slot);
              assigned = true;
              break;
            }
          }
        }
      }

      if (!assigned) overflow.push(emp);
    }

    // Vòng 2: Nhân sự dư khu (ví dụ >3 người/phòng ở cấp 15 bàn) lấp các bàn trống từ Tầng 1 lên
    for (const emp of overflow) {
      let assigned = false;
      for (let i = 0; i < maxDesks; i++) {
        if (!usedSlots.has(i)) {
          emp.deskSlot = i;
          usedSlots.add(i);
          assigned = true;
          break;
        }
      }
      if (!assigned) {
        emp.deskSlot = usedSlots.size;
        usedSlots.add(emp.deskSlot);
      }
    }

    let movedCount = 0;
    for (const emp of state.staff) {
      if (prevSlots.get(emp.id) !== emp.deskSlot) movedCount++;
    }

    if (notify) {
      if (movedCount > 0) {
        this.bus.emit('TOAST', {
          text: `🪑 Đã xếp lại chỗ ngồi cho ${movedCount} nhân sự đúng khu phòng ban & dồn tầng gọn gàng!`,
          kind: 'good'
        });
      } else {
        this.bus.emit('TOAST', {
          text: '🪑 Vị trí chỗ ngồi các phòng ban hiện đã đúng khu và gọn gàng rồi!',
          kind: 'info'
        });
      }
      this.bus.emit('STATE_CHANGED', state);
    }

    return { ok: true, movedCount };
  }

  stepWeek() {
    const state = this.store.getState();
    const c = state.clock;
    c.totalWeeks++;
    c.week++;

    let enteredNewYear = false;
    let newEraObj = null;

    if (c.week > 4) {
      c.week = 1;
      c.month++;
      if (c.month > 12) {
        c.month = 1;
        c.year++;
        enteredNewYear = true;
        for (const s of state.staff) s.yearsAtCompany++;
        if (state.studio.teamBuilding) {
          state.studio.teamBuilding.outingsThisYear = 0;
        }
      }
      newEraObj = this._onNewMonth();
      if (enteredNewYear) {
        this._emitNewYearSummary(c.year, newEraObj);
        state.meta.pausedByModal = true;
      }
    }

    const officeBuffs = this.data.officeLevels[state.studio.officeLevel - 1]?.buffs || {};
    const inspirerCount = Math.min(3, state.staff.filter(s => !s.training && (s.traits || []).includes('team_inspirer')).length);

    if ((state.studio.anxiety || 0) > 0) {
      // Chặn cộng dồn Truyền Lửa Đội Ngũ tối đa 3 người (-1.5% Hoang mang/tuần)
      const weeklyDecay = 1.5 + inspirerCount * 0.5 + (officeBuffs.anxietyDecayBonus || 0);
      state.studio.anxiety = Math.max(0, Number((state.studio.anxiety - weeklyDecay).toFixed(1)));
    }

    const activeTrip = state.studio.teamBuilding?.activeTrip || null;
    const isBusy = !activeTrip && (!!state.activeProject || (state.activeContracts && state.activeContracts.length > 0));
    const isPolish = !!state.activeProject?.isPolishMode;
    const officeStressRelief = Math.max(0.80, 1 - Math.max(0, (state.studio.officeLevel || 1) - 1) * 0.05);
    const teamStressRelief = Math.max(0.76, 1 - inspirerCount * 0.08);

    for (const s of state.staff) {
      const hasIronStamina = (s.traits || []).includes('iron_stamina');
      s.stress = Math.max(0, Math.min(100, Number(s.stress) || 0));
      s.consecutiveWorkWeeks = Math.max(0, Number(s.consecutiveWorkWeeks) || 0);

      if (s.training) {
        s.training.weeksLeft--;
        s.consecutiveWorkWeeks = Math.max(0, s.consecutiveWorkWeeks - 1);
        s.stress = Math.max(0, Number((s.stress - 1.2).toFixed(1)));
        if (s.training.weeksLeft <= 0) {
          this._finishTraining(s);
        }
      } else if (activeTrip) {
        // Cả đội đang đi Team Building ngoài văn phòng, không làm việc
        s.stamina = Math.min(100, s.stamina + 15);
      } else if (isBusy) {
        s.consecutiveWorkWeeks++;
        // Hệ số Stress tăng dần theo số tuần làm việc liên tục (dự án dài hơi / chạy nối tiếp không nghỉ)
        let baseStressGain = 0.5;
        if (s.consecutiveWorkWeeks >= 25) baseStressGain = 3.0;
        else if (s.consecutiveWorkWeeks >= 13) baseStressGain = 2.2;
        else if (s.consecutiveWorkWeeks >= 5) baseStressGain = 1.4;

        if (isPolish) baseStressGain += 0.8;
        if (s.stamina < 30) baseStressGain += 0.7;

        const traitMult = hasIronStamina ? 0.70 : 1.0;
        const deltaStress = baseStressGain * traitMult * officeStressRelief * teamStressRelief;
        s.stress = Math.min(100, Number((s.stress + deltaStress).toFixed(1)));

        // Stress cao kéo tụt Hài lòng dần
        if (s.stress >= 85) {
          s.morale = Math.max(10, s.morale - 2);
        } else if (s.stress >= 65 && c.totalWeeks % 2 === 0) {
          s.morale = Math.max(15, s.morale - 1);
        }
      } else {
        const baseRec = hasIronStamina ? 22 : 15;
        s.stamina = Math.min(100, s.stamina + baseRec + (officeBuffs.staminaRecoveryBonus || 0));
        s.consecutiveWorkWeeks = Math.max(0, s.consecutiveWorkWeeks - 2);
        s.stress = Math.max(0, Number((s.stress - 2.5).toFixed(1)));
      }
    }

    const era = this.reviewSales.getCurrentEra();
    if (activeTrip) {
      activeTrip.weeksLeft--;
      if (activeTrip.weeksLeft <= 0) {
        this._finishTeamBuilding();
      }
    } else {
      this.project.processProjectWeek(era);
      this._processContracts();
    }
    this.reviewSales.processWeeklySales();

    if (c.week === 4) {
      this._processMonthlyFinance();

      if (c.month === 11) {
        const nomData = this.reviewSales.prepareGOTYNominations();
        state.meta.pausedByModal = true;
        this.bus.emit('GOTY_NOMINATIONS', nomData);
      }

      if (c.month === 12) {
        const ceremony = this.reviewSales.runGOTYCeremony();
        if (ceremony) {
          state.meta.pausedByModal = true;
          this.bus.emit('GOTY_CEREMONY', ceremony);
        }
      }

      if (!state.meta.gameOver) {
        this.store.save(true);
      }
    }

    this.bus.emit('STATE_CHANGED', state);
  }

  getYearSummary(targetYear = null, newEraOverride = null) {
    const state = this.store.getState();
    const currentYear = state.clock.year;
    const year = targetYear == null
      ? currentYear
      : Math.max(1977, Math.min(currentYear, Number(targetYear) || currentYear));

    const era = this.data.erasConfig.eras.find(e => year >= e.start_year && year <= e.end_year)
      || this.reviewSales.getCurrentEra();
    const newEraObj = newEraOverride !== null
      ? newEraOverride
      : (era && year === era.start_year && year > 1977 ? era : null);

    const annualMult = year === currentYear
      ? this.getAnnualInflationMult()
      : Math.pow(1.03, Math.max(0, year - (era?.start_year || year)));
    const inflationPct = Math.round((annualMult - 1) * 100);

    const platforms = this.data.platforms
      .filter(p => p.release_year === year)
      .map(p => ({
        id: p.id,
        name: p.name,
        category: p.category,
        isVR: !!p.is_vr,
        peakShare: Math.round((p.peak_market_share || 0) * 100),
        netMargin: Math.round((p.net_margin || 0) * 100),
        devKitCost: p.dev_kit_cost,
        reqCode: this.data.techMap.get(p.req_code_tech)?.name || p.req_code_tech,
        reqGfx: this.data.techMap.get(p.req_gfx_tech)?.name || p.req_gfx_tech,
        reqVr: p.req_vr_tech ? (this.data.techMap.get(p.req_vr_tech)?.name || p.req_vr_tech) : null,
        headcountHint: 'Indie: 1 Lập trình + 1 Đồ họa | AA: 3+2 | AAA: 6+5'
      }));

    const mechanics = this.data.combosConfig.mechanics.filter(m => m.unlock_year === year);
    const playModes = this.data.playModes.filter(pm => pm.unlock_year === year);
    const genres = this.data.combosConfig.genres.filter(g => g.unlock_year === year);
    const techs = this.data.techTree.filter(t => t.unlock_year === year);
    const legends = (this.data.legendaryStaff || []).filter(l => l.unlock_year === year);
    const marketing = (this.data.marketingCampaigns || []).filter(m => m.unlock_year === year);
    const totalSalaries = state.staff.reduce((sum, s) => sum + this.getStaffSalary(s), 0);

    return {
      year,
      era,
      newEraObj,
      platforms,
      mechanics,
      playModes,
      genres,
      techs,
      legends,
      marketing,
      inflationPct,
      staffCount: state.staff.length,
      totalSalaries
    };
  }

  _emitNewYearSummary(year, newEraObj = null) {
    const state = this.store.getState();
    const summary = this.getYearSummary(year, newEraObj);
    const { platforms, mechanics, playModes, genres, techs, marketing, totalSalaries } = summary;

    if (platforms.length) {
      state.news = `NĂM ${year}: Ra mắt hệ máy mới ${platforms.map(p => p.name).join(', ')}!`;
    } else if (mechanics.length || playModes.length || genres.length || techs.length || marketing.length) {
      const highlights = [
        ...playModes.map(pm => pm.name),
        ...genres.map(g => g.name),
        ...mechanics.map(m => m.name),
        ...marketing.map(m => m.name),
        ...techs.map(t => t.name)
      ].slice(0, 3);
      state.news = `NĂM ${year}: Mở khóa mới ${highlights.join(', ')}!`;
    } else if (!newEraObj) {
      state.news = `NĂM ${year}: Thị trường ổn định — Thời điểm tốt để củng cố đội ngũ và tích lũy vốn!`;
    }

    const totalNewItems = mechanics.length + playModes.length + genres.length + techs.length + marketing.length;
    this.project.addNote(
      `Bước sang Năm ${year}: ${platforms.length} hệ máy mới, ${totalNewItems} nội dung/công nghệ mới, quỹ lương $${totalSalaries.toLocaleString()}/tháng.`,
      'info'
    );

    this.bus.emit('NEW_YEAR_SUMMARY', summary);
  }

  _onNewMonth() {
    const state = this.store.getState();
    const year = state.clock.year;
    let enteredEra = null;
    const newEra = this.data.erasConfig.eras.findIndex(e => year >= e.start_year && year <= e.end_year);
    if (newEra !== -1 && newEra !== state.clock.eraIndex) {
      state.clock.eraIndex = newEra;
      const eraObj = this.data.erasConfig.eras[newEra];
      enteredEra = eraObj;
      state.news = `BƯỚC SANG KỶ NGUYÊN MỚI: ${eraObj.name}! Giá game chuẩn tăng lên $${eraObj.P_era}.`;
      this.project.addNote(`🏆 Bước sang kỷ nguyên mới: ${eraObj.name} (Giá chuẩn $${eraObj.P_era}).`, 'good');
      this.bus.emit('TOAST', { text: `Chuyển sang ${eraObj.name}!`, kind: 'good' });
    }
    this.market.recalculateShares();
    this.refreshCandidates();
    this.refreshContracts();
    return enteredEra;
  }

  _processMonthlyFinance() {
    const state = this.store.getState();
    const era = this.reviewSales.getCurrentEra();
    const annualMult = this.getAnnualInflationMult();
    const office = this.data.officeLevels[state.studio.officeLevel - 1];

    // Chặn cộng dồn Truyền Lửa Đội Ngũ tối đa 3 người (+9 Hài lòng/tháng)
    const inspirerCount = Math.min(3, state.staff.filter(s => (s.traits || []).includes('team_inspirer')).length);
    const officeMoraleBonus = office.buffs?.moraleMonthlyBonus || 0;
    const totalMoraleGain = inspirerCount * 3 + officeMoraleBonus;
    if (totalMoraleGain > 0) {
      for (const s of state.staff) {
        s.morale = Math.min(100, s.morale + totalMoraleGain);
      }
    }

    const totalSalaries = state.staff.reduce((sum, s) => sum + this.getStaffSalary(s), 0);
    const rent = Math.round(office.baseRent * era.I_era * annualMult);
    const staffUtility = state.staff.length * 130;
    const utilities = Math.round(((office.baseUtilities ?? 300) + staffUtility) * era.I_era * annualMult);

    let loanPayment = 0;
    for (let i = state.finance.loans.length - 1; i >= 0; i--) {
      const l = state.finance.loans[i];
      loanPayment += l.monthlyPayment;
      l.monthsLeft--;
      if (l.monthsLeft <= 0) state.finance.loans.splice(i, 1);
    }

    const totalCost = totalSalaries + rent + utilities + loanPayment;
    state.finance.cash -= totalCost;
    state.finance.lastMonthNet = -totalCost;

    if (state.finance.cash < 0) {
      state.finance.bankruptcyWeeks += 4;
      this.bus.emit('TOAST', {
        text: `Cảnh báo Âm quỹ! Còn ${Math.max(0, 12 - state.finance.bankruptcyWeeks)} tuần trước khi phá sản.`,
        kind: 'warn'
      });
      if (state.finance.bankruptcyWeeks >= 12) {
        state.meta.gameOver = true;
        this.bus.emit('GAME_OVER');
      }
    } else {
      state.finance.bankruptcyWeeks = 0;
    }
  }

  // Thăng chuẩn từng bậc (chặn nhảy cóc nhiều bậc cùng lúc)
  _checkPromotion(staff) {
    const next = this.getNextRankInfo(staff);
    if (!next || staff.cap < next.reqCap) return;

    staff.rank = next.nextRank;
    const newSal = this.getStaffSalary(staff);
    const maxSlots = this.getMaxTraitsForStaff(staff);
    const msg = `🎉 ${staff.name} thăng lên Bậc ${next.nextRank} (Tối đa ${maxSlots} ô kỹ năng • Lương mới: $${newSal.toLocaleString()}/tháng).`;
    this.project.addNote(msg, 'good');
    this.bus.emit('TOAST', { text: msg, kind: 'good' });
  }

  _finishTraining(staff) {
    const t = staff.training;
    if (t.type === 'workshop') {
      const mainKey =
        staff.department === 'engineering' ? 'code' :
        staff.department === 'art' ? 'art' :
        staff.department === 'design' ? 'design' :
        staff.department === 'audio' ? 'audio' : 'qa';
      staff.stats[mainKey] = Math.min(staff.cap, staff.stats[mainKey] + 5);
      const msg = `${staff.name} hoàn thành Luyện kỹ năng (+5 ${DEPT_NAMES_VI[staff.department]} → ${staff.stats[mainKey]}).`;
      this.project.addNote(msg, 'good');
      this.bus.emit('TOAST', { text: msg, kind: 'good' });
    } else if (t.type === 'tech') {
      if (!staff.certifiedTechs.includes(t.techId)) staff.certifiedTechs.push(t.techId);
      const tech = this.data.techMap.get(t.techId);
      const msg = `${staff.name} đã lấy chứng chỉ [${tech.name}]!`;
      this.project.addNote(msg, 'good');
      this.bus.emit('TOAST', { text: msg, kind: 'good' });
    } else if (t.type === 'trait') {
      if (!Array.isArray(staff.traits)) staff.traits = [];
      if (t.traitId && !staff.traits.includes(t.traitId)) staff.traits.push(t.traitId);
      const tr = this.data.traitsMap.get(t.traitId);
      const msg = `${staff.name} học thành công kỹ năng đặc biệt [★ ${tr?.name || t.traitId}]!`;
      this.project.addNote(msg, 'good');
      this.bus.emit('TOAST', { text: msg, kind: 'good' });
    } else if (t.type === 'masterclass') {
      staff.cap = Math.min(100, staff.cap + 10);
      const msg = `${staff.name} tốt nghiệp Khóa nâng cao (+10 Giới hạn → ${staff.cap}).`;
      this.project.addNote(msg, 'good');
      this.bus.emit('TOAST', { text: msg, kind: 'good' });
      this._checkPromotion(staff);
    }
    staff.training = null;
  }

  startTraining(empId, type, targetId = null, withBond = false) {
    const state = this.store.getState();
    const emp = state.staff.find(s => s.id === empId);
    if (!emp || emp.training) return { ok: false, msg: 'Nhân viên đang đi học.' };

    const era = this.reviewSales.getCurrentEra();
    const fastMult = (emp.traits || []).includes('fast_learner') ? 0.70 : 1.0;
    let cost = 0;
    let weeks = 2;

    if (type === 'workshop') {
      cost = Math.round(1200 * era.I_era);
      weeks = Math.max(1, Math.round(2 * fastMult));
    } else if (type === 'masterclass') {
      const mc = this.getMasterclassInfo(emp);
      if (mc.maxed) return { ok: false, msg: 'Nhân viên đã đạt Giới hạn tối đa (100).' };
      cost = mc.cost;
      weeks = mc.weeks;
    } else if (type === 'tech') {
      const node = this.data.techMap.get(targetId);
      if (!node) return { ok: false, msg: 'Không tìm thấy khóa học.' };
      const missingPre = node.prerequisites.filter(pre => !emp.certifiedTechs.includes(pre));
      if (missingPre.length) {
        return { ok: false, msg: `Cần học trước: ${missingPre.map(id => this.data.techMap.get(id).name).join(', ')}` };
      }
      cost = Math.round(node.base_cost * era.I_era * node.difficulty_mult);
      weeks = Math.max(1, Math.round(node.weeks * fastMult));
    } else if (type === 'trait') {
      const tr = this.data.traitsMap.get(targetId);
      if (!tr) return { ok: false, msg: 'Không tìm thấy kỹ năng đặc biệt này.' };
      const curTraits = emp.traits || [];
      const maxTraits = this.getMaxTraitsForStaff(emp);
      if (curTraits.length >= maxTraits) {
        return { ok: false, msg: `Bậc ${emp.rank} chỉ có tối đa ${maxTraits} ô kỹ năng đặc biệt! Hãy học Khóa nâng cao để thăng bậc.` };
      }
      if (!this.isRankAtLeast(emp.rank, tr.minRank || 'F')) {
        return { ok: false, msg: `Kỹ năng "${tr.name}" yêu cầu nhân sự đạt Bậc ${tr.minRank} trở lên (Hiện tại: Bậc ${emp.rank}).` };
      }
      if (curTraits.includes(targetId)) {
        return { ok: false, msg: 'Nhân viên đã sở hữu kỹ năng này.' };
      }
      if (tr.departments && !tr.departments.includes(emp.department)) {
        return { ok: false, msg: 'Kỹ năng này không phù hợp với phòng ban của nhân viên.' };
      }
      cost = Math.round((tr.trainCost || 4500) * era.I_era);
      weeks = Math.max(2, Math.round((tr.trainWeeks || 4) * fastMult));
    }

    if (state.finance.cash < cost) return { ok: false, msg: 'Không đủ tiền mặt.' };
    state.finance.cash -= cost;
    emp.training = {
      type,
      techId: type === 'tech' ? targetId : null,
      traitId: type === 'trait' ? targetId : null,
      weeksLeft: weeks
    };
    if (withBond) {
      emp.bondUntilYear = state.clock.year + 2;
      emp.morale = Math.max(10, emp.morale - 8);
    }
    this.bus.emit('STATE_CHANGED', state);
    return { ok: true };
  }

  startBatchTraining(empIds, type) {
    if (type !== 'workshop' && type !== 'masterclass') {
      return { ok: false, msg: 'Loại đào tạo hàng loạt không hợp lệ.' };
    }
    const state = this.store.getState();
    const uniqueIds = [...new Set(Array.isArray(empIds) ? empIds : [])];
    if (!uniqueIds.length) {
      return { ok: false, msg: 'Chưa chọn nhân viên nào.' };
    }

    const era = this.reviewSales.getCurrentEra();
    const eligible = [];
    let skippedTraining = 0;
    let skippedMaxed = 0;

    for (const id of uniqueIds) {
      const emp = state.staff.find(s => s.id === id);
      if (!emp) continue;
      if (emp.training) {
        skippedTraining++;
        continue;
      }
      const fastMult = (emp.traits || []).includes('fast_learner') ? 0.70 : 1.0;
      if (type === 'workshop') {
        eligible.push({
          emp,
          cost: Math.round(1200 * era.I_era),
          weeks: Math.max(1, Math.round(2 * fastMult))
        });
      } else {
        const mc = this.getMasterclassInfo(emp);
        if (mc.maxed) {
          skippedMaxed++;
          continue;
        }
        eligible.push({ emp, cost: mc.cost, weeks: mc.weeks });
      }
    }

    if (!eligible.length) {
      if (type === 'masterclass' && skippedMaxed > 0) {
        return { ok: false, msg: 'Tất cả nhân viên đã chọn đều đạt Giới hạn tối đa (100).' };
      }
      if (skippedTraining > 0) {
        return { ok: false, msg: 'Các nhân viên đã chọn hiện đều đang đi học.' };
      }
      return { ok: false, msg: 'Không có nhân viên hợp lệ để đào tạo.' };
    }

    const totalCost = eligible.reduce((sum, item) => sum + item.cost, 0);
    if (state.finance.cash < totalCost) {
      return { ok: false, msg: `Không đủ tiền mặt (Cần $${totalCost.toLocaleString()}).` };
    }

    state.finance.cash -= totalCost;
    for (const item of eligible) {
      item.emp.training = {
        type,
        techId: null,
        traitId: null,
        weeksLeft: item.weeks
      };
    }

    const courseName = type === 'workshop' ? 'Luyện kỹ năng +5' : 'Khóa nâng cao +10 Giới hạn';
    const skipNote = skippedMaxed > 0 ? ` (bỏ qua ${skippedMaxed} người đã đạt giới hạn 100)` : '';
    const msg = `🎓 Đã cử ${eligible.length} nhân sự đi ${courseName} (-$${totalCost.toLocaleString()})${skipNote}.`;
    this.project.addNote(msg, 'good');
    this.bus.emit('TOAST', { text: msg, kind: 'good' });
    this.bus.emit('STATE_CHANGED', state);
    return { ok: true, count: eligible.length, skippedMaxed, skippedTraining, totalCost };
  }

  _rollInitialTraits(dept, rank) {
    const chance = RANK_TRAIT_CHANCE[rank] ?? (1 / 6);
    if (Math.random() >= chance) return [];
    const pool = this.data.traitsConfig.filter(tr =>
      tr.departments.includes(dept) && this.isRankAtLeast(rank, tr.minRank || 'F')
    );
    if (!pool.length) return [];
    return [pool[Math.floor(Math.random() * pool.length)].id];
  }

  _generateUniqueIdentity(usedNames) {
    for (let tries = 0; tries < 40; tries++) {
      const gender = Math.random() < 0.55 ? 'male' : 'female';
      const givenPool = gender === 'male' ? MALE_GIVEN_NAMES : FEMALE_GIVEN_NAMES;
      const last = LAST_NAMES[Math.floor(Math.random() * LAST_NAMES.length)];
      const given = givenPool[Math.floor(Math.random() * givenPool.length)];
      const fullName = `${last} ${given}`;
      if (!usedNames.has(fullName)) {
        usedNames.add(fullName);
        return { name: fullName, gender };
      }
    }
    const fallback = `${LAST_NAMES[0]} ${MALE_GIVEN_NAMES[0]} #${usedNames.size + 1}`;
    usedNames.add(fallback);
    return { name: fallback, gender: 'male' };
  }

  _rollCandidateRank(eraIndex, reputation, officeLevel) {
    let weights;
    if (eraIndex === 0) {
      // GĐ 1 (1977–1984): Có sẵn tỷ lệ nhỏ ra C; đạt Uy tín >= 25 hoặc VP Cấp 2+ sẽ mở thêm B
      const highRep = reputation >= 25 || officeLevel >= 2;
      weights = highRep
        ? { F: 15, E: 25, D: 25, C: 25, B: 10 }
        : { F: 28, E: 35, D: 25, C: 12 };
    } else if (eraIndex <= 2) {
      // GĐ 2–3 (1985–2005): C và B chiếm đa số (60–70%) khi Uy tín / Văn phòng tăng
      const highRep = reputation >= 45 || officeLevel >= 3;
      weights = highRep
        ? { E: 5, D: 15, C: 38, B: 32, A: 10 }
        : { E: 15, D: 25, C: 35, B: 25 };
    } else {
      // GĐ 4–7 (2006+): Ưu tiên C, B, A, S
      const highRep = reputation >= 65 || officeLevel >= 4;
      weights = highRep
        ? { D: 5, C: 20, B: 35, A: 28, S: 12 }
        : { D: 12, C: 28, B: 32, A: 20, S: 8 };
    }

    const entries = Object.entries(weights);
    const total = entries.reduce((sum, [, w]) => sum + w, 0);
    let r = Math.random() * total;
    for (const [rank, w] of entries) {
      r -= w;
      if (r <= 0) return rank;
    }
    return entries[0][0];
  }

  refreshCandidates() {
    const state = this.store.getState();
    const year = state.clock.year;
    const era = this.reviewSales.getCurrentEra();
    const depts = ['engineering', 'art', 'design', 'audio', 'qa'];

    const usedNames = new Set(state.staff.map(s => s.name));
    const hiredLegendIds = new Set(state.staff.map(s => s.legendaryId).filter(Boolean));
    const list = [];

    const availLegends = (this.data.legendaryStaff || []).filter(
      l => year >= l.unlock_year && !hiredLegendIds.has(l.id)
    );
    if (availLegends.length && Math.random() < 0.35) {
      const leg = availLegends[Math.floor(Math.random() * availLegends.length)];
      const cfg = this.data.rankConfig[leg.rank];
      const legGender = (leg.id === 'leg_linh_art' || leg.id === 'leg_elena_shader') ? 'female' : 'male';
      usedNames.add(leg.name);
      list.push({
        id: `cand_leg_${leg.id}_${Date.now()}`,
        legendaryId: leg.id,
        isLegendary: true,
        name: leg.name,
        gender: legGender,
        department: leg.department,
        rank: leg.rank,
        cap: leg.cap,
        stats: { ...leg.stats },
        traits: [...leg.traits],
        certifiedTechs: [...leg.certifiedTechs],
        signingBonus: Math.round(cfg.signingBonus * era.I_era * 1.45),
        salaryMult: leg.salaryMult
      });
    }

    for (let i = 0; i < 5; i++) {
      const dept = depts[i];
      const rank = this._rollCandidateRank(era.index, state.studio.reputation || 0, state.studio.officeLevel || 1);
      const cfg = this.data.rankConfig[rank];
      const baseStat = Math.round(cfg.cap * (0.62 + Math.random() * 0.25));

      const unlockedTechs = this.data.techTree.filter(t =>
        t.department === dept &&
        year >= t.unlock_year &&
        (rank === 'A' || rank === 'S' || year - t.unlock_year >= 2)
      );
      const certified = unlockedTechs.length ? [unlockedTechs[unlockedTechs.length - 1].id] : [];
      const isScarce = (rank === 'S' && unlockedTechs.some(t => year - t.unlock_year <= 1));
      const identity = this._generateUniqueIdentity(usedNames);

      list.push({
        id: `cand_${Date.now()}_${i}`,
        legendaryId: null,
        isLegendary: false,
        name: identity.name,
        gender: identity.gender,
        department: dept,
        rank,
        cap: cfg.cap,
        stats: {
          code: dept === 'engineering' ? baseStat : Math.round(baseStat * 0.3),
          opt: dept === 'engineering' ? Math.round(baseStat * 0.9) : 15,
          art: dept === 'art' ? baseStat : Math.round(baseStat * 0.25),
          design: dept === 'design' ? baseStat : Math.round(baseStat * 0.35),
          audio: dept === 'audio' ? baseStat : Math.round(baseStat * 0.2),
          qa: dept === 'qa' ? baseStat : Math.round(baseStat * 0.3)
        },
        traits: this._rollInitialTraits(dept, rank),
        certifiedTechs: certified,
        signingBonus: Math.round(cfg.signingBonus * era.I_era * (isScarce ? 2.2 : 1.0)),
        salaryMult: isScarce ? 1.8 : 1.0
      });
    }
    state.candidates = list;
    state.meta.hasUnreadCandidates = list.length > 0;
  }

  hireCandidate(candId) {
    const state = this.store.getState();
    const office = this.data.officeLevels[state.studio.officeLevel - 1];
    if (state.staff.length >= office.maxStaff) return { ok: false, msg: 'Văn phòng đã đầy! Hãy nâng cấp văn phòng.' };

    const idx = state.candidates.findIndex(c => c.id === candId);
    if (idx === -1) return { ok: false, msg: 'Ứng viên không tồn tại.' };
    const cand = state.candidates[idx];
    if (state.finance.cash < cand.signingBonus) return { ok: false, msg: 'Không đủ tiền trả phí ký hợp đồng.' };

    state.finance.cash -= cand.signingBonus;
    state.candidates.splice(idx, 1);

    const slot = this._assignDepartmentDeskSlot(cand.department, state.staff, state.studio.officeLevel || 1);

    state.staff.push({
      id: `emp_${Date.now()}`,
      legendaryId: cand.legendaryId || null,
      isLegendary: !!cand.isLegendary,
      name: cand.name,
      gender: cand.gender || 'male',
      department: cand.department,
      rank: cand.rank,
      stats: cand.stats,
      cap: cand.cap,
      morale: cand.isLegendary ? 92 : 82,
      stamina: 100,
      stress: 0,
      consecutiveWorkWeeks: 0,
      traits: Array.isArray(cand.traits) ? [...cand.traits] : [],
      certifiedTechs: cand.certifiedTechs,
      yearsAtCompany: 0,
      salaryMult: cand.salaryMult,
      bondUntilYear: 0,
      training: null,
      deskSlot: slot
    });

    this.project.addNote(
      `Tuyển mới ${cand.name} (${DEPT_NAMES_VI[cand.department] || cand.department} • Bậc ${cand.rank}, phí -$${cand.signingBonus.toLocaleString()}).`,
      cand.isLegendary ? 'good' : 'info'
    );

    if (cand.isLegendary) {
      this.bus.emit('TOAST', { text: `Chiêu mộ thành công nhân sự Huyền thoại: ${cand.name}!`, kind: 'good' });
    }
    this.bus.emit('STATE_CHANGED', state);
    return { ok: true };
  }

  fireStaff(empId) {
    const state = this.store.getState();
    if (state.staff.length <= 1) {
      return { ok: false, msg: 'Không thể sa thải nhân viên cuối cùng của studio!' };
    }

    const idx = state.staff.findIndex(s => s.id === empId);
    if (idx === -1) return { ok: false, msg: 'Không tìm thấy nhân viên.' };

    const emp = state.staff[idx];
    const impact = this.getFireImpactPreview(emp);
    const severance = Math.round(this.getStaffSalary(emp) * (impact.isVeteran ? 0.8 : 0.5));

    state.finance.cash -= severance;
    state.staff.splice(idx, 1);

    state.studio.anxiety = Math.min(100, Number(((state.studio.anxiety || 0) + impact.anxietyGain).toFixed(1)));
    for (const s of state.staff) {
      s.morale = Math.max(10, s.morale - impact.moraleDrop);
    }

    let delayNote = '';
    if (state.activeProject && impact.projectDelayWeeks > 0) {
      state.activeProject.totalWeeks += impact.projectDelayWeeks;
      delayNote = ` Dự án "${state.activeProject.title}" bị trễ +${impact.projectDelayWeeks} tuần!`;
    }

    const sevNote = ` (Trợ cấp -$${severance.toLocaleString()})`;
    const msg = impact.isVeteran
      ? `Sa thải nhân sự lâu năm ${emp.name} (${impact.tenure} năm)${sevNote}! Toàn đội hoang mang +${impact.anxietyGain}% (Tổng: ${Math.round(state.studio.anxiety)}%), Hài lòng -${impact.moraleDrop}%.${delayNote}`
      : `Đã sa thải ${emp.name}${sevNote}. Hoang mang +${impact.anxietyGain}%, Hài lòng -${impact.moraleDrop}%.`;

    this.project.addNote(msg, 'warn');
    this.bus.emit('TOAST', { text: msg, kind: 'warn' });
    this.bus.emit('STATE_CHANGED', state);
    return { ok: true };
  }

  buyDevKit(platformId) {
    const state = this.store.getState();
    const plat = this.data.platformsMap.get(platformId);
    if (!plat || state.studio.ownedDevKits.includes(platformId)) return { ok: false, msg: 'Đã sở hữu Bộ phát triển này.' };
    if (state.finance.cash < plat.dev_kit_cost) return { ok: false, msg: 'Không đủ tiền mua Bộ phát triển.' };

    state.finance.cash -= plat.dev_kit_cost;
    state.studio.ownedDevKits.push(platformId);
    this.project.addNote(`Mua Bộ phát triển ${plat.name} (-$${plat.dev_kit_cost.toLocaleString()}).`, 'info');
    this.bus.emit('TOAST', { text: `Đã mua Bộ phát triển cho ${plat.name}!`, kind: 'good' });
    this.bus.emit('STATE_CHANGED', state);
    return { ok: true };
  }

  upgradeOffice() {
    const state = this.store.getState();
    if (state.studio.officeLevel >= 4) return { ok: false, msg: 'Đã đạt cấp văn phòng tối đa.' };
    const prevLevel = state.studio.officeLevel;
    const next = this.data.officeLevels[state.studio.officeLevel];
    if (state.finance.cash < next.upgradeCost) return { ok: false, msg: 'Chưa đủ vốn nâng cấp văn phòng.' };

    state.finance.cash -= next.upgradeCost;
    state.studio.officeLevel = next.level;

    // Khi lên từ Gara (5 bàn) sang Văn phòng Thuê (15 bàn), tự sắp xếp lại bàn theo 5 khu phòng ban
    if (prevLevel === 1) {
      this.reorganizeDesksByDepartment();
    }

    const era = this.reviewSales.getCurrentEra();
    let unlockNote = '';
    if (next.level === 2 && !(era.unlocked_scales || []).includes('aa')) {
      unlockNote = ' • Mở khóa làm game quy mô Trung (AA)!';
    } else if (next.level === 3 && !(era.unlocked_scales || []).includes('aaa')) {
      unlockNote = ' • Mở khóa làm game quy mô Lớn (AAA)!';
    }

    this.project.addNote(`Nâng cấp văn phòng lên ${next.name} (Tối đa ${next.maxStaff} người, -$${next.upgradeCost.toLocaleString()}).${unlockNote}`, 'good');
    this.bus.emit('TOAST', { text: `Nâng cấp thành công lên ${next.name} (Tối đa ${next.maxStaff} người)!${unlockNote}`, kind: 'good' });
    this.bus.emit('STATE_CHANGED', state);
    return { ok: true };
  }

  refreshContracts() {
    const state = this.store.getState();
    const era = this.reviewSales.getCurrentEra();
    const names = [
      'Sửa lỗi bản vá khẩn cấp',
      'Gia công gói Sprite/3D Asset',
      'Tối ưu khung hình bản Chuyển hệ',
      'Soạn nhạc nền Trailer'
    ];
    for (let i = names.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [names[i], names[j]] = [names[j], names[i]];
    }

    state.availableContracts = names.slice(0, 3).map((title, idx) => {
      const reqPoints = Math.round((80 + idx * 55) * (era.T_era / 100));
      const reward = Math.round(reqPoints * 15 * era.I_era * (idx === 2 ? 1.35 : 1.0));
      return { id: `ct_${Date.now()}_${idx}`, title, reqPoints, progress: 0, weeksLeft: 4 + idx * 2, reward };
    });
  }

  acceptContract(id) {
    const state = this.store.getState();
    if (state.activeProject) {
      return { ok: false, msg: 'Đang làm dự án game, không thể nhận hợp đồng gia công cùng lúc!' };
    }
    if (state.activeContracts.length >= 1) {
      return { ok: false, msg: 'Chỉ nhận tối đa 1 hợp đồng gia công cùng lúc.' };
    }
    const idx = state.availableContracts.findIndex(c => c.id === id);
    if (idx === -1) return { ok: false, msg: 'Hợp đồng không còn khả dụng.' };
    const [ct] = state.availableContracts.splice(idx, 1);
    state.activeContracts.push(ct);
    this.project.addNote(`Nhận hợp đồng gia công: "${ct.title}" (${ct.reqPoints} điểm • ${ct.weeksLeft} tuần • $${ct.reward.toLocaleString()}).`, 'info');
    this.bus.emit('TOAST', { text: `Đã nhận hợp đồng: ${ct.title}`, kind: 'good' });
    this.bus.emit('STATE_CHANGED', state);
    return { ok: true };
  }

  _processContracts() {
    const state = this.store.getState();
    if (!state.activeContracts.length) return;
    const ct = state.activeContracts[0];
    const anx = state.studio.anxiety || 0;
    const kAnxiety = Math.max(0.55, 1 - anx * 0.0045);

    const activeWorkers = state.staff.filter(s => !s.training);
    const teamPower = activeWorkers.reduce((sum, s) => {
      const traits = s.traits || [];
      const algoBoost = traits.includes('algo_genius') ? 1.15 : 1.0;
      const fastBoost = traits.includes('fast_learner') ? 1.08 : 1.0;
      const kStamina = s.stamina >= 30 ? 1.0 : 0.60;
      const totalFive = s.stats.code + s.stats.art + s.stats.design + (s.stats.audio || 0) + (s.stats.qa || 0);
      return sum + totalFive * 0.35 * algoBoost * fastBoost * kStamina * kAnxiety;
    }, 0);

    for (const s of activeWorkers) {
      const drain = (s.traits || []).includes('iron_stamina') ? 1 : 2;
      s.stamina = Math.max(10, s.stamina - drain);
    }

    ct.progress += Math.round(teamPower);
    ct.weeksLeft--;

    if (ct.progress >= ct.reqPoints) {
      state.finance.cash += ct.reward;
      state.activeContracts.shift();
      this.project.addNote(`Hoàn thành hợp đồng gia công "${ct.title}" (+$${ct.reward.toLocaleString()}).`, 'good');
      this.bus.emit('TOAST', { text: `Hoàn thành gia công "${ct.title}"! Nhận +$${ct.reward.toLocaleString()}.`, kind: 'good' });
    } else if (ct.weeksLeft <= 0) {
      const penalty = Math.round(ct.reward * 0.20);
      state.finance.cash -= penalty;
      state.studio.reputation = Math.max(0, state.studio.reputation - 5);
      state.activeContracts.shift();
      this.project.addNote(`Trễ hạn gia công "${ct.title}" (-$${penalty.toLocaleString()}, -5 Uy tín).`, 'warn');
      this.bus.emit('TOAST', { text: `Trễ hạn gia công! Bị phạt -$${penalty.toLocaleString()} và -5 Uy tín.`, kind: 'warn' });
    }
  }

  takeLoan(months) {
    const state = this.store.getState();
    if (state.finance.loans.length >= 2) {
      this.bus.emit('TOAST', {
        text: 'Đã đạt tối đa 2 khoản vay đang hoạt động! Hãy trả bớt nợ trước khi vay thêm.',
        kind: 'warn'
      });
      return false;
    }

    const era = this.reviewSales.getCurrentEra();
    const maxLimit = Math.round((25000 + 800 * state.studio.reputation) * era.I_era * state.studio.officeLevel);
    const currentDebt = state.finance.loans.reduce((sum, l) => sum + (l.monthlyPayment * l.monthsLeft), 0);
    const availableLimit = Math.max(0, maxLimit - currentDebt);

    if (availableLimit < 2000) {
      this.bus.emit('TOAST', {
        text: `Hạn mức tín dụng đã chạm trần ($${maxLimit.toLocaleString()}) do dư nợ hiện tại!`,
        kind: 'warn'
      });
      return false;
    }

    const principal = Math.round(availableLimit * (months === 6 ? 0.5 : 1.0));
    const rate = months === 6 ? 0.025 : 0.018;
    const monthlyPayment = Math.round((principal / months) + principal * rate);

    state.finance.cash += principal;
    state.finance.loans.push({ id: `loan_${Date.now()}`, principal, monthlyPayment, monthsLeft: months });
    this.project.addNote(`Vay ngân hàng $${principal.toLocaleString()} (${months} tháng, trả $${monthlyPayment.toLocaleString()}/tháng).`, 'info');
    this.bus.emit('TOAST', {
      text: `Giải ngân khoản vay $${principal.toLocaleString()} (Trả $${monthlyPayment.toLocaleString()}/tháng).`,
      kind: 'good'
    });
    this.bus.emit('STATE_CHANGED', state);
    return true;
  }

  // ================= HỆ THỐNG STRESS & TEAM BUILDING XẢ STRESS =================

  getStaffStressInfo(emp) {
    const stress = Math.round(emp?.stress || 0);
    const weeks = Math.round(emp?.consecutiveWorkWeeks || 0);
    const factor = calcStaffStressFactor(stress);
    const penaltyPct = Math.round((1 - factor) * 100);
    let level = 'ok';
    let label = 'Thoải mái';
    let color = '#16a34a';
    if (stress >= 85) {
      level = 'burnout';
      label = 'Kiệt sức';
      color = '#dc2626';
    } else if (stress >= 65) {
      level = 'high';
      label = 'Áp lực cao';
      color = '#ea580c';
    } else if (stress >= 35) {
      level = 'mild';
      label = 'Căng thẳng nhẹ';
      color = '#d97706';
    }
    return { stress, weeks, factor, penaltyPct, level, label, color };
  }

  getStudioStressSummary() {
    const state = this.store.getState();
    const staff = state.staff || [];
    if (!staff.length) {
      return { avgStress: 0, maxStress: 0, stressedCount: 0, burnoutCount: 0, avgPenaltyPct: 0, bugStressPct: 0 };
    }
    const sumStress = staff.reduce((acc, s) => acc + (Number(s.stress) || 0), 0);
    const avgStress = Math.round(sumStress / staff.length);
    const maxStress = Math.round(Math.max(...staff.map(s => Number(s.stress) || 0)));
    const stressedCount = staff.filter(s => (Number(s.stress) || 0) >= 65).length;
    const burnoutCount = staff.filter(s => (Number(s.stress) || 0) >= 85).length;
    const avgFactor = staff.reduce((acc, s) => acc + calcStaffStressFactor(s.stress), 0) / staff.length;
    const avgPenaltyPct = Math.round((1 - avgFactor) * 100);
    const bugStressPct = avgStress >= 85 ? 45 : avgStress >= 65 ? 25 : avgStress >= 35 ? 10 : 0;
    return { avgStress, maxStress, stressedCount, burnoutCount, avgPenaltyPct, bugStressPct };
  }

  getTeamBuildingStatus() {
    const state = this.store.getState();
    if (!state.studio.teamBuilding) {
      state.studio.teamBuilding = { lastWeek: -999, lastYear: 0, outingsThisYear: 0, totalOutings: 0, activeTrip: null, history: [] };
    }
    const tb = state.studio.teamBuilding;
    const activeTrip = tb.activeTrip || null;
    const era = this.reviewSales.getCurrentEra();
    const staffCount = Math.max(1, state.staff.length);
    const weeksSinceLast = state.clock.totalWeeks - (typeof tb.lastWeek === 'number' ? tb.lastWeek : -999);
    const cooldownWeeksLeft = Math.max(0, TEAM_BUILDING_CONFIG.cooldownWeeks - weeksSinceLast);
    const outingsThisYear = tb.lastYear === state.clock.year ? (tb.outingsThisYear || 0) : 0;
    const yearLimitReached = outingsThisYear >= TEAM_BUILDING_CONFIG.maxPerYear;
    const stressSummary = this.getStudioStressSummary();

    let canRun = true;
    let blockReason = '';
    if (activeTrip) {
      canRun = false;
      blockReason = `Cả công ty đang đi "${activeTrip.name}" (còn ${activeTrip.weeksLeft} tuần). Văn phòng tạm trống cho đến khi đội ngũ trở về!`;
    } else if (yearLimitReached) {
      canRun = false;
      blockReason = `Đã tổ chức đủ ${TEAM_BUILDING_CONFIG.maxPerYear} lần Team Building trong năm ${state.clock.year} (Mở lại vào đầu năm ${state.clock.year + 1}).`;
    } else if (cooldownWeeksLeft > 0) {
      canRun = false;
      blockReason = `Đội ngũ vừa đi Team Building gần đây. Cần chờ thêm ${cooldownWeeksLeft} tuần nữa (giãn cách chuẩn 1–2 lần/năm).`;
    }

    const packages = TEAM_BUILDING_PACKAGES.map(pkg => ({
      ...pkg,
      cost: Math.round((pkg.baseCost + pkg.perStaffCost * staffCount) * era.I_era)
    }));

    const recommended = canRun && (stressSummary.avgStress >= 42 || stressSummary.stressedCount > 0);
    return {
      canRun,
      activeTrip,
      blockReason,
      cooldownWeeksLeft,
      outingsThisYear,
      maxPerYear: TEAM_BUILDING_CONFIG.maxPerYear,
      totalOutings: tb.totalOutings || 0,
      history: tb.history || [],
      packages,
      stressSummary,
      recommended,
      hasActiveProject: !!state.activeProject
    };
  }

  runTeamBuilding(packageId) {
    const state = this.store.getState();
    const status = this.getTeamBuildingStatus();
    if (!status.canRun) {
      return { ok: false, msg: status.blockReason };
    }

    const pkg = status.packages.find(p => p.id === packageId);
    if (!pkg) return { ok: false, msg: 'Không tìm thấy gói Team Building này.' };

    if (state.finance.cash < pkg.cost) {
      return { ok: false, msg: `Không đủ tiền mặt! Cần $${pkg.cost.toLocaleString()}.` };
    }

    state.finance.cash -= pkg.cost;

    const avgBefore = status.stressSummary.avgStress;
    const tb = state.studio.teamBuilding;
    const isSameYear = tb.lastYear === state.clock.year;
    tb.outingsThisYear = isSameYear ? (tb.outingsThisYear || 0) + 1 : 1;
    tb.lastYear = state.clock.year;
    tb.lastWeek = state.clock.totalWeeks;
    tb.totalOutings = (tb.totalOutings || 0) + 1;
    tb.activeTrip = {
      id: pkg.id,
      name: pkg.name,
      icon: pkg.icon,
      cost: pkg.cost,
      weeksLeft: pkg.weeks || 1,
      totalWeeks: pkg.weeks || 1,
      stressReduce: pkg.stressReduce,
      moraleGain: pkg.moraleGain,
      staminaGain: pkg.staminaGain,
      anxietyReduce: pkg.anxietyReduce,
      repGain: pkg.repGain,
      avgBefore
    };

    const msg = `${pkg.icon} Cả công ty lên đường đi "${pkg.name}" (${tb.activeTrip.totalWeeks} tuần • -$${pkg.cost.toLocaleString()})! Văn phòng tạm nghỉ đến khi đội ngũ trở về.`;
    this.project.addNote(msg, 'info');
    this.bus.emit('TOAST', { text: msg, kind: 'good' });
    this.bus.emit('STATE_CHANGED', state);
    return { ok: true, msg, pkg, trip: tb.activeTrip };
  }

  _finishTeamBuilding() {
    const state = this.store.getState();
    const tb = state.studio.teamBuilding;
    const trip = tb?.activeTrip;
    if (!trip) return;

    for (const s of state.staff) {
      s.stress = Math.max(0, Number(((Number(s.stress) || 0) - trip.stressReduce).toFixed(1)));
      s.consecutiveWorkWeeks = 0;
      s.morale = Math.min(100, (s.morale || 70) + trip.moraleGain);
      s.stamina = Math.min(100, (s.stamina || 70) + trip.staminaGain);
    }

    if (trip.anxietyReduce > 0 && (state.studio.anxiety || 0) > 0) {
      state.studio.anxiety = Math.max(0, Number((state.studio.anxiety - trip.anxietyReduce).toFixed(1)));
    }
    if (trip.repGain > 0) {
      state.studio.reputation = Math.min(100, (state.studio.reputation || 0) + trip.repGain);
    }

    const avgAfter = this.getStudioStressSummary().avgStress;
    tb.history = [
      {
        time: `T${state.clock.month}/${state.clock.year}`,
        name: trip.name,
        icon: trip.icon,
        cost: trip.cost,
        avgBefore: trip.avgBefore,
        avgAfter
      },
      ...(tb.history || [])
    ].slice(0, 10);
    tb.activeTrip = null;

    const msg = `${trip.icon} Cả công ty đã trở về sau "${trip.name}"! Stress TB ${trip.avgBefore}% → ${avgAfter}%, Hài lòng +${trip.moraleGain}%, Thể lực +${trip.staminaGain}%${trip.repGain ? `, +${trip.repGain} Uy tín` : ''}.`;
    this.project.addNote(msg, 'good');
    this.bus.emit('TOAST', { text: msg, kind: 'good' });
    this.bus.emit('CELEBRATE_OFFICE', {
      title: `${trip.icon} TRỞ VỀ SAU TEAM BUILDING! STRESS ${trip.avgBefore}% → ${avgAfter}%`,
      intensity: trip.id === 'grand_retreat' ? 2 : 1
    });
  }
}