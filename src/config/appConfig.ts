/**
 * ============================================================================
 * GEM BLOCK POP - GOOGLE ADMOB TEST CONFIGURATION
 * ============================================================================
 * Android App ID: ca-app-pub-4579198601894923~5947832681
 * QA builds use Google's demo ad unit IDs, enforced by the Android bridge.
 * Live App-Ads.txt: https://vampire883.github.io/app-ads.txt
 */

export const APP_CONFIG = {
  appName: 'Gem Block Pop',
  packageId: 'com.gemblockpop.puzzle',
  version: '1.3.0',

  // Official Privacy Policy & Developer Portal (Hosted free on GitHub Pages)
  privacyPolicyUrl: 'https://vampire883.github.io/gem-block-pop/privacy-policy.html',
  developerWebsite: 'https://vampire883.github.io',
  supportEmail: 'shopathr@gmail.com',

  admob: {
    testMode: true,
    appId: 'ca-app-pub-4579198601894923~5947832681',
    rewardedAdUnitId: 'ca-app-pub-3940256099942544/5224354917',
    productionRewardedAdUnitId: 'ca-app-pub-4579198601894923/9559628844',
    interstitialAdUnitId: 'ca-app-pub-3940256099942544/1033173712',
    bannerAdUnitId: 'ca-app-pub-3940256099942544/6300978111',

    // Player-friendly Ad Pacing (High retention + steady revenue)
    interstitialEveryNGames: 2,
    interstitialCooldownMs: 75_000,
  },

  economy: {
    startingCoins: 180,
    rewardedAdCoins: 80,
    maxAdSpinsPerDay: 3,
    powerUpCosts: {
      hammer: 50,
      bomb: 100,
      rotate: 60,
      reroll: 75,
    },
    reviveCoinCost: 150,
  },
};
