// src/main.js (v3.3 — Nối PlatformArtFactory 36 hệ máy Isometric + Kích hoạt Pháo hoa Ăn mừng + Full v3.2.3)
import { DATA_PACK } from './data/gameData.js';
import { EventBus, Store, GameLoop, createInitialState, formatMoney } from './core/Core.js';
import { MarketEngine } from './engine/MarketEngine.js';
import { ProjectEngine, HEADCOUNT_RULES } from './engine/ProjectEngine.js';
import { ReviewSalesEngine } from './engine/ReviewSalesEngine.js';
import { SimulationEngine } from './engine/SimulationEngine.js';
import { OfficeCanvas, DESKS_PER_FLOOR } from './render/OfficeCanvas.js';
import { BoxArtFactory } from './render/BoxArtFactory.js';
import { PlatformArtFactory } from './render/PlatformArtFactory.js';
import { SoundEngine } from './audio/SoundEngine.js';
import { resolvePitchDialogue } from './services/PitchDialogueService.js';

// ================= KHỞI TẠO HỆ THỐNG =================
const bus = new EventBus();
const store = new Store(createInitialState('normal', DATA_PACK), bus);
store.load();

store.getState().meta.speed = 0;

const sfx = new SoundEngine();
const market = new MarketEngine(store, DATA_PACK, bus);
const project = new ProjectEngine(store, DATA_PACK, bus);
const reviewSales = new ReviewSalesEngine(store, DATA_PACK, market, bus);
const sim = new SimulationEngine(store, DATA_PACK, market, project, reviewSales, bus);
const canvas = new OfficeCanvas(document.getElementById('office-canvas'), store, bus, DATA_PACK);
const boxArt = new BoxArtFactory();
const platformArt = new PlatformArtFactory();
const loop = new GameLoop(store, sim, canvas);

// ================= BẢNG DỊCH TIẾNG VIỆT =================
const DEPT_ORDER = ['engineering', 'art', 'design', 'audio', 'qa'];
const DEPT_VI = {
  engineering: 'Lập trình',
  art: 'Đồ họa',
  design: 'Thiết kế',
  audio: 'Âm thanh',
  qa: 'Kiểm thử (QA)'
};

const SCALE_VI = {
  indie: 'Độc lập (Indie)',
  aa: 'Tầm trung (AA)',
  aaa: 'Bom tấn (AAA)'
};

const MODE_VI = {
  offline: 'Chơi đơn (Offline)',
  lan: 'Mạng LAN',
  online: 'Trực tuyến (Online)',
  hybrid: 'Kết hợp (Hybrid)'
};

const CATEGORY_VI = {
  console: 'Máy chơi game (Console)',
  pc: 'Máy tính (PC)',
  handheld: 'Máy cầm tay',
  hybrid: 'Máy lai (Hybrid)',
  mobile: 'Di động',
  vr: 'Thực tế ảo (VR/XR)'
};

const PILLAR_UI = {
  code:   { icon: '💻', label: 'Lập trình' },
  art:    { icon: '🎨', label: 'Đồ họa' },
  design: { icon: '🎮', label: 'Thiết kế' },
  audio:  { icon: '🎵', label: 'Âm thanh' },
  qa:     { icon: '🔍', label: 'Kiểm thử' }
};

const DEPT_COLORS_UI = {
  engineering: { main: '#2563eb', text: '#1d4ed8', bg: '#dbeafe' },
  art:         { main: '#db2777', text: '#be185d', bg: '#fce7f3' },
  design:      { main: '#ea580c', text: '#c2410c', bg: '#ffedd5' },
  audio:       { main: '#7c3aed', text: '#6d28d9', bg: '#ede9fe' },
  qa:          { main: '#16a34a', text: '#15803d', bg: '#dcfce7' }
};

let staffDeptFilter = 'all';
let staffBatchMode = false;
const staffSelectedIds = new Set();

function getDeptLabel(dept) { return DEPT_VI[dept] || dept; }
function getScaleLabel(scale) { return SCALE_VI[scale] || (scale || '').toUpperCase(); }
function getPlayModeLabel(modeId) {
  return MODE_VI[modeId || 'offline'] || DATA_PACK.playModesMap?.get(modeId || 'offline')?.name || 'Chơi đơn (Offline)';
}
function getGenderLabel(gender) { return gender === 'female' ? 'Nữ' : 'Nam'; }

function getPlatformArtDataURL(plat) {
  return platformArt.getPlatformArtDataURL(plat);
}

function formatTechOptionLabel(t, fee, wks) {
  if (t.outputBonus) {
    return `${t.name} — ${formatMoney(fee)} (${wks} tuần) [+${Math.round(t.outputBonus * 100)}% hiệu suất]`;
  }
  const plats = getPlatformsByTech(t.id).slice(0, 3).join(', ');
  return `${t.name} — ${formatMoney(fee)} (${wks} tuần)${plats ? ` [${plats}]` : ''}`;
}

function getCertBoxTitle(dept) {
  if (dept === 'engineering' || dept === 'art') return '🎓 Học Chứng chỉ Hệ máy Mới';
  return `🎓 Học Chứng chỉ Chuyên môn ${getDeptLabel(dept)}`;
}

// Tạo HTML danh sách tùy chọn Kỹ năng đặc biệt theo phân tầng Bậc & cảnh báo cộng dồn
function buildTraitOptionsHtml(staff, availTraits, era, fastMult) {
  let pickedFirstUnlocked = false;
  return availTraits.map(tr => {
    const fee = Math.round(tr.trainCost * era.I_era);
    const wks = Math.max(2, Math.round(tr.trainWeeks * fastMult));
    const unlocked = sim.isRankAtLeast(staff.rank, tr.minRank || 'F');
    const tierTag = tr.tier ? `T${tr.tier}` : 'T1';

    let stackNote = '';
    if (tr.maxStack) {
      const cnt = sim.getTraitTeamCount(tr.id);
      stackNote = cnt >= tr.maxStack
        ? ` [⚠ Đội đủ ${cnt}/${tr.maxStack}]`
        : ` [Đội: ${cnt}/${tr.maxStack}]`;
    }

    if (!unlocked) {
      return `<option value="${tr.id}" disabled>🔒 [Bậc ${tr.minRank}+] ★ ${tr.name} — ${formatMoney(fee)}</option>`;
    }
    const selAttr = !pickedFirstUnlocked ? 'selected' : '';
    pickedFirstUnlocked = true;
    return `<option value="${tr.id}" ${selAttr}>[${tierTag}] ★ ${tr.name} — ${formatMoney(fee)} (${wks} tuần)${stackNote}</option>`;
  }).join('');
}

function renderTraitsHtml(traits = []) {
  if (!traits.length) return '<span class="tag">Không có kỹ năng đặc biệt</span>';
  return traits.map(id => {
    const tr = DATA_PACK.traitsMap?.get(id);
    if (!tr) return `<span class="tag">${id}</span>`;
    const tierBadge = tr.tier ? `T${tr.tier} ` : '';
    return `<div style="margin-top:4px;"><span class="tag" style="border-color:var(--gold);color:var(--gold);">★ ${tierBadge}${tr.name}</span> <small style="color:var(--muted)">${tr.desc}</small></div>`;
  }).join('');
}

// ================= DOM & MODAL HELPERS =================
const $ = (id) => document.getElementById(id);
const modalOverlay = $('modal-overlay');
const modalTitle = $('modal-title');
const modalBody = $('modal-body');

let activePitchToken = 0;
let returnToReleaseAfterBrainstorm = false;

function openModal(title, html, lockClose = false) {
  store.getState().meta.pausedByModal = true;
  modalTitle.textContent = title;
  modalBody.innerHTML = html;
  $('btn-close-modal').style.display = lockClose ? 'none' : 'inline-block';
  modalOverlay.classList.remove('hidden');
}

function closeModal() {
  activePitchToken++;
  staffBatchMode = false;
  staffSelectedIds.clear();
  modalOverlay.classList.add('hidden');

  if (returnToReleaseAfterBrainstorm) {
    returnToReleaseAfterBrainstorm = false;
    const proj = store.getState().activeProject;
    if (proj && proj.weeksElapsed >= proj.totalWeeks) {
      bus.emit('PROJECT_READY_TO_RELEASE', proj);
      return;
    }
  }

  store.getState().meta.pausedByModal = false;
  renderHUD();
}

$('btn-close-modal').addEventListener('click', () => {
  sfx.playClickUI();
  closeModal();
});

// ================= THANH CHUYỂN TẦNG (FULL 4 TẦNG = 60 NV) =================
function ensureFloorSwitcher() {
  if ($('floor-switcher')) return $('floor-switcher');
  const frame = document.querySelector('.canvas-frame');
  if (!frame) return null;

  const bar = document.createElement('div');
  bar.id = 'floor-switcher';
  bar.className = 'floor-switcher';
  bar.addEventListener('click', (e) => {
    const reorgBtn = e.target.closest('#btn-reorg-seats');
    if (reorgBtn) {
      sfx.playClickUI();
      sim.reorganizeDesksByDepartment(true);
      renderFloorSwitcher();
      return;
    }
    const btn = e.target.closest('.floor-btn');
    if (!btn || btn.disabled) return;
    sfx.playClickUI();
    canvas.setFloor(Number(btn.dataset.floor));
    renderFloorSwitcher();
  });
  frame.appendChild(bar);
  return bar;
}

function renderFloorSwitcher() {
  const bar = ensureFloorSwitcher();
  if (!bar) return;

  const st = store.getState();
  const officeLvl = st.studio.officeLevel || 1;
  const unlockedFloors = canvas.getUnlockedFloors(officeLvl);

  const floorCounts = [0, 0, 0, 0, 0];
  st.staff.forEach((emp, idx) => {
    const slot = typeof emp.deskSlot === 'number' ? emp.deskSlot : idx;
    const fl = Math.min(4, Math.floor(slot / DESKS_PER_FLOOR) + 1);
    floorCounts[fl]++;
  });

  const office = DATA_PACK.officeLevels[officeLvl - 1];
  const buttonsHtml = [1, 2, 3, 4].map(fl => {
    const isUnlocked = fl <= unlockedFloors;
    const isActive = canvas.currentFloor === fl;
    const maxOnThisFloor = fl === 1 && officeLvl === 1 ? (office?.maxStaff || 5) : DESKS_PER_FLOOR;
    const lockHint = fl === 2 ? 'Mở ở Văn phòng Cấp 3 (Tầng Cao ốc)' : 'Mở ở Văn phòng Cấp 4 (Studio Campus)';

    return `
      <button type="button"
        class="floor-btn ${isActive ? 'active' : ''} ${!isUnlocked ? 'locked' : ''}"
        data-floor="${fl}"
        ${!isUnlocked ? `disabled title="${lockHint}"` : `title="Xem Tầng ${fl}"`}>
        ${isUnlocked ? `Tầng ${fl}` : `🔒 T${fl}`}
        <span class="floor-cnt">${isUnlocked ? `${floorCounts[fl]}/${maxOnThisFloor}` : ''}</span>
      </button>
    `;
  }).join('');

  bar.innerHTML = `<span class="floor-label">🏢</span>${buttonsHtml}<button type="button" class="floor-btn floor-reorg-btn" id="btn-reorg-seats" title="Xếp lại chỗ ngồi đúng khu phòng ban & dồn từ tầng trên xuống">🪑 Xếp chỗ</button>`;
}

bus.on('FLOOR_CHANGED', renderFloorSwitcher);

// ================= ĐẶT TÊN CÔNG TY ĐẦU GAME =================
function showStudioNamingModal() {
  const st = store.getState();
  const currentName = st.studio.name || 'Xưởng Game Việt';

  openModal('🏢 THÀNH LẬP CÔNG TY LÀM GAME (1977)', `
    <div class="px-hero-banner">
      <div class="px-hero-kicker">PIXEL STUDIO SIMULATOR • NĂM 1977</div>
      <div class="px-hero-title">CHÀO MỪNG ĐẾN KỶ NGUYÊN KHAI HOANG 8-BIT!</div>
      <div class="px-hero-sub">
        Từ một gara nhỏ năm 1977, hãy xây dựng đế chế làm game huyền thoại của riêng bạn xuyên suốt lịch sử ngành công nghiệp game.
      </div>
    </div>
    <div class="px-hero-stats">
      <div class="px-hero-stat">
        <span class="px-hero-stat-label">💰 Vốn khởi nghiệp</span>
        <span class="px-hero-stat-val" style="color:var(--green);">${formatMoney(st.finance.cash)}</span>
      </div>
      <div class="px-hero-stat">
        <span class="px-hero-stat-label">👥 Sáng lập viên</span>
        <span class="px-hero-stat-val">${st.staff.length} thành viên</span>
      </div>
      <div class="px-hero-stat">
        <span class="px-hero-stat-label">🕹️ Hệ máy đầu tiên</span>
        <span class="px-hero-stat-val">Atari 2600</span>
      </div>
    </div>
    <div class="px-hero-input-box">
      <div class="form-group">
        <label for="inp-studio-name">🏷️ Đặt tên Công ty của bạn (Tối đa 28 ký tự — gắn trên biển hiệu văn phòng & bảng vàng)</label>
        <input id="inp-studio-name" type="text" maxlength="28" value="${currentName}" placeholder="Nhập tên công ty của bạn..." />
      </div>
      <div style="margin-top:12px;display:flex;justify-content:flex-end;">
        <button class="px-btn primary" id="btn-confirm-studio-name" style="width:100%;padding:11px 16px;font-size:14.5px;">🚀 Xác nhận & Khai trương Văn phòng</button>
      </div>
    </div>
  `, true);

  const inp = $('inp-studio-name');
  const submitName = () => {
    const cleanName = (inp.value || '').trim().slice(0, 28) || 'Xưởng Game Việt';
    st.studio.name = cleanName;
    st.meta.studioNamed = true;
    project.addNote(`Khai trương công ty "${cleanName}" tại Gara năm 1977!`, 'good');
    sfx.playCash();
    closeModal();
  };

  $('btn-confirm-studio-name').addEventListener('click', submitName);
  inp.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') submitName();
  });
  setTimeout(() => {
    inp.focus();
    inp.select();
  }, 30);
}

