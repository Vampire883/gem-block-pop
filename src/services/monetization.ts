import { Capacitor, registerPlugin } from '@capacitor/core';
import { APP_CONFIG } from '../config/appConfig';

interface AdResult {
  shown: boolean;
  rewarded: boolean;
  state?: string;
  error?: string;
  code?: string;
  stage?: string;
}

interface AdMobPluginNative {
  initialize(options: {
    appId: string;
    testMode: boolean;
  }): Promise<{ initialized: boolean; error?: string; code?: string }>;
  showBanner(options: { placementId: string }): Promise<{ loaded: boolean; error?: string; code?: string }>;
  hideBanner(): Promise<void>;
  showInterstitial(options: {
    placementId: string;
  }): Promise<AdResult>;
  showRewarded(options: {
    placementId: string;
  }): Promise<AdResult>;
}

const AdMobNative = registerPlugin<AdMobPluginNative>('AdMobPlugin');

export type SimulatedAdState =
  | null
  | {
      kind: 'rewarded' | 'interstitial';
      reason: string;
      secondsLeft: number;
      resolve: (rewarded: boolean) => void;
    };

type SimListener = (state: SimulatedAdState) => void;

export interface AdIssue {
  stage: string;
  code: string;
  message: string;
  placementId?: string;
  at: string;
}

export interface AdUiState {
  loadingRewarded: boolean;
  issue: AdIssue | null;
}

export class MonetizationService {
  private initialized = false;
  private initialization: Promise<void> | null = null;
  private initializationIssue: AdIssue | null = null;
  private removeAds = false;
  private fullScreenBusy = false;
  private bannerRequest: Promise<void> | null = null;
  private bannerVisible = false;
  private lastInterstitialAt = 0;
  private gamesSinceInterstitial = 0;
  private simState: SimulatedAdState = null;
  private listeners = new Set<SimListener>();
  private timer: number | null = null;
  private ui: AdUiState = { loadingRewarded: false, issue: null };
  private uiListeners = new Set<(state: AdUiState) => void>();
  private diagnostics: AdIssue[] = [];

  public subscribeUi(listener: (state: AdUiState) => void): () => void {
    this.uiListeners.add(listener);
    listener(this.ui);
    return () => this.uiListeners.delete(listener);
  }

  private updateUi(patch: Partial<AdUiState>) {
    this.ui = { ...this.ui, ...patch };
    this.uiListeners.forEach((listener) => listener(this.ui));
  }

  public dismissIssue() {
    this.updateUi({ issue: null });
  }

  private record(stage: string, code: string, message: string, placementId?: string): AdIssue {
    const issue = { stage, code, message, placementId, at: new Date().toISOString() };
    this.diagnostics = [...this.diagnostics.slice(-11), issue];
    if (['STARTED', 'READY', 'LOADED', 'SHOWN', 'COMPLETED'].includes(code)) {
      console.info('[GemBlockPop Ads]', JSON.stringify(issue));
    } else {
      console.error('[GemBlockPop Ads]', JSON.stringify(issue));
    }
    return issue;
  }

  private errorMessage(error: unknown): string {
    return error instanceof Error ? error.message : String(error);
  }

  public getDiagnosticsReport(): string {
    return JSON.stringify({
      appVersion: APP_CONFIG.version,
      platform: Capacitor.getPlatform(),
      pluginAvailable: Capacitor.isPluginAvailable('AdMobPlugin'),
      sdkInitialized: this.initialized,
      clientRequestsTestAds: APP_CONFIG.admob.testMode,
      provider: 'Google AdMob',
      note: 'This build uses Google demo ad units. Browser previews are simulations, not native SDK verification.',
      appId: APP_CONFIG.admob.appId,
      rewardedAdUnitId: APP_CONFIG.admob.rewardedAdUnitId,
      productionRewardedAdUnitId: APP_CONFIG.admob.productionRewardedAdUnitId,
      forcedAdsDisabled: this.removeAds,
      bannerLoaded: this.bannerVisible,
      recentEvents: this.diagnostics,
    }, null, 2);
  }

  public subscribe(listener: SimListener): () => void {
    this.listeners.add(listener);
    listener(this.simState);
    return () => this.listeners.delete(listener);
  }

  private emit() {
    this.listeners.forEach((fn) => fn(this.simState));
  }

  public async initialize(removeAds: boolean): Promise<void> {
    this.removeAds = removeAds;
    if (!Capacitor.isNativePlatform()) return;

    // App startup, theme changes, and a rewarded tap can all arrive together.
    // They must share one SDK initialization instead of racing each other.
    if (!this.initialized) {
      if (!this.initialization) {
        this.initialization = this.initializeSdk().finally(() => {
          this.initialization = null;
        });
      }
      await this.initialization;
    }

    if (!this.initialized) return;
    if (this.removeAds) {
      if (this.bannerVisible || this.bannerRequest) await this.hideBanner();
    } else if (!this.bannerVisible) {
      // A slow/no-fill banner must not hold up a rewarded ad request.
      void this.showBanner();
    }
  }

