// src/main.js (v2.6 — Việt hóa toàn bộ vị trí/phòng ban, chỉ số, quy mô & giao diện)
import { DATA_PACK } from './data/gameData.js';
import { EventBus, Store, GameLoop, createInitialState, formatMoney } from './core/Core.js';
import { MarketEngine } from './engine/MarketEngine.js';
import { ProjectEngine, HEADCOUNT_RULES } from './engine/ProjectEngine.js';
import { ReviewSalesEngine } from './engine/ReviewSalesEngine.js';
import { SimulationEngine } from './engine/SimulationEngine.js';
import { OfficeCanvas } from './render/OfficeCanvas.js';
import { BoxArtFactory } from './render/BoxArtFactory.js';
import { SoundEngine } from './audio/SoundEngine.js';
import { resolvePitchDialogue } from './services/PitchDialogueService.js';

// ================= TỪ ĐIỂN VIỆT HÓA CHỈ SỐ, VỊ TRÍ & QUY MÔ =================
const DEPT_LABELS_VI = {
  engineering: 'Lập trình',
  art: 'Đồ họa',
  design: 'Thiết kế',
  audio: 'Âm thanh',
  qa: 'Kiểm thử (QA)'
};

const SCALE_LABELS_VI = {
  indie: 'Độc lập (Indie)',
  aa: 'Tầm trung (AA)',
  aaa: 'Bom tấn (AAA)'
};

const CATEGORY_LABELS_VI = {
  console: 'Máy Console',
  pc: 'Máy tính (PC)',
  handheld: 'Máy cầm tay',
  hybrid: 'Máy lai (Hybrid)',
  mobile: 'Di động',
  vr: 'Thực tế ảo (VR/XR)'
};

const BRANCH_LABELS_VI = {
  code: 'Lập trình',
  graphics: 'Đồ họa',
  vr_xr: 'VR / XR'
};

function getDeptLabel(dept) {
  return DEPT_LABELS_VI[dept] || 'Nhân sự';
}

function getScaleLabel(scale) {
  return SCALE_LABELS_VI[scale] || (scale ? scale.toUpperCase() : 'Độc lập');
}

function getCategoryLabel(cat, isVr = false) {
  if (isVr || cat === 'vr') return 'Thực tế ảo (VR/XR)';
  return CATEGORY_LABELS_VI[cat] || (cat ? cat.toUpperCase() : 'Hệ máy');
}

function getBranchLabel(branch) {
  return BRANCH_LABELS_VI[branch] || (branch ? branch.toUpperCase() : 'Công nghệ');
}

function formatStaffStatsVi(stats = {}) {
  return [
    `Lập trình: <b>${stats.code ?? 0}</b>`,
    `Tối ưu: <b>${stats.opt ?? 0}</b>`,
    `Đồ họa: <b>${stats.art ?? 0}</b>`,
    `Thiết kế: <b>${stats.design ?? 0}</b>`,
    `Âm thanh: <b>${stats.audio ?? 0}</b>`,
    `Kiểm thử: <b>${stats.qa ?? 0}</b>`
  ].join(' • ');
}

// ================= KHỞI TẠO HỆ THỐNG =================
const bus = new EventBus();
const store = new Store(createInitialState('normal', DATA_PACK), bus);
store.load();

store.getState().meta.speed = 0;
store.getState().meta.pausedByModal = false;

const sfx = new SoundEngine();
const market = new MarketEngine(store, DATA_PACK, bus);
const project = new ProjectEngine(store, DATA_PACK, bus);
const reviewSales = new ReviewSalesEngine(store, DATA_PACK, market, bus);
const sim = new SimulationEngine(store, DATA_PACK, market, project, reviewSales, bus);
const canvas = new OfficeCanvas(document.getElementById('office-canvas'), store, bus, DATA_PACK);
const boxArt = new BoxArtFactory();
const loop = new GameLoop(store, sim, canvas);

// ================= BỘ VẼ HỆ MÁY PIXEL CHI TIẾT =================
const platformArtCache = new Map();

function getPlatformArtDataURL(plat) {
  if (!plat) return '';
  const key = `${plat.id}|${plat.category}|${plat.is_vr ? 'vr' : 'std'}`;
  if (platformArtCache.has(key)) return platformArtCache.get(key);

  const W = 64;
  const H = 64;
  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const ctx = c.getContext('2d');
  ctx.imageSmoothingEnabled = false;

  const O = '#151724';
  ctx.fillStyle = '#1b2238';
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = '#232c47';
  ctx.fillRect(0, 46, W, 18);

  ctx.fillStyle = 'rgba(0, 0, 0, 0.38)';
  ctx.fillRect(10, 50, 46, 8);

  if (plat.category === 'handheld' || plat.category === 'hybrid') {
    const isDeck = plat.id.includes('deck');
    const bodyHi = isDeck ? '#334155' : '#e2e8f0';
    const bodyMid = isDeck ? '#1e293b' : '#94a3b8';
    const bodySh = isDeck ? '#0f172a' : '#64748b';

    ctx.fillStyle = O;
    ctx.fillRect(14, 8, 30, 44);
    ctx.fillStyle = bodyMid;
    ctx.fillRect(15, 9, 25, 42);
    ctx.fillStyle = bodyHi;
    ctx.fillRect(16, 10, 22, 3);
    ctx.fillRect(16, 10, 3, 39);
    ctx.fillStyle = bodySh;
    ctx.fillRect(40, 10, 3, 41);

    ctx.fillStyle = '#475569';
    ctx.fillRect(19, 14, 18, 15);
    const scrBg = plat.id === 'game_boy' ? '#8bac0f' : plat.id.includes('switch') ? '#1d4ed8' : '#0ea5e9';
    const scrDark = plat.id === 'game_boy' ? '#306230' : '#0f172a';
    ctx.fillStyle = scrBg;
    ctx.fillRect(21, 16, 14, 11);
    ctx.fillStyle = scrDark;
    ctx.fillRect(24, 19, 8, 5);
    ctx.fillStyle = '#ef4444';
    ctx.fillRect(17, 19, 1, 2);

    ctx.fillStyle = '#1e293b';
    ctx.fillRect(20, 34, 7, 3);
    ctx.fillRect(22, 32, 3, 7);

    ctx.fillStyle = '#dc2626';
    ctx.fillRect(32, 33, 3, 3);
    ctx.fillRect(35, 36, 3, 3);

    const carts = [['#facc15', '#ca8a04'], ['#38bdf8', '#0284c7']];
    carts.forEach(([cHi, cSh], idx) => {
      const cx = 6 + idx * 4;
      const cy = 36 + idx * 6;
      ctx.fillStyle = O;
      ctx.fillRect(cx, cy, 14, 13);
      ctx.fillStyle = cHi;
      ctx.fillRect(cx + 1, cy + 1, 10, 10);
      ctx.fillStyle = cSh;
      ctx.fillRect(cx + 11, cy + 1, 2, 11);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(cx + 3, cy + 3, 6, 4);
    });
  } else if (plat.is_vr || plat.category === 'vr') {
    const visorCol = plat.id === 'virtual_boy' ? '#ef4444' : '#22d3ee';
    const shellCol = plat.id === 'apple_vision_pro' ? '#e2e8f0' : '#334155';

    ctx.fillStyle = O;
    ctx.fillRect(10, 22, 44, 16);
    ctx.fillStyle = '#475569';
    ctx.fillRect(11, 23, 8, 14);
    ctx.fillRect(45, 23, 8, 14);

    ctx.fillStyle = shellCol;
    ctx.fillRect(17, 19, 30, 22);
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(18, 20, 28, 2);

    ctx.fillStyle = '#090d16';
    ctx.fillRect(20, 24, 24, 12);
    ctx.fillStyle = visorCol;
    ctx.fillRect(22, 26, 20, 8);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(24, 27, 4, 2);
    ctx.fillRect(35, 27, 4, 2);
  } else if (plat.category === 'pc') {
    ctx.fillStyle = O;
    ctx.fillRect(12, 13, 30, 24);
    ctx.fillStyle = '#cbd5e1';
    ctx.fillRect(13, 14, 28, 20);
    ctx.fillStyle = '#1e3a8a';
    ctx.fillRect(15, 16, 24, 15);
    ctx.fillStyle = '#4ade80';
    ctx.fillRect(17, 18, 10, 2);
    ctx.fillRect(17, 22, 16, 2);

    ctx.fillStyle = '#64748b';
    ctx.fillRect(23, 37, 8, 4);
    ctx.fillRect(18, 41, 18, 3);
    ctx.fillStyle = '#94a3b8';
    ctx.fillRect(11, 45, 24, 4);

    ctx.fillStyle = O;
    ctx.fillRect(45, 17, 12, 28);
    ctx.fillStyle = '#e2e8f0';
    ctx.fillRect(46, 18, 10, 26);
    ctx.fillStyle = '#22c55e';
    ctx.fillRect(48, 21, 3, 2);
    ctx.fillStyle = '#334155';
    ctx.fillRect(48, 26, 6, 2);
  } else {
    const id = plat.id;
    const isBlack = id.includes('ps2') || id.includes('ps3') || id.includes('ps5') || id.includes('xbox');
    const isGray = id.includes('nes') || id.includes('snes') || id.includes('ps1') || id.includes('n64');
    const topCol = isBlack ? '#334155' : isGray ? '#cbd5e1' : '#92400e';
    const sideCol = isBlack ? '#0f172a' : isGray ? '#64748b' : '#451a03';
    const accent = id.includes('ps') ? '#3b82f6' : id.includes('xbox') ? '#22c55e' : '#ef4444';

    ctx.fillStyle = O;
    ctx.fillRect(14, 24, 38, 24);
    ctx.fillStyle = topCol;
    ctx.fillRect(15, 25, 36, 11);
    ctx.fillStyle = sideCol;
    ctx.fillRect(15, 36, 36, 11);
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(16, 26, 34, 2);

    ctx.fillStyle = '#1e293b';
    ctx.fillRect(19, 39, 16, 4);
    ctx.fillStyle = accent;
    ctx.fillRect(43, 39, 4, 3);

    ctx.fillStyle = O;
    ctx.fillRect(7, 13, 18, 22);
    ctx.fillStyle = '#94a3b8';
    ctx.fillRect(8, 14, 14, 19);
    ctx.fillStyle = '#475569';
    ctx.fillRect(22, 14, 2, 20);
    ctx.fillStyle = accent;
    ctx.fillRect(10, 17, 10, 8);
    ctx.fillStyle = '#fef08a';
    ctx.fillRect(12, 19, 6, 3);
  }

  ctx.strokeStyle = '#3b4973';
  ctx.lineWidth = 1;
  ctx.strokeRect(0.5, 0.5, W - 1, H - 1);

  const url = c.toDataURL();
  platformArtCache.set(key, url);
  return url;
}

