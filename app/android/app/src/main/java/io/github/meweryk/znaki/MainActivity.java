package io.github.meweryk.znaki;

import android.content.Intent;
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
        ZnakiPlugin.setPendingTarget(getIntent() == null ? null : getIntent().getStringExtra(ClockWidget.EXTRA_TARGET));
        super.onCreate(savedInstanceState);
    }

    // Приложение уже открыто, а нажали колокольчик на виджете: сразу показываем будильник
    @Override
    protected void onNewIntent(Intent intent) {
        super.onNewIntent(intent);
        if (intent != null && "alarm".equals(intent.getStringExtra(ClockWidget.EXTRA_TARGET)) && getBridge() != null) {
            getBridge().triggerWindowJSEvent("znakiOpenAlarm");
        }
    }

    @Override
    public void onResume() {
        super.onResume();
        // Виджет догоняет время, если будильник откладывался
        ClockWidget.updateAll(this);
    }
}
