export function createInitialState(difficulty = 'normal', dataPack) {
  return {
    meta: {
      schemaVersion: '1.0.0',
      difficulty,
      speed: 1,              // 0 (Pause), 1, 2, 4
      pausedByModal: false   // Tự động đóng băng thời gian khi mở Popup Duyệt Đề xuất
    },
    clock: {
      year: 1977,
      month: 1,              // 1 - 12
      week: 1,               // 1 - 4 (1 năm = 48 tuần, dễ chia lương mỗi 4 tuần)
      totalWeeks: 0,
      eraIndex: 0            // Khớp eras.json (0 đến 6)
    },
    finance: {
      cash: dataPack.erasConfig.starting_cash[difficulty],
      bankruptcyWeeks: 0,    // Đếm lên tối đa 12 tuần nếu cash dưới 0
      loans: [],             // [{ id, principal, monthlyPayment, monthsLeft }]
      weeklyHistory: []      // Lưu 24 tuần gần nhất để vẽ biểu đồ dòng tiền
    },
    studio: {
      name: 'Pixel Forge Studio',
      officeLevel: 1,        // 1: Gara (4), 2: Thuê (12), 3: Cao ốc (30), 4: Campus (60)
      reputation: 10,        // 0 - 100
      fans: 0,
      gotyTrophies: 0,
      ownedDevKits: ['atari_2600'],
      discoveredCombos: {},  // Studio Wiki: { "Cyberpunk|rpg|Cốt truyện rẽ nhánh": "gold" }
      ipSellCooldownYear: 0
    },
    staff: [
      {
        id: 'emp_001',
        name: 'Minh Tuấn',
        department: 'engineering',
        rank: 'E',
        stats: { code: 34, opt: 28, art: 10, design: 15, audio: 5, qa: 12 },
        cap: 50,
        adaptability: 1.0,
        morale: 80,
        stamina: 100,
        traits: ['clean_coder'],
        certifiedTechs: ['code_asm_6502'],
        yearsAtCompany: 0,
        salaryMult: 1.0,
        bondUntilYear: 0,    // Training Bond chống săn đầu người
        training: null,      // { techId, weeksLeft } hoặc null nếu đang làm việc
        deskSlot: 0          // Vị trí bàn trên bản đồ Isometric
      }
    ],
    activeProject: null,     // Dự án game đang code (xem cấu trúc bên dưới)
    activeContracts: [],     // Các hợp đồng gia công đang nhận
    releasedGames: [],       // Danh sách game đã phát hành (chạy bán hàng tuần + xét GOTY)
    activePitches: [],       // Hàng đợi thẻ đề xuất chờ người chơi duyệt
    market: {
      platformShares: {},    // { atari_2600: 0.68, apple_ii: 0.22, ... } luôn chuẩn hóa tổng = 1.0
      rivalReleasesThisYear: []
    },
    newsFeed: []             // Các bản tin cảnh báo xu hướng chạy trên News Ticker
  };
}