import { useState } from 'react';
import { auth } from './client.js';

const reasons = { wrong_language: 'Wrong language', misheard: 'Misheard me', unclear: 'Unclear next step', other: 'Other' };

export default function ReplyFeedback({ userId }) {
  const [reason, setReason] = useState('');
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  const [notice, setNotice] = useState('');

  async function submit(value) {
    if (busy || sent) return;
    setBusy(true);
    const { error } = await auth.from('hh_reply_feedback').insert({ user_id: userId, reason: value });
    setBusy(false);
    if (error) { setNotice('Feedback could not be saved.'); return; }
    setSent(true);
    setNotice('Thanks for your feedback.');
  }

  return <div className="reply-feedback">
    {!sent && <details>
      <summary>Was this helpful?</summary>
      <button type="button" disabled={busy} onClick={() => submit('helpful')}>Yes</button>
      <label>What could improve?<select value={reason} onChange={event => setReason(event.target.value)}>
        <option value="">Choose a reason</option>
        {Object.entries(reasons).map(([key, label]) => <option key={key} value={key}>{label}</option>)}
      </select></label>
      <button type="button" disabled={busy || !reason} onClick={() => submit(reason)}>Send feedback</button>
    </details>}
    {notice && <p role="status">{notice}</p>}
  </div>;
}
