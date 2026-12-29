import { useState } from 'react';
import { moveChanges, sortChats } from './chat-order.js';

export default function ChatList({ chats, activeId, busy, onOpen, onChange, onDelete }) {
  const [menu, setMenu] = useState(null);
  const sorted = sortChats(chats);
  if (!sorted.length) return <p className="muted">No saved conversations yet.</p>;
  return <ul className="chat-list">{sorted.map(chat => {
    const open = menu === chat.id;
    const act = action => () => { setMenu(null); action(); };
    const move = step => () => { const changes = moveChanges(chats, chat.id, step); if (changes) onChange(changes); };
    return <li key={chat.id}>
      <div className="chat-row">
        <button type="button" className={chat.unread ? 'chat-title unread' : 'chat-title'} disabled={busy} title={chat.title}
          aria-current={chat.id === activeId ? 'true' : undefined} onClick={() => { setMenu(null); onOpen(chat); }}>
          {chat.pinned && <span aria-label="Pinned">📌 </span>}{chat.unread && <span className="unread-dot" aria-label="Unread" />}{chat.title}
        </button>
        <button type="button" className="chat-more" disabled={busy} aria-expanded={open} aria-label={'Options for ' + chat.title}
          onClick={() => setMenu(open ? null : chat.id)}>⋯</button>
      </div>
      {open && <div className="chat-menu" role="group" aria-label="Chat options">
        <button type="button" onClick={act(() => onChange([[chat.id, { pinned: !chat.pinned, sort_key: null }]]))}>{chat.pinned ? 'Unpin' : 'Pin'}</button>
        <button type="button" onClick={act(() => {
          const title = window.prompt('Rename chat', chat.title)?.trim().slice(0, 66);
          if (title) onChange([[chat.id, { title }]]);
        })}>Rename</button>
        <button type="button" disabled={!moveChanges(chats, chat.id, -1)} onClick={move(-1)}>Move up</button>
        <button type="button" disabled={!moveChanges(chats, chat.id, 1)} onClick={move(1)}>Move down</button>
        <button type="button" onClick={act(() => onChange([[chat.id, { unread: !chat.unread }]]))}>{chat.unread ? 'Mark as read' : 'Mark as unread'}</button>
        <button type="button" className="danger" onClick={act(() => onDelete(chat.id))}>Delete</button>
      </div>}
    </li>;
  })}</ul>;
}
