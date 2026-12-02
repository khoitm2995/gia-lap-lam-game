import { HEADCOUNT_RULES } from './ProjectEngine.js';

const clamp = (v, min, max) => Math.max(min, Math.min(max, v));

export class ReviewSalesEngine {
  constructor(store, data, marketEngine, bus) {
    this.store = store;
    this.data = data;
    this.market = marketEngine;
    this.bus = bus;
  }

  getCurrentEra() {
    const state = this.store.getState();
    const era = this.data.erasConfig.eras[state.clock.eraIndex];
    if (era.index === 6 && state.clock.year > 2026) {
      const t = state.clock.year - 2026;
      return {
        ...era,
        I_era: era.I_era * Math.pow(1.03, t),
        T_era: era.T_era * Math.pow(1.05, t),
        M_era: era.M_era * Math.pow(1.03, t)
      };
    }
    return era;
  }

  releaseProject(salePrice) {
    const state = this.store.getState();
    const proj = state.activeProject;
    if (!proj) return null;

    const era = this.getCurrentEra();
    const rule = HEADCOUNT_RULES[proj.scale];
    const genreObj = this.data.genresMap.get(proj.genre);
    const primaryPlat = this.data.platformsMap.get(proj.platformIds[0]);

    // 1. Chuẩn hóa 4 trụ cột về thang 10.0 với lũy thừa 0.65
    const pillars = {};
    for (const key of ['code', 'art', 'design', 'audio']) {
      const expected = era.T_era * rule.scaleFactor * genreObj.weights[key];
      pillars[key] = clamp(10 * Math.pow(Math.max(0.01, proj.points[key] / expected), 0.65), 1.0, 10.0);
    }

    // Visual Floor: nếu không có họa sĩ đạt chuẩn hệ máy, khóa trần Art = 4.5
    const hasQualArt = state.staff.some(s => s.department === 'art' && s.certifiedTechs.includes(primaryPlat.req_gfx_tech));
    if (!hasQualArt) pillars.art = Math.min(4.5, pillars.art);

    // 2. Tính Synergy & Cult Classic
    const comboMatch = this.data.combosConfig.known_combos.find(
      c => c.theme === proj.theme && c.genre === proj.genre && c.mechanic === proj.mechanic
    );
    let synTier = comboMatch ? comboMatch.tier : 'neutral';
    let kSyn = this.data.combosConfig.synergy_multipliers[synTier];
    if (synTier === 'clash' && pillars.design >= 8.2 && Math.random() < 0.25) {
      synTier = 'cult_classic';
      kSyn = this.data.combosConfig.synergy_multipliers.cult_classic;
    }
    if (primaryPlat.is_vr && comboMatch?.vr_bonus) kSyn += comboMatch.vr_bonus;

    // Ghi vào Studio Wiki
    state.studio.discoveredCombos[`${proj.theme} + ${genreObj.name} + ${proj.mechanic}`] = synTier;

    // 3. Bug Penalty, Legacy Penalty & VR Comfort Rating
    const kStrict = primaryPlat.strict_qa ? 1.25 : 1.0;
    const bugPenalty = Math.min(4.0, 0.045 * proj.bugs * kStrict);
    const isCrossGen = proj.platformIds.length > 1;
    const legacy = this.market.getLegacyInfo(primaryPlat.id, state.clock.year, isCrossGen);
    const oldGenPenalty = legacy.yearsBehind >= 2 && !isCrossGen ? 1.5 : 0;

    let vrComfort = 100;
    let vrPenalty = 0;
    let vrRefundRate = 0;
    if (primaryPlat.is_vr) {
      const engs = state.staff.filter(s => s.department === 'engineering');
      const avgOpt = engs.length ? engs.reduce((a, b) => a + b.stats.opt, 0) / engs.length : 30;
      vrComfort = clamp(Math.round(40 + 0.5 * avgOpt + proj.vrComfortDelta - 0.8 * proj.bugs), 0, 100);
      if (vrComfort < 65) {
        vrPenalty = 2.5;
        vrRefundRate = 0.20;
      }
    }

    // Phạt trùng lặp & phạt bán quá đắt
    const comboKey = `${proj.theme}|${proj.genre}`;
    const repeatPenalty = (state.studio.lastThemeGenre === comboKey && state.clock.year - state.studio.lastThemeGenreYear < 2) ? 0.6 : 0;
    const alpha = proj.scale === 'indie' ? (era.index === 0 ? 1.0 : 0.40) : (proj.scale === 'aa' ? 0.70 : 1.0);
    const refPrice = Math.round(era.P_era * alpha);
    const overpricePenalty = salePrice > refPrice * 1.35 ? 1.0 : 0;

    const noise = () => (Math.random() * 0.4 - 0.2);

    // 4. Điểm 4 Tạp chí độc lập
    const PW = clamp((0.50 * pillars.design + 0.25 * pillars.code + 0.15 * pillars.art + 0.10 * pillars.audio) * kSyn + proj.pitchMods.PW - 0.5 * bugPenalty + noise(), 1.0, 10.0);
    const TB = clamp((0.45 * pillars.art + 0.40 * pillars.code + 0.10 * pillars.design + 0.05 * pillars.audio) + proj.pitchMods.TB - 1.4 * bugPenalty - oldGenPenalty - vrPenalty + noise(), 1.0, 10.0);
    const SC = clamp((0.45 * pillars.design + 0.35 * pillars.audio + 0.15 * pillars.art + 0.05 * pillars.code) * Math.sqrt(kSyn) + proj.pitchMods.SC - 0.3 * bugPenalty + noise(), 1.0, 10.0);
    const GP = clamp((0.35 * pillars.design + 0.30 * pillars.art + 0.20 * pillars.code + 0.15 * pillars.audio) * kSyn + proj.pitchMods.GP - 0.8 * bugPenalty - repeatPenalty - overpricePenalty + noise(), 1.0, 10.0);
    const metascore = Number(((PW + TB + SC + GP) / 4).toFixed(1));

    // 5. Tính Tổng Lượng Bản Bán Tiềm năng (U_total)
    let activeShareSum = 0;
    let avgNetMargin = 0;
    for (const pid of proj.platformIds) {
      const share = state.market.platformShares[pid] || 0.01;
      const leg = this.market.getLegacyInfo(pid, state.clock.year, isCrossGen);
      activeShareSum += share * (1 - leg.decay);
      avgNetMargin += this.data.platformsMap.get(pid).net_margin;
    }
    avgNetMargin /= proj.platformIds.length;

    const kScale = proj.scale === 'indie' ? 0.50 : proj.scale === 'aa' ? 1.00 : 1.80;
    let fReview = 0.05;
    if (metascore >= 4.0 && metascore <= 9.0) {
      fReview = 0.10 + 0.90 * Math.pow((metascore - 4.0) / 5.0, 2.2);
    } else if (metascore > 9.0) {
      fReview = 1.00 + 1.20 * Math.pow(metascore - 9.0, 1.3);
    }

    const fHype = 0.70 + 0.0045 * proj.hype + Math.min(0.35, 0.08 * Math.log10(1 + state.studio.fans));
    const fPrice = salePrice <= refPrice
      ? 1 + 0.35 * ((refPrice - salePrice) / Math.max(1, refPrice))
      : Math.pow(refPrice / salePrice, 2.5);

    // Lợi thế ít cạnh tranh trên VR hoặc năm đầu hệ máy mới
    let kComp = (primaryPlat.is_vr || state.clock.year === primaryPlat.release_year) ? 1.50 : 1.0;
    // Khủng hoảng Game Rác 1983–1984
    if ((state.clock.year === 1983 || state.clock.year === 1984) && primaryPlat.category === 'console' && metascore < 6.5) {
      kComp *= 0.25;
    }

    const totalPotentialUnits = Math.max(200, Math.round(
      era.M_era * activeShareSum * kScale * fReview * fHype * fPrice * kComp * proj.audienceMult
    ));

    const maxSaleWeeks = (metascore >= 9.0 ? 24 : metascore >= 7.5 ? 16 : 10) + proj.extraWeeks;

    const record = {
      id: proj.id,
      title: proj.title,
      year: state.clock.year,
      scale: proj.scale,
      theme: proj.theme,
      genre: proj.genre,
      mechanic: proj.mechanic,
      platformIds: proj.platformIds,
      isVR: primaryPlat.is_vr,
      vrComfort,
      vrRefundRate,
      price: salePrice,
      netMargin: avgNetMargin,
      points: { ...proj.points },
      pillars,
      synergy: synTier,
      bugsAtLaunch: proj.bugs,
      reviews: { PW: Number(PW.toFixed(1)), TB: Number(TB.toFixed(1)), SC: Number(SC.toFixed(1)), GP: Number(GP.toFixed(1)), meta: metascore },
      totalPotentialUnits,
      unitsSold: 0,
      revenueNet: 0,
      weeksOnSale: 0,
      maxSaleWeeks,
      lastWeekUnits: 0,
      easterEgg: proj.easterEgg,
      gotyBoostWeeks: 0,
      banGoty: proj.banGotyFromEra5,
      lockArtAward: proj.lockArtAward,
      awardsWon: []
    };

    state.releasedGames.unshift(record);
    state.activeProject = null;
    state.studio.lastThemeGenre = comboKey;
    state.studio.lastThemeGenreYear = state.clock.year;

    // Cập nhật Fan & Uy tín
    const fanDelta = Math.round(totalPotentialUnits * (metascore >= 7.5 ? 0.04 : -0.01));
    state.studio.fans = Math.max(0, state.studio.fans + fanDelta);
    state.studio.reputation = clamp(state.studio.reputation + Math.round((metascore - 6.5) * 3), 0, 100);

    return record;
  }