function renderTraitsHtml(traits = []) {
  if (!traits.length) return '<span class="tag">Không có kỹ năng đặc biệt</span>';
  return traits.map(id => {
    const tr = DATA_PACK.traitsMap?.get(id);
    if (!tr) return `<span class="tag">${id}</span>`;
    return `<div style="margin-top:4px;"><span class="tag" style="border-color:var(--gold);color:var(--gold);">★ ${tr.name}</span> <small style="color:var(--muted)">${tr.desc}</small></div>`;
  }).join('');
}

// ================= DOM & MODAL HELPERS (TỰ DỪNG / CHẠY TIẾP THỜI GIAN) =================
const $ = (id) => document.getElementById(id);
const modalOverlay = $('modal-overlay');
const modalTitle = $('modal-title');
const modalBody = $('modal-body');

let activePitchToken = 0;
let modalDepth = 0;
let speedBeforeModal = null;

function pauseForModal(lockClose = false) {
  const st = store.getState();
  if (modalDepth === 0) {
    speedBeforeModal = st.meta.speed;
    st.meta.speed = 0;
  }
  modalDepth++;
  st.meta.pausedByModal = true;
  $('btn-close-modal').style.display = lockClose ? 'none' : 'inline-block';
  modalOverlay.classList.remove('hidden');
  renderHUD();
}

function openModal(title, html, lockClose = false) {
  modalTitle.textContent = title;
  modalBody.innerHTML = html;
  pauseForModal(lockClose);
}

function closeModal(forceAll = false) {
  activePitchToken++;
  if (forceAll) {
    modalDepth = 0;
  } else {
    modalDepth = Math.max(0, modalDepth - 1);
  }

  const st = store.getState();
  if (modalDepth === 0) {
    modalOverlay.classList.add('hidden');
    st.meta.pausedByModal = false;
    if (speedBeforeModal !== null && speedBeforeModal > 0 && !st.meta.gameOver) {
      st.meta.speed = speedBeforeModal;
    }
    speedBeforeModal = null;
  }
  renderHUD();
}

$('btn-close-modal').addEventListener('click', () => {
  sfx.playClickUI();
  closeModal(false);
});

// ================= ĐẶT & ĐỔI TÊN CÔNG TY =================
function openCompanyNameModal(mode = 'init') {
  const isInit = mode === 'init';
  const isRestart = mode === 'restart';
  const st = store.getState();
  const currentName = st.studio.name || 'PixelForge Studio';
  const suggestions = ['PixelForge Studio', 'An Sương Interactive', 'Nam Việt Digital', 'Starlight Games'];

  const introText = isRestart
    ? 'Bắt đầu hành trình mới từ năm <b>1977</b>! Hãy đặt tên cho studio game của bạn.'
    : isInit
      ? 'Trước khi bước vào thế giới phát triển game từ năm <b>1977</b>, hãy đặt tên cho <b>Công ty / Studio</b> của bạn.'
      : 'Nhập tên mới cho <b>Công ty / Studio</b> của bạn (tên mới sẽ cập nhật trên HUD, biển hiệu văn phòng, danh sách game và lễ trao giải GOTY).';

  const buttonText = isInit || isRestart ? '🚀 Xác nhận & Bắt đầu (1x)' : '💾 Lưu tên công ty';

  openModal(
    isRestart ? '🏢 Thành lập Công ty Game Mới' : isInit ? '🏢 Chào mừng — Đặt Tên Công ty Làm Game' : '✏️ Đổi Tên Công ty Làm Game',
    `
      <div class="alert-box info">${introText}</div>
      <div class="form-group" style="margin-top:10px;">
        <label>Tên Công ty / Studio</label>
        <input id="inp-company-name" type="text" maxlength="40" value="${currentName.replace(/"/g, '&quot;')}" placeholder="Ví dụ: PixelForge Studio..." />
      </div>
      <div style="margin-top:8px;display:flex;flex-wrap:wrap;gap:6px;align-items:center;">
        <small style="color:var(--muted)">Gợi ý nhanh:</small>
        ${suggestions.map(s => `<button type="button" class="px-btn btn-suggest-name" data-name="${s}" style="padding:3px 8px;font-size:11px;">${s}</button>`).join('')}
      </div>
      <div style="margin-top:16px;display:flex;justify-content:flex-end;gap:8px;">
        ${!isInit && !isRestart ? `<button type="button" class="px-btn" id="btn-cancel-rename">Hủy</button>` : ''}
        <button class="px-btn primary" id="btn-confirm-company-name">${buttonText}</button>
      </div>
    `,
    isInit || isRestart
  );

  const inputEl = $('inp-company-name');
  inputEl?.focus();
  inputEl?.select();

  modalBody.querySelectorAll('.btn-suggest-name').forEach(btn => {
    btn.addEventListener('click', () => {
      sfx.playClickUI();
      if (inputEl) {
        inputEl.value = btn.dataset.name;
        inputEl.focus();
      }
    });
  });

  $('btn-cancel-rename')?.addEventListener('click', () => {
    sfx.playClickUI();
    closeModal(true);
  });

  const submitName = () => {
    const raw = (inputEl?.value || '').trim();
    const finalName = raw || currentName || 'PixelForge Studio';
    const curState = store.getState();
    const oldName = curState.studio.name;

    curState.studio.name = finalName;
    curState.meta.needsCompanyName = false;
    sfx.playCash();

    if (isInit || isRestart) {
      curState.news = `Chào mừng ${finalName} bước vào ngành game năm ${curState.clock.year}! Chúc studio phát triển rực rỡ.`;
      speedBeforeModal = 1;
      closeModal(true);
      bus.emit('TOAST', { text: `Đã thành lập công ty: ${finalName}!`, kind: 'good' });
    } else {
      if (oldName !== finalName) {
        curState.news = `Studio đổi tên từ "${oldName}" thành "${finalName}".`;
        bus.emit('TOAST', { text: `Đã đổi tên công ty thành ${finalName}!`, kind: 'good' });
      }
      closeModal(true);
    }
  };

  $('btn-confirm-company-name')?.addEventListener('click', submitName);
  inputEl?.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      submitName();
    }
  });
}

// ================= ĐẤU NỐI SỰ KIỆN, NOTE & ÂM THANH =================
bus.on('POINTS_GENERATED', () => sfx.playPointTick());

bus.on('IDEA_BUBBLE_CLICKED', (b) => {
  sfx.playBubbleClick(b.kind);
  project.handleBubbleClicked(b);
  renderHUD();
});

bus.on('IDEA_BUBBLE_EXPIRED', (b) => {
  if (b.kind === 'red_crisis') sfx.playCrisisFail();
  project.handleBubbleExpired(b);
  renderHUD();
});

bus.on('TOAST', ({ text, kind }) => {
  if (text.startsWith('Hoàn thành gia công')) sfx.playCash();
  const el = document.createElement('div');
  el.className = `toast ${kind || ''}`;
  el.textContent = text;
  $('toast-container').appendChild(el);
  setTimeout(() => el.remove(), 4500);
});

