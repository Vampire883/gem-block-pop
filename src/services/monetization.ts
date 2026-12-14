import { Capacitor, registerPlugin } from '@capacitor/core';
import { APP_CONFIG } from '../config/appConfig';

interface UnityAdsPluginNative {
  initialize(options: {
    gameId: string;
    testMode: boolean;
    interstitialId: string;
    rewardedId: string;
  }): Promise<{ initialized: boolean; error?: string }>;
  showBanner(options: { placementId: string }): Promise<void>;
  hideBanner(): Promise<void>;
  showInterstitial(options: {
    placementId: string;
  }): Promise<{ shown: boolean; rewarded: boolean; state?: string; error?: string }>;
  showRewarded(options: {
    placementId: string;
  }): Promise<{ shown: boolean; rewarded: boolean; state?: string; error?: string }>;
}

const UnityAdsNative = registerPlugin<UnityAdsPluginNative>('UnityAdsPlugin');

export type SimulatedAdState =
  | null
  | {
      kind: 'rewarded' | 'interstitial';
      reason: string;
      secondsLeft: number;
      resolve: (rewarded: boolean) => void;
    };

type SimListener = (state: SimulatedAdState) => void;

class MonetizationService {
  private initialized = false;
  private bannerVisible = false;
  private lastInterstitialAt = 0;
  private gamesSinceInterstitial = 0;
  private simState: SimulatedAdState = null;
  private listeners = new Set<SimListener>();
  private timer: number | null = null;

  public subscribe(listener: SimListener): () => void {
    this.listeners.add(listener);
    listener(this.simState);
    return () => this.listeners.delete(listener);
  }

  private emit() {
    this.listeners.forEach((fn) => fn(this.simState));
  }

  public async initialize(removeAds: boolean): Promise<void> {
    if (!Capacitor.isNativePlatform()) return;

    if (this.initialized) {
      if (removeAds && this.bannerVisible) {
        await this.hideBanner();
      } else if (!removeAds && !this.bannerVisible) {
        await this.showBanner();
      }
      return;
    }

    try {
      const { gameId, useTestAds, placements } = APP_CONFIG.unityAds;
      const res = await UnityAdsNative.initialize({
        gameId,
        testMode: useTestAds,
        interstitialId: placements.interstitial,
        rewardedId: placements.rewarded,
      });
      this.initialized = Boolean(res?.initialized);
      if (this.initialized && !removeAds) {
        await this.showBanner();
      }
    } catch (err) {
      console.warn('Unity Ads init skipped or failed:', err);
    }
  }

  public async showBanner(): Promise<void> {
    if (!Capacitor.isNativePlatform()) return;
    try {
      await UnityAdsNative.showBanner({
        placementId: APP_CONFIG.unityAds.placements.banner,
      });
      this.bannerVisible = true;
    } catch (err) {
      console.warn('Unity Banner error:', err);
    }
  }

  public async hideBanner(): Promise<void> {
    if (!Capacitor.isNativePlatform()) return;
    try {
      await UnityAdsNative.hideBanner();
      this.bannerVisible = false;
    } catch {
      // Ignore
    }
  }

  public async maybeShowInterstitial(removeAds: boolean): Promise<void> {
    if (removeAds) return;

    this.gamesSinceInterstitial += 1;
    const now = Date.now();
    const enoughGames =
      this.gamesSinceInterstitial >= APP_CONFIG.unityAds.interstitialEveryNGames;
    const cooldownPassed =
      now - this.lastInterstitialAt >= APP_CONFIG.unityAds.interstitialCooldownMs;

    if (!enoughGames || !cooldownPassed) return;

    this.gamesSinceInterstitial = 0;
    this.lastInterstitialAt = now;

    if (Capacitor.isNativePlatform()) {
      try {
        if (!this.initialized) {
          await this.initialize(removeAds);
        }
        await UnityAdsNative.showInterstitial({
          placementId: APP_CONFIG.unityAds.placements.interstitial,
        });
      } catch (err) {
        console.warn('Unity Interstitial skipped:', err);
      }
      return;
    }

    // Browser preview simulator
    await this.runBrowserSim('interstitial', 'Game Break Interstitial', 2);
  }

  public async showRewardedAd(reason: string): Promise<boolean> {
    if (Capacitor.isNativePlatform()) {
      try {
        if (!this.initialized) {
          await this.initialize(false);
        }
        const res = await UnityAdsNative.showRewarded({
          placementId: APP_CONFIG.unityAds.placements.rewarded,
        });
        return Boolean(res?.rewarded);
      } catch (err) {
        console.warn('Unity Rewarded Ad error:', err);
        return false;
      }
    }

    // Browser preview interactive simulator (3 seconds)
    return this.runBrowserSim('rewarded', reason, 3);
  }

  private runBrowserSim(
    kind: 'rewarded' | 'interstitial',
    reason: string,
    durationSec: number
  ): Promise<boolean> {
    if (this.timer) {
      window.clearInterval(this.timer);
      this.timer = null;
    }

    return new Promise<boolean>((resolve) => {
      this.simState = {
        kind,
        reason,
        secondsLeft: durationSec,
        resolve: (ok: boolean) => {
          if (this.timer) {
            window.clearInterval(this.timer);
            this.timer = null;
          }
          this.simState = null;
          this.emit();
          resolve(ok);
        },
      };
      this.emit();

      this.timer = window.setInterval(() => {
        if (!this.simState) return;
        const next = Math.max(0, this.simState.secondsLeft - 1);
        this.simState = { ...this.simState, secondsLeft: next };
        this.emit();
        if (next === 0 && this.timer) {
          window.clearInterval(this.timer);
          this.timer = null;
        }
      }, 1000);
    });
  }
}

export const monetization = new MonetizationService();
