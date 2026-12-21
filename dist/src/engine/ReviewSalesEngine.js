// src/engine/ReviewSalesEngine.js (v3.2.3 — Siết trần điểm Review theo Bậc 6.8→10.0 + Loại bản Port khỏi GOTY + Ghi chú toàn diện)
import { HEADCOUNT_RULES } from './ProjectEngine.js';

const RANK_SCORE_MAP = { F: 1, E: 2, D: 3, C: 4, B: 5, A: 6, S: 7 };
const RANK_CAP_CURVE = { 1: 6.8, 2: 7.4, 3: 8.0, 4: 8.6, 5: 9.2, 6: 9.7, 7: 10.0 };

const COMBO_SCORE_CAP = {
  clash: 7.0,
  neutral: 8.8,
  good: 9.5,
  gold: 10.0,
  cult_classic: 10.0
};

export class ReviewSalesEngine {
  constructor(store, data, market, bus) {
    this.store = store;
    this.data = data;
    this.market = market;
    this.bus = bus;
    this.pendingNominations = null;
  }

  _addNote(text, kind = 'info') {
    const state = this.store.getState();
    if (!Array.isArray(state.logs)) state.logs = [];
    const c = state.clock;
    state.logs.unshift({
      time: `${c.year} • T${c.month}/W${c.week}`,
      kind,
      text
    });
    if (state.logs.length > 150) state.logs.length = 150;
    this.bus.emit('LOG_UPDATED', state.logs);
  }

  getCurrentEra() {
    const state = this.store.getState();
    return this.data.erasConfig.eras[state.clock.eraIndex] || this.data.erasConfig.eras[0];
  }

  _clamp(v, min, max) {
    return Math.max(min, Math.min(max, v));
  }

  _round1(v) {
    return Math.round(v * 10) / 10;
  }

  _getTeamRankCap(staff) {
    if (!staff || !staff.length) return 6.8;
    const avgRank = staff.reduce((sum, s) => sum + (RANK_SCORE_MAP[s.rank] || 2), 0) / staff.length;
    const low = Math.max(1, Math.min(7, Math.floor(avgRank)));
    const high = Math.max(1, Math.min(7, Math.ceil(avgRank)));
    const t = avgRank - low;
    const cap = RANK_CAP_CURVE[low] + (RANK_CAP_CURVE[high] - RANK_CAP_CURVE[low]) * t;
    return this._round1(cap);
  }

  _evaluateCombo(proj) {
    const combos = this.data.combosConfig.known_combos || [];
    const match = combos.find(c =>
      c.theme === proj.theme &&
      c.genre === proj.genre &&
      c.mechanic === proj.mechanic
    );

    let tier = match ? match.tier : 'neutral';
    const key = `${proj.theme} + ${this.data.genresMap.get(proj.genre)?.name || proj.genre} + ${proj.mechanic}`;

    if (tier === 'clash' && match?.cult_classic_eligible && Math.random() < 0.25) {
      tier = 'cult_classic';
    }

    const mult = this.data.combosConfig.synergy_multipliers[tier] || 1.0;
    const vrBonus = match?.vr_bonus || 0;
    const modeBonus = (match?.preferredModes && match.preferredModes.includes(proj.playMode || 'offline')) ? 0.04 : 0;

    return { tier, mult: mult + modeBonus, vrBonus, key };
  }

  getRecommendedPrice(scale, eraObj = null) {
    const era = eraObj || this.getCurrentEra();
    let alpha;
    if (era.index === 0) {
      alpha = scale === 'aaa' ? 1.85 : (scale === 'aa' ? 1.45 : 1.0);
    } else {
      alpha = scale === 'indie' ? 0.40 : (scale === 'aa' ? 0.70 : 1.0);
    }
    return Math.max(5, Math.round(era.P_era * alpha));
  }

