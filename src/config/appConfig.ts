/**
 * ============================================================================
 * GEM BLOCK POP — MONETIZATION & PLAY STORE CONFIGURATION
 * ============================================================================
 * Jab aap apna Google AdMob account bana lein, sirf `useTestAds` ko `false` karein
 * aur neeche apni asli AdMob Unit IDs paste kar dein.
 * Test ke dauran Google ki official Test IDs lagi hui hain taake aapka AdMob
 * account hamesha 100% safe rahe (No Invalid Traffic Ban!).
 */

export const APP_CONFIG = {
  appName: 'Gem Block Pop',
  packageId: 'com.gemblockpop.puzzle',
  version: '1.1.0',

  // Play Store listing ke liye zaroori links (GitHub Pages ya Google Sites par host kar sakte hain)
  privacyPolicyUrl: './privacy-policy.html',
  supportEmail: 'support@gemblockpop.example.com',

  admob: {
    // Jab Play Store par live karein to ise `false` kar dein:
    useTestAds: true,

    // Google Official Test IDs (Safe for development & APK testing)
    testIds: {
      banner: 'ca-app-pub-3940256099942544/6300978111',
      interstitial: 'ca-app-pub-3940256099942544/1033173712',
      rewarded: 'ca-app-pub-3940256099942544/5224354917',
    },

    // Apni Real AdMob Unit IDs yahan paste karein (Play Store launch se pehle):
    productionIds: {
      banner: 'ca-app-pub-XXXXXXXXXXXXXXXX/BBBBBBBBBB',
      interstitial: 'ca-app-pub-XXXXXXXXXXXXXXXX/IIIIIIIIII',
      rewarded: 'ca-app-pub-XXXXXXXXXXXXXXXX/RRRRRRRRRR',
    },

    // Play Store Friendly Ad Pacing (User pareshan na ho, retention barhe)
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
