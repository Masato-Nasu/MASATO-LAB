package dev.masatolab.lab01;

import android.Manifest;
import android.app.Activity;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.database.Cursor;
import android.graphics.Color;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.provider.ContactsContract;
import android.telephony.SmsManager;
import android.webkit.JavascriptInterface;
import android.webkit.PermissionRequest;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;

import org.json.JSONArray;
import org.json.JSONObject;

import java.util.ArrayList;
import java.util.HashSet;

/** LAB 01: the web phone (masato-lab.pages.dev/apps/lab01/) in a WebView, with a native bridge. */
public class MainActivity extends Activity {
    static final String HOME_URL = "https://masato-lab.pages.dev/apps/lab01/";
    static final String HOST = "masato-lab.pages.dev";
    static final int REQ_ALL = 1, REQ_CAM = 2;

    static volatile MainActivity instance;
    static volatile boolean foreground;
    WebView web;
    PermissionRequest pendingWebPerm;

    @Override
    protected void onCreate(Bundle b) {
        super.onCreate(b);
        instance = this;
        getWindow().setStatusBarColor(Color.BLACK);
        getWindow().setNavigationBarColor(Color.BLACK);
        web = new WebView(this);
        web.setBackgroundColor(Color.BLACK);
        setContentView(web);

        WebSettings st = web.getSettings();
        st.setJavaScriptEnabled(true);
        st.setDomStorageEnabled(true);
        st.setMediaPlaybackRequiresUserGesture(false);

        web.addJavascriptInterface(new Bridge(), "AndroidBridge");
        web.setWebViewClient(new WebViewClient() {
            @Override
            public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) {
                Uri u = r.getUrl();
                if (HOST.equals(u.getHost())) return false;
                try { startActivity(new Intent(Intent.ACTION_VIEW, u)); } catch (Exception e) { }
                return true;
            }
        });
        web.setWebChromeClient(new WebChromeClient() {
            @Override
            public void onPermissionRequest(final PermissionRequest req) {
                runOnUiThread(() -> {
                    if (checkSelfPermission(Manifest.permission.CAMERA) == PackageManager.PERMISSION_GRANTED) {
                        req.grant(req.getResources());
                    } else {
                        pendingWebPerm = req;
                        requestPermissions(new String[]{Manifest.permission.CAMERA}, REQ_CAM);
                    }
                });
            }
        });

        ArrayList<String> want = new ArrayList<>();
        want.add(Manifest.permission.READ_CONTACTS);
        want.add(Manifest.permission.SEND_SMS);
        want.add(Manifest.permission.RECEIVE_SMS);
        want.add(Manifest.permission.CALL_PHONE);
        want.add(Manifest.permission.CAMERA);
        if (Build.VERSION.SDK_INT >= 33) want.add("android.permission.POST_NOTIFICATIONS");
        requestPermissions(want.toArray(new String[0]), REQ_ALL);

