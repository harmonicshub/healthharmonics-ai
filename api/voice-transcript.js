import { authenticatedUser, database, json } from '../server/accounts.js';
import { loadChatUpload } from '../server/chat-uploads.js';
import { languages } from '../server/chat.js';
import { transcribeAudio } from '../server/whatsapp-voice.js';

export default async function handler(req, res) {
  if (req.method !== 'POST') return json(res, 405, { error: 'Method not allowed.' });
  let stage = 'auth';
  try {
    const user = await authenticatedUser(req);
    if (!user) return json(res, 401, { error: 'Sign in to transcribe a note.' });
    const { uploadId, type, language } = req.body || {};
    if (!uploadId || !['audio/wav', 'audio/webm', 'audio/ogg', 'audio/mp4'].includes(type) || !Object.hasOwn(languages, language)) {
      return json(res, 400, { error: 'Choose a supported audio recording.' });
    }
    const code = process.env['SPITCH_LANGUAGE_' + language.toUpperCase()] || (language === 'pcm' ? 'en' : language);
    if (!process.env.SPITCH_API_KEY?.trim()) return json(res, 503, { error: 'Transcription is missing its Spitch API key on this deployment.' });
    if (!code) return json(res, 503, { error: 'Transcription is unavailable for this language. Try a configured language in Settings.' });
    stage = 'quota';
    const db = database();
    const { data, error } = await db.rpc('hh_allow_chat', { p_user: user.id });
    if (error) throw error;
    if (!data) return json(res, 429, { error: 'You have reached today’s chat limit.' });
    stage = 'storage';
    const audio = await loadChatUpload(db, user.id, uploadId);
    stage = 'provider';
    const transcript = await transcribeAudio(audio, type, code, AbortSignal.timeout(45000), Infinity);
    return json(res, 200, { transcript });
  } catch (error) {
    const status = Number.isInteger(error?.status) ? error.status : undefined;
    console.error('[MARVIE transcription]', { stage, status, timedOut: error?.name === 'TimeoutError' });
    if (stage === 'storage') return json(res, 503, { error: 'Could not read the private recording upload.' });
    if (stage === 'provider') {
      if (error?.name === 'TimeoutError') return json(res, 504, { error: 'Transcription timed out. Try recording again.' });
      if ([401, 403, 402, 429].includes(status)) return json(res, 503, { error: 'The transcription provider could not authorize or accept this request.' });
      if ([400, 413, 415, 422].includes(status)) return json(res, 400, { error: 'The transcription provider rejected this recording or language.' });
      if (error?.code === 'empty_transcript') return json(res, 422, { error: 'No words were recognized in this recording.' });
    }
    return json(res, 503, { error: 'Could not transcribe the recording. Try again or type your message.' });
  }
}
