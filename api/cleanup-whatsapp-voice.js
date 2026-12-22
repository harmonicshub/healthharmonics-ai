import { database } from '../server/accounts.js';

export default async function handler(req, res) {
  if (req.method !== 'GET') return res.status(405).end();
  if (!process.env.CRON_SECRET || req.headers.authorization !== 'Bearer ' + process.env.CRON_SECRET) {
    return res.status(401).end();
  }
  const db = database();
  const files = db.storage.from('marvie-whatsapp-voice');
  const { data, error } = await files.list('', { limit: 100, sortBy: { column: 'created_at', order: 'asc' } });
  if (error) return res.status(503).end();
  const expiry = Date.now() - 60 * 60_000;
  const expired = data.filter(file => Date.parse(file.created_at) < expiry).map(file => file.name);
  if (expired.length) {
    const removed = await files.remove(expired);
    if (removed.error) return res.status(503).end();
  }
  const uploads = await db.rpc('hh_expired_chat_uploads');
  if (uploads.error && uploads.error.code !== 'PGRST202') return res.status(503).end();
  const paths = (uploads.data ?? []).map(file => file.name);
  if (paths.length) {
    const removedUploads = await db.storage.from('marvie-chat-uploads').remove(paths);
    if (removedUploads.error) return res.status(503).end();
  }
  return res.status(200).json({ removed: expired.length, chatUploadsRemoved: paths.length });
}
