// src/engine/ReviewSalesEngine.js (v2.1 — Cộng hưởng 4 chiều Chủ đề + Thể loại + Cơ chế + Chế độ chơi & Tối ưu doanh số)
import { HEADCOUNT_RULES } from './ProjectEngine.js';

const clamp = (v, min, max) => Math.max(min, Math.min(max, v));

const RIVAL_GAME_TITLES = [
  'Chrono Blade', 'Iron Vanguard', 'Starlight Odyssey', 'Shadow Protocol',
  'Neon Syndicate', 'Crystal Realms', 'Apex Horizon', 'Crimson Tide',
  'Echoes of Dawn', 'Turbo Drift', 'Mystic Forge', 'Solaris Zero'
];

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
    const rule = HEADCOUNT_RULES[proj.scale] || HEADCOUNT_RULES.indie;
    const genreObj = this.data.genresMap.get(proj.genre);
    const primaryPlat = this.data.platformsMap.get(proj.platformIds[0]);
    const playModeId = proj.playMode || 'offline';
    const modeObj = this.data.playModesMap?.get(playModeId) || { id: 'offline', name: 'Offline (Chơi đơn)' };

    const pillars = {};
    for (const key of ['code', 'art', 'design', 'audio']) {
      const expected = era.T_era * rule.scaleFactor * genreObj.weights[key];
      pillars[key] = clamp(10 * Math.pow(Math.max(0.01, proj.points[key] / expected), 0.65), 1.0, 10.0);
    }

    const hasQualArt = state.staff.some(s => s.certifiedTechs.includes(primaryPlat.req_gfx_tech));
    if (!hasQualArt) pillars.art = Math.min(4.5, pillars.art);

    // Đánh giá cộng hưởng 4 chiều: Chủ đề + Thể loại + Cơ chế + Chế độ chơi
    const comboMatch = this.data.combosConfig.known_combos.find(
      c => c.theme === proj.theme && c.genre === proj.genre && c.mechanic === proj.mechanic
    );
    let synTier = comboMatch ? comboMatch.tier : 'neutral';
    let kSyn = this.data.combosConfig.synergy_multipliers[synTier] || 1.0;

    if (synTier === 'clash' && pillars.design >= 8.2 && Math.random() < 0.25) {
      synTier = 'cult_classic';
      kSyn = this.data.combosConfig.synergy_multipliers.cult_classic;
    }

    // Thưởng/Phạt khớp Chế độ chơi (Offline / LAN / Online / Hybrid) với Thể loại & Combo
    let modeSalesBonus = 1.0;
    if (comboMatch?.preferredModes) {
      if (comboMatch.preferredModes.includes(playModeId)) {
        kSyn += 0.05;
        modeSalesBonus = 1.18;
      } else if (genreObj.idealModes && !genreObj.idealModes.includes(playModeId)) {
        kSyn -= 0.06;
        modeSalesBonus = 0.85;
      }
    } else if (genreObj.idealModes) {
      if (genreObj.idealModes.includes(playModeId)) {
        kSyn += 0.03;
        modeSalesBonus = 1.08;
      } else {
        kSyn -= 0.07;
        modeSalesBonus = 0.82;
      }
    }

    // Online / Hybrid hưởng lợi thêm ở kỷ nguyên Internet phát triển mạnh (GĐ 4 trở đi)
    if ((playModeId === 'online' || playModeId === 'hybrid') && era.index >= 3) {
      modeSalesBonus *= 1.10;
    }

    if (primaryPlat.is_vr && comboMatch?.vr_bonus) kSyn += comboMatch.vr_bonus;

    const wikiLabel = `${proj.theme} + ${genreObj.name} + ${proj.mechanic} [${modeObj.name}]`;
    state.studio.discoveredCombos[wikiLabel] = synTier;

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

    // Cùng Chủ đề + Thể loại nhưng khác chế độ chơi (Offline vs Online/LAN/Hybrid) KHÔNG bị phạt trùng lặp
    const comboKey = `${proj.theme}|${proj.genre}|${playModeId}`;
    const repeatPenalty = (state.studio.lastThemeGenre === comboKey && state.clock.year - state.studio.lastThemeGenreYear < 2) ? 0.6 : 0;
    const alpha = proj.scale === 'indie' ? (era.index === 0 ? 1.0 : 0.40) : (proj.scale === 'aa' ? 0.70 : 1.0);
    const refPrice = Math.round(era.P_era * alpha);
    const overpricePenalty = salePrice > refPrice * 1.35 ? 1.0 : 0;

    const noise = () => (Math.random() * 0.4 - 0.2);

    const PW = clamp((0.50 * pillars.design + 0.25 * pillars.code + 0.15 * pillars.art + 0.10 * pillars.audio) * kSyn + proj.pitchMods.PW - 0.5 * bugPenalty + noise(), 1.0, 10.0);
    const TB = clamp((0.45 * pillars.art + 0.40 * pillars.code + 0.10 * pillars.design + 0.05 * pillars.audio) + proj.pitchMods.TB - 1.4 * bugPenalty - oldGenPenalty - vrPenalty + noise(), 1.0, 10.0);
    const SC = clamp((0.45 * pillars.design + 0.35 * pillars.audio + 0.15 * pillars.art + 0.05 * pillars.code) * Math.sqrt(Math.max(0.5, kSyn)) + proj.pitchMods.SC - 0.3 * bugPenalty + noise(), 1.0, 10.0);
    const GP = clamp((0.35 * pillars.design + 0.30 * pillars.art + 0.20 * pillars.code + 0.15 * pillars.audio) * kSyn + proj.pitchMods.GP - 0.8 * bugPenalty - repeatPenalty - overpricePenalty + noise(), 1.0, 10.0);
    const metascore = Number(((PW + TB + SC + GP) / 4).toFixed(1));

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

    let kComp = (primaryPlat.is_vr || state.clock.year === primaryPlat.release_year) ? 1.50 : 1.0;
    if ((state.clock.year === 1983 || state.clock.year === 1984) && primaryPlat.category === 'console' && metascore < 6.5) {
      kComp *= 0.25;
    }

    const comboSalesBoost = synTier === 'gold' ? 1.25 : synTier === 'cult_classic' ? 1.32 : synTier === 'good' ? 1.10 : synTier === 'clash' ? 0.85 : 1.0;

    const totalPotentialUnits = Math.max(200, Math.round(
      era.M_era * activeShareSum * kScale * fReview * fHype * fPrice * kComp * proj.audienceMult * comboSalesBoost * modeSalesBonus
    ));

    const maxSaleWeeks = (metascore >= 9.0 ? 20 : metascore >= 7.5 ? 14 : 9) + (proj.extraWeeks || 0);

    const record = {
      id: proj.id,
      title: proj.title,
      year: state.clock.year,
      scale: proj.scale,
      theme: proj.theme,
      genre: proj.genre,
      mechanic: proj.mechanic,
      mechanicId: proj.mechanicId || null,
      playMode: playModeId,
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
        units = Math.round(0.32 * g.totalPotentialUnits * (isHoliday ? 1.35 : 1.0));
      } else {
        const modeRetentionBonus = (g.playMode === 'online' || g.playMode === 'hybrid') ? 0.04 : 0;
        const retention = Math.min(0.85, 0.42 + 0.032 * g.reviews.meta + modeRetentionBonus);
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

  _buildCategoriesForYear(year) {
    const era = this.getCurrentEra();
    const isDebutYear = year === 1977;

    const cats = [
      {
        id: 'goty',
        name: 'Game of the Year (GOTY)',
        baseThreshold: isDebutYear ? 8.8 : 8.4 + era.index * 0.15,
        nomMinScore: isDebutYear ? 8.2 : 7.5,
        metric: g => {
          if (isDebutYear) return 0;
          const scaleBonus = g.scale === 'aaa' ? 0.35 : g.scale === 'aa' ? 0.15 : -0.35;
          return clamp(g.reviews.meta + scaleBonus, 1.0, 10.0);
        },
        prize: Math.round(35000 * era.I_era)
      },
      {
        id: 'art',
        name: 'Best Art Direction',
        baseThreshold: 8.3 + era.index * 0.14,
        nomMinScore: 7.4,
        metric: g => g.lockArtAward ? 0 : g.pillars.art,
        prize: Math.round(15000 * era.I_era)
      },
      {
        id: 'design',
        name: 'Best Game Design',
        baseThreshold: 8.3 + era.index * 0.14,
        nomMinScore: 7.4,
        metric: g => g.pillars.design,
        prize: Math.round(15000 * era.I_era)
      },
      {
        id: 'audio',
        name: 'Best Soundtrack & Audio',
        baseThreshold: 8.2 + era.index * 0.14,
        nomMinScore: 7.3,
        metric: g => g.pillars.audio,
        prize: Math.round(12000 * era.I_era)
      },
      {
        id: 'indie',
        name: 'Best Indie Game',
        baseThreshold: 8.2 + era.index * 0.12,
        nomMinScore: 7.3,
        metric: g => g.scale === 'indie' ? g.reviews.meta : 0,
        prize: Math.round(15000 * era.I_era)
      },
      {
        id: 'tech',
        name: 'Technical Achievement',
        baseThreshold: 8.4 + era.index * 0.15,
        nomMinScore: 7.5,
        metric: g => g.bugsAtLaunch <= 6 ? g.reviews.TB : g.reviews.TB - 1.8,
        prize: Math.round(18000 * era.I_era)
      }
    ];

    if (year >= 2016) {
      cats.push({
        id: 'vr',
        name: 'Best VR / AR Game',
        baseThreshold: 8.4,
        nomMinScore: 7.5,
        metric: g => g.isVR ? g.reviews.meta : 0,
        prize: Math.round(20000 * era.I_era)
      });
    }

    return cats;
  }

  _pickRivalGame(year, catIdx, slotIdx) {
    const studio = this.data.rivalStudios[(year * 7 + catIdx * 3 + slotIdx) % this.data.rivalStudios.length];
    const titleBase = RIVAL_GAME_TITLES[(year * 5 + catIdx * 4 + slotIdx * 2) % RIVAL_GAME_TITLES.length];
    const suffix = year >= 2000 && slotIdx === 0 ? ` ${((year - 2000) % 5) + 2}` : '';
    return { studio, gameTitle: `${titleBase}${suffix}` };
  }

  prepareGOTYNominations() {
    const state = this.store.getState();
    const year = state.clock.year;
    const era = this.getCurrentEra();
    const cats = this._buildCategoriesForYear(year);
    const eligible = state.releasedGames.filter(g => g.year === year && !g.banGoty);

    const nominations = cats.map((cat, cIdx) => {
      const rival1 = this._pickRivalGame(year, cIdx, 0);
      const rival2 = this._pickRivalGame(year, cIdx, 1);

      const wave1 = ((year * 3 + cIdx * 5) % 9) * 0.1;
      const wave2 = ((year * 5 + cIdx * 3) % 7) * 0.1;
      const score1 = Number(clamp(cat.baseThreshold + wave1 + era.index * 0.06, 8.2, 9.9).toFixed(1));
      const score2 = Number(clamp(score1 - 0.2 - (cIdx % 3) * 0.1, 7.8, 9.6).toFixed(1));

      let bestPlayerGame = null;
      let bestPlayerScore = 0;
      for (const g of eligible) {
        const s = Number(cat.metric(g).toFixed(1));
        if (s > bestPlayerScore) { bestPlayerScore = s; bestPlayerGame = g; }
      }

      const contenders = [
        { name: rival1.gameTitle, studio: rival1.studio, score: score1, isPlayer: false },
        { name: rival2.gameTitle, studio: rival2.studio, score: score2, isPlayer: false }
      ];

      if (bestPlayerGame && bestPlayerScore >= cat.nomMinScore) {
        contenders.push({
          name: bestPlayerGame.title,
          studio: state.studio.name,
          score: bestPlayerScore,
          isPlayer: true,
          gameId: bestPlayerGame.id
        });
      }

      contenders.sort((a, b) => b.score - a.score);

      return { id: cat.id, category: cat.name, prize: cat.prize, contenders };
    });

    state.currentNominations = { year, nominations };
    return state.currentNominations;
  }

  runGOTYCeremony() {
    const state = this.store.getState();
    const year = state.clock.year;
    const era = this.getCurrentEra();

    const nomPack = (state.currentNominations && state.currentNominations.year === year)
      ? state.currentNominations
      : this.prepareGOTYNominations();

    const results = nomPack.nominations.map(nom => {
      const top = nom.contenders[0];
      const runnerUps = nom.contenders.slice(1).map(c => `${c.name} (${c.studio})`);

      if (top && top.isPlayer) {
        const wonGame = state.releasedGames.find(g => g.id === top.gameId);
        if (wonGame) {
          wonGame.awardsWon.push(nom.category);
          wonGame.gotyBoostWeeks = Math.max(wonGame.gotyBoostWeeks, 8);
          wonGame.maxSaleWeeks = Math.max(wonGame.maxSaleWeeks, wonGame.weeksOnSale + 8);
        }
        state.studio.gotyTrophies++;
        state.finance.cash += nom.prize;
        state.studio.fans += Math.round(5000 * era.I_era);

        return {
          category: nom.category,
          winnerTitle: top.name,
          winnerStudio: `${top.studio} (Bạn)`,
          score: top.score,
          runnerUps,
          playerWon: true,
          prize: nom.prize
        };
      }

      return {
        category: nom.category,
        winnerTitle: top ? top.name : 'Unknown Title',
        winnerStudio: top ? top.studio : 'Rival Studio',
        score: top ? top.score : 8.4,
        runnerUps,
        playerWon: false,
        prize: 0
      };
    });

    state.currentNominations = null;
    state.gotyHistory.unshift({ year, results });
    return { year, results };
  }
}