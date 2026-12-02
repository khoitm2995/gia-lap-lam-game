// src/main.js
import { DATA_PACK } from './data/gameData.js';
import { EventBus, Store, GameLoop, createInitialState, formatMoney } from './core/Core.js';
import { MarketEngine } from './engine/MarketEngine.js';
import { ProjectEngine } from './engine/ProjectEngine.js';
import { ReviewSalesEngine } from './engine/ReviewSalesEngine.js';
import { SimulationEngine } from './engine/SimulationEngine.js';
import { OfficeCanvas } from './render/OfficeCanvas.js';
import { SoundEngine } from './audio/SoundEngine.js';
import { resolvePitchDialogue } from './services/PitchDialogueService.js';

// ================= KHỞI TẠO HỆ THỐNG =================
const bus = new EventBus();
const store = new Store(createInitialState('normal', DATA_PACK), bus);
store.load(); // Tự nạp tiến độ cũ từ localStorage nếu có

const sfx = new SoundEngine();
const market = new MarketEngine(store, DATA_PACK, bus);
const project = new ProjectEngine(store, DATA_PACK, bus);
const reviewSales = new ReviewSalesEngine(store, DATA_PACK, market, bus);
const sim = new SimulationEngine(store, DATA_PACK, market, project, reviewSales, bus);
const canvas = new OfficeCanvas(document.getElementById('office-canvas'), store, bus, DATA_PACK);
const loop = new GameLoop(store, sim, canvas);

// ================= DOM & MODAL HELPERS =================
const $ = (id) => document.getElementById(id);
const modalOverlay = $('modal-overlay');
const modalTitle = $('modal-title');
const modalBody = $('modal-body');

let activePitchToken = 0; // Tránh lỗi ghi đè thoại AI nếu người chơi bấm chọn nhanh

function openModal(title, html, lockClose = false) {
  modalTitle.textContent = title;
  modalBody.innerHTML = html;
  $('btn-close-modal').style.display = lockClose ? 'none' : 'inline-block';
  modalOverlay.classList.remove('hidden');
}

function closeModal() {
  activePitchToken++;
  modalOverlay.classList.add('hidden');
  store.getState().meta.pausedByModal = false;
  renderHUD();
}

$('btn-close-modal').addEventListener('click', () => {
  sfx.playClickUI();
  closeModal();
});

// ================= ĐẤU NỐI SỰ KIỆN & ÂM THANH 8-BIT =================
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

// ================= CẬP NHẬT HUD =================
function renderHUD() {
  const st = store.getState();
  const era = DATA_PACK.erasConfig.eras[st.clock.eraIndex];
  const office = DATA_PACK.officeLevels[st.studio.officeLevel - 1];

  $('hud-era').textContent = era.name;
  $('hud-date').textContent = `T${st.clock.month} / Tuần ${st.clock.week} — ${st.clock.year}`;

  const cashEl = $('hud-cash');
  cashEl.textContent = formatMoney(st.finance.cash);
  cashEl.classList.toggle('negative', st.finance.cash < 0);

  $('hud-staff-count').textContent = `Nhân sự: ${st.staff.length}/${office.maxStaff}`;
  $('hud-fans').textContent = `Fan: ${st.studio.fans.toLocaleString()}`;
  $('hud-rep').textContent = `Uy tín: ${st.studio.reputation}`;
  $('hud-trophies').textContent = `GOTY: ${st.studio.gotyTrophies}`;
  $('news-ticker').textContent = st.news;

  // Khung tiến độ dự án đang chạy
  const pPanel = $('active-project-panel');
  if (st.activeProject) {
    const p = st.activeProject;
    const pct = Math.min(100, Math.round((p.weeksElapsed / p.totalWeeks) * 100));
    const platNames = p.platformIds.map(id => DATA_PACK.platformsMap.get(id).name).join(', ');
    pPanel.classList.remove('hidden');
    pPanel.innerHTML = `
      <strong style="color:var(--gold)">${p.title}</strong> (${p.scale.toUpperCase()})<br/>
      <small style="color:var(--muted)">${platNames}</small>
      <div class="progress-bar"><div class="progress-fill" style="width:${pct}%"></div></div>
      <div>Tiến độ: ${pct}% (${p.weeksElapsed}/${p.totalWeeks} tuần) | Hype: ${Math.round(p.hype)}</div>
      <div class="pillar-grid">
        <span style="color:var(--blue)">Code: ${p.points.code}</span>
        <span style="color:var(--pink)">Art: ${p.points.art}</span>
        <span style="color:var(--gold)">Design: ${p.points.design}</span>
        <span style="color:var(--purple)">Audio: ${p.points.audio}</span>
      </div>
      <div style="margin-top:4px;color:${p.bugs > 15 ? 'var(--red)' : 'var(--green)'}">Bug tồn đọng: ${p.bugs}</div>
    `;
  } else {
    pPanel.classList.add('hidden');
  }
}

