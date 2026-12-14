package com.gemblockpop.puzzle;

import android.app.Activity;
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

import java.util.Set;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.atomic.AtomicBoolean;

@CapacitorPlugin(name = "UnityAdsPlugin")
public class UnityAdsPlugin extends Plugin {

    private BannerView bannerView = null;
    private final Set<String> loadedPlacements = ConcurrentHashMap.newKeySet();
    private String cachedInterstitialId = "BP_Interstitial_Android";
    private String cachedRewardedId = "BP_Rewarded_Android";

    private void preloadPlacement(final String placementId) {
        if (placementId == null || placementId.isEmpty() || !UnityAds.isInitialized()) {
            return;
        }
        UnityAds.load(placementId, new IUnityAdsLoadListener() {
            @Override
            public void onUnityAdsAdLoaded(String id) {
                loadedPlacements.add(id);
            }

            @Override
            public void onUnityAdsFailedToLoad(String id, UnityAds.UnityAdsLoadError error, String message) {
                loadedPlacements.remove(id);
            }
        });
    }

    @PluginMethod
    public void initialize(final PluginCall call) {
        final String gameId = call.getString("gameId", "800530399");
        final boolean testMode = Boolean.TRUE.equals(call.getBoolean("testMode", false));
        final String interstitialId = call.getString("interstitialId", "BP_Interstitial_Android");
        final String rewardedId = call.getString("rewardedId", "BP_Rewarded_Android");

        this.cachedInterstitialId = interstitialId;
        this.cachedRewardedId = rewardedId;

        final Activity activity = getActivity();
        if (activity == null) {
            JSObject ret = new JSObject();
            ret.put("initialized", false);
            call.resolve(ret);
            return;
        }

        if (UnityAds.isInitialized()) {
            preloadPlacement(this.cachedInterstitialId);
            preloadPlacement(this.cachedRewardedId);
            JSObject ret = new JSObject();
            ret.put("initialized", true);
            call.resolve(ret);
            return;
        }

        final AtomicBoolean settled = new AtomicBoolean(false);
        activity.runOnUiThread(() -> {
            UnityAds.initialize(
                activity.getApplicationContext(),
                gameId,
                testMode,
                new IUnityAdsInitializationListener() {
                    @Override
                    public void onInitializationComplete() {
                        preloadPlacement(cachedInterstitialId);
                        preloadPlacement(cachedRewardedId);
                        if (settled.compareAndSet(false, true)) {
                            JSObject ret = new JSObject();
                            ret.put("initialized", true);
                            call.resolve(ret);
                        }
                    }

                    @Override
                    public void onInitializationFailed(UnityAds.UnityAdsInitializationError error, String message) {
                        if (settled.compareAndSet(false, true)) {
                            JSObject ret = new JSObject();
                            ret.put("initialized", false);
                            ret.put("error", message != null ? message : error.name());
                            call.resolve(ret);
                        }
                    }
                }
            );
        });
    }

    @PluginMethod
    public void showBanner(final PluginCall call) {
        final String placementId = call.getString("placementId", "BP_Banner_Android");
        final Activity activity = getActivity();
        if (activity == null) {
            call.resolve();
            return;
        }

        activity.runOnUiThread(() -> {
            try {
                if (bannerView != null) {
                    bannerView.destroy();
                    bannerView = null;
                }

                UnityBannerSize size = UnityBannerSize.getDynamicSize(activity);
                BannerView view = new BannerView(activity, placementId, size);
                view.setListener(new BannerView.Listener() {
                    @Override
                    public void onBannerFailedToLoad(BannerView bannerAdView, BannerErrorInfo errorInfo) {
                        // Safe no-op when offline or no fill
                    }
                });

                float density = activity.getResources().getDisplayMetrics().density;
                int widthPx = Math.round(size.getWidth() * density);
                int heightPx = Math.round(size.getHeight() * density);

                FrameLayout.LayoutParams params = new FrameLayout.LayoutParams(
                    widthPx,
                    heightPx,
                    Gravity.BOTTOM | Gravity.CENTER_HORIZONTAL
                );

                ViewGroup contentRoot = activity.findViewById(android.R.id.content);
                if (contentRoot != null) {
                    contentRoot.addView(view, params);
                    bannerView = view;
                    view.load();
                }
            } catch (Exception ignored) {
                // Never disrupt gameplay if banner view fails
            }
            call.resolve();
        });
    }

