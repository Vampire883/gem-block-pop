import { PlayerProfile } from '../types/game';

export interface AchievementDef {
  id: string;
  title: string;
  description: string;
  icon: string;
  rewardCoins: number;
  getProgress: (p: PlayerProfile) => { current: number; target: number };
}

export const ACHIEVEMENTS: AchievementDef[] = [
  {
    id: 'first_lines',
    title: 'First Sparkle',
    description: 'Clear 5 lines across any mode',
    icon: '✨',
    rewardCoins: 40,
    getProgress: (p) => ({ current: p.stats.totalLinesCleared, target: 5 }),
  },
  {
    id: 'line_crusher_50',
    title: 'Line Crusher',
    description: 'Clear 50 total lines',
    icon: '⚡',
    rewardCoins: 100,
    getProgress: (p) => ({ current: p.stats.totalLinesCleared, target: 50 }),
  },
  {
    id: 'line_legend_200',
    title: 'Board Sweeper',
    description: 'Clear 200 total lines',
    icon: '🔥',
    rewardCoins: 250,
    getProgress: (p) => ({ current: p.stats.totalLinesCleared, target: 200 }),
  },
  {
    id: 'combo_4',
    title: 'Combo Striker',
    description: 'Reach a x4 Combo Streak',
    icon: '🎯',
    rewardCoins: 80,
    getProgress: (p) => ({ current: p.stats.maxComboReached, target: 4 }),
  },
  {
    id: 'combo_8',
    title: 'Unstoppable Flow',
    description: 'Reach an x8 Combo Streak',
    icon: '🚀',
    rewardCoins: 200,
    getProgress: (p) => ({ current: p.stats.maxComboReached, target: 8 }),
  },
  {
    id: 'triple_blast',
    title: 'Triple Pop!',
    description: 'Clear 3 or more lines in a single move',
    icon: '💥',
    rewardCoins: 90,
    getProgress: (p) => ({ current: p.stats.maxLinesSingleMove, target: 3 }),
  },
  {
    id: 'score_2500',
    title: 'Rising Star',
    description: 'Score 2,500+ in Classic Mode',
    icon: '🌟',
    rewardCoins: 80,
    getProgress: (p) => ({ current: p.highScore, target: 2500 }),
  },
  {
    id: 'score_10000',
    title: 'Score Master',
    description: 'Score 10,000+ in Classic Mode',
    icon: '👑',
    rewardCoins: 220,
    getProgress: (p) => ({ current: p.highScore, target: 10000 }),
  },
  {
    id: 'gem_hunter_30',
    title: 'Treasure Seeker',
    description: 'Collect 30 Gems in Adventure Mode',
    icon: '💎',
    rewardCoins: 110,
    getProgress: (p) => ({ current: p.stats.totalGemsCollected, target: 30 }),
  },
  {
    id: 'ice_breaker_25',
    title: 'Frost Breaker',
    description: 'Smash 25 Frozen Ice tiles',
    icon: '❄️',
    rewardCoins: 120,
    getProgress: (p) => ({ current: p.stats.totalIceSmashed, target: 25 }),
  },
  {
    id: 'adventure_10',
    title: 'Crystal Explorer',
    description: 'Complete 10 Adventure Levels',
    icon: '🗺️',
    rewardCoins: 150,
    getProgress: (p) => ({
      current: Object.keys(p.completedLevels).length,
      target: 10,
    }),
  },
  {
    id: 'adventure_30',
    title: 'Saga Champion',
    description: 'Complete 30 Adventure Levels',
    icon: '🏆',
    rewardCoins: 350,
    getProgress: (p) => ({
      current: Object.keys(p.completedLevels).length,
      target: 30,
    }),
  },
];

export interface PlayerRankInfo {
  title: string;
  badge: string;
  nextXp: number;
  currentXp: number;
  progressPct: number;
}

const RANKS = [
  { title: 'Rookie Popper', badge: '🥉', minXp: 0 },
  { title: 'Bronze Gem', badge: '🔸', minXp: 1500 },
  { title: 'Silver Striker', badge: '🥈', minXp: 6000 },
  { title: 'Gold Crusher', badge: '🥇', minXp: 18000 },
  { title: 'Diamond Master', badge: '💎', minXp: 45000 },
  { title: 'Grandmaster', badge: '👑', minXp: 100000 },
];

export function getPlayerRank(profile: PlayerProfile): PlayerRankInfo {
  const xp =
    profile.stats.totalScoreEarned +
    Object.keys(profile.completedLevels).length * 400;

  let idx = 0;
  for (let i = 0; i < RANKS.length; i++) {
    if (xp >= RANKS[i].minXp) idx = i;
  }

  const current = RANKS[idx];
  const next = RANKS[idx + 1];
  if (!next) {
    return {
      title: current.title,
      badge: current.badge,
      currentXp: xp,
      nextXp: current.minXp,
      progressPct: 100,
    };
  }

  const span = next.minXp - current.minXp;
  const pct = Math.min(100, Math.max(0, Math.round(((xp - current.minXp) / span) * 100)));
  return {
    title: current.title,
    badge: current.badge,
    currentXp: xp,
    nextXp: next.minXp,
    progressPct: pct,
  };
}

export function countClaimableAchievements(profile: PlayerProfile): number {
  return ACHIEVEMENTS.filter((a) => {
    if (profile.claimedAchievements.includes(a.id)) return false;
    const { current, target } = a.getProgress(profile);
    return current >= target;
  }).length;
}
