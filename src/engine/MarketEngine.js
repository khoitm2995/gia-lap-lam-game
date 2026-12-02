// src/engine/MarketEngine.js (v1.6 — Thông báo Hệ máy Mới Đầu năm kèm Điều kiện)
import { HEADCOUNT_RULES } from './ProjectEngine.js';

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

  /**
   * Trả về danh sách hệ máy ra mắt trong đúng năm `year` kèm điều kiện mở khóa & vận hành
   */
  getNewYearPlatforms(year) {
    return this.data.platforms
      .filter(p => p.release_year === year)
      .map(p => {
        const reqCode = this.data.techMap.get(p.req_code_tech)?.name || p.req_code_tech;
        const reqGfx = this.data.techMap.get(p.req_gfx_tech)?.name || p.req_gfx_tech;
        const reqVr = p.req_vr_tech ? (this.data.techMap.get(p.req_vr_tech)?.name || p.req_vr_tech) : null;

        return {
          id: p.id,
          name: p.name,
          category: p.category,
          isVR: !!p.is_vr,
          releaseYear: p.release_year,
          devKitCost: p.dev_kit_cost,
          netMargin: Math.round(p.net_margin * 100),
          peakShare: Math.round(p.peak_market_share * 100),
          reqCode,
          reqGfx,
          reqVr,
          headcountHint: `Indie: ≥${HEADCOUNT_RULES.indie.eng} Dev, ≥${HEADCOUNT_RULES.indie.art} Art | AA: ≥${HEADCOUNT_RULES.aa.eng} Dev, ≥${HEADCOUNT_RULES.aa.art} Art | AAA: ≥${HEADCOUNT_RULES.aaa.eng} Dev, ≥${HEADCOUNT_RULES.aaa.art} Art`
        };
      });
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

    for (const p of this.data.platforms) {
      if (year >= p.release_year && !state.market.announcedPlatforms.includes(p.id)) {
        state.market.announcedPlatforms.push(p.id);
      }
    }
  }

  /**
   * Phát sự kiện thông báo đầu năm khi bước sang năm mới có hệ máy ra đời
   */
  announceNewYearPlatforms(year) {
    const newPlats = this.getNewYearPlatforms(year);
    if (!newPlats.length) return null;

    const state = this.store.getState();
    const names = newPlats.map(p => p.name).join(', ');
    state.news = `ĐẦU NĂM ${year}: Thị trường đón nhận hệ máy mới [${names}]! Xem ngay điều kiện Dev Kit & Chứng chỉ.`;

    this.bus.emit('TOAST', {
      text: `Đầu năm ${year}: Ra mắt ${names}!`,
      kind: 'good'
    });

    const payload = { year, platforms: newPlats };
    this.bus.emit('NEW_YEAR_PLATFORMS', payload);
    return payload;
  }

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