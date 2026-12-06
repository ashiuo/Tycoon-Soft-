import { DISTRIBUTION_CHANNELS, PUBLISHER_OFFERS } from '../../data/eras';
import { GENRES } from '../../data/genres';
import { COMPETITOR_SEEDS } from '../../data/names';
import { PLATFORMS } from '../../data/platforms';
import { PRICING_CONFIG } from '../../data/pricingConfig';
import {
  CompanyInfo,
  CompetitorActiveProject,
  CompetitorCompany,
  HistoricalEra,
  IndustryEvent,
  MarketState,
  ReleasedGame,
  SimDate,
} from '../../types';
import { getAvailablePlatforms } from '../history/eraSystem';

let eventSeq = 0;

export function syncMarketEventIdCounter(events: Array<{ id: string }>): void {
  let maxId = eventSeq;
  for (const evt of events) {
    const parts = evt.id.split('_');
    const last = Number(parts[parts.length - 1]);
    if (Number.isFinite(last) && last > maxId) maxId = last;
  }
  eventSeq = maxId;
}

function nextEventId(day: number): string {
  eventSeq += 1;
  return `evt_${day}_${eventSeq}`;
}

function computePlatformShares(year: number): Record<string, number> {
  const active = getAvailablePlatforms(year);
  const totalBase = active.reduce((s, p) => s + p.baseMarketShare, 0) || 1;
  const shares: Record<string, number> = {};
  for (const p of active) {
    shares[p.id] = Number((p.baseMarketShare / totalBase).toFixed(3));
  }
  return shares;
}

function buildCompetitorProject(
  comp: CompetitorCompany,
  year: number,
  hotGenres: string[]
): CompetitorActiveProject {
  const platforms = getAvailablePlatforms(year);
  const plat =
    platforms.sort((a, b) => b.baseMarketShare - a.baseMarketShare)[comp.releasedCount % Math.max(1, platforms.length)] ??
    PLATFORMS[0];
  const genre =
    comp.releasedCount % 3 === 1 && hotGenres.length > 0
      ? (hotGenres[0] as CompetitorCompany['specialtyGenre'])
      : comp.specialtyGenre;
  const targetQuality = Math.min(
    94,
    Math.round(48 + comp.researchLevel * 4.5 + comp.reputation * 0.25 + Math.min(12, comp.staffCount * 0.6))
  );
  return {
    title: `${genre.toUpperCase()} Odyssey ${comp.releasedCount + 1}`,
    genre,
    platformId: plat.id,
    progressPct: 10,
    targetQuality,
    marketingBudget: Math.round(comp.marketingPower * PRICING_CONFIG.market.competitorMarketingPerPower),
  };
}

export function createInitialMarket(year: number, startDay: number): MarketState {
  const genreIdx = year % GENRES.length;
  const hot1 = GENRES[genreIdx].id;
  const hot2 = GENRES[(genreIdx + 3) % GENRES.length].id;
  const cold1 = GENRES[(genreIdx + 6) % GENRES.length].id;

  const competitors: CompetitorCompany[] = COMPETITOR_SEEDS.filter(
    (c) => c.foundedYear <= year + 2
  ).map((seed) => {
    const base: CompetitorCompany = {
      ...seed,
      releasedCount: Math.max(1, Math.floor((year - seed.foundedYear) * 0.6)),
      lastReleaseTitle: null,
      lastReleaseScore: null,
      lastReleaseGenre: null,
      lastReleasePlatformId: null,
      lastReleaseDay: null,
      activeProject: null,
      active: true,
    };
    return {
      ...base,
      activeProject: buildCompetitorProject(base, year, [hot1, hot2]),
    };
  });

  const initialEvent: IndustryEvent = {
    id: nextEventId(startDay),
    day: startDay,
    year,
    month: 1,
    title: `${year} Industry Outlook`,
    description: `Market analysts report strong demand for ${hot1.toUpperCase()} and ${hot2.toUpperCase()} titles.`,
    category: 'trend',
  };

  return {
    trends: {
      hotGenres: [hot1, hot2],
      coldGenres: [cold1],
      platformShares: computePlatformShares(year),
      lastUpdatedDay: startDay,
    },
    competitors,
    events: [initialEvent],
  };
}

