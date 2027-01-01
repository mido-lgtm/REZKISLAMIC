package com.rezk.adhan;

import android.app.*;
import android.content.*;
import android.content.pm.ServiceInfo;
import android.content.res.AssetFileDescriptor;
import android.graphics.Color;
import android.graphics.drawable.GradientDrawable;
import android.media.*;
import android.net.Uri;
import android.os.*;
import android.util.Base64;
import android.view.*;
import android.widget.*;
import java.io.*;
import org.apache.cordova.*;
import org.json.*;

public class Adhan extends CordovaPlugin {
  @Override public boolean execute(String action, JSONArray a, CallbackContext cb) throws JSONException {
    final Context c = cordova.getActivity();
    if (action.equals("save")) {
      final String name = a.getString(0).replaceAll("[^A-Za-z0-9._-]", "_"), data = a.getString(1);
      cordova.getThreadPool().execute(() -> {
        try {
          File f = new File(c.getFilesDir(), name);
          try (FileOutputStream o = new FileOutputStream(f)) { o.write(Base64.decode(data, Base64.DEFAULT)); }
          cb.success(f.getAbsolutePath());
        } catch (Exception e) { cb.error(e.toString()); }
      });
      return true;
    }
    if (action.equals("schedule")) {
      plan(c, c.getSharedPreferences("adhan", 0).getString("list", "[]"), true);
      c.getSharedPreferences("adhan", 0).edit().putString("list", a.getJSONArray(0).toString()).apply();
      plan(c, a.getJSONArray(0).toString(), false);
      cb.success(); return true;
    }
    if (action.equals("setup")) {
      if (Build.VERSION.SDK_INT >= 33 && !cordova.hasPermission("android.permission.POST_NOTIFICATIONS"))
        cordova.requestPermission(this, 1, "android.permission.POST_NOTIFICATIONS");
      else if (Build.VERSION.SDK_INT >= 34 && !((NotificationManager) c.getSystemService(Context.NOTIFICATION_SERVICE)).canUseFullScreenIntent())
        c.startActivity(new Intent("android.settings.MANAGE_APP_USE_FULL_SCREEN_INTENT", Uri.parse("package:" + c.getPackageName())));
      cb.success(); return true;
    }
    return false;
  }