bus.on('STATE_CHANGED', renderHUD);

// ================= ĐIỀU KHIỂN TỐC ĐỘ, ÂM THANH & LƯU =================
[0, 1, 2, 4].forEach(spd => {
  $(`btn-speed-${spd}`).addEventListener('click', () => {
    sfx.playClickUI();
    store.getState().meta.speed = spd;
    [0, 1, 2, 4].forEach(s => $(`btn-speed-${s}`).classList.toggle('active', s === spd));
  });
});

const btnMute = $('btn-mute');
if (btnMute) {
  btnMute.addEventListener('click', () => {
    const isMuted = sfx.toggleMute();
    btnMute.textContent = isMuted ? '🔇 Tắt' : '🔊 SFX';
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
    market.recalculateShares();
    sim.refreshCandidates();
    sim.refreshContracts();
    renderHUD();
  }
});

// ================= CÁC MÀN HÌNH QUẢN LÝ (MODALS) =================

// 1. TẠO GAME / PORT GAME
function showCreateProjectModal() {
  const st = store.getState();
  if (st.activeProject) {
    bus.emit('TOAST', { text: 'Đang có dự án chưa hoàn thành!', kind: 'warn' });
    return;
  }
  const era = DATA_PACK.erasConfig.eras[st.clock.eraIndex];
  const ownedPlats = st.studio.ownedDevKits.map(id => DATA_PACK.platformsMap.get(id));

  const html = `
    <div class="form-row">
      <div class="form-group">
        <label>Tên Game (tự đặt)</label>
        <input id="inp-title" type="text" value="Huyền Thoại Pixel ${st.releasedGames.length + 1}" />
      </div>
      <div class="form-group">
        <label>Quy mô dự án</label>
        <select id="inp-scale">
          ${era.unlocked_scales.map(s => `<option value="${s}">${s.toUpperCase()}</option>`).join('')}
        </select>
      </div>
    </div>
    <div class="form-row">
      <div class="form-group">
        <label>Chủ đề (Theme)</label>
        <select id="inp-theme">${DATA_PACK.combosConfig.themes.map(t => `<option>${t}</option>`).join('')}</select>
      </div>
      <div class="form-group">
        <label>Thể loại (Genre)</label>
        <select id="inp-genre">${DATA_PACK.combosConfig.genres.map(g => `<option value="${g.id}">${g.name}</option>`).join('')}</select>
      </div>
      <div class="form-group">
        <label>Cơ chế Gameplay</label>
        <select id="inp-mech">${DATA_PACK.combosConfig.mechanics.map(m => `<option>${m}</option>`).join('')}</select>
      </div>
    </div>
    <div class="form-group">
      <label>Chọn Hệ máy đã mua Dev Kit (Có thể chọn nhiều để Cross-Gen)</label>
      <div id="plat-checkboxes" style="display:flex;flex-wrap:wrap;gap:8px;margin-top:4px;">
        ${ownedPlats.map((p, idx) => {
          const share = Math.round((st.market.platformShares[p.id] || 0) * 100);
          return `<label class="tag ${p.is_vr ? 'vr' : ''}" style="cursor:pointer;padding:4px 8px;">
            <input type="checkbox" value="${p.id}" ${idx === 0 ? 'checked' : ''} style="width:auto;margin-right:4px;"/>
            ${p.name} (${share}%)
          </label>`;
        }).join('')}
      </div>
    </div>
    <div id="validation-area"></div>
    <div style="margin-top:12px;display:flex;gap:10px;justify-content:flex-end;">
      <button class="px-btn primary" id="btn-launch-proj">🚀 Khởi tạo Dự án Mới</button>
    </div>
    ${st.releasedGames.length ? `
      <hr style="margin:14px 0;border-color:var(--border)"/>
      <h4>Hoặc Port game cũ sang Hệ máy mới đã mua:</h4>
      <div class="form-row" style="margin-top:6px;">
        <select id="port-game-sel">${st.releasedGames.slice(0, 8).map(g => `<option value="${g.id}">${g.title} (${g.reviews.meta}/10)</option>`).join('')}</select>
        <select id="port-plat-sel">${ownedPlats.map(p => `<option value="${p.id}">${p.name}</option>`).join('')}</select>
        <button class="px-btn accent" id="btn-start-port">🔄 Bắt đầu Port</button>
      </div>
    ` : ''}
  `;

  openModal('Khởi tạo Dự án Game / Port Đa nền tảng', html);

  const runValidation = () => {
    const scale = $('inp-scale').value;
    const pids = [...modalBody.querySelectorAll('#plat-checkboxes input:checked')].map(i => i.value);
    const res = project.validateProjectStart(scale, pids);
    $('validation-area').innerHTML = res.ok
      ? `<div class="alert-box info">✅ Đủ điều kiện công nghệ lập trình & đồ họa để khởi tạo!</div>`
      : `<div class="alert-box">⛔ KHÓA CÔNG NGHỆ:<br/>${res.errors.map(e => `• ${e}`).join('<br/>')}</div>`;
    $('btn-launch-proj').disabled = !res.ok;
  };

  $('inp-scale').addEventListener('change', runValidation);
  modalBody.querySelectorAll('#plat-checkboxes input').forEach(i => i.addEventListener('change', runValidation));
  runValidation();

  $('btn-launch-proj').addEventListener('click', () => {
    sfx.playClickUI();
    const pids = [...modalBody.querySelectorAll('#plat-checkboxes input:checked')].map(i => i.value);
    project.startProject({
      title: $('inp-title').value,
      scale: $('inp-scale').value,
      theme: $('inp-theme').value,
      genre: $('inp-genre').value,
      mechanic: $('inp-mech').value,
      platformIds: pids
    });
    closeModal();
  });

  const btnPort = $('btn-start-port');
  if (btnPort) {
    btnPort.addEventListener('click', () => {
      sfx.playClickUI();
      const oldGame = st.releasedGames.find(g => g.id === $('port-game-sel').value);
      const targetPid = $('port-plat-sel').value;
      const check = project.validateProjectStart(oldGame.scale, [targetPid]);
      if (!check.ok) {
        $('validation-area').innerHTML = `<div class="alert-box">⛔ KHÔNG THỂ PORT:<br/>${check.errors.join('<br/>')}</div>`;
        return;
      }
      project.startProject({
        title: `${oldGame.title} (${DATA_PACK.platformsMap.get(targetPid).name})`,
        scale: oldGame.scale,
        theme: oldGame.theme,
        genre: oldGame.genre,
        mechanic: oldGame.mechanic,
        platformIds: [targetPid],
        isPortFrom: oldGame
      });
      closeModal();
    });
  }
}

