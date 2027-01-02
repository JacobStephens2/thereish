package app.thereish.party;

import android.app.Activity;
import android.graphics.Color;
import android.net.Uri;
import android.os.Bundle;
import android.view.KeyEvent;
import android.view.View;
import android.view.WindowManager;
import android.webkit.JavascriptInterface;
import android.webkit.RenderProcessGoneDetail;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import java.io.IOException;
import java.io.InputStream;
import java.util.Collections;

/** The pack on a Fire TV: one web page, read from inside the app. */
public class TvActivity extends Activity {
  // Android keeps this name for pages that live in an app. A page opened from
  // a file would have no storage to come back to after a power cut.
  private static final String HOST = "appassets.androidplatform.net";
  private WebView web;

  @Override protected void onCreate(Bundle state) {
    super.onCreate(state);
    getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
    open();
  }

  private void open() {
    web = new WebView(this);
    web.setBackgroundColor(Color.rgb(0x2a, 0x1a, 0x5e));
    WebSettings s = web.getSettings();
    s.setJavaScriptEnabled(true);
    s.setDomStorageEnabled(true);
    s.setMediaPlaybackRequiresUserGesture(false);
    s.setAllowFileAccess(false);
    s.setAllowContentAccess(false);
    s.setTextZoom(100);
    // Only the app's own page ever runs here: every other address is refused below.
    web.addJavascriptInterface(new Door(), "PartyApp");
    web.setWebViewClient(new Pages());
    setContentView(web);
    web.requestFocus();
    web.loadUrl("https://" + HOST + "/index.html");
  }

  private final class Door {
    @JavascriptInterface public void exit() { runOnUiThread(TvActivity.this::finish); }
  }

  private final class Pages extends WebViewClient {
    @Override public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) { return !HOST.equals(r.getUrl().getHost()); }

    @Override public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest r) {
      Uri u = r.getUrl();
      if (!HOST.equals(u.getHost())) return null;
      String path = u.getPath() == null ? "" : u.getPath().replaceFirst("^/", "");
      try {
        InputStream in = getAssets().open(path);
        return new WebResourceResponse(type(path), type(path).startsWith("text/") ? "utf-8" : null, in);
      } catch (IOException missing) {
        return new WebResourceResponse("text/plain", "utf-8", 404, "Not Found", Collections.emptyMap(), null);
      }
    }

    // A small TV can run out of memory. The page saves itself, so open it again.
    @Override public boolean onRenderProcessGone(WebView v, RenderProcessGoneDetail d) {
      if (v == web) { web.destroy(); open(); }
      return true;
    }
  }

  private static String type(String path) {
    switch (path.substring(path.lastIndexOf('.') + 1)) {
      case "html": return "text/html";
      case "js": return "text/javascript";
      case "css": return "text/css";
      case "svg": return "image/svg+xml";
      case "png": return "image/png";
      case "woff2": return "font/woff2";
      default: return "application/octet-stream";
    }
  }

  // Back belongs to the page, which pauses the game and asks before leaving.
  @Override public boolean dispatchKeyEvent(KeyEvent e) {
    if (e.getKeyCode() != KeyEvent.KEYCODE_BACK) return super.dispatchKeyEvent(e);
    if (e.getAction() == KeyEvent.ACTION_UP)
      web.evaluateJavascript("dispatchEvent(new KeyboardEvent('keydown',{key:'Escape'}))", null);
    return true;
  }

  @Override protected void onResume() { super.onResume(); web.onResume(); full(); }
  @Override protected void onPause() { web.onPause(); super.onPause(); }
  @Override protected void onDestroy() { web.destroy(); super.onDestroy(); }
  @Override public void onWindowFocusChanged(boolean has) { super.onWindowFocusChanged(has); if (has) full(); }

  private void full() {
    web.setSystemUiVisibility(View.SYSTEM_UI_FLAG_FULLSCREEN | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION | View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY
        | View.SYSTEM_UI_FLAG_LAYOUT_STABLE | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION);
  }
}
