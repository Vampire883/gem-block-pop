import React, { useCallback, useEffect, useState } from 'react';
import { APP_CONFIG } from './config/appConfig';
import { GAME_THEMES } from './data/themes';
import { AchievementsModal } from './components/AchievementsModal';
import { AdOverlay } from './components/AdOverlay';
import { AdventureModal } from './components/AdventureModal';
import { DailyRewardModal } from './components/DailyRewardModal';
import { GameScreen } from './components/GameScreen';
import { HomeScreen } from './components/HomeScreen';
import { SettingsModal } from './components/SettingsModal';
import { ShopModal } from './components/ShopModal';
import { VipModal } from './components/VipModal';
import { SpinWheelModal } from './components/SpinWheelModal';
import { monetization } from './services/monetization';
import { sound } from './services/sound';
import {
  DAILY_REWARDS,
  canClaimDailyReward,
  getTodayKey,
  getYesterdayKey,
  loadProfile,
  loadSavedClassicSession,
  saveClassicSession,
  saveProfile,
} from './services/storage';
import {
  GameMode,
  PlayerProfile,
  PowerUpInventory,
  SavedClassicSession,
  ThemeId,
} from './types/game';

export const App: React.FC = () => {
  const [profile, setProfile] = useState<PlayerProfile>(() => loadProfile());
  const [savedClassic, setSavedClassic] = useState<SavedClassicSession | null>(() =>
    loadSavedClassicSession()
  );
  const [resumeClassicFlag, setResumeClassicFlag] = useState(false);

  const [screen, setScreen] = useState<'home' | 'game'>('home');
  const [gameMode, setGameMode] = useState<GameMode>('classic');
  const [activeLevelId, setActiveLevelId] = useState<number>(1);
  const [gameSessionKey, setGameSessionKey] = useState(1);

  const [showShop, setShowShop] = useState(false);
  const [showVip, setShowVip] = useState(false);
  const [showAdventure, setShowAdventure] = useState(false);
  const [showDaily, setShowDaily] = useState(false);
  const [showWheel, setShowWheel] = useState(false);
  const [showAchievements, setShowAchievements] = useState(false);
  const [showSettings, setShowSettings] = useState(false);

  const updateProfile = useCallback(
    (updater: (prev: PlayerProfile) => PlayerProfile) => {
      setProfile((prev) => {
        const next = updater(prev);
        saveProfile(next);
        return next;
      });
    },
    []
  );

  const handleSaveClassic = useCallback((session: SavedClassicSession | null) => {
    setSavedClassic(session);
    saveClassicSession(session);
  }, []);

  // Sync audio, music & monetization with profile
  useEffect(() => {
    sound.soundEnabled = profile.soundEnabled;
    sound.hapticsEnabled = profile.hapticsEnabled;
    sound.profile = GAME_THEMES[profile.activeTheme].soundProfile;
    sound.setMusic(profile.musicEnabled);
    monetization.initialize(profile.removeAds);
  }, [
    profile.soundEnabled,
    profile.musicEnabled,
    profile.hapticsEnabled,
    profile.activeTheme,
    profile.removeAds,
  ]);

  // Handle Android hardware Back button / Escape gracefully!
  useEffect(() => {
    const closeTopLayer = (): boolean => {
      if (showVip) {
        setShowVip(false);
        return true;
      }
      if (showSettings) {
        setShowSettings(false);
        return true;
      }
      if (showAchievements) {
        setShowAchievements(false);
        return true;
      }
      if (showWheel) {
        setShowWheel(false);
        return true;
      }
      if (showDaily) {
        setShowDaily(false);
        return true;
      }
      if (showAdventure) {
        setShowAdventure(false);
        return true;
      }
      if (showShop) {
        setShowShop(false);
        return true;
      }
      if (screen === 'game') {
        setScreen('home');
        return true;
      }
      return false;
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        closeTopLayer();
      }
    };

    const onBackButton = (ev: Event) => {
      const customEv = ev as CustomEvent<{ register: (priority: number, handler: () => void) => void }>;
      if (customEv.detail?.register) {
        customEv.detail.register(10, () => {
          closeTopLayer();
        });
      } else if (closeTopLayer()) {
        ev.preventDefault();
      }
    };

    window.addEventListener('keydown', onKeyDown);
    document.addEventListener('backbutton', onBackButton);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      document.removeEventListener('backbutton', onBackButton);
    };
  }, [
    showVip,
    showSettings,
    showAchievements,
    showWheel,
    showDaily,
    showAdventure,
    showShop,
    screen,
  ]);

  const activeTheme = GAME_THEMES[profile.activeTheme];

  const handleClaimDaily = async (doubleWithAd: boolean) => {
    if (!canClaimDailyReward(profile)) return;

    let multiplier = 1;
    if (doubleWithAd) {
      const ok = await monetization.showRewardedAd('2X Daily Login Bonus');
      if (!ok) return;
      multiplier = 2;
    }

    const continuing = profile.lastDailyClaim === getYesterdayKey();
    const newStreak = continuing ? profile.dailyStreak + 1 : 1;
    const rewardItem = DAILY_REWARDS[(newStreak - 1) % 7];

    sound.levelWin();
    updateProfile((prev) => ({
      ...prev,
      coins: prev.coins + rewardItem.coins * multiplier,
      dailyStreak: newStreak,
      lastDailyClaim: getTodayKey(),
      powerUps: rewardItem.bonus
        ? {
            ...prev.powerUps,
            [rewardItem.bonus]: prev.powerUps[rewardItem.bonus] + multiplier,
          }
        : prev.powerUps,
    }));
  };

  const handleUnlockThemeCoins = (id: ThemeId) => {
    const t = GAME_THEMES[id];
    if (profile.coins < t.coinPrice) return;
    sound.levelWin();
    updateProfile((prev) => ({
      ...prev,
      coins: prev.coins - t.coinPrice,
      unlockedThemes: Array.from(new Set([...prev.unlockedThemes, id])),
      activeTheme: id,
    }));
  };

  const handleUnlockThemeAd = async (id: ThemeId) => {
    const t = GAME_THEMES[id];
    const ok = await monetization.showRewardedAd(`Unlock ${t.name} Theme`);
    if (!ok) return;

    updateProfile((prev) => {
      const nextCount = (prev.themeAdProgress[id] || 0) + 1;
      const unlocked = nextCount >= t.adsRequired;
      if (unlocked) sound.levelWin();
      return {
        ...prev,
        themeAdProgress: { ...prev.themeAdProgress, [id]: nextCount },
        unlockedThemes: unlocked
          ? Array.from(new Set([...prev.unlockedThemes, id]))
          : prev.unlockedThemes,
        activeTheme: unlocked ? id : prev.activeTheme,
      };
    });
  };

  const handleBuyPowerUp = (type: keyof PowerUpInventory) => {
    const cost = APP_CONFIG.economy.powerUpCosts[type];
    if (profile.coins < cost) return;
    sound.tap();
    updateProfile((prev) => ({
      ...prev,
      coins: prev.coins - cost,
      powerUps: { ...prev.powerUps, [type]: prev.powerUps[type] + 1 },
    }));
  };

  const handleWatchAdForCoins = async () => {
    const ok = await monetization.showRewardedAd(
      `+${APP_CONFIG.economy.rewardedAdCoins} Free Coins`
    );
    if (ok) {
      sound.levelWin();
      updateProfile((prev) => ({
        ...prev,
        coins: prev.coins + APP_CONFIG.economy.rewardedAdCoins,
      }));
    }
  };

  const handleClaimAchievement = (id: string, rewardCoins: number) => {
    sound.jackpot();
    updateProfile((prev) => {
      if (prev.claimedAchievements.includes(id)) return prev;
      return {
        ...prev,
        coins: prev.coins + rewardCoins,
        claimedAchievements: [...prev.claimedAchievements, id],
      };
    });
  };

  return (
    <div
      style={{ background: activeTheme.appBg }}
      className="app-shell w-screen flex flex-col overflow-hidden text-white"
    >
      {screen === 'home' ? (
        <HomeScreen
          profile={profile}
          savedSession={savedClassic}
          onContinueClassic={() => {
            sound.tap();
            setGameMode('classic');
            setResumeClassicFlag(true);
            setGameSessionKey((k) => k + 1);
            setScreen('game');
          }}
          onPlayNewClassic={() => {
            sound.tap();
            handleSaveClassic(null);
            setGameMode('classic');
            setResumeClassicFlag(false);
            setGameSessionKey((k) => k + 1);
            setScreen('game');
          }}
          onOpenAdventure={() => {
            sound.tap();
            setShowAdventure(true);
          }}
          onOpenShop={() => {
            sound.tap();
            setShowShop(true);
          }}
          onOpenDaily={() => {
            sound.tap();
            setShowDaily(true);
          }}
          onOpenWheel={() => {
            sound.tap();
            setShowWheel(true);
          }}
          onOpenAchievements={() => {
            sound.tap();
            setShowAchievements(true);
          }}
          onOpenSettings={() => {
            sound.tap();
            setShowSettings(true);
          }}
        />
      ) : (
        <GameScreen
          key={gameSessionKey}
          mode={gameMode}
          levelId={activeLevelId}
          initialClassicSession={resumeClassicFlag ? savedClassic : null}
          profile={profile}
          onExit={() => setScreen('home')}
          onUpdateProfile={updateProfile}
          onSaveClassicSession={handleSaveClassic}
          onNextLevel={(nextId) => setActiveLevelId(nextId)}
        />
      )}

      {/* Modals */}
      {showShop && (
        <ShopModal
          profile={profile}
          onClose={() => setShowShop(false)}
          onSelectTheme={(id) => {
            sound.tap();
            updateProfile((prev) => ({ ...prev, activeTheme: id }));
          }}
          onUnlockThemeCoins={handleUnlockThemeCoins}
          onUnlockThemeAd={handleUnlockThemeAd}
          onBuyPowerUp={handleBuyPowerUp}
          onWatchAdForCoins={handleWatchAdForCoins}
          onOpenVip={() => {
            sound.tap();
            setShowVip(true);
          }}
        />
      )}

      {showVip && <VipModal onClose={() => setShowVip(false)} />}

      {showAdventure && (
        <AdventureModal
          profile={profile}
          onClose={() => setShowAdventure(false)}
          onSelectLevel={(lvlId) => {
            sound.tap();
            setGameMode('adventure');
            setActiveLevelId(lvlId);
            setShowAdventure(false);
            setGameSessionKey((k) => k + 1);
            setScreen('game');
          }}
        />
      )}

      {showDaily && (
        <DailyRewardModal
          profile={profile}
          onClose={() => setShowDaily(false)}
          onClaim={handleClaimDaily}
        />
      )}

      {showWheel && (
        <SpinWheelModal
          profile={profile}
          onClose={() => setShowWheel(false)}
          onUpdateProfile={updateProfile}
        />
      )}

      {showAchievements && (
        <AchievementsModal
          profile={profile}
          onClose={() => setShowAchievements(false)}
          onClaimAchievement={handleClaimAchievement}
        />
      )}

      {showSettings && (
        <SettingsModal
          profile={profile}
          onClose={() => setShowSettings(false)}
          onToggleSound={() =>
            updateProfile((prev) => ({ ...prev, soundEnabled: !prev.soundEnabled }))
          }
          onToggleMusic={() =>
            updateProfile((prev) => ({ ...prev, musicEnabled: !prev.musicEnabled }))
          }
          onToggleHaptics={() =>
            updateProfile((prev) => ({ ...prev, hapticsEnabled: !prev.hapticsEnabled }))
          }
        />
      )}

      {/* AdMob Banner & Simulator Layer */}
      <AdOverlay removeAds={profile.removeAds} />
    </div>
  );
};
