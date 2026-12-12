// src/engine/MarketEngine.js (v2.2 — Quét hệ máy mới, chế độ mạng, cơ chế gameplay, chứng chỉ & huyền thoại theo năm)
import { HEADCOUNT_RULES } from './ProjectEngine.js';

export class MarketEngine {
  constructor(store, data, bus) {
    this.store = store;
    this.data = data;
    this.bus = bus;
  }

  getActivePlatforms(year) {
    return this.data.platforms.filter(p =>
      year >= p.release_year && (p.discontinued_year === null || year <= p.discontinued_year)
    );
  }

  recalculateShares() {
    const state = this.store.getState();
    const year = state.clock.year;
    const active = this.getActivePlatforms(year);
    const raw = {};
    let sum = 0;

    for (const p of active) {
      let factor = 0.25;
      if (year === p.release_year) {
        factor = 0.28;
      } else if (year < p.peak_year) {
        const span = Math.max(1, p.peak_year - p.release_year);
        factor = 0.28 + 0.72 * ((year - p.release_year) / span);
      } else if (year === p.peak_year) {
        factor = 1.00;
      } else if (p.discontinued_year === null) {
        const progress = Math.min(1, (year - p.peak_year) / 8);
        factor = Math.max(0.82, 1.0 - 0.18 * progress);
      } else {
        const endY = p.discontinued_year;
        const span = Math.max(1, endY - p.peak_year);
        const progress = Math.min(1, (year - p.peak_year) / span);
        factor = Math.max(0.12, 1.0 - 0.88 * Math.pow(progress, 1.35));
      }
      const w = p.peak_market_share * factor;
      raw[p.id] = w;
      sum += w;
    }

    const shares = {};
    for (const p of active) {
      shares[p.id] = sum > 0 ? raw[p.id] / sum : 1 / active.length;
    }
    state.market.platformShares = shares;
  }

  getLegacyInfo(platformId, year, isCrossGen = false) {
    const plat = this.data.platformsMap.get(platformId);
    if (!plat) return { status: 'Chuẩn', decay: 0, yearsBehind: 0 };

    // Các hệ máy trường tồn (Mobile, PC Steam, Switch 2, XR thế hệ mới...) không bị phạt lỗi thời Legacy
    if (plat.discontinued_year === null) {
      return { status: 'Đang thịnh hành', decay: 0, yearsBehind: 0 };
    }

    let yearsBehind = 0;
    if (year > plat.discontinued_year) {
      yearsBehind = year - plat.discontinued_year;
    } else if (year > plat.peak_year + 3) {
      yearsBehind = year - (plat.peak_year + 3);
    }

    if (yearsBehind <= 0) {
      return { status: 'Đang thịnh hành', decay: 0, yearsBehind: 0 };
    }

    let decay = yearsBehind === 1 ? 0.25 : yearsBehind === 2 ? 0.50 : yearsBehind === 3 ? 0.75 : 0.90;
    let status = yearsBehind === 1 ? 'Bắt đầu thoái trào' : yearsBehind === 2 ? 'Thoái trào' : 'Lỗi thời / Legacy';

    if (isCrossGen) {
      decay *= 0.5;
      status += ' (Cross-Gen giảm phạt)';
    }
    return { status, decay, yearsBehind };
  }

  getNewItemsForYear(year) {
    const platforms = this.data.platforms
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
          peakShare: (p.peak_market_share * 100).toFixed(1),
          devKitCost: p.dev_kit_cost,
          netMargin: Math.round(p.net_margin * 100),
          reqCode,
          reqGfx,
          reqVr,
          headcountHint: `Indie (${HEADCOUNT_RULES.indie.eng} Dev, ${HEADCOUNT_RULES.indie.art} Art) • AA (${HEADCOUNT_RULES.aa.eng} Dev, ${HEADCOUNT_RULES.aa.art} Art) • AAA (${HEADCOUNT_RULES.aaa.eng} Dev, ${HEADCOUNT_RULES.aaa.art} Art)`
        };
      });

    const networkModes = (this.data.networkModes || [])
      .filter(n => n.unlock_year === year)
      .map(n => ({
        id: n.id,
        name: n.name,
        desc: n.desc,
        costPct: Math.round((n.costMult - 1) * 100),
        timePct: Math.round((n.timeMult - 1) * 100),
        extraWeeks: n.extraWeeks || 0
      }));

    const mechanics = (this.data.combosConfig?.mechanics || [])
      .filter(m => m.unlock_year === year)
      .map(m => ({
        id: m.id,
        name: m.name,
        minScale: (m.min_scale || 'indie').toUpperCase(),
        costPct: Math.round((m.costMult - 1) * 100),
        timePct: Math.round((m.timeMult - 1) * 100),
        reqNet: m.req_network ? m.req_network.join(' / ').toUpperCase() : null
      }));

    const techs = (this.data.techTree || [])
      .filter(t => t.unlock_year === year)
      .map(t => ({
        id: t.id,
        name: t.name,
        department: t.department.toUpperCase(),
        branch: t.branch.toUpperCase(),
        weeks: t.weeks,
        baseCost: t.base_cost
      }));

    const legendaries = (this.data.legendaryStaff || [])
      .filter(l => l.unlock_year === year)
      .map(l => ({
        id: l.id,
        name: l.name,
        department: l.department.toUpperCase(),
        rank: l.rank,
        cap: l.cap
      }));

    const hasAny =
      platforms.length > 0 ||
      networkModes.length > 0 ||
      mechanics.length > 0 ||
      techs.length > 0 ||
      legendaries.length > 0;

    return { year, hasAny, platforms, networkModes, mechanics, techs, legendaries };
  }

  announceNewYearUpdates(year) {
    const digest = this.getNewItemsForYear(year);
    if (!digest.hasAny) return false;

    const onlyPlatforms =
      digest.platforms.length > 0 &&
      digest.networkModes.length === 0 &&
      digest.mechanics.length === 0 &&
      digest.techs.length === 0 &&
      digest.legendaries.length === 0;

    if (onlyPlatforms) {
      this.bus.emit('NEW_YEAR_PLATFORMS', { year, platforms: digest.platforms });
    } else {
      this.bus.emit('NEW_YEAR_DIGEST', digest);
    }
    return true;
  }

  announceNewYearPlatforms(year) {
    return this.announceNewYearUpdates(year);
  }
}