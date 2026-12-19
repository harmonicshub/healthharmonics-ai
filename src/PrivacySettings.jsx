import { useState } from 'react';
import { Link } from 'react-router-dom';
import { auth } from './client.js';

export default function PrivacySettings({ enabled, onClearHistory }) {
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(false);
  const [codeSent, setCodeSent] = useState(false);
  const [code, setCode] = useState('');
  const [password, setPassword] = useState('');
  const [confirmation, setConfirmation] = useState('');

  async function sendCode() {
    setBusy(true); setNotice('');
    try {
      const { error } = await auth.auth.reauthenticate();
      if (error) throw error;
      setCodeSent(true);
      setNotice('Check your email for the password verification code.');
    } catch { setNotice('Could not send a verification code. Please try again.'); }
    finally { setBusy(false); }
  }
  async function changePassword(event) {
    event.preventDefault();
    if (!codeSent || busy) return;
    if (password !== confirmation) {
      setNotice('The passwords do not match.');
      return;
    }
    setBusy(true); setNotice('');
    try {
      const { error } = await auth.auth.updateUser({ password, nonce: code.trim() });
      if (error) throw error;
      setCodeSent(false); setCode(''); setPassword(''); setConfirmation('');
      setNotice('Your MARVIE password was updated. Your Google password is managed separately.');
    } catch (error) {
      setNotice(error.message || 'Could not update your password.');
    } finally { setBusy(false); }
  }
  async function clearHistory() {
    if (!window.confirm('Permanently delete all saved conversations from your MARVIE account?')) return;
    setBusy(true); setNotice('');
    try {
      await onClearHistory();
      setNotice('Your saved MARVIE conversations were deleted.');
    } catch { setNotice('Could not delete your saved conversations. Please try again.'); }
    finally { setBusy(false); }
  }
  return <section className="privacy-settings">
    <h2>Privacy and security</h2>
    <div className="setting-row">
      <span>Change MARVIE password</span>
      <button type="button" disabled={!enabled || busy} onClick={sendCode}>{codeSent ? 'Resend code' : 'Email a verification code'}</button>
    </div>
    {codeSent && <form onSubmit={changePassword}>
      <label>Verification code<input type="text" inputMode="numeric" autoComplete="one-time-code" maxLength={12} value={code} required onChange={event => setCode(event.target.value)} /></label>
      <label>New password<input type="password" autoComplete="new-password" minLength={8} value={password} required onChange={event => setPassword(event.target.value)} /></label>
      <label>Confirm new password<input type="password" autoComplete="new-password" minLength={8} value={confirmation} required onChange={event => setConfirmation(event.target.value)} /></label>
      <button className="primary" disabled={busy}>Update password</button>
    </form>}
    <div className="setting-row"><span>Saved conversations</span>
      <button type="button" disabled={busy} onClick={clearHistory}>Clear chat history</button></div>
    <p className="muted">This clears saved MARVIE conversations. Messages on your phone stay in WhatsApp.</p>
    <p><Link to="/privacy">Privacy policy</Link> · <Link to="/terms">Terms</Link></p>
    <p role="status">{notice}</p>
  </section>;
}
