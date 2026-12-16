package com.gemblockpop.puzzle;

import android.app.Activity;
import android.os.Handler;
import android.os.Looper;
import android.util.Log;
import android.view.Gravity;
import android.view.ViewGroup;
import android.widget.FrameLayout;
import androidx.annotation.NonNull;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.google.android.gms.ads.AdError;
import com.google.android.gms.ads.AdListener;
import com.google.android.gms.ads.AdRequest;
import com.google.android.gms.ads.AdSize;
import com.google.android.gms.ads.AdView;
import com.google.android.gms.ads.FullScreenContentCallback;
import com.google.android.gms.ads.LoadAdError;
import com.google.android.gms.ads.MobileAds;
import com.google.android.gms.ads.interstitial.InterstitialAd;
import com.google.android.gms.ads.interstitial.InterstitialAdLoadCallback;
import com.google.android.gms.ads.rewarded.RewardedAd;
import com.google.android.gms.ads.rewarded.RewardedAdLoadCallback;

@CapacitorPlugin(name = "AdMobPlugin")
public class AdMobPlugin extends Plugin {
    private static final String TAG = "GemBlockPopAds";
    private static final String TEST_REWARDED = "ca-app-pub-3940256099942544/5224354917";
    private static final String TEST_INTERSTITIAL = "ca-app-pub-3940256099942544/1033173712";
    private static final String TEST_BANNER = "ca-app-pub-3940256099942544/6300978111";
    private final Handler main = new Handler(Looper.getMainLooper());
    private boolean initialized;
    private PluginCall initCall;
    private Runnable initTimeout;
    private PluginCall adCall;
    private Runnable adTimeout;
    private boolean adShown;
    private boolean rewardEarned;
    private AdView banner;
    private PluginCall bannerCall;
    private Runnable bannerTimeout;

    private boolean activityReady() {
        Activity activity = getActivity();
        return activity != null && !activity.isFinishing() && !activity.isDestroyed();
    }

    private void finishInit(PluginCall call, boolean ready, String code, String error) {
        if (initCall != call) return;
        if (initTimeout != null) main.removeCallbacks(initTimeout);
        initTimeout = null;
        initCall = null;
        JSObject result = new JSObject();
        result.put("initialized", ready);
        result.put("code", code);
        if (!ready) result.put("error", error);
        Log.i(TAG, "AdMob initialize " + code + "; testMode=" + BuildConfig.ADMOB_TEST_MODE);
        call.resolve(result);
    }

    @PluginMethod
    public void initialize(PluginCall call) {
        main.post(() -> {
            if (initCall != null) {
                call.reject("AdMob initialization is already in progress.", "INIT_BUSY");
                return;
            }
            initCall = call;
            if (!activityReady()) {
                finishInit(call, false, "NO_ACTIVITY", "Android activity is unavailable.");
                return;
            }
            // This QA build must never request live ads, even if JavaScript is changed.
            if (!BuildConfig.ADMOB_TEST_MODE || !Boolean.TRUE.equals(call.getBoolean("testMode", true))) {
                finishInit(call, false, "TEST_MODE_REQUIRED", "Only Google demo ad units are enabled in this build.");
                return;
            }
            if (initialized) {
                finishInit(call, true, "READY", "");
                return;
            }
            initTimeout = () -> finishInit(call, false, "INIT_TIMEOUT", "AdMob initialization timed out.");
            main.postDelayed(initTimeout, 15_000);
            try {
                MobileAds.initialize(getContext(), status -> main.post(() -> {
                    initialized = true;
                    finishInit(call, true, "READY", "");
                }));
            } catch (Exception error) {
                finishInit(call, false, "INIT_EXCEPTION", error.toString());
            }
        });
    }

