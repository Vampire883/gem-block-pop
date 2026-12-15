package com.gemblockpop.puzzle;

import android.app.Activity;
import android.os.Handler;
import android.os.Looper;
import android.util.Log;
import android.view.Gravity;
import android.view.ViewGroup;
import android.widget.FrameLayout;

import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.unity3d.ads.IUnityAdsInitializationListener;
import com.unity3d.ads.IUnityAdsLoadListener;
import com.unity3d.ads.IUnityAdsShowListener;
import com.unity3d.ads.UnityAds;
import com.unity3d.services.banners.BannerErrorInfo;
import com.unity3d.services.banners.BannerView;
import com.unity3d.services.banners.UnityBannerSize;

@CapacitorPlugin(name = "UnityAdsPlugin")
public class UnityAdsPlugin extends Plugin {
    private static final String TAG = "GemBlockPopAds";
    private final Handler main = new Handler(Looper.getMainLooper());
    private PluginCall initCall;
    private Runnable initTimeout;
    private PluginCall adCall;
    private Runnable adTimeout;
    private BannerView bannerView;
    private PluginCall bannerCall;
    private Runnable bannerTimeout;
    private String bannerPlacementId;

    private boolean activityReady() {
        Activity activity = getActivity();
        return activity != null && !activity.isFinishing() && !activity.isDestroyed();
    }

    private void finishInit(PluginCall call, boolean ready, String code, String message) {
        if (initCall != call) return;
        if (initTimeout != null) main.removeCallbacks(initTimeout);
        initTimeout = null;
        initCall = null;
        JSObject result = new JSObject();
        result.put("initialized", ready);
        result.put("code", code);
        if (!ready) result.put("error", message);
        Log.i(TAG, "initialize " + code + ": " + message);
        call.resolve(result);
    }

    @PluginMethod
    public void initialize(final PluginCall call) {
        main.post(() -> {
            if (initCall != null) {
                call.reject("An SDK initialization is already in progress.", "INIT_BUSY");
                return;
            }
            initCall = call;
            if (!activityReady()) {
                finishInit(call, false, "NO_ACTIVITY", "No foreground Android activity.");
                return;
            }
            if (UnityAds.isInitialized()) {
                finishInit(call, true, "READY", "SDK already initialized.");
                return;
            }
            initTimeout = () -> finishInit(call, false, "INIT_TIMEOUT",
                "Unity initialization timed out after 30 seconds. Check internet, VPN, or Private DNS.");
            main.postDelayed(initTimeout, 30_000);
            try {
                String gameId = call.getString("gameId");
                if (gameId == null || gameId.trim().isEmpty()) {
                    finishInit(call, false, "INVALID_GAME_ID", "Unity Game ID is missing from app configuration.");
                    return;
                }
                boolean testMode = Boolean.TRUE.equals(call.getBoolean("testMode", false));
                Log.i(TAG, "initialize requested: game=" + gameId + ", clientTestMode=" + testMode);
                UnityAds.initialize(getActivity().getApplicationContext(), gameId, testMode,
                    new IUnityAdsInitializationListener() {
                        @Override
                        public void onInitializationComplete() {
                            main.post(() -> finishInit(call, true, "READY", "Unity Ads initialized."));
                        }

                        @Override
                        public void onInitializationFailed(UnityAds.UnityAdsInitializationError error, String message) {
                            main.post(() -> finishInit(call, false, error.name(), message));
                        }
                    });
            } catch (Exception error) {
                finishInit(call, false, "INIT_EXCEPTION", error.toString());
            }
        });
    }

    private void finishBanner(boolean loaded, String code, String message) {
        if (bannerTimeout != null) main.removeCallbacks(bannerTimeout);
        bannerTimeout = null;
        PluginCall call = bannerCall;
        bannerCall = null;
        if (call == null) return;
        JSObject result = new JSObject();
        result.put("loaded", loaded);
        result.put("code", code);
        if (!loaded) result.put("error", message);
        if (loaded) {
            Log.i(TAG, "banner placementId=" + bannerPlacementId + ", code=" + code + ", message=" + message);
        } else {
            Log.e(TAG, "Unity banner load failed; placementId=" + bannerPlacementId
                + ", code=" + code + ", message=" + message);
        }
        call.resolve(result);
    }

