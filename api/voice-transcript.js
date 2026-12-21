import { authenticatedUser, database, json } from '../server/accounts.js';
import { loadChatUpload } from '../server/chat-uploads.js';
import { languages } from '../server/chat.js';
import { transcribeAudio } from '../server/whatsapp-voice.js';

export default async function handler(req, res) {
  if (req.method !== 'POST') return json(res, 405, { error: 'Method not allowed.' });
  try {
    const user = await authenticatedUser(req);
    if (!user) return json(res, 401, { error: 'Sign in to transcribe a note.' });
    const { uploadId, type, language } = req.body || {};
    if (!uploadId || !['audio/webm', 'audio/ogg', 'audio/mp4'].includes(type) || !Object.hasOwn(languages, language)) {
      return json(res, 400, { error: 'Choose a supported audio recording.' });
    }
    const code = process.env['SPITCH_LANGUAGE_' + language.toUpperCase()] || (language === 'pcm' ? '' : language);
    if (!process.env.SPITCH_API_KEY || !code) return json(res, 503, { error: 'Recording transcription is unavailable for this language.' });
    const db = database();
    const { data, error } = await db.rpc('hh_allow_chat', { p_user: user.id });
    if (error) throw error;
    if (!data) return json(res, 429, { error: 'You have reached today’s chat limit.' });
    const audio = await loadChatUpload(db, user.id, uploadId);
    const transcript = await transcribeAudio(audio, type, code, AbortSignal.timeout(45000), Infinity);
    return json(res, 200, { transcript });
  } catch {
    return json(res, 503, { error: 'Could not transcribe the recording. Try again or type your message.' });
  }
}