  releaseProject(price) {
    const state = this.store.getState();
    const proj = state.activeProject;
    if (!proj) return null;

    const era = this.getCurrentEra();
    const rule = HEADCOUNT_RULES[proj.scale] || HEADCOUNT_RULES.indie;
    const genreObj = this.data.genresMap.get(proj.genre) || { weights: { code: 0.25, art: 0.25, design: 0.35, audio: 0.15 } };
    const primaryPlat = this.data.platformsMap.get(proj.platformIds[0]);

    const combo = this._evaluateCombo(proj);
    state.studio.discoveredCombos[combo.key] = combo.tier;

    const sequelBarMult = proj.isSequel ? 1.08 : 1.0;
    const targetPoints = era.T_era * rule.scaleFactor * sequelBarMult;
    const weightedPoints =
      proj.points.code * (genreObj.weights.code || 0.25) +
      proj.points.art * (genreObj.weights.art || 0.25) +
      proj.points.design * (genreObj.weights.design || 0.35) +
      proj.points.audio * (genreObj.weights.audio || 0.15);

    const ratio = (weightedPoints * 3.6 * combo.mult) / Math.max(1, targetPoints);
    const baseScore = this._clamp(3.2 + ratio * 5.8, 1.5, 10.0);

    const hasStrictQa = proj.platformIds.some(pid => !!this.data.platformsMap.get(pid)?.strict_qa);
    const bugPenalty = Math.min(3.5, proj.bugs * (hasStrictQa ? 0.16 : 0.11));
    const isVR = proj.platformIds.some(pid => !!this.data.platformsMap.get(pid)?.is_vr);
    const vrComfort = isVR ? this._clamp(Math.round(78 + (proj.vrComfortDelta || 0) - proj.bugs * 1.4), 10, 100) : 100;
    const vrRefundRate = (isVR && vrComfort < 60) ? 0.20 : 0;

    const rankCap = this._getTeamRankCap(state.staff);
    const comboCap = COMBO_SCORE_CAP[combo.tier] ?? 8.8;
    const effectiveCap = Math.min(rankCap, comboCap);

    const applyCap = (val) => this._round1(this._clamp(val, 1.0, effectiveCap));

    const sequelPwBonus = (proj.isSequel && proj.isUpgradedSequel) ? 0.3 : 0;
    const sequelGpDelta = proj.isSequel
      ? (proj.isMilking ? -1.0 : (proj.isAnticipatedSequel ? 0.2 : 0))
      : 0;

    const pwRaw = baseScore + (proj.pitchMods.PW || 0) + sequelPwBonus + (proj.points.design / Math.max(1, targetPoints)) * 1.6 - bugPenalty * 0.35;
    const tbRaw = baseScore + (proj.pitchMods.TB || 0) + ((proj.points.code + proj.points.art) / Math.max(1, targetPoints * 2)) * 1.5 - bugPenalty;
    const scRaw = baseScore + (proj.pitchMods.SC || 0) + (proj.points.audio / Math.max(1, targetPoints)) * 2.0 - bugPenalty * 0.2;
    let gpRaw = baseScore + (proj.pitchMods.GP || 0) + sequelGpDelta + (proj.hype / 100) * 0.8 + (isVR ? combo.vrBonus * 5 : 0) - bugPenalty * 0.5;

    const PW = applyCap(pwRaw);
    const TB = applyCap(tbRaw);
    const SC = applyCap(scRaw);
    let GP = applyCap(gpRaw);
    let meta = this._round1(Math.min(effectiveCap, (PW + TB + SC + GP) / 4));

    let overhypeBacklash = false;
    if ((proj.hype || 0) >= 85 && meta < 7.0) {
      overhypeBacklash = true;
      GP = applyCap(gpRaw - 0.5);
      meta = this._round1(Math.min(effectiveCap, (PW + TB + SC + GP) / 4));
    }

    let capReason = '';
    const rawAvg = (pwRaw + tbRaw + scRaw + gpRaw) / 4;
    if (rawAvg > effectiveCap + 0.05) {
      if (rankCap <= comboCap) {
        capReason = `Chạm trần Hạng nhân sự (${rankCap}/10) — Nâng bậc đội ngũ lên C/B/A/S để vượt mốc này!`;
      } else {
        capReason = `Chạm trần Tổ hợp ${combo.tier.toUpperCase()} (${comboCap}/10) — Tìm Combo GOLD để mở khóa 10/10!`;
      }
    }

    let combinedShare = 0;
    let avgNetMargin = 0;

    for (const pid of proj.platformIds) {
      const plat = this.data.platformsMap.get(pid);
      const share = state.market.platformShares[pid] || 0.05;
      const leg = this.market.getLegacyInfo(pid, state.clock.year, proj.platformIds.length > 1);
      combinedShare += share * (1 - leg.decay);
      avgNetMargin += (plat?.net_margin || 0.35);
    }
    avgNetMargin /= proj.platformIds.length;
    combinedShare = Math.min(0.95, Math.max(0.03, combinedShare));

    const recPrice = this.getRecommendedPrice(proj.scale, era);
    const priceRatio = price / recPrice;

    let priceMult = 1.0;
    if (priceRatio <= 1.0) {
      priceMult = Math.min(1.85, 1 + (1 - priceRatio) * 1.35);
    } else {
      const elasticity = meta >= 8.5 ? 0.85 : meta >= 7.5 ? 1.25 : 1.90;
      priceMult = Math.max(0.20, Math.pow(recPrice / price, elasticity));
    }

    const scoreFactor = Math.pow(Math.max(0.2, meta / 7.5), 2.2);
    const hypeFactor = 0.75 + (proj.hype / 100) * 0.85;
    const fanFactor = 1 + Math.min(0.6, Math.log10(1 + state.studio.fans) * 0.12);
    const scaleMarketMult = era.index === 0
      ? (proj.scale === 'aaa' ? 2.50 : proj.scale === 'aa' ? 1.75 : 1.0)
      : (proj.scale === 'aaa' ? 1.35 : proj.scale === 'aa' ? 0.98 : 0.50);

    const totalPotentialUnits = Math.max(
      150,
      Math.round(era.M_era * combinedShare * scoreFactor * hypeFactor * fanFactor * priceMult * scaleMarketMult * (proj.audienceMult || 1.0))
    );

    const salesWeeks = 10 + (proj.extraWeeks || 0) + (meta >= 8.5 ? 4 : 0);

    const record = {
      id: proj.id,
      rootGameId: proj.rootGameId || proj.id,
      franchiseId: proj.franchiseId || proj.id,
      sequelNumber: proj.sequelNumber || 1,
      isSequel: !!proj.isSequel,
      isMilking: !!proj.isMilking,
      isPortFrom: !!proj.isPortFrom,
      marketingSpend: proj.marketingSpend || 0,
      overhypeBacklash,
      title: proj.title,
      year: state.clock.year,
      scale: proj.scale,
      theme: proj.theme,
      genre: proj.genre,
      mechanic: proj.mechanic,
      mechanicId: proj.mechanicId,
      playMode: proj.playMode || 'offline',
      platformIds: [...proj.platformIds],
      points: { ...proj.points },
      price,
      avgNetMargin,
      reviews: { PW, TB, SC, GP, meta },
      synergy: combo.tier,
      bugsAtLaunch: proj.bugs,
      isVR,
      vrComfort,
      vrRefundRate,
      easterEgg: !!proj.easterEgg,
      banGotyFromEra5: !!proj.banGotyFromEra5,
      lockArtAward: !!proj.lockArtAward,
      rankCap,
      comboCap,
      capReason,
      devWeeks: proj.weeksElapsed || proj.totalWeeks || 0,
      totalPotentialUnits,
      unitsSold: 0,
      fansGained: 0,
      revenueNet: 0,
      salesWeeksTotal: salesWeeks,
      salesWeeksElapsed: 0,
      onSale: true,
      awardsWon: []
    };

    state.releasedGames.unshift(record);
    state.activeProject = null;

    let repDelta = meta >= 8.5 ? 8 : meta >= 7.0 ? 4 : meta < 5.0 ? -5 : 1;
    if (overhypeBacklash) repDelta -= 4;
    if (proj.isMilking) repDelta -= 2;
    state.studio.reputation = this._clamp(state.studio.reputation + repDelta, 0, 100);

    this._addNote(
      `📢 Phát hành "${record.title}": Điểm ${meta}/10 (PW:${PW} • TB:${TB} • SC:${SC} • GP:${GP}) • Tổ hợp ${record.synergy.toUpperCase()} • Giá $${price}.`,
      meta >= 8.0 ? 'good' : meta < 6.0 ? 'warn' : 'info'
    );

    this.bus.emit('STATE_CHANGED', state);
    return record;
  }