// ================= NÚT NOTE (ẤN VÀO MỚI HIỆN MODAL) =================
function ensureNoteButton() {
  if ($('btn-studio-note')) return $('btn-studio-note');
  const host = $('btn-history')?.parentElement || $('active-project-panel')?.parentElement || document.body;
  const btn = document.createElement('button');
  btn.type = 'button';
  btn.id = 'btn-studio-note';
  btn.className = 'px-btn accent';
  btn.style.cssText = 'margin-top:8px;width:100%;';
  btn.textContent = '📝 Note (0)';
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
  btn.textContent = `📝 Note (${count})`;
}

function showNotesModal() {
  const logs = store.getState().logs || [];
  const html = logs.length
    ? logs.map(item => {
        const badgeColor = item.kind === 'warn' ? 'var(--red)' : item.kind === 'good' ? 'var(--green)' : 'var(--blue)';
        return `<div class="card" style="margin-bottom:8px;padding:8px 12px;">
          <small style="color:var(--muted)">${item.time}</small> • <b style="color:${badgeColor}">${item.kind === 'warn' ? 'CẢNH BÁO / BỎ LỠ' : item.kind === 'good' ? 'TÍCH CỰC' : 'THAY ĐỔI'}</b>
          <div style="margin-top:3px;">${item.text}</div>
        </div>`;
      }).join('')
    : '<p style="color:var(--muted)">Chưa có ghi nhận thay đổi hay bong bóng nào.</p>';

  openModal('Sổ Ghi Chú Thay Đổi & Sự Kiện Bong Bóng', `
    <div style="margin-bottom:10px;display:flex;justify-content:flex-end;">
      <button class="px-btn danger" id="btn-clear-notes">Xóa Note</button>
    </div>
    ${html}
  `);

  $('btn-clear-notes').addEventListener('click', () => {
    sfx.playClickUI();
    store.getState().logs = [];
    updateNoteButton();
    closeModal(true);
    showNotesModal();
  });
}

bus.on('LOG_UPDATED', updateNoteButton);

// ================= NÚT ĐỔI TÊN TRÊN HUD & CẬP NHẬT HUD =================
function ensureRenameCompanyButton() {
  if ($('btn-rename-company')) return $('btn-rename-company');
  const eraEl = $('hud-era');
  if (!eraEl || !eraEl.parentElement) return null;

  const btn = document.createElement('button');
  btn.type = 'button';
  btn.id = 'btn-rename-company';
  btn.className = 'px-btn';
  btn.style.cssText = 'padding:2px 7px;font-size:11px;margin-left:6px;vertical-align:middle;';
  btn.title = 'Đổi tên công ty làm game';
  btn.textContent = '✏️ Đổi tên';
  btn.addEventListener('click', () => {
    sfx.playClickUI();
    openCompanyNameModal('rename');
  });

  eraEl.insertAdjacentElement('afterend', btn);
  return btn;
}

function renderHUD() {
  const st = store.getState();
  const era = DATA_PACK.erasConfig.eras[st.clock.eraIndex];
  const office = DATA_PACK.officeLevels[st.studio.officeLevel - 1];

  $('hud-era').textContent = `${st.studio.name} • ${era.name}`;
  ensureRenameCompanyButton();
  $('hud-date').textContent = `Tháng ${st.clock.month} / Tuần ${st.clock.week} — Năm ${st.clock.year}`;

  const cashEl = $('hud-cash');
  cashEl.textContent = formatMoney(st.finance.cash);
  cashEl.classList.toggle('negative', st.finance.cash < 0);

  $('hud-staff-count').textContent = `Nhân sự: ${st.staff.length}/${office.maxStaff}`;
  $('hud-fans').textContent = `Fan: ${st.studio.fans.toLocaleString()}`;
  $('hud-rep').textContent = `Uy tín: ${st.studio.reputation}`;
  $('hud-trophies').textContent = `GOTY: ${st.studio.gotyTrophies}`;
  $('news-ticker').textContent = st.news;

  const curSpeed = st.meta.speed;
  [0, 1, 2, 4].forEach(s => {
    const btn = $(`btn-speed-${s}`);
    if (!btn) return;
    btn.classList.toggle('active', s === curSpeed);
    if (s === 0) btn.textContent = curSpeed === 0 ? '⏸ Đang dừng (0x)' : '⏸ Dừng (0x)';
    if (s === 1) btn.textContent = curSpeed === 0 ? '▶ Bắt Đầu (1x)' : '1x';
  });

  const pPanel = $('active-project-panel');
  if (st.activeProject) {
    const p = st.activeProject;
    const pct = Math.min(100, Math.round((p.weeksElapsed / p.totalWeeks) * 100));
    const platNames = p.platformIds.map(id => DATA_PACK.platformsMap.get(id).name).join(', ');
    const netLabel = DATA_PACK.networkModesMap?.get(p.networkMode || 'offline')?.name || 'Ngoại tuyến (Offline)';
    pPanel.classList.remove('hidden');
    pPanel.innerHTML = `
      <strong style="color:var(--gold);font-size:14px;">${p.title}</strong>
      <span class="tag">${getScaleLabel(p.scale)}</span>
      <span class="tag">${netLabel}</span>
      ${p.isPolishMode ? '<span class="polish-badge">DỌN LỖI</span>' : ''}<br/>
      <small style="color:var(--muted)">Hệ máy: ${platNames}</small>
      <div class="progress-bar"><div class="progress-fill" style="width:${pct}%"></div></div>
      <div>Tiến độ: <b>${pct}%</b> (${p.weeksElapsed}/${p.totalWeeks} tuần) | Thu hút (Hype): <b>${Math.round(p.hype)}</b></div>
      <div class="pillar-grid">
        <span style="color:var(--blue)">Lập trình: ${p.points.code}</span>
        <span style="color:var(--pink)">Đồ họa: ${p.points.art}</span>
        <span style="color:var(--gold)">Thiết kế: ${p.points.design}</span>
        <span style="color:var(--purple)">Âm thanh: ${p.points.audio}</span>
      </div>
      <div style="margin-top:5px;font-weight:600;color:${p.bugs > 15 ? 'var(--red)' : 'var(--green)'}">Lỗi tồn đọng: ${p.bugs}</div>
    `;
  } else {
    pPanel.classList.add('hidden');
  }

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
    btnMute.textContent = isMuted ? '🔇 Tắt' : '🔊 Âm thanh';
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
    const nextState = createInitialState('normal', DATA_PACK);
    nextState.meta.speed = 0;
    nextState.meta.needsCompanyName = true;
    store.reset(nextState);
    market.recalculateShares();
    sim.refreshCandidates();
    sim.refreshContracts();
    renderHUD();
    openCompanyNameModal('restart');
  }
});

// ================= CÁC MÀN HÌNH QUẢN LÝ (MODALS) =================

