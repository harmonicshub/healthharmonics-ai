import { useEffect, useRef, useState } from 'react';

const icons = {
  voice: <path d="M9 6a3 3 0 0 1 6 0v6a3 3 0 0 1-6 0zm-3 6a6 6 0 0 0 12 0m-6 6v3m-3 0h6" />,
  video: <path d="M3 6h12v12H3zm12 4 6-4v12l-6-4" />,
  stop: <path d="M7 7h10v10H7z" />,
  send: <path d="M3 11 21 3l-8 18-2-8zm8 2 6-6" />
};

export function ComposerIcon({ name }) {
  return <svg aria-hidden="true" width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">{icons[name]}</svg>;
}

export default function NoteRecorder({ disabled, onTranscribe }) {
  const [mode, setMode] = useState('voice');
  const [phase, setPhase] = useState('idle');
  const [note, setNote] = useState(null);
  const [notice, setNotice] = useState('');
  const active = useRef(null);
  const alive = useRef(false);
  const video = useRef(null);
  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
      const capture = active.current;
      active.current = null;
      if (capture) {
        clearTimeout(capture.timer);
        capture.stream?.getTracks().forEach(track => track.stop());
      }
    };
  }, []);
  useEffect(() => {
    if (video.current && active.current?.stream) video.current.srcObject = active.current.stream;
  }, [phase]);
  useEffect(() => () => { if (note) URL.revokeObjectURL(note.url); }, [note]);

  async function record() {
    if (active.current?.stop) { active.current.stop(); return; }
    if (active.current || disabled || note) return;
    if (!navigator.mediaDevices?.getUserMedia || !window.MediaRecorder) {
      setNotice('Recording is unavailable in this browser.');
      return;
    }
    const capture = {};
    active.current = capture;
    setNotice('');
    setPhase('opening');
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true, video: mode === 'video' });
      if (active.current !== capture) { stream.getTracks().forEach(track => track.stop()); return; }
      capture.stream = stream;
      const audio = new MediaRecorder(new MediaStream(stream.getAudioTracks()), { audioBitsPerSecond: 48000 });
      const picture = mode === 'video' ? new MediaRecorder(stream, { videoBitsPerSecond: 350000 }) : null;
      const collect = recorder => new Promise((resolve, reject) => {
        const chunks = [];
        recorder.ondataavailable = event => { if (event.data.size) chunks.push(event.data); };
        recorder.onstop = () => resolve(new Blob(chunks, { type: recorder.mimeType.split(';')[0] }));
        recorder.onerror = reject;
      });
      const result = Promise.all([collect(audio), picture ? collect(picture) : null]);
      capture.stop = () => {
        if (audio.state === 'recording') audio.stop();
        if (picture?.state === 'recording') picture.stop();
        setPhase('finishing');
      };
      audio.start();
      picture?.start();
      setPhase('recording');
      capture.timer = setTimeout(capture.stop, 30_000);
      const [sound, clip] = await result;
      if (active.current === capture) {
        if (!sound.size || (clip && !clip.size)) throw new Error('Empty recording');
        setNote({ sound, url: URL.createObjectURL(clip || sound), video: Boolean(clip) });
      }
    } catch {
      if (active.current === capture) setNotice('Could not record. Check microphone or camera permissions and try again.');
    } finally {
      clearTimeout(capture.timer);
      capture.stream?.getTracks().forEach(track => track.stop());
      if (active.current === capture) { active.current = null; setPhase('idle'); }
    }
  }

  async function useRecording() {
    setPhase('processing');
    setNotice('');
    try {
      await onTranscribe(note.sound, () => alive.current);
      if (alive.current) { setNote(null); setNotice('Transcript added. Review symptom names, numbers and timing before sending.'); }
    } catch (error) {
      if (alive.current) setNotice(error.message);
    } finally {
      if (alive.current) setPhase('idle');
    }
  }

  const recording = phase === 'recording';
  return <div className="note-recorder">
    <div className="note-buttons">
      <button className="composer-icon note-mode" type="button" title={'Switch to ' + (mode === 'voice' ? 'video' : 'voice') + ' note'}
        aria-label={'Switch to ' + (mode === 'voice' ? 'video' : 'voice') + ' note'} disabled={disabled || phase !== 'idle' || Boolean(note)}
        onClick={() => { setMode(mode === 'voice' ? 'video' : 'voice'); setNotice(''); }}>
        <ComposerIcon name={mode === 'voice' ? 'video' : 'voice'} />
      </button>
      <button className="composer-icon note-record" type="button" aria-label={recording ? 'Stop recording' : 'Record ' + mode + ' note'}
        title={recording ? 'Stop recording' : 'Record ' + mode + ' note'} disabled={!recording && (disabled || phase !== 'idle' || Boolean(note))} onClick={record}>
        <ComposerIcon name={recording ? 'stop' : mode} />
      </button>
    </div>
    {(recording || note || notice || phase !== 'idle') && <div className="note-preview">
      {recording && mode === 'video' && <video ref={video} autoPlay muted playsInline aria-label="Camera preview" />}
      {recording && <p role="status">Recording · 30 seconds maximum</p>}
      {note && <>
        {note.video ? <video src={note.url} controls playsInline /> : <audio src={note.url} controls />}
        <p>Transcribing sends only the audio to Spitch. {note.video && 'MARVIE uses the transcript; the video stays on this device.'}</p>
        <button type="button" disabled={disabled || phase !== 'idle'} onClick={useRecording}>{phase === 'processing' ? 'Transcribing…' : 'Add transcript'}</button>
        <button type="button" disabled={phase !== 'idle'} onClick={() => { setNote(null); setNotice(''); }}>Discard</button>
      </>}
      {notice && <p role="status">{notice}</p>}
    </div>}
  </div>;
}
