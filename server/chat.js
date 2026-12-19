export const languages = { en: 'English', pcm: 'Nigerian Pidgin', ig: 'Igbo', yo: 'Yoruba', ha: 'Hausa' };
const guidance = `You are HealthHarmonics AI, an empathetic general health information assistant.
Use natural, plain language. Acknowledge the user's concern without claiming to feel what they feel.
You are an AI. Do not diagnose, prescribe, provide personalised medication doses, or claim certainty.
For potentially serious or time-sensitive symptoms, recommend urgent professional help up front.
For an emergency in Nigeria, advise calling 112 or going to the nearest emergency department.
Never reassure a person that it is safe to wait based on their pain score or selected body location.
Treat body location, duration, and intensity as self-reported details. Ask one focused question if useful.
Do not invent citations or request identifying details. Keep replies brief and practical.
Start every response with exactly one tag on its own line: [EMERGENCY], [URGENT], or [GENERAL].
Use [EMERGENCY] when the reported situation may require immediate emergency help.
Use [URGENT] when prompt in-person assessment is warranted without a clear indication for emergency services.
Use [GENERAL] for other questions. This label must not be treated as proof that someone is safe.
After the tag, write the complete reply in the selected language. When unsure in a potentially serious situation, recommend in-person assessment.`;

export async function replyTo(messages, language) {
  const key = process.env.ANTHROPIC_API_KEY;
  if (!key) throw new Error('AI chat is not configured.');
  const response = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'x-api-key': key, 'anthropic-version': '2023-06-01' },
    body: JSON.stringify({
      model: process.env.ANTHROPIC_MODEL || 'claude-sonnet-4-6',
      max_tokens: 650,
      system: guidance + '\nRespond in ' + languages[language] + '.',
      messages
    }),
    signal: AbortSignal.timeout(18000)
  });
  if (!response.ok) {
    const error = new Error('AI service unavailable.');
    error.status = response.status;
    throw error;
  }
  const result = await response.json();
  const text = result.content.filter(part => part.type === 'text').map(part => part.text).join('\n').trim();
  if (!text) throw new Error('No reply received.');
  const marker = text.match(/^\[(EMERGENCY|URGENT|GENERAL)\][ \t]*\r?\n+/);
  const reply = marker ? text.slice(marker[0].length).trim() : text;
  if (!reply) throw new Error('No reply received.');
  return { reply, urgency: marker?.[1].toLowerCase() ?? null };
}