  processWeeklySales() {
    const state = this.store.getState();
    for (const g of state.releasedGames) {
      if (!g.onSale) continue;

      g.salesWeeksElapsed++;
      const t = g.salesWeeksElapsed;
      const totalW = g.salesWeeksTotal || 10;

      let weight = Math.exp(-0.32 * (t - 1));
      if (g.easterEgg && t === 3) weight *= 1.45;

      const normSum = 3.4;
      let weekUnits = Math.round((g.totalPotentialUnits * weight) / normSum);
      const remaining = Math.max(0, g.totalPotentialUnits - g.unitsSold);
      weekUnits = Math.min(remaining, Math.max(0, weekUnits));

      if (weekUnits > 0) {
        const effectiveUnits = Math.round(weekUnits * (1 - (g.vrRefundRate || 0)));
        const netRev = Math.round(effectiveUnits * g.price * (g.avgNetMargin || 0.35));
        g.unitsSold += effectiveUnits;
        g.revenueNet += netRev;
        state.finance.cash += netRev;

        const meta = g.reviews?.meta || 0;
        const fanRate = meta >= 8.5 ? 0.14 : meta >= 7.5 ? 0.08 : meta >= 6.5 ? 0.04 : meta >= 5.0 ? 0.01 : 0;
        const weekFans = Math.round(effectiveUnits * fanRate);
        if (weekFans > 0) {
          state.studio.fans += weekFans;
          g.fansGained = (g.fansGained || 0) + weekFans;
        }
      }

      if (g.salesWeeksElapsed >= totalW || g.unitsSold >= g.totalPotentialUnits) {
        g.onSale = false;
        this._addNote(
          `💰 Tổng kết bán hàng "${g.title}": ${g.unitsSold.toLocaleString()} bản • Doanh thu ròng +$${g.revenueNet.toLocaleString()} • +${(g.fansGained || 0).toLocaleString()} Người hâm mộ.`,
          g.revenueNet >= 20000 ? 'good' : 'info'
        );
      }
    }
  }

