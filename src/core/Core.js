// src/core/Core.js (v2.8.7 — Chỉnh nhịp thời gian 1x = 7 giây / tuần)
const SAVE_KEY = 'game_dev_sim_vn_save_v2';
export const WEEK_DURATION_MS = 7000; // 7 giây ngoài đời = 1 tuần ở tốc độ 1x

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
  save() {
    try {
      localStorage.setItem(SAVE_KEY, JSON.stringify(this.state));
      this.bus.emit('TOAST', { text: '💾 Đã lưu tiến trình công ty!', kind: 'good' });
    } catch (e) {
      this.bus.emit('TOAST', { text: 'Không thể lưu game vào trình duyệt.', kind: 'warn' });
    }
  }
  load() {
    try {
      const raw = localStorage.getItem(SAVE_KEY);
      if (!raw) return false;
      const parsed = JSON.parse(raw);
      if (parsed && parsed.clock && parsed.studio && parsed.finance) {
        this.state = parsed;
        return true;
      }
    } catch (e) {
      console.warn('Load save failed:', e);
    }
    return false;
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
        // Nếu sự kiện trong tuần bật Modal (GOTY, Đề xuất, Đầu năm...), dừng ngay lập tức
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
      studioNamed: false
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
      recentPitchIds: []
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