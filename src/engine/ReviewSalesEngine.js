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