function showCreateProjectModal() {
  const st = store.getState();
  if (st.activeProject) {
    bus.emit('TOAST', { text: 'Đang có dự án chưa hoàn thành!', kind: 'warn' });
    return;
  }
  const year = st.clock.year;
  const era = DATA_PACK.erasConfig.eras[st.clock.eraIndex];
  const ownedPlats = st.studio.ownedDevKits.map(id => DATA_PACK.platformsMap.get(id));

  const calcDevCost = (scale, pids, mechName, netId, isPort = false, primaryPlat = null) => {
    const rule = HEADCOUNT_RULES[scale] || HEADCOUNT_RULES.indie;
    const baseCost = rule.baseDevCost ?? 1500;
    const mechObj = DATA_PACK.mechanicsMap?.get(mechName) || { costMult: 1.0 };
    const netObj = DATA_PACK.networkModesMap?.get(netId) || { costMult: 1.0 };
    const portMult = isPort ? (primaryPlat?.is_vr ? 0.55 : 0.35) : 1.0;
    const crossGenMult = 1 + Math.max(0, pids.length - 1) * 0.25;
    return Math.round(baseCost * era.I_era * portMult * crossGenMult * (mechObj.costMult || 1.0) * (netObj.costMult || 1.0));
  };

  const mechOptionsHtml = DATA_PACK.combosConfig.mechanics.map(m => {
    const lockedYear = year < m.unlock_year;
    const lockHint = lockedYear ? ` (🔒 Từ năm ${m.unlock_year})` : (m.min_scale !== 'indie' ? ` [Cần ${getScaleLabel(m.min_scale)}]` : '');
    return `<option value="${m.name}" ${lockedYear ? 'disabled' : ''}>${m.name}${lockHint}</option>`;
  }).join('');

  const netOptionsHtml = DATA_PACK.networkModes.map(n => {
    const locked = year < n.unlock_year;
    const lockHint = locked ? ` (🔒 Từ năm ${n.unlock_year})` : '';
    return `<option value="${n.id}" ${locked ? 'disabled' : ''}>${n.name}${lockHint}</option>`;
  }).join('');

  const html = `
    <div class="form-row">
      <div class="form-group">
        <label>Tên Game (tự đặt)</label>
        <input id="inp-title" type="text" value="Huyền Thoại Pixel ${st.releasedGames.length + 1}" />
      </div>
      <div class="form-group">
        <label>Quy mô dự án</label>
        <select id="inp-scale">
          ${era.unlocked_scales.map(s => `<option value="${s}">${getScaleLabel(s)}</option>`).join('')}
        </select>
      </div>
      <div class="form-group">
        <label>Chế độ Kết nối (Ngoại tuyến / Mạng LAN / Trực tuyến / Lai)</label>
        <select id="inp-network">${netOptionsHtml}</select>
      </div>
    </div>
    <div class="form-row">
      <div class="form-group">
        <label>Chủ đề (32 lựa chọn)</label>
        <select id="inp-theme">${DATA_PACK.combosConfig.themes.map(t => `<option>${t}</option>`).join('')}</select>
      </div>
      <div class="form-group">
        <label>Thể loại (16 lựa chọn)</label>
        <select id="inp-genre">${DATA_PACK.combosConfig.genres.map(g => `<option value="${g.id}">${g.name}</option>`).join('')}</select>
      </div>
      <div class="form-group">
        <label>Cơ chế Gameplay (Mở dần theo năm & quy mô)</label>
        <select id="inp-mech">${mechOptionsHtml}</select>
      </div>
    </div>
    <div class="form-group">
      <label>Chọn Hệ máy đã mua Dev Kit (Có thể chọn nhiều để phát hành đa hệ — mỗi máy thêm +25% phí sản xuất)</label>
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
      <h4>Hoặc Chuyển hệ (Port) game cũ sang Hệ máy mới đã mua:</h4>
      <div class="form-row" style="margin-top:6px;">
        <select id="port-game-sel">${st.releasedGames.slice(0, 8).map(g => `<option value="${g.id}">${g.title} (${g.reviews.meta}/10)</option>`).join('')}</select>
        <select id="port-plat-sel">${ownedPlats.map(p => `<option value="${p.id}">${p.name}</option>`).join('')}</select>
        <button class="px-btn accent" id="btn-start-port">🔄 Bắt đầu Chuyển hệ</button>
      </div>
      <div id="port-cost-preview" style="margin-top:6px;font-size:12px;color:var(--muted);"></div>
    ` : ''}
  `;

  openModal('Khởi tạo Dự án Game / Chuyển Hệ Đa Nền Tảng', html);

  const runValidation = () => {
    const scale = $('inp-scale').value;
    const mechName = $('inp-mech').value;
    const netId = $('inp-network').value;
    const pids = [...modalBody.querySelectorAll('#plat-checkboxes input:checked')].map(i => i.value);
    const devCost = calcDevCost(scale, pids, mechName, netId, false, null);
    const enoughCash = st.finance.cash >= devCost;
    const netObj = DATA_PACK.networkModesMap?.get(netId);

    $('cost-preview-box').className = enoughCash ? 'alert-box info' : 'alert-box';
    $('cost-preview-box').innerHTML = `
      💰 <b>Chi phí Sản xuất Dự án:</b> <span style="color:${enoughCash ? 'var(--gold)' : 'var(--red)'};font-weight:700;">${formatMoney(devCost)}</span>
      • Chế độ: <b>${netObj?.name || 'Ngoại tuyến (Offline)'}</b>
      (Kỷ nguyên <b>${era.I_era.toFixed(1)}x</b>${pids.length > 1 ? ` • Đa hệ <b>${pids.length}</b> máy` : ''})
      • Quỹ: <b>${formatMoney(st.finance.cash)}</b>
      ${!enoughCash ? `<br/>⚠ Thiếu <b>${formatMoney(devCost - st.finance.cash)}</b> để khởi tạo dự án này!` : ''}
    `;

    const res = project.validateProjectStart(scale, pids, mechName, netId);
    $('validation-area').innerHTML = res.ok
      ? `<div class="alert-box info">✅ Đủ điều kiện kỹ thuật, cơ chế & hệ máy để khởi tạo!</div>`
      : `<div class="alert-box">⛔ CHƯA ĐỦ ĐIỀU KIỆN:<br/>${res.errors.map(e => `• ${e}`).join('<br/>')}</div>`;

    $('btn-launch-proj').disabled = !res.ok || !enoughCash;
  };

  $('inp-scale').addEventListener('change', runValidation);
  $('inp-mech').addEventListener('change', runValidation);
  $('inp-network').addEventListener('change', runValidation);
  modalBody.querySelectorAll('#plat-checkboxes input').forEach(i => i.addEventListener('change', runValidation));
  runValidation();

  $('btn-launch-proj').addEventListener('click', () => {
    sfx.playClickUI();
    const pids = [...modalBody.querySelectorAll('#plat-checkboxes input:checked')].map(i => i.value);
    const started = project.startProject({
      title: $('inp-title').value,
      scale: $('inp-scale').value,
      theme: $('inp-theme').value,
      genre: $('inp-genre').value,
      mechanic: $('inp-mech').value,
      networkMode: $('inp-network').value,
      platformIds: pids
    });
    if (started !== false) closeModal(true);
  });

  const btnPort = $('btn-start-port');
  if (btnPort) {
    const portGameSel = $('port-game-sel');
    const portPlatSel = $('port-plat-sel');
    const portCostEl = $('port-cost-preview');

    const updatePortCost = () => {
      const oldGame = st.releasedGames.find(g => g.id === portGameSel.value);
      const targetPlat = DATA_PACK.platformsMap.get(portPlatSel.value);
      if (!oldGame || !targetPlat) return;
      const pCost = calcDevCost(oldGame.scale, [targetPlat.id], oldGame.mechanic, oldGame.networkMode || 'offline', true, targetPlat);
      portCostEl.innerHTML = `Phí sản xuất bản Chuyển hệ sang <b>${targetPlat.name}</b>: <b>${formatMoney(pCost)}</b> (Quỹ hiện tại: <b>${formatMoney(st.finance.cash)}</b>)`;
    };

    portGameSel.addEventListener('change', updatePortCost);
    portPlatSel.addEventListener('change', updatePortCost);
    updatePortCost();

    btnPort.addEventListener('click', () => {
      sfx.playClickUI();
      const oldGame = st.releasedGames.find(g => g.id === portGameSel.value);
      const targetPid = portPlatSel.value;
      const check = project.validateProjectStart(oldGame.scale, [targetPid], oldGame.mechanic, oldGame.networkMode || 'offline');
      if (!check.ok) {
        $('validation-area').innerHTML = `<div class="alert-box">⛔ KHÔNG THỂ CHUYỂN HỆ:<br/>${check.errors.join('<br/>')}</div>`;
        return;
      }
      const started = project.startProject({
        title: `${oldGame.title} (${DATA_PACK.platformsMap.get(targetPid).name})`,
        scale: oldGame.scale,
        theme: oldGame.theme,
        genre: oldGame.genre,
        mechanic: oldGame.mechanic,
        networkMode: oldGame.networkMode || 'offline',
        platformIds: [targetPid],
        isPortFrom: oldGame
      });
      if (started !== false) closeModal(true);
    });
  }
}

function getPlatformsByTech(techId) {
  return DATA_PACK.platforms
    .filter(p => p.req_code_tech === techId || p.req_gfx_tech === techId || p.req_vr_tech === techId)
    .map(p => p.name);
}

function getTrainableTechsForStaff(staff, currentYear) {
  const allowedBranches =
    staff.department === 'engineering' ? ['code', 'vr_xr'] :
    staff.department === 'art' ? ['graphics'] :
    ['code', 'graphics'];

  return DATA_PACK.techTree.filter(t =>
    allowedBranches.includes(t.branch) &&
    currentYear >= t.unlock_year - 2 &&
    !staff.certifiedTechs.includes(t.id)
  );
}

function getTrainableTraitsForStaff(staff) {
  const cur = staff.traits || [];
  const maxTraits = staff.isLegendary ? 3 : 2;
  if (cur.length >= maxTraits) return [];
  return DATA_PACK.traitsConfig.filter(tr =>
    tr.departments.includes(staff.department) && !cur.includes(tr.id)
  );
}

function showStaffModal(activeTab = 'team') {
  const st = store.getState();
  const era = reviewSales.getCurrentEra();
  const office = DATA_PACK.officeLevels[st.studio.officeLevel - 1];
  const nextOffice = DATA_PACK.officeLevels[st.studio.officeLevel];

  let content = `
    <div class="tabs">
      <button class="px-btn ${activeTab === 'team' ? 'active' : ''}" id="tab-team">Đội ngũ (${st.staff.length}/${office.maxStaff})</button>
      <button class="px-btn ${activeTab === 'hire' ? 'active' : ''}" id="tab-hire">Tuyển dụng (${st.candidates.length})</button>
      ${nextOffice ? `<button class="px-btn accent" id="btn-up-office">⬆ Nâng cấp ${nextOffice.name} (${formatMoney(nextOffice.upgradeCost)})</button>` : ''}
    </div>
  `;

  if (activeTab === 'team') {
    content += `<div class="card-grid">` + st.staff.map(s => {
      const salary = sim.getStaffSalary(s);
      const portrait = canvas.sprites.getPortraitDataURL(s, s.stamina < 30 ? 'tired' : 'idle', false);
      const availTechs = getTrainableTechsForStaff(s, st.clock.year);
      const availTraits = getTrainableTraitsForStaff(s);
      const certNames = s.certifiedTechs.map(id => DATA_PACK.techMap.get(id)?.name || id);
      const fastMult = (s.traits || []).includes('fast_learner') ? 0.70 : 1.0;

      const trainingLabel = s.training
        ? (s.training.type === 'tech'
            ? DATA_PACK.techMap.get(s.training.techId)?.name
            : s.training.type === 'trait'
              ? `★ ${DATA_PACK.traitsMap.get(s.training.traitId)?.name}`
              : s.training.type === 'workshop'
                ? 'Luyện kỹ năng +5'
                : s.training.type === 'masterclass'
                  ? 'Khóa nâng trần +12'
                  : s.training.type)
        : '';

      return `
        <div class="card">
          <div class="staff-card-top">
            <img class="pixel-portrait" src="${portrait}" alt="${s.name}" />
            <div style="flex:1;">
              <h4 style="margin:0;">${s.name}</h4>
              <span class="tag">${getDeptLabel(s.department)} • Hạng ${s.rank}</span>
              <div>Lương: <b>${formatMoney(salary)}/th</b> | Trần chỉ số: <b>${s.cap}</b></div>
            </div>
          </div>
          <div style="margin:4px 0 6px;">${renderTraitsHtml(s.traits)}</div>
          <div>Chỉ số: ${formatStaffStatsVi(s.stats)}</div>
          <div>Thể lực: <b>${s.stamina}%</b> • Hài lòng: <b>${s.morale}%</b></div>
          <div style="margin:5px 0;">Chứng chỉ hiện có: ${certNames.length ? certNames.map(n => `<span class="tag ok">${n}</span>`).join('') : '<span class="tag">Chưa có</span>'}</div>
          ${s.training
            ? `<div class="alert-box info">🎓 Đang đào tạo <b>${trainingLabel}</b> (Còn ${s.training.weeksLeft} tuần)</div>`
            : `
              <div class="train-box">
                <div class="train-box-title">🎓 Học Chứng chỉ Hệ máy Mới</div>
                ${availTechs.length ? `
                  <select class="sel-tech" data-id="${s.id}" style="width:100%;margin-bottom:6px;background:#0b0f1e;color:#fff;border:1px solid var(--border-light);padding:5px;border-radius:3px;">
                    ${availTechs.map(t => {
                      const fee = Math.round(t.base_cost * era.I_era * t.difficulty_mult);
                      const wks = Math.max(1, Math.round(t.weeks * fastMult));
                      const plats = getPlatformsByTech(t.id).slice(0, 3).join(', ');
                      return `<option value="${t.id}">${t.name} — ${formatMoney(fee)} (${wks} tuần) [${plats}]</option>`;
                    }).join('')}
                  </select>
                  <button class="px-btn primary btn-learn-tech" data-id="${s.id}" style="width:100%;">Cho đi học chứng chỉ này</button>
                ` : `<div style="color:var(--muted);font-size:12px;">Đã học đủ chứng chỉ khả dụng cho năm ${st.clock.year}.</div>`}
              </div>

              <div class="train-box" style="margin-top:8px;">
                <div class="train-box-title">★ Học Kỹ năng Đặc biệt (${(s.traits || []).length}/${s.isLegendary ? 3 : 2})</div>
                ${availTraits.length ? `
                  <select class="sel-trait" data-id="${s.id}" style="width:100%;margin-bottom:6px;background:#0b0f1e;color:#fff;border:1px solid var(--border-light);padding:5px;border-radius:3px;">
                    ${availTraits.map(tr => {
                      const fee = Math.round(tr.trainCost * era.I_era);
                      const wks = Math.max(2, Math.round(tr.trainWeeks * fastMult));
                      return `<option value="${tr.id}">★ ${tr.name} — ${formatMoney(fee)} (${wks} tuần)</option>`;
                    }).join('')}
                  </select>
                  <button class="px-btn accent btn-learn-trait" data-id="${s.id}" style="width:100%;">Đào tạo kỹ năng đặc biệt</button>
                ` : `<div style="color:var(--muted);font-size:12px;">Đã đạt giới hạn kỹ năng đặc biệt.</div>`}
              </div>

              <div style="margin-top:8px;display:flex;flex-direction:column;gap:5px;">
                <button class="px-btn btn-workshop" data-id="${s.id}">Luyện kỹ năng +5 (${formatMoney(1200 * era.I_era)} • ${Math.max(1, Math.round(2 * fastMult))} tuần)</button>
                <button class="px-btn btn-master" data-id="${s.id}">Khóa chuyên sâu +12 Trần chỉ số (${formatMoney(22000 * era.I_era)} • ${Math.max(3, Math.round(8 * fastMult))} tuần)</button>
                ${st.staff.length > 1
                  ? `<button class="px-btn danger btn-fire" data-id="${s.id}" data-name="${s.name}" style="margin-top:2px;">🚪 Sa thải nhân viên</button>`
                  : ''}
              </div>
            `}
        </div>
      `;
    }).join('') + `</div>`;
  } else {
    content += `<div class="card-grid">` + st.candidates.map(c => {
      const portrait = canvas.sprites.getPortraitDataURL(c, 'idle', false);
      const readyCerts = c.certifiedTechs.map(id => DATA_PACK.techMap.get(id)?.name || id);
      return `
        <div class="card">
          <div class="staff-card-top">
            <img class="pixel-portrait" src="${portrait}" alt="${c.name}" />
            <div>
              <h4 style="margin:0;">${c.name}</h4>
              <span class="tag">${getDeptLabel(c.department)} • Hạng ${c.rank}</span>
              <div>Phí ký HĐ: <b>${formatMoney(c.signingBonus)}</b></div>
            </div>
          </div>
          <div style="margin:4px 0 6px;">${renderTraitsHtml(c.traits)}</div>
          <div>${formatStaffStatsVi(c.stats)}</div>
          <div style="margin:5px 0;">Chứng chỉ có sẵn: ${readyCerts.length ? readyCerts.map(n => `<span class="tag ok">${n}</span>`).join('') : '<span class="tag">Chưa có</span>'}</div>
          <button class="px-btn primary btn-hire" data-id="${c.id}" style="width:100%;margin-top:6px;">Tuyển nhân viên</button>
        </div>
      `;
    }).join('') + `</div>`;
  }

  openModal('Quản trị Nhân sự, Đào tạo Chứng chỉ & Tuyển dụng', content);

  const rerenderStaff = (tab) => {
    closeModal(true);
    showStaffModal(tab);
  };

  $('tab-team').addEventListener('click', () => { sfx.playClickUI(); rerenderStaff('team'); });
  $('tab-hire').addEventListener('click', () => { sfx.playClickUI(); rerenderStaff('hire'); });

  const upBtn = $('btn-up-office');
  if (upBtn) upBtn.addEventListener('click', () => {
    const r = sim.upgradeOffice();
    if (r.ok) sfx.playCash();
    else bus.emit('TOAST', { text: r.msg, kind: 'warn' });
    rerenderStaff(activeTab);
  });

  modalBody.querySelectorAll('.btn-hire').forEach(btn => btn.addEventListener('click', () => {
    const r = sim.hireCandidate(btn.dataset.id);
    if (r.ok) sfx.playCash();
    else bus.emit('TOAST', { text: r.msg, kind: 'warn' });
    rerenderStaff('hire');
  }));

  modalBody.querySelectorAll('.btn-workshop').forEach(btn => btn.addEventListener('click', () => {
    const r = sim.startTraining(btn.dataset.id, 'workshop');
    if (r.ok) sfx.playClickUI();
    else bus.emit('TOAST', { text: r.msg, kind: 'warn' });
    rerenderStaff('team');
  }));

  modalBody.querySelectorAll('.btn-master').forEach(btn => btn.addEventListener('click', () => {
    const r = sim.startTraining(btn.dataset.id, 'masterclass');
    if (r.ok) sfx.playClickUI();
    else bus.emit('TOAST', { text: r.msg, kind: 'warn' });
    rerenderStaff('team');
  }));

  modalBody.querySelectorAll('.btn-learn-tech').forEach(btn => btn.addEventListener('click', () => {
    const sel = modalBody.querySelector(`.sel-tech[data-id="${btn.dataset.id}"]`);
    const r = sim.startTraining(btn.dataset.id, 'tech', sel.value, true);
    if (r.ok) sfx.playCash();
    else bus.emit('TOAST', { text: r.msg, kind: 'warn' });
    rerenderStaff('team');
  }));

  modalBody.querySelectorAll('.btn-learn-trait').forEach(btn => btn.addEventListener('click', () => {
    const sel = modalBody.querySelector(`.sel-trait[data-id="${btn.dataset.id}"]`);
    const r = sim.startTraining(btn.dataset.id, 'trait', sel.value, false);
    if (r.ok) sfx.playCash();
    else bus.emit('TOAST', { text: r.msg, kind: 'warn' });
    rerenderStaff('team');
  }));

  modalBody.querySelectorAll('.btn-fire').forEach(btn => btn.addEventListener('click', () => {
    sfx.playClickUI();
    if (!confirm(`Sa thải ${btn.dataset.name}? (Trợ cấp 50% lương tháng & giảm 5% Hài lòng tập thể)`)) return;
    const r = sim.fireStaff(btn.dataset.id);
    if (!r.ok) bus.emit('TOAST', { text: r.msg, kind: 'warn' });
    rerenderStaff('team');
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
              <b>${p.name}</b> ${p.is_vr ? '<span class="tag vr">VR/XR</span>' : ''}<br/>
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
      <thead><tr><th>Hệ máy</th><th>Thị phần</th><th>Vòng đời</th><th>Yêu cầu Chứng chỉ</th><th>Biên Ròng</th><th>Bộ phát triển (Dev Kit)</th></tr></thead>
      <tbody>${rows}</tbody>
    </table>
  `);

  modalBody.querySelectorAll('.btn-buy-kit').forEach(btn => btn.addEventListener('click', () => {
    const r = sim.buyDevKit(btn.dataset.id);
    if (r.ok) sfx.playCash();
    else bus.emit('TOAST', { text: r.msg, kind: 'warn' });
    closeModal(true);
    showMarketModal();
  }));
}

