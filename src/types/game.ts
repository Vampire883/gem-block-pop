export type BlockColorId =
  | 'ruby'
  | 'sapphire'
  | 'emerald'
  | 'amber'
  | 'amethyst'
  | 'cyan';

export type GemTargetType = 'ruby' | 'emerald' | 'diamond';

export interface CellData {
  color: BlockColorId;
  gem?: GemTargetType;
  ice?: number; // 1 = cracks & clears on next line clear; 2 = needs 2 line clears
}

export type BoardGrid = (CellData | null)[][];

export interface PieceInstance {
  uid: string;
  shapeId: string;
  matrix: number[][];
  color: BlockColorId;
  gems?: { r: number; c: number; type: GemTargetType }[];
}

export type ThemeId = 'royal-gem' | 'classic-wood' | 'neon-cyber' | 'candy-pop';

export interface BlockVisualStyle {
  bg: string;
  border: string;
  shadow: string;
  shine: string;
}

export interface GameTheme {
  id: ThemeId;
  name: string;
  subtitle: string;
  soundProfile: 'gem' | 'wood' | 'neon' | 'candy';
  coinPrice: number;
  adsRequired: number;
  appBg: string;
  boardBg: string;
  boardBorder: string;
  emptyCellBg: string;
  accentGradient: string;
  blocks: Record<BlockColorId, BlockVisualStyle>;
}

export type GameMode = 'classic' | 'adventure';

export interface LevelGoal {
  score?: number;
  gems?: Partial<Record<GemTargetType, number>>;
  clearIce?: boolean;
}

export interface LevelDefinition {
  id: number;
  chapter: string;
  title: string;
  goal: LevelGoal;
  presetCells: {
    r: number;
    c: number;
    color: BlockColorId;
    gem?: GemTargetType;
    ice?: number;
  }[];
  rewardCoins: number;
}

export interface PowerUpInventory {
  hammer: number;
  bomb: number;
  rotate: number;
  reroll: number;
}

export interface SavedClassicSession {
  board: BoardGrid;
  score: number;
  sessionCoins: number;
  comboStreak: number;
  graceMoves: number;
  tray: (PieceInstance | null)[];
  usedRevive: boolean;
  updatedAt: number;
}

export interface PlayerStats {
  totalLinesCleared: number;
  maxComboReached: number;
  maxLinesSingleMove: number;
  totalGemsCollected: number;
  totalIceSmashed: number;
  totalScoreEarned: number;
}

export interface PlayerProfile {
  highScore: number;
  coins: number;
  unlockedThemes: ThemeId[];
  themeAdProgress: Partial<Record<ThemeId, number>>;
  activeTheme: ThemeId;
  completedLevels: Record<number, number>; // levelId -> stars (1..3)
  powerUps: PowerUpInventory;
  dailyStreak: number;
  lastDailyClaim: string | null; // YYYY-MM-DD
  lastFreeSpinDate: string | null; // YYYY-MM-DD
  adSpinsDate: string | null; // YYYY-MM-DD
  adSpinsUsedToday: number;
  claimedAchievements: string[];
  stats: PlayerStats;
  tutorialSeen: boolean;
  removeAds: boolean;
  soundEnabled: boolean;
  musicEnabled: boolean;
  hapticsEnabled: boolean;
  gamesPlayed: number;
}
