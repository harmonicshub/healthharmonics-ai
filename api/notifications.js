import twilio from 'twilio';
import { sendNotification } from 'web-push';
import { authenticatedUser, database, json } from '../server/accounts.js';

const subject = 'HealthHarmonics AI notification';
const message = 'Your HealthHarmonics AI notification channel is working.';
const pushHosts = new Set(['fcm.googleapis.com', 'updates.push.services.mozilla.com', 'web.push.apple.com', 'wns2-par02p.notify.windows.com']);

function validPush(subscription) {
  try {
    const url = new URL(subscription.endpoint);
    return url.protocol === 'https:' && !url.port && !url.username && !url.password &&
      pushHosts.has(url.hostname) && /^[A-Za-z0-9_-]{80,100}$/.test(subscription.keys.p256dh) &&
      /^[A-Za-z0-9_-]{20,30}$/.test(subscription.keys.auth);
  } catch { return false; }
}

export default async function handler(req, res) {
  if (req.method !== 'POST') return json(res, 405, { error: 'Method not allowed.' });
  try {
    const { channel, subscription } = req.body || {};
    if (!['push', 'email', 'sms'].includes(channel)) return json(res, 400, { error: 'Unknown notification channel.' });
    const user = await authenticatedUser(req);
    if (!user) return json(res, 401, { error: 'Sign in to continue.' });
    const db = database();
    const profile = await db.from('hh_profiles').select('notifications').eq('user_id', user.id).maybeSingle();
    if (profile.error) throw profile.error;
    if (profile.data?.notifications?.[channel] !== true) return json(res, 403, { error: 'Enable and save this channel first.' });
    const quota = await db.rpc('hh_allow_notification', { p_user: user.id, p_channel: channel });
    if (quota.error) throw quota.error;
    if (!quota.data) return json(res, 429, { error: 'A test for this channel has already been requested today.' });
    if (channel === 'email') {
      if (!user.email_confirmed_at || !user.email) return json(res, 400, { error: 'Confirm your email address first.' });
      if (!process.env.RESEND_API_KEY || !process.env.NOTIFICATION_FROM) throw new Error();
      const response = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: { 'content-type': 'application/json', authorization: 'Bearer ' + process.env.RESEND_API_KEY },
        body: JSON.stringify({ from: process.env.NOTIFICATION_FROM, to: [user.email], subject, text: message }),
        signal: AbortSignal.timeout(8000)
      });
      if (!response.ok) throw new Error();
    } else if (channel === 'sms') {
      const linked = await db.from('hh_whatsapp').select('phone').eq('user_id', user.id).maybeSingle();
      if (linked.error) throw linked.error;
      if (!linked.data) return json(res, 400, { error: 'Link WhatsApp first to verify your phone number.' });
      if (!process.env.TWILIO_ACCOUNT_SID || !process.env.TWILIO_AUTH_TOKEN || !process.env.TWILIO_SMS_FROM) throw new Error();
      await twilio(process.env.TWILIO_ACCOUNT_SID, process.env.TWILIO_AUTH_TOKEN).messages.create({
        to: linked.data.phone, from: process.env.TWILIO_SMS_FROM, body: message
      });
    } else {
      if (!validPush(subscription)) return json(res, 400, { error: 'This push subscription is unsupported.' });
      await sendNotification(subscription, '', { TTL: 60, timeout: 8000, vapidDetails: {
        subject: process.env.VAPID_SUBJECT, publicKey: process.env.VAPID_PUBLIC_KEY, privateKey: process.env.VAPID_PRIVATE_KEY
      } });
    }
    return json(res, 200, { ok: true });
  } catch {
    return json(res, 503, { error: 'This notification channel is temporarily unavailable.' });
  }
}
