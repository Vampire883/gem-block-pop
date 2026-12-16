import { APP_CONFIG } from '../config/appConfig';
import { PlayerProfile, SavedClassicSession } from '../types/game';
import { BOARD_COLUMNS, BOARD_ROWS } from '../data/board';

const STORAGE_KEY = 'gem_block_pop_profile_v1';
const CLASSIC_SAVE_KEY = 'gem_block_pop_classic_session_v2';

export const DEFAULT_PROFILE: PlayerProfile = {
  highScore: 0,
  coins: APP_CONFIG.economy.startingCoins,
  unlockedThemes: ['royal-gem'],
  themeAdProgress: {},
  activeTheme: 'royal-gem',
  completedLevels: {},
  powerUps: {
    hammer: 2,
    bomb: 2,
    rotate: 3,
    reroll: 2,
  },
  dailyStreak: 0,
  lastDailyClaim: null,
  lastFreeSpinDate: null,
  adSpinsDate: null,
  adSpinsUsedToday: 0,
  claimedAchievements: [],
  stats: {
    totalLinesCleared: 0,
    maxComboReached: 0,
    maxLinesSingleMove: 0,
    totalGemsCollected: 0,
    totalIceSmashed: 0,
    totalScoreEarned: 0,
  },
  tutorialSeen: false,
  removeAds: false,
  soundEnabled: true,
  musicEnabled: false,
  hapticsEnabled: true,
  gamesPlayed: 0,
};

export function loadProfile(): PlayerProfile {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { ...DEFAULT_PROFILE };
    const parsed = JSON.parse(raw) as Partial<PlayerProfile>;
    if (parsed.removeAds) {
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify({ ...parsed, removeAds: false }));
      } catch {
        // The in-memory entitlement is still revoked if storage is full.
      }
    }
    return {
      ...DEFAULT_PROFILE,
      ...parsed,
      // Previous releases exposed a test toggle. No verified payment provider exists yet.
      removeAds: false,
      powerUps: {
        ...DEFAULT_PROFILE.powerUps,
        ...(parsed.powerUps || {}),
      },
      stats: {
        ...DEFAULT_PROFILE.stats,
        ...(parsed.stats || {}),
      },
      claimedAchievements: parsed.claimedAchievements || [],
      unlockedThemes: parsed.unlockedThemes?.length
        ? parsed.unlockedThemes
        : ['royal-gem'],
    };
  } catch {
    return { ...DEFAULT_PROFILE };
  }
}

export function saveProfile(profile: PlayerProfile): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ ...profile, removeAds: false }));
  } catch {
    // Ignore storage quota issues
  }
}

export function loadSavedClassicSession(): SavedClassicSession | null {
  try {
    const raw = localStorage.getItem(CLASSIC_SAVE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as SavedClassicSession;
    if (!parsed || !Array.isArray(parsed.board) || parsed.board.length !== BOARD_ROWS ||
        parsed.board.some((row) => !Array.isArray(row) || row.length !== BOARD_COLUMNS) ||
        !Array.isArray(parsed.tray) || parsed.tray.length !== 3 ||
        !parsed.tray.some((piece) => piece !== null)) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export function saveClassicSession(session: SavedClassicSession | null): void {
  try {
    if (!session) {
      localStorage.removeItem(CLASSIC_SAVE_KEY);
    } else {
      localStorage.setItem(CLASSIC_SAVE_KEY, JSON.stringify(session));
    }
  } catch {
    // Ignore
  }
}

export function getTodayKey(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getYesterdayKey(): string {
  const d = new Date();
  d.setDate(d.getDate() - 1);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function canClaimDailyReward(profile: PlayerProfile): boolean {
  return profile.lastDailyClaim !== getTodayKey();
}

export function hasFreeSpinToday(profile: PlayerProfile): boolean {
  return profile.lastFreeSpinDate !== getTodayKey();
}

export function getRemainingAdSpinsToday(profile: PlayerProfile): number {
  const today = getTodayKey();
  const used = profile.adSpinsDate === today ? profile.adSpinsUsedToday : 0;
  return Math.max(0, APP_CONFIG.economy.maxAdSpinsPerDay - used);
}

export const DAILY_REWARDS = [
  { day: 1, coins: 50, label: '50 Coins' },
  { day: 2, coins: 70, bonus: 'hammer' as const, label: '70 + Hammer' },
  { day: 3, coins: 90, bonus: 'rotate' as const, label: '90 + Rotate' },
  { day: 4, coins: 110, label: '110 Coins' },
  { day: 5, coins: 140, bonus: 'reroll' as const, label: '140 + Tray' },
  { day: 6, coins: 180, label: '180 Coins' },
  { day: 7, coins: 300, bonus: 'bomb' as const, label: '300 + Bomb!' },
];
