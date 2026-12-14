/**
 * ============================================================================
 * GEM BLOCK POP — UNITY ADS MONETIZATION & STORE CONFIGURATION
 * ============================================================================
 * Unity Cloud Organization: shopathr (18968569840287)
 * Android Game ID: 800530399
 * Live App-Ads.txt: https://vampire883.github.io/app-ads.txt
 */

export const APP_CONFIG = {
  appName: 'Gem Block Pop',
  packageId: 'com.gemblockpop.puzzle',
  version: '1.2.0',

  // Official Privacy Policy & Developer Portal (Hosted free on GitHub Pages)
  privacyPolicyUrl: 'https://vampire883.github.io/gem-block-pop/privacy-policy.html',
  developerWebsite: 'https://vampire883.github.io',
  supportEmail: 'shopathr@gmail.com',

  unityAds: {
    // Live Production Mode (`false` = Real Earning Unity Ads!)
    // Agar sirf dummy test ads dekhne hon to `true` karein:
    useTestAds: false,

    gameId: '800530399',
    organizationCoreId: '18968569840287',

    placements: {
      banner: 'BP_Banner_Android',
      interstitial: 'BP_Interstitial_Android',
      rewarded: 'BP_Rewarded_Android',
    },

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
