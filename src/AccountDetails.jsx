import { useState } from 'react';

export default function AccountDetails({ age, gender, onSave }) {
  const [draftAge, setDraftAge] = useState(age ?? '');
  const [draftGender, setDraftGender] = useState(gender || '');
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState('');

  async function save(event) {
    event.preventDefault();
    if (busy) return;
    const ageValue = draftAge === '' ? null : Number(draftAge);
    if (ageValue !== null && (!Number.isInteger(ageValue) || ageValue < 13 || ageValue > 120)) {
      setNotice('Enter an age from 13 to 120, or leave the field blank.');
      return;
    }
    setBusy(true); setNotice('');
    try {
      await onSave({ age: ageValue, gender: draftGender });
      setNotice('Personal details saved.');
    } catch {
      setNotice('Could not save your personal details. Please try again.');
    } finally {
      setBusy(false);
    }
  }
  return <section className="account-details" aria-labelledby="account-details-heading">
    <h2 id="account-details-heading">Personal details</h2>
    <form onSubmit={save}>
      <div className="fields">
        <label>Age (optional)<input type="number" inputMode="numeric" min="13" max="120" step="1" value={draftAge} onChange={event => setDraftAge(event.target.value)} /></label>
        <label>Gender (optional)<select value={draftGender} onChange={event => setDraftGender(event.target.value)}>
          <option value="">Not set</option><option value="female">Female</option><option value="male">Male</option>
          <option value="nonbinary">Non-binary</option><option value="other">Another identity</option>
          <option value="undisclosed">Prefer not to say</option>
        </select></label>
      </div>
      <p className="muted">Female or Male sets the default body model. You can always switch models in chat.</p>
      <button type="submit" disabled={busy}>Save personal details</button>
      <p role="status">{notice}</p>
    </form>
  </section>;
}
