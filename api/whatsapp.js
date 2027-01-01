import twilio from 'twilio';
import { database } from '../server/accounts.js';
import { guestReply } from '../server/whatsapp-guest.js';
import { mediaType, readMedia, unsupportedMedia } from '../server/whatsapp-media.js';
import { languages, replyTo } from '../server/chat.js';
import { greet } from '../server/season.js';
import { spokenReply, transcribeVoice, voiceConfig } from '../server/whatsapp-voice.js';
import { hashCode } from './whatsapp-link.js';

// Twilio rejects a WhatsApp message body over 1,600 characters, so send long replies in parts.
export function parts(text, limit = 1500) {
  const out = [];
  let rest = text;
  while (rest.length > limit) {
    const breaks = [rest.lastIndexOf('\n', limit), rest.lastIndexOf(' ', limit)];
    const cut = breaks.find(index => index > limit / 2) ?? limit;
    out.push(rest.slice(0, cut).trim());
    rest = rest.slice(cut).trim();
  }
  return [...out, rest];
}

// Shows "typing…" in WhatsApp while the reply is prepared. Never blocks or fails the reply.
function showTyping(sid) {
  const { TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN } = process.env;
  if (!TWILIO_ACCOUNT_SID) return;
  fetch('https://messaging.twilio.com/v3/Indicators/Typing.json', {
    method: 'POST',
    headers: { 'content-type': 'application/json', authorization: 'Basic ' + Buffer.from(TWILIO_ACCOUNT_SID + ':' + TWILIO_AUTH_TOKEN).toString('base64') },
    body: JSON.stringify({ channel: 'WHATSAPP', messageId: sid }),
    signal: AbortSignal.timeout(2000)
  }).then(response => {
    if (!response.ok) console.warn('[MARVIE WhatsApp typing]', { status: response.status });
  }).catch(() => {});
}

