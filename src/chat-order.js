const key = chat => chat.sort_key ?? Date.parse(chat.updated_at);

// Pinned chats first, then newest (or wherever the user moved them).
export const sortChats = chats => [...chats].sort((a, b) => Number(Boolean(b.pinned)) - Number(Boolean(a.pinned)) || key(b) - key(a));

// Returns the two changes needed to move a chat one place, staying within its pinned or unpinned group.
export function moveChanges(chats, id, step) {
  const sorted = sortChats(chats);
  const from = sorted.findIndex(chat => chat.id === id);
  const current = sorted[from];
  const other = sorted[from + step];
  if (!current || !other || Boolean(current.pinned) !== Boolean(other.pinned)) return null;
  const mine = key(current);
  const theirs = key(other) === mine ? mine - step : key(other);
  return [[current.id, { sort_key: theirs }], [other.id, { sort_key: mine }]];
}
