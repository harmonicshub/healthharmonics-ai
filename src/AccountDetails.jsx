import { useState } from 'react';
import { ageFromDateOfBirth } from './date-of-birth.js';

export default function AccountDetails({ dateOfBirth, gender, onSave }) {
  const [draftBirthDate, setDraftBirthDate] = useState(dateOfBirth ?? '');
  const [draftGender, setDraftGender] = useState(gender || '');
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState('');
  const age = ageFromDateOfBirth(draftBirthDate);

  async function save(event) {
    event.preventDefault();
    if (busy) return;
    if (draftBirthDate && (age === null || age < 13 || age > 120)) {
      setNotice('Enter a valid date of birth for an age from 13 to 120, or leave the field blank.');
      return;
    }
    setBusy(true); setNotice('');
    try {
      await onSave({ dateOfBirth: draftBirthDate || null, gender: draftGender });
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
        <label>Date of birth (optional)<input type="date" autoComplete="bday" value={draftBirthDate} onChange={event => setDraftBirthDate(event.target.value)} /></label>
        <label>Gender (optional)<select value={draftGender} onChange={event => setDraftGender(event.target.value)}>
          <option value="">Not set</option><option value="female">Female</option><option value="male">Male</option>
          <option value="nonbinary">Non-binary</option><option value="other">Another identity</option>
          <option value="undisclosed">Prefer not to say</option>
        </select></label>
      </div>
      {age !== null && age >= 13 && age <= 120 && <p>Age: <output aria-live="polite">{age}</output></p>}
      <p className="muted">Female or Male sets the default body model. You can always switch models in chat.</p>
      <button type="submit" disabled={busy}>Save personal details</button>
      <p role="status">{notice}</p>
    </form>
  </section>;
}