// ================= HỒ SƠ CHI TIẾT KHI CLICK NHÂN VIÊN TRÊN CANVAS =================
function showStaffDetailModal(empId) {
  const st = store.getState();
  const s = st.staff.find(x => x.id === empId);
  if (!s) return;

  const era = reviewSales.getCurrentEra();
  const salary = sim.getStaffSalary(s);
  const nextRank = sim.getNextRankInfo(s);
  const mc = sim.getMasterclassInfo(s);
  const portrait = canvas.sprites.getPortraitDataURL(s, s.stamina < 30 ? 'tired' : 'idle', false);
  const availTechs = getTrainableTechsForStaff(s, st.clock.year);
  const maxTraits = sim.getMaxTraitsForStaff(s);
  const curTraitCount = (s.traits || []).length;
  const availTraits = getTrainableTraitsForStaff(s);
  const hasUnlockedTrait = availTraits.some(tr => sim.isRankAtLeast(s.rank, tr.minRank || 'F'));
  const certNames = s.certifiedTechs.map(id => DATA_PACK.techMap.get(id)?.name || id);
  const fastMult = (s.traits || []).includes('fast_learner') ? 0.70 : 1.0;
  const isVet = (s.yearsAtCompany || 0) >= 2;
  const slotNum = typeof s.deskSlot === 'number' ? s.deskSlot : 0;
  const empFloor = Math.floor(slotNum / DESKS_PER_FLOOR) + 1;

  const trainingLabel = s.training
    ? (s.training.type === 'tech'
        ? DATA_PACK.techMap.get(s.training.techId)?.name
        : s.training.type === 'trait'
          ? `★ ${DATA_PACK.traitsMap.get(s.training.traitId)?.name}`
          : s.training.type === 'workshop'
            ? 'Luyện kỹ năng +5'
            : s.training.type === 'masterclass'
              ? 'Khóa nâng cao +10 Giới hạn'
              : s.training.type)
    : '';

  const statRow = (label, val, color) => `
    <div class="stat-bar-row">
      <div class="stat-bar-head"><span>${label}</span><b>${val} / ${s.cap}</b></div>
      <div class="stat-bar-track"><div class="stat-bar-fill" style="width:${Math.min(100, val)}%;background:${color};"></div></div>
    </div>
  `;

  const slotHint = maxTraits < 3
    ? (maxTraits === 1 ? ' • Lên Bậc D mở ô 2' : ' • Lên Bậc A mở ô 3')
    : '';

  openModal(`👤 Hồ sơ Nhân viên — ${s.name}`, `
    <div class="staff-detail-grid">
      <div class="card">
        <div class="staff-card-top">
          <img class="pixel-portrait lg" src="${portrait}" alt="${s.name}" />
          <div style="flex:1;">
            <h4 style="margin:0;font-size:16px;">${s.name} <small style="color:var(--muted)">(${getGenderLabel(s.gender)})</small></h4>
            <div style="margin-top:4px;">
              <span class="tag">${getDeptLabel(s.department)} • Bậc ${s.rank}</span>
              <span class="tag">🏢 Tầng ${empFloor}</span>
              <span class="tag ${isVet ? 'ok' : ''}">Thâm niên: ${s.yearsAtCompany || 0} năm${isVet ? ' • Cốt cán' : ''}</span>
            </div>
            <div style="margin-top:6px;">
              Lương: <b style="color:var(--gold)">${formatMoney(salary)}/tháng</b> • Giới hạn: <b>${s.cap}</b>
            </div>
            ${nextRank
              ? `<small style="color:var(--blue)">⬆ Tăng Giới hạn lên ≥ ${nextRank.reqCap} để thăng Bậc ${nextRank.nextRank}</small>`
              : `<small style="color:var(--gold)">★ Đã đạt Bậc tối đa (S)</small>`}
          </div>
        </div>

        ${(() => {
          const si = sim.getStaffStressInfo(s);
          return `
            <div style="display:flex;gap:12px;flex-wrap:wrap;margin:8px 0;padding:8px 10px;background:#f8fafc;border:2px solid #cbd5e1;">
              <div>⚡ Thể lực: <b style="color:${s.stamina < 30 ? 'var(--red)' : 'var(--green)'}">${s.stamina}%</b></div>
              <div>😊 Hài lòng: <b style="color:${s.morale < 40 ? 'var(--red)' : 'var(--blue)'}">${s.morale}%</b></div>
              <div>🔥 Stress: <b style="color:${si.color}">${si.stress}% (${si.label})</b></div>
              <div>⏱ Làm liên tục: <b>${si.weeks} tuần</b></div>
              ${si.penaltyPct > 0 ? `<div style="width:100%;font-size:12px;color:${si.color};font-weight:700;">⚠ Áp lực làm việc liên tục làm giảm -${si.penaltyPct}% hiệu suất! Hãy cho cả đội đi Team Building xả Stress.</div>` : ''}
            </div>
          `;
        })()}

        <div style="margin:8px 0;">
          ${statRow('💻 Lập trình', s.stats.code, '#0284c7')}
          ${statRow('⚙️ Tối ưu', s.stats.opt, '#0ea5e9')}
          ${statRow('🎨 Đồ họa', s.stats.art, '#db2777')}
          ${statRow('🎮 Thiết kế', s.stats.design, '#d97706')}
          ${statRow('🎵 Âm thanh', s.stats.audio, '#7c3aed')}
          ${statRow('🔍 Kiểm thử (QA)', s.stats.qa, '#16a34a')}
        </div>

        <div style="margin-top:8px;">
          <b>Kỹ năng đặc biệt (${curTraitCount}/${maxTraits} ô):</b>
          <div style="margin-top:3px;">${renderTraitsHtml(s.traits)}</div>
        </div>

        <div style="margin-top:8px;">
          <b>Chứng chỉ hiện có:</b>
          <div style="margin-top:4px;">${certNames.length ? certNames.map(n => `<span class="tag ok">${n}</span>`).join('') : '<span class="tag">Chưa có</span>'}</div>
        </div>
      </div>

      <div class="card">
        <h4>🎓 Đào tạo & Quản trị Nhân sự</h4>
        ${s.training
          ? `<div class="alert-box info" style="margin-top:10px;">🎓 Nhân viên đang đi học <b>${trainingLabel}</b>.<br/>Thời gian còn lại: <b>${s.training.weeksLeft} tuần</b>.</div>`
          : `
            <div class="train-box">
              <div class="train-box-title">${getCertBoxTitle(s.department)}</div>
              ${availTechs.length ? `
                <select id="detail-sel-tech" style="width:100%;margin-bottom:6px;padding:6px;border-radius:6px;">
                  ${availTechs.map(t => {
                    const fee = Math.round(t.base_cost * era.I_era * t.difficulty_mult);
                    const wks = Math.max(1, Math.round(t.weeks * fastMult));
                    return `<option value="${t.id}">${formatTechOptionLabel(t, fee, wks)}</option>`;
                  }).join('')}
                </select>
                <button class="px-btn primary" id="detail-btn-tech" style="width:100%;">Cho đi học chứng chỉ này</button>
              ` : `<div style="color:var(--muted);font-size:12px;">Đã học đủ chứng chỉ khả dụng cho năm ${st.clock.year}.</div>`}
            </div>

            <div class="train-box" style="margin-top:10px;">
              <div class="train-box-title">★ Học Kỹ năng Đặc biệt (${curTraitCount}/${maxTraits} ô${slotHint})</div>
              ${curTraitCount >= maxTraits
                ? `<div style="color:var(--muted);font-size:12px;">Đã đầy ${maxTraits}/${maxTraits} ô kỹ năng của Bậc ${s.rank}.${maxTraits < 3 ? ' Hãy học Khóa nâng cao để thăng bậc mở thêm ô.' : ''}</div>`
                : availTraits.length ? `
                  <select id="detail-sel-trait" style="width:100%;margin-bottom:6px;padding:6px;border-radius:6px;">
                    ${buildTraitOptionsHtml(s, availTraits, era, fastMult)}
                  </select>
                  <button class="px-btn accent" id="detail-btn-trait" style="width:100%;" ${hasUnlockedTrait ? '' : 'disabled'}>
                    ${hasUnlockedTrait ? 'Đào tạo kỹ năng đặc biệt' : '🔒 Cần thăng bậc để mở khóa kỹ năng mới'}
                  </button>
                ` : `<div style="color:var(--muted);font-size:12px;">Đã học hết kỹ năng đặc biệt của phòng ban này.</div>`}
            </div>

            <div style="margin-top:12px;display:flex;flex-direction:column;gap:8px;">
              <button class="px-btn" id="detail-btn-workshop">📈 Luyện kỹ năng +5 (${formatMoney(1200 * era.I_era)} • ${Math.max(1, Math.round(2 * fastMult))} tuần)</button>
              <button class="px-btn" id="detail-btn-master" ${mc.maxed ? 'disabled' : ''}>${mc.maxed ? '🏅 Đã đạt Giới hạn tối đa (100)' : `🏅 Khóa nâng cao +10 Giới hạn (${formatMoney(mc.cost)} • ${mc.weeks} tuần)`}</button>
              ${st.staff.length > 1
                ? `<button class="px-btn danger" id="detail-btn-fire" style="margin-top:6px;">🚪 Sa thải nhân viên</button>`
                : `<small style="color:var(--muted);text-align:center;">Không thể sa thải nhân viên cuối cùng của studio.</small>`}
            </div>
          `}
      </div>
    </div>
  `);

  const btnTech = $('detail-btn-tech');
  if (btnTech) btnTech.addEventListener('click', () => {
    const r = sim.startTraining(s.id, 'tech', $('detail-sel-tech').value, true);
    if (r.ok) sfx.playCash();
    else bus.emit('TOAST', { text: r.msg, kind: 'warn' });
    showStaffDetailModal(s.id);
  });

  const btnTrait = $('detail-btn-trait');
  if (btnTrait) btnTrait.addEventListener('click', () => {
    const r = sim.startTraining(s.id, 'trait', $('detail-sel-trait').value, false);
    if (r.ok) sfx.playCash();
    else bus.emit('TOAST', { text: r.msg, kind: 'warn' });
    showStaffDetailModal(s.id);
  });

  const btnWork = $('detail-btn-workshop');
  if (btnWork) btnWork.addEventListener('click', () => {
    const r = sim.startTraining(s.id, 'workshop');
    if (r.ok) sfx.playClickUI();
    else bus.emit('TOAST', { text: r.msg, kind: 'warn' });
    showStaffDetailModal(s.id);
  });

  const btnMaster = $('detail-btn-master');
  if (btnMaster) btnMaster.addEventListener('click', () => {
    const r = sim.startTraining(s.id, 'masterclass');
    if (r.ok) sfx.playClickUI();
    else bus.emit('TOAST', { text: r.msg, kind: 'warn' });
    showStaffDetailModal(s.id);
  });

  const btnFire = $('detail-btn-fire');
  if (btnFire) btnFire.addEventListener('click', () => {
    sfx.playClickUI();
    const imp = sim.getFireImpactPreview(s);
    const delayWarn = (st.activeProject && imp.projectDelayWeeks > 0)
      ? `\n• Dự án hiện tại bị trễ thêm +${imp.projectDelayWeeks} tuần!`
      : '';
    const warnText = imp.isVeteran
      ? `⚠ CẢNH BÁO SA THẢI NHÂN SỰ LÂU NĂM!\n${s.name} đã gắn bó ${imp.tenure} năm.\nSa thải sẽ gây ra:\n• Toàn đội Hoang mang +${imp.anxietyGain}% (điểm lên chậm hơn, bàn Đào não nhiều Mảnh Tắc nghẽn, dễ sinh lỗi)\n• Hài lòng tập thể -${imp.moraleDrop}%\n• Trợ cấp nghỉ việc 80% lương tháng${delayWarn}\n\nBạn có chắc chắn muốn sa thải thay vì giữ lại đào tạo?`
      : `Sa thải ${s.name} (Thâm niên ${imp.tenure} năm)?\n• Hoang mang nội bộ +${imp.anxietyGain}%\n• Hài lòng tập thể -${imp.moraleDrop}%\n• Trợ cấp 50% lương tháng`;

    if (!confirm(warnText)) return;
    const r = sim.fireStaff(s.id);
    if (r.ok) closeModal();
    else bus.emit('TOAST', { text: r.msg, kind: 'warn' });
  });
}

bus.on('STAFF_CLICKED', (empId) => {
  sfx.playClickUI();
  showStaffDetailModal(empId);
});

// ================= GIAO DIỆN ĐÀO NÃO / SƠ ĐỒ TƯ DUY (FRAGMENT 9x9) =================
function showBrainstormModal(lastFeedback = '') {
  const st = store.getState();
  const proj = st.activeProject;
  if (!proj) return;

  const bs = project.ensureBrainstormBoard();
  const ctx = project.getBrainstormContext();
  const genreObj = DATA_PACK.genresMap.get(proj.genre);
  const floorMults = [1.0, 1.25, 1.55, 1.90, 2.25];
  const curMult = floorMults[Math.min(floorMults.length - 1, bs.floor - 1)];

  const weightHint = genreObj
    ? `Ưu tiên của thể loại <b>${genreObj.name}</b>: Lập trình <b>${Math.round(genreObj.weights.code * 100)}%</b> • Đồ họa <b>${Math.round(genreObj.weights.art * 100)}%</b> • Thiết kế <b>${Math.round(genreObj.weights.design * 100)}%</b> • Âm thanh <b>${Math.round(genreObj.weights.audio * 100)}%</b>`
    : '';

  const deptSummary = ['code', 'art', 'design', 'audio', 'qa'].map(k => {
    const info = ctx.deptInfo[k];
    const ui = PILLAR_UI[k];
    return `<span class="tag ${info.count > 0 ? 'ok' : ''}">${ui.icon} ${ui.label}: ${info.count > 0 ? `${info.count} người` : 'Kiêm nhiệm 50%'}</span>`;
  }).join('');

  const gridHtml = bs.grid.map((row, r) => row.map((tile, c) => {
    const tileCost = tile.kind === 'blocker' ? ctx.blockerCost : (tile.cost || 10);
    const canAfford = bs.ap >= tileCost;
    let cls = `frag-tile state-${tile.state} kind-${tile.kind}`;
    if (tile.pillar) cls += ` pillar-${tile.pillar}`;
    if (tile.tier === 2 && tile.kind === 'pillar') cls += ' tier-high';
    if (tile.state === 'available' && !canAfford) cls += ' no-ap';

    let inner = '';
    let tooltip = '';
    if (tile.kind === 'wall') {
      inner = `<span class="frag-icon">⛔</span><span class="frag-sub">Giới hạn</span>`;
    } else if (tile.state === 'fog') {
      inner = `<span class="frag-icon">❓</span><span class="frag-sub">Sương mù</span>`;
    } else if (tile.kind === 'center') {
      inner = `<span class="frag-icon">🧠</span><span class="frag-sub">Trung tâm</span>`;
    } else if (tile.state === 'dug') {
      inner = `<span class="frag-icon">✓</span><span class="frag-sub">Đã đào</span>`;
    } else if (tile.kind === 'portal') {
      inner = `<span class="frag-icon">🌀</span><span class="frag-name">Tầng ${bs.floor + 1}</span><span class="frag-cost">${tileCost} AP</span>`;
      tooltip = `Cổng xuống Tầng tư duy ${bs.floor + 1} (Tặng +5 AP)`;
    } else if (tile.kind === 'lightning') {
      inner = `<span class="frag-icon">⚡</span><span class="frag-name">Nối mạch</span><span class="frag-cost">${tileCost} AP</span>`;
      tooltip = 'Đào miễn phí tối đa 4 ô ngẫu nhiên xung quanh';
    } else if (tile.kind === 'blocker') {
      inner = `<span class="frag-icon">🚧</span><span class="frag-name">Tắc nghẽn</span><span class="frag-cost">${tileCost} AP</span>`;
      tooltip = `Phá tắc nghẽn (${tileCost} AP — xóa 3 Lỗi & mở tầm nhìn 2 ô)`;
    } else if (tile.kind === 'gold') {
      const ui = PILLAR_UI[tile.pillar] || PILLAR_UI.code;
      inner = `<span class="frag-icon">🌟${ui.icon}</span><span class="frag-name">${ui.label}</span><span class="frag-cost">${tileCost} AP</span>`;
      tooltip = `Đột phá ${ui.label} (x2 điểm + Thu hút)`;
    } else {
      const ui = PILLAR_UI[tile.pillar] || PILLAR_UI.code;
      inner = `<span class="frag-icon">${ui.icon}</span><span class="frag-name">${ui.label}${tile.tier === 2 ? ' x2' : ''}</span><span class="frag-cost">${tileCost} AP</span>`;
      tooltip = `Tăng điểm ${ui.label}${tile.tier === 2 ? ' (Cấp cao)' : ''}`;
    }

    return `<button type="button" class="${cls}" data-r="${r}" data-c="${c}" ${tooltip ? `title="${tooltip}"` : ''} ${tile.state !== 'available' ? 'disabled' : ''}>${inner}</button>`;
  }).join('')).join('');

  const activeStreakEntries = Object.entries(bs.activeStreaks || {})
    .filter(([, cnt]) => cnt >= 1)
    .sort((a, b) => b[1] - a[1]);

  const streakPillsHtml = activeStreakEntries.length
    ? `<div class="bs-stat-pill">🔥 Chuỗi: ${activeStreakEntries.map(([p, cnt]) => {
        const ui = PILLAR_UI[p] || { icon: '', label: p };
        const hint = cnt >= 3 ? '+30%' : cnt === 2 ? '+15%' : 'Đào tiếp +15%';
        return `<span>${ui.icon} ${ui.label} <b>x${cnt}</b> <small>(${hint})</small></span>`;
      }).join(' • ')}</div>`
    : '';

  openModal(`🧠 Sơ đồ Tư duy 9×9 (Đào não) — ${proj.title}`, `
    <div class="brainstorm-top">
      <div class="bs-stat-pill">⚡ Điểm Ý tưởng: <b style="color:var(--gold);font-size:15px;">${bs.ap} / ${bs.maxAp} AP</b> <small>(+${ctx.weeklyAp} AP/tuần)</small></div>
      <div class="bs-stat-pill">🌀 Tầng tư duy: <b>${bs.floor} / ${bs.maxFloors}</b> <small>(Hệ số thưởng <b>${curMult}x</b>)</small></div>
      <div class="bs-stat-pill">🐞 Lỗi: <b style="color:${proj.bugs > 12 ? 'var(--red)' : 'var(--green)'}">${proj.bugs}</b> • 🔥 Thu hút: <b>${Math.round(proj.hype)}</b></div>
      ${streakPillsHtml}
    </div>

    <div class="alert-box info" style="margin:6px 0 8px;padding:8px 12px;font-size:12.5px;">
      ${weightHint}<br/>
      <div style="margin-top:4px;">${deptSummary}</div>
      <div style="margin-top:5px;font-weight:700;">
        Điểm dự án hiện tại:
        <span style="color:var(--blue)">💻 Lập trình ${proj.points.code}</span> •
        <span style="color:var(--pink)">🎨 Đồ họa ${proj.points.art}</span> •
        <span style="color:var(--gold)">🎮 Thiết kế ${proj.points.design}</span> •
        <span style="color:var(--purple)">🎵 Âm thanh ${proj.points.audio}</span>
      </div>
    </div>

    ${ctx.anx > 0 ? `<div class="alert-box" style="margin:6px 0;padding:7px 12px;font-size:12px;">⚠ Nội bộ đang Hoang mang <b>${Math.round(ctx.anx)}%</b>: xuất hiện thêm Mảnh Tắc nghẽn (🚧) và điểm đào bị giảm <b>-${Math.round(ctx.anx * 0.45)}%</b>.</div>` : ''}
    ${lastFeedback ? `<div class="bs-feedback">${lastFeedback}</div>` : ''}

    <div class="fragment-grid">${gridHtml}</div>

    <div class="bs-legend">
      <span>⚡ <b>Nối mạch:</b> Đào miễn phí tối đa 4 ô xung quanh & tích/cộng dồn Chuỗi Combo cho các ô được nối</span>
      <span>🌟 <b>Mảnh Vàng (🌟💻/🎨/🎮/🎵/🔍):</b> x2 điểm phòng ban đó + Thu hút</span>
      <span>🔍 <b>Kiểm thử:</b> Dọn Lỗi (nếu đã 0 Lỗi sẽ tối ưu trụ cột thấp nhất)</span>
      <span>🚧 <b>Tắc nghẽn:</b> Tốn ${ctx.blockerCost} AP — xóa 3 Lỗi & mở tầm nhìn 2 ô</span>
      <span>🔥 <b>Chuỗi Combo:</b> Đào liên tiếp cùng phòng ban nhận +15% (x2) / +30% (x3+)</span>
      <span>⛔ <b>Giới hạn:</b> Khóa cứng, phải đi vòng</span>
      <span>🌀 <b>Cổng Tầng:</b> Sang bàn mới thưởng cao hơn (+5 AP) & giữ nguyên Chuỗi Combo</span>
    </div>
    ${returnToReleaseAfterBrainstorm ? `
      <button type="button" class="px-btn primary" id="btn-bs-back-release" style="width:100%;margin-top:10px;">
        📢 Đã dùng xong AP — Quay lại Phát hành Game
      </button>
    ` : ''}
  `);

  const btnBackRelease = $('btn-bs-back-release');
  if (btnBackRelease) {
    btnBackRelease.addEventListener('click', () => {
      sfx.playClickUI();
      closeModal();
    });
  }

  modalBody.querySelectorAll('.frag-tile.state-available').forEach(btn => {
    btn.addEventListener('click', () => {
      const r = Number(btn.dataset.r);
      const c = Number(btn.dataset.c);
      const res = project.digFragmentTile(r, c);
      if (res.ok) {
        if (res.descended) sfx.playCash();
        else sfx.playClickUI();
        showBrainstormModal(res.msg);
      } else {
        sfx.playCrisisFail();
        bus.emit('TOAST', { text: res.msg, kind: 'warn' });
      }
    });
  });
}

// ================= GIAO DIỆN CHIẾN DỊCH MARKETING =================
function showMarketingModal() {
  const st = store.getState();
  const proj = st.activeProject;
  if (!proj) return;

  const era = reviewSales.getCurrentEra();
  const rule = HEADCOUNT_RULES[proj.scale] || HEADCOUNT_RULES.indie;
  const maxMkt = rule.maxMarketing || 2;
  const used = proj.usedMarketingIds || [];
  const pct = Math.min(100, Math.round((proj.weeksElapsed / Math.max(1, proj.totalWeeks)) * 100));

  const cardsHtml = (DATA_PACK.marketingCampaigns || []).map(c => {
    const cost = Math.round(c.baseCost * era.I_era);
    const alreadyUsed = used.includes(c.id);
    const lockedYear = st.clock.year < c.unlock_year;
    const lockedPct = pct < (c.minProgressPct || 0);
    const limitReached = used.length >= maxMkt;
    const canRun = !alreadyUsed && !lockedYear && !lockedPct && !limitReached && st.finance.cash >= cost;

    let btnText = `📣 Chạy chiến dịch (${formatMoney(cost)})`;
    if (alreadyUsed) btnText = '✅ Đã triển khai';
    else if (lockedYear) btnText = `🔒 Mở từ năm ${c.unlock_year}`;
    else if (lockedPct) btnText = `🔒 Cần tiến độ ≥ ${c.minProgressPct}%`;
    else if (limitReached) btnText = `Đã đạt giới hạn (${maxMkt}/${maxMkt})`;

    return `
      <div class="card">
        <h4 style="margin:0 0 4px;">${c.name}</h4>
        <div style="font-size:12.5px;color:var(--muted);margin-bottom:6px;">${c.desc}</div>
        <div style="margin-bottom:8px;">
          <span class="tag ok">+${c.hypeGain} Thu hút</span>
          <span class="tag">+${Math.round(c.audienceBonus * 100)}% Tệp khách</span>
          <span class="tag" style="color:var(--gold);border-color:var(--gold);">${formatMoney(cost)}</span>
        </div>
        <button type="button" class="px-btn primary btn-run-mkt" data-id="${c.id}" style="width:100%;" ${canRun ? '' : 'disabled'}>${btnText}</button>
      </div>
    `;
  }).join('');

  openModal(`📣 Chiến dịch Marketing — ${proj.title}`, `
    <div class="alert-box info" style="margin-bottom:10px;">
      🔥 <b>Thu hút hiện tại:</b> <b>${Math.round(proj.hype)} / 100</b> •
      📊 <b>Tiến độ dự án:</b> <b>${pct}%</b> •
      📣 <b>Đã chạy:</b> <b>${used.length} / ${maxMkt} chiến dịch</b> •
      💰 <b>Quỹ:</b> <b>${formatMoney(st.finance.cash)}</b><br/>
      <small>⚠ Lưu ý: Nếu đẩy Thu hút ≥ 85 nhưng game bị chấm dưới 7.0/10 sẽ bị phản ứng ngược (Overhype: -0.5 Thị hiếu, -4 Uy tín).</small>
    </div>
    <div class="card-grid">${cardsHtml}</div>
  `);

  modalBody.querySelectorAll('.btn-run-mkt').forEach(btn => {
    btn.addEventListener('click', () => {
      const r = project.runMarketingCampaign(btn.dataset.id);
      if (r.ok) sfx.playCash();
      else bus.emit('TOAST', { text: r.msg, kind: 'warn' });
      showMarketingModal();
    });
  });
}