    @PluginMethod
    public void hideBanner(final PluginCall call) {
        final Activity activity = getActivity();
        if (activity == null) {
            call.resolve();
            return;
        }

        activity.runOnUiThread(() -> {
            if (bannerView != null) {
                try {
                    bannerView.destroy();
                } catch (Exception ignored) {
                }
                bannerView = null;
            }
            call.resolve();
        });
    }

    private void showPlacementInternal(final Activity activity, final String placementId, final PluginCall call, final boolean requireCompleted) {
        final AtomicBoolean settled = new AtomicBoolean(false);

        final IUnityAdsShowListener showListener = new IUnityAdsShowListener() {
            @Override
            public void onUnityAdsShowFailure(String id, UnityAds.UnityAdsShowError error, String message) {
                loadedPlacements.remove(id);
                preloadPlacement(id);
                if (settled.compareAndSet(false, true)) {
                    JSObject ret = new JSObject();
                    ret.put("shown", false);
                    ret.put("rewarded", false);
                    ret.put("error", message != null ? message : error.name());
                    call.resolve(ret);
                }
            }

            @Override
            public void onUnityAdsShowStart(String id) {
                loadedPlacements.remove(id);
            }

            @Override
            public void onUnityAdsShowClick(String id) {
            }

            @Override
            public void onUnityAdsShowComplete(String id, UnityAds.UnityAdsShowCompletionState state) {
                preloadPlacement(id);
                if (settled.compareAndSet(false, true)) {
                    boolean earned = !requireCompleted || state == UnityAds.UnityAdsShowCompletionState.COMPLETED;
                    JSObject ret = new JSObject();
                    ret.put("shown", true);
                    ret.put("rewarded", earned);
                    ret.put("state", state.name());
                    call.resolve(ret);
                }
            }
        };

        if (loadedPlacements.remove(placementId)) {
            activity.runOnUiThread(() -> UnityAds.show(activity, placementId, showListener));
        } else {
            UnityAds.load(placementId, new IUnityAdsLoadListener() {
                @Override
                public void onUnityAdsAdLoaded(String id) {
                    activity.runOnUiThread(() -> UnityAds.show(activity, id, showListener));
                }

                @Override
                public void onUnityAdsFailedToLoad(String id, UnityAds.UnityAdsLoadError error, String message) {
                    if (settled.compareAndSet(false, true)) {
                        JSObject ret = new JSObject();
                        ret.put("shown", false);
                        ret.put("rewarded", false);
                        ret.put("error", message != null ? message : error.name());
                        call.resolve(ret);
                    }
                }
            });
        }
    }

    @PluginMethod
    public void showInterstitial(final PluginCall call) {
        final String placementId = call.getString("placementId", this.cachedInterstitialId);
        final Activity activity = getActivity();
        if (activity == null || !UnityAds.isInitialized()) {
            JSObject ret = new JSObject();
            ret.put("shown", false);
            ret.put("rewarded", false);
            call.resolve(ret);
            return;
        }
        showPlacementInternal(activity, placementId, call, false);
    }

    @PluginMethod
    public void showRewarded(final PluginCall call) {
        final String placementId = call.getString("placementId", this.cachedRewardedId);
        final Activity activity = getActivity();
        if (activity == null || !UnityAds.isInitialized()) {
            JSObject ret = new JSObject();
            ret.put("shown", false);
            ret.put("rewarded", false);
            call.resolve(ret);
            return;
        }
        showPlacementInternal(activity, placementId, call, true);
    }

    @Override
    protected void handleOnDestroy() {
        if (bannerView != null) {
            try {
                bannerView.destroy();
            } catch (Exception ignored) {
            }
            bannerView = null;
        }
        super.handleOnDestroy();
    }
}
