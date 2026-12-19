package dev.masatolab.lab01;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.os.Build;
import android.provider.Telephony;
import android.telephony.SmsMessage;

import org.json.JSONArray;
import org.json.JSONObject;

/** Stores incoming SMS for the web phone and notifies the user when the app is not on screen. */
public class SmsReceiver extends BroadcastReceiver {
    @Override
    public void onReceive(Context c, Intent i) {
        if (!Telephony.Sms.Intents.SMS_RECEIVED_ACTION.equals(i.getAction())) return;
        SmsMessage[] msgs = Telephony.Sms.Intents.getMessagesFromIntent(i);
        if (msgs == null || msgs.length == 0) return;
        String from = msgs[0].getOriginatingAddress();
        StringBuilder body = new StringBuilder();
        for (SmsMessage m : msgs) body.append(m.getMessageBody());
        try {
            SharedPreferences sp = c.getSharedPreferences("lab01", Context.MODE_PRIVATE);
            JSONArray arr = new JSONArray(sp.getString("inbox", "[]"));
            JSONObject o = new JSONObject();
            o.put("n", from == null ? "" : from);
            o.put("b", body.toString());
            o.put("t", msgs[0].getTimestampMillis());
            arr.put(o);
            sp.edit().putString("inbox", arr.toString()).apply();
        } catch (Exception e) {
            return;
        }
        MainActivity a = MainActivity.instance;
        if (a != null && MainActivity.foreground) {
            a.notifyJs();
        } else {
            notifyUser(c, from);
        }
    }

    static void notifyUser(Context c, String from) {
        try {
            NotificationManager nm = (NotificationManager) c.getSystemService(Context.NOTIFICATION_SERVICE);
            if (Build.VERSION.SDK_INT >= 26) {
                nm.createNotificationChannel(new NotificationChannel("sms", "SMS", NotificationManager.IMPORTANCE_HIGH));
            }
            Intent open = new Intent(c, MainActivity.class);
            open.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_SINGLE_TOP);
            PendingIntent pi = PendingIntent.getActivity(c, 0, open,
                    PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT);
            Notification.Builder b = Build.VERSION.SDK_INT >= 26
                    ? new Notification.Builder(c, "sms") : new Notification.Builder(c);
            b.setSmallIcon(android.R.drawable.sym_action_email)
                    .setContentTitle("しんちゃくメール")
                    .setContentText(from == null ? "" : from)
                    .setContentIntent(pi)
                    .setAutoCancel(true);
            nm.notify((int) (System.currentTimeMillis() & 0x7fffffff), b.build());
        } catch (Exception e) { }
    }
}
