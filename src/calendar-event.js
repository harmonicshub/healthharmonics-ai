export const careEvents = {
  medication: 'Personal reminder',
  checkIn: 'Wellbeing check-in',
  appointment: 'Appointment',
  followUp: 'Follow-up reminder'
};

export function calendarEvent({ kind, start, daily, alert }, { uid, now = new Date() }) {
  if (!Object.hasOwn(careEvents, kind) || !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(start)) {
    throw new Error('Choose a valid date and time.');
  }
  const localDate = new Date(start);
  if (!Number.isFinite(localDate.getTime()) || localDate <= now) throw new Error('Choose a future date and time.');
  const timestamp = value => value.toISOString().replace(/[-:]|\.\d{3}/g, '');
  const repeats = daily && kind !== 'appointment';
  // Floating time keeps recurring reminders at the same local clock time after import.
  const startsAt = repeats ? start.replace(/[-:]/g, '') + '00' : timestamp(localDate);
  const lines = [
    'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//HealthHarmonics AI//MARVIE//EN',
    'BEGIN:VEVENT', 'UID:' + uid + '@harmonicshub.com.ng', 'DTSTAMP:' + timestamp(now),
    'DTSTART:' + startsAt, 'DURATION:PT15M', 'SUMMARY:' + careEvents[kind],
    'CLASS:PRIVATE'
  ];
  if (repeats) lines.push('RRULE:FREQ=DAILY');
  if (alert) lines.push('BEGIN:VALARM', 'TRIGGER:-PT5M', 'ACTION:DISPLAY', 'DESCRIPTION:Calendar reminder', 'END:VALARM');
  return [...lines, 'END:VEVENT', 'END:VCALENDAR', ''].join('\r\n');
}
