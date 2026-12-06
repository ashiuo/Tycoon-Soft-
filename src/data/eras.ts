import { DistributionChannelId, HistoricalEra, MarketingChannelId, PublisherId } from '../types';

export interface MarketingChannelDef {
  id: MarketingChannelId;
  name: string;
  cost: number;
  hypeGain: number;
  availableYear: number;
  description: string;
}

export interface DistributionChannelDef {
  id: DistributionChannelId;
  name: string;
  availableYear: number;
  upfrontCost: number;
  revenueCut: number; // share kept by distributor/storefront
  reachMultiplier: number;
  fanRetentionBonus: number;
  description: string;
}

export interface PublisherOfferDef {
  id: PublisherId;
  name: string;
  availableYear: number;
  minReputation: number;
  advanceAmount: number;
  royaltyShare: number; // share of net revenue taken by publisher
  launchHypeBonus: number;
  reachMultiplier: number;
  description: string;
}

export const DISTRIBUTION_CHANNELS: DistributionChannelDef[] = [
  {
    id: 'self_physical',
    name: 'Direct Mail & Diskette',
    availableYear: 1980,
    upfrontCost: 0,
    revenueCut: 0.12,
    reachMultiplier: 0.85,
    fanRetentionBonus: 1.1,
    description: 'Low-cost direct boxed orders with minimal fees but modest shelf reach.',
  },
  {
    id: 'retail_partner',
    name: 'Retail Box Distribution',
    availableYear: 1982,
    upfrontCost: 2200,
    revenueCut: 0.28,
    reachMultiplier: 1.28,
    fanRetentionBonus: 1.0,
    description: 'Wide brick-and-mortar retail placement in exchange for distributor margin.',
  },
  {
    id: 'digital_storefront',
    name: 'Digital Storefront',
    availableYear: 2004,
    upfrontCost: 600,
    revenueCut: 0.26,
    reachMultiplier: 1.48,
    fanRetentionBonus: 1.15,
    description: 'Global digital catalog distribution with strong discovery and wishlist reach.',
  },
  {
    id: 'self_digital',
    name: 'Studio Web Launcher',
    availableYear: 2010,
    upfrontCost: 1800,
    revenueCut: 0.08,
    reachMultiplier: 1.08,
    fanRetentionBonus: 1.3,
    description: 'Direct digital download store keeping 92% of revenue after payment fees.',
  },
];

export const PUBLISHER_OFFERS: PublisherOfferDef[] = [
  {
    id: 'self',
    name: 'Self-Published (Independent)',
    availableYear: 1980,
    minReputation: 0,
    advanceAmount: 0,
    royaltyShare: 0,
    launchHypeBonus: 0,
    reachMultiplier: 1.0,
    description: 'Keep 100% of post-storefront revenue and retain complete IP control.',
  },
  {
    id: 'indie_label',
    name: 'Boutique Indie Publisher',
    availableYear: 1984,
    minReputation: 10,
    advanceAmount: 9000,
    royaltyShare: 0.22,
    launchHypeBonus: 14,
    reachMultiplier: 1.22,
    description: 'Provides a $9,000 signing advance and launch showcase support for 22% net royalties.',
  },
  {
    id: 'major_publisher',
    name: 'Global Tier-1 Publisher',
    availableYear: 1990,
    minReputation: 32,
    advanceAmount: 26000,
    royaltyShare: 0.36,
    launchHypeBonus: 28,
    reachMultiplier: 1.5,
    description: 'Major marketing muscle and $26,000 advance in exchange for 36% net royalties.',
  },
];