function showFinanceModal() {
  const st = store.getState();
  const era = reviewSales.getCurrentEra();
  const office = DATA_PACK.officeLevels[st.studio.officeLevel - 1];

  const salaries = st.staff.reduce((s, e) => s + sim.getStaffSalary(e), 0);
  const rent = Math.round(office.baseRent * era.I_era);
  const staffUtility = st.staff.length * 180;
  const utilities = Math.round(((office.baseUtilities ?? 300) + staffUtility) * era.I_era);
  const loanMonthly = st.finance.loans.reduce((sum, l) => sum + (l.monthlyPayment || 0), 0);
  const fixedMonthly = salaries + rent + utilities + loanMonthly;

  openModal('Tài chính, Chi phí Vận hành, Hợp đồng Gia công & Vay vốn', `
    <div class="alert-box info">
      <div style="font-size:14px;margin-bottom:6px;">
        📊 <b>Tổng chi phí cố định hằng tháng (Chốt cuối Tháng):</b>
        <span style="color:var(--gold);font-weight:700;font-size:15px;">${formatMoney(fixedMonthly)}/tháng</span>
        (≈ <b>${formatMoney(Math.round(fixedMonthly / 4))}/tuần</b>)
      </div>
      <div>
        • Lương nhân sự (${st.staff.length} người): <b>${formatMoney(salaries)}</b><br/>
        • Thuê mặt bằng (${office.name}): <b>${formatMoney(rent)}</b><br/>
        • Điện nước, Mạng & Máy chủ/Thiết bị (nền ${formatMoney(Math.round((office.baseUtilities ?? 300) * era.I_era))} + ${st.staff.length} nhân sự × ${formatMoney(Math.round(180 * era.I_era))}): <b style="color:var(--blue);">${formatMoney(utilities)}</b><br/>
        • Trả gốc & lãi vay (${st.finance.loans.length} khoản): <b>${formatMoney(loanMonthly)}</b>
      </div>
    </div>
    <h4>Hợp đồng Gia công (Kiếm tiền mặt nhanh chống kẹt tiền)</h4>
    <div class="card-grid">
      ${st.availableContracts.map(c => `
        <div class="card">
          <h4>${c.title}</h4>
          <div>Yêu cầu: <b>${c.reqPoints}</b> điểm | Hạn: <b>${c.weeksLeft}</b> tuần</div>
          <div>Thù lao: <b style="color:var(--green)">${formatMoney(c.reward)}</b></div>
          <button class="px-btn accent btn-accept-ct" data-id="${c.id}" style="margin-top:8px;width:100%;">Nhận Hợp đồng</button>
        </div>
      `).join('')}
    </div>
    ${st.activeContracts.length ? `<div class="alert-box info" style="margin-top:10px;">Đang làm gia công: <b>${st.activeContracts[0].title}</b> (${st.activeContracts[0].progress}/${st.activeContracts[0].reqPoints} điểm, còn ${st.activeContracts[0].weeksLeft} tuần)</div>` : ''}
    <hr style="margin:14px 0;border-color:var(--border)"/>
    <h4>Vay Ngân hàng</h4>
    <div style="display:flex;gap:10px;margin-top:8px;flex-wrap:wrap;">
      <button class="px-btn primary" id="btn-loan-6">Vay Ngắn hạn (6 tháng — Lãi 2.5%/tháng)</button>
      <button class="px-btn primary" id="btn-loan-18">Vay Đầu tư (18 tháng — Lãi 1.8%/tháng)</button>
    </div>
  `);

  const rerenderFinance = () => {
    closeModal(true);
    showFinanceModal();
  };

  modalBody.querySelectorAll('.btn-accept-ct').forEach(btn => btn.addEventListener('click', () => {
    const r = sim.acceptContract(btn.dataset.id);
    if (r.ok) sfx.playClickUI();
    else bus.emit('TOAST', { text: r.msg, kind: 'warn' });
    rerenderFinance();
  }));
  $('btn-loan-6').addEventListener('click', () => { sim.takeLoan(6); sfx.playCash(); rerenderFinance(); });
  $('btn-loan-18').addEventListener('click', () => { sim.takeLoan(18); sfx.playCash(); rerenderFinance(); });
}

