import { Capacitor } from '@capacitor/core';
import {
  AdMob,
  BannerAdOptions,
  BannerAdPosition,
  BannerAdSize,
  RewardAdPluginEvents,
} from '@capacitor-community/admob';
import { APP_CONFIG } from '../config/appConfig';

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

  private get ids() {
    return APP_CONFIG.admob.useTestAds
      ? APP_CONFIG.admob.testIds
      : APP_CONFIG.admob.productionIds;
  }

  public async initialize(removeAds: boolean): Promise<void> {
    if (!Capacitor.isNativePlatform()) return;
    if (this.initialized) {
      if (removeAds) await this.hideBanner();
      return;
    }

    try {
      await AdMob.initialize({
        initializeForTesting: APP_CONFIG.admob.useTestAds,
      });
      this.initialized = true;
      if (!removeAds) {
        await this.showBanner();
      }
    } catch (err) {
      console.warn('AdMob init skipped or failed:', err);
    }
  }

  public async showBanner(): Promise<void> {
    if (!Capacitor.isNativePlatform()) return;
    try {
      const options: BannerAdOptions = {
        adId: this.ids.banner,
        adSize: BannerAdSize.ADAPTIVE_BANNER,
        position: BannerAdPosition.BOTTOM_CENTER,
        margin: 0,
        isTesting: APP_CONFIG.admob.useTestAds,
      };
      await AdMob.showBanner(options);
    } catch (err) {
      console.warn('Banner error:', err);
    }
  }

  public async hideBanner(): Promise<void> {
    if (!Capacitor.isNativePlatform()) return;
    try {
      await AdMob.hideBanner();
      await AdMob.removeBanner();
    } catch {
      // Ignore
    }
  }

  public async maybeShowInterstitial(removeAds: boolean): Promise<void> {
    if (removeAds) return;

    this.gamesSinceInterstitial += 1;
    const now = Date.now();
    const enoughGames =
      this.gamesSinceInterstitial >= APP_CONFIG.admob.interstitialEveryNGames;
    const cooldownPassed =
      now - this.lastInterstitialAt >= APP_CONFIG.admob.interstitialCooldownMs;

    if (!enoughGames || !cooldownPassed) return;

    this.gamesSinceInterstitial = 0;
    this.lastInterstitialAt = now;

    if (Capacitor.isNativePlatform()) {
      try {
        await AdMob.prepareInterstitial({
          adId: this.ids.interstitial,
          isTesting: APP_CONFIG.admob.useTestAds,
        });
        await AdMob.showInterstitial();
      } catch (err) {
        console.warn('Interstitial skipped:', err);
      }
      return;
    }

    // Browser preview simulator
    await this.runBrowserSim('interstitial', 'Game Break Interstitial', 2);
  }

  public async showRewardedAd(reason: string): Promise<boolean> {
    if (Capacitor.isNativePlatform()) {
      try {
        let earned = false;
        const rewardListener = await AdMob.addListener(
          RewardAdPluginEvents.Rewarded,
          () => {
            earned = true;
          }
        );

        await AdMob.prepareRewardVideoAd({
          adId: this.ids.rewarded,
          isTesting: APP_CONFIG.admob.useTestAds,
        });
        await AdMob.showRewardVideoAd();
        await rewardListener.remove();
        return earned;
      } catch (err) {
        console.warn('Native Rewarded Ad error:', err);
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
