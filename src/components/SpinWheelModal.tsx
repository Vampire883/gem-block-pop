import React, { useState } from 'react';
import { Film, Sparkles, X } from 'lucide-react';
import { monetization } from '../services/monetization';
import { sound } from '../services/sound';
import {
  getRemainingAdSpinsToday,
  getTodayKey,
  hasFreeSpinToday,
} from '../services/storage';
import { PlayerProfile, PowerUpInventory } from '../types/game';

interface WheelSlice {
  label: string;
  short: string;
  color: string;
  coins?: number;
  powerUp?: keyof PowerUpInventory;
}

const SLICES: WheelSlice[] = [
  { label: '60 Coins', short: '🪙 60', color: '#e11d48', coins: 60 },
  { label: '+1 Hammer', short: '🔨 x1', color: '#2563eb', powerUp: 'hammer' },
  { label: '100 Coins', short: '🪙 100', color: '#16a34a', coins: 100 },
  { label: '+1 Rotate', short: '🔄 x1', color: '#9333ea', powerUp: 'rotate' },
  { label: '250 JACKPOT!', short: '👑 250', color: '#d97706', coins: 250 },
  { label: '+1 Fresh Tray', short: '🎲 x1', color: '#0891b2', powerUp: 'reroll' },
  { label: '80 Coins', short: '🪙 80', color: '#db2777', coins: 80 },
  { label: '+1 3x3 Bomb', short: '💣 x1', color: '#4f46e5', powerUp: 'bomb' },
];

interface SpinWheelModalProps {
  profile: PlayerProfile;
  onClose: () => void;
  onUpdateProfile: (updater: (prev: PlayerProfile) => PlayerProfile) => void;
}