  processWeeklySales() {
    const state = this.store.getState();
    const isHoliday = state.clock.month === 11 || state.clock.month === 12;

    for (const g of state.releasedGames) {
      if (g.weeksOnSale >= g.maxSaleWeeks) continue;
      g.weeksOnSale++;

      let units = 0;
      if (g.weeksOnSale === 1) {
        units = Math.round(0.30 * g.totalPotentialUnits * (isHoliday ? 1.35 : 1.0));
      } else {
        const retention = 0.55 + 0.035 * g.reviews.meta;
        let boost = 0;
        if (g.easterEgg && g.weeksOnSale >= 3 && g.weeksOnSale <= 5) {
          boost += 0.45;
          if (g.weeksOnSale === 3) {
            this.bus.emit('TOAST', { text: `Bí mật Easter Egg trong "${g.title}" gây bão mạng! Doanh số tăng +45%!`, kind: 'good' });
          }
        }
        if (g.gotyBoostWeeks > 0) {
          boost += 0.70;
          g.gotyBoostWeeks--;
        }
        units = Math.round(g.lastWeekUnits * retention * (1 + boost));
      }

      g.lastWeekUnits = Math.max(0, units);
      g.unitsSold += g.lastWeekUnits;

      const refundFactor = (g.weeksOnSale <= 4 && g.vrRefundRate > 0) ? (1 - g.vrRefundRate) : 1.0;
      const net = Math.round(g.lastWeekUnits * g.price * g.netMargin * refundFactor);
      g.revenueNet += net;
      state.finance.cash += net;
    }
  }

