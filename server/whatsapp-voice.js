const maxAudioBytes = 4 * 1024 * 1024;
const bucket = 'marvie-whatsapp-voice';

export function voiceConfig(language) {
  // Spitch has no Pidgin code of its own, so Pidgin speech is read as English unless one is configured.
  const code = process.env['SPITCH_LANGUAGE_' + language.toUpperCase()] || (language === 'pcm' ? 'en' : language);
  // Listening needs only the key. Spoken replies also need a voice and the audio cleanup secret.
  const voice = process.env.CRON_SECRET ? process.env['SPITCH_VOICE_' + language.toUpperCase()] || null : null;
  return process.env.SPITCH_API_KEY ? { code, voice } : null;
}

async function readAudio(response) {
  if (!response.ok || !response.body) throw new Error('Audio unavailable.');
  const reader = response.body.getReader();
  const chunks = [];
  let size = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > maxAudioBytes) throw new Error('Audio too large.');
      chunks.push(value);
    }
  } finally {
    await reader.cancel().catch(() => {});
  }
  if (!size) throw new Error('Empty audio.');
  return Buffer.concat(chunks, size);
}

export async function transcribeVoice(payload, config, signal) {
  const { TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN } = process.env;
  const type = String(payload.MediaContentType0).split(';')[0].toLowerCase();
  if (!['audio/ogg', 'audio/opus', 'audio/mpeg', 'audio/mp4', 'audio/amr', 'audio/wav'].includes(type)) throw new Error('Unsupported audio.');
  const url = new URL(payload.MediaUrl0);
  const providerPath = '/2010-04-01/Accounts/' + TWILIO_ACCOUNT_SID + '/Messages/' + payload.MessageSid + '/Media/';
  if (!/^AC[a-f0-9]{32}$/i.test(TWILIO_ACCOUNT_SID || '') || url.origin !== 'https://api.twilio.com' ||
      url.username || url.password || url.search || url.hash || !url.pathname.startsWith(providerPath) ||
      !/^ME[a-f0-9]{32}$/i.test(url.pathname.slice(providerPath.length))) throw new Error('Invalid audio source.');
  const credentials = Buffer.from(TWILIO_ACCOUNT_SID + ':' + TWILIO_AUTH_TOKEN).toString('base64');
  const audio = await readAudio(await fetch(url, { headers: { Authorization: 'Basic ' + credentials }, signal }));
  return transcribeAudio(audio, type, config.code, signal);
}

export async function transcribeAudio(audio, type, language, signal, maxTranscriptLength = 2500) {
  const { SPITCH_API_KEY } = process.env;
  const extensions = { 'audio/ogg': 'ogg', 'audio/opus': 'opus', 'audio/mpeg': 'mp3', 'audio/mp4': 'm4a', 'audio/amr': 'amr', 'audio/wav': 'wav', 'audio/webm': 'webm' };
  const form = new FormData();
  form.set('content', new Blob([audio], { type }), 'note.' + extensions[type]);
  form.set('language', language);
  const response = await fetch('https://api.spitch.app/v1/transcriptions', {
    method: 'POST', headers: { Authorization: 'Bearer ' + SPITCH_API_KEY }, body: form, signal
  });
  if (!response.ok) {
    const error = new Error('Transcription unavailable.');
    error.status = response.status;
    throw error;
  }
  const { text } = await response.json();
  if (typeof text !== 'string' || !text.trim()) {
    const error = new Error('No words recognized.');
    error.code = 'empty_transcript';
    throw error;
  }
  if (text.trim().length > maxTranscriptLength) throw new Error('Transcript too long.');
  return text.trim();
}

export async function spokenReply(db, text, config, signal) {
  const response = await fetch('https://api.spitch.app/v1/speech', {
    method: 'POST',
    headers: { Authorization: 'Bearer ' + process.env.SPITCH_API_KEY, 'Content-Type': 'application/json' },
    body: JSON.stringify({ text, language: config.code, voice: config.voice, format: 'mp3' }),
    signal
  });
  const audio = await readAudio(response);
  const path = crypto.randomUUID() + '.mp3';
  const files = db.storage.from(bucket);
  const { error } = await files.upload(path, audio, { contentType: 'audio/mpeg', cacheControl: '0' });
  if (error) throw new Error('Audio could not be stored.');
  const signed = await files.createSignedUrl(path, 300);
  if (signed.error || !signed.data?.signedUrl) {
    await files.remove([path]);
    throw new Error('Audio could not be shared.');
  }
  return signed.data.signedUrl;
}
