export type GameScreen =
  | 'TITLE_MENU'
  | 'WORLD_PLAY'
  | 'SHOOT_COMEDY'
  | 'EDIT_UPLOAD';

export type ComedyQuality = 'GOLD' | 'GOOD' | 'CRINGE';

export interface DialogueChoice {
  id: string;
  tone: 'Witty' | 'Dramatic' | 'Roast' | 'Safe';
  vloggerLine: string;
  vendorComeback: string;
  hypeDelta: number;
  quality: ComedyQuality;
}

export interface DialogueBeat {
  id: string;
  phaseLabel: string;
  vendorLine: string;
  stageAction: string;
  choices: DialogueChoice[];
}

export type SceneTheme = 'chaat' | 'dhaba';

export interface FoodOffer {
  id: string;
  requiredLevel: number;
  outletName: string;
  vendorName: string;
  vendorTitle: string;
  location: string;
  regionTier: 'Gali & Nukkad' | 'City Market' | 'State Highway & Heritage' | 'Mega Food Fest';
  dishName: string;
  offerPitch: string;
  payout: number; // ₹ earned from brand/outlet (₹0 in Level 1!)
  travelCost: number; // auto/metro/petrol fare
  energyCost: number;
  viralPotential: number; // 1.0 to 2.4
  sceneTheme: SceneTheme;
  worldX: number;
  worldZ: number;
  dialogueBeats: DialogueBeat[];
}

export interface LevelTier {
  level: number;
  title: string;
  minFollowers: number;
  nextFollowers: number | null;
  summary: string;
  payoutRangeLabel: string;
}

export interface GearItem {
  id: string;
  name: string;
  description: string;
  cost: number;
  effectLabel: string;
}

export interface PublishedVlog {
  id: string;
  day: number;
  outletName: string;
  dishName: string;
  title: string;
  outcome: 'VIRAL' | 'TRENDING' | 'DECENT' | 'FLOP';
  views: number;
  followersGained: number;
  cashEarned: number;
  comedyScore: number;
}

export interface ShootSummary {
  offer: FoodOffer;
  comedyScore: number; // 0-100
  goldCount: number;
  fastCount: number;
  cringeCount: number;
  highlights: {
    vloggerLine: string;
    vendorComeback: string;
    quality: ComedyQuality;
    fastBonus: boolean;
  }[];
}

export interface PlayerState {
  channelName: string;
  day: number;
  followers: number;
  cash: number;
  energy: number;
  maxEnergy: number;
  totalViews: number;
  ownedGear: string[];
  history: PublishedVlog[];
  completedOfferIds: string[];
}