// 2. NHÂN SỰ, TUYỂN DỤNG & ĐÀO TẠO CÔNG NGHỆ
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
      const availTechs = DATA_PACK.techTree.filter(t =>
        t.department === s.department &&
        st.clock.year >= t.unlock_year &&
        !s.certifiedTechs.includes(t.id)
      );
      return `
        <div class="card">
          <h4>${s.name} <span class="tag">${s.department.toUpperCase()} | Hạng ${s.rank}</span></h4>
          <div>Lương: <b>${formatMoney(salary)}/tháng</b> | Cap: ${s.cap}</div>
          <div>Code:${s.stats.code} Art:${s.stats.art} Des:${s.stats.design} Aud:${s.stats.audio} QA:${s.stats.qa}</div>
          <div>Morale: ${s.morale}% | Stamina: ${s.stamina}%</div>
          <div style="margin:4px 0;">Chứng chỉ: ${s.certifiedTechs.map(id => `<span class="tag ok">${DATA_PACK.techMap.get(id).name}</span>`).join('') || '<span class="tag">Chưa có</span>'}</div>
          ${s.training
            ? `<div class="alert-box info">🎓 Đang đi học (Còn ${s.training.weeksLeft} tuần)</div>`
            : `
              <div style="margin-top:6px;display:flex;flex-direction:column;gap:4px;">
                <button class="px-btn btn-workshop" data-id="${s.id}">Workshop +5 chỉ số (${formatMoney(1200 * era.I_era)} | 2w)</button>
                <button class="px-btn btn-master" data-id="${s.id}">Masterclass +12 Cap (${formatMoney(22000 * era.I_era)} | 8w)</button>
                ${availTechs.length ? `
                  <div style="display:flex;gap:4px;margin-top:4px;">
                    <select class="sel-tech" data-id="${s.id}" style="flex:1;background:#0e1120;color:#fff;border:1px solid #556;">
                      ${availTechs.map(t => `<option value="${t.id}">${t.name} (${formatMoney(t.base_cost * era.I_era * t.difficulty_mult)} | ${t.weeks}w)</option>`).join('')}
                    </select>
                    <button class="px-btn primary btn-learn-tech" data-id="${s.id}">Học</button>
                  </div>` : ''}
              </div>
            `}
        </div>
      `;
    }).join('') + `</div>`;
  } else {
    content += `<div class="card-grid">` + st.candidates.map(c => `
      <div class="card">
        <h4>${c.name} <span class="tag">${c.department.toUpperCase()} | Hạng ${c.rank}</span></h4>
        <div>Phí ký HĐ: <b>${formatMoney(c.signingBonus)}</b></div>
        <div>Chỉ số: Code:${c.stats.code} Art:${c.stats.art} Des:${c.stats.design} Aud:${c.stats.audio} QA:${c.stats.qa}</div>
        <div style="margin:4px 0;">Nền tảng sẵn: ${c.certifiedTechs.map(id => `<span class="tag ok">${DATA_PACK.techMap.get(id).name}</span>`).join('') || 'Chưa có'}</div>
        <button class="px-btn primary btn-hire" data-id="${c.id}" style="width:100%;margin-top:6px;">Tuyển nhân viên</button>
      </div>
    `).join('') + `</div>`;
  }

  openModal('Quản trị Nhân sự & Đào tạo Công nghệ', content);

  $('tab-team').addEventListener('click', () => { sfx.playClickUI(); showStaffModal('team'); });
  $('tab-hire').addEventListener('click', () => { sfx.playClickUI(); showStaffModal('hire'); });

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
}

