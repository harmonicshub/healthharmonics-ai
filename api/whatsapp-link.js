import { createHash, randomBytes } from 'node:crypto';
import { authenticatedUser, database, json } from '../server/accounts.js';

export const hashCode = code => createHash('sha256').update(code).digest('hex');

export default async function handler(req, res) {
  if (req.method !== 'POST') return json(res, 405, { error: 'Method not allowed.' });
  try {
    const user = await authenticatedUser(req);
    if (!user) return json(res, 401, { error: 'Sign in to continue.' });
    const action = req.body?.action ?? 'create';
    if (!['status', 'create'].includes(action)) return json(res, 400, { error: 'Unsupported action.' });
    const db = database();
    const linked = await db.from('hh_whatsapp').select('user_id').eq('user_id', user.id).maybeSingle();
    if (linked.error) throw linked.error;
    if (action === 'status' || linked.data) return json(res, 200, { linked: Boolean(linked.data) });

    // Verified business sender; set here so an outdated WHATSAPP_NUMBER cannot override it.
    const phone = '+2349031840301';
    if (!/^\+[1-9]\d{7,14}$/.test(phone || '') || !process.env.TWILIO_WHATSAPP_WEBHOOK_URL) {
      return json(res, 503, { error: 'WhatsApp linking is not configured.' });
    }
    const code = randomBytes(16).toString('hex');
    const { error } = await db.from('hh_link_codes').upsert({
      user_id: user.id, code_hash: hashCode(code), expires_at: new Date(Date.now() + 600000).toISOString()
    });
    if (error) throw error;
    return json(res, 200, { url: 'https://wa.me/' + phone.slice(1) + '?text=' + encodeURIComponent('LINK ' + code) });
  } catch {
    return json(res, 503, { error: 'WhatsApp linking is temporarily unavailable.' });
  }
}
