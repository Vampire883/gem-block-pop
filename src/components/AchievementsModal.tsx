import React from 'react';
import { Award, Check, Coins, X } from 'lucide-react';
import { ACHIEVEMENTS, getPlayerRank } from '../data/achievements';
import { PlayerProfile } from '../types/game';

interface AchievementsModalProps {
  profile: PlayerProfile;
  onClose: () => void;
  onClaimAchievement: (id: string, rewardCoins: number) => void;
}

export const AchievementsModal: React.FC<AchievementsModalProps> = ({
  profile,
  onClose,
  onClaimAchievement,
}) => {
  const rank = getPlayerRank(profile);

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-3">
      <div className="w-full max-w-md max-h-[88vh] flex flex-col rounded-3xl bg-gradient-to-b from-[#211c54] to-[#100e2a] border border-white/15 shadow-2xl overflow-hidden animate-popIn">
        <div className="flex items-center justify-between px-5 py-4 border-b border-white/10">
          <div className="flex items-center gap-2">
            <Award className="w-5 h-5 text-amber-400" />
            <h2 className="text-lg font-black text-white">Rank & Achievements</h2>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-full bg-white/10 text-slate-300 hover:text-white"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="overflow-y-auto p-4 space-y-4">
          {/* Player Rank Progress Card */}
          <div className="p-4 rounded-2xl bg-gradient-to-r from-amber-500/20 via-purple-500/20 to-indigo-500/20 border border-amber-400/35">
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center gap-2.5">
                <span className="text-2xl">{rank.badge}</span>
                <div>
                  <div className="text-[10px] uppercase font-bold tracking-wider text-amber-200">
                    Current Rank
                  </div>
                  <div className="text-base font-black text-white">{rank.title}</div>
                </div>
              </div>
              <div className="text-right text-xs font-bold text-indigo-200">
                {rank.currentXp.toLocaleString()} / {rank.nextXp.toLocaleString()} XP
              </div>
            </div>
            <div className="w-full h-2.5 rounded-full bg-black/40 overflow-hidden">
              <div
                style={{ width: `${rank.progressPct}%` }}
                className="h-full rounded-full bg-gradient-to-r from-amber-400 to-pink-500 transition-all duration-300"
              />
            </div>
          </div>

          {/* Achievements List */}
          <div className="space-y-2.5">
            {ACHIEVEMENTS.map((ach) => {
              const { current, target } = ach.getProgress(profile);
              const pct = Math.min(100, Math.round((current / target) * 100));
              const claimed = profile.claimedAchievements.includes(ach.id);
              const ready = !claimed && current >= target;

              return (
                <div
                  key={ach.id}
                  className={`p-3 rounded-2xl border flex items-center justify-between gap-3 ${
                    ready
                      ? 'bg-amber-500/15 border-amber-300 shadow-md'
                      : claimed
                      ? 'bg-emerald-500/10 border-emerald-400/25 opacity-75'
                      : 'bg-white/5 border-white/10'
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0 flex-1">
                    <div className="w-10 h-10 rounded-xl bg-black/30 flex items-center justify-center text-xl shrink-0">
                      {ach.icon}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="text-sm font-extrabold text-white truncate">
                        {ach.title}
                      </div>
                      <div className="text-[11px] text-indigo-200 truncate">
                        {ach.description}
                      </div>
                      <div className="mt-1.5 flex items-center gap-2">
                        <div className="flex-1 h-1.5 rounded-full bg-black/40 overflow-hidden">
                          <div
                            style={{ width: `${pct}%` }}
                            className="h-full rounded-full bg-emerald-400"
                          />
                        </div>
                        <span className="text-[10px] font-bold text-indigo-200">
                          {Math.min(current, target)}/{target}
                        </span>
                      </div>
                    </div>
                  </div>

                  {claimed ? (
                    <span className="px-2.5 py-1.5 rounded-xl bg-emerald-500/20 text-emerald-300 text-[11px] font-extrabold flex items-center gap-1 shrink-0">
                      <Check className="w-3.5 h-3.5" /> Done
                    </span>
                  ) : ready ? (
                    <button
                      onClick={() => onClaimAchievement(ach.id, ach.rewardCoins)}
                      className="px-3 py-2 rounded-xl bg-gradient-to-r from-amber-400 to-orange-500 text-slate-950 font-black text-xs flex items-center gap-1 shadow active:scale-95 transition shrink-0 animate-pulse"
                    >
                      <Coins className="w-3.5 h-3.5" /> +{ach.rewardCoins}
                    </button>
                  ) : (
                    <span className="px-2.5 py-1.5 rounded-xl bg-white/5 text-amber-200/80 text-[11px] font-bold flex items-center gap-1 shrink-0">
                      <Coins className="w-3 h-3" /> {ach.rewardCoins}
                    </span>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
