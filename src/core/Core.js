export function createInitialState(difficulty = 'normal', dataPack) {
  const cash = dataPack.erasConfig.starting_cash[difficulty] || 30000;
  return {
    meta: {
      version: '1.8.0',
      difficulty,
      speed: 0,
      pausedByModal: false,
      gameOver: false
    },
    clock: { year: 1977, month: 1, week: 1, eraIndex: 0, totalWeeks: 0 },
    studio: {
      name: 'Khôi & Mai Studio',
      officeLevel: 1,
      fans: 120,
      reputation: 15,
      gotyTrophies: 0,
      ownedDevKits: ['atari_2600', 'apple_ii'],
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
        type: 'info',
        text: 'Khởi lập studio. Thời gian đang tạm dừng — bấm "Bắt Đầu" (1x/2x/4x) để chạy.'
      }
    ],
    news: '1977: Thị trường game gia đình bùng nổ với Atari 2600 và Apple II!'
  };
}