  prepareGOTYNominations() {
    const state = this.store.getState();
    const year = state.clock.year;
    const era = this.getCurrentEra();

    // Chỉ xét đề cử cho game phát hành mới (bản gốc & Sequel) trong năm; loại hoàn toàn bản Chuyển hệ (Port) dù cùng năm hay khác năm
    const yearGames = state.releasedGames.filter(g =>
      g.year === year &&
      !g.isPortFrom &&
      (!g.rootGameId || g.rootGameId === g.id)
    );

    const categories = [
      { name: 'Game of the Year', key: 'meta', prize: Math.round(18000 * era.I_era), fanBoostPct: 0.25, minFans: Math.round(1500 * era.I_era) },
      { name: 'Lối chơi Xuất sắc nhất', key: 'PW', prize: Math.round(8500 * era.I_era), fanBoostPct: 0.15, minFans: Math.round(800 * era.I_era) },
      { name: 'Đồ họa & Kỹ thuật Xuất sắc', key: 'TB', prize: Math.round(8500 * era.I_era), fanBoostPct: 0.12, minFans: Math.round(650 * era.I_era) },
      { name: 'Âm thanh & Cốt truyện Xuất sắc', key: 'SC', prize: Math.round(8500 * era.I_era), fanBoostPct: 0.10, minFans: Math.round(550 * era.I_era) }
    ];

    const rivals = this.data.rivalStudios || ['NintenCore', 'PolySoft', 'ValveWave', 'RockForge'];
    const nominations = categories.map(cat => {
      const contenders = [];

      for (const g of yearGames) {
        if (cat.key === 'meta' && g.banGotyFromEra5) continue;
        if (cat.key === 'TB' && g.lockArtAward) continue;
        contenders.push({
          gameId: g.id,
          name: g.title,
          studio: state.studio.name,
          isPlayer: true,
          score: g.reviews[cat.key]
        });
      }

      const rivalBase = 7.4 + Math.min(1.1, era.index * 0.18);
      for (let i = 0; i < 3; i++) {
        const studio = rivals[(year + i * 2 + cat.name.length) % rivals.length];
        const rScore = this._round1(this._clamp(rivalBase + (Math.random() * 1.8 - 0.3), 6.5, 9.6));
        contenders.push({
          gameId: null,
          name: `${studio.split(' ')[0]} Chronicles ${year}`,
          studio,
          isPlayer: false,
          score: rScore
        });
      }

      contenders.sort((a, b) => b.score - a.score);
      return {
        category: cat.name,
        prize: cat.prize,
        fanBoostPct: cat.fanBoostPct,
        minFans: cat.minFans,
        contenders: contenders.slice(0, 4)
      };
    });

    this.pendingNominations = { year, nominations };
    return this.pendingNominations;
  }

