import twilio from 'twilio';
import { database } from '../server/accounts.js';
import { languages, replyTo } from '../server/chat.js';
import { hashCode } from './whatsapp-link.js';

function respond(res, message) {
  const twiml = new twilio.twiml.MessagingResponse();
  if (message) twiml.message(message);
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
  const text = typeof payload.Body === 'string' ? payload.Body.trim() : '';
  const sid = payload.MessageSid;
  if (!phone || typeof sid !== 'string' || !/^SM[a-f0-9]{32}$/i.test(sid)) return res.status(400).end();
  try {
    const db = database();
    const incoming = await db.from('hh_whatsapp_events').insert({ message_sid: sid });
    if (incoming.error?.code === '23505') return respond(res);
    if (incoming.error) throw incoming.error;
    const code = text.match(/^LINK ([a-f0-9]{32})$/i)?.[1];
    if (code) {
      const { data, error } = await db.rpc('hh_consume_link', { p_hash: hashCode(code.toLowerCase()), p_phone: phone });
      if (error) throw error;
      return respond(res, data ? 'Your account is linked. Ask MARVIE a health question here. MARVIE can share general health information, suggest next steps, and point you toward professional care. For an emergency in Nigeria, call 112.' :
        'This code could not be used. Open Profile and settings on the web to link your account.');
    }
    if (/^UNLINK$/i.test(text)) {
      const { error } = await db.from('hh_whatsapp').delete().eq('phone', phone);
      if (error) throw error;
      return respond(res, 'WhatsApp is disconnected. You can link it again from your web profile.');
    }
    const linked = await db.from('hh_whatsapp').select('user_id,chat_id').eq('phone', phone).maybeSingle();
    if (linked.error) throw linked.error;
    if (!linked.data) return respond(res, 'Sign in on the HealthHarmonics AI website and use Link WhatsApp in Profile and settings.');
    if (!text || text.length > 2500) return respond(res, 'Please send a text message under 2,500 characters.');
    const account = linked.data;
    const quota = await db.rpc('hh_allow_chat', { p_user: account.user_id });
    if (quota.error) throw quota.error;
    if (!quota.data) return respond(res, 'You have reached today’s chat limit.');
    const profile = await db.from('hh_profiles').select('language').eq('user_id', account.user_id).maybeSingle();
    if (profile.error) throw profile.error;
    const language = Object.hasOwn(languages, profile.data?.language) ? profile.data.language : 'en';
    let history = [];
    if (account.chat_id) {
      const current = await db.from('hh_chats').select('messages').eq('id', account.chat_id).eq('user_id', account.user_id).maybeSingle();
      if (current.error) throw current.error;
      history = (current.data?.messages || []).filter(item => item &&
        ['user', 'assistant'].includes(item.role) && typeof item.content === 'string')
        .slice(-10).map(({ role, content }) => ({ role, content: content.slice(0, 4000) }));
    }
    const { reply: answer } = await replyTo([...history, { role: 'user', content: text }], language);
    const saved = await db.rpc('hh_save_whatsapp_exchange', {
      p_phone: phone, p_user: account.user_id, p_question: text, p_answer: answer
    });
    if (saved.error || !saved.data) return respond(res, answer + '\n\nThis reply could not be saved to your web history.');
    return respond(res, answer);
  } catch {
    return respond(res, 'MARVIE is temporarily unavailable. For an emergency in Nigeria, call 112.');
  }
}