// 3. BẢNG SO SÁNH THỊ PHẦN & MUA DEV KIT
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
    return `
      <tr>
        <td><b>${p.name}</b> ${p.is_vr ? '<span class="tag vr">VR/XR</span>' : ''}<br/><small>Ra mắt: ${p.release_year}</small></td>
        <td><b>${sharePct}%</b><div class="progress-bar" style="height:8px;"><div class="progress-fill" style="width:${Math.min(100, sharePct * 2)}%"></div></div></td>
        <td><span class="tag ${leg.decay > 0 ? 'legacy' : 'ok'}">${leg.status}</span></td>
        <td><small>Code: ${reqCode}${reqVr}<br/>Art: ${reqGfx}</small></td>
        <td>${Math.round(p.net_margin * 100)}%</td>
        <td>${owned ? '<span class="tag ok">Đã sở hữu</span>' : `<button class="px-btn primary btn-buy-kit" data-id="${p.id}">Mua ${formatMoney(p.dev_kit_cost)}</button>`}</td>
      </tr>
    `;
  }).join('');

  openModal(`Bảng So sánh Thị phần Hệ máy — Năm ${st.clock.year}`, `
    <p style="color:var(--muted)">Lưu ý: Làm game độc quyền trên hệ máy có trạng thái Thoái trào / Lỗi thời sẽ bị giảm 25% đến 90% doanh thu.</p>
    <table class="px-table">
      <thead><tr><th>Hệ máy</th><th>Thị phần</th><th>Vòng đời</th><th>Yêu cầu Đào tạo</th><th>Biên Ròng</th><th>Dev Kit</th></tr></thead>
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

// 4. HỢP ĐỒNG GIA CÔNG & VAY VỐN
function showFinanceModal() {
  const st = store.getState();
  const era = reviewSales.getCurrentEra();
  const office = DATA_PACK.officeLevels[st.studio.officeLevel - 1];
  const salaries = st.staff.reduce((s, e) => s + sim.getStaffSalary(e), 0);
  const rent = Math.round(office.baseRent * era.I_era);

  openModal('Tài chính, Hợp đồng Gia công & Vay vốn', `
    <div class="alert-box info">
      Chi phí cố định hàng tháng: Lương <b>${formatMoney(salaries)}</b> + Thuê văn phòng <b>${formatMoney(rent)}</b> | Số khoản vay đang trả: <b>${st.finance.loans.length}</b>
    </div>
    <h4>Hợp đồng Gia công (Kiếm tiền mặt nhanh chống kẹt tiền)</h4>
    <div class="card-grid">
      ${st.availableContracts.map(c => `
        <div class="card">
          <h4>${c.title}</h4>
          <div>Yêu cầu: ${c.reqPoints} điểm | Hạn: ${c.weeksLeft} tuần</div>
          <div>Thù lao: <b style="color:var(--green)">${formatMoney(c.reward)}</b></div>
          <button class="px-btn accent btn-accept-ct" data-id="${c.id}" style="margin-top:6px;width:100%;">Nhận Hợp đồng</button>
        </div>
      `).join('')}
    </div>
    ${st.activeContracts.length ? `<div class="alert-box info" style="margin-top:10px;">Đang làm gia công: <b>${st.activeContracts[0].title}</b> (${st.activeContracts[0].progress}/${st.activeContracts[0].reqPoints} điểm, còn ${st.activeContracts[0].weeksLeft} tuần)</div>` : ''}
    <hr style="margin:14px 0;border-color:var(--border)"/>
    <h4>Vay Ngân hàng</h4>
    <div style="display:flex;gap:10px;margin-top:8px;">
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
  $('btn-loan-6').addEventListener('click', () => { sim.takeLoan(6); sfx.playCash(); showFinanceModal(); });
  $('btn-loan-18').addEventListener('click', () => { sim.takeLoan(18); sfx.playCash(); showFinanceModal(); });
}

