import { authenticatedUser, database, json } from '../server/accounts.js';
import { languages } from '../server/chat.js';
import { transcribeAudio } from '../server/whatsapp-voice.js';

export default async function handler(req, res) {
  if (req.method !== 'POST') return json(res, 405, { error: 'Method not allowed.' });
  try {
    const user = await authenticatedUser(req);
    if (!user) return json(res, 401, { error: 'Sign in to transcribe a note.' });
    const { audio, type, language } = req.body || {};
    if (typeof audio !== 'string' || audio.length > 2_000_000 || !/^[A-Za-z0-9+/]+={0,2}$/.test(audio) ||
      !['audio/webm', 'audio/ogg', 'audio/mp4'].includes(type) || !Object.hasOwn(languages, language)) {
      return json(res, 400, { error: 'Record a short voice note and try again.' });
    }
    const code = process.env['SPITCH_LANGUAGE_' + language.toUpperCase()] || (language === 'pcm' ? '' : language);
    if (!process.env.SPITCH_API_KEY || !code) return json(res, 503, { error: 'Recording transcription is unavailable for this language.' });
    const { data, error } = await database().rpc('hh_allow_chat', { p_user: user.id });
    if (error) throw error;
    if (!data) return json(res, 429, { error: 'You have reached today’s chat limit.' });
    const transcript = await transcribeAudio(Buffer.from(audio, 'base64'), type, code, AbortSignal.timeout(12000));
    return json(res, 200, { transcript });
  } catch {
    return json(res, 503, { error: 'Could not transcribe the recording. Try again or type your message.' });
  }
}