export function getCompetitorPressureMultiplier(
  game: ReleasedGame,
  market: MarketState,
  currentDay: number
): number {
  let pressure = 1.0;
  for (const comp of market.competitors) {
    if (!comp.active || comp.lastReleaseDay === null || comp.lastReleaseScore === null) continue;
    const daysSinceCompRelease = currentDay - comp.lastReleaseDay;
    if (daysSinceCompRelease < 0 || daysSinceCompRelease > 70) continue;

    const sameGenre = comp.lastReleaseGenre === game.primaryGenre;
    const samePlatform = comp.lastReleasePlatformId === game.platformId;
    if (sameGenre && samePlatform && comp.lastReleaseScore >= 7.0) {
      pressure *= 0.82;
    } else if ((sameGenre || samePlatform) && comp.lastReleaseScore >= 7.5) {
      pressure *= 0.92;
    }
  }
  return Math.max(0.65, Number(pressure.toFixed(3)));
}

export function calculateWeeklyGameSales(
  game: ReleasedGame,
  weekNumberFromLaunch: number,
  market: MarketState,
  era: HistoricalEra,
  company: CompanyInfo,
  currentDay = game.releaseDay + weekNumberFromLaunch * 7
): { units: number; netRevenue: number } {
  const platform = PLATFORMS.find((p) => p.id === game.platformId);
  const platformShare = market.trends.platformShares[game.platformId] ?? 0.25;
  const platformRoyalty = platform?.royaltyRate ?? 0.12;

  const distDef = DISTRIBUTION_CHANNELS.find((d) => d.id === game.distributionChannel);
  const pubOffer = PUBLISHER_OFFERS.find((p) => p.id === game.publisherId);
  const distCut = distDef?.revenueCut ?? 0.12;
  const pubRoyalty = pubOffer?.royaltyShare ?? 0;

  // Quality & Review driver (exponential reward for hit games >= 7.5)
  const reviewFactor = Math.pow(Math.max(0.2, game.reviewScore / 6.5), 1.9);

  // Genre trend modifier
  let genreDemand = 1.0;
  if (market.trends.hotGenres.includes(game.primaryGenre)) genreDemand = 1.38;
  else if (market.trends.coldGenres.includes(game.primaryGenre)) genreDemand = 0.72;

  // Competitor rivalry pressure in matching genre/platform windows
  const competitionMod = getCompetitorPressureMultiplier(game, market, currentDay);

  // Price elasticity relative to era/platform standard
  const idealPrice =
    era.startYear >= 2010 && platform?.category === 'mobile'
      ? PRICING_CONFIG.market.idealMobileRetailPrice
      : PRICING_CONFIG.market.idealStandardRetailPrice;
  const priceRatio = game.retailPrice / idealPrice;
  const priceElasticity =
    priceRatio <= 1
      ? 1 + (1 - priceRatio) * 0.35
      : Math.max(0.25, 1 / Math.pow(priceRatio, 1.4));

  // Hype + Reputation + Fans + Distribution + Publisher reach
  const channelReach = (distDef?.reachMultiplier ?? 1.0) * (pubOffer?.reachMultiplier ?? 1.0);
  const reach =
    (1 + game.hypeAtLaunch / 55 + company.reputation / 70 + Math.min(1.5, company.fans / 40000)) *
    channelReach;

  // Decay over 10 weeks (week 0 = launch surge)
  const decay = Math.exp(-0.34 * weekNumberFromLaunch);

  const baseWeeklyUnits = PRICING_CONFIG.market.baseWeeklyUnits * era.marketSizeMultiplier * (0.65 + platformShare * 1.4);
  const units = Math.max(
    12,
    Math.round(
      baseWeeklyUnits * reviewFactor * genreDemand * competitionMod * priceElasticity * reach * decay
    )
  );

  const gross = units * game.retailPrice;
  const afterPlatformAndStore = gross * Math.max(0.2, 1 - platformRoyalty - distCut);
  const netRevenue = Math.round(afterPlatformAndStore * (1 - pubRoyalty));

  return { units, netRevenue };
}

export interface PublisherAdvanceWriteOff {
  gameId: string;
  title: string;
  amount: number;
}