// 5. LỊCH SỬ GAME, DOANH SỐ & STUDIO WIKI
function showHistoryModal() {
  const st = store.getState();
  const gamesHtml = st.releasedGames.length ? `
    <table class="px-table">
      <thead><tr><th>Tên Game</th><th>Năm</th><th>Hệ máy</th><th>Điểm Review</th><th>Lượt mua</th><th>Doanh thu Ròng</th><th>Giải thưởng</th></tr></thead>
      <tbody>
        ${st.releasedGames.map(g => `
          <tr>
            <td><b>${g.title}</b> (${g.scale.toUpperCase()})</td>
            <td>${g.year}</td>
            <td>${g.platformIds.map(id => DATA_PACK.platformsMap.get(id).name).join(', ')}</td>
            <td><b style="color:var(--gold)">${g.reviews.meta}/10</b></td>
            <td>${g.unitsSold.toLocaleString()} bản</td>
            <td style="color:var(--green)">${formatMoney(g.revenueNet)}</td>
            <td>${g.awardsWon.join(', ') || '—'}</td>
          </tr>
        `).join('')}
      </tbody>
    </table>
  ` : '<p>Chưa có tựa game nào phát hành.</p>';

  const wikiEntries = Object.entries(st.studio.discoveredCombos);
  const wikiHtml = wikiEntries.length
    ? wikiEntries.map(([k, v]) => `<span class="tag ${v === 'gold' || v === 'cult_classic' ? 'ok' : ''}">${k}: ${v.toUpperCase()}</span>`).join('')
    : '<p style="color:var(--muted)">Phát hành game để mở khóa độ tương thích Combo trong Studio Wiki.</p>';

  openModal('Lịch sử Phát hành, Doanh số & Studio Wiki', `
    <h4>Danh sách Game đã phát hành</h4>
    ${gamesHtml}
    <h4 style="margin-top:14px;">Sổ tay Studio Wiki (Combo đã khám phá)</h4>
    <div style="margin-top:6px;">${wikiHtml}</div>
  `);
}

