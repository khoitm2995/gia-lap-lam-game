// src/core/Core.js (v1.2)
export function formatMoney(amount) {
  const sign = amount < 0 ? '-' : '';
  return `${sign}$${Math.abs(Math.round(amount)).toLocaleString('en-US')}`;
}

export class EventBus {
  constructor() {
    this.listeners = new Map();
  }
  on(event, handler) {
    if (!this.listeners.has(event)) this.listeners.set(event, new Set());
    this.listeners.get(event).add(handler);
    return () => this.listeners.get(event)?.delete(handler);
  }
  emit(event, payload) {
    const handlers = this.listeners.get(event);
    if (!handlers) return;
    for (const h of handlers) h(payload);
  }
}

export function createInitialState(difficulty = 'normal', dataPack) {
  return {
    meta: {
      schemaVersion: '1.2.0',
      difficulty,
      speed: 1,
      pausedByModal: false,
      gameOver: false
    },
    clock: {
      year: 1977,
      month: 1,
      week: 1,
      totalWeeks: 0,
      eraIndex: 0
    },
    finance: {
      cash: dataPack.erasConfig.starting_cash[difficulty],
      bankruptcyWeeks: 0,
      loans: [],
      lastMonthNet: 0
    },
    studio: {
      name: 'Pixel Forge Studio',
      officeLevel: 1,
      reputation: 10,
      fans: 50,
      gotyTrophies: 0,
      ownedDevKits: ['atari_2600'],
      discoveredCombos: {},
      ipSellCooldownYear: 0,
      lastThemeGenre: null,
      lastThemeGenreYear: 0
    },
    staff: [
      {
        id: 'emp_init_1',
        name: 'Minh Khôi',
        department: 'engineering',
        rank: 'E',
        stats: { code: 34, opt: 30, art: 10, design: 18, audio: 8, qa: 14 },
        cap: 50,
        morale: 85,
        stamina: 100,
        traits: ['clean_coder'],
        certifiedTechs: ['code_asm_6502'],
        yearsAtCompany: 0,
        salaryMult: 1.0,
        bondUntilYear: 0,
        training: null,
        deskSlot: 0
      },
      {
        id: 'emp_init_2',
        name: 'Ánh Mai',
        department: 'art',
        rank: 'E',
        stats: { code: 10, opt: 12, art: 35, design: 28, audio: 16, qa: 10 },
        cap: 50,
        morale: 85,
        stamina: 100,
        traits: ['creative'],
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
    activeContracts: [],
    availableContracts: [],
    releasedGames: [],
    currentNominations: null,
    gotyHistory: [],
    market: {
      platformShares: {},
      announcedPlatforms: ['atari_2600', 'apple_ii']
    },
    news: 'Chào mừng đến năm 1977! Thị trường Atari 2600 đang khởi đầu. Hãy tuyển thêm Designer và bắt tay làm tựa game đầu tiên!'
  };
}

const SAVE_KEY = 'pixel_studio_tycoon_mvp_v1';

export class Store {
  constructor(initialState, bus) {
    this.state = initialState;
    this.bus = bus;
  }
  getState() { return this.state; }
  save() {
    localStorage.setItem(SAVE_KEY, JSON.stringify(this.state));
    this.bus.emit('TOAST', { text: 'Đã lưu tiến độ trò chơi!', kind: 'good' });
  }
  load() {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return false;
    try {
      const parsed = JSON.parse(raw);
      const base = createInitialState(parsed?.meta?.difficulty || 'normal', {
        erasConfig: { starting_cash: { casual: 75000, normal: 35000, hardcore: 20000 } }
      });
      this.state = {
        ...base,
        ...parsed,
        meta: { ...base.meta, ...(parsed.meta || {}), pausedByModal: false },
        clock: { ...base.clock, ...(parsed.clock || {}) },
        finance: { ...base.finance, ...(parsed.finance || {}) },
        studio: { ...base.studio, ...(parsed.studio || {}) },
        market: { ...base.market, ...(parsed.market || {}) }
      };
      return true;
    } catch {
      return false;
    }
  }
  reset(freshState) {
    localStorage.removeItem(SAVE_KEY);
    this.state = freshState;
    this.bus.emit('STATE_CHANGED', this.state);
  }
}

const BASE_WEEK_MS = 2800; // 1x = 2.8 giây / tuần

export class GameLoop {
  constructor(store, sim, canvas) {
    this.store = store;
    this.sim = sim;
    this.canvas = canvas;
    this.lastTime = 0;
    this.accumulator = 0;
  }

  start() {
    this.lastTime = performance.now();
    const tick = (now) => {
      const dt = Math.min(100, now - this.lastTime);
      this.lastTime = now;
      const meta = this.store.getState().meta;
      const running = meta.speed > 0 && !meta.pausedByModal && !meta.gameOver;

      if (running) {
        const weekMs = BASE_WEEK_MS / meta.speed;
        this.accumulator += dt;
        let steps = 0;
        while (this.accumulator >= weekMs && steps < 2) {
          this.sim.stepWeek();
          this.accumulator -= weekMs;
          steps++;
        }
      }

      this.canvas.update(dt, running ? meta.speed : 0);
      this.canvas.render();
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }
}