import { useEffect, useRef, useState } from 'react';
import { languages } from './client.js';

const locales = { en: 'en-NG', pcm: 'pcm-NG', ig: 'ig-NG', yo: 'yo-NG', ha: 'ha-NG' };

function readReply(reply, onError) {
  const locale = locales[reply.language];
  const speech = window.speechSynthesis;
  const voices = speech?.getVoices().filter(voice => voice.localService) ?? [];
  const voice = voices.find(voice => voice.lang.toLowerCase() === locale?.toLowerCase()) ??
    voices.find(voice => voice.lang.toLowerCase().split('-')[0] === locale?.split('-')[0]);
  if (!voice) {
    onError(locale ? 'A voice for this language is unavailable on this device.' : 'The language of this saved reply is unknown.');
    return;
  }
  const utterance = new SpeechSynthesisUtterance(reply.content);
  utterance.voice = voice;
  utterance.lang = voice.lang;
  utterance.onerror = event => {
    if (event.error !== 'canceled' && event.error !== 'interrupted') onError('This reply could not be read aloud.');
  };
  speech.cancel();
  speech.speak(utterance);
}

export default function VoiceControls({ language, onLanguage, onTranscript, reply, disabled }) {
  const Recognition = window.SpeechRecognition || window.webkitSpeechRecognition;
  const recognition = useRef(null);
  const lastReply = useRef(reply);
  const [listening, setListening] = useState(false);
  const [readAloud, setReadAloud] = useState(false);
  const [notice, setNotice] = useState('');

  useEffect(() => () => {
    const active = recognition.current;
    recognition.current = null;
    active?.abort();
    window.speechSynthesis?.cancel();
  }, []);

  useEffect(() => {
    if (reply && lastReply.current !== reply && readAloud) readReply(reply, setNotice);
    lastReply.current = reply;
  }, [reply, readAloud]);

  function dictate() {
    if (recognition.current) {
      recognition.current.stop();
      return;
    }
    window.speechSynthesis?.cancel();
    setNotice('');
    const recording = new Recognition();
    recording.lang = locales[language];
    recording.onresult = event => {
      if (recognition.current !== recording) return;
      const transcript = Array.from(event.results, result => result[0].transcript).join(' ').trim();
      if (transcript) {
        onTranscript(transcript);
        setNotice('Review the transcript before sending, especially symptom names, numbers and timing.');
      }
    };
    recording.onerror = () => {
      if (recognition.current === recording) setNotice('Could not recognize speech. Check microphone access, try again, or type your message.');
    };
    recording.onend = () => {
      if (recognition.current !== recording) return;
      recognition.current = null;
      setListening(false);
    };
    try {
      recognition.current = recording;
      recording.start();
      setListening(true);
    } catch {
      recognition.current = null;
      setNotice('The microphone could not start.');
    }
  }

  return <div className="voice-controls">
    <label>Conversation language<select value={language} disabled={disabled || listening} onChange={event => onLanguage(event.target.value)}>
      {Object.entries(languages).map(([code, name]) => <option key={code} value={code}>{name}</option>)}
    </select></label>
    <div className="voice-actions">
      <button type="button" onClick={dictate} disabled={!Recognition || disabled}>{listening ? 'Finish dictating' : 'Dictate message'}</button>
      {reply && window.speechSynthesis && <button type="button" disabled={listening || disabled} onClick={() => { setNotice(''); readReply(reply, setNotice); }}>Play latest reply</button>}
      {window.speechSynthesis && <>
        <button type="button" onClick={() => window.speechSynthesis.cancel()}>Stop audio</button>
        <label className="check"><input type="checkbox" checked={readAloud} onChange={event => setReadAloud(event.target.checked)} /> Read new replies aloud</label>
      </>}
    </div>
    <p className="muted">{Recognition ? 'Your browser may send microphone audio to its speech service. Speech support varies by language and device.' : 'Dictation is unavailable in this browser. You can still type in your preferred language.'}</p>
    <p role="status">{notice}</p>
  </div>;
}