function respond(res, message, audioUrl) {
  const twiml = new twilio.twiml.MessagingResponse();
  if (message) for (const part of parts(message)) twiml.message(part);
  if (audioUrl) twiml.message().media(audioUrl);
  return res.status(200).setHeader('Content-Type', 'text/xml; charset=utf-8').end(twiml.toString());
}

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).end();
  const payload = typeof req.body === 'string' ? Object.fromEntries(new URLSearchParams(req.body)) : req.body;
  const { TWILIO_AUTH_TOKEN, TWILIO_WHATSAPP_WEBHOOK_URL } = process.env;
  const signature = req.headers['x-twilio-signature'];
  if (!payload || !TWILIO_AUTH_TOKEN || !TWILIO_WHATSAPP_WEBHOOK_URL || typeof signature !== 'string'
      || !twilio.validateRequest(TWILIO_AUTH_TOKEN, signature, TWILIO_WHATSAPP_WEBHOOK_URL, payload)) {
    return res.status(403).end();
  }
  const phone = typeof payload.From === 'string' ? payload.From.match(/^whatsapp:(\+[1-9]\d{7,14})$/)?.[1] : null;
  let text = typeof payload.Body === 'string' ? payload.Body.trim() : '';
  const sid = payload.MessageSid;
  if (!phone || typeof sid !== 'string' || !/^(?:SM|MM)[a-f0-9]{32}$/i.test(sid)) return res.status(400).end();
  if (!Number(payload.NumMedia) && /^(?:SOS|EMERGENCY)$/i.test(text)) {
    return respond(res, 'If this is an emergency in Nigeria, call 112 now using your phone. Elsewhere, call your local emergency number. Do not wait for a chat reply. No emergency call or alert has been sent.');
  }
  try {
    const db = database();
    const incoming = await db.from('hh_whatsapp_events').insert({ message_sid: sid });
    if (incoming.error?.code === '23505') return respond(res);
    if (incoming.error) throw incoming.error;
    const code = text.match(/^LINK ([a-f0-9]{32})$/i)?.[1];
    if (code) {
      const { data, error } = await db.rpc('hh_consume_link', { p_hash: hashCode(code.toLowerCase()), p_phone: phone });
      if (error) throw error;
      if (data) await db.from('hh_guests').delete().eq('phone', phone);
      return respond(res, data ? 'Your account is linked. Ask MARVIE a health question here. MARVIE can share general health information, suggest next steps, and point you toward professional care. Send HELP for chat options. For an emergency in Nigeria, call 112.' :
        'This code could not be used. Open Profile and settings on the web to link your account.');
    }
    if (/^UNLINK$/i.test(text)) {
      const { error } = await db.from('hh_whatsapp').delete().eq('phone', phone);
      if (error) throw error;
      return respond(res, 'WhatsApp is disconnected. You can link it again from your web profile.');
    }
    showTyping(sid);
    const linked = await db.from('hh_whatsapp').select('user_id,chat_id').eq('phone', phone).maybeSingle();
    if (linked.error) throw linked.error;
    if (!linked.data) {
      const origin = new URL(process.env.MARVIE_WEB_ORIGIN || TWILIO_WHATSAPP_WEBHOOK_URL).origin;
      return respond(res, await guestReply({ db, phone, text, payload, origin }));
    }
    const account = linked.data;
    const preferences = await db.from('hh_whatsapp').select('voice_enabled,reply_language').eq('phone', phone).eq('user_id', account.user_id).maybeSingle();
    if (preferences.error && preferences.error.code !== '42703') throw preferences.error;
    const { voice_enabled: voiceEnabled = false, reply_language: replyLanguage } = preferences.data || {};
    const hasMedia = Number(payload.NumMedia) > 0;
    if (!hasMedia && /^HELP$/i.test(text)) {
      return respond(res, 'Send LANGUAGE for language options, BODY for symptom location, VOICE for spoken reply options, or SOS for emergency information.');
    }
    if (!hasMedia && /^LANGUAGE(?:\s+.*)?$/i.test(text)) {
      const requested = text.slice(8).trim().toLowerCase();
      const code = Object.keys(languages).find(key => requested === key || requested === languages[key].toLowerCase() || (key === 'pcm' && requested === 'pidgin'));
      if (!code) return respond(res, 'Choose a reply language with LANGUAGE EN, LANGUAGE PCM, LANGUAGE IG, LANGUAGE YO, or LANGUAGE HA (English, Nigerian Pidgin, Igbo, Yoruba, Hausa).');
      const update = await db.from('hh_whatsapp').update({ reply_language: code }).eq('phone', phone).eq('user_id', account.user_id);
      return respond(res, update.error ? 'Language switching is temporarily unavailable.' : 'WhatsApp reply language: ' + languages[code] + '.');
    }
    if (!hasMedia && /^BODY$/i.test(text)) {
      const origin = new URL(process.env.MARVIE_WEB_ORIGIN || TWILIO_WHATSAPP_WEBHOOK_URL).origin;
      return respond(res, 'Tell me where you feel it, including left or right and front or back if you can. You can also open the 3D body picker on the web: ' + origin + '/?body=1');
    }
    if (!hasMedia && /^VOICE(?: (?:ON|OFF))?$/i.test(text)) {
      if (/^VOICE$/i.test(text)) return respond(res, 'Send a voice note any time. It goes to Spitch to be turned into text, and the transcript may appear in your web chat history. To also get spoken replies, send VOICE ON. VOICE OFF stops spoken replies.');
      const enabled = /ON$/i.test(text);
      if (enabled && !process.env.SPITCH_API_KEY) return respond(res, 'Spoken replies are not available yet. You can still send voice notes or type.');
      const update = await db.from('hh_whatsapp').update({ voice_enabled: enabled }).eq('phone', phone).eq('user_id', account.user_id);
      return respond(res, update.error ? 'Voice settings are temporarily unavailable.' : enabled ? 'Spoken replies are on for configured languages. Send VOICE OFF any time.' : 'Spoken replies are off. You can still send voice notes.');
    }
    const isAudio = hasMedia && mediaType(payload).startsWith('audio/');
    if (hasMedia && Number(payload.NumMedia) !== 1) return respond(res, 'Please send one file at a time.');
    if (hasMedia && text.length > 2500) return respond(res, 'Please keep the caption under 2,500 characters.');
    if (!hasMedia && (!text || text.length > 2500)) return respond(res, 'Please send a text message under 2,500 characters.');
    const quota = await db.rpc('hh_allow_chat', { p_user: account.user_id });
    if (quota.error) throw quota.error;
    if (!quota.data) return respond(res, 'You have reached today’s chat limit.');
    const profile = await db.from('hh_profiles').select('language').eq('user_id', account.user_id).maybeSingle();
    if (profile.error) throw profile.error;
    const language = replyLanguage || (Object.hasOwn(languages, profile.data?.language) ? profile.data.language : 'en');
    // Voice notes always work. VOICE ON only controls spoken replies.
    const config = voiceConfig(language);
    const deadline = AbortSignal.timeout(11_000);
    let media = null;
    if (hasMedia && !isAudio) {
      try {
        media = await readMedia(payload, text, deadline);
      } catch {
        return respond(res, unsupportedMedia + ' Large files may not go through.');
      }
      text = media.record;
    }
    if (isAudio) {
      if (!config) return respond(res, 'Voice notes are not available yet. Please type your message.');
      try {
        text = await transcribeVoice(payload, config, deadline);
      } catch (error) {
        console.error('[MARVIE WhatsApp voice]', { status: error?.status, code: error?.code, timedOut: error?.name === 'TimeoutError' });
        return respond(res, 'I could not transcribe that note. Try a short, clear recording or type your message. In an emergency in Nigeria, call 112.');
      }
    }
    let history = [];
    let earlier = [];
    if (account.chat_id) {
      const current = await db.from('hh_chats').select('messages').eq('id', account.chat_id).eq('user_id', account.user_id).maybeSingle();
      if (current.error) throw current.error;
      earlier = current.data?.messages || [];
      history = (current.data?.messages || []).filter(item => item &&
        ['user', 'assistant'].includes(item.role) && typeof item.content === 'string')
        .slice(-30).map(({ role, content }) => ({ role, content: content.slice(0, 4000) }));
    }
    const question = isAudio ? 'Voice transcript (may contain errors): ' + text : media?.content ?? text;
    const { reply: raw, urgency } = await replyTo([...history, { role: 'user', content: question }], language, { signal: deadline });
    const answer = greet(raw, { urgency, language, earlier });
    const visibleReply = isAudio ? answer + '\n\nI heard: ' + text + '\nIf I misheard a detail, please correct it.' : answer;
    const saved = await db.rpc('hh_save_whatsapp_exchange', {
      p_phone: phone, p_user: account.user_id, p_question: text, p_answer: answer
    });
    if (saved.error || !saved.data) return respond(res, visibleReply + '\n\nThis reply could not be saved to your web history.');
    let audioUrl;
    if (voiceEnabled && config?.voice && urgency !== 'emergency') {
      try {
        audioUrl = await spokenReply(db, answer, config, deadline);
      } catch {
        // The text guidance remains available if speech generation fails.
      }
    }
    return respond(res, visibleReply, audioUrl);
  } catch {
    return respond(res, 'MARVIE is temporarily unavailable. For an emergency in Nigeria, call 112.');
  }
}
