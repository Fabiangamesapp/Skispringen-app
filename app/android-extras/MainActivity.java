package de.fabiangames.skisprung;

import android.os.Build;
import android.os.Bundle;
import android.os.PowerManager;
import android.view.Display;
import android.view.View;
import android.view.WindowInsets;
import android.view.WindowInsetsController;
import android.view.WindowManager;
import android.webkit.WebView;

import com.getcapacitor.BridgeActivity;

/**
 * Skisprung Weltcup – Android-Hülle (Capacitor 7)
 *
 * - fordert die höchste Bildwiederholrate des Displays an (90/120/144 Hz), sonst bleiben viele Handys bei Apps auf 60 Hz
 * - Display bleibt während des Spielens an, Vollbild ohne System-Leisten
 * - meldet die Gerätetemperatur an das Spiel: ab „mittel“ höchstens 60 Bilder/s, ab „schwer“ 30 Bilder/s (gegen Überhitzen)
 * - im Hintergrund pausiert die WebView ohnehin; das Spiel geht dann zusätzlich in die Pause
 */
public class MainActivity extends BridgeActivity {
    private PowerManager.OnThermalStatusChangedListener thermal;

    @Override
    public void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        requestHighRefreshRate();
    }

    /** Höchste Bildrate bei gleicher Auflösung wählen. */
    private void requestHighRefreshRate() {
        Display d = Build.VERSION.SDK_INT >= Build.VERSION_CODES.R ? getDisplay() : getWindowManager().getDefaultDisplay();
        if (d == null) return;
        Display.Mode cur = d.getMode(), best = cur;
        for (Display.Mode m : d.getSupportedModes()) {
            if (m.getPhysicalWidth() == cur.getPhysicalWidth() && m.getPhysicalHeight() == cur.getPhysicalHeight()
                    && m.getRefreshRate() > best.getRefreshRate()) best = m;
        }
        WindowManager.LayoutParams lp = getWindow().getAttributes();
        lp.preferredDisplayModeId = best.getModeId();
        getWindow().setAttributes(lp);
    }

    @Override
    public void onResume() {
        super.onResume();
        immersive();
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
            PowerManager pm = (PowerManager) getSystemService(POWER_SERVICE);
            if (pm != null) {
                thermal = this::sendThermal;
                pm.addThermalStatusListener(thermal);
                sendThermal(pm.getCurrentThermalStatus());
            }
        }
    }

    @Override
    public void onPause() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q && thermal != null) {
            PowerManager pm = (PowerManager) getSystemService(POWER_SERVICE);
            if (pm != null) pm.removeThermalStatusListener(thermal);
            thermal = null;
        }
        super.onPause();
    }

    @Override
    public void onWindowFocusChanged(boolean hasFocus) {
        super.onWindowFocusChanged(hasFocus);
        if (hasFocus) immersive();
    }

    /** 0 = normal, 1 = leicht, 2 = mittel, 3 = schwer, 4+ = kritisch */
    private void sendThermal(int status) {
        if (getBridge() == null) return;
        final WebView w = getBridge().getWebView();
        if (w != null) w.post(() -> w.evaluateJavascript("window.setThermal&&setThermal(" + status + ")", null));
    }

    @SuppressWarnings("deprecation")
    private void immersive() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) {
            WindowInsetsController c = getWindow().getInsetsController();
            if (c != null) {
                c.hide(WindowInsets.Type.systemBars());
                c.setSystemBarsBehavior(WindowInsetsController.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE);
            }
        } else {
            getWindow().getDecorView().setSystemUiVisibility(View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY
                    | View.SYSTEM_UI_FLAG_FULLSCREEN | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION
                    | View.SYSTEM_UI_FLAG_LAYOUT_STABLE | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION
                    | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN);
        }
    }
}
