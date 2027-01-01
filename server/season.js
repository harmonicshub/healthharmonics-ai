// New Year greeting on the first reply, 1 to 7 January 2027 (Lagos time).
const from = Date.parse('2027-01-01T00:00:00+01:00');
const until = Date.parse('2027-01-08T00:00:00+01:00');

const greetings = {
  en: 'Happy New Year! 🎉',
  pcm: 'Happy New Year! 🎉',
  ig: 'Obi ụtọ n’afọ ọhụrụ! 🎉',
  yo: 'Ẹ kú ọdún tuntun! 🎉',
  ha: 'Barka da Sabuwar Shekara! 🎉'
};

export const newYearStart = from;
export const inSeason = (now = Date.now()) => now >= from && now < until;

// Adds the greeting unless this conversation already had it. Never on urgent or
// emergency replies, or straight after advice that mentioned calling 112.
export function greet(reply, { urgency, language, earlier = [], now = Date.now() }) {
  if (!inSeason(now) || urgency !== 'general') return reply;
  const replies = earlier.filter(item => item?.role === 'assistant' && typeof item.content === 'string').map(item => item.content);
  const greeted = replies.some(content => Object.values(greetings).some(text => content.startsWith(text)));
  if (greeted || replies.slice(-2).some(content => /\b112\b/.test(content))) return reply;
  return (greetings[language] || greetings.en) + '\n\n' + reply;
}
