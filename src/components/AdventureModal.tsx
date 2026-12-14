import React from 'react';
import { Lock, MapPin, Star, X } from 'lucide-react';
import { ADVENTURE_LEVELS } from '../data/levels';
import { PlayerProfile } from '../types/game';

interface AdventureModalProps {
  profile: PlayerProfile;
  onClose: () => void;
  onSelectLevel: (levelId: number) => void;
}

export const AdventureModal: React.FC<AdventureModalProps> = ({
  profile,
  onClose,
  onSelectLevel,
}) => {
  const highestUnlocked = Math.min(
    ADVENTURE_LEVELS.length,
    Object.keys(profile.completedLevels).reduce(
      (max, id) => Math.max(max, Number(id) + 1),
      1
    )
  );

  const totalStars = Object.values(profile.completedLevels).reduce((s, n) => s + n, 0);
  const maxStars = ADVENTURE_LEVELS.length * 3;

  // Group levels by chapter
  const chapters = [
    { name: 'Crystal Meadows', range: 'Lv. 1–12' },
    { name: 'Glacial Peaks', range: 'Lv. 13–25' },
    { name: 'Royal Vault', range: 'Lv. 26–38' },
    { name: 'Grandmaster Trials', range: 'Lv. 39–50' },
  ];

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-3">
      <div className="w-full max-w-md max-h-[88vh] flex flex-col rounded-3xl bg-gradient-to-b from-[#201c52] to-[#100e2b] border border-white/15 shadow-2xl overflow-hidden animate-popIn">
        <div className="flex items-center justify-between px-5 py-4 border-b border-white/10">
          <div className="flex items-center gap-2">
            <MapPin className="w-5 h-5 text-emerald-400" />
            <h2 className="text-lg font-black text-white">Adventure Saga (50 Lv)</h2>
          </div>
          <div className="flex items-center gap-2">
            <div className="px-3 py-1 rounded-full bg-amber-500/20 border border-amber-400/40 flex items-center gap-1 text-xs font-extrabold text-amber-300">
              <Star className="w-3.5 h-3.5 fill-amber-300" /> {totalStars}/{maxStars}
            </div>
            <button
              onClick={onClose}
              className="p-1.5 rounded-full bg-white/10 text-slate-300 hover:text-white"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="overflow-y-auto p-4 space-y-5">
          {chapters.map((ch) => {
            const chLevels = ADVENTURE_LEVELS.filter((l) => l.chapter === ch.name);
            return (
              <div key={ch.name}>
                <div className="flex items-center justify-between mb-2 px-1">
                  <span className="text-xs font-black uppercase tracking-wider text-amber-300">
                    {ch.name}
                  </span>
                  <span className="text-[11px] font-bold text-indigo-200">{ch.range}</span>
                </div>

                <div className="grid grid-cols-4 gap-2.5">
                  {chLevels.map((lvl) => {
                    const stars = profile.completedLevels[lvl.id] || 0;
                    const unlocked = lvl.id <= highestUnlocked;
                    const isCurrent = lvl.id === highestUnlocked && stars === 0;

                    return (
                      <button
                        key={lvl.id}
                        disabled={!unlocked}
                        onClick={() => onSelectLevel(lvl.id)}
                        className={`relative p-2.5 rounded-2xl border text-center transition active:scale-95 ${
                          isCurrent
                            ? 'bg-gradient-to-br from-emerald-500/35 to-teal-600/35 border-emerald-300 shadow-lg'
                            : unlocked
                            ? 'bg-white/10 hover:bg-white/15 border-white/15'
                            : 'bg-white/[0.03] border-white/5 opacity-45'
                        }`}
                      >
                        <div className="text-[9px] font-bold uppercase text-indigo-200 truncate">
                          {lvl.goal.clearIce ? '❄️ Frost' : '💎 Gems'}
                        </div>
                        <div className="text-lg font-black text-white leading-tight my-0.5">
                          {lvl.id}
                        </div>

                        {unlocked ? (
                          <div className="flex items-center justify-center gap-0.5 mt-0.5">
                            {[1, 2, 3].map((s) => (
                              <Star
                                key={s}
                                className={`w-3 h-3 ${
                                  s <= stars
                                    ? 'text-amber-300 fill-amber-300'
                                    : 'text-white/25'
                                }`}
                              />
                            ))}
                          </div>
                        ) : (
                          <Lock className="w-3.5 h-3.5 text-slate-400 mx-auto mt-1" />
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
