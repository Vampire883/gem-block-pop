import React from 'react';
import {
  Check,
  Coins,
  Crown,
  Film,
  Flame,
  Hammer,
  Palette,
  RefreshCw,
  RotateCw,
  X,
} from 'lucide-react';
import { APP_CONFIG } from '../config/appConfig';
import { THEME_LIST } from '../data/themes';
import { PlayerProfile, PowerUpInventory, ThemeId } from '../types/game';

interface ShopModalProps {
  profile: PlayerProfile;
  onClose: () => void;
  onSelectTheme: (id: ThemeId) => void;
  onUnlockThemeCoins: (id: ThemeId) => void;
  onUnlockThemeAd: (id: ThemeId) => void;
  onBuyPowerUp: (type: keyof PowerUpInventory) => void;
  onWatchAdForCoins: () => void;
  onToggleVipRemoveAds: () => void;
}

export const ShopModal: React.FC<ShopModalProps> = ({
  profile,
  onClose,
  onSelectTheme,
  onUnlockThemeCoins,
  onUnlockThemeAd,
  onBuyPowerUp,
  onWatchAdForCoins,
  onToggleVipRemoveAds,
}) => {
  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-3">
      <div className="w-full max-w-md max-h-[88vh] flex flex-col rounded-3xl bg-gradient-to-b from-[#1f1c4d] to-[#110f2c] border border-white/15 shadow-2xl overflow-hidden animate-popIn">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-white/10">
          <div className="flex items-center gap-2">
            <Palette className="w-5 h-5 text-amber-400" />
            <h2 className="text-lg font-black text-white">Themes & Store</h2>
          </div>
          <div className="flex items-center gap-2">
            <div className="px-3 py-1 rounded-full bg-amber-500/20 border border-amber-400/40 flex items-center gap-1.5 text-xs font-extrabold text-amber-300">
              <Coins className="w-3.5 h-3.5" /> {profile.coins}
            </div>
            <button
              onClick={onClose}
              className="p-1.5 rounded-full bg-white/10 text-slate-300 hover:text-white"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Scrollable Content */}
        <div className="overflow-y-auto p-4 space-y-5">
          {/* Free Coins Rewarded Ad */}
          <div className="p-3.5 rounded-2xl bg-gradient-to-r from-amber-500/25 via-orange-500/20 to-pink-500/25 border border-amber-400/40 flex items-center justify-between gap-3">
            <div>
              <div className="text-xs font-black text-amber-300 uppercase">Free Coins</div>
              <div className="text-sm font-bold text-white">
                +{APP_CONFIG.economy.rewardedAdCoins} Coins Instant!
              </div>
            </div>
            <button
              onClick={onWatchAdForCoins}
              className="px-3.5 py-2 rounded-xl bg-gradient-to-r from-amber-400 to-orange-500 text-slate-950 font-black text-xs flex items-center gap-1.5 shadow active:scale-95 transition shrink-0"
            >
              <Film className="w-3.5 h-3.5" /> Watch Ad
            </button>
          </div>

          {/* Visual Themes */}
          <div>
            <h3 className="text-xs font-extrabold uppercase tracking-wider text-indigo-200 mb-2.5">
              Board & Block Themes
            </h3>
            <div className="grid grid-cols-1 gap-2.5">
              {THEME_LIST.map((t) => {
                const unlocked = profile.unlockedThemes.includes(t.id);
                const active = profile.activeTheme === t.id;
                const adCount = profile.themeAdProgress[t.id] || 0;

                return (
                  <div
                    key={t.id}
                    className={`p-3 rounded-2xl border flex items-center justify-between gap-3 ${
                      active
                        ? 'bg-white/15 border-amber-400 shadow-md'
                        : 'bg-white/5 border-white/10'
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div
                        style={{ background: t.boardBg, borderColor: t.boardBorder }}
                        className="w-11 h-11 rounded-xl border p-1.5 grid grid-cols-2 gap-1 shrink-0"
                      >
                        <div style={{ background: t.blocks.ruby.bg }} className="rounded-[3px]" />
                        <div style={{ background: t.blocks.sapphire.bg }} className="rounded-[3px]" />
                        <div style={{ background: t.blocks.amber.bg }} className="rounded-[3px]" />
                        <div style={{ background: t.blocks.emerald.bg }} className="rounded-[3px]" />
                      </div>
                      <div className="min-w-0">
                        <div className="text-sm font-extrabold text-white truncate">{t.name}</div>
                        <div className="text-[11px] text-indigo-200 truncate">{t.subtitle}</div>
                      </div>
                    </div>

                    {unlocked ? (
                      <button
                        onClick={() => onSelectTheme(t.id)}
                        disabled={active}
                        className={`px-3 py-2 rounded-xl text-xs font-extrabold flex items-center gap-1 shrink-0 ${
                          active
                            ? 'bg-emerald-500/25 text-emerald-300 border border-emerald-400/40'
                            : 'bg-white/15 hover:bg-white/25 text-white'
                        }`}
                      >
                        {active ? (
                          <>
                            <Check className="w-3.5 h-3.5" /> Active
                          </>
                        ) : (
                          'Use'
                        )}
                      </button>
                    ) : (
                      <div className="flex flex-col gap-1.5 shrink-0">
                        <button
                          onClick={() => onUnlockThemeCoins(t.id)}
                          disabled={profile.coins < t.coinPrice}
                          className="px-2.5 py-1.5 rounded-lg bg-amber-400 disabled:opacity-40 text-slate-950 font-black text-[11px] flex items-center justify-center gap-1"
                        >
                          <Coins className="w-3 h-3" /> {t.coinPrice}
                        </button>
                        <button
                          onClick={() => onUnlockThemeAd(t.id)}
                          className="px-2.5 py-1.5 rounded-lg bg-indigo-500 hover:bg-indigo-400 text-white font-bold text-[11px] flex items-center justify-center gap-1"
                        >
                          <Film className="w-3 h-3" /> {adCount}/{t.adsRequired} Ads
                        </button>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* 4 Power-Ups Refill */}
          <div>
            <h3 className="text-xs font-extrabold uppercase tracking-wider text-indigo-200 mb-2.5">
              Power-Ups Refill
            </h3>
            <div className="grid grid-cols-2 gap-2.5">
              <div className="p-2.5 rounded-2xl bg-white/5 border border-white/10 text-center">
                <Hammer className="w-5 h-5 text-amber-300 mx-auto mb-1" />
                <div className="text-xs font-extrabold text-white">1x1 Hammer</div>
                <div className="text-[10px] text-indigo-200 mb-2">
                  Owned: {profile.powerUps.hammer}
                </div>
                <button
                  onClick={() => onBuyPowerUp('hammer')}
                  disabled={profile.coins < APP_CONFIG.economy.powerUpCosts.hammer}
                  className="w-full py-1.5 rounded-lg bg-amber-400 disabled:opacity-40 text-slate-950 font-black text-[11px]"
                >
                  {APP_CONFIG.economy.powerUpCosts.hammer} Coins
                </button>
              </div>

              <div className="p-2.5 rounded-2xl bg-white/5 border border-white/10 text-center">
                <Flame className="w-5 h-5 text-rose-400 mx-auto mb-1" />
                <div className="text-xs font-extrabold text-white">3x3 Bomb</div>
                <div className="text-[10px] text-indigo-200 mb-2">
                  Owned: {profile.powerUps.bomb}
                </div>
                <button
                  onClick={() => onBuyPowerUp('bomb')}
                  disabled={profile.coins < APP_CONFIG.economy.powerUpCosts.bomb}
                  className="w-full py-1.5 rounded-lg bg-amber-400 disabled:opacity-40 text-slate-950 font-black text-[11px]"
                >
                  {APP_CONFIG.economy.powerUpCosts.bomb} Coins
                </button>
              </div>

              <div className="p-2.5 rounded-2xl bg-white/5 border border-white/10 text-center">
                <RotateCw className="w-5 h-5 text-sky-400 mx-auto mb-1" />
                <div className="text-xs font-extrabold text-white">Rotate Tray</div>
                <div className="text-[10px] text-indigo-200 mb-2">
                  Owned: {profile.powerUps.rotate}
                </div>
                <button
                  onClick={() => onBuyPowerUp('rotate')}
                  disabled={profile.coins < APP_CONFIG.economy.powerUpCosts.rotate}
                  className="w-full py-1.5 rounded-lg bg-amber-400 disabled:opacity-40 text-slate-950 font-black text-[11px]"
                >
                  {APP_CONFIG.economy.powerUpCosts.rotate} Coins
                </button>
              </div>

              <div className="p-2.5 rounded-2xl bg-white/5 border border-white/10 text-center">
                <RefreshCw className="w-5 h-5 text-emerald-400 mx-auto mb-1" />
                <div className="text-xs font-extrabold text-white">Fresh Tray</div>
                <div className="text-[10px] text-indigo-200 mb-2">
                  Owned: {profile.powerUps.reroll}
                </div>
                <button
                  onClick={() => onBuyPowerUp('reroll')}
                  disabled={profile.coins < APP_CONFIG.economy.powerUpCosts.reroll}
                  className="w-full py-1.5 rounded-lg bg-amber-400 disabled:opacity-40 text-slate-950 font-black text-[11px]"
                >
                  {APP_CONFIG.economy.powerUpCosts.reroll} Coins
                </button>
              </div>
            </div>
          </div>

          {/* VIP / Remove Ads (IAP Ready) */}
          <div className="p-3.5 rounded-2xl bg-gradient-to-r from-purple-600/30 to-pink-600/30 border border-purple-400/40 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <Crown className="w-6 h-6 text-amber-300 shrink-0" />
              <div>
                <div className="text-sm font-black text-white">Remove Forced Ads (VIP)</div>
                <div className="text-[11px] text-purple-200">
                  Banner & Interstitial ads hatayein (Google Play Billing ready)
                </div>
              </div>
            </div>
            <button
              onClick={onToggleVipRemoveAds}
              className={`px-3 py-2 rounded-xl font-black text-xs shrink-0 ${
                profile.removeAds
                  ? 'bg-emerald-500/30 text-emerald-200 border border-emerald-400/40'
                  : 'bg-white text-purple-950'
              }`}
            >
              {profile.removeAds ? 'VIP Active' : 'Test VIP'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