// ================= ĐẤU NỐI SỰ KIỆN, NOTE & ÂM THANH =================
bus.on('POINTS_GENERATED', () => sfx.playPointTick());

bus.on('TOAST', ({ text, kind }) => {
  if (text.startsWith('Hoàn thành gia công')) sfx.playCash();
  const el = document.createElement('div');
  el.className = `toast ${kind || ''}`;
  el.textContent = text;
  $('toast-container').appendChild(el);
  setTimeout(() => el.remove(), 4500);
});

// ================= CHỈ SỐ HOANG MANG TRÊN HUD & NÚT NOTE =================
function ensureAnxietyBadge() {
  if ($('hud-anxiety')) return $('hud-anxiety');
  const repEl = $('hud-rep');
  if (!repEl || !repEl.parentElement) return null;
  const badge = document.createElement('span');
  badge.id = 'hud-anxiety';
  badge.className = repEl.className || 'hud-pill';
  badge.style.cssText = 'margin-left:6px;font-weight:600;';
  repEl.parentElement.insertBefore(badge, repEl.nextSibling);
  return badge;
}

function ensureStressBadge() {
  if ($('hud-stress')) return $('hud-stress');
  const anxEl = ensureAnxietyBadge() || $('hud-rep');
  if (!anxEl || !anxEl.parentElement) return null;
  const badge = document.createElement('button');
  badge.type = 'button';
  badge.id = 'hud-stress';
  badge.className = 'hud-pill';
  badge.style.cssText = 'cursor:pointer;font-weight:700;';
  badge.addEventListener('click', () => {
    sfx.playClickUI();
    showStaffModal('teambuilding');
  });
  anxEl.parentElement.insertBefore(badge, anxEl.nextSibling);
  return badge;
}

function ensureNoteButton() {
  if ($('btn-studio-note')) return $('btn-studio-note');
  const host = $('btn-history')?.parentElement || $('active-project-panel')?.parentElement || document.body;
  const btn = document.createElement('button');
  btn.type = 'button';
  btn.id = 'btn-studio-note';
  btn.className = 'px-btn accent';
  btn.style.cssText = 'margin-top:8px;width:100%;';
  btn.textContent = '📝 Ghi chú (0)';
  btn.addEventListener('click', () => {
    sfx.playClickUI();
    showNotesModal();
  });
  host.appendChild(btn);
  return btn;
}

function updateNoteButton() {
  const btn = ensureNoteButton();
  const count = (store.getState().logs || []).length;
  btn.textContent = `📝 Ghi chú (${count})`;
}

function showNotesModal() {
  const logs = store.getState().logs || [];
  const html = logs.length
    ? logs.map(item => {
        const badgeColor = item.kind === 'warn' ? 'var(--red)' : item.kind === 'good' ? 'var(--green)' : 'var(--blue)';
        return `<div class="card" style="margin-bottom:8px;padding:8px 12px;">
          <small style="color:var(--muted)">${item.time}</small> • <b style="color:${badgeColor}">${item.kind === 'warn' ? 'CẢNH BÁO' : item.kind === 'good' ? 'TÍCH CỰC' : 'THAY ĐỔI'}</b>
          <div style="margin-top:3px;">${item.text}</div>
        </div>`;
      }).join('')
    : '<p style="color:var(--muted)">Chưa có ghi nhận thay đổi nào.</p>';

  openModal('Sổ Ghi Chú Hoạt Động Studio (150 dòng gần nhất)', `
    <div style="margin-bottom:10px;display:flex;justify-content:flex-end;">
      <button class="px-btn danger" id="btn-clear-notes">Xóa ghi chú</button>
    </div>
    ${html}
  `);

  $('btn-clear-notes').addEventListener('click', () => {
    sfx.playClickUI();
    store.getState().logs = [];
    updateNoteButton();
    showNotesModal();
  });
}

bus.on('LOG_UPDATED', updateNoteButton);

$('active-project-panel').addEventListener('click', (e) => {
  if (e.target.closest('#btn-open-brainstorm')) {
    sfx.playClickUI();
    showBrainstormModal();
  } else if (e.target.closest('#btn-open-marketing')) {
    sfx.playClickUI();
    showMarketingModal();
  }
});

// ================= CẬP NHẬT HUD =================
function renderHUD() {
  const st = store.getState();
  const era = DATA_PACK.erasConfig.eras[st.clock.eraIndex];
  const office = DATA_PACK.officeLevels[st.studio.officeLevel - 1];
  const anx = Math.round(st.studio.anxiety || 0);

  $('hud-era').textContent = era.name;
  $('hud-date').textContent = `Tháng ${st.clock.month} / Tuần ${st.clock.week} — Năm ${st.clock.year}`;

  const cashEl = $('hud-cash');
  cashEl.textContent = formatMoney(st.finance.cash);
  cashEl.classList.toggle('negative', st.finance.cash < 0);

  $('hud-staff-count').textContent = `Nhân sự: ${st.staff.length}/${office.maxStaff}`;
  $('hud-fans').textContent = `Người hâm mộ: ${st.studio.fans.toLocaleString()}`;
  $('hud-rep').textContent = `Uy tín: ${st.studio.reputation}`;
  $('hud-trophies').textContent = `Cúp năm: ${st.studio.gotyTrophies}`;
  $('news-ticker').textContent = st.news;

  const anxBadge = ensureAnxietyBadge();
  if (anxBadge) {
    anxBadge.textContent = `Hoang mang: ${anx}%`;
    anxBadge.style.color = anx >= 40 ? '#dc2626' : anx >= 15 ? '#d97706' : '#16a34a';
    anxBadge.title = anx > 0
      ? `Điểm lên chậm -${Math.round(anx * 0.45)}% | Tỷ lệ Lỗi +${Math.round(anx * 0.8)}% | Thời gian game mới +${Math.round(anx * 0.3)}%`
      : 'Nội bộ ổn định, không bị ảnh hưởng tâm lý.';
  }

  const stressSum = sim.getStudioStressSummary();
  const tbStatus = sim.getTeamBuildingStatus();
  const activeTrip = tbStatus.activeTrip;
  const stressBadge = ensureStressBadge();
  if (stressBadge) {
    if (activeTrip) {
      stressBadge.textContent = `${activeTrip.icon} Team Building (${activeTrip.weeksLeft}w)`;
      stressBadge.style.color = '#0284c7';
      stressBadge.classList.remove('pulse-ready');
      stressBadge.title = `Cả công ty đang đi ${activeTrip.name} (còn ${activeTrip.weeksLeft}/${activeTrip.totalWeeks} tuần). Văn phòng tạm trống!`;
    } else {
      stressBadge.textContent = `Stress TB: ${stressSum.avgStress}%`;
      stressBadge.style.color = stressSum.avgStress >= 65 ? '#dc2626' : stressSum.avgStress >= 35 ? '#d97706' : '#16a34a';
      stressBadge.classList.toggle('pulse-ready', tbStatus.recommended);
      stressBadge.title = stressSum.avgPenaltyPct > 0
        ? `Hiệu suất giảm -${stressSum.avgPenaltyPct}% • Dễ sinh lỗi +${stressSum.bugStressPct}% • Bấm để mở Team Building xả Stress!`
        : 'Nhân viên đang thoải mái. Bấm để xem lịch Team Building (1–2 lần/năm).';
    }
  }

  // Phát sáng nút Nhân sự khi có đợt ứng viên mới chưa xem hoặc cần Team Building xả Stress
  const staffBtn = $('btn-staff');
  if (staffBtn) {
    const hasNew = !!st.meta.hasUnreadCandidates && st.candidates.length > 0;
    const needTB = tbStatus.recommended;
    staffBtn.classList.toggle('pulse-ready', hasNew || needTB);
    if (hasNew) {
      staffBtn.textContent = `👥 Nhân sự (+${st.candidates.length} mới)`;
    } else if (activeTrip) {
      staffBtn.textContent = `👥 Nhân sự (${activeTrip.icon} Đi chơi)`;
    } else if (needTB) {
      staffBtn.textContent = `👥 Nhân sự (🏕️ Stress!)`;
    } else {
      staffBtn.textContent = '👥 Nhân sự';
    }
  }

  const curSpeed = st.meta.speed;
  [0, 1, 2, 4].forEach(s => {
    const btn = $(`btn-speed-${s}`);
    if (!btn) return;
    btn.classList.toggle('active', s === curSpeed);
    if (s === 0) btn.textContent = curSpeed === 0 ? '⏸ Đang dừng (0x)' : '⏸ Dừng (0x)';
    if (s === 1) btn.textContent = curSpeed === 0 ? '▶ Bắt Đầu (1x)' : '1x';
  });

  const pPanel = $('active-project-panel');
  const tripBanner = activeTrip
    ? `<div style="margin-bottom:8px;padding:6px 8px;background:#e0f2fe;border:2px solid #0284c7;color:#0369a1;font-size:12px;font-weight:700;">${activeTrip.icon} Đang đi ${activeTrip.name} • Còn ${activeTrip.weeksLeft}/${activeTrip.totalWeeks} tuần (Văn phòng tạm trống!)</div>`
    : '';

  if (st.activeProject) {
    const p = st.activeProject;
    const bs = project.ensureBrainstormBoard();
    const pct = Math.min(100, Math.round((p.weeksElapsed / p.totalWeeks) * 100));
    const platNames = p.platformIds.map(id => DATA_PACK.platformsMap.get(id).name).join(', ');
    const readyGlow = bs.ap >= 10 ? 'pulse-ready' : '';
    const maxMkt = HEADCOUNT_RULES[p.scale]?.maxMarketing || 2;
    const usedMkt = (p.usedMarketingIds || []).length;

    pPanel.classList.remove('hidden');
    pPanel.innerHTML = `
      ${tripBanner}
      <strong style="color:var(--gold);font-size:14px;">${p.title}</strong>
      <span class="tag">${getScaleLabel(p.scale)}</span>
      <span class="tag">${getPlayModeLabel(p.playMode)}</span>
      ${p.isSequel ? `<span class="tag ok">Phần ${p.sequelNumber}</span>` : ''}
      ${p.isPolishMode ? '<span class="polish-badge">DỌN LỖI</span>' : ''}<br/>
      <small style="color:var(--muted)">Hệ máy: ${platNames} • ${p.mechanic}</small>
      <div class="progress-bar"><div class="progress-fill" style="width:${pct}%"></div></div>
      <div>Tiến độ: <b>${pct}%</b> (${p.weeksElapsed}/${p.totalWeeks} tuần) | Thu hút: <b>${Math.round(p.hype)}</b></div>
      <div class="pillar-grid">
        <span style="color:var(--blue)">Lập trình: ${p.points.code}</span>
        <span style="color:var(--pink)">Đồ họa: ${p.points.art}</span>
        <span style="color:var(--gold)">Thiết kế: ${p.points.design}</span>
        <span style="color:var(--purple)">Âm thanh: ${p.points.audio}</span>
      </div>
      <div style="margin-top:5px;font-weight:600;color:${p.bugs > 15 ? 'var(--red)' : 'var(--green)'}">Lỗi tồn đọng: ${p.bugs}</div>
      ${anx > 0 ? `<div style="margin-top:4px;font-size:11.5px;color:#dc2626;">⚠ Hoang mang ${anx}%: Điểm -${Math.round(anx * 0.45)}% • Lỗi +${Math.round(anx * 0.8)}%</div>` : ''}
      ${stressSum.avgStress >= 35 ? `<div style="margin-top:4px;font-size:11.5px;color:${stressSum.avgStress >= 65 ? '#dc2626' : '#d97706'};">🔥 Stress TB ${stressSum.avgStress}%: Điểm -${stressSum.avgPenaltyPct}% • Lỗi +${stressSum.bugStressPct}%</div>` : ''}
      <button type="button" class="px-btn accent bs-launch-btn ${readyGlow}" id="btn-open-brainstorm">
        🧠 Đào não • Tầng ${bs.floor}/${bs.maxFloors} (${bs.ap} AP)
      </button>
      <button type="button" class="px-btn primary" id="btn-open-marketing" style="width:100%;margin-top:6px;">
        📣 Marketing (${usedMkt}/${maxMkt})
      </button>
    `;
  } else if (st.activeContracts && st.activeContracts.length > 0) {
    const ct = st.activeContracts[0];
    const pct = Math.min(100, Math.round((ct.progress / ct.reqPoints) * 100));
    pPanel.classList.remove('hidden');
    pPanel.innerHTML = `
      ${tripBanner}
      <strong style="color:var(--purple);font-size:13.5px;">📄 Gia công: ${ct.title}</strong><br/>
      <small style="color:var(--muted)">Đang dồn toàn đội làm hợp đồng (không thể làm game mới)</small>
      <div class="progress-bar"><div class="progress-fill" style="width:${pct}%"></div></div>
      <div>Tiến độ: <b>${ct.progress}/${ct.reqPoints} điểm</b> (${pct}%)</div>
      <div style="margin-top:4px;">Hạn còn: <b>${ct.weeksLeft} tuần</b> • Thù lao: <b style="color:var(--green)">${formatMoney(ct.reward)}</b></div>
    `;
  } else if (activeTrip) {
    const doneWeeks = Math.max(0, activeTrip.totalWeeks - activeTrip.weeksLeft);
    const pct = Math.min(100, Math.round((doneWeeks / Math.max(1, activeTrip.totalWeeks)) * 100));
    pPanel.classList.remove('hidden');
    pPanel.innerHTML = `
      <strong style="color:#0284c7;font-size:14px;">${activeTrip.icon} ${activeTrip.name}</strong><br/>
      <small style="color:var(--muted)">Cả công ty đang đi Team Building xả Stress — Văn phòng tạm trống!</small>
      <div class="progress-bar"><div class="progress-fill" style="width:${Math.max(18, pct)}%;background:#0284c7;"></div></div>
      <div>Còn lại: <b>${activeTrip.weeksLeft}/${activeTrip.totalWeeks} tuần</b> • Toàn đội sẽ sớm trở về đầy năng lượng!</div>
    `;
  } else {
    pPanel.classList.add('hidden');
  }

  renderFloorSwitcher();
  updateNoteButton();
}

bus.on('STATE_CHANGED', renderHUD);

// ================= ĐIỀU KHIỂN TỐC ĐỘ, ÂM THANH & LƯU =================
[0, 1, 2, 4].forEach(spd => {
  $(`btn-speed-${spd}`).addEventListener('click', () => {
    sfx.playClickUI();
    store.getState().meta.speed = spd;
    renderHUD();
  });
});

const btnMute = $('btn-mute');
if (btnMute) {
  btnMute.addEventListener('click', () => {
    const isMuted = sfx.toggleMute();
    btnMute.textContent = isMuted ? '🔇 Tắt tiếng' : '🔊 Âm thanh';
    if (!isMuted) sfx.playClickUI();
  });
}

$('btn-save').addEventListener('click', () => {
  sfx.playClickUI();
  store.save();
});

$('btn-reset').addEventListener('click', () => {
  sfx.playClickUI();
  if (confirm('Tạo lại công ty mới từ năm 1977?')) {
    store.reset(createInitialState('normal', DATA_PACK));
    store.getState().meta.speed = 0;
    canvas.setFloor(1);
    market.recalculateShares();
    sim.refreshCandidates();
    sim.refreshContracts();
    renderHUD();
    showStudioNamingModal();
  }
});

// ================= CÁC MÀN HÌNH QUẢN LÝ (MODALS) =================

