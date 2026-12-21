export const chatUploads = 'marvie-chat-uploads';

export async function loadChatUpload(db, userId, uploadId) {
  if (typeof uploadId !== 'string' || !/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(uploadId)) {
    throw new Error('Invalid upload ID.');
  }
  const { data, error } = await db.storage.from(chatUploads).download(userId + '/' + uploadId);
  if (error || !data?.size) throw new Error('Upload unavailable.');
  return data;
}
