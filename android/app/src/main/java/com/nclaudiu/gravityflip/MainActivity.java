package com.nclaudiu.gravityflip;

import android.view.View;
import android.webkit.WebView;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
  // Cand o reclama full-screen acopera jocul, stratul Cordova (cerut de cordova-plugin-purchase)
  // apeleaza webView.pauseTimers() - GLOBAL, pentru toate WebView-urile, inclusiv al reclamei.
  // Daca la inchidere timerele raman oprite / sunt oprite din nou, jocul merge cu lag si incetinit.
  // Le repornim de fiecare data cand aplicatia revine in fata.
  private void wakeWebView() {
    WebView wv = bridge != null ? bridge.getWebView() : null;
    if (wv != null) { wv.onResume(); wv.resumeTimers(); }
  }

  @Override
  public void onResume() {
    super.onResume();
    wakeWebView();
  }

  @Override
  public void onWindowFocusChanged(boolean hasFocus) {
    super.onWindowFocusChanged(hasFocus);
    if (hasFocus) {
      wakeWebView();
      getWindow().getDecorView().setSystemUiVisibility(
        View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY
          | View.SYSTEM_UI_FLAG_FULLSCREEN
          | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION
          | View.SYSTEM_UI_FLAG_LAYOUT_STABLE
          | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION
          | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN);
    }
  }
}