function showCreateProjectModal() {
  const st = store.getState();
  if (st.activeProject) {
    bus.emit('TOAST', { text: 'Đang có dự án chưa hoàn thành!', kind: 'warn' });
    return;
  }
  if (st.activeContracts && st.activeContracts.length > 0) {
    bus.emit('TOAST', { text: 'Đang làm Hợp đồng Gia công! Hãy hoàn thành hợp đồng trước khi tạo game mới.', kind: 'warn' });
    return;
  }

  const year = st.clock.year;
  const era = DATA_PACK.erasConfig.eras[st.clock.eraIndex];
  const ownedPlats = st.studio.ownedDevKits.map(id => DATA_PACK.platformsMap.get(id));
  const sequelBases = project.getEligibleSequelBases();
  const anx = st.studio.anxiety || 0;
  const calcDevCostAndWeeks = (scale, pids, mechId, modeId, isPortFrom = null) =>
    project.calcProjectCostAndWeeks({ scale, platformIds: pids, mechanicId: mechId, playMode: modeId, isPortFrom });

  const html = `
    ${anx > 0 ? `
      <div class="alert-box" style="margin-bottom:10px;">
        ⚠ <b>Cảnh báo Tâm lý Nội bộ (Hoang mang ${Math.round(anx)}%):</b> Do vừa sa thải nhân sự, dự án mới sẽ bị kéo dài thêm <b>+${Math.round(anx * 0.3)}% thời gian</b>, điểm lên chậm <b>-${Math.round(anx * 0.45)}%</b> và dễ sinh lỗi <b>+${Math.round(anx * 0.8)}%</b>.
      </div>
    ` : ''}
    ${sequelBases.length ? `
      <div class="card" style="margin-bottom:10px;background:#f8fafc;">
        <div class="form-row" style="margin:0;">
          <div class="form-group" style="margin:0;">
            <label>🔄 Làm Phần Tiếp Theo (Sequel) từ game cũ đạt ≥ 7.5/10</label>
            <select id="inp-sequel-of">
              <option value="">✨ Không — Tạo tựa game mới (IP độc lập)</option>
              ${sequelBases.map(g => `<option value="${g.id}">🔄 Phần ${(g.sequelNumber || 1) + 1} của "${g.title}" (${g.reviews.meta}/10 • ${g.year})</option>`).join('')}
            </select>
          </div>
        </div>
        <div id="sequel-preview-box" style="margin-top:6px;font-size:12.5px;"></div>
      </div>
    ` : ''}
    <div class="form-row">
      <div class="form-group">
        <label>Tên Game (tự đặt)</label>
        <input id="inp-title" type="text" value="Huyền Thoại Pixel ${st.releasedGames.length + 1}" />
      </div>
      <div class="form-group">
        <label>Quy mô dự án</label>
        <select id="inp-scale">
          ${project.getUnlockedScales().map(s => `<option value="${s}">${getScaleLabel(s)}</option>`).join('')}
        </select>
      </div>
      <div class="form-group">
        <label>Chế độ chơi (Mạng / Kết nối)</label>
        <select id="inp-playmode">
          ${DATA_PACK.playModes.map(pm => {
            const locked = year < pm.unlock_year;
            return `<option value="${pm.id}" ${locked ? 'disabled' : ''}>${getPlayModeLabel(pm.id)}${locked ? ` 🔒 (Mở từ ${pm.unlock_year})` : ''}</option>`;
          }).join('')}
        </select>
      </div>
    </div>

    <div class="form-row">
      <div class="form-group">
        <label id="lbl-theme-count">Chủ đề (${DATA_PACK.combosConfig.themes.length} chủ đề)</label>
        <div class="theme-search-row">
          <input id="inp-theme-search" type="text" placeholder="Tìm nhanh chủ đề (vd: canh sat, game show...)" autocomplete="off" />
          <button type="button" id="btn-theme-search" class="px-btn theme-search-btn" title="Tìm kiếm / Xóa lọc">🔍</button>
        </div>
        <select id="inp-theme">${DATA_PACK.combosConfig.themes.map(t => `<option value="${t}">${t}</option>`).join('')}</select>
      </div>
      <div class="form-group">
        <label>Thể loại (${DATA_PACK.combosConfig.genres.length} thể loại)</label>
        <select id="inp-genre">
          ${DATA_PACK.combosConfig.genres.map(g => {
            const locked = g.unlock_year && year < g.unlock_year;
            return `<option value="${g.id}" ${locked ? 'disabled' : ''}>${g.name}${locked ? ` 🔒 (${g.unlock_year}+)` : ''}</option>`;
          }).join('')}
        </select>
      </div>
      <div class="form-group">
        <label>Cơ chế Gameplay (${DATA_PACK.combosConfig.mechanics.length} cơ chế)</label>
        <select id="inp-mech">
          ${DATA_PACK.combosConfig.mechanics.map(m => {
            const lockedYear = year < m.unlock_year;
            const scaleTag = m.min_scale !== 'indie' ? ` • ${getScaleLabel(m.min_scale)}+` : '';
            const techTag = m.req_tech ? ` • Cần ${DATA_PACK.techMap.get(m.req_tech)?.name}` : '';
            return `<option value="${m.id}" ${lockedYear ? 'disabled' : ''}>${m.name}${lockedYear ? ` 🔒 (${m.unlock_year}+)` : ` (${m.unlock_year}+${scaleTag}${techTag})`}</option>`;
          }).join('')}
        </select>
      </div>
    </div>

    <div id="mode-mech-info" style="font-size:12px;color:var(--muted);margin-bottom:8px;"></div>

    <div class="form-group">
      <label>Chọn Hệ máy đã mua Bộ phát triển (Có thể chọn nhiều để phát hành đa hệ — mỗi máy thêm +25% chi phí)</label>
      <div id="plat-checkboxes" style="display:flex;flex-wrap:wrap;gap:8px;margin-top:4px;">
        ${ownedPlats.map((p, idx) => {
          const share = ((st.market.platformShares[p.id] || 0) * 100).toFixed(1);
          const miniArt = getPlatformArtDataURL(p);
          return `<label class="tag ${p.is_vr ? 'vr' : ''}" style="cursor:pointer;padding:5px 9px;display:inline-flex;align-items:center;gap:6px;">
            <input type="checkbox" value="${p.id}" ${idx === 0 ? 'checked' : ''} style="width:auto;margin:0;"/>
            <img src="${miniArt}" alt="${p.name}" style="width:22px;height:22px;image-rendering:pixelated;border-radius:2px;"/>
            <span>${p.name} (${share}%)</span>
          </label>`;
        }).join('')}
      </div>
    </div>
    <div id="cost-preview-box" class="alert-box info"></div>
    <div id="validation-area"></div>
    <div style="margin-top:12px;display:flex;gap:10px;justify-content:flex-end;">
      <button class="px-btn primary" id="btn-launch-proj">🚀 Khởi tạo Dự án Mới</button>
    </div>
    ${st.releasedGames.length ? `
      <hr style="margin:14px 0;border-color:var(--border)"/>
      <h4>Hoặc Chuyển hệ (Port) game cũ sang 1 hoặc nhiều Hệ máy mới đã mua:</h4>
      <div class="form-row" style="margin-top:6px;align-items:flex-end;">
        <div class="form-group" style="flex:2;margin-bottom:0;">
          <label>Chọn Game đã phát hành</label>
          <select id="port-game-sel">${st.releasedGames.slice(0, 12).map(g => `<option value="${g.id}">${g.title} [${getScaleLabel(g.scale)} • ${getPlayModeLabel(g.playMode)}] (${g.reviews.meta}/10)</option>`).join('')}</select>
        </div>
        <button class="px-btn accent" id="btn-start-port" style="height:36px;">🔄 Bắt đầu Chuyển hệ</button>
      </div>
      <div class="form-group" style="margin-top:8px;">
        <label>Chọn Hệ máy đích (Chọn nhiều hệ máy cùng lúc sẽ tốn thêm <b>+45% phí</b> &amp; <b>+2/+3/+4 tuần</b> mỗi hệ máy thêm)</label>
        <div id="port-plat-checkboxes" style="display:flex;flex-wrap:wrap;gap:8px;margin-top:4px;"></div>
      </div>
      <div id="port-cost-preview" style="margin-top:6px;font-size:12.5px;"></div>
    ` : ''}
  `;

  openModal(`Khởi tạo Dự án Game — Năm ${year}`, html);

  const runValidation = () => {
    const scale = $('inp-scale').value;
    const mechId = $('inp-mech').value;
    const modeId = $('inp-playmode').value;
    const genreId = $('inp-genre').value;
    const pids = [...modalBody.querySelectorAll('#plat-checkboxes input:checked')].map(i => i.value);
    const { cost: devCost, weeks, mech, mode } = calcDevCostAndWeeks(scale, pids, mechId, modeId, null);
    const enoughCash = st.finance.cash >= devCost;

    $('mode-mech-info').innerHTML = `
      • <b>${getPlayModeLabel(mode.id)}:</b> ${mode.desc}<br/>
      • <b>${mech.name}:</b> ${mech.desc} (Hệ số phí <b>${mech.cost_mult}x</b> • Thời gian <b>${mech.time_mult}x</b>)
    `;

    $('cost-preview-box').className = enoughCash ? 'alert-box info' : 'alert-box';
    $('cost-preview-box').innerHTML = `
      💰 <b>Chi phí Sản xuất:</b> <span style="color:${enoughCash ? 'var(--gold)' : 'var(--red)'};font-weight:700;">${formatMoney(devCost)}</span>
      • ⏱ <b>Thời gian dự kiến:</b> <b>${weeks} tuần</b>
      • Quỹ hiện tại: <b>${formatMoney(st.finance.cash)}</b>
      ${!enoughCash ? `<br/>⚠ Thiếu <b>${formatMoney(devCost - st.finance.cash)}</b> để khởi tạo dự án này!` : ''}
    `;

    const res = project.validateProjectStart(scale, pids, mechId, modeId, genreId, null, $('inp-title').value);
    $('validation-area').innerHTML = res.ok
      ? `<div class="alert-box info">✅ Đủ điều kiện công nghệ, phần cứng & kỹ thuật cho năm ${year}!</div>`
      : `<div class="alert-box">⛔ CHƯA ĐỦ ĐIỀU KIỆN KHỞI TẠO:<br/>${res.errors.map(e => `• ${e}`).join('<br/>')}</div>`;

    $('btn-launch-proj').disabled = !res.ok || !enoughCash;
  };

  const allThemes = DATA_PACK.combosConfig.themes;
  const themeSearchInp = $('inp-theme-search');
  const themeSearchBtn = $('btn-theme-search');
  const themeSel = $('inp-theme');
  const themeCountLbl = $('lbl-theme-count');

  const normalizeSearch = (str) => (str || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .trim();

  const filterThemes = (preferredValue = null) => {
    const rawQuery = themeSearchInp ? themeSearchInp.value : '';
    const normQ = normalizeSearch(rawQuery);
    const prevVal = preferredValue !== null ? preferredValue : themeSel.value;

    const matched = normQ
      ? allThemes.filter(t => normalizeSearch(t).includes(normQ))
      : allThemes;

    if (matched.length) {
      themeSel.innerHTML = matched.map(t => `<option value="${t}">${t}</option>`).join('');
      if (matched.includes(prevVal)) {
        themeSel.value = prevVal;
      } else {
        themeSel.value = matched[0];
      }
    } else {
      themeSel.innerHTML = `<option value="" disabled selected>Không tìm thấy chủ đề phù hợp</option>`;
    }

    if (themeCountLbl) {
      themeCountLbl.textContent = normQ
        ? `Chủ đề (${matched.length}/${allThemes.length} kết quả)`
        : `Chủ đề (${allThemes.length} chủ đề)`;
    }
    if (themeSearchBtn) {
      themeSearchBtn.textContent = normQ ? '✕' : '🔍';
      themeSearchBtn.title = normQ ? 'Xóa từ khóa tìm kiếm' : 'Nhập từ khóa tìm nhanh chủ đề';
    }
  };

  if (themeSearchInp) {
    themeSearchInp.addEventListener('input', () => {
      filterThemes();
      runValidation();
    });
  }
  if (themeSearchBtn) {
    themeSearchBtn.addEventListener('click', () => {
      sfx.playClickUI();
      if (themeSearchInp && themeSearchInp.value.trim()) {
        themeSearchInp.value = '';
        filterThemes();
        runValidation();
      }
      if (themeSearchInp && !themeSearchInp.disabled) themeSearchInp.focus();
    });
  }

  const seqSel = $('inp-sequel-of');
  const syncSequelUI = () => {
    if (!seqSel) return;
    const prevGame = sequelBases.find(g => g.id === seqSel.value) || null;
    const prevBox = $('sequel-preview-box');
    if (prevGame) {
      const info = project.getSequelPreview(prevGame);
      if (themeSearchInp) {
        themeSearchInp.value = '';
        themeSearchInp.disabled = true;
      }
      if (themeSearchBtn) themeSearchBtn.disabled = true;
      filterThemes(prevGame.theme);
      $('inp-title').value = info.suggestedTitle;
      $('inp-theme').value = prevGame.theme;
      $('inp-genre').value = prevGame.genre;
      $('inp-theme').disabled = true;
      $('inp-genre').disabled = true;
      prevBox.innerHTML = info.isMilking
        ? `<span style="color:var(--red);font-weight:700;">⚠ Cảnh báo Vắt sữa (cách ${info.yearGap} năm):</span> Bị phạt -1.0 Thị hiếu, -15 Thu hút, -25% doanh số! Nên chờ đủ 2 năm.`
        : `<span style="color:var(--green);font-weight:700;">✅ Kế thừa dòng game:</span> +${info.hypeBonus} Thu hút khởi đầu • Tệp khách x${info.audienceMult} • +${info.designCarryover} điểm Thiết kế${info.isAnticipated ? ' • 🌟 Thưởng mong chờ (+0.2 GP)' : ''}. (Đổi Cơ chế / Quy mô / Hệ máy mới để nhận +0.3 Lối chơi!)`;
    } else {
      if (themeSearchInp) themeSearchInp.disabled = false;
      if (themeSearchBtn) themeSearchBtn.disabled = false;
      $('inp-theme').disabled = false;
      $('inp-genre').disabled = false;
      if (prevBox) prevBox.innerHTML = '';
    }
    runValidation();
  };

  if (seqSel) seqSel.addEventListener('change', syncSequelUI);
  ['inp-scale', 'inp-mech', 'inp-playmode', 'inp-genre'].forEach(id => $(id).addEventListener('change', runValidation));
  $('inp-title').addEventListener('input', runValidation);
  modalBody.querySelectorAll('#plat-checkboxes input').forEach(i => i.addEventListener('change', runValidation));
  runValidation();

  $('btn-launch-proj').addEventListener('click', () => {
    sfx.playClickUI();
    const selectedTheme = $('inp-theme').value;
    if (!selectedTheme) {
      bus.emit('TOAST', { text: 'Vui lòng chọn một Chủ đề hợp lệ!', kind: 'warn' });
      return;
    }
    const pids = [...modalBody.querySelectorAll('#plat-checkboxes input:checked')].map(i => i.value);
    const mechId = $('inp-mech').value;
    const mechObj = DATA_PACK.mechanicsMap.get(mechId);
    const sequelOf = seqSel ? (sequelBases.find(g => g.id === seqSel.value) || null) : null;
    const started = project.startProject({
      title: $('inp-title').value,
      scale: $('inp-scale').value,
      theme: selectedTheme,
      genre: $('inp-genre').value,
      mechanic: mechObj?.name || mechId,
      mechanicId: mechId,
      playMode: $('inp-playmode').value,
      platformIds: pids,
      sequelOf
    });
    if (started !== false) {
      if (st.meta.speed === 0) st.meta.speed = 1;
      closeModal();
    }
  });

  const btnPort = $('btn-start-port');
  if (btnPort) {
    const portGameSel = $('port-game-sel');
    const portPlatBox = $('port-plat-checkboxes');
    const portCostEl = $('port-cost-preview');

    const getPortTargetPids = () =>
      [...portPlatBox.querySelectorAll('input[type="checkbox"]:checked:not(:disabled)')].map(i => i.value);

    const updatePortPreview = () => {
      const oldGame = st.releasedGames.find(g => g.id === portGameSel.value);
      if (!oldGame) return;
      const usedPlats = project.getReleasedPlatformsForGame(oldGame);
      const availPlats = ownedPlats.filter(p => !usedPlats.has(p.id));

      if (!availPlats.length) {
        btnPort.disabled = true;
        portCostEl.innerHTML = `<div class="alert-box">⚠ "${oldGame.title}" đã phát hành trên tất cả các hệ máy bạn đang sở hữu!</div>`;
        return;
      }

      const targetPids = getPortTargetPids();
      if (!targetPids.length) {
        btnPort.disabled = true;
        portCostEl.innerHTML = `<div class="alert-box info">Hãy tích chọn ít nhất <b>1 hệ máy</b> chưa phát hành để chuyển hệ.</div>`;
        return;
      }

      const mechId = oldGame.mechanicId || DATA_PACK.combosConfig.mechanics.find(m => m.name === oldGame.mechanic)?.id || 'mech_highscore';
      const { cost: pCost, weeks, hasVR, extraPlats, extraWeeksPerPlat } = calcDevCostAndWeeks(
        oldGame.scale,
        targetPids,
        mechId,
        oldGame.playMode || 'offline',
        oldGame
      );
      const check = project.validateProjectStart(oldGame.scale, targetPids, mechId, oldGame.playMode || 'offline', oldGame.genre, oldGame);
      const enoughCash = st.finance.cash >= pCost;
      const platNames = targetPids.map(pid => DATA_PACK.platformsMap.get(pid)?.name || pid).join(', ');
      const multiNote = extraPlats > 0
        ? ` • <span style="color:var(--blue);font-weight:700;">Đa hệ ${targetPids.length} máy (+${extraPlats * 45}% phí, +${extraPlats * extraWeeksPerPlat} tuần)</span>`
        : '';
      const vrNote = hasVR ? ` • <span style="color:var(--purple,#a855f7);font-weight:700;">Bao gồm VR</span>` : '';

      let previewHtml = `
        <div class="${enoughCash && check.ok ? 'alert-box info' : 'alert-box'}">
          🔄 Chuyển hệ <b>"${oldGame.title}"</b> sang <b>${platNames}</b>${multiNote}${vrNote}<br/>
          💰 Phí sản xuất: <b style="color:${enoughCash ? 'var(--gold)' : 'var(--red)'};">${formatMoney(pCost)}</b>
          • ⏱ Thời gian: <b>${weeks} tuần</b>
          • Quỹ hiện tại: <b>${formatMoney(st.finance.cash)}</b>
          ${!enoughCash ? `<br/>⚠ Thiếu <b>${formatMoney(pCost - st.finance.cash)}</b> để chuyển hệ!` : ''}
          ${!check.ok ? `<br/>⛔ ${check.errors.join('<br/>⛔ ')}` : ''}
        </div>
      `;
      portCostEl.innerHTML = previewHtml;
      btnPort.disabled = !check.ok || !enoughCash;
    };

    const rebuildPortPlatCheckboxes = () => {
      const oldGame = st.releasedGames.find(g => g.id === portGameSel.value);
      if (!oldGame) return;
      const usedPlats = project.getReleasedPlatformsForGame(oldGame);
      let checkedFirst = false;

      portPlatBox.innerHTML = ownedPlats.map(p => {
        const already = usedPlats.has(p.id);
        const shouldCheck = !already && !checkedFirst;
        if (shouldCheck) checkedFirst = true;
        const share = ((st.market.platformShares[p.id] || 0) * 100).toFixed(1);
        const miniArt = getPlatformArtDataURL(p);
        return `<label class="tag ${p.is_vr ? 'vr' : ''}" style="cursor:${already ? 'not-allowed' : 'pointer'};padding:5px 9px;display:inline-flex;align-items:center;gap:6px;${already ? 'opacity:0.5;' : ''}">
          <input type="checkbox" value="${p.id}" ${already ? 'disabled' : (shouldCheck ? 'checked' : '')} style="width:auto;margin:0;"/>
          <img src="${miniArt}" alt="${p.name}" style="width:22px;height:22px;image-rendering:pixelated;border-radius:2px;"/>
          <span>${p.name} ${already ? '(✓ Đã có)' : `(${share}%)`}</span>
        </label>`;
      }).join('');

      portPlatBox.querySelectorAll('input[type="checkbox"]:not(:disabled)').forEach(inp => {
        inp.addEventListener('change', updatePortPreview);
      });
      updatePortPreview();
    };

    portGameSel.addEventListener('change', rebuildPortPlatCheckboxes);
    rebuildPortPlatCheckboxes();

    btnPort.addEventListener('click', () => {
      sfx.playClickUI();
      const oldGame = st.releasedGames.find(g => g.id === portGameSel.value);
      const targetPids = getPortTargetPids();
      if (!oldGame || !targetPids.length) return;
      const mechId = oldGame.mechanicId || DATA_PACK.combosConfig.mechanics.find(m => m.name === oldGame.mechanic)?.id || 'mech_highscore';
      const check = project.validateProjectStart(oldGame.scale, targetPids, mechId, oldGame.playMode || 'offline', oldGame.genre, oldGame);
      if (!check.ok) {
        updatePortPreview();
        return;
      }
      const portTitle = targetPids.length === 1
        ? `${oldGame.title} (${DATA_PACK.platformsMap.get(targetPids[0]).name})`
        : `${oldGame.title} (Đa hệ ${targetPids.length} máy)`;
      const started = project.startProject({
        title: portTitle,
        scale: oldGame.scale,
        theme: oldGame.theme,
        genre: oldGame.genre,
        mechanic: oldGame.mechanic,
        mechanicId: mechId,
        playMode: oldGame.playMode || 'offline',
        platformIds: targetPids,
        isPortFrom: oldGame
      });
      if (started !== false) {
        if (st.meta.speed === 0) st.meta.speed = 1;
        closeModal();
      }
    });
  }
}

function getPlatformsByTech(techId) {
  return DATA_PACK.platforms
    .filter(p => p.req_code_tech === techId || p.req_gfx_tech === techId || p.req_vr_tech === techId)
    .map(p => p.name);
}

function getTrainableTechsForStaff(staff, currentYear) {
  const branchMap = {
    engineering: ['code', 'vr_xr'],
    art: ['graphics'],
    design: ['design'],
    audio: ['audio'],
    qa: ['qa']
  };
  const allowedBranches = branchMap[staff.department] || [];

  return DATA_PACK.techTree.filter(t =>
    allowedBranches.includes(t.branch) &&
    currentYear >= t.unlock_year - 2 &&
    !staff.certifiedTechs.includes(t.id)
  );
}

function getTrainableTraitsForStaff(staff) {
  const cur = staff.traits || [];
  const maxTraits = sim.getMaxTraitsForStaff(staff);
  if (cur.length >= maxTraits) return [];
  return DATA_PACK.traitsConfig
    .filter(tr => tr.departments.includes(staff.department) && !cur.includes(tr.id))
    .sort((a, b) => (a.tier || 1) - (b.tier || 1));
}

function showStaffModal(activeTab = 'team', deptFilter) {
  const st = store.getState();

  if (deptFilter !== undefined) {
    staffDeptFilter = deptFilter;
  }
  const activeFilter = staffDeptFilter || 'all';

  if (activeTab === 'hire' && st.meta.hasUnreadCandidates) {
    st.meta.hasUnreadCandidates = false;
    renderHUD();
  }

  const era = reviewSales.getCurrentEra();
  const office = DATA_PACK.officeLevels[st.studio.officeLevel - 1];
  const nextOffice = DATA_PACK.officeLevels[st.studio.officeLevel];
  const anx = Math.round(st.studio.anxiety || 0);

  const deptCounts = Object.fromEntries(DEPT_ORDER.map(d => [d, st.staff.filter(s => s.department === d).length]));
  const isAllActive = activeFilter === 'all';
  const deptBarHtml = `
    <div class="dept-filter-bar">
      <button type="button" class="dept-filter-btn ${isAllActive ? 'active' : ''}" data-dept="all"
        style="${isAllActive ? 'background:#1e293b;border-color:#0f172a;color:#ffffff;' : 'background:#f8fafc;color:#0f172a;'}">
        👥 Tất cả: <b>${st.staff.length}</b>
      </button>
      ${DEPT_ORDER.map(d => {
        const cnt = deptCounts[d];
        const uiKey = d === 'engineering' ? 'code' : d;
        const dc = DEPT_COLORS_UI[d] || DEPT_COLORS_UI.engineering;
        const isSel = activeFilter === d;
        const btnStyle = isSel
          ? `background:${dc.main};border-color:#0f172a;color:#ffffff;`
          : (cnt === 0
            ? `background:#fff5f5;border-color:var(--red);color:var(--red);`
            : `background:${dc.bg};border-color:${dc.main};color:${dc.text};`);
        const dotStyle = isSel
          ? `background:#ffffff;border-color:#0f172a;`
          : `background:${dc.main};border-color:#0f172a;`;
        return `<button type="button" class="dept-filter-btn ${isSel ? 'active' : ''}" data-dept="${d}" style="${btnStyle}">
          <span class="dept-dot" style="${dotStyle}"></span>
          ${PILLAR_UI[uiKey]?.icon || ''} ${getDeptLabel(d)}: <b>${cnt}</b>
        </button>`;
      }).join('')}
    </div>
  `;

  const tbStatus = sim.getTeamBuildingStatus();
  const stressSum = tbStatus.stressSummary;

  let content = `
    <div class="tabs">
      <button class="px-btn ${activeTab === 'team' ? 'active' : ''}" id="tab-team">Đội ngũ (${st.staff.length}/${office.maxStaff})</button>
      <button class="px-btn ${activeTab === 'hire' ? 'active' : ''}" id="tab-hire">Tuyển dụng (${st.candidates.length})</button>
      <button class="px-btn ${activeTab === 'teambuilding' ? 'active' : ''} ${tbStatus.recommended && activeTab !== 'teambuilding' ? 'pulse-ready' : ''}" id="tab-teambuilding">🏕️ Team Building (${tbStatus.outingsThisYear}/${tbStatus.maxPerYear} năm)</button>
      <button class="px-btn" id="btn-reorg-seats-modal" title="Xếp lại chỗ ngồi đúng khu phòng ban & dồn từ tầng trên xuống">🪑 Xếp lại chỗ ngồi</button>
      ${nextOffice ? `<button class="px-btn accent" id="btn-up-office">⬆ Nâng cấp ${nextOffice.name} (${formatMoney(nextOffice.upgradeCost)})</button>` : ''}
    </div>
    ${deptBarHtml}
    <div class="alert-box info" style="margin-bottom:10px;">
      🏢 <b>${office.name} (Cấp ${office.level}):</b> ${office.buffDesc || 'Không gian tiêu chuẩn.'}
      ${nextOffice ? `<br/>⬆ <b>Lên ${nextOffice.name} (Tối đa ${nextOffice.maxStaff} người — ${formatMoney(nextOffice.upgradeCost)}):</b> ${nextOffice.buffDesc}` : '<br/>★ Đã đạt cấp văn phòng tối đa (4 tầng • 60 nhân sự)!'}
    </div>
    ${stressSum.avgStress >= 35 ? `
      <div class="alert-box" style="margin-bottom:10px;${stressSum.avgStress >= 65 ? '' : 'background:#fffbeb;border-color:#f59e0b;color:#92400e;'}">
        🔥 <b>Stress Trung bình Toàn đội: ${stressSum.avgStress}%</b> (${stressSum.stressedCount} người áp lực cao${stressSum.burnoutCount ? `, ${stressSum.burnoutCount} người kiệt sức` : ''}) —
        Hiệu suất <b>-${stressSum.avgPenaltyPct}%</b> • Rủi ro Lỗi <b>+${stressSum.bugStressPct}%</b>.
        ${tbStatus.canRun ? `<br/><small>💡 Hãy chuyển sang tab <b>🏕️ Team Building</b> để cho nhân viên đi xả Stress sau dự án dài hơi!</small>` : ''}
      </div>
    ` : ''}
    ${anx > 0 ? `
      <div class="alert-box" style="margin-bottom:10px;">
        ⚠ <b>Chỉ số Hoang mang Nội bộ: ${anx}%</b> (Giảm dần theo tuần) — Ảnh hưởng hiện tại:
        Điểm lên chậm <b>-${Math.round(anx * 0.45)}%</b> • Dễ sinh lỗi <b>+${Math.round(anx * 0.8)}%</b> • Thời gian game mới <b>+${Math.round(anx * 0.3)}%</b>.<br/>
        <small>Mẹo: Đào tạo người cũ để giữ ổn định tâm lý nội bộ thay vì sa thải nhân sự gắn bó lâu năm (≥ 2 năm).</small>
      </div>
    ` : ''}
  `;

  if (activeTab === 'team') {
    const validFreeIds = new Set(st.staff.filter(s => !s.training).map(s => s.id));
    for (const id of [...staffSelectedIds]) {
      if (!validFreeIds.has(id)) staffSelectedIds.delete(id);
    }

    const filteredStaff = activeFilter === 'all'
      ? st.staff
      : st.staff.filter(s => s.department === activeFilter);
    const sortedStaff = [...filteredStaff].sort((a, b) => DEPT_ORDER.indexOf(a.department) - DEPT_ORDER.indexOf(b.department));

    const freeInView = sortedStaff.filter(s => !s.training);
    const freeAll = st.staff.filter(s => !s.training);

    if (!staffBatchMode) {
      content += `
        <div class="team-batch-strip">
          <div>
            <b>🎓 Đào tạo nhanh Đội ngũ:</b> Đang rảnh <b>${freeAll.length}</b>/${st.staff.length} nhân sự
            ${activeFilter !== 'all' ? ` • Phòng ${getDeptLabel(activeFilter)}: <b>${freeInView.length}</b> rảnh` : ''}
          </div>
          <button type="button" class="px-btn primary" id="btn-toggle-batch" ${freeAll.length ? '' : 'disabled'} title="Bật chế độ chọn nhiều nhân viên trong Đội ngũ để cử đi luyện kỹ năng hoặc khóa nâng cao cùng lúc">
            ☑ Chọn nhiều để đào tạo
          </button>
        </div>
      `;
    } else {
      const selectedStaff = st.staff.filter(s => staffSelectedIds.has(s.id) && !s.training);

      const wsUnitCost = Math.round(1200 * era.I_era);
      const wsCount = selectedStaff.length;
      const wsTotal = wsCount * wsUnitCost;
      const wsCanAfford = st.finance.cash >= wsTotal;

      const mcEligible = selectedStaff.filter(s => !sim.getMasterclassInfo(s).maxed);
      const mcSkipped = selectedStaff.length - mcEligible.length;
      const mcTotal = mcEligible.reduce((sum, s) => sum + sim.getMasterclassInfo(s).cost, 0);
      const mcCanAfford = st.finance.cash >= mcTotal;

      const viewScopeLabel = activeFilter === 'all'
        ? `tất cả rảnh (${freeInView.length})`
        : `phòng ${getDeptLabel(activeFilter)} (${freeInView.length})`;

      content += `
        <div class="batch-train-bar">
          <div class="batch-train-head">
            <div>
              <b>☑ Chọn nhiều (Đội ngũ):</b> Đã chọn <b style="color:var(--blue);">${selectedStaff.length}</b>/${freeAll.length} nhân sự rảnh
              <span class="batch-cash-tag">Quỹ: <b>${formatMoney(st.finance.cash)}</b></span>
            </div>
            <div class="batch-train-quick">
              <button type="button" class="px-btn" id="btn-batch-select-view" ${freeInView.length ? '' : 'disabled'}>☑ Chọn ${viewScopeLabel}</button>
              ${activeFilter !== 'all' && freeAll.length > freeInView.length
                ? `<button type="button" class="px-btn" id="btn-batch-select-all">☑ Chọn cả công ty (${freeAll.length})</button>`
                : ''}
              <button type="button" class="px-btn" id="btn-batch-clear" ${selectedStaff.length ? '' : 'disabled'}>☐ Bỏ chọn</button>
              <button type="button" class="px-btn" id="btn-toggle-batch">✕ Đóng chọn nhiều</button>
            </div>
          </div>
          <div class="batch-train-actions">
            <button type="button" class="px-btn primary" id="btn-batch-workshop" ${wsCount > 0 && wsCanAfford ? '' : 'disabled'}>
              📈 Luyện kỹ năng +5 (${wsCount} người • ${formatMoney(wsTotal)})${wsCount > 0 && !wsCanAfford ? ' — Thiếu tiền' : ''}
            </button>
            <button type="button" class="px-btn accent" id="btn-batch-master" ${mcEligible.length > 0 && mcCanAfford ? '' : 'disabled'}>
              🏅 Khóa nâng cao +10 Giới hạn (${mcEligible.length} người • ${formatMoney(mcTotal)})${mcEligible.length > 0 && !mcCanAfford ? ' — Thiếu tiền' : ''}
            </button>
          </div>
          <div class="batch-train-hint">
            💡 Bấm trực tiếp vào thẻ nhân viên bên dưới để tích chọn hoặc bỏ chọn.
            ${mcSkipped > 0 ? `<span style="color:#b45309;font-weight:700;"> (Khóa nâng cao tự bỏ qua ${mcSkipped} người đã đạt Giới hạn 100)</span>` : ''}
          </div>
        </div>
      `;
    }

    if (!sortedStaff.length) {
      content += `
        <div class="card" style="text-align:center;padding:22px 16px;">
          <p style="margin:0 0 10px;font-weight:700;">Chưa có nhân sự nào thuộc phòng <b>${getDeptLabel(activeFilter)}</b>.</p>
          <div style="display:flex;justify-content:center;gap:8px;flex-wrap:wrap;">
            <button type="button" class="px-btn primary btn-goto-hire-dept">👥 Sang tab Tuyển dụng</button>
            <button type="button" class="px-btn btn-filter-reset">Xem [Tất cả] nhân sự</button>
          </div>
        </div>
      `;
    } else {
      content += `<div class="card-grid">` + sortedStaff.map(s => {
        const salary = sim.getStaffSalary(s);
        const nextRank = sim.getNextRankInfo(s);
        const mc = sim.getMasterclassInfo(s);
        const portrait = canvas.sprites.getPortraitDataURL(s, s.stamina < 30 ? 'tired' : 'idle', false);
        const availTechs = getTrainableTechsForStaff(s, st.clock.year);
        const maxTraits = sim.getMaxTraitsForStaff(s);
        const curTraitCount = (s.traits || []).length;
        const availTraits = getTrainableTraitsForStaff(s);
        const hasUnlockedTrait = availTraits.some(tr => sim.isRankAtLeast(s.rank, tr.minRank || 'F'));
        const certNames = s.certifiedTechs.map(id => DATA_PACK.techMap.get(id)?.name || id);
        const fastMult = (s.traits || []).includes('fast_learner') ? 0.70 : 1.0;
        const isVet = (s.yearsAtCompany || 0) >= 2;
        const slotNum = typeof s.deskSlot === 'number' ? s.deskSlot : 0;
        const empFloor = Math.floor(slotNum / DESKS_PER_FLOOR) + 1;
        const dc = DEPT_COLORS_UI[s.department] || DEPT_COLORS_UI.engineering;
        const isSelectable = staffBatchMode && !s.training;
        const isSelected = isSelectable && staffSelectedIds.has(s.id);

        const trainingLabel = s.training
          ? (s.training.type === 'tech'
              ? DATA_PACK.techMap.get(s.training.techId)?.name
              : s.training.type === 'trait'
                ? `★ ${DATA_PACK.traitsMap.get(s.training.traitId)?.name}`
                : s.training.type === 'workshop'
                  ? 'Luyện kỹ năng +5'
                  : s.training.type === 'masterclass'
                    ? 'Khóa nâng cao +10 Giới hạn'
                    : s.training.type)
          : '';

        return `
          <div class="card${isSelectable ? ' batch-selectable' : ''}${isSelected ? ' batch-selected' : ''}${staffBatchMode && s.training ? ' batch-busy' : ''}" data-staff-id="${s.id}">
            <div class="staff-card-top">
              <img class="pixel-portrait" src="${portrait}" alt="${s.name}" />
              <div style="flex:1;">
                <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:6px;">
                  <h4 style="margin:0;">${s.name} <small style="color:var(--muted)">(${getGenderLabel(s.gender)})</small></h4>
                  ${staffBatchMode
                    ? (s.training
                        ? `<span class="batch-check-badge busy">🎓 Đang học</span>`
                        : `<span class="batch-check-badge ${isSelected ? 'checked' : ''}">${isSelected ? '☑ Đã chọn' : '☐ Chọn'}</span>`)
                    : ''}
                </div>
                <span class="tag" style="background:${dc.bg};border-color:${dc.main};color:${dc.text};">${getDeptLabel(s.department)} • Bậc ${s.rank}</span>
                <span class="tag">Tầng ${empFloor}</span>
                <span class="tag ${isVet ? 'ok' : ''}">Thâm niên: ${s.yearsAtCompany || 0} năm${isVet ? ' • Cốt cán' : ''}</span>
                <div>Lương: <b>${formatMoney(salary)}/tháng</b> | Giới hạn: <b>${s.cap}</b></div>
                ${nextRank ? `<small style="color:var(--blue)">⬆ Tăng Giới hạn lên ≥ ${nextRank.reqCap} để thăng Bậc ${nextRank.nextRank}</small>` : `<small style="color:var(--gold)">★ Đã đạt Bậc tối đa (S)</small>`}
              </div>
            </div>
          <div style="margin:4px 0 6px;">${renderTraitsHtml(s.traits)}</div>
          <div>Chỉ số: Lập trình <b>${s.stats.code}</b> • Đồ họa <b>${s.stats.art}</b> • Thiết kế <b>${s.stats.design}</b> • Âm thanh <b>${s.stats.audio}</b> • Kiểm thử <b>${s.stats.qa}</b></div>
          ${(() => {
            const si = sim.getStaffStressInfo(s);
            return `
              <div>Thể lực: <b>${s.stamina}%</b> • Hài lòng: <b>${s.morale}%</b> • Stress: <b style="color:${si.color}">${si.stress}% (${si.label})</b></div>
              <div class="stat-bar-row" style="margin:4px 0 6px;">
                <div class="stat-bar-head"><span>🔥 Mức Stress • Làm liên tục ${si.weeks} tuần</span><b style="color:${si.color}">${si.penaltyPct > 0 ? `-${si.penaltyPct}% năng suất` : 'Ổn định'}</b></div>
                <div class="stat-bar-track"><div class="stat-bar-fill" style="width:${si.stress}%;background:${si.color};"></div></div>
              </div>
            `;
          })()}
          <div style="margin:5px 0;">Chứng chỉ hiện có: ${certNames.length ? certNames.map(n => `<span class="tag ok">${n}</span>`).join('') : '<span class="tag">Chưa có</span>'}</div>
          ${s.training
            ? `<div class="alert-box info">🎓 Đang đi học <b>${trainingLabel}</b> (Còn ${s.training.weeksLeft} tuần)</div>`
            : `
              <div class="train-box">
                <div class="train-box-title">${getCertBoxTitle(s.department)}</div>
                ${availTechs.length ? `
                  <select class="sel-tech" data-id="${s.id}" style="width:100%;margin-bottom:6px;padding:5px;border-radius:5px;">
                    ${availTechs.map(t => {
                      const fee = Math.round(t.base_cost * era.I_era * t.difficulty_mult);
                      const wks = Math.max(1, Math.round(t.weeks * fastMult));
                      return `<option value="${t.id}">${formatTechOptionLabel(t, fee, wks)}</option>`;
                    }).join('')}
                  </select>
                  <button class="px-btn primary btn-learn-tech" data-id="${s.id}" style="width:100%;">Cho đi học chứng chỉ này</button>
                ` : `<div style="color:var(--muted);font-size:12px;">Đã học đủ chứng chỉ khả dụng cho năm ${st.clock.year}.</div>`}
              </div>

              <div class="train-box" style="margin-top:8px;">
                <div class="train-box-title">★ Học Kỹ năng Đặc biệt (${curTraitCount}/${maxTraits} ô)</div>
                ${curTraitCount >= maxTraits
                  ? `<div style="color:var(--muted);font-size:12px;">Đã đầy ${maxTraits}/${maxTraits} ô của Bậc ${s.rank}.${maxTraits < 3 ? ' Nâng bậc để mở thêm ô.' : ''}</div>`
                  : availTraits.length ? `
                    <select class="sel-trait" data-id="${s.id}" style="width:100%;margin-bottom:6px;padding:5px;border-radius:5px;">
                      ${buildTraitOptionsHtml(s, availTraits, era, fastMult)}
                    </select>
                    <button class="px-btn accent btn-learn-trait" data-id="${s.id}" style="width:100%;" ${hasUnlockedTrait ? '' : 'disabled'}>
                      ${hasUnlockedTrait ? 'Đào tạo kỹ năng đặc biệt' : '🔒 Cần thăng bậc để mở khóa'}
                    </button>
                  ` : `<div style="color:var(--muted);font-size:12px;">Đã học hết kỹ năng đặc biệt của phòng ban này.</div>`}
              </div>

              <div style="margin-top:8px;display:flex;flex-direction:column;gap:5px;">
                <button class="px-btn btn-workshop" data-id="${s.id}">Luyện kỹ năng +5 (${formatMoney(1200 * era.I_era)} • ${Math.max(1, Math.round(2 * fastMult))} tuần)</button>
                <button class="px-btn btn-master" data-id="${s.id}" ${mc.maxed ? 'disabled' : ''}>${mc.maxed ? 'Đã đạt Giới hạn tối đa (100)' : `Khóa nâng cao +10 Giới hạn (${formatMoney(mc.cost)} • ${mc.weeks} tuần)`}</button>
                ${st.staff.length > 1
                  ? `<button class="px-btn danger btn-fire" data-id="${s.id}" style="margin-top:2px;">🚪 Sa thải nhân viên</button>`
                  : ''}
              </div>
            `}
        </div>
      `;
      }).join('') + `</div>`;
    }
  } else if (activeTab === 'teambuilding') {
    const histHtml = tbStatus.history.length
      ? `<div class="card" style="margin-top:12px;">
          <h4>📜 Lịch sử Team Building gần đây (Tổng: ${tbStatus.totalOutings} chuyến)</h4>
          <table class="px-table">
            <thead><tr><th>Thời gian</th><th>Hoạt động</th><th>Stress TB</th><th>Chi phí</th></tr></thead>
            <tbody>
              ${tbStatus.history.map(h => `
                <tr>
                  <td><b>${h.time}</b></td>
                  <td>${h.icon || '🏕️'} ${h.name}</td>
                  <td><b style="color:#d97706">${h.avgBefore}%</b> → <b style="color:var(--green)">${h.avgAfter}%</b></td>
                  <td>${formatMoney(h.cost)}</td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>`
      : `<div class="alert-box info" style="margin-top:12px;">Chưa có chuyến Team Building nào. Hãy tổ chức sau dự án dài hơi đầu tiên để giữ phong độ đội ngũ!</div>`;

    content += `
      <div class="card" style="margin-bottom:12px;">
        <h4>🏕️ Lịch trình Team Building & Xả Stress (${st.clock.year})</h4>
        <p style="margin:4px 0 8px;">
          Nhân viên làm việc liên tục nhiều tuần sẽ tích lũy <b>Hệ số Stress</b>, làm giảm năng suất (tới -45%), tăng lỗi kỹ thuật (+45%) và tụt Hài lòng.
          Nên tổ chức <b>Team Building khoảng 1 lần sau mỗi dự án dài hơi (trung bình 1–2 lần/năm)</b> để xả sạch áp lực và gắn kết cả công ty!
        </p>
        <div style="display:flex;gap:14px;flex-wrap:wrap;padding:8px 10px;background:#f8fafc;border:2px solid #cbd5e1;">
          <div>🔥 Stress TB: <b style="color:${stressSum.avgStress >= 65 ? '#dc2626' : stressSum.avgStress >= 35 ? '#d97706' : '#16a34a'}">${stressSum.avgStress}%</b> (Cao nhất: <b>${stressSum.maxStress}%</b>)</div>
          <div>📅 Số chuyến năm ${st.clock.year}: <b>${tbStatus.outingsThisYear} / ${tbStatus.maxPerYear} lần</b></div>
          <div>⏳ Giãn cách tiếp theo: <b>${tbStatus.cooldownWeeksLeft > 0 ? `Còn ${tbStatus.cooldownWeeksLeft} tuần` : 'Sẵn sàng!'}</b></div>
        </div>
        ${tbStatus.activeTrip ? `<div class="alert-box info" style="margin-top:8px;">${tbStatus.activeTrip.icon} Cả công ty đang đi <b>${tbStatus.activeTrip.name}</b> — Còn <b>${tbStatus.activeTrip.weeksLeft}/${tbStatus.activeTrip.totalWeeks} tuần</b>. Ghế văn phòng hiện đang trống cho đến khi đội ngũ trở về!</div>` : ''}
        ${!tbStatus.canRun && !tbStatus.activeTrip ? `<div class="alert-box" style="margin-top:8px;">⏳ ${tbStatus.blockReason}</div>` : ''}
        ${tbStatus.canRun && tbStatus.hasActiveProject ? `<div class="alert-box" style="margin-top:8px;background:#fffbeb;border-color:#f59e0b;color:#92400e;">⚠ Đang trong thời gian phát triển dự án: khi đi Team Building, văn phòng sẽ tạm trống ghế và dự án sẽ tạm dừng trong suốt chuyến đi (1–2 tuần). Đi ngay sau khi phát hành game sẽ không bị gián đoạn lịch!</div>` : ''}
      </div>

      <div class="card-grid">
        ${tbStatus.packages.map(pkg => {
          const canAfford = st.finance.cash >= pkg.cost;
          const disabled = !tbStatus.canRun || !canAfford;
          return `
            <div class="card">
              <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:8px;">
                <h4 style="margin:0;">${pkg.icon} ${pkg.name}</h4>
                <span class="tag ok">${formatMoney(pkg.cost)}</span>
              </div>
              <div style="margin:5px 0;"><span class="tag">${pkg.badge}</span></div>
              <p style="font-size:12.5px;color:var(--muted);margin:6px 0;">${pkg.desc}</p>
              <div style="font-size:12.5px;line-height:1.65;padding:7px 9px;background:#f8fafc;border:2px solid #cbd5e1;margin-bottom:10px;">
                <div>⏱ Thời gian đi: <b>${pkg.weeks} tuần</b> (Văn phòng để trống ghế)</div>
                <div>🔥 Giảm Stress: <b style="color:var(--green)">-${pkg.stressReduce}%</b> (Đặt chuỗi làm liên tục về 0)</div>
                <div>😊 Hài lòng toàn đội: <b style="color:var(--blue)">+${pkg.moraleGain}%</b></div>
                <div>⚡ Hồi Thể lực: <b style="color:var(--green)">+${pkg.staminaGain}%</b></div>
                ${pkg.anxietyReduce ? `<div>🧘 Giảm Hoang mang: <b style="color:var(--purple)">-${pkg.anxietyReduce}%</b></div>` : ''}
                ${pkg.repGain ? `<div>⭐ Uy tín Studio: <b style="color:var(--gold)">+${pkg.repGain}</b></div>` : ''}
              </div>
              <button class="px-btn ${pkg.id === 'beach_resort' ? 'primary' : 'accent'} btn-run-tb" data-pkg="${pkg.id}" style="width:100%;" ${disabled ? 'disabled' : ''}>
                ${tbStatus.activeTrip ? `${tbStatus.activeTrip.icon} Đang trong chuyến đi (${tbStatus.activeTrip.weeksLeft}w)` : !tbStatus.canRun ? '⏳ Chưa tới kỳ Team Building' : !canAfford ? `Thiếu tiền (${formatMoney(pkg.cost)})` : `${pkg.icon} Tổ chức ngay (${formatMoney(pkg.cost)})`}
              </button>
            </div>
          `;
        }).join('')}
      </div>
      ${histHtml}
    `;
  } else {
    const filteredCandidates = activeFilter === 'all'
      ? st.candidates
      : st.candidates.filter(c => c.department === activeFilter);
    if (!filteredCandidates.length) {
      content += `
        <div class="card" style="text-align:center;padding:22px 16px;">
          <p style="margin:0 0 10px;font-weight:700;">Hiện chưa có ứng viên thuộc phòng <b>${getDeptLabel(activeFilter)}</b> trong đợt tuyển dụng này.</p>
          <button type="button" class="px-btn primary btn-filter-reset">Xem [Tất cả] ứng viên (${st.candidates.length})</button>
        </div>
      `;
    } else {
      content += `<div class="card-grid">` + filteredCandidates.map(c => {
        const portrait = canvas.sprites.getPortraitDataURL(c, 'idle', false);
        const readyCerts = c.certifiedTechs.map(id => DATA_PACK.techMap.get(id)?.name || id);
        const curDeptCnt = deptCounts[c.department] || 0;
        const dc = DEPT_COLORS_UI[c.department] || DEPT_COLORS_UI.engineering;
        return `
          <div class="card">
            <div class="staff-card-top">
              <img class="pixel-portrait" src="${portrait}" alt="${c.name}" />
              <div>
                <h4 style="margin:0;">${c.name} <small style="color:var(--muted)">(${getGenderLabel(c.gender)})</small></h4>
                <span class="tag" style="background:${dc.bg};border-color:${dc.main};color:${dc.text};">${getDeptLabel(c.department)} • Bậc ${c.rank}</span>
                <span class="tag ${curDeptCnt === 0 ? 'legacy' : 'ok'}">Đang có: ${curDeptCnt}</span>
                <div>Phí ký hợp đồng: <b>${formatMoney(c.signingBonus)}</b></div>
              </div>
            </div>
            <div style="margin:4px 0 6px;">${renderTraitsHtml(c.traits)}</div>
            <div>Lập trình <b>${c.stats.code}</b> • Đồ họa <b>${c.stats.art}</b> • Thiết kế <b>${c.stats.design}</b> • Âm thanh <b>${c.stats.audio}</b> • Kiểm thử <b>${c.stats.qa}</b></div>
            <div style="margin:5px 0;">Chứng chỉ có sẵn: ${readyCerts.length ? readyCerts.map(n => `<span class="tag ok">${n}</span>`).join('') : '<span class="tag">Chưa có</span>'}</div>
            <button class="px-btn primary btn-hire" data-id="${c.id}" style="width:100%;margin-top:6px;">Tuyển nhân viên</button>
          </div>
        `;
      }).join('') + `</div>`;
    }
  }

  openModal('Quản trị Nhân sự, Đào tạo & Team Building', content);

  $('tab-team').addEventListener('click', () => { sfx.playClickUI(); showStaffModal('team'); });
  $('tab-hire').addEventListener('click', () => { sfx.playClickUI(); showStaffModal('hire'); });
  $('tab-teambuilding').addEventListener('click', () => { sfx.playClickUI(); showStaffModal('teambuilding'); });

  modalBody.querySelectorAll('.dept-filter-btn').forEach(btn => btn.addEventListener('click', () => {
    sfx.playClickUI();
    const targetTab = activeTab === 'teambuilding' ? 'team' : activeTab;
    showStaffModal(targetTab, btn.dataset.dept);
  }));

  modalBody.querySelectorAll('.btn-filter-reset').forEach(btn => btn.addEventListener('click', () => {
    sfx.playClickUI();
    showStaffModal(activeTab, 'all');
  }));

  modalBody.querySelectorAll('.btn-goto-hire-dept').forEach(btn => btn.addEventListener('click', () => {
    sfx.playClickUI();
    showStaffModal('hire', activeFilter);
  }));

  modalBody.querySelectorAll('.btn-run-tb').forEach(btn => btn.addEventListener('click', () => {
    const r = sim.runTeamBuilding(btn.dataset.pkg);
    if (r.ok) {
      sfx.playCash();
      closeModal();
    } else {
      bus.emit('TOAST', { text: r.msg, kind: 'warn' });
    }
  }));

  const keepScrollRefresh = (tab = activeTab, filter = activeFilter) => {
    const prevScroll = modalBody.scrollTop;
    showStaffModal(tab, filter);
    modalBody.scrollTop = prevScroll;
  };

  const toggleBatchBtn = $('btn-toggle-batch');
  if (toggleBatchBtn) toggleBatchBtn.addEventListener('click', () => {
    sfx.playClickUI();
    staffBatchMode = !staffBatchMode;
    if (!staffBatchMode) staffSelectedIds.clear();
    keepScrollRefresh('team');
  });

  const btnBatchSelectView = $('btn-batch-select-view');
  if (btnBatchSelectView) btnBatchSelectView.addEventListener('click', () => {
    sfx.playClickUI();
    const list = activeFilter === 'all' ? st.staff : st.staff.filter(s => s.department === activeFilter);
    list.forEach(s => { if (!s.training) staffSelectedIds.add(s.id); });
    keepScrollRefresh('team');
  });

  const btnBatchSelectAll = $('btn-batch-select-all');
  if (btnBatchSelectAll) btnBatchSelectAll.addEventListener('click', () => {
    sfx.playClickUI();
    st.staff.forEach(s => { if (!s.training) staffSelectedIds.add(s.id); });
    keepScrollRefresh('team');
  });

  const btnBatchClear = $('btn-batch-clear');
  if (btnBatchClear) btnBatchClear.addEventListener('click', () => {
    sfx.playClickUI();
    staffSelectedIds.clear();
    keepScrollRefresh('team');
  });

  const btnBatchWorkshop = $('btn-batch-workshop');
  if (btnBatchWorkshop) btnBatchWorkshop.addEventListener('click', () => {
    const r = sim.startBatchTraining([...staffSelectedIds], 'workshop');
    if (r.ok) {
      sfx.playCash();
      staffSelectedIds.clear();
    } else {
      bus.emit('TOAST', { text: r.msg, kind: 'warn' });
    }
    keepScrollRefresh('team');
  });

  const btnBatchMaster = $('btn-batch-master');
  if (btnBatchMaster) btnBatchMaster.addEventListener('click', () => {
    const r = sim.startBatchTraining([...staffSelectedIds], 'masterclass');
    if (r.ok) {
      sfx.playCash();
      staffSelectedIds.clear();
    } else {
      bus.emit('TOAST', { text: r.msg, kind: 'warn' });
    }
    keepScrollRefresh('team');
  });

  modalBody.querySelectorAll('.card.batch-selectable').forEach(card => {
    card.addEventListener('click', (e) => {
      if (e.target.closest('button, select, option, input, label')) return;
      const empId = card.dataset.staffId;
      if (!empId) return;
      sfx.playClickUI();
      if (staffSelectedIds.has(empId)) staffSelectedIds.delete(empId);
      else staffSelectedIds.add(empId);
      keepScrollRefresh('team');
    });
  });

  const reorgModalBtn = $('btn-reorg-seats-modal');
  if (reorgModalBtn) reorgModalBtn.addEventListener('click', () => {
    sfx.playClickUI();
    sim.reorganizeDesksByDepartment(true);
    showStaffModal(activeTab);
  });

  const upBtn = $('btn-up-office');
  if (upBtn) upBtn.addEventListener('click', () => {
    const r = sim.upgradeOffice();
    if (r.ok) sfx.playCash();
    else bus.emit('TOAST', { text: r.msg, kind: 'warn' });
    showStaffModal(activeTab);
  });

  modalBody.querySelectorAll('.btn-hire').forEach(btn => btn.addEventListener('click', () => {
    const r = sim.hireCandidate(btn.dataset.id);
    if (r.ok) sfx.playCash();
    else bus.emit('TOAST', { text: r.msg, kind: 'warn' });
    showStaffModal('hire');
  }));

  modalBody.querySelectorAll('.btn-workshop').forEach(btn => btn.addEventListener('click', () => {
    const r = sim.startTraining(btn.dataset.id, 'workshop');
    if (r.ok) sfx.playClickUI();
    else bus.emit('TOAST', { text: r.msg, kind: 'warn' });
    showStaffModal('team');
  }));

  modalBody.querySelectorAll('.btn-master').forEach(btn => btn.addEventListener('click', () => {
    const r = sim.startTraining(btn.dataset.id, 'masterclass');
    if (r.ok) sfx.playClickUI();
    else bus.emit('TOAST', { text: r.msg, kind: 'warn' });
    showStaffModal('team');
  }));

  modalBody.querySelectorAll('.btn-learn-tech').forEach(btn => btn.addEventListener('click', () => {
    const sel = modalBody.querySelector(`.sel-tech[data-id="${btn.dataset.id}"]`);
    const r = sim.startTraining(btn.dataset.id, 'tech', sel.value, true);
    if (r.ok) sfx.playCash();
    else bus.emit('TOAST', { text: r.msg, kind: 'warn' });
    showStaffModal('team');
  }));

  modalBody.querySelectorAll('.btn-learn-trait').forEach(btn => btn.addEventListener('click', () => {
    const sel = modalBody.querySelector(`.sel-trait[data-id="${btn.dataset.id}"]`);
    const r = sim.startTraining(btn.dataset.id, 'trait', sel.value, false);
    if (r.ok) sfx.playCash();
    else bus.emit('TOAST', { text: r.msg, kind: 'warn' });
    showStaffModal('team');
  }));

  modalBody.querySelectorAll('.btn-fire').forEach(btn => btn.addEventListener('click', () => {
    sfx.playClickUI();
    const emp = st.staff.find(x => x.id === btn.dataset.id);
    if (!emp) return;
    const imp = sim.getFireImpactPreview(emp);
    const delayWarn = (st.activeProject && imp.projectDelayWeeks > 0)
      ? `\n• Dự án hiện tại bị trễ thêm +${imp.projectDelayWeeks} tuần!`
      : '';
    const warnText = imp.isVeteran
      ? `⚠ CẢNH BÁO SA THẢI NHÂN SỰ LÂU NĂM!\n${emp.name} đã gắn bó ${imp.tenure} năm.\nSa thải sẽ gây ra:\n• Toàn đội Hoang mang +${imp.anxietyGain}% (điểm lên chậm hơn, bàn Đào não nhiều Mảnh Tắc nghẽn, dễ sinh lỗi)\n• Hài lòng tập thể -${imp.moraleDrop}%\n• Trợ cấp nghỉ việc 80% lương tháng${delayWarn}\n\nBạn có chắc chắn muốn sa thải thay vì giữ lại đào tạo?`
      : `Sa thải ${emp.name} (Thâm niên ${imp.tenure} năm)?\n• Hoang mang nội bộ +${imp.anxietyGain}%\n• Hài lòng tập thể -${imp.moraleDrop}%\n• Trợ cấp 50% lương tháng`;

    if (!confirm(warnText)) return;
    const r = sim.fireStaff(btn.dataset.id);
    if (!r.ok) bus.emit('TOAST', { text: r.msg, kind: 'warn' });
    showStaffModal('team');
  }));
}

