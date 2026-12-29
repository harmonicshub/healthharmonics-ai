import { useEffect, useState } from 'react';
import { auth } from './client.js';

const categories = ['Symptom', 'Medication', 'Allergy', 'Medical history', 'Follow-up'];
const emptyEntry = { category: 'Symptom', occurred_on: '', note: '' };
const fields = 'id,category,occurred_on,note';

export default function HealthTimeline({ userId, onFollowUp }) {
  const [entries, setEntries] = useState([]);
  const [draft, setDraft] = useState(emptyEntry);
  const [editing, setEditing] = useState(null);
  const [selected, setSelected] = useState([]);
  const [available, setAvailable] = useState(false);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState('Loading health timeline…');

  useEffect(() => {
    let active = true;
    auth.from('hh_health_entries').select(fields).eq('user_id', userId)
      .order('occurred_on', { ascending: false }).order('id').limit(100)
      .then(({ data, error }) => {
        if (!active) return;
        if (error) return setNotice('Could not load the timeline. Try reopening Settings.');
        setEntries(data);
        setAvailable(true);
        setNotice('');
      });
    return () => { active = false; };
  }, [userId]);

  async function save(event) {
    event.preventDefault();
    const note = draft.note.trim();
    if (busy || !available || !note) return;
    setBusy(true);
    const table = auth.from('hh_health_entries');
    const values = { ...draft, note };
    const query = editing ? table.update(values).eq('id', editing).eq('user_id', userId) : table.insert(values);
    const { data, error } = await query.select(fields).single();
    setBusy(false);
    if (error) return setNotice('Could not save the entry. Please try again.');
    setEntries(previous => [data, ...previous.filter(entry => entry.id !== data.id)]
      .sort((a, b) => b.occurred_on.localeCompare(a.occurred_on) || a.id.localeCompare(b.id)).slice(0, 100));
    setDraft(emptyEntry);
    setEditing(null);
    setNotice('Entry saved.');
  }

  async function remove(id) {
    if (busy || !window.confirm('Delete this timeline entry?')) return;
    setBusy(true);
    const { data, error } = await auth.from('hh_health_entries').delete().eq('id', id).eq('user_id', userId).select('id').single();
    setBusy(false);
    if (error || !data) return setNotice('Could not delete the entry.');
    setEntries(previous => previous.filter(entry => entry.id !== id));
    setSelected(previous => previous.filter(value => value !== id));
    if (editing === id) { setEditing(null); setDraft(emptyEntry); }
    setNotice('Entry deleted.');
  }

  const [visitQuestions, setVisitQuestions] = useState('');

  function download() {
    const items = entries.filter(entry => selected.includes(entry.id));
    if (!items.length) return;
    const content = ['Health notes for a care visit', 'Self-reported notes selected by the account holder.', '',
      ...items.map(entry => entry.occurred_on + ' | ' + entry.category + '\n' + entry.note + '\n'),
      ...(visitQuestions.trim() ? ['Questions for my visit', visitQuestions.trim()] : [])].join('\n');
    const url = URL.createObjectURL(new Blob([content], { type: 'text/plain;charset=utf-8' }));
    const link = document.createElement('a');
    link.href = url;
    link.download = 'marvie-visit-notes.txt';
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  return <details className="account-details">
    <summary>Health timeline</summary>
    <p className="muted">Keep optional personal notes. You choose which entries to include in a downloadable summary for a care visit.</p>
    {available && <>
      <form onSubmit={save}>
        <div className="fields">
          <label>Category<select value={draft.category} onChange={event => setDraft({ ...draft, category: event.target.value })}>{categories.map(item => <option key={item}>{item}</option>)}</select></label>
          <label>Date<input type="date" required value={draft.occurred_on} onChange={event => setDraft({ ...draft, occurred_on: event.target.value })} /></label>
        </div>
        <label>Note<textarea required maxLength={1500} value={draft.note} onChange={event => setDraft({ ...draft, note: event.target.value })} /></label>
        <button type="submit" disabled={busy}>{editing ? 'Save changes' : 'Add entry'}</button>
        {editing && <button type="button" onClick={() => { setEditing(null); setDraft(emptyEntry); }} disabled={busy}>Cancel edit</button>}
      </form>
      {entries.length > 0 && <>
        <p className="muted">Showing up to 100 recent entries. Select the notes you want to include before downloading.</p>
        <p className="muted">Draft a follow-up to review a note in chat. MARVIE receives it only if you send the draft.</p>
        <ul className="health-entries">{entries.map(({ id, category, occurred_on, note }) => <li key={id}>
          <label className="check"><input type="checkbox" checked={selected.includes(id)} onChange={event => {
            const include = event.target.checked;
            setSelected(previous => include ? [...previous, id] : previous.filter(value => value !== id));
          }} /> Include {category.toLowerCase()} entry for {occurred_on}</label>
          <p>{note}</p>
          <button type="button" disabled={busy} onClick={() => { setEditing(id); setDraft({ category, occurred_on, note }); }}>Edit</button>
          <button type="button" disabled={busy} onClick={() => remove(id)}>Delete</button>
          <button type="button" disabled={busy} onClick={() => onFollowUp(occurred_on + ' | ' + category + '\n' + note)}>Draft follow-up</button>
        </li>)}</ul>
        <details>
          <summary>What should I tell my doctor?</summary>
          <p>Choose the notes above that explain when the concern started, what has changed, and which medicines or allergies are relevant. Include any questions you want to ask.</p>
          <label>Questions for my visit<textarea maxLength={1500} value={visitQuestions} onChange={event => setVisitQuestions(event.target.value)} /></label>
          <button type="button" disabled={busy || !entries.some(entry => selected.includes(entry.id))} onClick={download}>Download visit summary</button>
        </details>
      </>}
    </>}
    <p role="status">{notice}</p>
  </details>;
}