        web.loadUrl(HOME_URL);
    }

    @Override
    public void onRequestPermissionsResult(int code, String[] perms, int[] res) {
        super.onRequestPermissionsResult(code, perms, res);
        if (code == REQ_ALL) {
            web.evaluateJavascript("window.__dpSync&&window.__dpSync()", null);
        }
        if (code == REQ_CAM && pendingWebPerm != null) {
            boolean ok = res.length > 0 && res[0] == PackageManager.PERMISSION_GRANTED;
            if (ok) pendingWebPerm.grant(pendingWebPerm.getResources()); else pendingWebPerm.deny();
            pendingWebPerm = null;
        }
    }

    @Override
    protected void onResume() {
        super.onResume();
        foreground = true;
        instance = this;
        releaseIfExpired();
        notifyJs();
    }

    /** Study timer end time, kept natively so the pin is released even if the web page is paused or reloaded. */
    private final android.os.Handler pinHandler = new android.os.Handler(android.os.Looper.getMainLooper());
    private final Runnable pinRelease = new Runnable() { public void run() { releaseIfExpired(); } };

    void releaseIfExpired() {
        long end = getSharedPreferences("lab01", MODE_PRIVATE).getLong("study_end", 0);
        pinHandler.removeCallbacks(pinRelease);
        if (end <= 0) return;
        long now = System.currentTimeMillis();
        if (now >= end) {
            try { stopLockTask(); } catch (Exception e) { }
            try { getWindow().clearFlags(android.view.WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON); } catch (Exception e) { }
            getSharedPreferences("lab01", MODE_PRIVATE).edit().putLong("study_end", 0).apply();
        } else {
            pinHandler.postDelayed(pinRelease, Math.min(end - now + 300, 60000));
        }
    }

    @Override
    protected void onPause() {
        foreground = false;
        super.onPause();
    }

    @Override
    protected void onDestroy() {
        if (instance == this) instance = null;
        super.onDestroy();
    }

    /** Ask the web phone to pick up newly stored SMS. */
    void notifyJs() {
        runOnUiThread(() -> web.evaluateJavascript("window.__dpSms&&window.__dpSms()", null));
    }

    /** Back = the phone's "end" key (go to standby). The app never closes itself. */
    @Override
    public void onBackPressed() {
        web.evaluateJavascript("window.__dp&&window.__dp.press('end')", null);
    }

    boolean has(String p) { return checkSelfPermission(p) == PackageManager.PERMISSION_GRANTED; }

    class Bridge {
        /** Study timer end (epoch ms as string, "0" = none). */
        @JavascriptInterface
        public void setStudyEnd(final String ms) {
            long v = 0;
            try { v = Long.parseLong(ms); } catch (Exception e) { }
            getSharedPreferences("lab01", MODE_PRIVATE).edit().putLong("study_end", v).apply();
            runOnUiThread(() -> releaseIfExpired());
        }

        /** Study timer: pin the app (screen pinning) and keep the screen on while locked. */
        @JavascriptInterface
        public void lock(final boolean on) {
            runOnUiThread(() -> {
                try {
                    if (on) {
                        startLockTask();
                        getWindow().addFlags(android.view.WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
                    } else {
                        stopLockTask();
                        getWindow().clearFlags(android.view.WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
                    }
                } catch (Exception e) { }
            });
        }

        /** Returns SMS received since the last call (JSON array) and clears the store. */
        @JavascriptInterface
        public String takeInbox() {
            android.content.SharedPreferences sp = getSharedPreferences("lab01", MODE_PRIVATE);
            String s = sp.getString("inbox", "[]");
            sp.edit().putString("inbox", "[]").apply();
            return s;
        }

        @JavascriptInterface
        public String getContacts() {
            if (!has(Manifest.permission.READ_CONTACTS)) return "NOPERM";
            JSONArray arr = new JSONArray();
            Cursor c = null;
            try {
                c = getContentResolver().query(
                        ContactsContract.CommonDataKinds.Phone.CONTENT_URI,
                        new String[]{ContactsContract.CommonDataKinds.Phone.DISPLAY_NAME,
                                ContactsContract.CommonDataKinds.Phone.NUMBER,
                                ContactsContract.CommonDataKinds.Phone.CONTACT_ID},
                        null, null,
                        ContactsContract.CommonDataKinds.Phone.DISPLAY_NAME + " COLLATE LOCALIZED ASC");
                java.util.HashMap<Long, String> emails = new java.util.HashMap<>();
                Cursor ec = getContentResolver().query(
                        ContactsContract.CommonDataKinds.Email.CONTENT_URI,
                        new String[]{ContactsContract.CommonDataKinds.Email.CONTACT_ID,
                                ContactsContract.CommonDataKinds.Email.ADDRESS},
                        null, null, null);
                if (ec != null) {
                    while (ec.moveToNext()) {
                        if (!emails.containsKey(ec.getLong(0)) && ec.getString(1) != null)
                            emails.put(ec.getLong(0), ec.getString(1));
                    }
                    ec.close();
                }
                HashSet<String> seen = new HashSet<>();
                while (c != null && c.moveToNext()) {
                    String n = c.getString(0), t = c.getString(1);
                    if (t == null) continue;
                    String digits = t.replaceAll("[^0-9*#+]", "");
                    if (digits.isEmpty() || !seen.add(digits)) continue;
                    JSONObject o = new JSONObject();
                    o.put("n", n == null ? "" : n);
                    o.put("t", t);
                    String em = emails.get(c.getLong(2));
                    if (em != null) o.put("e", em);
                    arr.put(o);
                }
            } catch (Exception e) {
                return "ERR";
            } finally {
                if (c != null) c.close();
            }
            return arr.toString();
        }

        @JavascriptInterface
        public boolean sendSms(String number, String body) {
            if (!has(Manifest.permission.SEND_SMS)) {
                runOnUiThread(() -> requestPermissions(new String[]{Manifest.permission.SEND_SMS}, REQ_ALL));
                return false;
            }
            try {
                SmsManager sm = Build.VERSION.SDK_INT >= 31
                        ? getSystemService(SmsManager.class) : SmsManager.getDefault();
                ArrayList<String> parts = sm.divideMessage(body);
                sm.sendMultipartTextMessage(number, null, parts, null, null);
                return true;
            } catch (Exception e) {
                return false;
            }
        }

        @JavascriptInterface
        public void call(final String number) {
            runOnUiThread(() -> {
                try {
                    Uri u = Uri.parse("tel:" + Uri.encode(number));
                    if (has(Manifest.permission.CALL_PHONE)) startActivity(new Intent(Intent.ACTION_CALL, u));
                    else {
                        requestPermissions(new String[]{Manifest.permission.CALL_PHONE}, REQ_ALL);
                        startActivity(new Intent(Intent.ACTION_DIAL, u));
                    }
                } catch (Exception e) { }
            });
        }
    }
}