export function stepMarketWeekly(
  market: MarketState,
  releasedGames: ReleasedGame[],
  date: SimDate,
  era: HistoricalEra,
  company: CompanyInfo
): {
  market: MarketState;
  releasedGames: ReleasedGame[];
  weeklyRevenue: number;
  fansGained: number;
  advanceWriteOffs: PublisherAdvanceWriteOff[];
} {
  let weeklyRevenue = 0;
  let fansGained = 0;
  const advanceWriteOffs: PublisherAdvanceWriteOff[] = [];

  const updatedGames = releasedGames.map((game) => {
    if (game.activeWeeksRemaining <= 0) return game;

    const weekIdx = game.weeklySalesHistory.length;
    const { units, netRevenue } = calculateWeeklyGameSales(
      game,
      weekIdx,
      market,
      era,
      company,
      date.totalDays
    );
    weeklyRevenue += netRevenue;
    if (game.reviewScore >= 7.2) {
      const distDef = DISTRIBUTION_CHANNELS.find((d) => d.id === game.distributionChannel);
      fansGained += Math.round(units * 0.08 * (distDef?.fanRetentionBonus ?? 1.0));
    }

    const nextWeeksRemaining = game.activeWeeksRemaining - 1;
    const remainingAdvance = game.publisherAdvanceRemaining ?? 0;
    let nextAdvanceRemaining = remainingAdvance;
    if (nextWeeksRemaining === 0 && remainingAdvance > 0) {
      advanceWriteOffs.push({
        gameId: game.id,
        title: game.title,
        amount: remainingAdvance,
      });
      nextAdvanceRemaining = 0;
    }

    return {
      ...game,
      unitsSold: game.unitsSold + units,
      totalRevenue: game.totalRevenue + netRevenue,
      weeklySalesHistory: [...game.weeklySalesHistory, units],
      activeWeeksRemaining: nextWeeksRemaining,
      publisherAdvanceRemaining: nextAdvanceRemaining,
    };
  });

  // Update competitors every week: R&D, staffing, active game progress, and launches
  const newEvents: IndustryEvent[] = [];
  const nextCompetitors = market.competitors.map((comp, idx) => {
    if (!comp.active) return comp;

    let project = comp.activeProject ?? buildCompetitorProject(comp, date.year, market.trends.hotGenres);
    let researchLevel = comp.researchLevel ?? 2;
    let marketingPower = comp.marketingPower ?? 35;
    let staffCount = comp.staffCount;
    let cashEstimate = comp.cashEstimate - staffCount * 580; // weekly payroll burn
    let reputation = comp.reputation;
    let releasedCount = comp.releasedCount;
    let lastReleaseTitle = comp.lastReleaseTitle;
    let lastReleaseScore = comp.lastReleaseScore;
    let lastReleaseGenre = comp.lastReleaseGenre ?? null;
    let lastReleasePlatformId = comp.lastReleasePlatformId ?? null;
    let lastReleaseDay = comp.lastReleaseDay ?? null;
    let active: boolean = comp.active;

    // Periodic competitor R&D investment
    if ((Math.floor(date.totalDays / 7) + idx) % 10 === 0 && cashEstimate > 65000 && researchLevel < 10) {
      researchLevel += 1;
      cashEstimate -= 12000;
    }

    const weeklyProgressGain = Math.max(6, Math.round(5 + staffCount * 0.85 + researchLevel * 0.9));
    const nextPct = project.progressPct + weeklyProgressGain;

    if (nextPct >= 100) {
      const trendBoost = market.trends.hotGenres.includes(project.genre) ? 0.5 : 0;
      const score = Number(
        Math.max(
          4.2,
          Math.min(
            9.7,
            (project.targetQuality / 10.2) + trendBoost + (((date.totalDays + idx * 7) % 9) - 4) * 0.1
          )
        ).toFixed(1)
      );
      const rev = Math.round(
        score * 15500 * era.marketSizeMultiplier * (0.8 + marketingPower / 180)
      );
      reputation = Math.max(10, Math.min(96, Math.round(reputation + (score - 6.1) * 2.2)));
      cashEstimate = cashEstimate + rev - project.marketingBudget;
      releasedCount += 1;
      lastReleaseTitle = project.title;
      lastReleaseScore = score;
      lastReleaseGenre = project.genre;
      lastReleasePlatformId = project.platformId;
      lastReleaseDay = date.totalDays;

      if (score >= 7.8 && cashEstimate > 90000) {
        staffCount += 1;
        marketingPower = Math.min(95, marketingPower + 3);
      } else if (cashEstimate < 10000 && staffCount > 3) {
        staffCount -= 1;
      }

      if (cashEstimate < -50000) {
        active = false;
      }

      newEvents.push({
        id: nextEventId(date.totalDays),
        day: date.totalDays,
        year: date.year,
        month: date.month,
        title: `${comp.name} ships "${project.title}"`,
        description: active
          ? `Reviewed at ${score}/10 (${project.genre.toUpperCase()}) on ${
              PLATFORMS.find((p) => p.id === project.platformId)?.name ?? project.platformId
            }.`
          : `${comp.name} filed for restructuring after weak sales.`,
        category: 'competitor',
      });

      project = active ? buildCompetitorProject({ ...comp, releasedCount, researchLevel, reputation, staffCount }, date.year, market.trends.hotGenres) : project;
    } else {
      project = { ...project, progressPct: nextPct };
    }

    return {
      ...comp,
      researchLevel,
      marketingPower,
      staffCount,
      cashEstimate,
      reputation,
      releasedCount,
      lastReleaseTitle,
      lastReleaseScore,
      lastReleaseGenre,
      lastReleasePlatformId,
      lastReleaseDay,
      activeProject: active ? project : null,
      active,
    };
  });

  // Rotate genre trends every 90 days
  let trends = market.trends;
  if (date.totalDays - trends.lastUpdatedDay >= 90) {
    const shift = Math.floor(date.totalDays / 90);
    const hot1 = GENRES[shift % GENRES.length].id;
    const hot2 = GENRES[(shift + 4) % GENRES.length].id;
    const cold1 = GENRES[(shift + 7) % GENRES.length].id;

    trends = {
      hotGenres: [hot1, hot2],
      coldGenres: [cold1],
      platformShares: computePlatformShares(date.year),
      lastUpdatedDay: date.totalDays,
    };

    newEvents.push({
      id: nextEventId(date.totalDays),
      day: date.totalDays,
      year: date.year,
      month: date.month,
      title: 'Market Trends Shift',
      description: `Players are flocking toward ${hot1.toUpperCase()} and ${hot2.toUpperCase()}, while ${cold1.toUpperCase()} demand cools.`,
      category: 'trend',
    });
  }

  return {
    market: {
      trends,
      competitors: nextCompetitors,
      events: [...newEvents, ...market.events].slice(0, 60),
    },
    releasedGames: updatedGames,
    weeklyRevenue,
    fansGained,
    advanceWriteOffs,
  };
}