function showMarketModal() {
  const st = store.getState();
  const activePlats = market.getActivePlatforms(st.clock.year)
    .sort((a, b) => (st.market.platformShares[b.id] || 0) - (st.market.platformShares[a.id] || 0));

  const rows = activePlats.map(p => {
    const sharePct = ((st.market.platformShares[p.id] || 0) * 100).toFixed(1);
    const leg = market.getLegacyInfo(p.id, st.clock.year, false);
    const owned = st.studio.ownedDevKits.includes(p.id);
    const reqCode = DATA_PACK.techMap.get(p.req_code_tech).name;
    const reqGfx = DATA_PACK.techMap.get(p.req_gfx_tech).name;
    const reqVr = p.req_vr_tech ? ` + ${DATA_PACK.techMap.get(p.req_vr_tech).name}` : '';
    const artUrl = getPlatformArtDataURL(p);

    return `
      <tr>
        <td>
          <div class="plat-cell">
            <img class="platform-art-img" src="${artUrl}" alt="${p.name}" />
            <div>
              <b>${p.name}</b> ${p.is_vr ? '<span class="tag vr">Thực tế ảo</span>' : ''}<br/>
              <small style="color:var(--muted)">Ra mắt: ${p.release_year}</small>
            </div>
          </div>
        </td>
        <td><b>${sharePct}%</b><div class="progress-bar" style="height:8px;"><div class="progress-fill" style="width:${Math.min(100, sharePct * 2)}%"></div></div></td>
        <td><span class="tag ${leg.decay > 0 ? 'legacy' : 'ok'}">${leg.status}</span></td>
        <td><small>Lập trình: ${reqCode}${reqVr}<br/>Đồ họa: ${reqGfx}</small></td>
        <td><b>${Math.round(p.net_margin * 100)}%</b></td>
        <td>${owned ? '<span class="tag ok">Đã sở hữu</span>' : `<button class="px-btn primary btn-buy-kit" data-id="${p.id}">Mua ${formatMoney(p.dev_kit_cost)}</button>`}</td>
      </tr>
    `;
  }).join('');

  openModal(`Bảng So sánh Thị phần Hệ máy — Năm ${st.clock.year}`, `
    <p style="color:var(--muted);margin-bottom:8px;">Làm game độc quyền trên hệ máy có trạng thái Thoái trào / Lỗi thời sẽ bị giảm 25% đến 90% doanh thu.</p>
    <table class="px-table">
      <thead><tr><th>Hệ máy</th><th>Thị phần</th><th>Vòng đời</th><th>Yêu cầu Chứng chỉ</th><th>Biên ròng</th><th>Bộ phát triển</th></tr></thead>
      <tbody>${rows}</tbody>
    </table>
  `);

  modalBody.querySelectorAll('.btn-buy-kit').forEach(btn => btn.addEventListener('click', () => {
    const r = sim.buyDevKit(btn.dataset.id);
    if (r.ok) sfx.playCash();
    else bus.emit('TOAST', { text: r.msg, kind: 'warn' });
    showMarketModal();
  }));
}

