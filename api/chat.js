import { loadChatUpload } from '../server/chat-uploads.js';
import { authenticatedUser, database, json } from '../server/accounts.js';
import { languages, replyTo } from '../server/chat.js';
import { greet } from '../server/season.js';

const unavailable = 'Chat is temporarily unavailable. If this is an emergency in Nigeria, call 112.';

export default async function handler(req, res) {
  if (req.method !== 'POST') return json(res, 405, { error: 'Method not allowed.' });
  let stage = 'request';
  try {
    const { messages, language, attachment, voiceNote } = req.body || {};
    if (!Object.hasOwn(languages, language) || !Array.isArray(messages) ||
        !messages.length || messages.length > 22 || messages.at(-1)?.role !== 'user' ||
        !messages.every((message, index) => message && ['user', 'assistant'].includes(message.role) &&
            typeof message.content === 'string' && message.content.trim() && (message.content.length <= 4000 || (voiceNote === true && index === messages.length - 1)))) {
      return json(res, 400, { error: 'Invalid chat input.' });
    }
    if (attachment !== undefined && (!attachment ||
      !['image/jpeg', 'image/png', 'image/gif', 'image/webp', 'application/pdf', 'text/plain'].includes(attachment.type) ||
      typeof attachment.uploadId !== 'string')) {
      return json(res, 400, { error: 'Choose a supported image, PDF or text document.' });
    }
    stage = 'server_configuration';
    const missing = ['SUPABASE_URL', 'SUPABASE_PUBLISHABLE_KEY', 'SUPABASE_SERVICE_ROLE_KEY', 'ANTHROPIC_API_KEY']
      .filter(name => !process.env[name]?.trim());
    if (missing.length) {
      if (stage === 'anthropic_reply' && req.body?.attachment && [400, 413].includes(status)) {
      return json(res, 400, { error: 'The AI provider could not process this attachment. Check the file format, size or number of pages.' });
    }
    console.error('[MARVIE chat]', { stage, missing });
      return json(res, 503, { error: unavailable });
    }
    stage = 'supabase_auth';
    const user = await authenticatedUser(req);
    if (!user) return json(res, 401, { error: 'Sign in to continue.' });
    stage = 'supabase_quota';
    const db = database();
    const { data, error } = await db.rpc('hh_allow_chat', { p_user: user.id });
    if (error) throw error;
    if (!data) return json(res, 429, { error: 'You have reached today’s chat limit.' });
    stage = 'anthropic_reply';
    const conversation = messages.map(({ role, content }) => ({ role, content }));
    if (attachment) {
      const last = conversation.at(-1);
      const file = await loadChatUpload(db, user.id, attachment.uploadId);
      if (attachment.type === 'text/plain') {
        last.content += '\n\nAttached text:\n' + await file.text();
      } else {
        last.content = [
          { type: attachment.type === 'application/pdf' ? 'document' : 'image',
            source: { type: 'base64', media_type: attachment.type, data: Buffer.from(await file.arrayBuffer()).toString('base64') } },
          { type: 'text', text: last.content }
        ];
      }
    }
    const result = await replyTo(conversation, language);
    // On the web, only the first reply of a new chat is greeted.
    const firstReply = !conversation.some(item => item.role === 'assistant');
    return json(res, 200, firstReply ? { ...result, reply: greet(result.reply, { urgency: result.urgency, language }) } : result);
  } catch (error) {
    const code = typeof error?.code === 'string' && /^(?:[0-9A-Z]{5}|PGRST[0-9]{3})$/.test(error.code)
      ? error.code : undefined;
    const status = Number.isInteger(error?.status) && error.status >= 400 && error.status <= 599
      ? error.status : undefined;
    if (stage === 'anthropic_reply' && req.body?.attachment && [400, 413].includes(status)) {
      return json(res, 400, { error: 'The AI provider could not process this attachment. Check the file format, size or number of pages.' });
    }
    console.error('[MARVIE chat]', { stage, code, status, timedOut: error?.name === 'TimeoutError' });
    return json(res, 503, { error: unavailable });
  }
}