  static void plan(Context c, String json, boolean cancel) {
    try {
      AlarmManager am = (AlarmManager) c.getSystemService(Context.ALARM_SERVICE);
      JSONArray l = new JSONArray(json);
      for (int i = 0; i < l.length(); i++) {
        JSONObject o = l.getJSONObject(i);
        PendingIntent p = PendingIntent.getBroadcast(c, o.getInt("id"), new Intent(c, Rx.class).putExtra("j", o.toString()),
            PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
        long at = o.getLong("at");
        if (cancel) am.cancel(p);
        else if (at > System.currentTimeMillis()) {
          try { if (o.optBoolean("quiet")) am.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, at, p); else am.setAlarmClock(new AlarmManager.AlarmClockInfo(at, p), p); }
          catch (SecurityException e) { am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, at, p); }
        }
      }
    } catch (JSONException e) { android.util.Log.e("adhan", "plan", e); }
  }

  public static class Rx extends BroadcastReceiver {
    @Override public void onReceive(Context c, Intent i) {
      String j = i.getStringExtra("j");
      if (j == null) { plan(c, c.getSharedPreferences("adhan", 0).getString("list", "[]"), false); return; }
      Intent s = new Intent(c, Play.class).putExtra("j", j);
      if (Build.VERSION.SDK_INT >= 26) c.startForegroundService(s); else c.startService(s);
    }
  }

  public static class Play extends Service {
    static boolean running;
    MediaPlayer mp;
    android.speech.tts.TextToSpeech tts;
    final Handler h = new Handler(Looper.getMainLooper());
    final Runnable end = () -> { quiet(); stopForeground(STOP_FOREGROUND_DETACH); stopSelf(); };
    @Override public IBinder onBind(Intent i) { return null; }
    void quiet() { h.removeCallbacksAndMessages(null); if (mp != null) { mp.release(); mp = null; } if (tts != null) { tts.shutdown(); tts = null; } }
    @Override public void onDestroy() { quiet(); running = false; if (Screen.current != null) Screen.current.close(); }
    @Override public int onStartCommand(Intent i, int flags, int id) {
      if (i == null || i.getStringExtra("j") == null) { quiet(); stopForeground(true); stopSelf(); return START_NOT_STICKY; }
      quiet();
      running = true;
      try {
        JSONObject o = new JSONObject(i.getStringExtra("j"));
        // أثناء المكالمة: إشعار صامت فقط
        if (((AudioManager) getSystemService(AUDIO_SERVICE)).getMode() != AudioManager.MODE_NORMAL) {
          o.put("quiet", true); o.put("sound", "-"); o.put("next", ""); o.put("say", "");
        }
        Intent open = new Intent(this, Screen.class).putExtra("j", o.toString()).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
        PendingIntent full = PendingIntent.getActivity(this, 1, open, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
        PendingIntent stop = PendingIntent.getService(this, 2, new Intent(this, Play.class), PendingIntent.FLAG_IMMUTABLE);
        Notification.Builder b;
        if (Build.VERSION.SDK_INT >= 26) {
          NotificationChannel ch = new NotificationChannel("adhan", "الأذان", NotificationManager.IMPORTANCE_HIGH);
          ch.setSound(null, null);
          ((NotificationManager) getSystemService(NOTIFICATION_SERVICE)).createNotificationChannel(ch);
          b = new Notification.Builder(this, "adhan");
        } else b = new Notification.Builder(this).setPriority(Notification.PRIORITY_MAX);
        Notification n = b.setSmallIcon(getApplicationInfo().icon).setContentTitle(o.optString("title")).setContentText(o.optString("text"))
            .setCategory(Notification.CATEGORY_ALARM).setVisibility(Notification.VISIBILITY_PUBLIC)
            .setContentIntent(full).setFullScreenIntent(o.optBoolean("quiet") ? null : full, !o.optBoolean("quiet"))
            .addAction(new Notification.Action.Builder(null, "إيقاف", stop).build()).build();
        if (Build.VERSION.SDK_INT >= 29) startForeground(7, n, ServiceInfo.FOREGROUND_SERVICE_TYPE_MEDIA_PLAYBACK);
        else startForeground(7, n);
        try { if (!o.optBoolean("quiet")) startActivity(open); } catch (Exception ignored) { }
        final String say = o.optString("say");
        if (!say.isEmpty()) {
          tts = new android.speech.tts.TextToSpeech(this, status -> {
            if (status != android.speech.tts.TextToSpeech.SUCCESS || tts == null) return;
            tts.setLanguage(new java.util.Locale("ar"));
            tts.setAudioAttributes(new AudioAttributes.Builder().setUsage(AudioAttributes.USAGE_ALARM).build());
            tts.speak(say, android.speech.tts.TextToSpeech.QUEUE_FLUSH, null, "a");
          });
          h.postDelayed(end, 30000);
          return START_NOT_STICKY;
        }
        String s = o.optString("sound");
        if (s.equals("-")) { h.postDelayed(end, o.optBoolean("quiet") ? 1000 : 60000); return START_NOT_STICKY; }
        mp = new MediaPlayer();
        mp.setAudioAttributes(new AudioAttributes.Builder().setUsage(AudioAttributes.USAGE_ALARM).build());
        mp.setWakeMode(this, PowerManager.PARTIAL_WAKE_LOCK);
        if (s.startsWith("/")) mp.setDataSource(s);
        else if (s.length() > 0) {
          try (AssetFileDescriptor f = getAssets().openFd("www/" + s)) { mp.setDataSource(f.getFileDescriptor(), f.getStartOffset(), f.getLength()); }
        } else mp.setDataSource(this, RingtoneManager.getDefaultUri(RingtoneManager.TYPE_NOTIFICATION));
        float v = (float) o.optDouble("vol", 1);
        mp.setVolume(v, v);
        final String[] next = { o.optString("next") };
        final boolean isShort = o.optBoolean("short");
        final String adhan = o.optString("adhan", s);
        final Runnable done = new Runnable() {
          @Override public void run() {
            h.removeCallbacksAndMessages(null);
            String[] q = next[0].split("\\|", 2); String a = q[0]; next[0] = q.length > 1 ? q[1] : "";
            if (a.isEmpty() || mp == null) { end.run(); return; }
            try {
              mp.reset();
              mp.setAudioAttributes(new AudioAttributes.Builder().setUsage(AudioAttributes.USAGE_ALARM).build());
              if (a.startsWith("/")) mp.setDataSource(a);
              else try (AssetFileDescriptor f = getAssets().openFd("www/" + a)) { mp.setDataSource(f.getFileDescriptor(), f.getStartOffset(), f.getLength()); }
              mp.setVolume(v, v);
              mp.prepare(); mp.start();
              h.postDelayed(this, isShort && a.equals(adhan) ? 20000 : 420000);
            } catch (Exception e) { end.run(); }
          }
        };
        mp.setOnCompletionListener(m -> done.run());
        mp.prepare(); mp.start();
        h.postDelayed(done, isShort && s.equals(adhan) ? 20000 : 420000);
      } catch (Exception e) { android.util.Log.e("adhan", "play", e); end.run(); }
      return START_NOT_STICKY;
    }
  }

  public static class Screen extends Activity {
    static Screen current;
    final Handler t = new Handler(Looper.getMainLooper());
    final Runnable auto = () -> close();
    // يقفل الشاشة ويسيب الموبايل يطفيها عادي
    void close() {
      t.removeCallbacksAndMessages(null);
      getWindow().clearFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON | WindowManager.LayoutParams.FLAG_TURN_SCREEN_ON);
      if (current == this) current = null;
      finishAndRemoveTask();
    }
    @Override protected void onDestroy() { t.removeCallbacksAndMessages(null); if (current == this) current = null; super.onDestroy(); }
    @Override protected void onCreate(Bundle s) { super.onCreate(s); draw(getIntent()); }
    @Override protected void onNewIntent(Intent i) { super.onNewIntent(i); draw(i); }
    void draw(Intent i) {
      if (Build.VERSION.SDK_INT >= 27) { setShowWhenLocked(true); setTurnScreenOn(true); }
      getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON | WindowManager.LayoutParams.FLAG_SHOW_WHEN_LOCKED | WindowManager.LayoutParams.FLAG_TURN_SCREEN_ON);
      JSONObject o;
      try { o = new JSONObject(i.getStringExtra("j")); } catch (Exception e) { finish(); return; }
      LinearLayout l = new LinearLayout(this);
      l.setOrientation(LinearLayout.VERTICAL); l.setGravity(Gravity.CENTER); l.setPadding(60, 60, 60, 60);
      l.setBackground(new GradientDrawable(GradientDrawable.Orientation.TOP_BOTTOM,
          new int[]{Color.parseColor(o.optString("c1", "#0b1a3a")), Color.parseColor(o.optString("c2", "#1d3c6e"))}));
      android.graphics.Bitmap bm = android.graphics.BitmapFactory.decodeFile(o.optString("img"));
      if (bm != null) l.setBackground(new android.graphics.drawable.BitmapDrawable(getResources(), bm));
      for (String t : new String[]{"🕌", o.optString("title"), o.optString("text")}) {
        TextView v = new TextView(this);
        v.setText(t); v.setTextColor(Color.WHITE); v.setGravity(Gravity.CENTER); v.setTextSize(t.length() > 40 ? 20 : 34); v.setPadding(0, 24, 0, 24);
        l.addView(v);
      }
      Button b = new Button(this);
      b.setText("إيقاف وإغلاق");
      b.setOnClickListener(x -> { stopService(new Intent(this, Play.class)); finish(); });
      l.addView(b);
      setContentView(l);
      current = this;
      // احتياطي: لو الصوت خلص قبل ما الشاشة تفتح (أو فتحت من الإشعار) تقفل بعد 30 ثانية
      t.removeCallbacks(auto);
      t.postDelayed(auto, Play.running ? 25 * 60000L : 30000L);
    }
  }
}