function showFinanceModal() {
  const st = store.getState();
  const era = reviewSales.getCurrentEra();
  const annualMult = sim.getAnnualInflationMult();
  const office = DATA_PACK.officeLevels[st.studio.officeLevel - 1];

  const salaries = st.staff.reduce((s, e) => s + sim.getStaffSalary(e), 0);
  const rent = Math.round(office.baseRent * era.I_era * annualMult);
  const staffUtility = st.staff.length * 130;
  const utilities = Math.round(((office.baseUtilities ?? 300) + staffUtility) * era.I_era * annualMult);
  const loanMonthly = st.finance.loans.reduce((sum, l) => sum + (l.monthlyPayment || 0), 0);
  const fixedMonthly = salaries + rent + utilities + loanMonthly;
  const inflationPct = Math.round((annualMult - 1) * 100);
  const contractBlocked = !!st.activeProject || st.activeContracts.length >= 1;

  openModal('Tài chính, Chi phí Vận hành, Hợp đồng Gia công & Vay vốn', `
    <div class="alert-box info">
      <div style="font-size:14px;margin-bottom:6px;">
        📊 <b>Tổng chi phí cố định hằng tháng (Chốt cuối Tháng):</b>
        <span style="color:var(--gold);font-weight:700;font-size:15px;">${formatMoney(fixedMonthly)}/tháng</span>
        (≈ <b>${formatMoney(Math.round(fixedMonthly / 4))}/tuần</b>)
      </div>
      <div>
        • Lương nhân sự (${st.staff.length} người, tăng +3%/năm thâm niên & khi thăng bậc): <b>${formatMoney(salaries)}</b><br/>
        • Thuê mặt bằng (${office.name}${inflationPct > 0 ? `, lạm phát +${inflationPct}%` : ''}): <b>${formatMoney(rent)}</b><br/>
        • Điện nước, Mạng & Thiết bị (+2.5%/năm): <b style="color:var(--blue);">${formatMoney(utilities)}</b><br/>
        • Trả gốc & lãi vay (${st.finance.loans.length} khoản): <b>${formatMoney(loanMonthly)}</b>
      </div>
    </div>
    <h4>Hợp đồng Gia công (Kiếm tiền mặt chống kẹt tiền — tính đủ 5 chỉ số & hao 2% Thể lực/tuần)</h4>
    ${st.activeProject ? `<div class="alert-box" style="margin-top:6px;">⚠ Đang phát triển dự án <b>"${st.activeProject.title}"</b> — không thể nhận Hợp đồng Gia công cùng lúc.</div>` : ''}
    <div class="card-grid">
      ${st.availableContracts.map(c => `
        <div class="card">
          <h4>${c.title}</h4>
          <div>Yêu cầu: <b>${c.reqPoints}</b> điểm | Hạn: <b>${c.weeksLeft}</b> tuần</div>
          <div>Thù lao: <b style="color:var(--green)">${formatMoney(c.reward)}</b></div>
          <button class="px-btn accent btn-accept-ct" data-id="${c.id}" style="margin-top:8px;width:100%;" ${contractBlocked ? 'disabled' : ''}>Nhận Hợp đồng</button>
        </div>
      `).join('')}
    </div>
    ${st.activeContracts.length ? `<div class="alert-box info" style="margin-top:10px;">Đang làm gia công: <b>${st.activeContracts[0].title}</b> (${st.activeContracts[0].progress}/${st.activeContracts[0].reqPoints} điểm, còn ${st.activeContracts[0].weeksLeft} tuần) — không thể tạo dự án game mới cho đến khi xong.</div>` : ''}
    <hr style="margin:14px 0;border-color:var(--border)"/>
    <h4>Vay Ngân hàng</h4>
    <div style="display:flex;gap:10px;margin-top:8px;flex-wrap:wrap;">
      <button class="px-btn primary" id="btn-loan-6">Vay Ngắn hạn (6 tháng — Lãi 2.5%/tháng)</button>
      <button class="px-btn primary" id="btn-loan-18">Vay Đầu tư (18 tháng — Lãi 1.8%/tháng)</button>
    </div>
  `);

  modalBody.querySelectorAll('.btn-accept-ct').forEach(btn => btn.addEventListener('click', () => {
    const r = sim.acceptContract(btn.dataset.id);
    if (r.ok) sfx.playClickUI();
    else bus.emit('TOAST', { text: r.msg, kind: 'warn' });
    showFinanceModal();
  }));
  $('btn-loan-6').addEventListener('click', () => { if (sim.takeLoan(6)) sfx.playCash(); showFinanceModal(); });
  $('btn-loan-18').addEventListener('click', () => { if (sim.takeLoan(18)) sfx.playCash(); showFinanceModal(); });
}

