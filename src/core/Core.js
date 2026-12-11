// src/core/Core.js (v2.9.5 — Lưu ngầm silent + Tự động Migrate Save cũ + 1x = 7s/tuần)
const SAVE_KEY = 'game_dev_sim_vn_save_v2';
export const WEEK_DURATION_MS = 7000; // 7 giây ngoài đời = 1 tuần ở tốc độ 1x
export const SCHEMA_VERSION = 300;

export class EventBus {
  constructor() {
    this.listeners = new Map();
  }
  on(event, fn) {
    if (!this.listeners.has(event)) this.listeners.set(event, []);
    this.listeners.get(event).push(fn);
  }
  off(event, fn) {
    const arr = this.listeners.get(event);
    if (!arr) return;
    const idx = arr.indexOf(fn);
    if (idx !== -1) arr.splice(idx, 1);
  }
  emit(event, payload) {
    const arr = this.listeners.get(event);
    if (!arr) return;
    for (const fn of [...arr]) fn(payload);
  }
}

export class Store {
  constructor(initialState, bus) {
    this.state = initialState;
    this.bus = bus;
  }
  getState() {
    return this.state;
  }
  save(silent = false) {
    try {
      this.state.meta.schemaVersion = SCHEMA_VERSION;
      localStorage.setItem(SAVE_KEY, JSON.stringify(this.state));
      if (!silent) {
        this.bus.emit('TOAST', { text: '💾 Đã lưu tiến trình công ty!', kind: 'good' });
      }
    } catch (e) {
      if (!silent) {
        this.bus.emit('TOAST', { text: 'Không thể lưu game vào trình duyệt.', kind: 'warn' });
      }
    }
  }
  load() {
    try {
      const raw = localStorage.getItem(SAVE_KEY);
      if (!raw) return false;
      const parsed = JSON.parse(raw);
      if (parsed && parsed.clock && parsed.studio && parsed.finance) {
        this.state = this._migrateState(parsed, this.state);
        return true;
      }
    } catch (e) {
      console.warn('Load save failed:', e);
    }
    return false;
  }
  _migrateState(saved, base) {
    const staffList = Array.isArray(saved.staff) ? saved.staff : base.staff;
    const migratedStaff = staffList.map((s, idx) => ({
      id: s.id || `emp_mig_${idx}`,
      legendaryId: s.legendaryId || null,
      isLegendary: !!s.isLegendary,
      name: s.name || `Nhân viên #${idx + 1}`,
      gender: s.gender || 'male',
      department: s.department || 'engineering',
      rank: s.rank || 'E',
      cap: s.cap || 50,
      stats: {
        code: s.stats?.code ?? 15,
        opt: s.stats?.opt ?? 15,
        art: s.stats?.art ?? 15,
        design: s.stats?.design ?? 15,
        audio: s.stats?.audio ?? 15,
        qa: s.stats?.qa ?? 15
      },
      morale: s.morale ?? 80,
      stamina: s.stamina ?? 100,
      stress: Math.max(0, Math.min(100, Number(s.stress) || 0)),
      consecutiveWorkWeeks: Math.max(0, Number(s.consecutiveWorkWeeks) || 0),
      traits: Array.isArray(s.traits) ? s.traits : [],
      certifiedTechs: Array.isArray(s.certifiedTechs) ? s.certifiedTechs : [],
      yearsAtCompany: s.yearsAtCompany || 0,
      salaryMult: s.salaryMult || 1.0,
      bondUntilYear: s.bondUntilYear || 0,
      training: s.training || null,
      deskSlot: typeof s.deskSlot === 'number' ? s.deskSlot : idx
    }));

    return {
      ...base,
      ...saved,
      meta: {
        ...base.meta,
        ...(saved.meta || {}),
        pausedByModal: false,
        schemaVersion: SCHEMA_VERSION
      },
      clock: {
        ...base.clock,
        ...(saved.clock || {})
      },
      studio: {
        ...base.studio,
        ...(saved.studio || {}),
        ownedDevKits: Array.isArray(saved.studio?.ownedDevKits) ? saved.studio.ownedDevKits : base.studio.ownedDevKits,
        discoveredCombos: { ...(saved.studio?.discoveredCombos || {}) },
        anxiety: Number(saved.studio?.anxiety) || 0,
        recentPitchIds: Array.isArray(saved.studio?.recentPitchIds) ? saved.studio.recentPitchIds : [],
        teamBuilding: {
          lastWeek: typeof saved.studio?.teamBuilding?.lastWeek === 'number' ? saved.studio.teamBuilding.lastWeek : -999,
          lastYear: Number(saved.studio?.teamBuilding?.lastYear) || 0,
          outingsThisYear: Number(saved.studio?.teamBuilding?.outingsThisYear) || 0,
          totalOutings: Number(saved.studio?.teamBuilding?.totalOutings) || 0,
          activeTrip: saved.studio?.teamBuilding?.activeTrip || null,
          history: Array.isArray(saved.studio?.teamBuilding?.history) ? saved.studio.teamBuilding.history : []
        }
      },
      finance: {
        ...base.finance,
        ...(saved.finance || {}),
        loans: Array.isArray(saved.finance?.loans) ? saved.finance.loans : []
      },
      staff: migratedStaff,
      candidates: Array.isArray(saved.candidates) ? saved.candidates : [],
      activeProject: saved.activeProject || null,
      releasedGames: Array.isArray(saved.releasedGames) ? saved.releasedGames : [],
      availableContracts: Array.isArray(saved.availableContracts) ? saved.availableContracts : [],
      activeContracts: Array.isArray(saved.activeContracts) ? saved.activeContracts : [],
      market: {
        ...base.market,
        ...(saved.market || {}),
        platformShares: { ...(saved.market?.platformShares || {}) }
      },
      gotyHistory: Array.isArray(saved.gotyHistory) ? saved.gotyHistory : [],
      logs: Array.isArray(saved.logs) ? saved.logs : [],
      news: saved.news || base.news
    };
  }
  reset(newState) {
    localStorage.removeItem(SAVE_KEY);
    this.state = newState;
    this.bus.emit('STATE_CHANGED', this.state);
  }
}