function showHistoryModal() {
  const st = store.getState();
  const gamesHtml = st.releasedGames.length ? `
    <table class="px-table">
      <thead><tr><th>Bìa</th><th>Tên Game</th><th>Năm</th><th>Hệ máy</th><th>Điểm đánh giá</th><th>Lượt mua</th><th>Doanh thu Ròng</th><th>Giải thưởng</th></tr></thead>
      <tbody>
        ${st.releasedGames.map(g => {
          const primaryPlat = DATA_PACK.platformsMap.get(g.platformIds[0]);
          const coverUrl = boxArt.getBoxArtDataURL(g, primaryPlat);
          const netLabel = DATA_PACK.networkModesMap?.get(g.networkMode || 'offline')?.name || 'Ngoại tuyến (Offline)';
          return `
            <tr>
              <td><img class="box-art-img sm" src="${coverUrl}" alt="${g.title}" /></td>
              <td><b>${g.title}</b><br/><small style="color:var(--muted)">${getScaleLabel(g.scale)} • ${netLabel} • ${g.theme}</small></td>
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
        <div style="padding:3px 0;border-bottom:1px solid #263152;">
          <b>${r.category}:</b> <span style="color:${r.playerWon ? 'var(--gold)' : '#e2e8f0'}">${r.winnerTitle}</span> <i>(${r.winnerStudio})</i>
        </div>
      `).join('')}
    </div>
  `).join('') : '<p style="color:var(--muted)">Chưa có kỳ trao giải nào diễn ra.</p>';

  const wikiEntries = Object.entries(st.studio.discoveredCombos);
  const wikiHtml = wikiEntries.length
    ? wikiEntries.map(([k, v]) => `<span class="tag ${v === 'gold' || v === 'cult_classic' ? 'ok' : ''}">${k}: ${v.toUpperCase()}</span>`).join('')
    : '<p style="color:var(--muted)">Phát hành game để mở khóa độ tương thích Combo trong Sổ tay Studio.</p>';

  openModal(`Lịch sử Phát hành của ${st.studio.name}, Bảng Vàng GOTY & Sổ tay Studio`, `
    <h4>Thư viện Game đã phát hành</h4>
    ${gamesHtml}
    <h4 style="margin-top:16px;">Kết quả Giải thưởng hằng năm (5 năm gần nhất)</h4>
    ${gotyHtml}
    <h4 style="margin-top:16px;">Sổ tay Studio (Tổ hợp đã khám phá)</h4>
    <div style="margin-top:6px;">${wikiHtml}</div>
  `);
}

// ================= POPUP SỰ KIỆN TỰ ĐỘNG =================

function bindQuickDevKitButtons() {
  modalBody.querySelectorAll('.btn-quick-devkit').forEach(btn => {
    btn.addEventListener('click', () => {
      const r = sim.buyDevKit(btn.dataset.id);
      if (r.ok) {
        sfx.playCash();
        btn.outerHTML = '<span class="tag ok" style="margin-top:8px;display:inline-block;">✅ Đã mua bộ phát triển thành công</span>';
      } else {
        sfx.playClickUI();
        bus.emit('TOAST', { text: r.msg, kind: 'warn' });
      }
    });
  });
}

