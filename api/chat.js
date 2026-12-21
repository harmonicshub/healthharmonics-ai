import { authenticatedUser, database, json } from '../server/accounts.js';
import { languages, replyTo } from '../server/chat.js';

const unavailable = 'Chat is temporarily unavailable. If this is an emergency in Nigeria, call 112.';

export default async function handler(req, res) {
  if (req.method !== 'POST') return json(res, 405, { error: 'Method not allowed.' });
  let stage = 'request';
  try {
    const { messages, language, attachment } = req.body || {};
    if (!Object.hasOwn(languages, language) || !Array.isArray(messages) ||
        !messages.length || messages.length > 12 || messages.at(-1)?.role !== 'user' ||
        !messages.every(message => message && ['user', 'assistant'].includes(message.role) &&
            typeof message.content === 'string' && message.content.trim() && message.content.length <= 4000)) {
      return json(res, 400, { error: 'Invalid chat input.' });
    }
    if (attachment !== undefined && (!attachment ||
      !['image/jpeg', 'image/png', 'image/gif', 'image/webp', 'application/pdf'].includes(attachment.type) ||
      typeof attachment.data !== 'string' || attachment.data.length > 2_000_000 ||
      !/^[A-Za-z0-9+/]+={0,2}$/.test(attachment.data))) {
      return json(res, 400, { error: 'Choose a supported image or PDF smaller than 1.5 MB.' });
    }
    stage = 'server_configuration';
    const missing = ['SUPABASE_URL', 'SUPABASE_PUBLISHABLE_KEY', 'SUPABASE_SERVICE_ROLE_KEY', 'ANTHROPIC_API_KEY']
      .filter(name => !process.env[name]?.trim());
    if (missing.length) {
      console.error('[MARVIE chat]', { stage, missing });
      return json(res, 503, { error: unavailable });
    }
    stage = 'supabase_auth';
    const user = await authenticatedUser(req);
    if (!user) return json(res, 401, { error: 'Sign in to continue.' });
    stage = 'supabase_quota';
    const { data, error } = await database().rpc('hh_allow_chat', { p_user: user.id });
    if (error) throw error;
    if (!data) return json(res, 429, { error: 'You have reached today’s chat limit.' });
    stage = 'anthropic_reply';
    const conversation = messages.map(({ role, content }) => ({ role, content }));
    if (attachment) {
      const last = conversation.at(-1);
      last.content = [
        { type: attachment.type === 'application/pdf' ? 'document' : 'image',
          source: { type: 'base64', media_type: attachment.type, data: attachment.data } },
        { type: 'text', text: last.content }
      ];
    }
    const result = await replyTo(conversation, language);
    return json(res, 200, result);
  } catch (error) {
    const code = typeof error?.code === 'string' && /^(?:[0-9A-Z]{5}|PGRST[0-9]{3})$/.test(error.code)
      ? error.code : undefined;
    const status = Number.isInteger(error?.status) && error.status >= 400 && error.status <= 599
      ? error.status : undefined;
    console.error('[MARVIE chat]', { stage, code, status, timedOut: error?.name === 'TimeoutError' });
    return json(res, 503, { error: unavailable });
  }
}
