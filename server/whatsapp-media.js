const MB = 1024 * 1024;
const kinds = {
  'image/jpeg': ['Photo', 5 * MB], 'image/png': ['Photo', 5 * MB], 'image/webp': ['Photo', 5 * MB], 'image/gif': ['Photo', 5 * MB],
  'application/pdf': ['PDF document', 4 * MB], 'text/plain': ['Text file', 100 * 1024]
};
export const unsupportedMedia = 'I can read photos, PDFs and text files. Please send one of those, or type your message.';

export const mediaType = payload => String(payload.MediaContentType0 || '').split(';')[0].trim().toLowerCase();

async function download(payload, limit, signal) {
  const { TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN } = process.env;
  const url = new URL(payload.MediaUrl0);
  const path = '/2010-04-01/Accounts/' + TWILIO_ACCOUNT_SID + '/Messages/' + payload.MessageSid + '/Media/';
  // Only send Twilio credentials to this message's own media on Twilio.
  if (!/^AC[a-f0-9]{32}$/i.test(TWILIO_ACCOUNT_SID || '') || url.origin !== 'https://api.twilio.com' ||
      url.username || url.password || url.search || url.hash || !url.pathname.startsWith(path) ||
      !/^ME[a-f0-9]{32}$/i.test(url.pathname.slice(path.length))) throw new Error('Invalid media source.');
  const credentials = Buffer.from(TWILIO_ACCOUNT_SID + ':' + TWILIO_AUTH_TOKEN).toString('base64');
  const response = await fetch(url, { headers: { Authorization: 'Basic ' + credentials }, signal });
  if (!response.ok || !response.body) throw new Error('Media unavailable.');
  const chunks = [];
  let size = 0;
  for await (const chunk of response.body) {
    size += chunk.length;
    if (size > limit) throw new Error('Media too large.');
    chunks.push(chunk);
  }
  if (!size) throw new Error('Empty media.');
  return Buffer.concat(chunks, size);
}

// Returns the message content for the AI and the short text kept in chat history.
export async function readMedia(payload, caption, signal) {
  const type = mediaType(payload);
  if (!Object.hasOwn(kinds, type)) throw new Error('Unsupported media.');
  const [label, limit] = kinds[type];
  const file = await download(payload, limit, signal);
  const record = '[' + label + ' sent]' + (caption ? ' ' + caption.slice(0, 2000) : '');
  const ask = caption || 'Please look at this and tell me what I should know.';
  if (type === 'text/plain') return { record, content: ask + '\n\nAttached text:\n' + file.toString('utf8').slice(0, 20000) };
  const data = file.toString('base64');
  return {
    record,
    content: [
      { type: type === 'application/pdf' ? 'document' : 'image',
        source: { type: 'base64', media_type: type, data } },
      { type: 'text', text: ask }
    ]
  };
}
