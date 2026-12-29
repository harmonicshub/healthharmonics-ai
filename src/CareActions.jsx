import { useState } from 'react';

function NearbyCareLink({ emergency = false }) {
  const [town, setTown] = useState('');
  const search = emergency ? 'hospital emergency department' : 'hospital or urgent care clinic';
  const maps = query => 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(query);

  function searchTown(event) {
    event.preventDefault();
    if (town.trim()) window.open(maps(search + ' in ' + town.trim()), '_blank', 'noopener,noreferrer');
  }

  return <div className="care-discovery">
    <a href={maps(search + ' near me')} target="_blank" rel="noopener noreferrer">Find nearby {emergency ? 'emergency care' : 'hospitals or clinics'}</a>
    <details>
      <summary>Search by town or area</summary>
      <form className="care-search-form" onSubmit={searchTown}>
        <label>Town or area<input value={town} maxLength={90} required onChange={event => setTown(event.target.value)} /></label>
        <button type="submit" disabled={!town.trim()}>Open Maps</button>
      </form>
      <p>Your search goes to Google Maps. Call the facility to confirm current hours and availability.</p>
    </details>
  </div>;
}

function ContactHelp() {
  const message = encodeURIComponent('I need help getting medical care. Please call me as soon as you can.');
  return <details>
    <summary>Ask a trusted contact for help</summary>
    <p>Open WhatsApp to choose a contact and review the message before sending. The draft contains no symptoms or location.</p>
    <a href={'https://wa.me/?text=' + message} target="_blank" rel="noopener noreferrer">Open a WhatsApp draft</a>
  </details>;
}

export default function CareActions({ urgency }) {
  if (urgency !== 'urgent' && urgency !== 'emergency') {
    return <aside className="emergency">
      <p>For an emergency in Nigeria, <a href="tel:112">call 112</a>. Do not wait for a chat reply.</p>
      <NearbyCareLink />
      <p>Call the facility to confirm availability.</p>
      <ContactHelp />
    </aside>;
  }
  const emergency = urgency === 'emergency';
  return <aside className="emergency care-alert" role="alert">
    <h2>{emergency ? 'Seek emergency care now' : 'Seek urgent medical care'}</h2>
    <p>{emergency
      ? 'If you are in Nigeria, call 112 now. If you are elsewhere, call your local emergency number.'
      : 'Contact a healthcare professional promptly. If the situation becomes life-threatening, call your local emergency number.'}</p>
    <div className="care-links">
      {emergency && <a className="care-call" href="tel:112">Call 112 in Nigeria</a>}
      <NearbyCareLink emergency={emergency} />
    </div>
    <p>Call the facility to confirm availability.</p>
    <ContactHelp />
  </aside>;
}