  runGOTYCeremony() {
    const state = this.store.getState();
    const year = state.clock.year;
    if (year < 1985) return null; // Lễ trao giải mở từ GĐ 2 (1985)

    const era = this.getCurrentEra();
    const eligible = state.releasedGames.filter(g => g.year === year && !g.banGoty);
    const categories = [
      { id: 'goty', name: 'Game of the Year (GOTY)', threshold: 8.6, metric: g => g.reviews.meta, prize: 35000 * era.I_era },
      { id: 'art', name: 'Best Art Direction', threshold: 8.4, metric: g => g.lockArtAward ? 0 : g.pillars.art, prize: 15000 * era.I_era },
      { id: 'design', name: 'Best Game Design', threshold: 8.4, metric: g => g.pillars.design, prize: 15000 * era.I_era },
      { id: 'audio', name: 'Best Soundtrack & Audio', threshold: 8.2, metric: g => g.pillars.audio, prize: 12000 * era.I_era },
      { id: 'indie', name: 'Best Indie Game', threshold: 7.8, metric: g => g.scale === 'indie' ? g.reviews.meta : 0, prize: 15000 * era.I_era },
      { id: 'tech', name: 'Technical Achievement', threshold: 8.5, metric: g => g.bugsAtLaunch <= 5 ? g.reviews.TB : 0, prize: 18000 * era.I_era }
    ];
    if (year >= 2016) {
      categories.push({ id: 'vr', name: 'Best VR / AR Game', threshold: 7.6, metric: g => g.isVR ? g.reviews.meta : 0, prize: 20000 * era.I_era });
    }

    const results = [];
    for (const cat of categories) {
      const rivalScore = Number((cat.threshold + Math.random() * 0.9).toFixed(1));
      const rivalName = this.data.rivalStudios[Math.floor(Math.random() * this.data.rivalStudios.length)];

      let bestGame = null;
      let bestScore = 0;
      for (const g of eligible) {
        const s = cat.metric(g);
        if (s > bestScore) { bestScore = s; bestGame = g; }
      }

      if (bestGame && bestScore >= rivalScore) {
        bestGame.awardsWon.push(cat.name);
        bestGame.gotyBoostWeeks = Math.max(bestGame.gotyBoostWeeks, 8);
        bestGame.maxSaleWeeks = Math.max(bestGame.maxSaleWeeks, bestGame.weeksOnSale + 8);
        state.studio.gotyTrophies++;
        state.finance.cash += Math.round(cat.prize);
        state.studio.fans += Math.round(5000 * era.I_era);
        results.push({ category: cat.name, winner: `${bestGame.title} (Studio của bạn!)`, playerWon: true, prize: Math.round(cat.prize) });
      } else {
        results.push({ category: cat.name, winner: `Siêu phẩm của ${rivalName} (${rivalScore}/10)`, playerWon: false, prize: 0 });
      }
    }

    state.gotyHistory.unshift({ year, results });
    return { year, results };
  }
}