function showHistoryModal() {
  const st = store.getState();
  const gamesHtml = st.releasedGames.length ? `
    <table class="px-table">
      <thead><tr><th>Bìa</th><th>Tên Game</th><th>Năm</th><th>Hệ máy</th><th>Điểm đánh giá</th><th>Lượt bán</th><th>Doanh thu ròng</th><th>Giải thưởng</th></tr></thead>
      <tbody>
        ${st.releasedGames.map(g => {
          const primaryPlat = DATA_PACK.platformsMap.get(g.platformIds[0]);
          const coverUrl = boxArt.getBoxArtDataURL(g, primaryPlat);
          return `
            <tr>
              <td><img class="box-art-img sm" src="${coverUrl}" alt="${g.title}" /></td>
              <td><b>${g.title}</b><br/><small style="color:var(--muted)">${getScaleLabel(g.scale)} • ${getPlayModeLabel(g.playMode)} • ${g.theme}</small></td>
              <td>${g.year}</td>
              <td>${g.platformIds.map(id => DATA_PACK.platformsMap.get(id).name).join(', ')}</td>
              <td><b style="color:var(--gold)">${g.reviews.meta}/10</b></td>
              <td>${g.unitsSold.toLocaleString()}</td>
              <td style="color:var(--green)"><b>${formatMoney(g.revenueNet)}</b></td>
              <td>${g.awardsWon.length ? g.awardsWon.map(a => `<span class="tag ok">${a}</span>`).join('') : '—'}</td>
            </tr>
          `;
        }).join('')}
      </tbody>
    </table>
  ` : '<p style="color:var(--muted)">Chưa có tựa game nào phát hành.</p>';

  const gotyHtml = st.gotyHistory.length ? st.gotyHistory.slice(0, 5).map(h => `
    <div class="card" style="margin-top:8px;">
      <h4>Năm ${h.year}</h4>
      ${h.results.map(r => `
        <div style="padding:3px 0;border-bottom:1px solid #e2e8f0;">
          <b>${r.category}:</b> <span style="color:${r.playerWon ? 'var(--gold)' : '#1e293b'}">${r.winnerTitle}</span> <i>(${r.winnerStudio})</i>
          ${r.playerWon && r.fansGained ? `<span class="tag ok">+${Math.round((r.fanBoostPct || 0.1) * 100)}% (+${r.fansGained.toLocaleString()} fan)</span>` : ''}
        </div>
      `).join('')}
    </div>
  `).join('') : '<p style="color:var(--muted)">Chưa có kỳ trao giải nào diễn ra.</p>';

  const wikiEntries = Object.entries(st.studio.discoveredCombos);
  const wikiHtml = wikiEntries.length
    ? wikiEntries.map(([k, v]) => `<span class="tag ${v === 'gold' || v === 'cult_classic' ? 'ok' : ''}">${k}: ${v.toUpperCase()}</span>`).join('')
    : '<p style="color:var(--muted)">Phát hành game để mở khóa độ tương thích Combo trong Sổ tay.</p>';

  openModal('Lịch sử Phát hành, Bảng Vàng Giải Năm & Sổ Tay Combo', `
    <h4>Thư viện Game đã phát hành</h4>
    ${gamesHtml}
    <h4 style="margin-top:16px;">Kết quả Giải thưởng hằng năm (5 năm gần nhất)</h4>
    ${gotyHtml}
    <h4 style="margin-top:16px;">Sổ tay Công ty (Combo đã khám phá)</h4>
    <div style="margin-top:6px;">${wikiHtml}</div>
  `);
}

// ================= POPUP SỰ KIỆN TỰ ĐỘNG =================

function showYearSummaryModal(summary, { isReview = false } = {}) {
  const {
    year, era, newEraObj, platforms, mechanics, playModes, genres, techs, legends, marketing = [], inflationPct, staffCount, totalSalaries
  } = summary;

  if (!isReview) sfx.playPitchAlert();
  const st = store.getState();
  const currentYear = st.clock.year;

  const navBarHtml = isReview ? `
    <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:10px;padding:6px 8px;background:#f1f5f9;border:2px solid var(--ink);">
      <button type="button" class="px-btn" id="btn-news-prev-year" ${year <= 1977 ? 'disabled' : ''}>◀ Năm ${Math.max(1977, year - 1)}</button>
      <div style="font-weight:800;font-size:13px;">📰 Bản tin năm ${year} ${year === currentYear ? '<span class="tag ok">Hiện tại</span>' : ''}</div>
      <button type="button" class="px-btn" id="btn-news-next-year" ${year >= currentYear ? 'disabled' : ''}>Năm ${Math.min(currentYear, year + 1)} ▶</button>
    </div>
  ` : '';

  const eraBannerHtml = newEraObj ? `
    <div class="alert-box" style="background:#fef3c7;border-color:#f59e0b;color:#78350f;margin-bottom:10px;">
      🏆 <b>BƯỚC SANG KỶ NGUYÊN MỚI: ${newEraObj.name}!</b><br/>
      Giá bán game chuẩn tăng lên <b>$${newEraObj.P_era}</b> • Quy mô mở khóa: <b>${newEraObj.unlocked_scales.map(s => getScaleLabel(s)).join(', ')}</b> • Lạm phát kỷ nguyên: <b>${newEraObj.I_era}x</b>.
    </div>
  ` : '';

  const platformsHtml = platforms.length ? `
    <h4 style="margin:10px 0 6px;">🆕 Hệ máy Mới ra mắt năm ${year}</h4>
    ${platforms.map(p => {
      const platObj = DATA_PACK.platformsMap.get(p.id);
      const artUrl = getPlatformArtDataURL(platObj);
      const owned = st.studio.ownedDevKits.includes(p.id);
      const catLabel = CATEGORY_VI[p.category] || p.category.toUpperCase();

      return `
        <div class="card" style="margin-bottom:10px;">
          <div class="plat-cell" style="margin-bottom:8px;">
            <img class="platform-art-img" src="${artUrl}" alt="${p.name}" />
            <div style="flex:1;">
              <h4 style="margin:0;">${p.name} ${p.isVR ? '<span class="tag vr">Thực tế ảo</span>' : `<span class="tag">${catLabel}</span>`}</h4>
              <small style="color:var(--muted)">Thị phần đỉnh: <b>${p.peakShare}%</b> • Biên lợi nhuận ròng: <b>${p.netMargin}%</b></small>
            </div>
          </div>
          <div style="font-size:13px;line-height:1.55;">
            • <b>Phí mua Bộ phát triển:</b> <b style="color:var(--gold)">${formatMoney(p.devKitCost)}</b> ${owned ? '<span class="tag ok">Đã sở hữu</span>' : ''}<br/>
            • <b>Chứng chỉ Lập trình:</b> <span class="tag">${p.reqCode}</span>${p.reqVr ? ` + <span class="tag vr">${p.reqVr}</span>` : ''}<br/>
            • <b>Chứng chỉ Đồ họa:</b> <span class="tag">${p.reqGfx}</span>
          </div>
          ${!owned ? `
            <button class="px-btn primary btn-quick-devkit" data-id="${p.id}" style="margin-top:8px;width:100%;">
              🛒 Mua ngay Bộ phát triển ${p.name} (${formatMoney(p.devKitCost)})
            </button>
          ` : ''}
        </div>
      `;
    }).join('')}
  ` : '';

  const hasUnlocks = mechanics.length || playModes.length || genres.length || techs.length || marketing.length;
  const unlocksHtml = hasUnlocks ? `
    <div class="card" style="margin-top:10px;">
      <h4>🎮 Nội dung & Công nghệ Mới mở khóa năm ${year}</h4>
      ${playModes.length ? `<div style="margin-top:6px;"><b>Chế độ chơi mới:</b> ${playModes.map(pm => `<span class="tag ok">${getPlayModeLabel(pm.id)}</span>`).join(' ')}</div>` : ''}
      ${genres.length ? `<div style="margin-top:6px;"><b>Thể loại mới:</b> ${genres.map(g => `<span class="tag ok">${g.name}</span>`).join(' ')}</div>` : ''}
      ${mechanics.length ? `<div style="margin-top:6px;"><b>Cơ chế Gameplay mới:</b><ul style="margin-left:18px;margin-top:3px;">${mechanics.map(m => `<li><b>${m.name}</b> — <small style="color:var(--muted)">${m.desc}</small></li>`).join('')}</ul></div>` : ''}
      ${techs.length ? `<div style="margin-top:6px;"><b>Chứng chỉ Công nghệ mới:</b> ${techs.map(t => `<span class="tag">${t.name}</span>`).join(' ')}</div>` : ''}
      ${marketing.length ? `<div style="margin-top:6px;"><b>Chiến dịch Marketing mới:</b> ${marketing.map(m => `<span class="tag ok">📣 ${m.name}</span>`).join(' ')}</div>` : ''}
    </div>
  ` : '';

  const legendsHtml = legends.length ? `
    <div class="card" style="margin-top:10px;border-color:#fbbf24;background:#fffbeb;">
      <h4 style="color:#b45309;">⭐ Nhân sự Huyền thoại Mới xuất hiện</h4>
      <ul style="margin-left:18px;margin-top:4px;">
        ${legends.map(l => `<li><b>${l.name}</b> — <span class="tag">${getDeptLabel(l.department)} • Bậc ${l.rank}</span> <small style="color:var(--muted)">(Có cơ hội xuất hiện trong mục Tuyển dụng từ năm ${year})</small></li>`).join('')}
      </ul>
    </div>
  ` : '';

  const financeHtml = `
    <div class="alert-box info" style="margin-top:10px;">
      <b>📈 Cập nhật Tài chính & Nhân sự ${year === currentYear ? `Năm ${year}` : `Mốc năm ${year}`}:</b><br/>
      ${year === currentYear ? `• Quỹ lương hiện tại (${staffCount} nhân sự): <b>${formatMoney(totalSalaries)}/tháng</b>.<br/>` : ''}
      • Kỷ nguyên: <b>${era.name}</b> ${inflationPct > 0 ? `(Lạm phát vận hành tích lũy trong giai đoạn: <b>+${inflationPct}%</b>)` : '(Mốc khởi đầu giai đoạn)'}.
    </div>
  `;

  openModal(`🗓️ BẢN TIN CẬP NHẬT NĂM ${year}`, `
    ${navBarHtml}
    ${eraBannerHtml}
    ${platformsHtml}
    ${unlocksHtml}
    ${legendsHtml}
    ${!platforms.length && !hasUnlocks && !legends.length ? `
      <div class="card">
        <h4>📰 Thị trường Ổn định năm ${year}</h4>
        <p style="color:var(--muted);margin-top:4px;">Năm nay không có hệ máy hay công nghệ đột phá mới ra mắt. Đây là thời điểm tốt để củng cố đội ngũ, luyện chỉ số và tích lũy vốn cho làn sóng phần cứng tiếp theo.</p>
      </div>
    ` : ''}
    ${financeHtml}
    <button class="px-btn primary" id="btn-close-new-year" style="width:100%;margin-top:12px;">
      ${isReview ? '✕ Đóng bản tin' : `🚀 Đã nắm rõ — Bắt đầu năm ${year}`}
    </button>
  `, !isReview);

  modalBody.querySelectorAll('.btn-quick-devkit').forEach(btn => {
    btn.addEventListener('click', () => {
      const r = sim.buyDevKit(btn.dataset.id);
      if (r.ok) {
        sfx.playCash();
        btn.outerHTML = '<span class="tag ok" style="margin-top:8px;display:inline-block;">✅ Đã mua Bộ phát triển thành công</span>';
      } else {
        sfx.playClickUI();
        bus.emit('TOAST', { text: r.msg, kind: 'warn' });
      }
    });
  });

  const prevBtn = $('btn-news-prev-year');
  if (prevBtn) prevBtn.addEventListener('click', () => {
    sfx.playClickUI();
    showYearSummaryModal(sim.getYearSummary(year - 1), { isReview: true });
  });

  const nextBtn = $('btn-news-next-year');
  if (nextBtn) nextBtn.addEventListener('click', () => {
    sfx.playClickUI();
    showYearSummaryModal(sim.getYearSummary(year + 1), { isReview: true });
  });

  $('btn-close-new-year').addEventListener('click', () => {
    sfx.playClickUI();
    closeModal();
  });
}