  private async initializeSdk(): Promise<void> {
    try {
      const { appId, testMode } = APP_CONFIG.admob;
      this.record('initialize', 'STARTED', 'Initializing Google AdMob with demo ad units.');
      const res = await AdMobNative.initialize({
        appId,
        testMode,
      });
      this.initialized = Boolean(res?.initialized);
      if (this.initialized) {
        this.initializationIssue = null;
        this.record('initialize', 'READY', 'Google AdMob initialized.');
      } else {
        this.initializationIssue = this.record('initialize', res?.code || 'INIT_FAILED',
          res?.error || 'Google AdMob did not initialize.');
      }
    } catch (err) {
      this.initializationIssue = this.record('initialize', 'BRIDGE_ERROR', this.errorMessage(err));
    }
  }

  public async showBanner(): Promise<void> {
    if (!Capacitor.isNativePlatform() || !this.initialized || this.removeAds) return;
    if (this.bannerRequest) return this.bannerRequest;
    this.bannerRequest = this.loadBanner().finally(() => { this.bannerRequest = null; });
    return this.bannerRequest;
  }

  private async loadBanner(): Promise<void> {
    const placement = APP_CONFIG.admob.bannerAdUnitId;
    try {
      const res = await AdMobNative.showBanner({ placementId: placement });
      this.bannerVisible = Boolean(res?.loaded) && !this.removeAds;
      this.record('banner', res?.loaded ? 'LOADED' : res?.code || 'LOAD_FAILED',
        res?.error || (res?.loaded ? 'Banner loaded.' : 'Banner was not loaded.'), placement);
    } catch (err) {
      this.bannerVisible = false;
      this.record('banner', 'BRIDGE_ERROR', this.errorMessage(err), placement);
    }
  }

  public async hideBanner(): Promise<void> {
    if (!Capacitor.isNativePlatform()) return;
    try {
      await AdMobNative.hideBanner();
      this.bannerVisible = false;
    } catch {
      // Ignore
    }
  }

  public async maybeShowInterstitial(removeAds: boolean): Promise<void> {
    this.removeAds = removeAds;
    if (removeAds || this.fullScreenBusy) return;

    this.gamesSinceInterstitial += 1;
    const now = Date.now();
    const enoughGames =
      this.gamesSinceInterstitial >= APP_CONFIG.admob.interstitialEveryNGames;
    const cooldownPassed =
      now - this.lastInterstitialAt >= APP_CONFIG.admob.interstitialCooldownMs;

    if (!enoughGames || !cooldownPassed) return;

    this.fullScreenBusy = true;
    if (Capacitor.isNativePlatform()) {
      try {
        if (!this.initialized) await this.initialize(removeAds);
        if (!this.initialized) return;
        const res = await AdMobNative.showInterstitial({
          placementId: APP_CONFIG.admob.interstitialAdUnitId,
        });
        this.record(res?.stage || 'interstitial', res?.shown ? 'SHOWN' : res?.code || 'AD_FAILED',
          res?.error || (res?.shown ? 'Interstitial completed.' : 'Interstitial unavailable.'),
          APP_CONFIG.admob.interstitialAdUnitId);
        // Failed requests must not consume a successful-display cooldown.
        if (res?.shown) {
          this.gamesSinceInterstitial = 0;
          this.lastInterstitialAt = Date.now();
        }
      } catch (err) {
        this.record('interstitial', 'BRIDGE_ERROR', this.errorMessage(err));
      } finally {
        this.fullScreenBusy = false;
      }
      return;
    }

    // Browser preview simulator
    try {
      await this.runBrowserSim('interstitial', 'Game Break Interstitial', 2);
      this.gamesSinceInterstitial = 0;
      this.lastInterstitialAt = Date.now();
    } finally {
      this.fullScreenBusy = false;
    }
  }

  public async showRewardedAd(reason: string, continueOnFailure = false): Promise<boolean> {
    // Returning false to a second tap avoids issuing two requests/rewards.
    if (this.fullScreenBusy) return false;
    this.fullScreenBusy = true;
    if (Capacitor.isNativePlatform()) {
      this.updateUi({ loadingRewarded: true, issue: null });
      try {
        if (!this.initialized) await this.initialize(this.removeAds);
        if (!this.initialized) {
          this.updateUi({ issue: this.initializationIssue });
          return continueOnFailure;
        }
        const res = await AdMobNative.showRewarded({
          placementId: APP_CONFIG.admob.rewardedAdUnitId,
        });
        const completed = Boolean(res?.shown && res?.rewarded && res?.state === 'COMPLETED');
        const issue = this.record(res?.stage || 'rewarded',
          completed ? 'COMPLETED' : res?.code || (res?.shown ? 'SKIPPED' : 'AD_FAILED'),
          res?.error || (completed ? 'Rewarded ad completed.' : res?.shown
            ? 'Ad closed before completion. No reward was granted.' : 'AdMob did not show the ad.'),
          APP_CONFIG.admob.rewardedAdUnitId);
        if (!completed) this.updateUi({ issue });
        // A failed load may permit a revive, but never creates optional bonus currency.
        return completed || (continueOnFailure && !res?.shown && Boolean(res?.error || res?.code));
      } catch (err) {
        this.updateUi({ issue: this.record('rewarded', 'BRIDGE_ERROR', this.errorMessage(err)) });
        return continueOnFailure;
      } finally {
        this.fullScreenBusy = false;
        this.updateUi({ loadingRewarded: false });
      }
    }

    // Browser preview interactive simulator (3 seconds)
    try {
      return await this.runBrowserSim('rewarded', reason, 3);
    } finally {
      this.fullScreenBusy = false;
    }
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