    private void destroyBanner() {
        finishBanner(false, "CANCELLED", "Banner hidden or replaced.");
        if (bannerView != null) {
            BannerView view = bannerView;
            bannerView = null;
            if (view.getParent() instanceof ViewGroup) {
                ((ViewGroup) view.getParent()).removeView(view);
            }
            view.destroy();
        }
    }

    @PluginMethod
    public void showBanner(final PluginCall call) {
        main.post(() -> {
            destroyBanner();
            bannerCall = call;
            if (!activityReady() || !UnityAds.isInitialized()) {
                finishBanner(false, "NOT_INITIALIZED", "SDK or activity is not ready for a banner.");
                return;
            }
            try {
                Activity activity = getActivity();
                String placementId = call.getString("placementId");
                bannerPlacementId = placementId;
                if (placementId == null || placementId.trim().isEmpty()) {
                    finishBanner(false, "MISSING_PLACEMENT_ID", "Banner placement ID is missing from app configuration.");
                    return;
                }
                // Match the reserved 52dp game slot instead of an adaptive size that may exceed it.
                UnityBannerSize size = new UnityBannerSize(320, 50);
                BannerView view = new BannerView(activity, placementId, size);
                bannerView = view;
                view.setListener(new BannerView.Listener() {
                    @Override
                    public void onBannerLoaded(BannerView banner) {
                        main.post(() -> {
                            if (bannerView == banner) finishBanner(true, "LOADED", "Banner loaded.");
                        });
                    }

                    @Override
                    public void onBannerFailedToLoad(BannerView banner, BannerErrorInfo error) {
                        main.post(() -> {
                            if (bannerView != banner) return;
                            finishBanner(false, String.valueOf(error.errorCode), error.errorMessage);
                            destroyBanner();
                        });
                    }
                });
                float density = activity.getResources().getDisplayMetrics().density;
                FrameLayout.LayoutParams params = new FrameLayout.LayoutParams(
                    Math.round(320 * density), Math.round(50 * density),
                    Gravity.BOTTOM | Gravity.CENTER_HORIZONTAL);
                ViewGroup root = activity.findViewById(android.R.id.content);
                if (root == null) {
                    finishBanner(false, "NO_CONTAINER", "Android banner container not found.");
                    destroyBanner();
                    return;
                }
                root.addView(view, params);
                bannerTimeout = () -> {
                    finishBanner(false, "BANNER_TIMEOUT", "No banner response after 25 seconds.");
                    destroyBanner();
                };
                main.postDelayed(bannerTimeout, 25_000);
                view.load();
            } catch (Exception error) {
                finishBanner(false, "BANNER_EXCEPTION", error.toString());
                destroyBanner();
            }
        });
    }

    @PluginMethod
    public void hideBanner(final PluginCall call) {
        main.post(() -> {
            destroyBanner();
            call.resolve();
        });
    }

    private void finishAd(PluginCall call, String placementId, boolean shown, boolean rewarded,
                          String stage, String code, String message, String state) {
        if (adCall != call) return;
        if (adTimeout != null) main.removeCallbacks(adTimeout);
        adTimeout = null;
        adCall = null;
        JSObject result = new JSObject();
        result.put("shown", shown);
        result.put("rewarded", rewarded);
        result.put("stage", stage);
        result.put("code", code);
        if (state != null) result.put("state", state);
        if (!shown) result.put("error", message);
        if ("load".equals(stage) && !"LOADED".equals(code)) {
            Log.e(TAG, "Unity Ads load failed; placementId=" + placementId + ", stage=" + stage
                + ", code=" + code + ", message=" + message);
        } else {
            Log.i(TAG, placementId + " " + stage + " " + code + ": " + message);
        }
        call.resolve(result);
    }

