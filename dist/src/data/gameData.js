// src/data/gameData.js (v3.2.3 — Mốc Giới hạn 40→100 (+10/bậc) • 50 Chủ đề • 20 Thể loại • 22 Cơ chế • 6 Marketing)
export const DATA_PACK = {
  erasConfig: {
    starting_cash: { casual: 60000, normal: 30000, hardcore: 18000 },
    eras: [
      { id: 'era_1', index: 0, name: 'GĐ 1: Khai hoang 8-bit', start_year: 1977, end_year: 1984, I_era: 1.0, P_era: 20, T_era: 180, M_era: 15500, unlocked_scales: ['indie'] },
      { id: 'era_2', index: 1, name: 'GĐ 2: Hoàng kim Pixel', start_year: 1985, end_year: 1993, I_era: 1.5, P_era: 35, T_era: 420, M_era: 92000, unlocked_scales: ['indie', 'aa'] },
      { id: 'era_3', index: 2, name: 'GĐ 3: Cách mạng 3D', start_year: 1994, end_year: 2005, I_era: 2.3, P_era: 45, T_era: 980, M_era: 285000, unlocked_scales: ['indie', 'aa', 'aaa'] },
      { id: 'era_4', index: 3, name: 'GĐ 4: HD, Mobile & DLC', start_year: 2006, end_year: 2015, I_era: 3.5, P_era: 55, T_era: 2200, M_era: 620000, unlocked_scales: ['indie', 'aa', 'aaa'] },
      { id: 'era_5', index: 4, name: 'GĐ 5: Hybrid & VR', start_year: 2016, end_year: 2022, I_era: 4.8, P_era: 60, T_era: 4600, M_era: 1100000, unlocked_scales: ['indie', 'aa', 'aaa'] },
      { id: 'era_6', index: 5, name: 'GĐ 6: Khủng hoảng AAA & XR', start_year: 2023, end_year: 2026, I_era: 6.5, P_era: 70, T_era: 8000, M_era: 1500000, unlocked_scales: ['indie', 'aa', 'aaa'] },
      { id: 'era_7', index: 6, name: 'GĐ 7: Endgame Tương lai', start_year: 2027, end_year: 9999, I_era: 6.5, P_era: 75, T_era: 8500, M_era: 1850000, unlocked_scales: ['indie', 'aa', 'aaa'] }
    ]
  },

  rankConfig: {
    F: { cap: 40,  baseSalary: 520,   signingBonus: 300 },
    E: { cap: 50,  baseSalary: 820,   signingBonus: 800 },
    D: { cap: 60,  baseSalary: 1250,  signingBonus: 2000 },
    C: { cap: 70,  baseSalary: 1950,  signingBonus: 5500 },
    B: { cap: 80,  baseSalary: 3100,  signingBonus: 14000 },
    A: { cap: 90,  baseSalary: 5000,  signingBonus: 35000 },
    S: { cap: 100, baseSalary: 8500,  signingBonus: 90000 }
  },

  traitsConfig: [
    // Tầng 1: Nền tảng (Mở từ Bậc F+)
    { id: 'iron_stamina', name: 'Thể Lực Bền Bỉ', tier: 1, minRank: 'F', departments: ['engineering', 'art', 'design', 'audio', 'qa'], trainCost: 3800, trainWeeks: 3, desc: 'Giảm 50% hao thể lực khi làm việc & +20% AP Đào não.' },
    { id: 'fast_learner', name: 'Học Nhanh Hiểu Rộng', tier: 1, minRank: 'F', departments: ['engineering', 'art', 'design', 'audio', 'qa'], trainCost: 4000, trainWeeks: 3, desc: 'Giảm 30% thời gian học & +8% năng suất làm dự án/gia công.' },
    { id: 'clean_coder', name: 'Code Sạch', tier: 1, minRank: 'F', maxStack: 2, departments: ['engineering'], trainCost: 4500, trainWeeks: 4, desc: 'Giảm 22% Bug (tối đa 35% khi có 2 người) & giảm ô Tắc nghẽn.' },
    { id: 'bug_slayer', name: 'Săn Bug Thiện Chiến', tier: 1, minRank: 'F', departments: ['qa', 'engineering'], trainCost: 4500, trainWeeks: 4, desc: 'Dọn Bug nhanh hơn +35% & giảm 50% AP phá Mảnh Tắc nghẽn.' },
    { id: 'acoustic_maestro', name: 'Nhạc Trưởng Hòa Âm', tier: 1, minRank: 'F', departments: ['audio'], trainCost: 4500, trainWeeks: 4, desc: '+22% điểm Âm thanh mỗi tuần & +5 Thu hút khởi đầu dự án.' },

    // Tầng 2: Chuyên sâu (Mở từ Bậc D+)
    { id: 'creative', name: 'Sáng Tạo Đột Phá', tier: 2, minRank: 'D', departments: ['art', 'design'], trainCost: 4800, trainWeeks: 4, desc: '+18% điểm Đồ họa & Thiết kế, tăng tỷ lệ Mảnh Vàng & Tia chớp.' },
    { id: 'team_inspirer', name: 'Truyền Lửa Đội Ngũ', tier: 2, minRank: 'D', maxStack: 3, departments: ['engineering', 'art', 'design', 'audio', 'qa'], trainCost: 4200, trainWeeks: 4, desc: '+3 Hài lòng/tháng & giảm 0.5% Hoang mang/tuần (tối đa 3 người).' },
    { id: 'hype_builder', name: 'Chuyên Gia Truyền Thông', tier: 2, minRank: 'D', departments: ['qa', 'design'], trainCost: 4600, trainWeeks: 4, desc: 'QA tăng Thu hút gấp đôi, +8 Thu hút đầu dự án & buff Marketing.' },
    { id: 'opt_master', name: 'Bậc Thầy Tối Ưu', tier: 2, minRank: 'D', departments: ['engineering'], trainCost: 5000, trainWeeks: 4, desc: '+12 Độ Êm VR & giảm 20% Bug trên hệ máy khó.' },
    { id: 'qa_perfectionist', name: 'Kiểm Định Khắt Khe', tier: 2, minRank: 'D', departments: ['qa'], trainCost: 4800, trainWeeks: 4, desc: 'Dọn Bug +20% & +0.25 điểm Kỹ thuật (TB) khi ra mắt.' },

    // Tầng 3: Tinh hoa (Mở từ Bậc C+)
    { id: 'algo_genius', name: 'Thiên Tài Thuật Toán', tier: 3, minRank: 'C', departments: ['engineering'], trainCost: 5500, trainWeeks: 5, desc: '+20% điểm Lập trình mỗi tuần & +15% tốc độ làm gia công.' },
    { id: 'pixel_artisan', name: 'Nghệ Nhân Mỹ Thuật', tier: 3, minRank: 'C', departments: ['art'], trainCost: 5200, trainWeeks: 5, desc: '+22% điểm Đồ họa mỗi tuần & +0.25 điểm Kỹ thuật (TB) khi ra mắt.' },
    { id: 'trend_setter', name: 'Bắt Trend Thị Trường', tier: 3, minRank: 'C', departments: ['design'], trainCost: 5200, trainWeeks: 5, desc: '+20% điểm Thiết kế mỗi tuần & +0.25 điểm Thị hiếu (GP) khi ra mắt.' },
    { id: 'narrative_architect', name: 'Kiến Trúc Sư Cốt Truyện', tier: 3, minRank: 'C', departments: ['design'], trainCost: 5000, trainWeeks: 4, desc: '+15% điểm Thiết kế mỗi tuần & +0.30 điểm Cốt truyện (SC) khi ra mắt.' },
    { id: 'sound_wizard', name: 'Phù Thủy Âm Thanh', tier: 3, minRank: 'C', departments: ['audio', 'design'], trainCost: 4800, trainWeeks: 4, desc: '+25% điểm Âm thanh mỗi tuần & +0.25 điểm Cốt truyện (SC) khi ra mắt.' }
  ],

  legendaryStaff: [
    {
      id: 'leg_minh_8bit',
      name: '★ Kiến trúc sư 8-bit Minh Quân',
      department: 'engineering',
      rank: 'A',
      cap: 90,
      unlock_year: 1979,
      stats: { code: 84, opt: 88, art: 25, design: 55, audio: 30, qa: 62 },
      traits: ['clean_coder', 'iron_stamina'],
      certifiedTechs: ['code_asm_6502', 'code_basic'],
      salaryMult: 1.25
    },
    {
      id: 'leg_shigeru_des',
      name: '★ Bậc thầy Thiết kế Kenji Sato',
      department: 'design',
      rank: 'S',
      cap: 100,
      unlock_year: 1983,
      stats: { code: 35, opt: 30, art: 72, design: 94, audio: 65, qa: 50 },
      traits: ['creative', 'team_inspirer'],
      certifiedTechs: ['design_arcade_loop'],
      salaryMult: 1.35
    },
    {
      id: 'leg_koji_audio',
      name: '★ Nhạc sĩ Chiptune Nobuo T.',
      department: 'audio',
      rank: 'S',
      cap: 100,
      unlock_year: 1987,
      stats: { code: 20, opt: 20, art: 40, design: 68, audio: 95, qa: 35 },
      traits: ['sound_wizard', 'acoustic_maestro'],
      certifiedTechs: ['audio_8bit_chiptune'],
      salaryMult: 1.25
    },
    {
      id: 'leg_carmack_3d',
      name: '★ Pháp sư Engine 3D John C.',
      department: 'engineering',
      rank: 'S',
      cap: 100,
      unlock_year: 1993,
      stats: { code: 96, opt: 98, art: 30, design: 55, audio: 25, qa: 75 },
      traits: ['clean_coder', 'algo_genius'],
      certifiedTechs: ['code_c_16bit', 'code_cpp_3d', 'code_directx'],
      salaryMult: 1.45
    },
    {
      id: 'leg_linh_art',
      name: '★ Giám đốc Mỹ thuật Hạ Linh',
      department: 'art',
      rank: 'A',
      cap: 90,
      unlock_year: 1996,
      stats: { code: 28, opt: 25, art: 88, design: 74, audio: 45, qa: 40 },
      traits: ['creative', 'pixel_artisan'],
      certifiedTechs: ['gfx_16bit_parallax', 'gfx_lowpoly_3d'],
      salaryMult: 1.25
    },
    {
      id: 'leg_kojima_story',
      name: '★ Đạo diễn Cốt truyện Hideo K.',
      department: 'design',
      rank: 'S',
      cap: 100,
      unlock_year: 2000,
      stats: { code: 40, opt: 35, art: 78, design: 96, audio: 82, qa: 55 },
      traits: ['narrative_architect', 'trend_setter'],
      certifiedTechs: ['design_arcade_loop', 'design_level_narrative', 'design_3d_camera_ux'],
      salaryMult: 1.40
    },
    {
      id: 'leg_tuan_qa',
      name: '★ Thợ săn Bug Huyền thoại Quốc Tuấn',
      department: 'qa',
      rank: 'A',
      cap: 90,
      unlock_year: 2005,
      stats: { code: 60, opt: 70, art: 30, design: 52, audio: 25, qa: 88 },
      traits: ['bug_slayer', 'qa_perfectionist'],
      certifiedTechs: ['qa_manual_testing', 'qa_automated_script'],
      salaryMult: 1.20
    },
    {
      id: 'leg_elena_shader',
      name: '★ Chuyên gia Đồ họa HD Elena V.',
      department: 'art',
      rank: 'S',
      cap: 100,
      unlock_year: 2011,
      stats: { code: 55, opt: 60, art: 95, design: 70, audio: 40, qa: 50 },
      traits: ['pixel_artisan', 'iron_stamina'],
      certifiedTechs: ['gfx_hd_shader', 'gfx_pbr_1080p'],
      salaryMult: 1.35
    },
    {
      id: 'leg_alex_vr',
      name: '★ Tiên phong Thực tế Ảo Alex R.',
      department: 'engineering',
      rank: 'S',
      cap: 100,
      unlock_year: 2016,
      stats: { code: 92, opt: 94, art: 48, design: 68, audio: 40, qa: 72 },
      traits: ['opt_master', 'bug_slayer'],
      certifiedTechs: ['code_modern_x86', 'vr_6dof_90fps'],
      salaryMult: 1.40
    },
    {
      id: 'leg_vu_xr',
      name: '★ Kiến trúc sư Spatial XR Hoàng Vũ',
      department: 'engineering',
      rank: 'S',
      cap: 100,
      unlock_year: 2023,
      stats: { code: 95, opt: 96, art: 55, design: 72, audio: 45, qa: 80 },
      traits: ['opt_master', 'team_inspirer'],
      certifiedTechs: ['code_lowlevel_api', 'vr_mobile_xr', 'vr_spatial_mr'],
      salaryMult: 1.45
    }
  ],

  officeLevels: [
    {
      level: 1, name: 'Nhà kho / Gara', maxStaff: 5, baseRent: 800, baseUtilities: 250, upgradeCost: 0,
      buffs: { staminaRecoveryBonus: 0, anxietyDecayBonus: 0, moraleMonthlyBonus: 0, apRateMult: 1.0 },
      buffDesc: 'Không gian khởi nghiệp cơ bản.'
    },
    {
      level: 2, name: 'Văn phòng Thuê', maxStaff: 15, baseRent: 2600, baseUtilities: 800, upgradeCost: 48000,
      buffs: { staminaRecoveryBonus: 5, anxietyDecayBonus: 0.2, moraleMonthlyBonus: 0, apRateMult: 1.0 },
      buffDesc: 'Mở khóa làm game Trung (AA) sớm • +5 Thể lực hồi/tuần nghỉ • Giảm Hoang mang +0.2%/tuần.'
    },
    {
      level: 3, name: 'Tầng Cao ốc', maxStaff: 30, baseRent: 14000, baseUtilities: 4200, upgradeCost: 380000,
      buffs: { staminaRecoveryBonus: 10, anxietyDecayBonus: 0.6, moraleMonthlyBonus: 2, apRateMult: 1.05 },
      buffDesc: 'Mở khóa làm game Lớn (AAA) sớm • +10 Thể lực hồi/tuần • Giảm Hoang mang +0.6%/tuần • +2 Hài lòng/tháng • +5% AP Đào não.'
    },
    {
      level: 4, name: 'Studio Campus', maxStaff: 60, baseRent: 48000, baseUtilities: 15000, upgradeCost: 1800000,
      buffs: { staminaRecoveryBonus: 15, anxietyDecayBonus: 1.2, moraleMonthlyBonus: 4, apRateMult: 1.12 },
      buffDesc: '+15 Thể lực hồi/tuần • Giảm Hoang mang +1.2%/tuần • +4 Hài lòng/tháng • +12% AP Đào não.'
    }
  ],

  techTree: [
    { id: 'code_asm_6502', branch: 'code', name: 'Assembly 6502/6507', unlock_year: 1977, prerequisites: [], base_cost: 2800, weeks: 3, difficulty_mult: 1.0, department: 'engineering' },
    { id: 'code_basic', branch: 'code', name: 'BASIC & Machine Code', unlock_year: 1978, prerequisites: [], base_cost: 2600, weeks: 3, difficulty_mult: 0.9, department: 'engineering' },
    { id: 'code_z80_68k', branch: 'code', name: 'Z80 & Motorola 68000', unlock_year: 1988, prerequisites: ['code_asm_6502'], base_cost: 6000, weeks: 4, difficulty_mult: 1.1, department: 'engineering' },
    { id: 'code_c_16bit', branch: 'code', name: '16-bit C & ARM C', unlock_year: 1989, prerequisites: ['code_asm_6502'], base_cost: 6500, weeks: 4, difficulty_mult: 1.0, department: 'engineering' },
    { id: 'code_dual_sh2', branch: 'code', name: 'Dual-SH2 / Custom RISC', unlock_year: 1994, prerequisites: ['code_z80_68k'], base_cost: 11500, weeks: 6, difficulty_mult: 1.8, department: 'engineering' },
    { id: 'code_cpp_3d', branch: 'code', name: 'C++ & Toán học 3D', unlock_year: 1994, prerequisites: ['code_c_16bit'], base_cost: 8000, weeks: 5, difficulty_mult: 1.3, department: 'engineering' },
    { id: 'code_directx', branch: 'code', name: 'C++ & DirectX API', unlock_year: 1995, prerequisites: ['code_cpp_3d'], base_cost: 7500, weeks: 4, difficulty_mult: 1.1, department: 'engineering' },
    { id: 'code_ee_vector', branch: 'code', name: 'C++ Emotion Engine', unlock_year: 2000, prerequisites: ['code_cpp_3d'], base_cost: 9500, weeks: 5, difficulty_mult: 1.4, department: 'engineering' },
    { id: 'code_mobile_arm', branch: 'code', name: 'Mobile ARM / Touch SDK', unlock_year: 2004, prerequisites: ['code_c_16bit'], base_cost: 6500, weeks: 4, difficulty_mult: 1.0, department: 'engineering' },
    { id: 'code_cell_multicore', branch: 'code', name: 'Multi-core Cell C++', unlock_year: 2006, prerequisites: ['code_ee_vector'], base_cost: 13000, weeks: 8, difficulty_mult: 1.9, department: 'engineering' },
    { id: 'code_modern_x86', branch: 'code', name: 'Modern C++ / C# Engine', unlock_year: 2010, prerequisites: ['code_directx'], base_cost: 8500, weeks: 4, difficulty_mult: 1.1, department: 'engineering' },
    { id: 'code_lowlevel_api', branch: 'code', name: 'C++20 & Vulkan/DX12', unlock_year: 2020, prerequisites: ['code_modern_x86'], base_cost: 11000, weeks: 6, difficulty_mult: 1.5, department: 'engineering' },

    { id: 'gfx_2bit_vector', branch: 'graphics', name: '2-bit Block & Vector', unlock_year: 1977, prerequisites: [], base_cost: 2400, weeks: 2, difficulty_mult: 0.9, department: 'art' },
    { id: 'gfx_8bit_tile', branch: 'graphics', name: '8-bit Tilemap & Sprite', unlock_year: 1982, prerequisites: ['gfx_2bit_vector'], base_cost: 5000, weeks: 3, difficulty_mult: 1.0, department: 'art' },
    { id: 'gfx_16bit_parallax', branch: 'graphics', name: '16-bit Parallax & 32-bit Pixel', unlock_year: 1988, prerequisites: ['gfx_8bit_tile'], base_cost: 6500, weeks: 4, difficulty_mult: 1.1, department: 'art' },
    { id: 'gfx_lowpoly_3d', branch: 'graphics', name: 'Low-Poly 3D & Texture', unlock_year: 1994, prerequisites: ['gfx_16bit_parallax'], base_cost: 9000, weeks: 5, difficulty_mult: 1.4, department: 'art' },
    { id: 'gfx_highpoly_3d', branch: 'graphics', name: 'High-Poly 3D & Particle', unlock_year: 2000, prerequisites: ['gfx_lowpoly_3d'], base_cost: 8500, weeks: 4, difficulty_mult: 1.2, department: 'art' },
    { id: 'gfx_mobile_opt', branch: 'graphics', name: 'Đồ họa Cảm ứng & Tối ưu Pin', unlock_year: 2004, prerequisites: ['gfx_16bit_parallax'], base_cost: 6000, weeks: 3, difficulty_mult: 1.0, department: 'art' },
    { id: 'gfx_hd_shader', branch: 'graphics', name: 'HD 720p & Shader', unlock_year: 2005, prerequisites: ['gfx_highpoly_3d'], base_cost: 9500, weeks: 5, difficulty_mult: 1.3, department: 'art' },
    { id: 'gfx_pbr_1080p', branch: 'graphics', name: 'Full HD PBR & Dynamic Res', unlock_year: 2010, prerequisites: ['gfx_hd_shader'], base_cost: 10000, weeks: 5, difficulty_mult: 1.3, department: 'art' },
    { id: 'gfx_4k_raytracing', branch: 'graphics', name: '4K, Ray Tracing & AI Upscale', unlock_year: 2020, prerequisites: ['gfx_pbr_1080p'], base_cost: 12500, weeks: 6, difficulty_mult: 1.5, department: 'art' },

    { id: 'vr_stereo_basic', branch: 'vr_xr', name: 'Stereoscopic 3D Sơ khai', unlock_year: 1995, prerequisites: ['code_cpp_3d'], base_cost: 7000, weeks: 4, difficulty_mult: 1.4, department: 'engineering' },
    { id: 'vr_6dof_90fps', branch: 'vr_xr', name: 'OpenVR, 6DoF & 90 FPS', unlock_year: 2016, prerequisites: ['code_modern_x86'], base_cost: 10500, weeks: 5, difficulty_mult: 1.5, department: 'engineering' },
    { id: 'vr_mobile_xr', branch: 'vr_xr', name: 'Standalone Mobile XR', unlock_year: 2020, prerequisites: ['vr_6dof_90fps'], base_cost: 9500, weeks: 5, difficulty_mult: 1.4, department: 'engineering' },
    { id: 'vr_spatial_mr', branch: 'vr_xr', name: 'Foveated Render & Mixed Reality', unlock_year: 2023, prerequisites: ['vr_mobile_xr'], base_cost: 13500, weeks: 6, difficulty_mult: 1.6, department: 'engineering' },

    { id: 'audio_8bit_chiptune', branch: 'audio', name: 'Chiptune 8-bit & SFX', unlock_year: 1977, prerequisites: [], base_cost: 2300, weeks: 2, difficulty_mult: 1.0, department: 'audio', outputBonus: 0.12 },
    { id: 'audio_16bit_midi', branch: 'audio', name: 'MIDI & FM Synth 16-bit', unlock_year: 1988, prerequisites: ['audio_8bit_chiptune'], base_cost: 5200, weeks: 3, difficulty_mult: 1.1, department: 'audio', outputBonus: 0.15 },
    { id: 'audio_cd_3d', branch: 'audio', name: 'Âm thanh CD & 3D Surround', unlock_year: 1995, prerequisites: ['audio_16bit_midi'], base_cost: 7500, weeks: 4, difficulty_mult: 1.2, department: 'audio', outputBonus: 0.18 },
    { id: 'audio_dolby_spatial', branch: 'audio', name: 'Dolby Atmos & Spatial Audio', unlock_year: 2008, prerequisites: ['audio_cd_3d'], base_cost: 9800, weeks: 5, difficulty_mult: 1.3, department: 'audio', outputBonus: 0.22 },
    { id: 'audio_adaptive_ai', branch: 'audio', name: 'Âm thanh Tương tác Động (Adaptive AI)', unlock_year: 2018, prerequisites: ['audio_dolby_spatial'], base_cost: 12000, weeks: 5, difficulty_mult: 1.35, department: 'audio', outputBonus: 0.26 },

    { id: 'design_arcade_loop', branch: 'design', name: 'Vòng lặp Arcade & Cân bằng', unlock_year: 1977, prerequisites: [], base_cost: 2400, weeks: 2, difficulty_mult: 1.0, department: 'design', outputBonus: 0.12 },
    { id: 'design_level_narrative', branch: 'design', name: 'Thiết kế Màn chơi & Cốt truyện', unlock_year: 1986, prerequisites: ['design_arcade_loop'], base_cost: 5400, weeks: 3, difficulty_mult: 1.1, department: 'design', outputBonus: 0.15 },
    { id: 'design_3d_camera_ux', branch: 'design', name: 'Camera 3D & Trải nghiệm UX', unlock_year: 1999, prerequisites: ['design_level_narrative'], base_cost: 7800, weeks: 4, difficulty_mult: 1.2, department: 'design', outputBonus: 0.18 },
    { id: 'design_liveops_systems', branch: 'design', name: 'Hệ thống Thế giới Mở & LiveOps', unlock_year: 2012, prerequisites: ['design_3d_camera_ux'], base_cost: 10200, weeks: 5, difficulty_mult: 1.3, department: 'design', outputBonus: 0.22 },

    { id: 'qa_manual_testing', branch: 'qa', name: 'Quy trình Kiểm thử Thủ công', unlock_year: 1977, prerequisites: [], base_cost: 2200, weeks: 2, difficulty_mult: 1.0, department: 'qa', outputBonus: 0.15 },
    { id: 'qa_automated_script', branch: 'qa', name: 'Kiểm thử Tự động (Automated QA)', unlock_year: 1992, prerequisites: ['qa_manual_testing'], base_cost: 6200, weeks: 3, difficulty_mult: 1.15, department: 'qa', outputBonus: 0.20 },
    { id: 'qa_telemetry_stress', branch: 'qa', name: 'Đo đạc Telemetry & Stress Test', unlock_year: 2006, prerequisites: ['qa_automated_script'], base_cost: 8800, weeks: 4, difficulty_mult: 1.25, department: 'qa', outputBonus: 0.25 },
    { id: 'qa_cloud_anticheat', branch: 'qa', name: 'Kiểm thử Đám mây & Chống Gian lận', unlock_year: 2021, prerequisites: ['qa_telemetry_stress'], base_cost: 11500, weeks: 5, difficulty_mult: 1.3, department: 'qa', outputBonus: 0.28 }
  ],

  platforms: [
    { id: 'atari_2600', name: 'Atari 2600', category: 'console', release_year: 1977, peak_year: 1982, discontinued_year: 1986, successor_id: 'nes', peak_market_share: 0.68, dev_kit_cost: 4000, net_margin: 0.25, dev_difficulty: 1.0, strict_qa: false, is_vr: false, req_code_tech: 'code_asm_6502', req_gfx_tech: 'gfx_2bit_vector', req_vr_tech: null },
    { id: 'apple_ii', name: 'Apple II', category: 'pc', release_year: 1978, peak_year: 1984, discontinued_year: 1991, successor_id: 'pc_win95', peak_market_share: 0.22, dev_kit_cost: 3000, net_margin: 0.55, dev_difficulty: 0.9, strict_qa: false, is_vr: false, req_code_tech: 'code_basic', req_gfx_tech: 'gfx_2bit_vector', req_vr_tech: null },
    { id: 'commodore_64', name: 'Commodore 64', category: 'pc', release_year: 1982, peak_year: 1986, discontinued_year: 1993, successor_id: 'pc_win95', peak_market_share: 0.24, dev_kit_cost: 5500, net_margin: 0.55, dev_difficulty: 0.95, strict_qa: false, is_vr: false, req_code_tech: 'code_basic', req_gfx_tech: 'gfx_8bit_tile', req_vr_tech: null },
    { id: 'nes', name: 'Nintendo NES', category: 'console', release_year: 1983, peak_year: 1989, discontinued_year: 1994, successor_id: 'snes', peak_market_share: 0.62, dev_kit_cost: 12000, net_margin: 0.28, dev_difficulty: 1.0, strict_qa: true, is_vr: false, req_code_tech: 'code_asm_6502', req_gfx_tech: 'gfx_8bit_tile', req_vr_tech: null },
    { id: 'sega_genesis', name: 'Sega Genesis', category: 'console', release_year: 1988, peak_year: 1993, discontinued_year: 1997, successor_id: 'sega_saturn', peak_market_share: 0.26, dev_kit_cost: 22000, net_margin: 0.28, dev_difficulty: 1.1, strict_qa: false, is_vr: false, req_code_tech: 'code_z80_68k', req_gfx_tech: 'gfx_16bit_parallax', req_vr_tech: null },
    { id: 'game_boy', name: 'Game Boy', category: 'handheld', release_year: 1989, peak_year: 1997, discontinued_year: 2002, successor_id: 'gba', peak_market_share: 0.24, dev_kit_cost: 15000, net_margin: 0.30, dev_difficulty: 1.0, strict_qa: true, is_vr: false, req_code_tech: 'code_z80_68k', req_gfx_tech: 'gfx_8bit_tile', req_vr_tech: null },
    { id: 'snes', name: 'Super Nintendo (SNES)', category: 'console', release_year: 1990, peak_year: 1994, discontinued_year: 1998, successor_id: 'n64', peak_market_share: 0.38, dev_kit_cost: 28000, net_margin: 0.28, dev_difficulty: 1.05, strict_qa: true, is_vr: false, req_code_tech: 'code_c_16bit', req_gfx_tech: 'gfx_16bit_parallax', req_vr_tech: null },

    { id: 'ps1', name: 'PlayStation 1', category: 'console', release_year: 1994, peak_year: 1998, discontinued_year: 2003, successor_id: 'ps2', peak_market_share: 0.38, dev_kit_cost: 65000, net_margin: 0.38, dev_difficulty: 1.3, strict_qa: false, is_vr: false, req_code_tech: 'code_cpp_3d', req_gfx_tech: 'gfx_lowpoly_3d', req_vr_tech: null },
    { id: 'sega_saturn', name: 'Sega Saturn', category: 'console', release_year: 1994, peak_year: 1996, discontinued_year: 1998, successor_id: null, peak_market_share: 0.05, dev_kit_cost: 75000, net_margin: 0.38, dev_difficulty: 1.8, strict_qa: false, is_vr: false, req_code_tech: 'code_dual_sh2', req_gfx_tech: 'gfx_lowpoly_3d', req_vr_tech: null },
    { id: 'virtual_boy', name: 'Nintendo Virtual Boy', category: 'vr', release_year: 1995, peak_year: 1995, discontinued_year: 1996, successor_id: null, peak_market_share: 0.01, dev_kit_cost: 45000, net_margin: 0.25, dev_difficulty: 1.6, strict_qa: true, is_vr: true, req_code_tech: 'code_cpp_3d', req_gfx_tech: 'gfx_lowpoly_3d', req_vr_tech: 'vr_stereo_basic' },
    { id: 'pc_win95', name: 'Windows 95 PC', category: 'pc', release_year: 1995, peak_year: 2002, discontinued_year: 2010, successor_id: 'pc_steam', peak_market_share: 0.26, dev_kit_cost: 25000, net_margin: 0.60, dev_difficulty: 1.15, strict_qa: false, is_vr: false, req_code_tech: 'code_directx', req_gfx_tech: 'gfx_lowpoly_3d', req_vr_tech: null },
    { id: 'n64', name: 'Nintendo 64', category: 'console', release_year: 1996, peak_year: 1999, discontinued_year: 2002, successor_id: 'wii', peak_market_share: 0.16, dev_kit_cost: 70000, net_margin: 0.30, dev_difficulty: 1.4, strict_qa: true, is_vr: false, req_code_tech: 'code_cpp_3d', req_gfx_tech: 'gfx_lowpoly_3d', req_vr_tech: null },
    { id: 'ps2', name: 'PlayStation 2', category: 'console', release_year: 2000, peak_year: 2005, discontinued_year: 2011, successor_id: 'ps3', peak_market_share: 0.42, dev_kit_cost: 95000, net_margin: 0.42, dev_difficulty: 1.45, strict_qa: false, is_vr: false, req_code_tech: 'code_ee_vector', req_gfx_tech: 'gfx_highpoly_3d', req_vr_tech: null },
    { id: 'gba', name: 'Game Boy Advance', category: 'handheld', release_year: 2001, peak_year: 2004, discontinued_year: 2007, successor_id: 'nintendo_ds', peak_market_share: 0.18, dev_kit_cost: 35000, net_margin: 0.35, dev_difficulty: 1.0, strict_qa: true, is_vr: false, req_code_tech: 'code_c_16bit', req_gfx_tech: 'gfx_16bit_parallax', req_vr_tech: null },
    { id: 'nintendo_ds', name: 'Nintendo DS', category: 'handheld', release_year: 2004, peak_year: 2009, discontinued_year: 2013, successor_id: 'nintendo_switch', peak_market_share: 0.25, dev_kit_cost: 55000, net_margin: 0.42, dev_difficulty: 1.1, strict_qa: true, is_vr: false, req_code_tech: 'code_mobile_arm', req_gfx_tech: 'gfx_mobile_opt', req_vr_tech: null },
    { id: 'psp', name: 'PlayStation Portable (PSP)', category: 'handheld', release_year: 2004, peak_year: 2009, discontinued_year: 2014, successor_id: null, peak_market_share: 0.13, dev_kit_cost: 68000, net_margin: 0.42, dev_difficulty: 1.3, strict_qa: false, is_vr: false, req_code_tech: 'code_cpp_3d', req_gfx_tech: 'gfx_highpoly_3d', req_vr_tech: null },
    { id: 'xbox_360', name: 'Xbox 360', category: 'console', release_year: 2005, peak_year: 2010, discontinued_year: 2015, successor_id: 'xbox_one', peak_market_share: 0.20, dev_kit_cost: 120000, net_margin: 0.52, dev_difficulty: 1.2, strict_qa: false, is_vr: false, req_code_tech: 'code_directx', req_gfx_tech: 'gfx_hd_shader', req_vr_tech: null },

    { id: 'ps3', name: 'PlayStation 3', category: 'console', release_year: 2006, peak_year: 2012, discontinued_year: 2016, successor_id: 'ps4', peak_market_share: 0.17, dev_kit_cost: 160000, net_margin: 0.52, dev_difficulty: 1.9, strict_qa: false, is_vr: false, req_code_tech: 'code_cell_multicore', req_gfx_tech: 'gfx_hd_shader', req_vr_tech: null },
    { id: 'wii', name: 'Nintendo Wii', category: 'console', release_year: 2006, peak_year: 2009, discontinued_year: 2013, successor_id: 'wii_u', peak_market_share: 0.24, dev_kit_cost: 75000, net_margin: 0.45, dev_difficulty: 1.05, strict_qa: true, is_vr: false, req_code_tech: 'code_cpp_3d', req_gfx_tech: 'gfx_mobile_opt', req_vr_tech: null },
    { id: 'ios_android', name: 'iOS & Android', category: 'mobile', release_year: 2008, peak_year: 2018, discontinued_year: null, successor_id: null, peak_market_share: 0.32, dev_kit_cost: 20000, net_margin: 0.70, dev_difficulty: 1.0, strict_qa: false, is_vr: false, req_code_tech: 'code_mobile_arm', req_gfx_tech: 'gfx_mobile_opt', req_vr_tech: null },
    { id: 'pc_steam', name: 'PC Steam / Digital', category: 'pc', release_year: 2010, peak_year: 2024, discontinued_year: null, successor_id: null, peak_market_share: 0.27, dev_kit_cost: 15000, net_margin: 0.70, dev_difficulty: 1.1, strict_qa: false, is_vr: false, req_code_tech: 'code_modern_x86', req_gfx_tech: 'gfx_pbr_1080p', req_vr_tech: null },
    { id: 'wii_u', name: 'Nintendo Wii U', category: 'console', release_year: 2012, peak_year: 2014, discontinued_year: 2017, successor_id: 'nintendo_switch', peak_market_share: 0.03, dev_kit_cost: 110000, net_margin: 0.58, dev_difficulty: 1.35, strict_qa: true, is_vr: false, req_code_tech: 'code_modern_x86', req_gfx_tech: 'gfx_hd_shader', req_vr_tech: null },
    { id: 'ps4', name: 'PlayStation 4', category: 'console', release_year: 2013, peak_year: 2018, discontinued_year: 2024, successor_id: 'ps5', peak_market_share: 0.26, dev_kit_cost: 180000, net_margin: 0.65, dev_difficulty: 1.15, strict_qa: false, is_vr: false, req_code_tech: 'code_modern_x86', req_gfx_tech: 'gfx_pbr_1080p', req_vr_tech: null },
    { id: 'xbox_one', name: 'Xbox One', category: 'console', release_year: 2013, peak_year: 2017, discontinued_year: 2022, successor_id: 'xbox_series', peak_market_share: 0.11, dev_kit_cost: 165000, net_margin: 0.65, dev_difficulty: 1.15, strict_qa: false, is_vr: false, req_code_tech: 'code_modern_x86', req_gfx_tech: 'gfx_pbr_1080p', req_vr_tech: null },

    { id: 'vr_gen1', name: 'Rift / Vive / PSVR1', category: 'vr', release_year: 2016, peak_year: 2019, discontinued_year: 2022, successor_id: 'meta_quest_2', peak_market_share: 0.02, dev_kit_cost: 90000, net_margin: 0.70, dev_difficulty: 1.5, strict_qa: true, is_vr: true, req_code_tech: 'code_modern_x86', req_gfx_tech: 'gfx_pbr_1080p', req_vr_tech: 'vr_6dof_90fps' },
    { id: 'nintendo_switch', name: 'Nintendo Switch', category: 'hybrid', release_year: 2017, peak_year: 2022, discontinued_year: 2027, successor_id: 'nintendo_switch_2', peak_market_share: 0.21, dev_kit_cost: 140000, net_margin: 0.68, dev_difficulty: 1.2, strict_qa: true, is_vr: false, req_code_tech: 'code_modern_x86', req_gfx_tech: 'gfx_pbr_1080p', req_vr_tech: null },
    { id: 'meta_quest_2', name: 'Meta Quest 2', category: 'vr', release_year: 2020, peak_year: 2023, discontinued_year: 2025, successor_id: 'meta_quest_3', peak_market_share: 0.04, dev_kit_cost: 110000, net_margin: 0.70, dev_difficulty: 1.45, strict_qa: true, is_vr: true, req_code_tech: 'code_mobile_arm', req_gfx_tech: 'gfx_mobile_opt', req_vr_tech: 'vr_mobile_xr' },
    { id: 'ps5', name: 'PlayStation 5', category: 'console', release_year: 2020, peak_year: 2025, discontinued_year: 2029, successor_id: null, peak_market_share: 0.18, dev_kit_cost: 320000, net_margin: 0.70, dev_difficulty: 1.45, strict_qa: false, is_vr: false, req_code_tech: 'code_lowlevel_api', req_gfx_tech: 'gfx_4k_raytracing', req_vr_tech: null },
    { id: 'xbox_series', name: 'Xbox Series X|S', category: 'console', release_year: 2020, peak_year: 2024, discontinued_year: 2029, successor_id: null, peak_market_share: 0.07, dev_kit_cost: 260000, net_margin: 0.70, dev_difficulty: 1.35, strict_qa: false, is_vr: false, req_code_tech: 'code_lowlevel_api', req_gfx_tech: 'gfx_4k_raytracing', req_vr_tech: null },
    { id: 'steam_deck', name: 'Steam Deck', category: 'handheld', release_year: 2022, peak_year: 2025, discontinued_year: null, successor_id: null, peak_market_share: 0.05, dev_kit_cost: 60000, net_margin: 0.70, dev_difficulty: 1.15, strict_qa: false, is_vr: false, req_code_tech: 'code_modern_x86', req_gfx_tech: 'gfx_pbr_1080p', req_vr_tech: null },

    { id: 'psvr2', name: 'PlayStation VR2', category: 'vr', release_year: 2023, peak_year: 2025, discontinued_year: 2028, successor_id: null, peak_market_share: 0.015, dev_kit_cost: 220000, net_margin: 0.70, dev_difficulty: 1.55, strict_qa: true, is_vr: true, req_code_tech: 'code_lowlevel_api', req_gfx_tech: 'gfx_4k_raytracing', req_vr_tech: 'vr_spatial_mr' },
    { id: 'meta_quest_3', name: 'Meta Quest 3 / 3S', category: 'vr', release_year: 2023, peak_year: 2026, discontinued_year: 2029, successor_id: null, peak_market_share: 0.045, dev_kit_cost: 140000, net_margin: 0.70, dev_difficulty: 1.45, strict_qa: true, is_vr: true, req_code_tech: 'code_mobile_arm', req_gfx_tech: 'gfx_mobile_opt', req_vr_tech: 'vr_spatial_mr' },
    { id: 'apple_vision_pro', name: 'Apple Vision Pro', category: 'vr', release_year: 2024, peak_year: 2025, discontinued_year: 2028, successor_id: null, peak_market_share: 0.008, dev_kit_cost: 280000, net_margin: 0.70, dev_difficulty: 1.75, strict_qa: true, is_vr: true, req_code_tech: 'code_mobile_arm', req_gfx_tech: 'gfx_4k_raytracing', req_vr_tech: 'vr_spatial_mr' },
    { id: 'nintendo_switch_2', name: 'Nintendo Switch 2', category: 'hybrid', release_year: 2025, peak_year: 2028, discontinued_year: null, successor_id: null, peak_market_share: 0.19, dev_kit_cost: 240000, net_margin: 0.70, dev_difficulty: 1.3, strict_qa: true, is_vr: false, req_code_tech: 'code_lowlevel_api', req_gfx_tech: 'gfx_4k_raytracing', req_vr_tech: null },
    { id: 'samsung_galaxy_xr', name: 'Samsung Galaxy XR', category: 'vr', release_year: 2025, peak_year: 2028, discontinued_year: null, successor_id: null, peak_market_share: 0.018, dev_kit_cost: 190000, net_margin: 0.70, dev_difficulty: 1.55, strict_qa: true, is_vr: true, req_code_tech: 'code_mobile_arm', req_gfx_tech: 'gfx_4k_raytracing', req_vr_tech: 'vr_spatial_mr' },
    { id: 'valve_steam_frame', name: 'Valve Steam Frame XR', category: 'vr', release_year: 2026, peak_year: 2029, discontinued_year: null, successor_id: null, peak_market_share: 0.035, dev_kit_cost: 180000, net_margin: 0.70, dev_difficulty: 1.5, strict_qa: true, is_vr: true, req_code_tech: 'code_lowlevel_api', req_gfx_tech: 'gfx_4k_raytracing', req_vr_tech: 'vr_spatial_mr' }
  ],

  playModes: [
    { id: 'offline', name: 'Chơi đơn (Offline)', unlock_year: 1977, cost_mult: 1.0, time_mult: 1.0, audience_mult: 1.0, extra_weeks: 0, bug_mult: 1.0, desc: 'Chơi độc lập không cần mạng. Ổn định, ít lỗi.' },
    { id: 'lan', name: 'Mạng LAN', unlock_year: 1991, cost_mult: 1.12, time_mult: 1.08, audience_mult: 1.14, extra_weeks: 2, bug_mult: 1.1, desc: 'Đấu nối máy phòng Net / LAN party (Mở từ 1991).' },
    { id: 'online', name: 'Trực tuyến (Online)', unlock_year: 1995, cost_mult: 1.28, time_mult: 1.18, audience_mult: 1.26, extra_weeks: 6, bug_mult: 1.25, desc: 'Cần hạ tầng Internet (Mở từ 1995). Bán cực bền, mạnh ở Esports/MMO.' },
    { id: 'hybrid', name: 'Kết hợp (Hybrid)', unlock_year: 2001, cost_mult: 1.42, time_mult: 1.25, audience_mult: 1.38, extra_weeks: 8, bug_mult: 1.3, desc: 'Có cả chiến dịch chơi đơn lẫn trực tuyến (Mở từ 2001). Tệp khách lớn nhất.' }
  ],

  combosConfig: {
    // Tròn 50 chủ đề (đã gộp các nhóm trùng & bổ sung 4 chủ đề mới khác biệt)
    themes: [
      'Cyberpunk', 'Hậu tận thế', 'Giả tưởng Trung cổ', 'Thần thoại Cổ đại',
      'Nông trại & Làng quê', 'Vũ trụ & Khám phá Thiên hà', 'Âm nhạc Neon', 'Võ hiệp & Tam Quốc',
      'Ninja & Samurai', 'Cảnh sát & Thám tử', 'Đế chế Lịch sử', 'Cửa hàng Thẻ bài',
      'Siêu anh hùng', 'Học đường', 'Thủy cung', 'Đại dịch Zombie',
      'Bóng đá Chuyên nghiệp', 'Đua xe Đường phố', 'Cướp biển Đại dương', 'Học viện Phép thuật',
      'Kinh dị Dân gian', 'Bệnh viện & Y khoa', 'Ẩm thực & Nhà hàng', 'Bắt & Huấn luyện Quái thú',
      'Thể thao Điện tử (Esports)', 'Ma cà rồng Gothic', 'Công viên Khủng long', 'Thế chiến',
      'Kinh doanh Đô thị', 'Trộm cướp Ngân hàng', 'Điệp viên Bí mật', 'Robot Mecha',
      'Cao bồi Miền Tây', 'Du hành Thời gian', 'Đấu vật Giải trí', 'Thú cưng, Sở thú & Động vật',
      'Công viên Giải trí', 'Khối hình, Mê cung & Xếp kẹo', 'Cuộc sống & Gia đình',
      'Kiến trúc & Trang trí Nội thất', 'Thế giới Tương lai & AI', 'Thể thao Tổng hợp & Mạo hiểm',
      'Thời trang & Làm đẹp', 'Tình cảm & Hẹn hò', 'Giao thông & Hàng không', 'Khảo cổ & Săn kho báu',
      'Game show & Giải đố', 'Cứu hỏa & Khẩn cấp', 'Thần tượng & Giải trí (Showbiz)', 'Đảo hoang & Sinh tồn'
    ],

    // Tròn 20 thể loại (dàn trải theo lịch sử ngành game)
    genres: [
      { id: 'rpg', name: 'Nhập vai (RPG)', weights: { code: 0.25, art: 0.25, design: 0.35, audio: 0.15 }, idealModes: ['offline', 'online', 'hybrid'] },
      { id: 'action', name: 'Hành động', weights: { code: 0.30, art: 0.30, design: 0.25, audio: 0.15 }, idealModes: ['offline', 'hybrid'] },
      { id: 'fps', name: 'Bắn súng (FPS/TPS)', weights: { code: 0.35, art: 0.25, design: 0.25, audio: 0.15 }, idealModes: ['lan', 'online', 'hybrid'], unlock_year: 1992 },
      { id: 'adventure', name: 'Phiêu lưu', weights: { code: 0.15, art: 0.35, design: 0.30, audio: 0.20 }, idealModes: ['offline'] },
      { id: 'simulation', name: 'Mô phỏng', weights: { code: 0.35, art: 0.15, design: 0.40, audio: 0.10 }, idealModes: ['offline', 'hybrid'] },
      { id: 'strategy', name: 'Chiến thuật (RTS/TBS)', weights: { code: 0.35, art: 0.15, design: 0.40, audio: 0.10 }, idealModes: ['offline', 'lan', 'online', 'hybrid'] },
      { id: 'horror', name: 'Kinh dị', weights: { code: 0.20, art: 0.30, design: 0.25, audio: 0.25 }, idealModes: ['offline', 'hybrid'], unlock_year: 1981 },
      { id: 'roguelike', name: 'Roguelike / Hầm ngục', weights: { code: 0.30, art: 0.20, design: 0.40, audio: 0.10 }, idealModes: ['offline', 'hybrid'], unlock_year: 1980 },
      { id: 'rhythm', name: 'Âm nhạc (Rhythm)', weights: { code: 0.25, art: 0.20, design: 0.20, audio: 0.35 }, idealModes: ['offline', 'online', 'hybrid'], unlock_year: 1997 },
      { id: 'sports', name: 'Thể thao', weights: { code: 0.30, art: 0.25, design: 0.30, audio: 0.15 }, idealModes: ['lan', 'online', 'hybrid'] },
      { id: 'racing', name: 'Đua xe', weights: { code: 0.35, art: 0.30, design: 0.20, audio: 0.15 }, idealModes: ['offline', 'lan', 'online', 'hybrid'] },
      { id: 'fighting', name: 'Đối kháng', weights: { code: 0.35, art: 0.25, design: 0.25, audio: 0.15 }, idealModes: ['offline', 'lan', 'online', 'hybrid'], unlock_year: 1984 },
      { id: 'platformer', name: 'Đi cảnh (Platformer)', weights: { code: 0.25, art: 0.30, design: 0.30, audio: 0.15 }, idealModes: ['offline'] },
      { id: 'puzzle', name: 'Giải đố (Puzzle)', weights: { code: 0.25, art: 0.20, design: 0.45, audio: 0.10 }, idealModes: ['offline', 'online'] },
      { id: 'survival', name: 'Sinh tồn (Survival)', weights: { code: 0.30, art: 0.25, design: 0.35, audio: 0.10 }, idealModes: ['offline', 'online', 'hybrid'], unlock_year: 2009 },
      { id: 'card_board', name: 'Thẻ bài & Board Game', weights: { code: 0.25, art: 0.25, design: 0.40, audio: 0.10 }, idealModes: ['offline', 'online', 'hybrid'] },
      { id: 'moba', name: 'Đấu trường MOBA', weights: { code: 0.35, art: 0.25, design: 0.30, audio: 0.10 }, idealModes: ['lan', 'online'], unlock_year: 2003 },
      { id: 'stealth', name: 'Hành động Lén lút', weights: { code: 0.25, art: 0.25, design: 0.35, audio: 0.15 }, idealModes: ['offline', 'hybrid'], unlock_year: 1987 },
      { id: 'arcade', name: 'Arcade / Phản xạ nhanh', weights: { code: 0.35, art: 0.15, design: 0.35, audio: 0.15 }, idealModes: ['offline', 'online'] },
      { id: 'casual', name: 'Giải trí Phổ thông (Casual)', weights: { code: 0.20, art: 0.25, design: 0.40, audio: 0.15 }, idealModes: ['offline', 'online', 'hybrid'] }
    ],

    // 22 cơ chế gameplay (1977–2027)
    mechanics: [
      { id: 'mech_highscore', name: 'Điểm số Arcade', unlock_year: 1977, min_scale: 'indie', req_tech: null, cost_mult: 1.00, time_mult: 0.95, desc: 'Vòng lặp tính điểm kinh điển (1977+).' },
      { id: 'mech_puzzle_hidden', name: 'Giải đố ẩn', unlock_year: 1977, min_scale: 'indie', req_tech: null, cost_mult: 1.00, time_mult: 1.00, desc: 'Tìm manh mối & giải đố màn chơi (1977+).' },
      { id: 'mech_turn_based', name: 'Chiến đấu theo lượt', unlock_year: 1979, min_scale: 'indie', req_tech: null, cost_mult: 1.04, time_mult: 1.05, desc: 'Lượt đánh chiến thuật cổ điển (1979+).' },
      { id: 'mech_permadeath', name: 'Permadeath (Chết mất hết)', unlock_year: 1980, min_scale: 'indie', req_tech: null, cost_mult: 1.02, time_mult: 1.00, desc: 'Màn chơi ngẫu nhiên, độ thử thách cao (1980+).' },
      { id: 'mech_boss_rush', name: 'Đấu trùm khó', unlock_year: 1983, min_scale: 'indie', req_tech: null, cost_mult: 1.06, time_mult: 1.06, desc: 'Thiết kế Boss nhiều pha kỹ năng (1983+).' },
      { id: 'mech_branching_story', name: 'Cốt truyện rẽ nhánh', unlock_year: 1985, min_scale: 'indie', req_tech: null, cost_mult: 1.12, time_mult: 1.12, desc: 'Lựa chọn hội thoại đổi kết cục (1985+).' },
      { id: 'mech_base_building', name: 'Xây dựng căn cứ', unlock_year: 1987, min_scale: 'indie', req_tech: null, cost_mult: 1.14, time_mult: 1.12, desc: 'Khai thác tài nguyên & quy hoạch căn cứ (1987+).' },
      { id: 'mech_card_collect', name: 'Thu thập thẻ bài / Quái thú', unlock_year: 1989, min_scale: 'indie', req_tech: null, cost_mult: 1.10, time_mult: 1.08, desc: 'Sưu tầm, ghép bộ & tiến hóa (1989+).' },
      { id: 'mech_combo_chain', name: 'Chuỗi Combo Kỹ năng', unlock_year: 1990, min_scale: 'indie', req_tech: null, cost_mult: 1.08, time_mult: 1.06, desc: 'Ra đòn liên hoàn chuẩn khung hình (1990+).' },
      { id: 'mech_coop', name: 'Co-op nhiều người', unlock_year: 1991, min_scale: 'indie', req_tech: null, cost_mult: 1.14, time_mult: 1.10, desc: 'Phối hợp đồng đội vượt ải hoặc chia màn hình (1991+).' },
      { id: 'mech_stealth_ai', name: 'Ẩn nấp & AI tuần tra', unlock_year: 1992, min_scale: 'indie', req_tech: null, cost_mult: 1.12, time_mult: 1.12, desc: 'Cảm biến tầm nhìn, tiếng động & hành động lén lút (1992+).' },
      { id: 'mech_first_person', name: 'Góc nhìn thứ nhất (3D FPS)', unlock_year: 1994, min_scale: 'indie', req_tech: 'code_cpp_3d', cost_mult: 1.18, time_mult: 1.14, desc: 'Yêu cầu kỷ nguyên 3D (1994+) & kỹ thuật C++ 3D.' },
      { id: 'mech_esports_rank', name: 'Đấu hạng Esports 5v5', unlock_year: 1996, min_scale: 'aa', req_tech: null, cost_mult: 1.22, time_mult: 1.16, desc: 'Cân bằng thi đấu & xếp hạng (1996+, AA+).' },
      { id: 'mech_open_world', name: 'Thế giới mở (Open World)', unlock_year: 1998, min_scale: 'aa', req_tech: 'code_cpp_3d', cost_mult: 1.38, time_mult: 1.28, desc: 'Bản đồ liền mạch dung lượng lớn (1998+, AA+, cần C++ 3D).' },
      { id: 'mech_crafting_survival', name: 'Chế tạo & Sinh tồn (Crafting)', unlock_year: 2002, min_scale: 'indie', req_tech: null, cost_mult: 1.14, time_mult: 1.12, desc: 'Thu thập nguyên liệu, chế đồ & chống đói/lạnh (2002+).' },
      { id: 'mech_motion_sensor', name: 'Cảm biến chuyển động', unlock_year: 2006, min_scale: 'indie', req_tech: null, cost_mult: 1.12, time_mult: 1.08, desc: 'Điều khiển bằng chuyển động cơ thể (2006+).' },
      { id: 'mech_physics_sandbox', name: 'Vật lý Sandbox Tương tác', unlock_year: 2007, min_scale: 'aa', req_tech: 'gfx_hd_shader', cost_mult: 1.25, time_mult: 1.18, desc: 'Phá hủy môi trường & mô phỏng vật lý thực (2007+, AA+).' },
      { id: 'mech_live_service', name: 'Live Service & Mùa giải', unlock_year: 2015, min_scale: 'aa', req_tech: 'code_modern_x86', cost_mult: 1.28, time_mult: 1.15, desc: 'Cập nhật nội dung theo mùa, giữ chân cực lâu (2015+, Online/Hybrid).' },
      { id: 'mech_battle_royale', name: 'Sinh tồn 100 người (Battle Royale)', unlock_year: 2016, min_scale: 'aa', req_tech: 'code_modern_x86', cost_mult: 1.32, time_mult: 1.20, desc: 'Vòng bo thu hẹp quy mô lớn (2016+, AA+, ưu thế Online).' },
      { id: 'mech_soulslike', name: 'Hành động Thử thách (Soulslike)', unlock_year: 2019, min_scale: 'aa', req_tech: 'code_modern_x86', cost_mult: 1.26, time_mult: 1.18, desc: 'Chiến đấu đòi hỏi kỹ năng cao, bản đồ liên kết (2019+, AA+).' },
      { id: 'mech_mixed_reality', name: 'Mixed Reality (Xuyên thấu thực tế)', unlock_year: 2023, min_scale: 'indie', req_tech: 'vr_spatial_mr', cost_mult: 1.35, time_mult: 1.20, desc: 'Tương tác không gian thật cho kính XR (2023+).' },
      { id: 'mech_ai_npc', name: 'NPC Trí tuệ Nhân tạo (AI Sandbox)', unlock_year: 2027, min_scale: 'aa', req_tech: 'code_lowlevel_api', cost_mult: 1.40, time_mult: 1.24, desc: 'Nhân vật NPC tự suy nghĩ & hội thoại động theo thời gian thực (2027+, AA+).' }
    ],

    synergy_multipliers: { gold: 1.14, good: 1.06, neutral: 1.00, clash: 0.85, cult_classic: 1.20 },

    known_combos: [
      { theme: 'Vũ trụ & Khám phá Thiên hà', genre: 'action', mechanic: 'Điểm số Arcade', tier: 'gold', preferredModes: ['offline'] },
      { theme: 'Âm nhạc Neon', genre: 'puzzle', mechanic: 'Điểm số Arcade', tier: 'gold', preferredModes: ['offline', 'online'] },
      { theme: 'Cảnh sát & Thám tử', genre: 'adventure', mechanic: 'Giải đố ẩn', tier: 'gold', preferredModes: ['offline'] },
      { theme: 'Cảnh sát & Thám tử', genre: 'action', mechanic: 'Thế giới mở (Open World)', tier: 'gold', preferredModes: ['offline', 'hybrid'] },
      { theme: 'Cảnh sát & Thám tử', genre: 'simulation', mechanic: 'Cốt truyện rẽ nhánh', tier: 'gold', preferredModes: ['offline'] },
      { theme: 'Giả tưởng Trung cổ', genre: 'rpg', mechanic: 'Chiến đấu theo lượt', tier: 'gold', preferredModes: ['offline'] },
      { theme: 'Thần thoại Cổ đại', genre: 'roguelike', mechanic: 'Permadeath (Chết mất hết)', tier: 'gold', preferredModes: ['offline'] },
      { theme: 'Thần thoại Cổ đại', genre: 'action', mechanic: 'Đấu trùm khó', tier: 'gold', preferredModes: ['offline'] },
      { theme: 'Học viện Phép thuật', genre: 'adventure', mechanic: 'Giải đố ẩn', tier: 'gold', preferredModes: ['offline'] },
      { theme: 'Ma cà rồng Gothic', genre: 'platformer', mechanic: 'Đấu trùm khó', tier: 'gold', preferredModes: ['offline'] },
      { theme: 'Ninja & Samurai', genre: 'platformer', mechanic: 'Đấu trùm khó', tier: 'gold', preferredModes: ['offline'] },
      { theme: 'Võ hiệp & Tam Quốc', genre: 'action', mechanic: 'Đấu trùm khó', tier: 'gold', preferredModes: ['offline', 'hybrid'] },
      { theme: 'Võ hiệp & Tam Quốc', genre: 'strategy', mechanic: 'Chiến đấu theo lượt', tier: 'gold', preferredModes: ['offline', 'hybrid'] },
      { theme: 'Võ hiệp & Tam Quốc', genre: 'fighting', mechanic: 'Chuỗi Combo Kỹ năng', tier: 'gold', preferredModes: ['offline', 'lan', 'online'] },
      { theme: 'Cyberpunk', genre: 'rpg', mechanic: 'Cốt truyện rẽ nhánh', tier: 'gold', preferredModes: ['offline', 'hybrid'] },
      { theme: 'Đế chế Lịch sử', genre: 'strategy', mechanic: 'Xây dựng căn cứ', tier: 'gold', preferredModes: ['offline', 'lan', 'online'] },
      { theme: 'Hậu tận thế', genre: 'simulation', mechanic: 'Xây dựng căn cứ', tier: 'gold', preferredModes: ['offline', 'hybrid'] },
      { theme: 'Công viên Khủng long', genre: 'simulation', mechanic: 'Xây dựng căn cứ', tier: 'gold', preferredModes: ['offline'] },
      { theme: 'Bệnh viện & Y khoa', genre: 'simulation', mechanic: 'Xây dựng căn cứ', tier: 'good', preferredModes: ['offline'] },
      { theme: 'Kinh doanh Đô thị', genre: 'simulation', mechanic: 'Xây dựng căn cứ', tier: 'gold', preferredModes: ['offline', 'hybrid'] },
      { theme: 'Bắt & Huấn luyện Quái thú', genre: 'rpg', mechanic: 'Thu thập thẻ bài / Quái thú', tier: 'gold', preferredModes: ['offline', 'hybrid'] },
      { theme: 'Cửa hàng Thẻ bài', genre: 'card_board', mechanic: 'Thu thập thẻ bài / Quái thú', tier: 'gold', preferredModes: ['offline', 'online', 'hybrid'] },
      { theme: 'Đấu vật Giải trí', genre: 'fighting', mechanic: 'Chuỗi Combo Kỹ năng', tier: 'gold', preferredModes: ['offline', 'lan', 'hybrid'] },
      { theme: 'Nông trại & Làng quê', genre: 'simulation', mechanic: 'Co-op nhiều người', tier: 'gold', preferredModes: ['offline', 'lan', 'hybrid'] },
      { theme: 'Ẩm thực & Nhà hàng', genre: 'simulation', mechanic: 'Co-op nhiều người', tier: 'gold', preferredModes: ['offline', 'lan', 'online'] },
      { theme: 'Điệp viên Bí mật', genre: 'stealth', mechanic: 'Ẩn nấp & AI tuần tra', tier: 'gold', preferredModes: ['offline'] },
      { theme: 'Ninja & Samurai', genre: 'stealth', mechanic: 'Ẩn nấp & AI tuần tra', tier: 'gold', preferredModes: ['offline'] },
      { theme: 'Trộm cướp Ngân hàng', genre: 'stealth', mechanic: 'Co-op nhiều người', tier: 'gold', preferredModes: ['online', 'hybrid'] },
      { theme: 'Thế chiến', genre: 'fps', mechanic: 'Góc nhìn thứ nhất (3D FPS)', tier: 'gold', preferredModes: ['offline', 'lan', 'online', 'hybrid'] },
      { theme: 'Vũ trụ & Khám phá Thiên hà', genre: 'horror', mechanic: 'Góc nhìn thứ nhất (3D FPS)', tier: 'gold', preferredModes: ['offline'], vr_bonus: 0.12 },
      { theme: 'Kinh dị Dân gian', genre: 'horror', mechanic: 'Giải đố ẩn', tier: 'gold', preferredModes: ['offline'], vr_bonus: 0.10 },
      { theme: 'Thể thao Điện tử (Esports)', genre: 'moba', mechanic: 'Đấu hạng Esports 5v5', tier: 'gold', preferredModes: ['lan', 'online'] },
      { theme: 'Giả tưởng Trung cổ', genre: 'moba', mechanic: 'Đấu hạng Esports 5v5', tier: 'gold', preferredModes: ['lan', 'online'] },
      { theme: 'Giả tưởng Trung cổ', genre: 'rpg', mechanic: 'Thế giới mở (Open World)', tier: 'gold', preferredModes: ['offline', 'online', 'hybrid'] },
      { theme: 'Cao bồi Miền Tây', genre: 'action', mechanic: 'Thế giới mở (Open World)', tier: 'gold', preferredModes: ['offline', 'hybrid'] },
      { theme: 'Siêu anh hùng', genre: 'action', mechanic: 'Thế giới mở (Open World)', tier: 'gold', preferredModes: ['offline'] },
      { theme: 'Cướp biển Đại dương', genre: 'adventure', mechanic: 'Thế giới mở (Open World)', tier: 'gold', preferredModes: ['online', 'hybrid'] },
      { theme: 'Đại dịch Zombie', genre: 'survival', mechanic: 'Chế tạo & Sinh tồn (Crafting)', tier: 'gold', preferredModes: ['offline', 'online', 'hybrid'] },
      { theme: 'Bóng đá Chuyên nghiệp', genre: 'sports', mechanic: 'Live Service & Mùa giải', tier: 'gold', preferredModes: ['online', 'hybrid'] },
      { theme: 'Bóng đá Chuyên nghiệp', genre: 'sports', mechanic: 'Co-op nhiều người', tier: 'gold', preferredModes: ['offline', 'lan', 'hybrid'] },
      { theme: 'Đua xe Đường phố', genre: 'racing', mechanic: 'Thế giới mở (Open World)', tier: 'gold', preferredModes: ['online', 'hybrid'] },
      { theme: 'Âm nhạc Neon', genre: 'rhythm', mechanic: 'Cảm biến chuyển động', tier: 'gold', preferredModes: ['offline', 'hybrid'], vr_bonus: 0.15 },
      { theme: 'Hậu tận thế', genre: 'fps', mechanic: 'Sinh tồn 100 người (Battle Royale)', tier: 'gold', preferredModes: ['online'] },
      { theme: 'Robot Mecha', genre: 'action', mechanic: 'Vật lý Sandbox Tương tác', tier: 'gold', preferredModes: ['offline', 'hybrid'] },
      { theme: 'Du hành Thời gian', genre: 'adventure', mechanic: 'Cốt truyện rẽ nhánh', tier: 'gold', preferredModes: ['offline'] },
      { theme: 'Thủy cung', genre: 'adventure', mechanic: 'Mixed Reality (Xuyên thấu thực tế)', tier: 'gold', preferredModes: ['offline'], vr_bonus: 0.15 },
      { theme: 'Thú cưng, Sở thú & Động vật', genre: 'simulation', mechanic: 'Xây dựng căn cứ', tier: 'gold', preferredModes: ['offline', 'hybrid'] },
      { theme: 'Thú cưng, Sở thú & Động vật', genre: 'adventure', mechanic: 'Thế giới mở (Open World)', tier: 'gold', preferredModes: ['offline'] },
      { theme: 'Công viên Giải trí', genre: 'simulation', mechanic: 'Xây dựng căn cứ', tier: 'gold', preferredModes: ['offline', 'hybrid'] },
      { theme: 'Công viên Giải trí', genre: 'simulation', mechanic: 'Vật lý Sandbox Tương tác', tier: 'gold', preferredModes: ['offline'] },
      { theme: 'Thú cưng, Sở thú & Động vật', genre: 'simulation', mechanic: 'Co-op nhiều người', tier: 'gold', preferredModes: ['offline', 'hybrid'] },
      { theme: 'Thú cưng, Sở thú & Động vật', genre: 'platformer', mechanic: 'Điểm số Arcade', tier: 'gold', preferredModes: ['offline'] },
      { theme: 'Khối hình, Mê cung & Xếp kẹo', genre: 'puzzle', mechanic: 'Điểm số Arcade', tier: 'gold', preferredModes: ['offline', 'online'] },
      { theme: 'Khối hình, Mê cung & Xếp kẹo', genre: 'arcade', mechanic: 'Điểm số Arcade', tier: 'gold', preferredModes: ['offline', 'online'] },
      { theme: 'Khối hình, Mê cung & Xếp kẹo', genre: 'casual', mechanic: 'Điểm số Arcade', tier: 'gold', preferredModes: ['offline', 'online'] },
      { theme: 'Khối hình, Mê cung & Xếp kẹo', genre: 'casual', mechanic: 'Live Service & Mùa giải', tier: 'gold', preferredModes: ['online', 'hybrid'] },
      { theme: 'Thú cưng, Sở thú & Động vật', genre: 'arcade', mechanic: 'Điểm số Arcade', tier: 'gold', preferredModes: ['offline', 'online'] },
      { theme: 'Ẩm thực & Nhà hàng', genre: 'casual', mechanic: 'Điểm số Arcade', tier: 'gold', preferredModes: ['offline', 'online'] },
      // Combo GOLD cho các Chủ đề mở rộng & 4 Chủ đề mới
      { theme: 'Cuộc sống & Gia đình', genre: 'simulation', mechanic: 'Xây dựng căn cứ', tier: 'gold', preferredModes: ['offline', 'hybrid'] },
      { theme: 'Cuộc sống & Gia đình', genre: 'simulation', mechanic: 'Cốt truyện rẽ nhánh', tier: 'gold', preferredModes: ['offline'] },
      { theme: 'Cuộc sống & Gia đình', genre: 'casual', mechanic: 'Co-op nhiều người', tier: 'gold', preferredModes: ['offline', 'online', 'hybrid'] },
      { theme: 'Kiến trúc & Trang trí Nội thất', genre: 'simulation', mechanic: 'Xây dựng căn cứ', tier: 'gold', preferredModes: ['offline'] },
      { theme: 'Kiến trúc & Trang trí Nội thất', genre: 'casual', mechanic: 'Vật lý Sandbox Tương tác', tier: 'gold', preferredModes: ['offline'], vr_bonus: 0.12 },
      { theme: 'Kiến trúc & Trang trí Nội thất', genre: 'simulation', mechanic: 'Mixed Reality (Xuyên thấu thực tế)', tier: 'gold', preferredModes: ['offline'], vr_bonus: 0.18 },
      { theme: 'Thế giới Tương lai & AI', genre: 'adventure', mechanic: 'Cốt truyện rẽ nhánh', tier: 'gold', preferredModes: ['offline'] },
      { theme: 'Thế giới Tương lai & AI', genre: 'rpg', mechanic: 'Thế giới mở (Open World)', tier: 'gold', preferredModes: ['offline', 'hybrid'] },
      { theme: 'Vũ trụ & Khám phá Thiên hà', genre: 'rpg', mechanic: 'Cốt truyện rẽ nhánh', tier: 'gold', preferredModes: ['offline'] },
      { theme: 'Vũ trụ & Khám phá Thiên hà', genre: 'fps', mechanic: 'Góc nhìn thứ nhất (3D FPS)', tier: 'gold', preferredModes: ['offline', 'online', 'hybrid'] },
      { theme: 'Vũ trụ & Khám phá Thiên hà', genre: 'survival', mechanic: 'Chế tạo & Sinh tồn (Crafting)', tier: 'gold', preferredModes: ['offline', 'online', 'hybrid'] },
      { theme: 'Thể thao Tổng hợp & Mạo hiểm', genre: 'sports', mechanic: 'Cảm biến chuyển động', tier: 'gold', preferredModes: ['offline', 'lan'], vr_bonus: 0.14 },
      { theme: 'Thể thao Tổng hợp & Mạo hiểm', genre: 'sports', mechanic: 'Co-op nhiều người', tier: 'gold', preferredModes: ['offline', 'lan', 'online'] },
      { theme: 'Thể thao Tổng hợp & Mạo hiểm', genre: 'sports', mechanic: 'Chuỗi Combo Kỹ năng', tier: 'gold', preferredModes: ['offline', 'online'] },
      { theme: 'Thể thao Tổng hợp & Mạo hiểm', genre: 'racing', mechanic: 'Thế giới mở (Open World)', tier: 'gold', preferredModes: ['offline', 'online', 'hybrid'] },
      { theme: 'Thời trang & Làm đẹp', genre: 'casual', mechanic: 'Live Service & Mùa giải', tier: 'gold', preferredModes: ['online', 'hybrid'] },
      { theme: 'Thời trang & Làm đẹp', genre: 'simulation', mechanic: 'Điểm số Arcade', tier: 'gold', preferredModes: ['offline', 'online'] },
      { theme: 'Tình cảm & Hẹn hò', genre: 'adventure', mechanic: 'Cốt truyện rẽ nhánh', tier: 'gold', preferredModes: ['offline'] },
      { theme: 'Giao thông & Hàng không', genre: 'simulation', mechanic: 'Thế giới mở (Open World)', tier: 'gold', preferredModes: ['offline', 'online'], vr_bonus: 0.15 },
      { theme: 'Giao thông & Hàng không', genre: 'strategy', mechanic: 'Xây dựng căn cứ', tier: 'gold', preferredModes: ['offline'] },
      { theme: 'Khảo cổ & Săn kho báu', genre: 'adventure', mechanic: 'Giải đố ẩn', tier: 'gold', preferredModes: ['offline'] },
      { theme: 'Khảo cổ & Săn kho báu', genre: 'action', mechanic: 'Thế giới mở (Open World)', tier: 'gold', preferredModes: ['offline'] },
      // 12 Combo GOLD cho 4 Chủ đề mới (Game show, Cứu hỏa, Showbiz, Đảo hoang)
      { theme: 'Game show & Giải đố', genre: 'puzzle', mechanic: 'Điểm số Arcade', tier: 'gold', preferredModes: ['offline', 'online'] },
      { theme: 'Game show & Giải đố', genre: 'casual', mechanic: 'Co-op nhiều người', tier: 'gold', preferredModes: ['offline', 'lan', 'online', 'hybrid'] },
      { theme: 'Game show & Giải đố', genre: 'card_board', mechanic: 'Điểm số Arcade', tier: 'gold', preferredModes: ['offline', 'online'] },
      { theme: 'Cứu hỏa & Khẩn cấp', genre: 'simulation', mechanic: 'Xây dựng căn cứ', tier: 'gold', preferredModes: ['offline', 'hybrid'] },
      { theme: 'Cứu hỏa & Khẩn cấp', genre: 'strategy', mechanic: 'Co-op nhiều người', tier: 'gold', preferredModes: ['offline', 'online', 'hybrid'] },
      { theme: 'Cứu hỏa & Khẩn cấp', genre: 'action', mechanic: 'Vật lý Sandbox Tương tác', tier: 'gold', preferredModes: ['offline', 'hybrid'] },
      { theme: 'Thần tượng & Giải trí (Showbiz)', genre: 'rhythm', mechanic: 'Live Service & Mùa giải', tier: 'gold', preferredModes: ['online', 'hybrid'] },
      { theme: 'Thần tượng & Giải trí (Showbiz)', genre: 'simulation', mechanic: 'Cốt truyện rẽ nhánh', tier: 'gold', preferredModes: ['offline'] },
      { theme: 'Thần tượng & Giải trí (Showbiz)', genre: 'casual', mechanic: 'Thu thập thẻ bài / Quái thú', tier: 'gold', preferredModes: ['online', 'hybrid'] },
      { theme: 'Đảo hoang & Sinh tồn', genre: 'survival', mechanic: 'Chế tạo & Sinh tồn (Crafting)', tier: 'gold', preferredModes: ['offline', 'online', 'hybrid'] },
      { theme: 'Đảo hoang & Sinh tồn', genre: 'adventure', mechanic: 'Thế giới mở (Open World)', tier: 'gold', preferredModes: ['offline', 'hybrid'] },
      { theme: 'Đảo hoang & Sinh tồn', genre: 'simulation', mechanic: 'Xây dựng căn cứ', tier: 'gold', preferredModes: ['offline', 'hybrid'] },
      // 4 Combo GOLD cho 2 Cơ chế hiện đại (Soulslike 2019 & AI Sandbox 2027)
      { theme: 'Giả tưởng Trung cổ', genre: 'action', mechanic: 'Hành động Thử thách (Soulslike)', tier: 'gold', preferredModes: ['offline', 'hybrid'] },
      { theme: 'Ninja & Samurai', genre: 'action', mechanic: 'Hành động Thử thách (Soulslike)', tier: 'gold', preferredModes: ['offline'] },
      { theme: 'Thế giới Tương lai & AI', genre: 'simulation', mechanic: 'NPC Trí tuệ Nhân tạo (AI Sandbox)', tier: 'gold', preferredModes: ['offline', 'hybrid'] },
      { theme: 'Cuộc sống & Gia đình', genre: 'simulation', mechanic: 'NPC Trí tuệ Nhân tạo (AI Sandbox)', tier: 'gold', preferredModes: ['offline', 'hybrid'] },
      // Cult Classic
      { theme: 'Nông trại & Làng quê', genre: 'horror', mechanic: 'Thu thập thẻ bài / Quái thú', tier: 'clash', cult_classic_eligible: true },
      { theme: 'Học đường', genre: 'roguelike', mechanic: 'Thu thập thẻ bài / Quái thú', tier: 'clash', cult_classic_eligible: true }
    ]
  },

  pitchCards: [
    {
      id: 'pitch_camera_layout', department: 'engineering', milestone: 20, minEra: 0, maxEra: 6, categories: ['console', 'pc', 'handheld', 'hybrid', 'mobile'],
      title: 'Cấu trúc Màn hình & Tốc độ Xử lý',
      dialogue: 'Em đang dựng vòng lặp chính cho game. Sếp muốn làm kiểu màn hình cố định siêu mượt hay làm cuộn cảnh (scrolling) rộng hơn nhưng tốn thêm chút công tối ưu?',
      choices: [
        { id: 'scrolling_map', label: 'Cuộn cảnh mở rộng (+8% thời gian, +2 Lỗi, tăng điểm Lối chơi & Thị hiếu)', timeMod: 0.08, bugDelta: 2, hypeDelta: 6, audienceMult: 1.08, morale: 8, eraMods: [{ PW: 0.5, GP: 0.4 }, { PW: 0.6, GP: 0.4 }, { PW: 0.3 }, { PW: 0.3 }, { PW: 0.2 }, { PW: 0.2 }, { PW: 0.2 }] },
        { id: 'fixed_screen', label: 'Màn hình cố định gọn nhẹ (-4% thời gian, -3 Lỗi, ổn định tốc độ)', timeMod: -0.04, bugDelta: -3, hypeDelta: 0, audienceMult: 1.0, morale: 4, eraMods: [{ TB: 0.5 }, { TB: 0.3 }, { GP: -0.2 }, { GP: -0.3 }, { GP: -0.3 }, { GP: -0.3 }, { GP: -0.3 }] }
      ]
    },
    {
      id: 'pitch_fps_vs_visuals', department: 'engineering', milestone: 20, minEra: 2, maxEra: 6, categories: ['console', 'pc', 'hybrid', 'vr'],
      title: 'Ưu tiên Tốc độ Khung hình (FPS) hay Hiệu ứng Nặng?',
      dialogue: 'Khi viết engine khung cảnh, sếp muốn tụi em khóa tốc độ khung hình cực mượt và ít lỗi, hay dồn lực đẩy hiệu ứng hình ảnh cao nhất?',
      choices: [
        { id: 'perf_first', label: 'Ưu tiên Khung hình mượt & Ít lỗi (-6 Lỗi, tăng điểm kỹ thuật GĐ 4-7 & VR)', timeMod: 0.04, bugDelta: -6, hypeDelta: 3, audienceMult: 1.08, morale: 8, vrComfortDelta: 14, eraMods: [{}, {}, { TB: 0.2 }, { TB: 0.5, GP: 0.3 }, { TB: 0.7, GP: 0.5 }, { TB: 0.9, GP: 0.6 }, { TB: 0.9, GP: 0.6 }] },
        { id: 'visual_heavy', label: 'Dồn sức Hiệu ứng & Độ phân giải (+8% thời gian, +6 Lỗi, mạnh GĐ 3-4)', timeMod: 0.08, bugDelta: 6, hypeDelta: 10, audienceMult: 1.12, morale: 5, vrComfortDelta: -10, eraMods: [{}, {}, { TB: 0.7, GP: 0.4 }, { TB: 0.6 }, { TB: -0.3, GP: -0.4 }, { TB: -0.6, GP: -0.5 }, { TB: -0.5, GP: -0.4 }] }
      ]
    },
    {
      id: 'pitch_easter_eggs', department: 'engineering', milestone: 50, minEra: 0, maxEra: 6, categories: ['console', 'pc', 'handheld', 'hybrid', 'mobile', 'vr'],
      title: 'Thêm Trứng Phục Sinh (Easter Eggs)',
      dialogue: 'Em muốn giấu căn phòng bí mật và mã cheat cà khịa game cũ của công ty. Sếp cho thêm 1 tuần nhé?',
      choices: [
        { id: 'yes_egg', label: 'Duyệt giấu Trứng Phục Sinh (+1 tuần, hồi sinh doanh số Tuần 3)', timeMod: 0.08, bugDelta: 4, hypeDelta: 5, audienceMult: 1.0, morale: 14, easterEgg: true, eraMods: [{ PW: 0.3 }, { PW: 0.4 }, { PW: 0.4, GP: 0.3 }, { GP: 0.4 }, { GP: 0.5 }, { GP: 0.5 }, { GP: 0.5 }] },
        { id: 'no_egg', label: 'Từ chối để giữ đúng tiến độ (-5 Hài lòng)', timeMod: 0, bugDelta: 0, hypeDelta: 0, audienceMult: 1.0, morale: -5, eraMods: [{}, {}, {}, {}, {}, {}, {}] }
      ]
    },
    {
      id: 'pitch_multiplayer', department: 'engineering', milestone: 50, minEra: 1, maxEra: 6, categories: ['console', 'pc', 'hybrid'],
      title: 'Định hướng Chơi Nhiều Người (Multiplayer)',
      dialogue: 'Sếp muốn làm chế độ chia đôi màn hình ngồi chơi cùng bạn bè hay đẩy sang chơi mạng Online / Cross-play?',
      choices: [
        { id: 'split_screen', label: 'Chia đôi màn hình / Co-op tại chỗ (Cực mạnh GĐ 2-3 & máy Switch)', timeMod: 0.08, bugDelta: 4, hypeDelta: 8, audienceMult: 1.18, morale: 8, eraMods: [{}, { GP: 0.7 }, { GP: 1.0, PW: 0.4 }, { GP: 0.2 }, { GP: 0.5 }, { GP: 0.6 }, { GP: 0.5 }] },
        { id: 'always_online', label: 'Ép kết nối Online / Nhét Multiplayer (Tốt ở GĐ 4, bị ghét ở GĐ 6)', timeMod: 0.12, bugDelta: 10, hypeDelta: 10, audienceMult: 1.15, morale: -4, eraMods: [{}, { TB: -1.0 }, { GP: 0.2 }, { GP: 0.8 }, { GP: -0.6 }, { GP: -1.5, PW: -0.5 }, { GP: -1.4 }] },
        { id: 'crossplay', label: 'Đầu tư Chơi chéo Cross-play (+16% thời gian, bán cực bền GĐ 5-7)', timeMod: 0.16, bugDelta: 8, hypeDelta: 14, audienceMult: 1.28, morale: 10, extraWeeks: 6, eraMods: [{}, { TB: -1.2 }, { TB: -1.0 }, { TB: -0.4 }, { GP: 0.8 }, { GP: 0.9 }, { GP: 1.0 }] }
      ]
    },
    {
      id: 'pitch_rom_bug_polish', department: 'engineering', milestone: 80, minEra: 0, maxEra: 6, categories: ['console', 'pc', 'handheld', 'hybrid', 'mobile', 'vr'],
      title: 'Tối ưu Dung lượng & Ép Lỗi Trước Đóng Gói',
      dialogue: 'Sắp chốt bản hoàn thiện rồi sếp ơi! Tụi em có thể dành thêm 10% thời gian nén dung lượng và ép sạch lỗi vặt trước khi xuất bản.',
      choices: [
        { id: 'squeeze_clean', label: 'Duyệt Nén & Ép Lỗi (+10% thời gian, -7 Lỗi, cộng Kỹ thuật & Thị hiếu)', timeMod: 0.10, bugDelta: -7, hypeDelta: 4, audienceMult: 1.06, morale: 6, eraMods: [{ TB: 0.5, GP: 0.2 }, { TB: 0.5, GP: 0.3 }, { TB: 0.4 }, { TB: 0.4 }, { TB: 0.5 }, { TB: 0.6 }, { TB: 0.6 }] },
        { id: 'ship_as_is', label: 'Giữ nguyên bản hiện tại để ra mắt đúng lịch (+3 Thu hút, +2 Lỗi)', timeMod: 0, bugDelta: 2, hypeDelta: 3, audienceMult: 1.0, morale: 3, eraMods: [{}, {}, {}, {}, {}, {}, {}] }
      ]
    },
    {
      id: 'pitch_drm_pc', department: 'engineering', milestone: 80, minEra: 2, maxEra: 6, categories: ['pc'],
      title: 'Bảo vệ Bản quyền (DRM) trên PC',
      dialogue: 'Bản PC có nguy cơ bị bẻ khóa ngay ngày đầu. Ta nên gắn DRM chạy ngầm hạng nặng hay thả tự do không DRM?',
      choices: [
        { id: 'heavy_drm', label: 'Gắn DRM Hạng nặng (+18% doanh thu chặn lậu, tụt FPS ở GĐ 5-6)', timeMod: 0.03, bugDelta: 6, hypeDelta: -8, audienceMult: 1.18, morale: -4, eraMods: [{}, {}, { TB: -0.2 }, { TB: -0.3 }, { TB: -1.0, GP: -0.6 }, { TB: -1.2, GP: -0.8 }, { TB: -1.0, GP: -0.7 }] },
        { id: 'no_drm', label: 'Tuyên bố Không DRM — Tin tưởng game thủ (+14 Thu hút, mất ít doanh thu ở GĐ 3)', timeMod: 0, bugDelta: 0, hypeDelta: 14, audienceMult: 0.92, morale: 10, eraMods: [{}, {}, { GP: 0.2 }, { GP: 0.4 }, { GP: 0.7 }, { GP: 0.8 }, { GP: 0.8 }] }
      ]
    },
    {
      id: 'pitch_mod_support', department: 'engineering', milestone: 80, minEra: 2, maxEra: 6, categories: ['pc', 'hybrid'],
      title: 'Mở Hỗ trợ Mod & Công cụ Cộng đồng?',
      dialogue: 'Mã nguồn cấu trúc khá sạch, tụi em có thể mở thêm bộ công cụ Mod cho người chơi tự làm màn/skin. Sếp có đồng ý không?',
      choices: [
        { id: 'open_mods', label: 'Mở Hỗ trợ Mod (+8% thời gian, +12 Thu hút & kéo dài vòng đời bán)', timeMod: 0.08, bugDelta: 3, hypeDelta: 12, audienceMult: 1.14, morale: 10, extraWeeks: 6, eraMods: [{}, {}, { GP: 0.1 }, { GP: 0.4 }, { GP: 0.7 }, { GP: 0.8 }, { GP: 0.8 }] },
        { id: 'closed_code', label: 'Khóa kín mã nguồn để tập trung bản gốc', timeMod: 0, bugDelta: 0, hypeDelta: 0, audienceMult: 1.0, morale: 2, eraMods: [{}, {}, {}, {}, {}, {}, {}] }
      ]
    },
    {
      id: 'pitch_art_palette', department: 'art', milestone: 20, minEra: 0, maxEra: 6, categories: ['console', 'pc', 'handheld', 'hybrid', 'mobile', 'vr'],
      title: 'Phong cách Mỹ thuật & Bảng màu',
      dialogue: 'Em đang phác thảo tạo hình nhân vật và bối cảnh. Sếp muốn dùng tông màu tương phản nổi bật dễ nhìn hay trau chuốt chi tiết phức tạp hơn?',
      choices: [
        { id: 'vivid_style', label: 'Phong cách Rực rỡ, Bắt mắt (+6% thời gian, tăng điểm Đồ họa & Thị hiếu)', timeMod: 0.06, bugDelta: 0, hypeDelta: 7, audienceMult: 1.08, morale: 10, eraMods: [{ TB: 0.5, GP: 0.3 }, { TB: 0.5, GP: 0.4 }, { TB: 0.4, GP: 0.3 }, { TB: 0.4, GP: 0.3 }, { TB: 0.4, GP: 0.3 }, { TB: 0.4, GP: 0.3 }, { TB: 0.4, GP: 0.3 }] },
        { id: 'minimal_clean', label: 'Tối giản, Rõ nét (-4% thời gian, ít rối mắt khi chơi nhanh)', timeMod: -0.04, bugDelta: -1, hypeDelta: 2, audienceMult: 1.0, morale: 4, eraMods: [{ PW: 0.3 }, { PW: 0.2 }, { PW: 0.2 }, { PW: 0.2 }, { PW: 0.3 }, { PW: 0.3 }, { PW: 0.3 }] }
      ]
    },
    {
      id: 'pitch_boxart_manual', department: 'art', milestone: 50, minEra: 0, maxEra: 3, categories: ['console', 'pc', 'handheld'],
      title: 'Đầu tư Bìa hộp & Sách hướng dẫn In màu',
      dialogue: 'Người mua ở tiệm băng đĩa hay nhìn bìa hộp trước tiên. Sếp cho em đầu tư vẽ bìa minh họa lớn kèm sách cốt truyện in màu trong hộp nhé?',
      choices: [
        { id: 'deluxe_box', label: 'Vẽ Bìa lớn & Sách hướng dẫn màu (+6% thời gian, +12 Thu hút, +12% tệp mua)', timeMod: 0.06, bugDelta: 0, hypeDelta: 12, audienceMult: 1.12, morale: 10, eraMods: [{ GP: 0.5, SC: 0.3 }, { GP: 0.5, SC: 0.4 }, { GP: 0.4, SC: 0.3 }, { GP: 0.2 }, {}, {}, {}] },
        { id: 'standard_box', label: 'Dùng bìa tiêu chuẩn để tiết kiệm tiến độ', timeMod: 0, bugDelta: 0, hypeDelta: 0, audienceMult: 1.0, morale: -2, eraMods: [{}, {}, {}, {}, {}, {}, {}] }
      ]
    },
    {
      id: 'pitch_photo_streamer', department: 'art', milestone: 50, minEra: 3, maxEra: 6, categories: ['console', 'pc', 'hybrid', 'vr'],
      title: 'Chế độ Chụp ảnh (Photo Mode) & Streamer Mode',
      dialogue: 'Đội Đồ họa muốn dành thêm chút thời gian làm Photo Mode tự do và công tắc tắt nhạc bản quyền cho Streamer.',
      choices: [
        { id: 'add_photo_stream', label: 'Duyệt Photo Mode + Streamer Mode (+20 Thu hút lan truyền từ GĐ 5)', timeMod: 0.06, bugDelta: 1, hypeDelta: 20, audienceMult: 1.14, morale: 10, eraMods: [{}, {}, {}, { GP: 0.1 }, { GP: 0.5 }, { GP: 0.6 }, { GP: 0.6 }] },
        { id: 'skip_photo', label: 'Bỏ qua để tập trung nội dung chính', timeMod: 0, bugDelta: 0, hypeDelta: 0, audienceMult: 1.0, morale: -2, eraMods: [{}, {}, {}, {}, {}, {}, {}] }
      ]
    },
    {
      id: 'pitch_genai', department: 'art', milestone: 50, minEra: 5, maxEra: 6, categories: ['console', 'pc', 'mobile', 'hybrid', 'vr'],
      title: 'Dùng AI Tạo sinh Thay thế Khâu Vẽ Đồ họa?',
      dialogue: 'Chi phí đội Đồ họa đang tăng rất mạnh. Dùng AI vẽ thay sẽ giảm 20% thời gian làm game, nhưng cộng đồng đang rất gay gắt!',
      choices: [
        { id: 'use_ai', label: 'Duyệt dùng AI vẽ thay (-20% thời gian, rủi ro mất điểm & khóa giải Art)', timeMod: -0.20, bugDelta: 0, hypeDelta: -18, audienceMult: 0.88, morale: -25, lockArtAward: true, eraMods: [{}, {}, {}, {}, {}, { GP: -1.5, SC: -1.0, PW: -0.5 }, { GP: -0.8, SC: -0.6 }] },
        { id: 'human_art', label: 'Cam kết 100% Họa sĩ thực hiện (+18 Hài lòng, +12 Thu hút)', timeMod: 0, bugDelta: 0, hypeDelta: 12, audienceMult: 1.08, morale: 18, eraMods: [{}, {}, {}, {}, {}, { GP: 0.5, SC: 0.4 }, { GP: 0.4, SC: 0.4 }] }
      ]
    },
    {
      id: 'pitch_extra_animations', department: 'art', milestone: 80, minEra: 0, maxEra: 6, categories: ['console', 'pc', 'handheld', 'hybrid', 'mobile', 'vr'],
      title: 'Trau chuốt Hoạt ảnh & Hiệu ứng Chuyển cảnh',
      dialogue: 'Trước khi chốt bản, em có thể vẽ thêm khung hình hoạt ảnh và hiệu ứng chiến thắng cho nhân vật sống động hơn hẳn. Sếp duyệt không?',
      choices: [
        { id: 'polish_anim', label: 'Thêm Khung hình Hoạt ảnh (+7% thời gian, +2 Lỗi, cộng điểm Đồ họa & Cốt truyện)', timeMod: 0.07, bugDelta: 2, hypeDelta: 6, audienceMult: 1.07, morale: 10, eraMods: [{ TB: 0.5, SC: 0.2 }, { TB: 0.5, SC: 0.3 }, { TB: 0.5, SC: 0.3 }, { TB: 0.5, SC: 0.3 }, { TB: 0.5, SC: 0.3 }, { TB: 0.5, SC: 0.3 }, { TB: 0.5, SC: 0.3 }] },
        { id: 'keep_anim', label: 'Giữ hoạt ảnh hiện tại để ra mắt sớm (-3 Hài lòng)', timeMod: 0, bugDelta: 0, hypeDelta: 0, audienceMult: 1.0, morale: -3, eraMods: [{}, {}, {}, {}, {}, {}, {}] }
      ]
    },
    {
      id: 'pitch_protagonist', department: 'design', milestone: 20, minEra: 0, maxEra: 6, categories: ['console', 'pc', 'handheld', 'hybrid', 'mobile', 'vr'],
      title: 'Định hướng Nhân vật Chính',
      dialogue: 'Sếp muốn xây dựng hình tượng nhân vật chính của tựa game này theo hướng nào?',
      choices: [
        { id: 'male', label: 'Nhân vật Nam cố định (Nhanh, tiết kiệm)', timeMod: 0, bugDelta: 0, hypeDelta: 0, audienceMult: 1.0, morale: 4, eraMods: [{ GP: 0.2 }, { GP: 0.2 }, { GP: 0.1 }, {}, {}, {}, {}] },
        { id: 'female', label: 'Nhân vật Nữ biểu tượng (Tăng độ mới mẻ)', timeMod: 0, bugDelta: 0, hypeDelta: 6, audienceMult: 1.06, morale: 8, eraMods: [{ GP: 0.4, SC: 0.3 }, { GP: 0.5, SC: 0.4 }, { GP: 0.5, SC: 0.4 }, { SC: 0.3 }, { SC: 0.2 }, { SC: 0.2 }, { SC: 0.2 }] },
        { id: 'custom', label: 'Tự chọn Nam/Nữ & Tùy biến (+10% thời gian, +20% tệp mua)', timeMod: 0.10, bugDelta: 3, hypeDelta: 10, audienceMult: 1.20, morale: 10, eraMods: [{ TB: -0.2 }, { PW: 0.3 }, { PW: 0.5, GP: 0.4 }, { PW: 0.5, GP: 0.5 }, { PW: 0.5, GP: 0.6 }, { PW: 0.5, GP: 0.6 }, { PW: 0.5, GP: 0.6 }] }
      ]
    },
    {
      id: 'pitch_difficulty_save', department: 'design', milestone: 20, minEra: 0, maxEra: 6, categories: ['console', 'pc', 'handheld', 'hybrid', 'mobile'],
      title: 'Độ khó & Hệ thống Lưu Game (Save)',
      dialogue: 'Sếp muốn làm độ khó kiểu chết là chơi lại từ đầu cho kịch tính, hay thêm lưu tự động thân thiện với người chơi?',
      choices: [
        { id: 'arcade_hard', label: 'Chết chơi lại từ đầu / Mã Password (Chuẩn GĐ 1-2, kén khách hiện đại)', timeMod: -0.05, bugDelta: -2, hypeDelta: 2, audienceMult: 0.95, morale: 5, eraMods: [{ PW: 0.8 }, { PW: 0.6 }, { GP: -0.6 }, { GP: -1.2 }, { GP: -0.8, PW: 0.3 }, { GP: -0.6, PW: 0.4 }, { GP: -0.6, PW: 0.4 }] },
        { id: 'autosave_access', label: 'Lưu tự động & Tùy chỉnh độ khó (+10% thời gian, tăng khách đại chúng)', timeMod: 0.10, bugDelta: 2, hypeDelta: 4, audienceMult: 1.15, morale: 8, eraMods: [{ TB: -0.3 }, { GP: 0.2 }, { GP: 0.5 }, { GP: 0.6 }, { GP: 0.6 }, { GP: 0.7 }, { GP: 0.7 }] }
      ]
    },
    {
      id: 'pitch_world_open', department: 'design', milestone: 20, minEra: 2, maxEra: 6, categories: ['console', 'pc', 'hybrid'],
      title: 'Cấu trúc Bản đồ: Tuyến tính hay Thế giới Mở?',
      dialogue: 'Thị trường đang rất để ý quy mô bản đồ. Ta làm tuyến tính cô đọng hay bung Thế giới Mở đầy nhiệm vụ phụ?',
      choices: [
        { id: 'linear', label: 'Tuyến tính chặt chẽ, ít Lỗi (Hồi sinh mạnh ở GĐ 6)', timeMod: 0, bugDelta: -5, hypeDelta: 0, audienceMult: 1.0, morale: 6, eraMods: [{ PW: 0.5 }, { PW: 0.5 }, { PW: 0.4 }, { GP: -0.4 }, { PW: 0.2 }, { GP: 0.6 }, { PW: 0.5 }] },
        { id: 'open_world', label: 'Thế giới Mở rộng lớn (+25% thời gian, siêu lời GĐ 3-4, rủi ro GĐ 6)', timeMod: 0.25, bugDelta: 16, hypeDelta: 18, audienceMult: 1.25, morale: -5, eraMods: [{ TB: -2.0 }, { TB: -1.5 }, { GP: 0.9, PW: 0.6 }, { GP: 1.0, PW: 0.5 }, { GP: 0.2, PW: -0.4 }, { GP: -1.0, PW: -0.8 }, { GP: -0.8, PW: -0.6 }] }
      ]
    },
    {
      id: 'pitch_powerups_secrets', department: 'design', milestone: 50, minEra: 0, maxEra: 6, categories: ['console', 'pc', 'handheld', 'hybrid', 'mobile'],
      title: 'Thêm Vật phẩm Tăng lực & Màn chơi Bí mật',
      dialogue: 'Em muốn thiết kế thêm chuỗi vật phẩm tăng sức mạnh và lối tắt bí mật để người chơi rủ nhau truyền tai cách mở khóa. Sếp thấy sao?',
      choices: [
        { id: 'add_powerups', label: 'Duyệt Vật phẩm & Màn bí mật (+7% thời gian, +2 Lỗi, tăng mạnh Lối chơi)', timeMod: 0.07, bugDelta: 2, hypeDelta: 8, audienceMult: 1.10, morale: 10, eraMods: [{ PW: 0.6, GP: 0.3 }, { PW: 0.6, GP: 0.4 }, { PW: 0.5, GP: 0.3 }, { PW: 0.4, GP: 0.3 }, { PW: 0.4, GP: 0.3 }, { PW: 0.4, GP: 0.3 }, { PW: 0.4, GP: 0.3 }] },
        { id: 'keep_core_loop', label: 'Giữ vòng chơi gọn gàng, không thêm nhánh phụ', timeMod: 0, bugDelta: -1, hypeDelta: 0, audienceMult: 1.0, morale: 2, eraMods: [{}, {}, {}, {}, {}, {}, {}] }
      ]
    },
    {
      id: 'pitch_vr_motion', department: 'design', milestone: 50, minEra: 4, maxEra: 6, categories: ['vr'],
      title: 'Di chuyển VR & Thực tế Hỗn hợp (MR)',
      dialogue: 'Với bản VR này, ta dùng Dịch chuyển tức thời chống say hay Di chuyển tự do & bật Mixed Reality xuyên thấu phòng thật?',
      choices: [
        { id: 'teleport', label: 'Dịch chuyển Tức thời (+22 Độ Êm VR, chống hoàn tiền)', timeMod: 0, bugDelta: 0, hypeDelta: 0, audienceMult: 1.15, morale: 4, vrComfortDelta: 22, eraMods: [{}, {}, {}, {}, { PW: -0.3, TB: 0.4 }, { PW: -0.4, TB: 0.3 }, { PW: -0.4, TB: 0.3 }] },
        { id: 'smooth', label: 'Di chuyển Tự do (+0.6 Lối chơi, giảm 15 Độ Êm VR)', timeMod: 0.06, bugDelta: 5, hypeDelta: 8, audienceMult: 1.0, morale: 8, vrComfortDelta: -15, eraMods: [{}, {}, {}, {}, { PW: 0.6 }, { PW: 0.6 }, { PW: 0.6 }] },
        { id: 'mr_mode', label: 'Bật Chế độ Mixed Reality (+25 Thu hút, cực mạnh từ 2023)', timeMod: 0.14, bugDelta: 8, hypeDelta: 25, audienceMult: 1.25, morale: 14, vrComfortDelta: 15, eraMods: [{}, {}, {}, {}, { TB: -0.5 }, { TB: 0.8, GP: 0.7 }, { TB: 0.9, GP: 0.8 }] }
      ]
    },
    {
      id: 'pitch_lore_hints', department: 'design', milestone: 80, minEra: 0, maxEra: 6, categories: ['console', 'pc', 'handheld', 'hybrid', 'mobile', 'vr'],
      title: 'Gợi ý Ẩn (Lore Hints) hay Nút Trợ giúp?',
      dialogue: 'Sắp xong rồi! Sếp muốn cài bí mật ẩn mở đường cho Phần 2 hay thêm nút gợi ý cho người mới?',
      choices: [
        { id: 'lore_hint', label: 'Cài Hint ẩn & Đoạn kết mở (+điểm Cốt truyện, tăng Thu hút Phần 2)', timeMod: 0.08, bugDelta: 2, hypeDelta: 6, audienceMult: 1.04, morale: 12, eraMods: [{ SC: 0.2 }, { SC: 0.3 }, { SC: 0.5 }, { SC: 0.5 }, { SC: 0.6, GP: 0.3 }, { SC: 0.6, GP: 0.4 }, { SC: 0.6, GP: 0.4 }] },
        { id: 'casual_hint', label: 'Thêm Gợi ý đường đi cho người mới (+15% khách đại chúng)', timeMod: 0.05, bugDelta: 1, hypeDelta: 2, audienceMult: 1.15, morale: 5, eraMods: [{ PW: -0.3 }, { PW: -0.3 }, { PW: -0.2 }, { GP: 0.3 }, { GP: 0.3, PW: -0.1 }, { GP: 0.4 }, { GP: 0.4 }] }
      ]
    },
    {
      id: 'pitch_audio_focus', department: 'audio', milestone: 20, minEra: 0, maxEra: 6, categories: ['console', 'pc', 'handheld', 'hybrid', 'mobile', 'vr'],
      title: 'Định hướng Âm thanh: Hiệu ứng Đã tai hay Nhạc nền?',
      dialogue: 'Bộ phận Âm thanh đang lên kế hoạch thu âm. Sếp muốn ưu tiên tiếng hiệu ứng va chạm/kỹ năng thật đã tai hay dồn lực cho bản nhạc chủ đề?',
      choices: [
        { id: 'punchy_sfx', label: 'Hiệu ứng Âm thanh Đã tai (+4% thời gian, tăng điểm Lối chơi & Kỹ thuật)', timeMod: 0.04, bugDelta: 0, hypeDelta: 4, audienceMult: 1.05, morale: 7, eraMods: [{ PW: 0.4, TB: 0.3 }, { PW: 0.4, TB: 0.3 }, { PW: 0.4, TB: 0.3 }, { PW: 0.4, TB: 0.3 }, { PW: 0.4, TB: 0.3 }, { PW: 0.4, TB: 0.3 }, { PW: 0.4, TB: 0.3 }] },
        { id: 'main_theme', label: 'Bản Nhạc Chủ đề Giàu cảm xúc (+6% thời gian, tăng mạnh Cốt truyện/OST)', timeMod: 0.06, bugDelta: 0, hypeDelta: 6, audienceMult: 1.06, morale: 9, eraMods: [{ SC: 0.6 }, { SC: 0.7 }, { SC: 0.7 }, { SC: 0.6 }, { SC: 0.6 }, { SC: 0.6 }, { SC: 0.6 }] }
      ]
    },
    {
      id: 'pitch_chiptune_hook', department: 'audio', milestone: 50, minEra: 0, maxEra: 6, categories: ['console', 'pc', 'handheld', 'hybrid', 'mobile', 'vr'],
      title: 'Đầu tư Giai điệu Nhạc nền Bắt tai (Chiptune / OST)',
      dialogue: 'Phần nhạc nền hiện tại khá đơn giản. Sếp có muốn dành thêm chút thời gian viết giai điệu bắt tai để người chơi ngân nga mãi không quên không?',
      choices: [
        { id: 'catchy_hook', label: 'Duyệt viết Giai điệu Bắt tai (+6% thời gian, +6 Thu hút, mạnh ở GĐ 1-3)', timeMod: 0.06, bugDelta: 0, hypeDelta: 6, audienceMult: 1.06, morale: 9, eraMods: [{ SC: 0.6, GP: 0.3 }, { SC: 0.7, GP: 0.4 }, { SC: 0.6, GP: 0.3 }, { SC: 0.4 }, { SC: 0.4 }, { SC: 0.4 }, { SC: 0.4 }] },
        { id: 'minimal_sfx', label: 'Chỉ giữ tiếng hiệu ứng gọn nhẹ để tiết kiệm thời gian (-4% thời gian)', timeMod: -0.04, bugDelta: 0, hypeDelta: 0, audienceMult: 0.98, morale: 2, eraMods: [{ SC: 0.1 }, { SC: -0.2 }, { SC: -0.4 }, { SC: -0.5 }, { SC: -0.4 }, { SC: -0.4 }, { SC: -0.4 }] }
      ]
    },
    {
      id: 'pitch_dynamic_ost', department: 'audio', milestone: 80, minEra: 0, maxEra: 6, categories: ['console', 'pc', 'handheld', 'hybrid', 'mobile', 'vr'],
      title: 'Nhạc Đấu trùm & Chuyển nhịp Theo Kịch tính',
      dialogue: 'Em muốn phối thêm đoạn nhạc chuyển nhịp gấp gáp khi người chơi sắp hết máu hoặc gặp trùm cuối. Cần thêm ít thời gian cân bằng âm lượng!',
      choices: [
        { id: 'dynamic_music', label: 'Duyệt Nhạc Chuyển nhịp (+6% thời gian, +1 Lỗi, tăng điểm Cốt truyện & Lối chơi)', timeMod: 0.06, bugDelta: 1, hypeDelta: 6, audienceMult: 1.06, morale: 10, eraMods: [{ SC: 0.5, PW: 0.3 }, { SC: 0.6, PW: 0.3 }, { SC: 0.6, PW: 0.3 }, { SC: 0.6, PW: 0.3 }, { SC: 0.6, PW: 0.3 }, { SC: 0.6, PW: 0.3 }, { SC: 0.6, PW: 0.3 }] },
        { id: 'static_music', label: 'Dùng nhạc lặp cố định cho gọn nhẹ', timeMod: 0, bugDelta: 0, hypeDelta: 0, audienceMult: 1.0, morale: -2, eraMods: [{}, {}, {}, {}, {}, {}, {}] }
      ]
    },
    {
      id: 'pitch_age_rating', department: 'qa', milestone: 20, minEra: 0, maxEra: 6, categories: ['console', 'pc', 'handheld', 'hybrid', 'mobile'],
      title: 'Định hướng Độ tuổi & Kiểm duyệt Nội dung',
      dialogue: 'Đội Kiểm thử cần chốt tiêu chuẩn nội dung từ sớm: làm thân thiện để gia đình và trẻ nhỏ đều mua được, hay giữ nét gai góc cho game thủ lớn tuổi?',
      choices: [
        { id: 'family_friendly', label: 'Thân thiện Gia đình (+14% tệp khách đại chúng, tăng Thị hiếu)', timeMod: 0.02, bugDelta: -1, hypeDelta: 4, audienceMult: 1.14, morale: 5, eraMods: [{ GP: 0.4 }, { GP: 0.4 }, { GP: 0.3 }, { GP: 0.3 }, { GP: 0.3 }, { GP: 0.3 }, { GP: 0.3 }] },
        { id: 'edgy_mature', label: 'Giữ nét Gai góc / Trưởng thành (+8 Thu hút, tăng Cốt truyện, kén khách hơn)', timeMod: 0, bugDelta: 0, hypeDelta: 8, audienceMult: 0.96, morale: 8, eraMods: [{ SC: 0.3 }, { SC: 0.4 }, { SC: 0.6, PW: 0.2 }, { SC: 0.6, PW: 0.2 }, { SC: 0.5, PW: 0.2 }, { SC: 0.5, PW: 0.2 }, { SC: 0.5, PW: 0.2 }] }
      ]
    },
    {
      id: 'pitch_internal_playtest', department: 'qa', milestone: 50, minEra: 0, maxEra: 6, categories: ['console', 'pc', 'handheld', 'hybrid', 'mobile', 'vr'],
      title: 'Tổ chức Buổi Chơi thử Nghiệm (Playtest)',
      dialogue: 'Bản dựng giữa kỳ đã chơi được rồi. Sếp có muốn tổ chức một đợt Playtest kỹ để bắt lỗi sớm và chỉnh lại độ cân bằng màn chơi không?',
      choices: [
        { id: 'run_playtest', label: 'Mở đợt Playtest (+6% thời gian, -6 Lỗi, tăng điểm Lối chơi & Kỹ thuật)', timeMod: 0.06, bugDelta: -6, hypeDelta: 5, audienceMult: 1.06, morale: 8, eraMods: [{ PW: 0.4, TB: 0.4 }, { PW: 0.4, TB: 0.4 }, { PW: 0.4, TB: 0.4 }, { PW: 0.4, TB: 0.4 }, { PW: 0.4, TB: 0.4 }, { PW: 0.4, TB: 0.4 }, { PW: 0.4, TB: 0.4 }] },
        { id: 'skip_playtest', label: 'Bỏ qua để chạy thẳng về đích (+3 Lỗi, -3 Hài lòng)', timeMod: -0.04, bugDelta: 3, hypeDelta: 0, audienceMult: 1.0, morale: -3, eraMods: [{}, {}, {}, {}, {}, {}, {}] }
      ]
    },
    {
      id: 'pitch_press_preview', department: 'qa', milestone: 80, minEra: 0, maxEra: 6, categories: ['console', 'pc', 'handheld', 'hybrid', 'mobile', 'vr'],
      title: 'Gửi Bản chơi thử cho Tạp chí / Nhà phê bình',
      dialogue: 'Sắp đến ngày phát hành! Tụi em có thể đóng gói bản chơi thử gửi trước cho báo giới để kéo Thu hút, nhưng nếu còn nhiều lỗi sẽ phản tác dụng đấy sếp.',
      choices: [
        { id: 'send_preview', label: 'Gửi Bản thử sớm (+14 Thu hút, +10% tệp mua, đòi hỏi ít lỗi)', timeMod: 0.03, bugDelta: -2, hypeDelta: 14, audienceMult: 1.10, morale: 8, eraMods: [{ GP: 0.4 }, { GP: 0.5 }, { GP: 0.5 }, { GP: 0.5 }, { GP: 0.5 }, { GP: 0.5 }, { GP: 0.5 }] },
        { id: 'keep_secret', label: 'Giữ kín tới ngày mở bán (-2 Lỗi vì tập trung sửa lỗi cuối)', timeMod: 0, bugDelta: -2, hypeDelta: 2, audienceMult: 1.0, morale: 4, eraMods: [{ TB: 0.2 }, { TB: 0.2 }, { TB: 0.2 }, { TB: 0.2 }, { TB: 0.2 }, { TB: 0.2 }, { TB: 0.2 }] }
      ]
    },
    {
      id: 'pitch_lootbox', department: 'qa', milestone: 80, minEra: 3, maxEra: 6, categories: ['console', 'pc', 'mobile'],
      title: 'Mô hình Kiếm tiền Hậu phát hành',
      dialogue: 'Bộ phận Kinh doanh đề xuất nhét thêm Hộp quà Quay thưởng (Loot Box) để tăng 55% doanh thu. Sếp quyết sao?',
      choices: [
        { id: 'expansion', label: 'Chỉ bán Bản Mở rộng Lớn (An toàn, tăng uy tín)', timeMod: 0, bugDelta: 0, hypeDelta: 5, audienceMult: 1.12, morale: 10, eraMods: [{}, {}, { GP: 0.3 }, { GP: 0.3 }, { GP: 0.5 }, { GP: 0.6 }, { GP: 0.6 }] },
        { id: 'lootbox', label: 'Nhét Loot Box (+55% tiền thu, coi chừng bão tẩy chay từ GĐ 5!)', timeMod: 0.04, bugDelta: 2, hypeDelta: -10, audienceMult: 1.55, morale: -15, banGotyFromEra5: true, eraMods: [{}, {}, {}, { GP: -0.2 }, { GP: -2.5, PW: -1.0 }, { GP: -2.8, PW: -1.2 }, { GP: -2.5, PW: -1.0 }] },
        { id: 'free_dlc', label: 'Cam kết Cập nhật Miễn phí (Bán bền bỉ đường dài)', timeMod: 0.05, bugDelta: -4, hypeDelta: 15, audienceMult: 1.15, morale: 14, extraWeeks: 8, eraMods: [{}, {}, {}, { GP: 0.3 }, { GP: 0.8 }, { GP: 0.9 }, { GP: 0.9 }] }
      ]
    },
    // ================= 15 THẺ CÂU HỎI MỞ RỘNG (NÂNG TỔNG LÊN 40 THẺ ĐA DẠNG 5 PHÒNG BAN) =================
    {
      id: 'pitch_engine_reuse', department: 'engineering', milestone: 20, minEra: 1, maxEra: 6, categories: ['console', 'pc', 'handheld', 'hybrid', 'mobile', 'vr'],
      title: 'Tái sử dụng Lõi Engine cũ hay Viết Lõi Mới?',
      dialogue: 'Dự án mới có thể dùng lại bộ mã nguồn lõi từ game trước để chạy siêu nhanh, hoặc viết lại kiến trúc mới cho bứt phá kỹ thuật. Sếp chọn hướng nào?',
      choices: [
        { id: 'new_core', label: 'Viết Lõi Engine mới (+12% thời gian, +4 Lỗi, bứt phá Kỹ thuật)', timeMod: 0.12, bugDelta: 4, hypeDelta: 8, audienceMult: 1.08, morale: 8, eraMods: [{}, { TB: 0.5, GP: 0.2 }, { TB: 0.7, GP: 0.3 }, { TB: 0.7, GP: 0.4 }, { TB: 0.8, GP: 0.4 }, { TB: 0.8, GP: 0.5 }, { TB: 0.8, GP: 0.5 }] },
        { id: 'reuse_core', label: 'Tái sử dụng Lõi cũ (-10% thời gian, -4 Lỗi, tiết kiệm sức đội)', timeMod: -0.10, bugDelta: -4, hypeDelta: 0, audienceMult: 1.0, morale: 4, stressDelta: -5, eraMods: [{}, { TB: 0.1 }, { TB: -0.2 }, { TB: -0.3 }, { TB: -0.3 }, { TB: -0.2 }, { TB: -0.2 }] }
      ]
    },
    {
      id: 'pitch_cloud_crosssave', department: 'engineering', milestone: 50, minEra: 3, maxEra: 6, categories: ['console', 'pc', 'hybrid', 'mobile'],
      title: 'Lưu Đám mây (Cloud Save) & Đồng bộ Đa thiết bị',
      dialogue: 'Người chơi ngày nay hay chuyển qua lại giữa nhiều máy. Tụi em có thể tích hợp đồng bộ Cloud Save và tự sao lưu dữ liệu. Sếp duyệt không?',
      choices: [
        { id: 'add_cloud', label: 'Tích hợp Cloud Save (+6% thời gian, +2 Lỗi, tăng mạnh Thị hiếu GĐ 4-7)', timeMod: 0.06, bugDelta: 2, hypeDelta: 8, audienceMult: 1.12, morale: 6, eraMods: [{}, {}, {}, { GP: 0.4, TB: 0.2 }, { GP: 0.6, TB: 0.3 }, { GP: 0.7, TB: 0.4 }, { GP: 0.7, TB: 0.4 }] },
        { id: 'local_only', label: 'Chỉ lưu cục bộ trên máy cho gọn (-2 Lỗi, nhanh tiến độ)', timeMod: -0.02, bugDelta: -2, hypeDelta: 0, audienceMult: 0.98, morale: 2, eraMods: [{}, {}, {}, {}, { GP: -0.2 }, { GP: -0.4 }, { GP: -0.4 }] }
      ]
    },
    {
      id: 'pitch_day1_patch', department: 'engineering', milestone: 80, minEra: 3, maxEra: 6, categories: ['console', 'pc', 'hybrid', 'mobile', 'vr'],
      title: 'Bản vá Ngày đầu (Day-1 Patch) hay Cắt bớt Tính năng phụ?',
      dialogue: 'Còn vài tuần là xuất bản nhưng vẫn còn vài tính năng chưa thật trơn tru. Sếp muốn ép tiến độ làm bản vá ngày đầu hay cắt gọn phần phụ cho thật sạch?',
      choices: [
        { id: 'trim_clean', label: 'Cắt gọn tính năng phụ cho sạch (-5 Lỗi, -6 Stress, ổn định kỹ thuật)', timeMod: 0, bugDelta: -5, hypeDelta: 2, audienceMult: 1.02, morale: 10, stressDelta: -6, eraMods: [{}, {}, {}, { TB: 0.4, PW: 0.2 }, { TB: 0.5, GP: 0.3 }, { TB: 0.6, GP: 0.4 }, { TB: 0.6, GP: 0.4 }] },
        { id: 'rush_day1', label: 'Nhồi hết vào Bản vá Ngày đầu (-6% thời gian, +12 Stress, +5 Lỗi)', timeMod: -0.06, bugDelta: 5, hypeDelta: 8, audienceMult: 1.08, morale: -10, stressDelta: 12, eraMods: [{}, {}, {}, { GP: -0.2 }, { TB: -0.4, GP: -0.5 }, { TB: -0.6, GP: -0.8 }, { TB: -0.6, GP: -0.7 }] }
      ]
    },
    {
      id: 'pitch_art_direction', department: 'art', milestone: 20, minEra: 1, maxEra: 6, categories: ['console', 'pc', 'handheld', 'hybrid', 'mobile', 'vr'],
      title: 'Định hướng Tạo hình: Cách điệu Nghệ thuật hay Siêu thực?',
      dialogue: 'Đội Mỹ thuật đang chọn phong cách chủ đạo: đồ họa cách điệu giàu bản sắc hay tả thực sắc nét để phô diễn phần cứng?',
      choices: [
        { id: 'stylized_art', label: 'Cách điệu Nghệ thuật Độc bản (+4% thời gian, bền đẹp mọi thời đại)', timeMod: 0.04, bugDelta: -1, hypeDelta: 7, audienceMult: 1.09, morale: 12, eraMods: [{}, { TB: 0.4, GP: 0.4 }, { TB: 0.4, GP: 0.4 }, { TB: 0.5, GP: 0.5 }, { TB: 0.6, GP: 0.5 }, { TB: 0.7, GP: 0.6 }, { TB: 0.7, GP: 0.6 }] },
        { id: 'realistic_art', label: 'Tả thực Sắc nét (+12% thời gian, +4 Lỗi, cực hút mắt GĐ 3-5)', timeMod: 0.12, bugDelta: 4, hypeDelta: 14, audienceMult: 1.14, morale: 6, eraMods: [{}, { TB: 0.3 }, { TB: 0.8, GP: 0.5 }, { TB: 0.8, GP: 0.5 }, { TB: 0.6, GP: 0.3 }, { TB: 0.4, GP: 0.2 }, { TB: 0.5, GP: 0.2 }] }
      ]
    },
    {
      id: 'pitch_cutscene_style', department: 'art', milestone: 50, minEra: 2, maxEra: 6, categories: ['console', 'pc', 'hybrid', 'vr'],
      title: 'Cắt cảnh Cốt truyện: Phim CGI hay Dựng trực tiếp (In-Engine)?',
      dialogue: 'Sếp muốn tụi em dựng phim cắt cảnh CGI hoành tráng để kéo truyền thông, hay dựng trực tiếp trong engine cho chuyển cảnh liền mạch?',
      choices: [
        { id: 'in_engine_cutscene', label: 'Dựng trực tiếp In-Engine (+5% thời gian, mượt mà & tăng Lối chơi)', timeMod: 0.05, bugDelta: 1, hypeDelta: 6, audienceMult: 1.06, morale: 8, eraMods: [{}, {}, { PW: 0.3, TB: 0.2 }, { PW: 0.4, TB: 0.4 }, { PW: 0.5, TB: 0.5 }, { PW: 0.6, TB: 0.5 }, { PW: 0.6, TB: 0.5 }] },
        { id: 'cgi_movie', label: 'Đầu tư Phim Cắt cảnh CGI (+11% thời gian, +15 Thu hút & Cốt truyện)', timeMod: 0.11, bugDelta: 2, hypeDelta: 15, audienceMult: 1.12, morale: 10, eraMods: [{}, {}, { SC: 0.8, GP: 0.5 }, { SC: 0.7, GP: 0.4 }, { SC: 0.5, GP: 0.2 }, { SC: 0.4 }, { SC: 0.4 }] }
      ]
    },
    {
      id: 'pitch_ui_accessibility', department: 'art', milestone: 80, minEra: 2, maxEra: 6, categories: ['console', 'pc', 'handheld', 'hybrid', 'mobile', 'vr'],
      title: 'Bộ Tùy chọn Trợ năng (Cỡ chữ, Hỗ trợ Mù màu & HUD gọn)',
      dialogue: 'Trước khi ra mắt, đội UI/UX muốn thêm chế độ chỉnh cỡ phụ đề, lọc màu cho người mù màu và tùy biến giao diện. Sếp có ủng hộ không?',
      choices: [
        { id: 'add_access', label: 'Bổ sung Trợ năng toàn diện (+5% thời gian, +14% tệp khách & Uy tín)', timeMod: 0.05, bugDelta: 0, hypeDelta: 8, audienceMult: 1.14, morale: 12, eraMods: [{}, {}, { GP: 0.2 }, { GP: 0.4, PW: 0.2 }, { GP: 0.6, PW: 0.3 }, { GP: 0.7, PW: 0.3 }, { GP: 0.7, PW: 0.3 }] },
        { id: 'basic_ui', label: 'Giữ giao diện mặc định để kịp lịch phát hành', timeMod: 0, bugDelta: 0, hypeDelta: 0, audienceMult: 1.0, morale: -2, eraMods: [{}, {}, {}, {}, {}, { GP: -0.2 }, { GP: -0.2 }] }
      ]
    },
    {
      id: 'pitch_tutorial_design', department: 'design', milestone: 20, minEra: 0, maxEra: 6, categories: ['console', 'pc', 'handheld', 'hybrid', 'mobile', 'vr'],
      title: 'Thiết kế Màn Hướng dẫn Tân thủ (Tutorial)',
      dialogue: 'Ta nên lồng ghép màn hướng dẫn trực quan ngay trong 10 phút đầu để ai cũng dễ chơi, hay thả người chơi tự mày mò như phong cách cổ điển?',
      choices: [
        { id: 'smart_tutorial', label: 'Hướng dẫn Khéo léo trong Màn đầu (+5% thời gian, +12% tệp khách)', timeMod: 0.05, bugDelta: 1, hypeDelta: 4, audienceMult: 1.12, morale: 7, eraMods: [{ PW: 0.2 }, { PW: 0.3, GP: 0.2 }, { PW: 0.4, GP: 0.3 }, { PW: 0.5, GP: 0.4 }, { PW: 0.5, GP: 0.5 }, { PW: 0.5, GP: 0.5 }, { PW: 0.5, GP: 0.5 }] },
        { id: 'no_handholding', label: 'Tự do Mày mò Không cầm tay chỉ việc (Hợp game thủ hardcore)', timeMod: -0.03, bugDelta: -1, hypeDelta: 3, audienceMult: 0.96, morale: 6, eraMods: [{ PW: 0.5 }, { PW: 0.5 }, { PW: 0.3 }, { PW: 0.2, GP: -0.2 }, { PW: 0.4, GP: -0.1 }, { PW: 0.5 }, { PW: 0.5 }] }
      ]
    },
    {
      id: 'pitch_endgame_replay', department: 'design', milestone: 50, minEra: 1, maxEra: 6, categories: ['console', 'pc', 'handheld', 'hybrid', 'mobile', 'vr'],
      title: 'Chế độ Chơi lại (New Game+ & Bảng xếp hạng Thử thách)',
      dialogue: 'Nhiều fan muốn phá đảo xong vẫn còn thử thách để cày tiếp. Sếp cho em thêm chế độ New Game+ và bảng xếp hạng tốc độ nhé?',
      choices: [
        { id: 'add_ngplus', label: 'Thêm New Game+ & Đua Top (+8% thời gian, kéo dài vòng đời bán)', timeMod: 0.08, bugDelta: 2, hypeDelta: 10, audienceMult: 1.10, morale: 10, extraWeeks: 4, eraMods: [{}, { PW: 0.5, GP: 0.3 }, { PW: 0.5, GP: 0.4 }, { PW: 0.5, GP: 0.4 }, { PW: 0.6, GP: 0.5 }, { PW: 0.6, GP: 0.5 }, { PW: 0.6, GP: 0.5 }] },
        { id: 'single_journey', label: 'Tập trung 1 hành trình cô đọng duy nhất (-2 Lỗi)', timeMod: 0, bugDelta: -2, hypeDelta: 0, audienceMult: 1.0, morale: 3, eraMods: [{}, { SC: 0.2 }, { SC: 0.2 }, { SC: 0.2 }, { SC: 0.2 }, { SC: 0.2 }, { SC: 0.2 }] }
      ]
    },
    {
      id: 'pitch_localization', department: 'design', milestone: 80, minEra: 1, maxEra: 6, categories: ['console', 'pc', 'handheld', 'hybrid', 'mobile', 'vr'],
      title: 'Bản địa hóa Đa ngôn ngữ (Việt, Anh, Nhật, Hàn, Âu)',
      dialogue: 'Game đang nhận được sự quan tâm từ nhiều thị trường quốc tế. Sếp có muốn đầu tư dịch thuật đa ngôn ngữ trước khi phát hành không?',
      choices: [
        { id: 'full_loc', label: 'Dịch Đa ngôn ngữ Toàn cầu (+8% thời gian, +22% tệp khách quốc tế!)', timeMod: 0.08, bugDelta: 1, hypeDelta: 12, audienceMult: 1.22, morale: 10, eraMods: [{}, { GP: 0.3 }, { GP: 0.4, SC: 0.2 }, { GP: 0.5, SC: 0.3 }, { GP: 0.6, SC: 0.3 }, { GP: 0.7, SC: 0.4 }, { GP: 0.7, SC: 0.4 }] },
        { id: 'single_lang', label: 'Chỉ phát hành 1 ngôn ngữ chính để ra mắt nhanh', timeMod: 0, bugDelta: 0, hypeDelta: 0, audienceMult: 1.0, morale: 0, eraMods: [{}, {}, {}, {}, {}, {}, {}] }
      ]
    },
    {
      id: 'pitch_voice_acting', department: 'audio', milestone: 20, minEra: 2, maxEra: 6, categories: ['console', 'pc', 'hybrid', 'mobile', 'vr'],
      title: 'Lồng tiếng Nhân vật (Full Voice Acting) hay Hộp thoại Chữ?',
      dialogue: 'Dung lượng đĩa và bộ nhớ đã đủ rộng cho giọng nói thật! Sếp muốn thuê diễn viên lồng tiếng toàn bộ hay giữ hộp thoại chữ truyền thống?',
      choices: [
        { id: 'full_va', label: 'Thuê Lồng tiếng Toàn bộ (+10% thời gian, bứt phá Cốt truyện & Thu hút)', timeMod: 0.10, bugDelta: 2, hypeDelta: 12, audienceMult: 1.12, morale: 10, eraMods: [{}, {}, { SC: 0.8, GP: 0.4 }, { SC: 0.8, GP: 0.5 }, { SC: 0.7, GP: 0.5 }, { SC: 0.7, GP: 0.5 }, { SC: 0.7, GP: 0.5 }] },
        { id: 'text_box', label: 'Giữ Hộp thoại Chữ + Tiếng biểu cảm gọn nhẹ (-4% thời gian)', timeMod: -0.04, bugDelta: -1, hypeDelta: 0, audienceMult: 1.0, morale: 4, eraMods: [{}, {}, { SC: 0.2 }, { SC: -0.1 }, { SC: -0.2 }, { SC: -0.2 }, { SC: -0.2 }] }
      ]
    },
    {
      id: 'pitch_live_orchestra', department: 'audio', milestone: 50, minEra: 2, maxEra: 6, categories: ['console', 'pc', 'hybrid', 'vr'],
      title: 'Thu âm Dàn nhạc Giao hưởng Thực tế hay Nhạc Điện tử?',
      dialogue: 'Với quy mô dự án này, sếp có muốn mời dàn nhạc giao hưởng thu âm trực tiếp bộ OST để tranh giải Âm thanh xuất sắc không?',
      choices: [
        { id: 'orchestra_ost', label: 'Thu âm Dàn nhạc Giao hưởng (+9% thời gian, +0.9 điểm Âm thanh/SC)', timeMod: 0.09, bugDelta: 0, hypeDelta: 12, audienceMult: 1.10, morale: 14, eraMods: [{}, {}, { SC: 0.9, GP: 0.3 }, { SC: 0.9, GP: 0.4 }, { SC: 0.9, GP: 0.4 }, { SC: 0.9, GP: 0.4 }, { SC: 0.9, GP: 0.4 }] },
        { id: 'synth_ost', label: 'Phối Nhạc Điện tử Hiện đại (+3% thời gian, gọn nhẹ & bắt tai)', timeMod: 0.03, bugDelta: 0, hypeDelta: 5, audienceMult: 1.04, morale: 7, eraMods: [{}, {}, { SC: 0.4, PW: 0.2 }, { SC: 0.4, PW: 0.2 }, { SC: 0.5, PW: 0.2 }, { SC: 0.5, PW: 0.2 }, { SC: 0.5, PW: 0.2 }] }
      ]
    },
    {
      id: 'pitch_soundtrack_release', department: 'audio', milestone: 80, minEra: 1, maxEra: 6, categories: ['console', 'pc', 'handheld', 'hybrid', 'mobile', 'vr'],
      title: 'Phát hành Album Nhạc game (OST) & Âm thanh Không gian 3D',
      dialogue: 'Bộ nhạc nền lần này cực kỳ cuốn! Ta có thể đánh bóng thêm hiệu ứng âm thanh vòm và tung Album OST kèm ngày ra mắt để giữ nhiệt cộng đồng.',
      choices: [
        { id: 'ost_spatial', label: 'Tung Album OST & Âm thanh Vòm (+5% thời gian, +10 Thu hút, bán bền hơn)', timeMod: 0.05, bugDelta: 1, hypeDelta: 10, audienceMult: 1.08, morale: 12, extraWeeks: 3, eraMods: [{}, { SC: 0.5, GP: 0.2 }, { SC: 0.6, GP: 0.3 }, { SC: 0.6, TB: 0.2 }, { SC: 0.7, TB: 0.3 }, { SC: 0.7, TB: 0.3 }, { SC: 0.7, TB: 0.3 }] },
        { id: 'skip_ost', label: 'Giữ nhạc gói gọn trong game để ra mắt đúng hẹn', timeMod: 0, bugDelta: 0, hypeDelta: 0, audienceMult: 1.0, morale: 0, eraMods: [{}, {}, {}, {}, {}, {}, {}] }
      ]
    },
    {
      id: 'pitch_closed_beta', department: 'qa', milestone: 20, minEra: 3, maxEra: 6, categories: ['console', 'pc', 'hybrid', 'mobile', 'vr'],
      title: 'Mở Đợt Thử nghiệm Kín (Closed Beta) cùng Cộng đồng Fan',
      dialogue: 'Hạ tầng mạng đã rất thuận tiện! Tụi em đề xuất mời một nhóm fan trung thành vào test sớm để bắt lỗi mạng và cân bằng ngay từ đầu.',
      choices: [
        { id: 'run_beta', label: 'Mở Closed Beta (+6% thời gian, -7 Lỗi, +14 Thu hút & +10% tệp khách)', timeMod: 0.06, bugDelta: -7, hypeDelta: 14, audienceMult: 1.10, morale: 9, eraMods: [{}, {}, {}, { TB: 0.4, GP: 0.4 }, { TB: 0.5, GP: 0.5 }, { TB: 0.6, GP: 0.6 }, { TB: 0.6, GP: 0.6 }] },
        { id: 'internal_only', label: 'Giữ kín tuyệt đối để tránh lộ cốt truyện (-2 Lỗi)', timeMod: 0, bugDelta: -2, hypeDelta: 2, audienceMult: 1.0, morale: 4, eraMods: [{}, {}, {}, { SC: 0.3 }, { SC: 0.3 }, { SC: 0.3 }, { SC: 0.3 }] }
      ]
    },
    {
      id: 'pitch_crunch_balance', department: 'qa', milestone: 50, minEra: 0, maxEra: 6, categories: ['console', 'pc', 'handheld', 'hybrid', 'mobile', 'vr'],
      title: 'Tăng ca Nước rút (Crunch) hay Giữ Nhịp Làm việc Lành mạnh?',
      dialogue: 'Khối lượng công việc giữa dự án đang dồn khá nhiều. Sếp muốn phát động tăng ca để rút ngắn tiến độ, hay nới thêm chút lịch để anh em đỡ Stress?',
      choices: [
        { id: 'healthy_pace', label: 'Giữ Nhịp Lành mạnh (+6% thời gian, -10 Stress, +12 Hài lòng, -4 Lỗi)', timeMod: 0.06, bugDelta: -4, hypeDelta: 4, audienceMult: 1.04, morale: 12, stressDelta: -10, eraMods: [{ TB: 0.3 }, { TB: 0.3, GP: 0.2 }, { TB: 0.3, GP: 0.2 }, { TB: 0.4, GP: 0.3 }, { TB: 0.4, GP: 0.5 }, { TB: 0.5, GP: 0.6 }, { TB: 0.5, GP: 0.6 }] },
        { id: 'crunch_mode', label: 'Tăng ca Nước rút (-10% thời gian, +16 Stress, -12 Hài lòng, +5 Lỗi)', timeMod: -0.10, bugDelta: 5, hypeDelta: 0, audienceMult: 1.0, morale: -12, stressDelta: 16, eraMods: [{}, {}, { TB: -0.2 }, { TB: -0.3 }, { TB: -0.4, GP: -0.4 }, { TB: -0.5, GP: -0.6 }, { TB: -0.5, GP: -0.6 }] }
      ]
    },
    {
      id: 'pitch_cert_hardware', department: 'qa', milestone: 80, minEra: 0, maxEra: 6, categories: ['console', 'pc', 'handheld', 'hybrid', 'mobile', 'vr'],
      title: 'Kiểm định Tương thích Phần cứng & Độ Ổn định Khởi chạy',
      dialogue: 'Trước khi gửi đĩa/bản dựng đi phát hành, đội QA muốn rà soát kỹ lỗi treo máy trên các đời phần cứng khác nhau. Sếp duyệt thêm chút thời gian nhé?',
      choices: [
        { id: 'deep_cert', label: 'Rà soát Tương thích Kỹ (+6% thời gian, -6 Lỗi, cộng mạnh Kỹ thuật)', timeMod: 0.06, bugDelta: -6, hypeDelta: 3, audienceMult: 1.06, morale: 7, eraMods: [{ TB: 0.5 }, { TB: 0.5, GP: 0.2 }, { TB: 0.6, GP: 0.2 }, { TB: 0.6, GP: 0.3 }, { TB: 0.6, GP: 0.3 }, { TB: 0.7, GP: 0.4 }, { TB: 0.7, GP: 0.4 }] },
        { id: 'quick_smoke', label: 'Chạy kiểm tra nhanh để kịp ngày mở bán (-2% thời gian, +3 Lỗi)', timeMod: -0.02, bugDelta: 3, hypeDelta: 2, audienceMult: 1.0, morale: -2, eraMods: [{}, {}, { TB: -0.2 }, { TB: -0.3 }, { TB: -0.4 }, { TB: -0.5 }, { TB: -0.5 }] }
      ]
    }
  ],

  rivalStudios: [
    'NintenCore', 'PolySoft Entertainment', 'ValveWave', 'RockForge',
    'FromPixel', 'CapStar', 'SegaNova', 'IndiCraft Labs'
  ],

  marketingCampaigns: [
    {
      id: 'mkt_print',
      name: 'Quảng cáo Tạp chí & Tờ rơi',
      unlock_year: 1977,
      baseCost: 1800,
      hypeGain: 12,
      audienceBonus: 0.05,
      minProgressPct: 0,
      desc: 'Đặt trang quảng cáo in màu trên các tạp chí game uy tín.'
    },
    {
      id: 'mkt_demo',
      name: 'Phát hành Bản chơi thử (Demo)',
      unlock_year: 1986,
      baseCost: 4500,
      hypeGain: 20,
      audienceBonus: 0.10,
      minProgressPct: 40,
      desc: 'Cho game thủ trải nghiệm sớm màn đầu (Yêu cầu tiến độ ≥ 40%).'
    },
    {
      id: 'mkt_tv',
      name: 'Trailer Quảng cáo Truyền hình (TV Spot)',
      unlock_year: 1993,
      baseCost: 10000,
      hypeGain: 30,
      audienceBonus: 0.15,
      minProgressPct: 0,
      desc: 'Phát sóng đoạn phim giới thiệu ấn tượng trên khung giờ vàng.'
    },
    {
      id: 'mkt_expo',
      name: 'Gian hàng Triển lãm Game (E3 / Gamescom)',
      unlock_year: 1996,
      baseCost: 18000,
      hypeGain: 40,
      audienceBonus: 0.22,
      minProgressPct: 30,
      bugRiskThreshold: 15,
      desc: 'Trưng bày chơi trực tiếp tại hội chợ (Cảnh báo: > 15 Lỗi sẽ bị chê giật lag!).'
    },
    {
      id: 'mkt_influencer',
      name: 'Tài trợ Streamer & Mạng xã hội',
      unlock_year: 2014,
      baseCost: 25000,
      hypeGain: 48,
      audienceBonus: 0.30,
      minProgressPct: 0,
      desc: 'Phủ sóng dày đặc trên YouTube/Twitch (+10 Thu hút nếu có Chuyên Gia Truyền Thông).'
    },
    {
      id: 'mkt_esports',
      name: 'Giải đấu Esports & Sự kiện Toàn cầu',
      unlock_year: 2018,
      baseCost: 38000,
      hypeGain: 55,
      audienceBonus: 0.38,
      minProgressPct: 50,
      desc: 'Tổ chức giải đấu biểu diễn quy mô toàn cầu (Yêu cầu tiến độ ≥ 50%).'
    }
  ]
};

// Map tra cứu O(1) cho toàn bộ Engine
DATA_PACK.platformsMap = new Map(DATA_PACK.platforms.map(p => [p.id, p]));
DATA_PACK.techMap = new Map(DATA_PACK.techTree.map(t => [t.id, t]));
DATA_PACK.genresMap = new Map(DATA_PACK.combosConfig.genres.map(g => [g.id, g]));
DATA_PACK.mechanicsMap = new Map(DATA_PACK.combosConfig.mechanics.map(m => [m.id, m]));
DATA_PACK.playModesMap = new Map(DATA_PACK.playModes.map(pm => [pm.id, pm]));
DATA_PACK.traitsMap = new Map(DATA_PACK.traitsConfig.map(tr => [tr.id, tr]));
DATA_PACK.legendaryMap = new Map(DATA_PACK.legendaryStaff.map(l => [l.id, l]));
DATA_PACK.marketingMap = new Map(DATA_PACK.marketingCampaigns.map(m => [m.id, m]));