function renderNewPlatformCardsHtml(platforms, ownedDevKits) {
  return platforms.map(p => {
    const platObj = DATA_PACK.platformsMap.get(p.id);
    const artUrl = getPlatformArtDataURL(platObj);
    const owned = ownedDevKits.includes(p.id);

    return `
      <div class="card" style="margin-bottom:10px;">
        <div class="plat-cell" style="margin-bottom:8px;">
          <img class="platform-art-img" src="${artUrl}" alt="${p.name}" />
          <div style="flex:1;">
            <h4 style="margin:0;">${p.name} <span class="tag ${p.isVR ? 'vr' : ''}">${getCategoryLabel(p.category, p.isVR)}</span></h4>
            <small style="color:var(--muted)">Thị phần đỉnh tham chiếu: <b>${p.peakShare}%</b> • Biên lợi nhuận ròng: <b>${p.netMargin}%</b></small>
          </div>
        </div>
        <div style="font-size:13px;line-height:1.55;">
          • <b>Phí mua Bộ phát triển (Dev Kit):</b> <b style="color:var(--gold)">${formatMoney(p.devKitCost)}</b> ${owned ? '<span class="tag ok">Đã sở hữu</span>' : ''}<br/>
          • <b>Chứng chỉ Lập trình yêu cầu:</b> <span class="tag">${p.reqCode}</span>${p.reqVr ? ` + <span class="tag vr">${p.reqVr}</span>` : ''}<br/>
          • <b>Chứng chỉ Đồ họa yêu cầu:</b> <span class="tag">${p.reqGfx}</span><br/>
          • <b>Nhân sự tối thiểu theo quy mô:</b> <span style="color:var(--muted)">${p.headcountHint}</span>
        </div>
        ${!owned ? `
          <button class="px-btn primary btn-quick-devkit" data-id="${p.id}" style="margin-top:10px;width:100%;">
            🛒 Mua ngay Bộ phát triển ${p.name} (${formatMoney(p.devKitCost)})
          </button>
        ` : ''}
      </div>
    `;
  }).join('');
}

bus.on('NEW_YEAR_PLATFORMS', ({ year, platforms }) => {
  sfx.playPitchAlert();
  const st = store.getState();

  openModal(`🆕 THÔNG BÁO HỆ MÁY MỚI ĐẦU NĂM ${year}`, `
    <div class="alert-box info">
      Bước sang <b>Năm ${year}</b>, ngành game xuất hiện nền tảng mới! Hãy kiểm tra kỹ <b>chứng chỉ cần đào tạo cho nhân sự</b> và <b>chi phí Bộ phát triển (Dev Kit)</b> trước khi lên kế hoạch làm game.
    </div>
    ${renderNewPlatformCardsHtml(platforms, st.studio.ownedDevKits)}
    <button class="px-btn accent" id="btn-close-new-year" style="width:100%;margin-top:8px;">Đã nắm rõ điều kiện — Tiếp tục năm ${year}</button>
  `, true);

  bindQuickDevKitButtons();
  $('btn-close-new-year').addEventListener('click', () => {
    sfx.playClickUI();
    closeModal(true);
  });
});

bus.on('NEW_YEAR_DIGEST', (digest) => {
  sfx.playPitchAlert();
  const st = store.getState();
  const { year, platforms, networkModes, mechanics, techs, legendaries } = digest;

  const sections = [];

  if (platforms.length) {
    sections.push(`
      <h4 style="margin-top:8px;">🕹️ Hệ máy mới ra mắt (${platforms.length})</h4>
      ${renderNewPlatformCardsHtml(platforms, st.studio.ownedDevKits)}
    `);
  }

  if (networkModes.length) {
    sections.push(`
      <h4 style="margin-top:10px;">🌐 Chế độ Kết nối mới mở khóa (${networkModes.length})</h4>
      ${networkModes.map(n => `
        <div class="card" style="margin-bottom:8px;">
          <b>${n.name}</b> <span class="tag ok">Phí ${n.costPct >= 0 ? '+' : ''}${n.costPct}% • Thời gian ${n.timePct >= 0 ? '+' : ''}${n.timePct}%</span>
          <div style="color:var(--muted);font-size:12px;margin-top:3px;">${n.desc}${n.extraWeeks ? ` • Kéo dài vòng đời bán +${n.extraWeeks} tuần.` : ''}</div>
        </div>
      `).join('')}
    `);
  }

  if (mechanics.length) {
    sections.push(`
      <h4 style="margin-top:10px;">⚙️ Cơ chế Gameplay mới mở khóa (${mechanics.length})</h4>
      ${mechanics.map(m => `
        <div class="card" style="margin-bottom:8px;">
          <b>${m.name}</b>
          <span class="tag">Quy mô tối thiểu: ${getScaleLabel(m.minScale.toLowerCase())}</span>
          <span class="tag">Phí ${m.costPct >= 0 ? '+' : ''}${m.costPct}% • Thời gian ${m.timePct >= 0 ? '+' : ''}${m.timePct}%</span>
          ${m.reqNet ? `<span class="tag vr">Cần mạng: ${m.reqNet}</span>` : ''}
        </div>
      `).join('')}
    `);
  }

  if (techs.length) {
    sections.push(`
      <h4 style="margin-top:10px;">🎓 Chứng chỉ Công nghệ mới có thể đào tạo (${techs.length})</h4>
      <div class="card-grid">
        ${techs.map(t => `
          <div class="card">
            <b>${t.name}</b><br/>
            <span class="tag">${getDeptLabel(t.department.toLowerCase())}</span> <span class="tag">${getBranchLabel(t.branch.toLowerCase())}</span>
            <div style="font-size:12px;color:var(--muted);margin-top:4px;">Học ~${t.weeks} tuần • Phí nền ${formatMoney(t.baseCost)}</div>
          </div>
        `).join('')}
      </div>
    `);
  }

  if (legendaries.length) {
    sections.push(`
      <h4 style="margin-top:10px;">🌟 Nhân sự Huyền thoại bắt đầu xuất hiện (${legendaries.length})</h4>
      ${legendaries.map(l => `
        <div class="card" style="margin-bottom:8px;">
          <b style="color:var(--gold);">${l.name}</b>
          <span class="tag">${getDeptLabel(l.department.toLowerCase())} • Hạng ${l.rank} • Trần chỉ số ${l.cap}</span>
          <div style="font-size:12px;color:var(--muted);margin-top:3px;">Có cơ hội xuất hiện trong danh sách Tuyển dụng từ năm ${year}.</div>
        </div>
      `).join('')}
    `);
  }

  openModal(`📣 TỔNG HỢP ĐIỂM MỚI ĐẦU NĂM ${year}`, `
    <div class="alert-box info">
      Chào mừng <b>${st.studio.name}</b> sang <b>Năm ${year}</b>! Dưới đây là toàn bộ <b>hệ máy, chế độ mạng, cơ chế gameplay, chứng chỉ và nhân sự huyền thoại</b> mới xuất hiện trong năm nay.
    </div>
    ${sections.join('')}
    <button class="px-btn accent" id="btn-close-year-digest" style="width:100%;margin-top:12px;">Đã nắm rõ — Bắt đầu năm ${year}</button>
  `, true);

  bindQuickDevKitButtons();
  $('btn-close-year-digest').addEventListener('click', () => {
    sfx.playClickUI();
    closeModal(true);
  });
});