    private void showPlacement(final PluginCall call, final String fallbackId, final boolean rewarded) {
        main.post(() -> {
            if (adCall != null) {
                call.reject("Another fullscreen ad request is active.", "AD_BUSY");
                return;
            }
            adCall = call;
            String placementId = call.getString("placementId");
            if (placementId == null || placementId.trim().isEmpty()) {
                finishAd(call, fallbackId, false, false, "load", "MISSING_PLACEMENT_ID",
                    "Ad placement ID is missing from app configuration.", null);
                return;
            }
            if (!activityReady() || !UnityAds.isInitialized()) {
                finishAd(call, placementId, false, false, "initialize", "NOT_INITIALIZED",
                    "SDK or activity is not ready. Restart the game and check internet.", null);
                return;
            }
            IUnityAdsShowListener showListener = new IUnityAdsShowListener() {
                @Override
                public void onUnityAdsShowFailure(String id, UnityAds.UnityAdsShowError error, String message) {
                    main.post(() -> finishAd(call, id, false, false, "show", error.name(), message, null));
                }

                @Override
                public void onUnityAdsShowStart(String id) {
                    main.post(() -> {
                        if (adCall != call) return;
                        // Never time out an ad already being watched or grant an early reward.
                        if (adTimeout != null) main.removeCallbacks(adTimeout);
                        adTimeout = null;
                        Log.i(TAG, id + " show STARTED");
                    });
                }

                @Override
                public void onUnityAdsShowClick(String id) { }

                @Override
                public void onUnityAdsShowComplete(String id, UnityAds.UnityAdsShowCompletionState state) {
                    main.post(() -> finishAd(call, id, true,
                        rewarded && state == UnityAds.UnityAdsShowCompletionState.COMPLETED,
                        "show", state.name(), "Ad closed.", state.name()));
                }
            };
            adTimeout = () -> finishAd(call, placementId, false, false, "load", "LOAD_TIMEOUT",
                "No Unity ad response after 30 seconds. Check internet, VPN, or ad-blocking DNS.", null);
            main.postDelayed(adTimeout, 30_000);
            try {
                Log.i(TAG, placementId + " load REQUESTED");
                // One load per user request. Previous eager preloads could overlap a second load
                // for the same placement when the player tapped before caching completed.
                UnityAds.load(placementId, new IUnityAdsLoadListener() {
                    @Override
                    public void onUnityAdsAdLoaded(String id) {
                        main.post(() -> {
                            if (adCall != call) return; // Ignore late callbacks after a timeout.
                            if (!activityReady()) {
                                finishAd(call, id, false, false, "show", "NO_ACTIVITY", "Activity closed.", null);
                                return;
                            }
                            main.removeCallbacks(adTimeout);
                            adTimeout = () -> finishAd(call, id, false, false, "show", "SHOW_TIMEOUT",
                                "Unity loaded the ad but did not start it within 15 seconds.", null);
                            main.postDelayed(adTimeout, 15_000);
                            try {
                                UnityAds.show(getActivity(), id, showListener);
                            } catch (Exception error) {
                                finishAd(call, id, false, false, "show", "SHOW_EXCEPTION", error.toString(), null);
                            }
                        });
                    }

                    @Override
                    public void onUnityAdsFailedToLoad(String id, UnityAds.UnityAdsLoadError error, String message) {
                        main.post(() -> {
                            if (adCall != call) {
                                Log.e(TAG, "Late Unity load failure; placementId=" + id
                                    + ", code=" + error.name() + ", message=" + message);
                                return;
                            }
                            finishAd(call, id, false, false, "load", error.name(), message, null);
                        });
                    }
                });
            } catch (Exception error) {
                finishAd(call, placementId, false, false, "load", "LOAD_EXCEPTION", error.toString(), null);
            }
        });
    }

    @PluginMethod
    public void showInterstitial(final PluginCall call) {
        showPlacement(call, "interstitial", false);
    }

    @PluginMethod
    public void showRewarded(final PluginCall call) {
        showPlacement(call, "rewarded", true);
    }

    @Override
    protected void handleOnDestroy() {
        main.post(() -> {
            if (initCall != null) finishInit(initCall, false, "ACTIVITY_DESTROYED", "Activity destroyed.");
            if (adCall != null) finishAd(adCall, "", false, false, "show", "ACTIVITY_DESTROYED", "Activity destroyed.", null);
            destroyBanner();
        });
        super.handleOnDestroy();
    }
}
