import { languages, replyTo } from './chat.js';
import { greet, inSeason, newYearStart } from './season.js';
import { mediaType, readMedia, unsupportedMedia } from './whatsapp-media.js';
import { transcribeVoice, voiceConfig } from './whatsapp-voice.js';

const LINK_ONLY = 'Sign in on the HealthHarmonics AI website and use Link WhatsApp in Profile and settings.';
const MENU = 'Send LANGUAGE to change language, BODY to show where it hurts on a 3D body, DELETE to erase your guest chat, or SOS for emergency information.';

function welcome(origin) {
  return 'For an emergency in Nigeria, call 112 now. Do not wait for a chat reply.\n\n'
    + (inSeason() ? 'Happy New Year! 🎉\n\n' : '')
    + 'I am MARVIE, an AI health guide from HealthHarmonics. I am not a doctor and I do not diagnose.\n\n'
    + 'To chat without a web account, your number and recent messages are stored by us, and your messages are processed by our AI provider. Voice notes are sent to Spitch to be turned into text. '
    + 'Privacy: ' + origin + '/privacy\n\nReply YES to agree, then send your question.';
}

// Handles a WhatsApp number that is not linked to a web account.
export async function guestReply({ db, phone, text, payload, origin, reply = replyTo, read = readMedia, transcribe = transcribeVoice }) {
  const hasMedia = Number(payload?.NumMedia) > 0;
  const found = await db.from('hh_guests').select('consented_at,language,history,updated_at').eq('phone', phone).maybeSingle();
  // Guest tables not set up yet: keep the previous link-only behaviour.
  if (found.error) {
    if (['42P01', 'PGRST205'].includes(found.error.code)) return LINK_ONLY;
    throw found.error;
  }
  const guest = found.data;

  if (/^DELETE$/i.test(text)) {
    const { error } = await db.from('hh_guests').update({ history: [], consented_at: null }).eq('phone', phone);
    if (error) throw error;
    return 'Your guest chat has been erased. Send any message to start again.';
  }
  if (!guest?.consented_at) {
    if (!/^YES$/i.test(text)) return welcome(origin);
    const { error } = await db.from('hh_guests').upsert({ phone, consented_at: new Date().toISOString() });
    if (error) throw error;
    return 'Thank you. Ask your health question in English, Nigerian Pidgin, Igbo, Yoruba or Hausa.\n\n' + MENU;
  }
  if (!hasMedia && /^HELP$/i.test(text)) return MENU;
  if (!hasMedia && /^BODY$/i.test(text)) return 'Open the 3D body, tap where it hurts, then send the message back here: ' + origin + '/body';
  if (!hasMedia && /^LANGUAGE(?:\s+.*)?$/i.test(text)) {
    const requested = text.slice(8).trim().toLowerCase();
    const code = Object.keys(languages).find(key => requested === key || requested === languages[key].toLowerCase() || (key === 'pcm' && requested === 'pidgin'));
    if (!code) return 'Choose a reply language with LANGUAGE EN, LANGUAGE PCM, LANGUAGE IG, LANGUAGE YO, or LANGUAGE HA (English, Nigerian Pidgin, Igbo, Yoruba, Hausa).';
    const { error } = await db.from('hh_guests').update({ language: code }).eq('phone', phone);
    if (error) throw error;
    return 'WhatsApp reply language: ' + languages[code] + '.';
  }
  if (hasMedia && Number(payload.NumMedia) !== 1) return 'Please send one file at a time.';
  if ((!hasMedia && !text) || text.length > 2500) return 'Please send a text message under 2,500 characters.';

  const quota = await db.rpc('hh_guest_allow', { p_phone: phone });
  if (quota.error) throw quota.error;
  if (!quota.data) return 'You have reached today’s chat limit. For an emergency in Nigeria, call 112.';

  const fresh = Date.now() - Date.parse(guest.updated_at) < 24 * 60 * 60 * 1000;
  const history = fresh && Array.isArray(guest.history) ? guest.history.slice(-20) : [];
  const signal = AbortSignal.timeout(12_000);
  let media = null;
  let transcript = null;
  if (hasMedia && mediaType(payload).startsWith('audio/')) {
    const config = voiceConfig(guest.language);
    if (!config) return 'Voice notes are not available yet. Please type your message.';
    try {
      transcript = await transcribe(payload, config, signal);
    } catch (error) {
      console.error('[MARVIE WhatsApp voice]', { status: error?.status, code: error?.code, timedOut: error?.name === 'TimeoutError' });
      return 'I could not transcribe that note. Try a short, clear recording or type your message. In an emergency in Nigeria, call 112.';
    }
  } else if (hasMedia) {
    try {
      media = await read(payload, text, signal);
    } catch {
      return unsupportedMedia + ' Large files may not go through.';
    }
  }
  const question = transcript ?? media?.record ?? text;
  const content = transcript ? 'Voice transcript (may contain errors): ' + transcript : media?.content ?? text;
  const { reply: raw, urgency } = await reply([...history, { role: 'user', content }], guest.language, { signal });
  // Guests who agreed during the season were already greeted in the welcome message.
  const answer = Date.parse(guest.consented_at) >= newYearStart ? raw : greet(raw, { urgency, language: guest.language, earlier: history });
  const saved = await db.from('hh_guests').update({
    history: [...history, { role: 'user', content: question }, { role: 'assistant', content: answer.slice(0, 4000) }].slice(-20)
  }).eq('phone', phone);
  // A failed history save must not withhold health guidance.
  if (saved.error) console.error('Guest history not saved', saved.error.code);
  return transcript ? answer + '\n\nI heard: ' + transcript + '\nIf I misheard a detail, please correct it.' : answer;
}
