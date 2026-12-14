import React from 'react';
import {
  Award,
  Coins,
  Compass,
  Gift,
  MapPin,
  Palette,
  Play,
  RotateCcw,
  Settings,
  Sparkles,
  Trophy,
} from 'lucide-react';
import { countClaimableAchievements, getPlayerRank } from '../data/achievements';
import { ADVENTURE_LEVELS } from '../data/levels';
import { GAME_THEMES } from '../data/themes';
import { canClaimDailyReward, hasFreeSpinToday } from '../services/storage';
import { PlayerProfile, SavedClassicSession } from '../types/game';

interface HomeScreenProps {
  profile: PlayerProfile;
  savedSession: SavedClassicSession | null;
  onContinueClassic: () => void;
  onPlayNewClassic: () => void;
  onOpenAdventure: () => void;
  onOpenShop: () => void;
  onOpenDaily: () => void;
  onOpenWheel: () => void;
  onOpenAchievements: () => void;
  onOpenSettings: () => void;
}

export const HomeScreen: React.FC<HomeScreenProps> = ({
  profile,
  savedSession,
  onContinueClassic,
  onPlayNewClassic,
  onOpenAdventure,
  onOpenShop,
  onOpenDaily,
  onOpenWheel,
  onOpenAchievements,
  onOpenSettings,
}) => {
  const theme = GAME_THEMES[profile.activeTheme];
  const dailyReady = canClaimDailyReward(profile);
  const spinReady = hasFreeSpinToday(profile);
  const claimableCount = countClaimableAchievements(profile);
  const rank = getPlayerRank(profile);

  const nextLevel = Math.min(
    ADVENTURE_LEVELS.length,
    Object.keys(profile.completedLevels).reduce(
      (max, id) => Math.max(max, Number(id) + 1),
      1
    )
  );

  const hasResume = Boolean(savedSession && savedSession.score > 0);

  return (
    <div className="flex-1 flex flex-col justify-between px-5 py-3.5 max-w-md w-full mx-auto min-h-0">
      {/* Top Bar: Coins + Rank + Quick Actions */}
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <button
            onClick={onOpenShop}
            className="px-3 py-1.5 rounded-full bg-black/35 border border-amber-400/40 flex items-center gap-1.5 shadow"
          >
            <Coins className="w-4 h-4 text-amber-400" />
            <span className="text-sm font-black text-amber-200">{profile.coins}</span>
            <span className="w-4 h-4 rounded-full bg-amber-400 text-slate-950 font-black text-xs flex items-center justify-center">
              +
            </span>
          </button>

          <button
            onClick={onOpenAchievements}
            className="relative px-2.5 py-1.5 rounded-full bg-white/10 border border-white/15 flex items-center gap-1.5 text-xs font-extrabold text-indigo-100"
          >
            <span>{rank.badge}</span>
            <span className="hidden sm:inline">{rank.title}</span>
            {claimableCount > 0 && (
              <span className="w-2.5 h-2.5 rounded-full bg-rose-500 animate-ping" />
            )}
          </button>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            onClick={onOpenWheel}
            className="relative p-2 rounded-2xl bg-white/10 hover:bg-white/15 border border-white/15 text-pink-300"
            aria-label="Lucky Wheel"
          >
            <Compass className="w-5 h-5" />
            {spinReady && (
              <span className="absolute -top-1 -right-1 w-2.5 h-2.5 rounded-full bg-emerald-400 animate-ping" />
            )}
          </button>

          <button
            onClick={onOpenDaily}
            className="relative p-2 rounded-2xl bg-white/10 hover:bg-white/15 border border-white/15 text-amber-300"
            aria-label="Daily Bonus"
          >
            <Gift className="w-5 h-5" />
            {dailyReady && (
              <span className="absolute -top-1 -right-1 w-2.5 h-2.5 rounded-full bg-rose-500 animate-ping" />
            )}
          </button>

          <button
            onClick={onOpenSettings}
            className="p-2 rounded-2xl bg-white/10 hover:bg-white/15 border border-white/15 text-slate-200"
            aria-label="Settings"
          >
            <Settings className="w-5 h-5" />
          </button>
        </div>
      </div>

      {/* Center Hero Branding */}
      <div className="text-center my-auto py-2">
        <div
          style={{ background: theme.boardBg, borderColor: theme.boardBorder }}
          className="w-20 h-20 mx-auto mb-3 rounded-3xl border-2 p-2 grid grid-cols-2 gap-1.5 shadow-2xl animate-pulseGlow"
        >
          <div
            style={{ background: theme.blocks.ruby.bg, boxShadow: theme.blocks.ruby.shadow }}
            className="rounded-xl relative overflow-hidden"
          >
            <div className="absolute top-1 left-1.5 right-1.5 h-1.5 rounded-full bg-white/40" />
          </div>
          <div
            style={{
              background: theme.blocks.sapphire.bg,
              boxShadow: theme.blocks.sapphire.shadow,
            }}
            className="rounded-xl relative overflow-hidden"
          >
            <div className="absolute top-1 left-1.5 right-1.5 h-1.5 rounded-full bg-white/40" />
          </div>
          <div
            style={{ background: theme.blocks.amber.bg, boxShadow: theme.blocks.amber.shadow }}
            className="rounded-xl relative overflow-hidden"
          >
            <div className="absolute top-1 left-1.5 right-1.5 h-1.5 rounded-full bg-white/40" />
          </div>
          <div
            style={{
              background: theme.blocks.emerald.bg,
              boxShadow: theme.blocks.emerald.shadow,
            }}
            className="rounded-xl relative overflow-hidden"
          >
            <div className="absolute top-1 left-1.5 right-1.5 h-1.5 rounded-full bg-white/40" />
          </div>
        </div>

        <div className="inline-flex items-center gap-1.5 px-3 py-0.5 rounded-full bg-white/10 border border-white/15 text-[11px] font-extrabold text-amber-300 mb-1.5">
          <Sparkles className="w-3.5 h-3.5" /> {rank.badge} {rank.title} • {theme.name}
        </div>

        <h1 className="text-3xl sm:text-4xl font-black tracking-tight text-white drop-shadow-md">
          GEM BLOCK <span className="text-amber-300">POP</span>
        </h1>
        <p className="text-xs text-indigo-200 mt-0.5">
          10x10 Brain-Relaxing Puzzle for All Ages
        </p>

        {/* High Score Trophy */}
        <div className="mt-4 inline-flex items-center gap-2.5 px-5 py-2 rounded-2xl bg-black/35 border border-amber-400/35 shadow-inner">
          <Trophy className="w-5 h-5 text-amber-400" />
          <div className="text-left">
            <div className="text-[10px] uppercase font-bold tracking-wider text-amber-200/80">
              Best Classic Score
            </div>
            <div className="text-xl font-black text-white leading-tight">
              {profile.highScore.toLocaleString()}
            </div>
          </div>
        </div>
      </div>

      {/* Main CTA Stack */}
      <div className="space-y-2.5 pb-1">
        {hasResume ? (
          <div className="flex gap-2">
            <button
              onClick={onContinueClassic}
              style={{ background: theme.accentGradient }}
              className="flex-1 py-3.5 px-4 rounded-2xl text-white font-black text-base shadow-xl flex items-center justify-center gap-2 active:scale-95 transition border border-white/25"
            >
              <Play className="w-5 h-5 fill-white" />
              CONTINUE ({savedSession!.score.toLocaleString()})
            </button>
            <button
              onClick={onPlayNewClassic}
              title="Start Fresh Classic Game"
              className="px-4 py-3.5 rounded-2xl bg-white/10 hover:bg-white/20 border border-white/15 text-white font-extrabold text-xs flex items-center gap-1 active:scale-95 transition"
            >
              <RotateCcw className="w-4 h-4" /> New
            </button>
          </div>
        ) : (
          <button
            onClick={onPlayNewClassic}
            style={{ background: theme.accentGradient }}
            className="w-full py-4 rounded-2xl text-white font-black text-lg shadow-xl flex items-center justify-center gap-2.5 active:scale-95 transition border border-white/25"
          >
            <Play className="w-6 h-6 fill-white" />
            PLAY CLASSIC
          </button>
        )}

        <button
          onClick={onOpenAdventure}
          className="w-full py-3.5 rounded-2xl bg-gradient-to-r from-emerald-500 to-teal-600 text-white font-black text-base shadow-lg flex items-center justify-center gap-2 active:scale-95 transition border border-emerald-300/30"
        >
          <MapPin className="w-5 h-5" />
          ADVENTURE SAGA
          <span className="px-2 py-0.5 rounded-full bg-black/25 text-xs font-extrabold">
            Lv. {nextLevel}/50
          </span>
        </button>

        {/* Bottom 3-Button Hub */}
        <div className="grid grid-cols-3 gap-2 pt-0.5">
          <button
            onClick={onOpenShop}
            className="py-2.5 rounded-2xl bg-white/10 hover:bg-white/15 border border-white/15 text-white font-extrabold text-[11px] flex items-center justify-center gap-1.5 active:scale-95 transition"
          >
            <Palette className="w-4 h-4 text-amber-300" />
            Themes
          </button>

          <button
            onClick={onOpenWheel}
            className="relative py-2.5 rounded-2xl bg-white/10 hover:bg-white/15 border border-white/15 text-white font-extrabold text-[11px] flex items-center justify-center gap-1.5 active:scale-95 transition"
          >
            <Compass className="w-4 h-4 text-pink-300" />
            Spin
            {spinReady && (
              <span className="w-2 h-2 rounded-full bg-emerald-400" />
            )}
          </button>

          <button
            onClick={onOpenAchievements}
            className="relative py-2.5 rounded-2xl bg-white/10 hover:bg-white/15 border border-white/15 text-white font-extrabold text-[11px] flex items-center justify-center gap-1.5 active:scale-95 transition"
          >
            <Award className="w-4 h-4 text-sky-300" />
            Trophies
            {claimableCount > 0 && (
              <span className="px-1.5 rounded-full bg-rose-500 text-white text-[10px]">
                {claimableCount}
              </span>
            )}
          </button>
        </div>
      </div>
    </div>
  );
};
