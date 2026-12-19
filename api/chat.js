import { authenticatedUser, database, json } from '../server/accounts.js';
import { languages, replyTo } from '../server/chat.js';

export default async function handler(req, res) {
  if (req.method !== 'POST') return json(res, 405, { error: 'Method not allowed.' });
  try {
    const { messages, language } = req.body || {};
    if (!Object.hasOwn(languages, language) || !Array.isArray(messages) ||
        !messages.length || messages.length > 12 || messages.at(-1)?.role !== 'user' ||
        !messages.every(message => message && ['user', 'assistant'].includes(message.role) &&
            typeof message.content === 'string' && message.content.trim() && message.content.length <= 4000)) {
      return json(res, 400, { error: 'Invalid chat input.' });
    }
    const user = await authenticatedUser(req);
    if (!user) return json(res, 401, { error: 'Sign in to continue.' });
    const { data, error } = await database().rpc('hh_allow_chat', { p_user: user.id });
    if (error) throw error;
    if (!data) return json(res, 429, { error: 'You have reached today’s chat limit.' });
    const reply = await replyTo(messages.map(({ role, content }) => ({ role, content })), language);
    return json(res, 200, { reply });
  } catch {
    return json(res, 503, { error: 'Chat is temporarily unavailable. If this is an emergency in Nigeria, call 112.' });
  }
}