    private void finishAd(PluginCall call, String unitId, String stage, String code, String error) {
        if (adCall != call) return;
        if (adTimeout != null) main.removeCallbacks(adTimeout);
        adTimeout = null;
        adCall = null;
        JSObject result = new JSObject();
        result.put("shown", adShown);
        result.put("rewarded", adShown && rewardEarned);
        result.put("state", rewardEarned && adShown ? "COMPLETED" : adShown ? "SKIPPED" : "FAILED");
        result.put("stage", stage);
        result.put("code", code);
        result.put("adUnitId", unitId);
        result.put("testMode", true);
        if (error != null) result.put("error", error);
        Log.i(TAG, "AdMob " + stage + " " + code + "; adUnitId=" + unitId + "; shown=" + adShown + "; earned=" + rewardEarned);
        if (error != null) Log.e(TAG, error);
        call.resolve(result);
    }

    private FullScreenContentCallback fullscreenCallback(PluginCall call, String unitId) {
        return new FullScreenContentCallback() {
            @Override
            public void onAdShowedFullScreenContent() {
                if (adCall != call) return;
                adShown = true;
                if (adTimeout != null) main.removeCallbacks(adTimeout);
                adTimeout = null;
                Log.i(TAG, "AdMob SHOWED; testMode=true; adUnitId=" + unitId);
            }

            @Override
            public void onAdDismissedFullScreenContent() {
                finishAd(call, unitId, "show", rewardEarned ? "COMPLETED" : "SKIPPED", null);
            }

            @Override
            public void onAdFailedToShowFullScreenContent(@NonNull AdError error) {
                finishAd(call, unitId, "show", "SHOW_FAILED_" + error.getCode(), error.toString());
            }
        };
    }

    private void readyToShow(PluginCall call, String unitId) {
        Log.i(TAG, "AdMob LOADED; testMode=true; adUnitId=" + unitId);
        if (adTimeout != null) main.removeCallbacks(adTimeout);
        adTimeout = () -> finishAd(call, unitId, "show", "SHOW_TIMEOUT", "The ad did not open in time.");
        main.postDelayed(adTimeout, 10_000);
    }

    private void showFullscreen(PluginCall call, boolean rewarded) {
        main.post(() -> {
            if (adCall != null) {
                call.reject("A fullscreen ad is already active.", "AD_BUSY");
                return;
            }
            adCall = call;
            adShown = false;
            rewardEarned = false;
            String unitId = rewarded ? TEST_REWARDED : TEST_INTERSTITIAL;
            if (!initialized || !activityReady()) {
                finishAd(call, unitId, "initialize", "NOT_READY", "AdMob or the activity is not ready.");
                return;
            }
            adTimeout = () -> finishAd(call, unitId, "load", "LOAD_TIMEOUT", "The ad request timed out. You can keep playing.");
            main.postDelayed(adTimeout, 20_000);
            Log.i(TAG, "AdMob LOAD_REQUESTED; testMode=true; adUnitId=" + unitId);
            try {
                AdRequest request = new AdRequest.Builder().build();
                if (rewarded) {
                    RewardedAd.load(getContext(), unitId, request, new RewardedAdLoadCallback() {
                        @Override
                        public void onAdLoaded(@NonNull RewardedAd ad) {
                            if (adCall != call) return;
                            if (!activityReady()) {
                                finishAd(call, unitId, "show", "NO_ACTIVITY", "Android activity is unavailable.");
                                return;
                            }
                            readyToShow(call, unitId);
                            ad.setFullScreenContentCallback(fullscreenCallback(call, unitId));
                            try {
                                ad.show(getActivity(), item -> {
                                    if (adCall != call) return;
                                    rewardEarned = true;
                                    Log.i(TAG, "AdMob EARNED_REWARD; testMode=true");
                                });
                            } catch (Exception error) {
                                finishAd(call, unitId, "show", "SHOW_EXCEPTION", error.toString());
                            }
                        }

                        @Override
                        public void onAdFailedToLoad(@NonNull LoadAdError error) {
                            finishAd(call, unitId, "load", "LOAD_FAILED_" + error.getCode(), error.toString());
                        }
                    });
                } else {
                    InterstitialAd.load(getContext(), unitId, request, new InterstitialAdLoadCallback() {
                        @Override
                        public void onAdLoaded(@NonNull InterstitialAd ad) {
                            if (adCall != call) return;
                            if (!activityReady()) {
                                finishAd(call, unitId, "show", "NO_ACTIVITY", "Android activity is unavailable.");
                                return;
                            }
                            readyToShow(call, unitId);
                            ad.setFullScreenContentCallback(fullscreenCallback(call, unitId));
                            try { ad.show(getActivity()); }
                            catch (Exception error) { finishAd(call, unitId, "show", "SHOW_EXCEPTION", error.toString()); }
                        }

                        @Override
                        public void onAdFailedToLoad(@NonNull LoadAdError error) {
                            finishAd(call, unitId, "load", "LOAD_FAILED_" + error.getCode(), error.toString());
                        }
                    });
                }
            } catch (Exception error) {
                finishAd(call, unitId, "load", "LOAD_EXCEPTION", error.toString());
            }
        });
    }