export class GameLoop {
  constructor(store, sim, canvas) {
    this.store = store;
    this.sim = sim;
    this.canvas = canvas;
    this.running = false;
    this.lastTime = 0;
    this.weekAccum = 0;
    this._raf = this._raf.bind(this);
  }

  start() {
    if (this.running) return;
    this.running = true;
    this.lastTime = performance.now();
    requestAnimationFrame(this._raf);
  }

  stop() {
    this.running = false;
  }

  _raf(now) {
    if (!this.running) return;
    const dt = Math.min(100, Math.max(0, now - this.lastTime));
    this.lastTime = now;

    const st = this.store.getState();
    const effectiveSpeed = (st.meta.pausedByModal || st.meta.gameOver) ? 0 : (st.meta.speed || 0);

    if (effectiveSpeed > 0) {
      this.weekAccum += dt * effectiveSpeed;
      while (this.weekAccum >= WEEK_DURATION_MS) {
        this.weekAccum -= WEEK_DURATION_MS;
        this.sim.stepWeek();
        if (st.meta.pausedByModal || st.meta.gameOver) {
          this.weekAccum = 0;
          break;
        }
      }
    }

    this.canvas.update(dt, effectiveSpeed);
    this.canvas.render();
    requestAnimationFrame(this._raf);
  }
}

export function createInitialState(difficulty = 'normal', dataPack) {
  const startCash = dataPack?.erasConfig?.starting_cash?.[difficulty] ?? 30000;
  return {
    meta: {
      difficulty,
      speed: 0,
      pausedByModal: false,
      gameOver: false,
      studioNamed: false,
      schemaVersion: SCHEMA_VERSION
    },
    clock: {
      year: 1977,
      month: 1,
      week: 1,
      totalWeeks: 0,
      eraIndex: 0
    },
    studio: {
      name: 'Xưởng Game Việt',
      officeLevel: 1,
      fans: 0,
      reputation: 10,
      gotyTrophies: 0,
      ownedDevKits: ['atari_2600'],
      discoveredCombos: {},
      anxiety: 0,
      recentPitchIds: [],
      teamBuilding: {
        lastWeek: -999,
        lastYear: 0,
        outingsThisYear: 0,
        totalOutings: 0,
        activeTrip: null,
        history: []
      }
    },
    finance: {
      cash: startCash,
      loans: [],
      lastMonthNet: 0,
      bankruptcyWeeks: 0
    },
    staff: [
      {
        id: 'emp_founder_1',
        legendaryId: null,
        isLegendary: false,
        name: 'Khôi',
        gender: 'male',
        department: 'engineering',
        rank: 'E',
        cap: 50,
        stats: { code: 36, opt: 34, art: 14, design: 22, audio: 12, qa: 18 },
        morale: 88,
        stamina: 100,
        stress: 0,
        consecutiveWorkWeeks: 0,
        traits: [],
        certifiedTechs: ['code_asm_6502'],
        yearsAtCompany: 0,
        salaryMult: 1.0,
        bondUntilYear: 0,
        training: null,
        deskSlot: 0
      },
      {
        id: 'emp_founder_2',
        legendaryId: null,
        isLegendary: false,
        name: 'Mai',
        gender: 'female',
        department: 'art',
        rank: 'E',
        cap: 50,
        stats: { code: 12, opt: 12, art: 36, design: 24, audio: 16, qa: 14 },
        morale: 88,
        stamina: 100,
        stress: 0,
        consecutiveWorkWeeks: 0,
        traits: [],
        certifiedTechs: ['gfx_2bit_vector'],
        yearsAtCompany: 0,
        salaryMult: 1.0,
        bondUntilYear: 0,
        training: null,
        deskSlot: 1
      }
    ],
    candidates: [],
    activeProject: null,
    releasedGames: [],
    availableContracts: [],
    activeContracts: [],
    market: {
      platformShares: {}
    },
    gotyHistory: [],
    logs: [],
    news: 'Năm 1977: Ngành công nghiệp game 8-bit vừa chớm nở. Hãy tạo tựa game đầu tiên của công ty!'
  };
}

export function formatMoney(amount) {
  const num = Math.round(Number(amount) || 0);
  if (num < 0) return `-$${Math.abs(num).toLocaleString()}`;
  return `$${num.toLocaleString()}`;
}