bus.on('NEW_YEAR_SUMMARY', (summary) => {
  showYearSummaryModal(summary, { isReview: false });
});

const newsBarEl = $('news-bar') || document.querySelector('.news-bar');
if (newsBarEl) {
  const openCurrentYearNews = () => {
    sfx.playClickUI();
    const st = store.getState();
    showYearSummaryModal(sim.getYearSummary(st.clock.year), { isReview: true });
  };
  newsBarEl.addEventListener('click', openCurrentYearNews);
  newsBarEl.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      openCurrentYearNews();
    }
  });
}

bus.on('PITCH_TRIGGERED', async ({ card, project: proj, pitcher }) => {
  sfx.playPitchAlert();

  const st = store.getState();
  const eraIdx = st.clock.eraIndex;
  const primaryPlat = DATA_PACK.platformsMap.get(proj.platformIds[0]);
  const platName = primaryPlat?.name || 'Máy tính (PC)';
  const genreName = DATA_PACK.genresMap.get(proj.genre)?.name || proj.genre;
  const portraitUrl = pitcher ? canvas.sprites.getPortraitDataURL(pitcher, 'idle', !!primaryPlat?.is_vr) : '';
  const speakerTitle = pitcher
    ? `${pitcher.name} (Phòng ${getDeptLabel(pitcher.department)} — Bậc ${pitcher.rank})`
    : `Phòng ${getDeptLabel(card.department)}`;
  const currentToken = ++activePitchToken;

  const html = `
    <div class="alert-box info pitch-hero">
      ${portraitUrl ? `<img class="pixel-portrait lg" src="${portraitUrl}" alt="Nhân viên đề xuất" />` : ''}
      <div>
        <b style="color:var(--gold);font-size:15px;">${speakerTitle}</b><br/>
        <small style="color:var(--muted)">Dự án "${proj.title}" • Năm ${st.clock.year}</small>
        <p style="margin-top:8px;font-size:14px;" id="pitch-dialogue-text">"${card.dialogue}"</p>
      </div>
    </div>
    <div>
      ${card.choices.map((ch, idx) => `
        <button class="pitch-choice" data-idx="${idx}">
          <b>${idx + 1}. ${ch.label}</b>
        </button>
      `).join('')}
    </div>
  `;

  openModal(`Duyệt Đề xuất: ${card.title}`, html, true);
  modalBody.querySelectorAll('.pitch-choice').forEach(btn => btn.addEventListener('click', () => {
    sfx.playClickUI();
    project.applyPitchChoice(card.choices[Number(btn.dataset.idx)], eraIdx);
    closeModal();
  }));

  const dynamicText = await resolvePitchDialogue(card, {
    gameTitle: proj.title,
    theme: proj.theme,
    genre: genreName,
    platformName: platName,
    currentYear: st.clock.year
  }, true);

  if (currentToken === activePitchToken && dynamicText) {
    const textEl = $('pitch-dialogue-text');
    if (textEl) textEl.textContent = `"${dynamicText}"`;
  }
});

bus.on('PROJECT_READY_TO_RELEASE', (proj) => {
  sfx.playPitchAlert();
  const era = reviewSales.getCurrentEra();
  const primaryPlat = DATA_PACK.platformsMap.get(proj.platformIds[0]);
  const recPrice = reviewSales.getRecommendedPrice(proj.scale, era);
  const previewCover = boxArt.getBoxArtDataURL(proj, primaryPlat);

  const bs = project.ensureBrainstormBoard();
  const remainingAp = bs?.ap || 0;

  const bugWarning = proj.bugs >= 10
    ? `<div class="alert-box">⚠ Cảnh báo: Dự án còn <b>${proj.bugs} Lỗi</b>! Nếu phát hành ngay sẽ bị tạp chí Đánh giá Kỹ thuật trừ điểm nặng${primaryPlat.is_vr ? ' và nguy cơ hoàn tiền 20% do say Thực tế ảo' : ''}. Nên chọn <b>Hoãn 4 tuần</b> để Lập trình + Kiểm thử quét sạch lỗi.</div>`
    : `<div class="alert-box info">✅ Dự án rất sạch lỗi (${proj.bugs} Lỗi), đã sẵn sàng lên kệ!</div>`;

  const apWarning = remainingAp >= 10
    ? `<div class="alert-box" style="background:#fffbeb;border-color:#f59e0b;color:#92400e;">⚡ <b>Cảnh báo điểm AP chưa dùng:</b> Dự án vẫn còn dư <b>${remainingAp} AP Đào não</b>! Hãy đào nốt để cộng thêm điểm trước khi phát hành.</div>`
    : '';

  openModal(`Hoàn tất sản xuất: ${proj.title}`, `
    <div class="release-flex">
      <img class="box-art-img" src="${previewCover}" alt="${proj.title}" />
      <div style="flex:1;">
        <p><b>Hệ máy:</b> ${proj.platformIds.map(id => DATA_PACK.platformsMap.get(id).name).join(', ')} • <b>Chế độ:</b> ${getPlayModeLabel(proj.playMode)}</p>
        <p><b>Cơ chế:</b> ${proj.mechanic} | <b>Thu hút:</b> ${Math.round(proj.hype)}/100 | <b>Số lần đã hoãn:</b> ${proj.delayCount || 0}</p>
        ${bugWarning}
        ${apWarning}
        <div class="form-row" style="margin-top:8px;">
          <div class="form-group">
            <label>Giá bán lẻ (Khuyến nghị: $${recPrice})</label>
            <input id="inp-release-price" type="number" min="5" max="100" value="${recPrice}" />
          </div>
        </div>
      </div>
    </div>
    <div style="display:flex;gap:10px;margin-top:12px;flex-wrap:wrap;">
      ${remainingAp >= 10 ? `<button class="px-btn accent" id="btn-spend-ap-before-release" style="flex:1 1 100%;">🧠 Quay lại Đào não dùng nốt ${remainingAp} AP</button>` : ''}
      <button class="px-btn" id="btn-delay-proj" style="flex:1;border-color:#38bdf8;">⏳ Hoãn 4 tuần để Lập trình & Kiểm thử dọn Lỗi</button>
      <button class="px-btn primary" id="btn-confirm-release" style="flex:1;">📢 Phát hành & Nhận điểm Đánh giá</button>
    </div>
  `, true);

  const btnSpendAp = $('btn-spend-ap-before-release');
  if (btnSpendAp) {
    btnSpendAp.addEventListener('click', () => {
      sfx.playClickUI();
      returnToReleaseAfterBrainstorm = true;
      showBrainstormModal();
    });
  }

  $('btn-delay-proj').addEventListener('click', () => {
    sfx.playClickUI();
    project.delayProject(4);
    closeModal();
  });

  $('btn-confirm-release').addEventListener('click', () => {
    if (remainingAp >= 10) {
      const okSkip = confirm(`⚠ Dự án vẫn còn dư ${remainingAp} AP Đào não chưa sử dụng!\nNếu phát hành ngay, số điểm AP này sẽ bị mất.\n\nBạn có chắc chắn muốn bỏ qua và phát hành luôn không?`);
      if (!okSkip) return;
    }

    const price = Math.max(5, Number($('inp-release-price').value) || recPrice);
    const rec = reviewSales.releaseProject(price);
    store.save(true);
    const finalCover = boxArt.getBoxArtDataURL(rec, primaryPlat);
    sfx.playReviewScore(rec.reviews.meta);

    const tbAfter = sim.getTeamBuildingStatus();
    const isLongProject = (rec.devWeeks || 0) >= 18;
    const suggestTB = tbAfter.canRun && (isLongProject || tbAfter.stressSummary.avgStress >= 42);

    openModal(`Kết quả Đánh giá: ${rec.title}`, `
      <div class="release-flex" style="margin-bottom:10px;">
        <img class="box-art-img" src="${finalCover}" alt="${rec.title}" />
        <div style="flex:1;">
          <div style="font-size:24px;color:var(--gold);font-weight:700;">ĐIỂM TỔNG HỢP: ${rec.reviews.meta} / 10</div>
          <div class="alert-box info" style="margin-top:6px;">
            Độ khớp Tổ hợp: <b>${rec.synergy.toUpperCase()}</b> | Chế độ: <b>${getPlayModeLabel(rec.playMode)}</b> | Lỗi mở bán: <b>${rec.bugsAtLaunch}</b><br/>
            Ước tính cầu thị trường: <b>~${rec.totalPotentialUnits.toLocaleString()} bản</b>
            ${rec.isVR ? `<br/>Độ Êm Thực tế ảo: <b>${rec.vrComfort}/100</b> ${rec.vrRefundRate > 0 ? '(⚠ Gây chóng mặt: Hoàn tiền 20%!)' : '(✅ Rất mượt)'}` : ''}
            ${rec.capReason ? `<br/><span style="color:var(--gold);font-weight:700;">🔒 ${rec.capReason}</span>` : ''}
            ${rec.isMilking ? `<br/><span style="color:var(--red);font-weight:700;">⚠ Bị phạt Vắt sữa: Ra phần tiếp theo quá sát năm cũ (-1.0 Thị hiếu)!</span>` : ''}
            ${rec.overhypeBacklash ? `<br/><span style="color:var(--red);font-weight:700;">💥 Phản ứng ngược Overhype: Quảng cáo quá lố so với chất lượng (-0.5 Thị hiếu, -4 Uy tín)!</span>` : ''}
          </div>
        </div>
      </div>
      <div class="card-grid">
        <div class="card"><h4>Lối chơi & Thiết kế</h4><b style="font-size:18px">${rec.reviews.PW}/10</b></div>
        <div class="card"><h4>Đồ họa & Tối ưu Lỗi</h4><b style="font-size:18px">${rec.reviews.TB}/10</b></div>
        <div class="card"><h4>Cốt truyện & Âm thanh</h4><b style="font-size:18px">${rec.reviews.SC}/10</b></div>
        <div class="card"><h4>Thị hiếu Người chơi</h4><b style="font-size:18px">${rec.reviews.GP}/10</b></div>
      </div>
      ${suggestTB ? `
        <div class="alert-box" style="margin-top:10px;background:#fffbeb;border-color:#f59e0b;color:#92400e;">
          🏕️ <b>Gợi ý sau dự án dài hơi (${rec.devWeeks} tuần):</b> Stress trung bình toàn đội đang ở mức <b>${tbAfter.stressSummary.avgStress}%</b>. Đây là thời điểm lý tưởng để tổ chức <b>Team Building xả Stress</b> trước khi bước vào dự án mới!
        </div>
      ` : ''}
      <div style="display:flex;gap:10px;margin-top:12px;flex-wrap:wrap;">
        ${suggestTB ? `<button class="px-btn primary" id="btn-tb-after-release" style="flex:1;">🏕️ Tổ chức Team Building xả Stress</button>` : ''}
        <button class="px-btn accent" id="btn-done-review" style="flex:1;">Bắt đầu bán ra thị trường!</button>
      </div>
    `, true);

    const btnTbAfter = $('btn-tb-after-release');
    if (btnTbAfter) {
      btnTbAfter.addEventListener('click', () => {
        sfx.playClickUI();
        closeModal();
        showStaffModal('teambuilding');
      });
    }

    $('btn-done-review').addEventListener('click', () => {
      sfx.playCash();
      closeModal();
      if (rec.reviews.meta >= 8.0) {
        bus.emit('CELEBRATE_OFFICE', {
          title: `🎉 SIÊU PHẨM "${rec.title}" ĐẠT ${rec.reviews.meta}/10!`,
          intensity: rec.reviews.meta >= 9.0 ? 2 : 1
        });
      }
    });
  });
});

bus.on('GOTY_NOMINATIONS', ({ year, nominations }) => {
  sfx.playPitchAlert();

  const html = `
    <div class="alert-box info">
      📢 Ban tổ chức công bố danh sách các tựa game được đề cử cho giải thưởng năm <b>${year}</b>! Lễ trao giải chính thức sẽ diễn ra vào cuối <b>Tháng 12/${year}</b>. Đoạt giải sẽ tăng mạnh <b>% Người hâm mộ</b> theo từng hạng mục!
    </div>
    ${nominations.map(nom => `
      <div class="card" style="margin-bottom:10px;">
        <h4>${nom.category} <span class="tag">Thưởng ${formatMoney(nom.prize)}</span> <span class="tag ok">+${Math.round((nom.fanBoostPct || 0.1) * 100)}% Người hâm mộ</span></h4>
        <ul style="margin-left:18px;margin-top:4px;">
          ${nom.contenders.map(c => `
            <li style="margin:3px 0;color:${c.isPlayer ? 'var(--gold)' : '#1e293b'}">
              <b>${c.name}</b> — <span>${c.studio}${c.isPlayer ? ' (Công ty của bạn)' : ''}</span> (Điểm chuẩn: <b>${c.score}</b>)
            </li>
          `).join('')}
        </ul>
      </div>
    `).join('')}
    <button class="px-btn primary" id="btn-close-nom" style="width:100%;margin-top:8px;">Tiếp tục sang Tháng 12/${year}</button>
  `;

  openModal(`📋 Đề cử Giải Thưởng Năm ${year} (Trước giải 1 tháng)`, html, true);
  $('btn-close-nom').addEventListener('click', () => {
    sfx.playClickUI();
    closeModal();
  });
});

bus.on('GOTY_CEREMONY', ({ year, results }) => {
  const wonAny = results.some(r => r.playerWon);
  const totalFansWon = results.reduce((sum, r) => sum + (r.playerWon ? (r.fansGained || 0) : 0), 0);
  const totalPrizeWon = results.reduce((sum, r) => sum + (r.playerWon ? (r.prize || 0) : 0), 0);
  sfx.playGOTYFanfare(wonAny);

  openModal(`🏆 LỄ TRAO GIẢI GAME OF THE YEAR ${year}`, `
    ${wonAny ? `
      <div class="alert-box info" style="margin-bottom:10px;">
        🎉 Chúc mừng công ty thắng giải năm ${year}! Tổng nhận thêm <b>${formatMoney(totalPrizeWon)}</b> và <b>+${totalFansWon.toLocaleString()} Người hâm mộ</b> nhờ hiệu ứng truyền thông các hạng mục!
      </div>
    ` : ''}
    <table class="px-table">
      <thead><tr><th>Hạng mục</th><th>Game Thắng giải</th><th>Hãng phát triển</th><th>Các đề cử khác</th><th>Tiền thưởng</th><th>Người hâm mộ</th></tr></thead>
      <tbody>
        ${results.map(r => `
          <tr style="${r.playerWon ? 'background:rgba(251,191,36,0.18);' : ''}">
            <td><b>${r.category}</b><br/><small style="color:var(--muted)">Hiệu ứng: +${Math.round((r.fanBoostPct || 0.1) * 100)}% fan</small></td>
            <td style="color:${r.playerWon ? 'var(--gold)' : '#0f172a'};font-weight:700;">${r.winnerTitle}</td>
            <td style="color:${r.playerWon ? 'var(--gold)' : 'var(--muted)'}">${r.winnerStudio}</td>
            <td><small style="color:var(--muted)">${r.runnerUps.join(' • ') || '—'}</small></td>
            <td style="color:var(--green)"><b>${r.prize ? formatMoney(r.prize) : '—'}</b></td>
            <td style="color:var(--blue)"><b>${r.playerWon && r.fansGained ? `+${Math.round((r.fanBoostPct || 0.1) * 100)}% (+${r.fansGained.toLocaleString()})` : '—'}</b></td>
          </tr>
        `).join('')}
      </tbody>
    </table>
    <button class="px-btn primary" id="btn-close-goty" style="width:100%;margin-top:14px;">Tiếp tục sang năm ${year + 1}</button>
  `, true);

  $('btn-close-goty').addEventListener('click', () => {
    sfx.playClickUI();
    closeModal();
    if (wonAny) {
      bus.emit('CELEBRATE_OFFICE', {
        title: `🏆 VINH DANH GIẢI THƯỞNG NĂM ${year}! (+${totalFansWon.toLocaleString()} FAN)`,
        intensity: 2
      });
    }
  });
});

bus.on('GAME_OVER', () => {
  sfx.playCrisisFail();
  const st = store.getState();
  openModal('💀 PHÁ SẢN (GAME OVER)', `
    <div class="px-hero-banner gameover">
      <div class="px-hero-kicker">GAME OVER • PHÁ SẢN</div>
      <div class="px-hero-title">${st.studio.name || 'Xưởng Game Việt'} ĐÃ NGỪNG HOẠT ĐỘNG</div>
      <div class="px-hero-sub">
        Công ty đã duy trì quỹ âm liên tiếp 12 tuần và buộc phải tuyên bố phá sản vào năm ${st.clock.year}.
      </div>
    </div>
    <div class="px-hero-stats">
      <div class="px-hero-stat">
        <span class="px-hero-stat-label">📅 Năm dừng chân</span>
        <span class="px-hero-stat-val">${st.clock.year}</span>
      </div>
      <div class="px-hero-stat">
        <span class="px-hero-stat-label">🎮 Game đã phát hành</span>
        <span class="px-hero-stat-val">${(st.releasedGames || []).length}</span>
      </div>
      <div class="px-hero-stat">
        <span class="px-hero-stat-label">⭐ Người hâm mộ</span>
        <span class="px-hero-stat-val">${(st.studio.fans || 0).toLocaleString()}</span>
      </div>
      <div class="px-hero-stat">
        <span class="px-hero-stat-label">🏆 Cúp GOTY</span>
        <span class="px-hero-stat-val" style="color:var(--gold);">${st.studio.gotyTrophies || 0}</span>
      </div>
    </div>
    <button class="px-btn danger" id="btn-restart-over" style="width:100%;padding:11px 16px;font-size:14.5px;">↺ Chơi lại từ năm 1977</button>
  `, true);

  $('btn-restart-over').addEventListener('click', () => {
    sfx.playClickUI();
    store.reset(createInitialState('normal', DATA_PACK));
    store.getState().meta.speed = 0;
    canvas.setFloor(1);
    market.recalculateShares();
    sim.refreshCandidates();
    sim.refreshContracts();
    closeModal();
    showStudioNamingModal();
  });
});

// ================= THANH CÔNG CỤ DƯỚI =================
$('btn-new-game').addEventListener('click', () => { sfx.playClickUI(); showCreateProjectModal(); });
$('btn-staff').addEventListener('click', () => { sfx.playClickUI(); showStaffModal('team', 'all'); });
$('btn-market').addEventListener('click', () => { sfx.playClickUI(); showMarketModal(); });
$('btn-finance').addEventListener('click', () => { sfx.playClickUI(); showFinanceModal(); });
$('btn-history').addEventListener('click', () => { sfx.playClickUI(); showHistoryModal(); });

// ================= CHẠY GAME =================
renderHUD();
loop.start();

window.addEventListener('beforeunload', () => {
  if (!store.getState().meta.gameOver) {
    store.save(true);
  }
});

if (!store.getState().meta.studioNamed) {
  showStudioNamingModal();
}