  runGOTYCeremony() {
    const state = this.store.getState();
    const year = state.clock.year;
    const data = (this.pendingNominations && this.pendingNominations.year === year)
      ? this.pendingNominations
      : this.prepareGOTYNominations();

    const era = this.getCurrentEra();
    const ceremonyBaseFans = state.studio.fans || 0;

    const results = data.nominations.map(nom => {
      const sorted = [...nom.contenders].sort((a, b) => (b.score + Math.random() * 0.3) - (a.score + Math.random() * 0.3));
      const winner = sorted[0];
      const runnerUps = sorted.slice(1).map(c => `${c.name} (${c.score})`);
      const fanBoostPct = nom.fanBoostPct || 0.10;
      let fansGained = 0;

      if (winner.isPlayer) {
        state.finance.cash += nom.prize;
        state.studio.gotyTrophies++;
        state.studio.reputation = this._clamp(state.studio.reputation + 6, 0, 100);

        const rawPctGain = Math.round(ceremonyBaseFans * fanBoostPct);
        const eraAwardCap = Math.round(era.M_era * 0.50 * (fanBoostPct / 0.25));
        fansGained = Math.max(Math.round(nom.minFans || 0), Math.min(eraAwardCap, rawPctGain));
        state.studio.fans += fansGained;

        const game = state.releasedGames.find(g => g.id === winner.gameId);
        if (game && !game.awardsWon.includes(nom.category)) {
          game.awardsWon.push(nom.category);
        }
        const pctLabel = Math.round(fanBoostPct * 100);
        this._addNote(
          `🏆 Thắng giải "${nom.category}" năm ${year} với "${winner.name}" (+$${nom.prize.toLocaleString()} • +${pctLabel}% Người hâm mộ: +${fansGained.toLocaleString()} fan)!`,
          'good'
        );
      }

      return {
        category: nom.category,
        winnerTitle: winner.name,
        winnerStudio: winner.studio,
        playerWon: winner.isPlayer,
        runnerUps,
        prize: winner.isPlayer ? nom.prize : 0,
        fanBoostPct,
        fansGained
      };
    });

    const ceremony = { year, results };
    state.gotyHistory.unshift(ceremony);
    this.pendingNominations = null;
    this.bus.emit('STATE_CHANGED', state);
    return ceremony;
  }
}