package io.github.meweryk.znaki;

import android.os.Bundle;

import androidx.core.splashscreen.SplashScreen;

import com.getcapacitor.BridgeActivity;

import io.github.meweryk.znaki.bridge.ZnakiPlugin;
import io.github.meweryk.znaki.clock.ClockWidget;
import io.github.meweryk.znaki.update.ZnUpdatePlugin;

public class MainActivity extends BridgeActivity {
    @Override
    public void onCreate(Bundle savedInstanceState) {
        SplashScreen.installSplashScreen(this);
        registerPlugin(ZnakiPlugin.class);
        registerPlugin(ZnUpdatePlugin.class);
        super.onCreate(savedInstanceState);
    }

    @Override
    public void onResume() {
        super.onResume();
        // Виджет догоняет время, если будильник откладывался
        ClockWidget.updateAll(this);
    }
}
