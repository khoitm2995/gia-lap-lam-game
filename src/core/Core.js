// src/core/Core.js
export class EventBus {
  constructor() {
    this.listeners = new Map();
  }
  on(event, fn) {
    if (!this.listeners.has(event)) this.listeners.set(event, []);
    this.listeners.get(event).push(fn);
  }
  emit(event, payload) {
    const fns = this.listeners.get(event);
    if (!fns) return;
    for (const fn of fns) fn(payload);
  }
}

export function createInitialState(difficulty = 'normal', dataPack = null) {
  const diffMult = difficulty === 'hard' ? 0.72 : difficulty === 'relaxed' ? 1.35 : 1.0;
  const startCash = Math.round(65000 * diffMult);
  const startYear = dataPack?.erasConfig?.eras?.[0]?.start_year || 1977;

  const starterStaff = [
    {
      id: 'emp_init_1',
      name: 'Nguyễn Minh Quân',
      department: 'engineering',
      rank: 'D',
      stats: { code: 44, opt: 38, art: 14, design: 22, audio: 12, qa: 18 },
      cap: 55,
      morale: 85,
      stamina: 100,
      traits: [],
      certifiedTechs: ['assembly_8bit', 'tile_2d_ppu'],
      yearsAtCompany: 0,
      salaryMult: 1.0,
      bondUntilYear: 0,
      training: null,
      deskSlot: 0
    },
    {
      id: 'emp_init_2',
      name: 'Trần Thu Hà',
      department: 'art',
      rank: 'D',
      stats: { code: 12, opt: 12, art: 45, design: 24, audio: 16, qa: 14 },
      cap: 55,
      morale: 85,
      stamina: 100,
      traits: [],
      certifiedTechs: ['pixel_16color'],
      yearsAtCompany: 0,
      salaryMult: 1.0,
      bondUntilYear: 0,
      training: null,
      deskSlot: 1
    },
    {
      id: 'emp_init_3',
      name: 'Lê Gia Bảo',
      department: 'design',
      rank: 'E',
      stats: { code: 16, opt: 14, art: 18, design: 38, audio: 20, qa: 22 },
      cap: 45,
      morale: 85,
      stamina: 100,
      traits: [],
      certifiedTechs: [],
      yearsAtCompany: 0,
      salaryMult: 1.0,
      bondUntilYear: 0,
      training: null,
      deskSlot: 2
    }
  ];

  return {
    meta: {
      version: '2.3.0',
      difficulty,
      speed: 0,
      pausedByModal: false,
      gameOver: false,
      needsCompanyName: true
    },
    clock: {
      year: startYear,
      month: 1,
      week: 1,
      totalWeeks: 0,
      eraIndex: 0
    },
    studio: {
      name: 'PixelForge Studio',
      officeLevel: 1,
      reputation: 15,
      fans: 120,
      gotyTrophies: 0,
      ownedDevKits: ['atari_2600', 'apple_ii'],
      usedCombos: {},
      discoveredCombos: {}
    },
    finance: {
      cash: startCash,
      loans: [],
      bankruptcyWeeks: 0,
      lastMonthNet: 0
    },
    market: {
      platformShares: {},
      hypeBoosts: {}
    },
    staff: starterStaff,
    candidates: [],
    activeProject: null,
    releasedGames: [],
    activeSales: [],
    availableContracts: [],
    activeContracts: [],
    gotyHistory: [],
    logs: [],
    bubbles: [],
    news: `Năm ${startYear}: Kỷ nguyên 8-Bit & Vi máy tính mở đầu! Thị trường đang khát game hành động và giải đố.`
  };
}

export class Store {
  constructor(initialState, bus) {
    this.state = initialState;
    this.bus = bus;
    this.storageKey = 'GAME_TYCOON_PRO_SAVE_V1';
  }

  getState() {
    if (!Array.isArray(this.state.bubbles)) {
      this.state.bubbles = [];
    }
    return this.state;
  }

  save() {
    try {
      localStorage.setItem(this.storageKey, JSON.stringify(this.state));
      this.bus.emit('TOAST', { text: 'Đã lưu tiến trình vào trình duyệt.', kind: 'good' });
    } catch (e) {
      this.bus.emit('TOAST', { text: 'Không thể lưu dữ liệu trình duyệt.', kind: 'warn' });
    }
  }

  load() {
    try {
      const raw = localStorage.getItem(this.storageKey);
      if (!raw) return false;
      const parsed = JSON.parse(raw);
      if (parsed && parsed.clock && parsed.studio) {
        const base = createInitialState(parsed.meta?.difficulty || 'normal');
        this.state = {
          ...base,
          ...parsed,
          bubbles: Array.isArray(parsed.bubbles) ? parsed.bubbles : [],
          logs: Array.isArray(parsed.logs) ? parsed.logs : [],
          staff: Array.isArray(parsed.staff) ? parsed.staff : base.staff,
          meta: {
            ...base.meta,
            ...(parsed.meta || {}),
            needsCompanyName: parsed.meta?.needsCompanyName ?? !(parsed.studio?.name)
          },
          studio: {
            ...base.studio,
            ...(parsed.studio || {}),
            name: parsed.studio?.name || 'PixelForge Studio'
          },
          clock: { ...base.clock, ...(parsed.clock || {}) },
          finance: { ...base.finance, ...(parsed.finance || {}) },
          market: { ...base.market, ...(parsed.market || {}) }
        };
        return true;
      }
    } catch (e) {
      console.warn('Save corrupted, starting fresh', e);
    }
    return false;
  }

  reset(newState) {
    this.state = {
      ...newState,
      bubbles: Array.isArray(newState?.bubbles) ? newState.bubbles : []
    };
    try {
      localStorage.removeItem(this.storageKey);
    } catch (e) {}
    this.bus.emit('STATE_CHANGED', this.state);
  }
}

export function formatMoney(n) {
  const sign = n < 0 ? '-' : '';
  return `${sign}$${Math.abs(Math.round(n)).toLocaleString('en-US')}`;
}

export class GameLoop {
  constructor(store, simEngine, canvasRenderer) {
    this.store = store;
    this.sim = simEngine;
    this.canvas = canvasRenderer;
    this.lastTime = 0;
    this.weekAccumulator = 0;
    this.rafId = null;
  }

  start() {
    const tick = (now) => {
      if (!this.lastTime) this.lastTime = now;
      const dt = Math.min(0.25, (now - this.lastTime) / 1000);
      this.lastTime = now;

      const st = this.store.getState();
      if (!st.meta.gameOver && !st.meta.pausedByModal && st.meta.speed > 0) {
        const secondsPerWeek = st.meta.speed === 1 ? 2.6 : st.meta.speed === 2 ? 1.3 : 0.65;
        this.weekAccumulator += dt;
        while (this.weekAccumulator >= secondsPerWeek) {
          this.weekAccumulator -= secondsPerWeek;
          this.sim.stepWeek();
        }
      }

      this.canvas.render(dt);
      this.rafId = requestAnimationFrame(tick);
    };
    this.rafId = requestAnimationFrame(tick);
  }
}