export const SpinWheelModal: React.FC<SpinWheelModalProps> = ({
  profile,
  onClose,
  onUpdateProfile,
}) => {
  const [rotation, setRotation] = useState(0);
  const [spinning, setSpinning] = useState(false);
  const [wonSlice, setWonSlice] = useState<WheelSlice | null>(null);

  const freeReady = hasFreeSpinToday(profile);
  const adSpinsLeft = getRemainingAdSpinsToday(profile);

  const runSpin = (isAdSpin: boolean) => {
    setWonSlice(null);
    setSpinning(true);

    const prizeIndex = Math.floor(Math.random() * SLICES.length);
    const sliceDeg = 360 / SLICES.length; // 45 deg
    // Align chosen slice center to top pointer (0 deg)
    const targetAngle = 360 - (prizeIndex * sliceDeg + sliceDeg / 2);
    const fullSpins = 5 * 360;
    const nextRot = rotation + fullSpins + ((targetAngle - (rotation % 360) + 360) % 360);

    setRotation(nextRot);

    // Play ticking sounds while wheel decelerates
    [150, 320, 520, 760, 1050, 1400, 1820, 2300, 2850, 3450].forEach((ms) => {
      window.setTimeout(() => sound.wheelTick(), ms);
    });

    window.setTimeout(() => {
      const won = SLICES[prizeIndex];
      setSpinning(false);
      setWonSlice(won);
      sound.jackpot();

      const today = getTodayKey();
      onUpdateProfile((prev) => ({
        ...prev,
        coins: prev.coins + (won.coins || 0),
        powerUps: won.powerUp
          ? { ...prev.powerUps, [won.powerUp]: prev.powerUps[won.powerUp] + 1 }
          : prev.powerUps,
        lastFreeSpinDate: !isAdSpin ? today : prev.lastFreeSpinDate,
        adSpinsDate: isAdSpin ? today : prev.adSpinsDate,
        adSpinsUsedToday: isAdSpin
          ? (prev.adSpinsDate === today ? prev.adSpinsUsedToday : 0) + 1
          : prev.adSpinsUsedToday,
      }));
    }, 3900);
  };

  const handleAdSpin = async () => {
    if (spinning || adSpinsLeft <= 0) return;
    const ok = await monetization.showRewardedAd('Lucky Wheel Extra Spin');
    if (ok) {
      runSpin(true);
    }
  };

  const conicGradient = SLICES.map((s, idx) => {
    const start = idx * 45;
    const end = (idx + 1) * 45;
    return `${s.color} ${start}deg ${end}deg`;
  }).join(', ');

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="w-full max-w-sm rounded-3xl bg-gradient-to-b from-[#251f5e] to-[#110e2e] border border-white/15 p-5 text-center shadow-2xl animate-popIn">
        <div className="flex items-center justify-between mb-2">
          <div className="flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-amber-300" />
            <h2 className="text-lg font-black text-white">Lucky Spin Wheel</h2>
          </div>
          <button
            disabled={spinning}
            onClick={onClose}
            className="p-1.5 rounded-full bg-white/10 text-slate-300 hover:text-white disabled:opacity-30"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <p className="text-xs text-indigo-200 mb-4">
          Rozana Free Spin karein aur Coins, Bombs ya Jackpot jeetein!
        </p>

        {/* Wheel Container */}
        <div className="relative w-64 h-64 mx-auto my-3 flex items-center justify-center">
          {/* Top Pointer */}
          <div className="absolute -top-3 left-1/2 -translate-x-1/2 z-20 w-0 h-0 border-l-[12px] border-l-transparent border-r-[12px] border-r-transparent border-t-[22px] border-t-amber-300 drop-shadow-lg" />

          {/* Rotating Disc */}
          <div
            style={{
              background: `conic-gradient(${conicGradient})`,
              transform: `rotate(${rotation}deg)`,
              transition: spinning
                ? 'transform 3.85s cubic-bezier(0.15, 0.88, 0.22, 1)'
                : 'none',
            }}
            className="w-full h-full rounded-full border-4 border-amber-300 shadow-[0_0_28px_rgba(251,191,36,0.35)] relative overflow-hidden"
          >
            {SLICES.map((slice, idx) => {
              const angle = idx * 45 + 22.5;
              return (
                <div
                  key={idx}
                  style={{
                    transform: `translate(-50%, -50%) rotate(${angle}deg) translateY(-82px)`,
                  }}
                  className="absolute left-1/2 top-1/2 text-[11px] font-black text-white drop-shadow whitespace-nowrap"
                >
                  {slice.short}
                </div>
              );
            })}
          </div>

          {/* Center Hub */}
          <div className="absolute w-14 h-14 rounded-full bg-gradient-to-br from-amber-300 to-orange-500 border-4 border-white shadow-xl flex items-center justify-center text-slate-950 font-black text-xs z-10">
            SPIN
          </div>
        </div>

        {/* Won Banner */}
        {wonSlice && (
          <div className="my-3 py-2 px-4 rounded-2xl bg-emerald-500/20 border border-emerald-400/40 text-emerald-200 font-black text-sm animate-bounce">
            🎉 Mubarak! You won: {wonSlice.label}
          </div>
        )}

        {/* Spin Buttons */}
        <div className="mt-4 space-y-2.5">
          {freeReady ? (
            <button
              disabled={spinning}
              onClick={() => runSpin(false)}
              className="w-full py-3.5 rounded-2xl bg-gradient-to-r from-amber-400 via-orange-500 to-pink-500 text-slate-950 font-black text-sm shadow-lg active:scale-95 transition disabled:opacity-50"
            >
              {spinning ? 'Spinning...' : 'FREE DAILY SPIN!'}
            </button>
          ) : adSpinsLeft > 0 ? (
            <button
              disabled={spinning}
              onClick={handleAdSpin}
              className="w-full py-3.5 rounded-2xl bg-gradient-to-r from-emerald-400 to-teal-500 text-slate-950 font-black text-sm flex items-center justify-center gap-2 shadow-lg active:scale-95 transition disabled:opacity-50"
            >
              <Film className="w-4 h-4" />
              {spinning ? 'Spinning...' : `Extra Spin (${adSpinsLeft} Left Today)`}
            </button>
          ) : (
            <div className="py-3 rounded-2xl bg-white/5 border border-white/10 text-xs font-bold text-indigo-200">
              Aaj ke saare spins mukammal! Kal naye spins milenge.
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
