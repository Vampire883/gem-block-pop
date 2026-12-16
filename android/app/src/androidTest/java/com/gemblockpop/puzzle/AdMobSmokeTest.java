package com.gemblockpop.puzzle;

import android.graphics.Bitmap;
import android.os.SystemClock;
import androidx.test.core.app.ActivityScenario;
import androidx.test.ext.junit.runners.AndroidJUnit4;
import androidx.test.platform.app.InstrumentationRegistry;
import java.io.File;
import java.io.FileOutputStream;
import org.junit.Test;
import org.junit.runner.RunWith;

/** Native SDK smoke test. Opens only a Google demo ad; never clicks ad content. */
@RunWith(AndroidJUnit4.class)
public class AdMobSmokeTest {
    @Test
    public void requestDemoRewardedAd() throws Exception {
        ActivityScenario<MainActivity> scenario = ActivityScenario.launch(MainActivity.class);
        SystemClock.sleep(8_000);
        scenario.onActivity(activity -> activity.getBridge().getWebView().evaluateJavascript(
            "window.Capacitor.nativePromise('AdMobPlugin', 'initialize', {testMode:true})"
            + ".then(r => { if (!r.initialized) throw new Error(JSON.stringify(r));"
            + "return window.Capacitor.nativePromise('AdMobPlugin', 'showRewarded', {}); })"
            + ".then(r => console.log('AD_MOB_NATIVE_TEST', JSON.stringify(r)))"
            + ".catch(e => console.error('AD_MOB_NATIVE_TEST', String(e)))", null));
        SystemClock.sleep(35_000);
        Bitmap screen = InstrumentationRegistry.getInstrumentation().getUiAutomation().takeScreenshot();
        File output = new File(InstrumentationRegistry.getInstrumentation().getTargetContext().getCacheDir(), "admob-native.png");
        try (FileOutputStream stream = new FileOutputStream(output)) {
            screen.compress(Bitmap.CompressFormat.PNG, 100, stream);
        }
        // The workflow checks the SDK LOADED and SHOWED log events independently of JUnit.
        // Leaving the demo ad open preserves visual evidence without touching ad content.
    }
}
