// src/engine/MarketEngine.js (v1.2)
export class MarketEngine {
  constructor(store, data, bus) {
    this.store = store;
    this.data = data;
    this.bus = bus;
  }

  getActivePlatforms(year) {
    return this.data.platforms.filter(p =>
      year >= p.release_year && (p.discontinued_year === null || year <= p.discontinued_year + 2)
    );
  }

  recalculateShares() {
    const state = this.store.getState();
    const year = state.clock.year;
    const rawWeights = {};
    let total = 0;

    for (const p of this.data.platforms) {
      if (year < p.release_year) continue;
      if (p.discontinued_year !== null && year > p.discontinued_year + 2) continue;

      let lifecycleFactor = 1.0;
      if (year <= p.peak_year) {
        const span = Math.max(1, p.peak_year - p.release_year);
        const t = (year - p.release_year) / span;
        lifecycleFactor = 0.25 + 0.75 * Math.sin((t * Math.PI) / 2);
      } else if (p.discontinued_year !== null) {
        const span = Math.max(1, p.discontinued_year - p.peak_year);
        const t = Math.min(1.2, (year - p.peak_year) / span);
        lifecycleFactor = Math.max(0.05, 1.0 - 0.85 * t);
      }

      const w = p.peak_market_share * lifecycleFactor;
      rawWeights[p.id] = w;
      total += w;
    }

    const normalized = {};
    if (total > 0) {
      for (const [id, w] of Object.entries(rawWeights)) {
        normalized[id] = Number((w / total).toFixed(4));
      }
    }
    state.market.platformShares = normalized;

    if (!Array.isArray(state.market.announcedPlatforms)) {
      state.market.announcedPlatforms = ['atari_2600', 'apple_ii'];
    }

    // Thông báo khi có hệ máy mới ra mắt
    for (const p of this.data.platforms) {
      if (year >= p.release_year && !state.market.announcedPlatforms.includes(p.id)) {
        state.market.announcedPlatforms.push(p.id);
        const vrTag = p.is_vr ? ' [Nền tảng VR/XR]' : '';
        const reqCode = this.data.techMap.get(p.req_code_tech)?.name || p.req_code_tech;
        const reqVr = p.req_vr_tech ? ` + ${this.data.techMap.get(p.req_vr_tech)?.name || p.req_vr_tech}` : '';
        if (p.release_year === year) {
          state.news = `TIN NÓNG ${year}: Hệ máy ${p.name}${vrTag} ra mắt! Cần chứng chỉ: ${reqCode}${reqVr}.`;
          this.bus.emit('TOAST', { text: `Hệ máy mới ra mắt: ${p.name}!`, kind: 'good' });
        }
      }
    }
  }

  // Tính Phạt Lỗi thời (Legacy Decay): 25% / 60% / 90%
  getLegacyInfo(platformId, year, isCrossGen = false) {
    const plat = this.data.platformsMap.get(platformId);
    if (!plat || !plat.successor_id) {
      return { decay: 0, yearsBehind: 0, status: 'Đang thịnh hành' };
    }
    const succ = this.data.platformsMap.get(plat.successor_id);
    if (!succ || year < succ.release_year) {
      return { decay: 0, yearsBehind: 0, status: 'Đang thịnh hành' };
    }

    const diff = year - succ.release_year;
    if (isCrossGen && diff <= 2) {
      return { decay: 0, yearsBehind: diff, status: 'Cross-Gen (Miễn phạt)' };
    }
    if (diff === 0) return { decay: 0.25, yearsBehind: 1, status: 'Lỗi thời Năm 1 (-25%)' };
    if (diff === 1) return { decay: 0.60, yearsBehind: 2, status: 'Thoái trào (-60%)' };
    return { decay: 0.90, yearsBehind: diff + 1, status: 'Gần khai tử (-90%)' };
  }
}