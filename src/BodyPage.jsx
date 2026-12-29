import { lazy, Suspense, useState } from 'react';
import './App.css';

const BodyPicker = lazy(() => import('./BodyPicker.jsx'));
const WHATSAPP_NUMBER = '2349031840301';

// Public 3D body picker for WhatsApp users. Nothing is saved here.
export default function BodyPage() {
  const [modelType, setModelType] = useState('');
  function send({ location, surface, duration, unit, intensity, notes }) {
    const message = `Where it hurts: ${location}${surface ? ' (' + surface.toLowerCase() + ')' : ''}. Duration: ${duration} ${unit}. Pain: ${intensity}/10.${notes ? ' Notes: ' + notes : ''}`;
    window.location.assign('https://wa.me/' + WHATSAPP_NUMBER + '?text=' + encodeURIComponent(message));
  }
  return <main style={{ maxWidth: 480, margin: '0 auto' }}>
    <Suspense fallback={<p>Loading body model…</p>}>
      <BodyPicker modelType={modelType} onModelChange={setModelType} onClose={() => window.location.assign('https://wa.me/' + WHATSAPP_NUMBER)} onAdd={send} addLabel="Send on WhatsApp" />
    </Suspense>
  </main>;
}
