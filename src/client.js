import { createClient } from '@supabase/supabase-js';

const { VITE_SUPABASE_URL, VITE_SUPABASE_PUBLISHABLE_KEY } = import.meta.env;
export const auth = VITE_SUPABASE_URL && VITE_SUPABASE_PUBLISHABLE_KEY
  ? createClient(VITE_SUPABASE_URL, VITE_SUPABASE_PUBLISHABLE_KEY) : null;
export const preview = import.meta.env.DEV && import.meta.env.VITE_LOCAL_PREVIEW === 'true';
export const languages = { en: 'English', pcm: 'Nigerian Pidgin', ig: 'Igbo', yo: 'Yoruba', ha: 'Hausa' };

export async function api(path, body, session) {
  const response = await fetch('/api/' + path, {
    method: 'POST',
    headers: { 'content-type': 'application/json', authorization: 'Bearer ' + session.access_token },
    body: JSON.stringify(body)
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.error || 'The service is temporarily unavailable.');
  return data;
}