export const MARKETING_CHANNELS: MarketingChannelDef[] = [
  {
    id: 'magazine_ads',
    name: 'Print Magazine Ads',
    cost: 1500,
    hypeGain: 12,
    availableYear: 1980,
    description: 'Full-page spreads in computer & gaming periodicals.',
  },
  {
    id: 'retail_displays',
    name: 'Retail Box Displays',
    cost: 3000,
    hypeGain: 18,
    availableYear: 1983,
    description: 'In-store cardboard standees and shelf end-caps.',
  },
  {
    id: 'trade_show',
    name: 'Industry Expo Booth',
    cost: 6500,
    hypeGain: 28,
    availableYear: 1985,
    description: 'Playable demo kiosks at major electronics trade shows.',
  },
  {
    id: 'press_tour',
    name: 'Press Preview Tour',
    cost: 4500,
    hypeGain: 22,
    availableYear: 1990,
    description: 'Hands-on preview builds mailed to gaming journalists.',
  },
  {
    id: 'web_banners',
    name: 'Web Portal Banners',
    cost: 3500,
    hypeGain: 19,
    availableYear: 1997,
    description: 'Targeted banner campaigns across gaming news portals.',
  },
  {
    id: 'social_media',
    name: 'Social Media Campaign',
    cost: 4000,
    hypeGain: 24,
    availableYear: 2008,
    description: 'Community devlogs, teaser clips, and organic sharing.',
  },
  {
    id: 'influencer_campaign',
    name: 'Creator & Streamer Keys',
    cost: 7500,
    hypeGain: 34,
    availableYear: 2012,
    description: 'Sponsored early-access streams and video showcases.',
  },
  {
    id: 'launch_livestream',
    name: 'Digital Showcase Event',
    cost: 12000,
    hypeGain: 45,
    availableYear: 2018,
    description: 'Global livestream premiere with developer commentary.',
  },
];

export const HISTORICAL_ERAS: HistoricalEra[] = [
  {
    id: 'era_1980',
    name: '1980–1989: Early Computer Gaming',
    startYear: 1980,
    endYear: 1989,
    description:
      'Small garage teams, cassette & floppy distribution, 8-bit microcomputers, and the rise of home consoles.',
    salaryMultiplier: 0.7,
    operatingCostMultiplier: 0.65,
    marketSizeMultiplier: 0.55,
    qualityExpectation: 42,
    digitalShare: 0.0,
    availableMarketing: ['magazine_ads', 'retail_displays', 'trade_show'],
  },
  {
    id: 'era_1990',
    name: '1990–1999: 16-Bit & 32-Bit Generations',
    startYear: 1990,
    endYear: 1999,
    description:
      'Dedicated sound chips, CD-ROM multimedia, early 3D accelerators, and fierce console hardware wars.',
    salaryMultiplier: 0.95,
    operatingCostMultiplier: 0.9,
    marketSizeMultiplier: 1.0,
    qualityExpectation: 54,
    digitalShare: 0.05,
    availableMarketing: [
      'magazine_ads',
      'retail_displays',
      'trade_show',
      'press_tour',
      'web_banners',
    ],
  },
  {
    id: 'era_2000',
    name: '2000–2009: 3D & Online Gaming',
    startYear: 2000,
    endYear: 2009,
    description:
      'Full 3D pipelines, broadband multiplayer, physics middleware, and the birth of digital storefronts.',
    salaryMultiplier: 1.2,
    operatingCostMultiplier: 1.15,
    marketSizeMultiplier: 1.55,
    qualityExpectation: 64,
    digitalShare: 0.25,
    availableMarketing: [
      'magazine_ads',
      'retail_displays',
      'trade_show',
      'press_tour',
      'web_banners',
      'social_media',
    ],
  },
  {
    id: 'era_2010',
    name: '2010–2019: Digital & Mobile Gaming',
    startYear: 2010,
    endYear: 2019,
    description:
      'Digital-first publishing, ubiquitous smartphones, indie breakouts, and creator-driven discovery.',
    salaryMultiplier: 1.45,
    operatingCostMultiplier: 1.35,
    marketSizeMultiplier: 2.25,
    qualityExpectation: 72,
    digitalShare: 0.72,
    availableMarketing: [
      'trade_show',
      'press_tour',
      'web_banners',
      'social_media',
      'influencer_campaign',
      'launch_livestream',
    ],
  },
  {
    id: 'era_2020',
    name: '2020+: Modern Engines & Cloud',
    startYear: 2020,
    endYear: null,
    description:
      'Cross-platform ecosystems, photoreal & stylized pipelines, cloud infrastructure, and global digital audiences.',
    salaryMultiplier: 1.75,
    operatingCostMultiplier: 1.6,
    marketSizeMultiplier: 3.1,
    qualityExpectation: 78,
    digitalShare: 0.9,
    availableMarketing: [
      'trade_show',
      'press_tour',
      'web_banners',
      'social_media',
      'influencer_campaign',
      'launch_livestream',
    ],
  },
];
