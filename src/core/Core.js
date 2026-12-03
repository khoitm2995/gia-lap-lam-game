// src/core/Core.js (v2.2 — Trạng thái đặt tên công ty studioNamed + Mặc định 1 hệ máy atari_2600)
const SAVE_KEY = 'game_studio_sim_v1_save';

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

export function createInitialState(difficulty = 'normal', dataPack) {
  const cash = dataPack.erasConfig.starting_cash[difficulty] || 30000;
  return {
    meta: {
      version: '2.2.0',
      difficulty,
      speed: 0,
      pausedByModal: false,
      gameOver: false,
      studioNamed: false
    },
    clock: { year: 1977, month: 1, week: 1, eraIndex: 0, totalWeeks: 0 },
    studio: {
      name: 'Pixel Forge Studio',
      officeLevel: 1,
      fans: 120,
      reputation: 15,
      gotyTrophies: 0,
      ownedDevKits: ['atari_2600'],
      discoveredCombos: {},
      lastThemeGenre: null,
      lastThemeGenreYear: -99
    },
    finance: {
      cash,
      loans: [],
      bankruptcyWeeks: 0,
      lastMonthNet: 0
    },
    market: {
      platformShares: {},
      announcedPlatforms: ['atari_2600']
    },
    staff: [
      {
        id: 'emp_khoi',
        name: 'Khôi',
        department: 'engineering',
        rank: 'E',
        stats: { code: 34, opt: 30, art: 12, design: 24, audio: 10, qa: 18 },
        cap: 50,
        morale: 85,
        stamina: 100,
        traits: ['clean_coder'],
        certifiedTechs: ['code_asm_6502', 'code_basic'],
        yearsAtCompany: 1,
        salaryMult: 1.0,
        bondUntilYear: 0,
        training: null,
        deskSlot: 0
      },
      {
        id: 'emp_mai',
        name: 'Mai',
        department: 'art',
        rank: 'E',
        stats: { code: 10, opt: 15, art: 35, design: 28, audio: 22, qa: 16 },
        cap: 50,
        morale: 88,
        stamina: 100,
        traits: ['creative'],
        certifiedTechs: ['gfx_2bit_vector'],
        yearsAtCompany: 1,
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
    currentNominations: null,
    gotyHistory: [],
    logs: [
      {
        time: '1977 • T1/W1',
        kind: 'info',
        text: 'Khởi lập studio. Thời gian đang tạm dừng — bấm "Bắt Đầu" (1x/2x/4x) để chạy.'
      }
    ],
    news: '1977: Thị trường game gia đình bùng nổ với Atari 2600!'
  };
}

export class Store {
  constructor(initialState, bus) {
    this.state = initialState;
    this.bus = bus;
  }

  getState() {
    return this.state;
  }

  _normalizeState(raw, isFromStorage = false) {
    const base = createInitialState(raw?.meta?.difficulty || 'normal', {
      erasConfig: { starting_cash: { casual: 60000, normal: 30000, hardcore: 18000 } }
    });
    const studioNamed = raw?.meta?.studioNamed !== undefined
      ? Boolean(raw.meta.studioNamed)
      : (isFromStorage && Boolean(raw?.studio?.name));

    return {
      ...base,
      ...(raw || {}),
      meta: {
        ...base.meta,
        ...(raw?.meta || {}),
        speed: 0,
        pausedByModal: false,
        studioNamed
      },
      clock: { ...base.clock, ...(raw?.clock || {}) },
      studio: { ...base.studio, ...(raw?.studio || {}) },
      finance: { ...base.finance, ...(raw?.finance || {}) },
      market: { ...base.market, ...(raw?.market || {}) },
      staff: Array.isArray(raw?.staff) && raw.staff.length ? raw.staff : base.staff,
      candidates: Array.isArray(raw?.candidates) ? raw.candidates : [],
      releasedGames: Array.isArray(raw?.releasedGames) ? raw.releasedGames : [],
      availableContracts: Array.isArray(raw?.availableContracts) ? raw.availableContracts : [],
      activeContracts: Array.isArray(raw?.activeContracts) ? raw.activeContracts : [],
      gotyHistory: Array.isArray(raw?.gotyHistory) ? raw.gotyHistory : [],
      logs: Array.isArray(raw?.logs) ? raw.logs : base.logs
    };
  }

  save() {
    try {
      localStorage.setItem(SAVE_KEY, JSON.stringify(this.state));
      this.bus.emit('TOAST', { text: 'Đã lưu tiến trình studio!', kind: 'good' });
    } catch (err) {
      this.bus.emit('TOAST', { text: `Không thể lưu game: ${err.message}`, kind: 'warn' });
    }
  }

  load() {
    try {
      const rawStr = localStorage.getItem(SAVE_KEY);
      if (!rawStr) {
        this.state = this._normalizeState(this.state, false);
        return false;
      }
      const parsed = JSON.parse(rawStr);
      this.state = this._normalizeState(parsed, true);
      return true;
    } catch {
      this.state = this._normalizeState(this.state, false);
      return false;
    }
  }

  reset(newState) {
    this.state = this._normalizeState(newState, false);
    try {
      localStorage.removeItem(SAVE_KEY);
    } catch {
      // Bỏ qua nếu trình duyệt chặn localStorage
    }
    this.bus.emit('STATE_CHANGED', this.state);
  }
}

export class GameLoop {
  constructor(store, simEngine, officeCanvas) {
    this.store = store;
    this.sim = simEngine;
    this.canvas = officeCanvas;

    this.lastTime = 0;
    this.weekAccumulator = 0;
    this.rafId = null;
  }

  start() {
    if (this.rafId) return;
    this.lastTime = performance.now();
    const tick = (now) => {
      const dt = Math.min(100, Math.max(0, now - this.lastTime));
      this.lastTime = now;

      const state = this.store.getState();
      const speed = (state.meta.gameOver || state.meta.pausedByModal) ? 0 : (state.meta.speed || 0);

      if (speed > 0) {
        const weekInterval = 1100 / speed;
        this.weekAccumulator += dt;
        while (this.weekAccumulator >= weekInterval && !state.meta.pausedByModal && !state.meta.gameOver) {
          this.weekAccumulator -= weekInterval;
          this.sim.stepWeek();
          if (this.store.getState().meta.pausedByModal || this.store.getState().meta.gameOver) {
            break;
          }
        }
      }

      if (this.canvas && typeof this.canvas.update === 'function') {
        this.canvas.update(dt, speed);
      }
      if (this.canvas && typeof this.canvas.render === 'function') {
        this.canvas.render();
      }

      this.rafId = requestAnimationFrame(tick);
    };
    this.rafId = requestAnimationFrame(tick);
  }

  stop() {
    if (this.rafId) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
  }
}

export function formatMoney(amount) {
  const num = Number(amount) || 0;
  const sign = num < 0 ? '-' : '';
  return `${sign}$${Math.abs(Math.round(num)).toLocaleString('en-US')}`;
}