// ================= POPUP SỰ KIỆN TỰ ĐỘNG =================

// Duyệt Đề xuất Nhân viên theo Thời kỳ (Hỗ trợ thoại AI động + fallback Offline)
bus.on('PITCH_TRIGGERED', async ({ card, project: proj }) => {
  sfx.playPitchAlert();

  const st = store.getState();
  const eraIdx = st.clock.eraIndex;
  const platName = DATA_PACK.platformsMap.get(proj.platformIds[0])?.name || 'PC';
  const genreName = DATA_PACK.genresMap.get(proj.genre)?.name || proj.genre;
  const currentToken = ++activePitchToken;

  const html = `
    <div class="alert-box info">
      <b>Phòng ${card.department.toUpperCase()} đề xuất cho "${proj.title}" (Năm ${st.clock.year}):</b><br/>
      <span id="pitch-dialogue-text">"${card.dialogue}"</span>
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

  // Gọi AI tạo lời thoại cá nhân hóa theo tên game (nếu offline/chưa có API key sẽ giữ nguyên thoại gốc)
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

// Chốt giá bán & Công bố điểm 4 Tạp chí
bus.on('PROJECT_READY_TO_RELEASE', (proj) => {
  sfx.playPitchAlert();
  const era = reviewSales.getCurrentEra();
  const alpha = proj.scale === 'indie' ? (era.index === 0 ? 1.0 : 0.40) : (proj.scale === 'aa' ? 0.70 : 1.0);
  const recPrice = Math.round(era.P_era * alpha);

  openModal(`Hoàn tất sản xuất: ${proj.title}`, `
    <p>Dự án đã hoàn thiện với <b>${proj.bugs} Bug</b> còn tồn đọng và chỉ số Hype <b>${Math.round(proj.hype)}</b>.</p>
    <div class="form-row" style="margin-top:10px;">
      <div class="form-group">
        <label>Chọn Giá bán lẻ (Khuyến nghị kỷ nguyên: $${recPrice})</label>
        <input id="inp-release-price" type="number" min="5" max="100" value="${recPrice}" />
      </div>
    </div>
    <button class="px-btn primary" id="btn-confirm-release">📢 Phát hành & Nhận điểm Review</button>
  `, true);

  $('btn-confirm-release').addEventListener('click', () => {
    const price = Math.max(5, Number($('inp-release-price').value) || recPrice);
    const rec = reviewSales.releaseProject(price);
    sfx.playReviewScore(rec.reviews.meta);

    openModal(`Kết quả Đánh giá: ${rec.title}`, `
      <div style="text-align:center;font-size:22px;color:var(--gold);margin-bottom:10px;">
        METASCORE: ${rec.reviews.meta} / 10
      </div>
      <div class="card-grid">
        <div class="card"><h4>PixelWeekly (Gameplay)</h4><b style="font-size:18px">${rec.reviews.PW}/10</b></div>
        <div class="card"><h4>TechByte (Đồ họa/Bug)</h4><b style="font-size:18px">${rec.reviews.TB}/10</b></div>
        <div class="card"><h4>StoryCraft (Cốt truyện/OST)</h4><b style="font-size:18px">${rec.reviews.SC}/10</b></div>
        <div class="card"><h4>GamerPulse (Thị hiếu)</h4><b style="font-size:18px">${rec.reviews.GP}/10</b></div>
      </div>
      <div class="alert-box info" style="margin-top:10px;">
        Độ khớp Combo: <b>${rec.synergy.toUpperCase()}</b> | Ước tính cầu thị trường: <b>~${rec.totalPotentialUnits.toLocaleString()} bản</b>
        ${rec.isVR ? `<br/>Độ Êm VR (Comfort Rating): <b>${rec.vrComfort}/100</b> ${rec.vrRefundRate > 0 ? '(⚠ Gây chóng mặt: Hoàn tiền 20%!)' : '(✅ Rất mượt)'}` : ''}
      </div>
      <button class="px-btn accent" id="btn-done-review" style="width:100%;margin-top:8px;">Bắt đầu bán ra thị trường!</button>
    `, true);

    $('btn-done-review').addEventListener('click', () => {
      sfx.playCash();
      closeModal();
    });
  });
});

// Lễ trao giải Game Of The Year hằng năm
bus.on('GOTY_CEREMONY', ({ year, results }) => {
  const wonAny = results.some(r => r.playerWon);
  sfx.playGOTYFanfare(wonAny);

  openModal(`🏆 LỄ TRAO GIẢI GAME OF THE YEAR ${year}`, `
    <table class="px-table">
      <thead><tr><th>Hạng mục</th><th>Người chiến thắng</th><th>Tiền thưởng</th></tr></thead>
      <tbody>
        ${results.map(r => `
          <tr style="${r.playerWon ? 'background:rgba(244,198,57,0.18);' : ''}">
            <td><b>${r.category}</b></td>
            <td style="color:${r.playerWon ? 'var(--gold)' : 'var(--muted)'}">${r.winner}</td>
            <td>${r.prize ? formatMoney(r.prize) : '—'}</td>
          </tr>
        `).join('')}
      </tbody>
    </table>
    <button class="px-btn primary" id="btn-close-goty" style="width:100%;margin-top:12px;">Tiếp tục sang năm ${year + 1}</button>
  `, true);

  $('btn-close-goty').addEventListener('click', () => {
    sfx.playClickUI();
    closeModal();
  });
});

// Phá sản (Game Over)
bus.on('GAME_OVER', () => {
  sfx.playCrisisFail();
  openModal('💀 PHÁ SẢN (GAME OVER)', `
    <p>Công ty đã duy trì quỹ âm liên tiếp 12 tuần và buộc phải tuyên bố phá sản.</p>
    <button class="px-btn danger" id="btn-restart-over" style="margin-top:10px;">Chơi lại từ năm 1977</button>
  `, true);

  $('btn-restart-over').addEventListener('click', () => {
    sfx.playClickUI();
    store.reset(createInitialState('normal', DATA_PACK));
    market.recalculateShares();
    sim.refreshCandidates();
    sim.refreshContracts();
    closeModal();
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