bus.on('PITCH_TRIGGERED', async ({ card, project: proj, pitcher }) => {
  sfx.playPitchAlert();

  const st = store.getState();
  const eraIdx = st.clock.eraIndex;
  const primaryPlat = DATA_PACK.platformsMap.get(proj.platformIds[0]);
  const platName = primaryPlat?.name || 'Máy tính (PC)';
  const genreName = DATA_PACK.genresMap.get(proj.genre)?.name || proj.genre;
  const portraitUrl = pitcher ? canvas.sprites.getPortraitDataURL(pitcher, 'idle', !!primaryPlat?.is_vr) : '';
  const speakerTitle = pitcher
    ? `${pitcher.name} (Phòng ${getDeptLabel(pitcher.department)} — Hạng ${pitcher.rank})`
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
    closeModal(true);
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
  const alpha = proj.scale === 'indie' ? (era.index === 0 ? 1.0 : 0.40) : (proj.scale === 'aa' ? 0.70 : 1.0);
  const recPrice = Math.round(era.P_era * alpha);
  const previewCover = boxArt.getBoxArtDataURL(proj, primaryPlat);

  const bugWarning = proj.bugs >= 10
    ? `<div class="alert-box">⚠ Cảnh báo: Dự án còn <b>${proj.bugs} Lỗi (Bug)</b>! Nếu phát hành ngay sẽ bị tạp chí TechByte trừ điểm nặng${primaryPlat.is_vr ? ' và nguy cơ hoàn tiền 20% do say VR' : ''}. Nên chọn <b>Hoãn 4 tuần</b> để Lập trình & Kiểm thử quét sạch lỗi.</div>`
    : `<div class="alert-box info">✅ Dự án rất sạch lỗi (${proj.bugs} Lỗi), đã sẵn sàng lên kệ!</div>`;

  openModal(`Hoàn tất sản xuất: ${proj.title}`, `
    <div class="release-flex">
      <img class="box-art-img" src="${previewCover}" alt="${proj.title}" />
      <div style="flex:1;">
        <p><b>Hệ máy:</b> ${proj.platformIds.map(id => DATA_PACK.platformsMap.get(id).name).join(', ')}</p>
        <p><b>Chỉ số Thu hút (Hype):</b> ${Math.round(proj.hype)}/100 | <b>Số lần đã hoãn:</b> ${proj.delayCount || 0}</p>
        ${bugWarning}
        <div class="form-row" style="margin-top:8px;">
          <div class="form-group">
            <label>Giá bán lẻ (Khuyến nghị: $${recPrice})</label>
            <input id="inp-release-price" type="number" min="5" max="100" value="${recPrice}" />
          </div>
        </div>
      </div>
    </div>
    <div style="display:flex;gap:10px;margin-top:12px;flex-wrap:wrap;">
      <button class="px-btn" id="btn-delay-proj" style="flex:1;border-color:#38bdf8;">⏳ Hoãn 4 tuần để Lập trình & Kiểm thử dọn Lỗi</button>
      <button class="px-btn primary" id="btn-confirm-release" style="flex:1;">📢 Phát hành & Nhận điểm Đánh giá</button>
    </div>
  `, true);

  $('btn-delay-proj').addEventListener('click', () => {
    sfx.playClickUI();
    project.delayProject(4);
    closeModal(true);
  });

  $('btn-confirm-release').addEventListener('click', () => {
    const price = Math.max(5, Number($('inp-release-price').value) || recPrice);
    const rec = reviewSales.releaseProject(price);
    const finalCover = boxArt.getBoxArtDataURL(rec, primaryPlat);
    sfx.playReviewScore(rec.reviews.meta);

    openModal(`Kết quả Đánh giá: ${rec.title}`, `
      <div class="release-flex" style="margin-bottom:10px;">
        <img class="box-art-img" src="${finalCover}" alt="${rec.title}" />
        <div style="flex:1;">
          <div style="font-size:24px;color:var(--gold);font-weight:700;">ĐIỂM TỔNG HỢP: ${rec.reviews.meta} / 10</div>
          <div class="alert-box info" style="margin-top:6px;">
            Độ khớp Tổ hợp: <b>${rec.synergy.toUpperCase()}</b> | Lỗi lúc ra mắt: <b>${rec.bugsAtLaunch}</b><br/>
            Ước tính cầu thị trường: <b>~${rec.totalPotentialUnits.toLocaleString()} bản</b>
            ${rec.isVR ? `<br/>Độ Êm VR: <b>${rec.vrComfort}/100</b> ${rec.vrRefundRate > 0 ? '(⚠ Gây chóng mặt: Hoàn tiền 20%!)' : '(✅ Rất mượt)'}` : ''}
          </div>
        </div>
      </div>
      <div class="card-grid">
        <div class="card"><h4>PixelWeekly (Lối chơi)</h4><b style="font-size:18px">${rec.reviews.PW}/10</b></div>
        <div class="card"><h4>TechByte (Kỹ thuật/Đồ họa)</h4><b style="font-size:18px">${rec.reviews.TB}/10</b></div>
        <div class="card"><h4>StoryCraft (Cốt truyện/Âm thanh)</h4><b style="font-size:18px">${rec.reviews.SC}/10</b></div>
        <div class="card"><h4>GamerPulse (Thị hiếu)</h4><b style="font-size:18px">${rec.reviews.GP}/10</b></div>
      </div>
      <button class="px-btn accent" id="btn-done-review" style="width:100%;margin-top:12px;">Bắt đầu bán ra thị trường!</button>
    `, true);

    $('btn-done-review').addEventListener('click', () => {
      sfx.playCash();
      closeModal(true);
    });
  });
});

bus.on('GOTY_NOMINATIONS', ({ year, nominations }) => {
  sfx.playPitchAlert();

  const html = `
    <div class="alert-box info">
      📢 Ban tổ chức công bố danh sách các tựa game được đề cử cho giải <b>Game của Năm (GOTY) ${year}</b>! Lễ trao giải chính thức sẽ diễn ra vào cuối <b>Tháng 12/${year}</b>.
    </div>
    ${nominations.map(nom => `
      <div class="card" style="margin-bottom:10px;">
        <h4>${nom.category} <span class="tag">Thưởng ${formatMoney(nom.prize)}</span></h4>
        <ul style="margin-left:18px;margin-top:4px;">
          ${nom.contenders.map(c => `
            <li style="margin:3px 0;color:${c.isPlayer ? 'var(--gold)' : '#f1f5f9'}">
              <b>${c.name}</b> — <span>${c.studio}${c.isPlayer ? ' (Studio của bạn)' : ''}</span> (Điểm chuẩn: <b>${c.score}</b>)
            </li>
          `).join('')}
        </ul>
      </div>
    `).join('')}
    <button class="px-btn primary" id="btn-close-nom" style="width:100%;margin-top:8px;">Tiếp tục sang Tháng 12/${year}</button>
  `;

  openModal(`📋 Đề cử Game Của Năm (GOTY) ${year} (Trước giải 1 tháng)`, html, true);
  $('btn-close-nom').addEventListener('click', () => {
    sfx.playClickUI();
    closeModal(true);
  });
});

bus.on('GOTY_CEREMONY', ({ year, results }) => {
  const wonAny = results.some(r => r.playerWon);
  sfx.playGOTYFanfare(wonAny);

  openModal(`🏆 LỄ TRAO GIẢI GAME CỦA NĂM (GOTY) ${year}`, `
    <table class="px-table">
      <thead><tr><th>Hạng mục</th><th>Game Thắng giải</th><th>Hãng phát triển</th><th>Các đề cử khác</th><th>Tiền thưởng</th></tr></thead>
      <tbody>
        ${results.map(r => `
          <tr style="${r.playerWon ? 'background:rgba(251,191,36,0.16);' : ''}">
            <td><b>${r.category}</b></td>
            <td style="color:${r.playerWon ? 'var(--gold)' : '#f8fafc'};font-weight:700;">${r.winnerTitle}</td>
            <td style="color:${r.playerWon ? 'var(--gold)' : 'var(--muted)'}">${r.winnerStudio}</td>
            <td><small style="color:var(--muted)">${r.runnerUps.join(' • ') || '—'}</small></td>
            <td style="color:var(--green)"><b>${r.prize ? formatMoney(r.prize) : '—'}</b></td>
          </tr>
        `).join('')}
      </tbody>
    </table>
    <button class="px-btn primary" id="btn-close-goty" style="width:100%;margin-top:14px;">Tiếp tục sang năm ${year + 1}</button>
  `, true);

  $('btn-close-goty').addEventListener('click', () => {
    sfx.playClickUI();
    closeModal(true);
  });
});

bus.on('GAME_OVER', () => {
  sfx.playCrisisFail();
  openModal('💀 PHÁ SẢN (KẾT THÚC GAME)', `
    <p>Công ty đã duy trì quỹ âm liên tiếp 12 tuần và buộc phải tuyên bố phá sản.</p>
    <button class="px-btn danger" id="btn-restart-over" style="margin-top:10px;">Chơi lại từ năm 1977</button>
  `, true);

  $('btn-restart-over').addEventListener('click', () => {
    sfx.playClickUI();
    const nextState = createInitialState('normal', DATA_PACK);
    nextState.meta.speed = 0;
    nextState.meta.needsCompanyName = true;
    store.reset(nextState);
    market.recalculateShares();
    sim.refreshCandidates();
    sim.refreshContracts();
    closeModal(true);
    openCompanyNameModal('restart');
  });
});

// ================= THANH CÔNG CỤ DƯỚI =================
$('btn-new-game').addEventListener('click', () => { sfx.playClickUI(); showCreateProjectModal(); });
$('btn-staff').addEventListener('click', () => { sfx.playClickUI(); showStaffModal('team'); });
$('btn-market').addEventListener('click', () => { sfx.playClickUI(); showMarketModal(); });
$('btn-finance').addEventListener('click', () => { sfx.playClickUI(); showFinanceModal(); });
$('btn-history').addEventListener('click', () => { sfx.playClickUI(); showHistoryModal(); });

// ================= CHẠY GAME =================
renderHUD();
loop.start();

if (store.getState().meta.needsCompanyName) {
  openCompanyNameModal('init');
}