export function processYearChangeMarket(
  market: MarketState,
  newYear: number,
  day: number
): MarketState {
  const newPlatforms = PLATFORMS.filter((p) => p.releaseYear === newYear);
  const newEvents: IndustryEvent[] = newPlatforms.map((p) => ({
    id: nextEventId(day),
    day,
    year: newYear,
    month: 1,
    title: `Hardware Launch: ${p.name}`,
    description: `${p.manufacturer} introduces the ${p.name} (${p.category}). Dev kits are now available.`,
    category: 'platform',
  }));

  const existingIds = new Set(market.competitors.map((c) => c.id));
  const newlyFounded = COMPETITOR_SEEDS.filter(
    (s) => !existingIds.has(s.id) && s.foundedYear <= newYear
  ).map((seed) => {
    const base: CompetitorCompany = {
      ...seed,
      releasedCount: 0,
      lastReleaseTitle: null,
      lastReleaseScore: null,
      lastReleaseGenre: null,
      lastReleasePlatformId: null,
      lastReleaseDay: null,
      activeProject: null,
      active: true,
    };
    return {
      ...base,
      activeProject: buildCompetitorProject(base, newYear, market.trends.hotGenres),
    };
  });

  return {
    ...market,
    trends: {
      ...market.trends,
      platformShares: computePlatformShares(newYear),
    },
    competitors: [...market.competitors, ...newlyFounded],
    events: [...newEvents, ...market.events].slice(0, 60),
  };
}
