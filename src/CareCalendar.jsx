import { useState } from 'react';
import { calendarEvent, careEvents } from './calendar-event.js';

const eventLabels = {
  medication: 'Medication reminder', checkIn: 'Wellbeing check-in',
  appointment: 'Appointment', followUp: 'Follow-up'
};

export default function CareCalendar() {
  const [kind, setKind] = useState('medication');
  const [start, setStart] = useState('');
  const [daily, setDaily] = useState(false);
  const [alert, setAlert] = useState(true);
  const [notice, setNotice] = useState('');

  function download(event) {
    event.preventDefault();
    try {
      const data = calendarEvent({ kind, start, daily, alert }, { uid: crypto.randomUUID() });
      const url = URL.createObjectURL(new Blob([data], { type: 'text/calendar;charset=utf-8' }));
      const link = document.createElement('a');
      link.href = url;
      link.download = 'marvie-calendar.ics';
      link.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      setNotice('Open the downloaded file in your calendar app and check its reminder settings.');
    } catch (error) {
      setNotice(error.message);
    }
  }

  return <details className="account-details">
    <summary>Reminders and appointments</summary>
    <p className="muted">Choose a time on this device, then import the file into your calendar. The calendar title is generic, and the file contains no medical notes or contact details. Edit or remove reminders in the calendar app after importing.</p>
    <form onSubmit={download}>
      <div className="fields">
        <label>Type<select value={kind} onChange={event => setKind(event.target.value)}>
          {Object.entries(careEvents).map(([key]) => <option key={key} value={key}>{eventLabels[key]}</option>)}
        </select></label>
        <label>Date and time<input type="datetime-local" step="60" required value={start} onChange={event => setStart(event.target.value)} /></label>
      </div>
      {kind !== 'appointment' && <label className="check"><input type="checkbox" checked={daily} onChange={event => setDaily(event.target.checked)} /> Repeat daily</label>}
      <label className="check"><input type="checkbox" checked={alert} onChange={event => setAlert(event.target.checked)} /> Request an alert 5 minutes before</label>
      <button type="submit">Download calendar reminder</button>
    </form>
    <p role="status">{notice}</p>
  </details>;
}
