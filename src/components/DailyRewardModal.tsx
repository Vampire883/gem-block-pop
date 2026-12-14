import React from 'react';
import { Calendar, Coins, Film, Gift, Sparkles, X } from 'lucide-react';
import { DAILY_REWARDS, canClaimDailyReward } from '../services/storage';
import { PlayerProfile } from '../types/game';

interface DailyRewardModalProps {
  profile: PlayerProfile;
  onClose: () => void;
  onClaim: (doubleWithAd: boolean) => void;
}

export const DailyRewardModal: React.FC<DailyRewardModalProps> = ({
  profile,
  onClose,
  onClaim,
}) => {
  const claimable = canClaimDailyReward(profile);
  const currentDayIndex = (profile.dailyStreak % 7) + (claimable ? 1 : 0);
  const activeDay = Math.min(7, Math.max(1, currentDayIndex));

  return (
    <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="w-full max-w-sm rounded-3xl bg-gradient-to-b from-[#231f54] to-[#131033] border border-white/15 p-5 shadow-2xl animate-popIn">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2">
            <Calendar className="w-5 h-5 text-amber-400" />
            <h2 className="text-lg font-black text-white">Daily Login Bonus</h2>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-full bg-white/10 text-slate-300 hover:text-white"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <p className="text-xs text-indigo-200 mb-4">
          Rozana game kholein aur free Coins + Power-ups jeetein!
        </p>

        <div className="grid grid-cols-3 gap-2.5 mb-4">
          {DAILY_REWARDS.map((item) => {
            const isPast = item.day < activeDay || (!claimable && item.day <= profile.dailyStreak % 7);
            const isToday = claimable && item.day === activeDay;
            const isDay7 = item.day === 7;

            return (
              <div
                key={item.day}
                className={`${isDay7 ? 'col-span-3 flex items-center justify-between px-4 py-2.5' : 'p-2.5 text-center'} rounded-2xl border transition ${
                  isToday
                    ? 'bg-gradient-to-br from-amber-500/30 to-pink-500/30 border-amber-300 shadow-lg'
                    : isPast
                    ? 'bg-emerald-500/15 border-emerald-400/30 opacity-75'
                    : 'bg-white/5 border-white/10'
                }`}
              >
                <div>
                  <div className="text-[10px] uppercase font-bold tracking-wider text-indigo-200">
                    Day {item.day} {isPast ? '✓' : ''}
                  </div>
                  <div className="text-xs font-extrabold text-white mt-0.5">{item.label}</div>
                </div>
                <Gift
                  className={`w-5 h-5 ${isDay7 ? '' : 'mx-auto mt-1.5'} ${
                    isToday ? 'text-amber-300 animate-bounce' : 'text-indigo-300'
                  }`}
                />
              </div>
            );
          })}
        </div>

        {claimable ? (
          <div className="space-y-2.5">
            <button
              onClick={() => onClaim(true)}
              className="w-full py-3 rounded-2xl bg-gradient-to-r from-amber-400 via-orange-500 to-pink-500 text-slate-950 font-black text-sm flex items-center justify-center gap-2 shadow-lg active:scale-95 transition"
            >
              <Film className="w-4 h-4" />
              Claim 2X Bonus (Watch Ad)
            </button>
            <button
              onClick={() => onClaim(false)}
              className="w-full py-2.5 rounded-2xl bg-white/10 hover:bg-white/15 text-white font-bold text-xs flex items-center justify-center gap-1.5 active:scale-95 transition"
            >
              <Coins className="w-4 h-4 text-amber-300" />
              Claim Normal Reward
            </button>
          </div>
        ) : (
          <div className="py-3 rounded-2xl bg-emerald-500/15 border border-emerald-400/30 text-center text-xs font-bold text-emerald-300 flex items-center justify-center gap-1.5">
            <Sparkles className="w-4 h-4" /> Aaj ka reward claim ho chuka hai! Kal wapas aayein.
          </div>
        )}
      </div>
    </div>
  );
};