    @PluginMethod
    public void showRewarded(PluginCall call) { showFullscreen(call, true); }

    @PluginMethod
    public void showInterstitial(PluginCall call) { showFullscreen(call, false); }

    private void finishBanner(boolean loaded, String code, String error) {
        if (bannerTimeout != null) main.removeCallbacks(bannerTimeout);
        bannerTimeout = null;
        PluginCall call = bannerCall;
        bannerCall = null;
        if (call == null) return;
        JSObject result = new JSObject();
        result.put("loaded", loaded);
        result.put("code", code);
        if (!loaded) result.put("error", error);
        call.resolve(result);
    }

    private void destroyBanner() {
        finishBanner(false, "CANCELLED", "Banner hidden.");
        if (banner != null) {
            AdView view = banner;
            banner = null;
            if (view.getParent() instanceof ViewGroup) ((ViewGroup) view.getParent()).removeView(view);
            view.destroy();
        }
    }

    @PluginMethod
    public void showBanner(PluginCall call) {
        main.post(() -> {
            destroyBanner();
            bannerCall = call;
            if (!initialized || !activityReady()) {
                finishBanner(false, "NOT_READY", "AdMob or the activity is not ready.");
                return;
            }
            try {
                AdView view = new AdView(getActivity());
                banner = view;
                view.setAdSize(AdSize.BANNER);
                view.setAdUnitId(TEST_BANNER);
                view.setAdListener(new AdListener() {
                    @Override public void onAdLoaded() {
                        if (banner == view) finishBanner(true, "LOADED", "");
                    }
                    @Override public void onAdFailedToLoad(@NonNull LoadAdError error) {
                        if (banner != view) return;
                        finishBanner(false, "LOAD_FAILED_" + error.getCode(), error.toString());
                        destroyBanner();
                    }
                });
                float density = getActivity().getResources().getDisplayMetrics().density;
                ViewGroup root = getActivity().findViewById(android.R.id.content);
                root.addView(view, new FrameLayout.LayoutParams(Math.round(320 * density), Math.round(50 * density), Gravity.BOTTOM | Gravity.CENTER_HORIZONTAL));
                bannerTimeout = () -> {
                    if (banner != view) return;
                    finishBanner(false, "LOAD_TIMEOUT", "Banner timed out.");
                    destroyBanner();
                };
                main.postDelayed(bannerTimeout, 20_000);
                view.loadAd(new AdRequest.Builder().build());
            } catch (Exception error) {
                finishBanner(false, "BANNER_EXCEPTION", error.toString());
                destroyBanner();
            }
        });
    }

    @PluginMethod
    public void hideBanner(PluginCall call) {
        main.post(() -> { destroyBanner(); call.resolve(); });
    }

    @Override
    protected void handleOnDestroy() {
        main.post(() -> {
            if (initCall != null) finishInit(initCall, false, "ACTIVITY_DESTROYED", "Android activity closed.");
            if (adCall != null) finishAd(adCall, "", "show", "ACTIVITY_DESTROYED", "Android activity closed.");
            destroyBanner();
        });
        super.handleOnDestroy();
    }
}
