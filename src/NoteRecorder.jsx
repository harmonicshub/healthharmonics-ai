import { useEffect, useRef, useState } from 'react';

const icons = {
  voice: <path d="M9 6a3 3 0 0 1 6 0v6a3 3 0 0 1-6 0zm-3 6a6 6 0 0 0 12 0m-6 6v3m-3 0h6" />,
  video: <path d="M3 6h12v12H3zm12 4 6-4v12l-6-4" />,
  stop: <path d="M7 7h10v10H7z" />,
  attach: <path d="M9 15l7-7a3 3 0 0 0-4-4l-8 8a5 5 0 0 0 7 7l8-8m-2-4-8 8a1.4 1.4 0 0 1-2-2l7-7" />,
  send: <path d="M3 11 21 3l-8 18-2-8zm8 2 6-6" />
};

export function ComposerIcon({ name }) {
  return <svg aria-hidden="true" width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">{icons[name]}</svg>;
}

function RecordingMeter({ stream, runningSince, elapsed, waveform }) {
  const canvas = useRef(null);
  const [now, setNow] = useState(() => performance.now());
  useEffect(() => {
    if (runningSince === null) return;
    const timer = window.setInterval(() => setNow(performance.now()), 200);
    return () => clearInterval(timer);
  }, [runningSince]);

  useEffect(() => {
    if (!waveform || runningSince === null || !stream || !canvas.current || !window.AudioContext) return;
    const drawing = canvas.current.getContext('2d');
    if (!drawing) return;
    const context = new AudioContext();
    const analyser = context.createAnalyser();
    const source = context.createMediaStreamSource(stream);
    analyser.fftSize = 512;
    source.connect(analyser);
    context.resume().catch(() => {});
    const samples = new Uint8Array(analyser.fftSize);
    let frame;
    const paint = () => {
      const { width, height } = drawing.canvas;
      analyser.getByteTimeDomainData(samples);
      drawing.clearRect(0, 0, width, height);
      drawing.strokeStyle = '#008879';
      drawing.lineWidth = 2;
      drawing.beginPath();
      samples.forEach((value, index) => {
        const x = index * width / (samples.length - 1);
        const y = height * (.5 + (value - 128) / 256);
        if (index === 0) drawing.moveTo(x, y);
        else drawing.lineTo(x, y);
      });
      drawing.stroke();
      frame = requestAnimationFrame(paint);
    };
    paint();
    return () => {
      cancelAnimationFrame(frame);
      source.disconnect();
      context.close().catch(() => {});
    };
  }, [stream, runningSince, waveform]);

  const seconds = Math.floor((elapsed + (runningSince === null ? 0 : Math.max(0, now - runningSince))) / 1000);
  const label = String(Math.floor(seconds / 60)).padStart(2, '0') + ':' + String(seconds % 60).padStart(2, '0');
  return <div className="recording-meter">
    <span role="timer" aria-label="Recording elapsed time">{label}</span>
    {waveform && runningSince !== null && <canvas ref={canvas} width="320" height="34" aria-hidden="true" />}
  </div>;
}

export default function NoteRecorder({ disabled, onSend, onActive }) {
  const [mode, setMode] = useState('voice');
  const [phase, setPhase] = useState('idle');
  const [failedNote, setFailedNote] = useState(null);
  const [notice, setNotice] = useState('');
  const [meterStream, setMeterStream] = useState(null);
  const [clock, setClock] = useState({ elapsed: 0, runningSince: null });
  const active = useRef(null);
  const alive = useRef(false);
  const video = useRef(null);
  const sendLatest = useRef(onSend);
  useEffect(() => { sendLatest.current = onSend; }, [onSend]);
  useEffect(() => {
    onActive(phase !== 'idle');
  }, [phase, onActive]);
  useEffect(() => {
    alive.current = true;
    function pause() { active.current?.pause?.(); }
    function visibility() { if (document.hidden) pause(); }
    window.addEventListener('blur', pause);
    window.addEventListener('pagehide', pause);
    document.addEventListener('visibilitychange', visibility);
    return () => {
      alive.current = false;
      const capture = active.current;
      active.current = null;
      capture?.stream?.getTracks().forEach(track => track.stop());
      window.removeEventListener('blur', pause);
      window.removeEventListener('pagehide', pause);
      document.removeEventListener('visibilitychange', visibility);
      onActive(false);
    };
  }, [onActive]);
  useEffect(() => {
    if (video.current && active.current?.stream) video.current.srcObject = active.current.stream;
  }, [phase]);

  function remove() {
    const capture = active.current;
    active.current = null;
    capture?.stream?.getTracks().forEach(track => track.stop());
    setFailedNote(null);
    setNotice('');
    setPhase('idle');
  }

  async function send(sound) {
    setPhase('processing');
    setNotice('');
    try {
      await sendLatest.current(sound, () => alive.current);
      if (alive.current) setFailedNote(null);
    } catch (error) {
      if (alive.current) { setFailedNote(sound); setNotice(error.message); }
    } finally {
      if (alive.current) setPhase('idle');
    }
  }

  async function record() {
    if (active.current?.stop) { active.current.stop(); return; }
    if (active.current || disabled || failedNote) return;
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
      setMeterStream(stream);
      const mimeType = ['audio/ogg;codecs=opus', 'audio/webm;codecs=opus', 'audio/mp4'].find(type => MediaRecorder.isTypeSupported(type));
      const audio = new MediaRecorder(new MediaStream(stream.getAudioTracks()), { audioBitsPerSecond: 48000, ...(mimeType && { mimeType }) });
      const picture = mode === 'video' ? new MediaRecorder(stream, { videoBitsPerSecond: 350000 }) : null;
      const collect = recorder => new Promise((resolve, reject) => {
        const chunks = [];
        recorder.ondataavailable = event => { if (event.data.size) chunks.push(event.data); };
        recorder.onstop = () => resolve(new Blob(chunks, { type: (chunks[0]?.type || recorder.mimeType).split(';')[0].toLowerCase() }));
        recorder.onerror = reject;
      });
      const result = Promise.all([collect(audio), picture ? collect(picture) : null]);
      const recorders = picture ? [audio, picture] : [audio];
      capture.stop = () => {
        setPhase('finishing');
        recorders.forEach(recorder => { if (recorder.state !== 'inactive') recorder.stop(); });
        stream.getTracks().forEach(track => track.stop());
      };
      capture.pause = () => {
        if (audio.state !== 'recording') return;
        recorders.forEach(recorder => recorder.pause());
        const now = performance.now();
        setClock(previous => ({ elapsed: previous.elapsed + Math.max(0, now - (previous.runningSince ?? now)), runningSince: null }));
        setPhase('paused');
      };
      capture.resume = () => {
        if (audio.state !== 'paused' || document.hidden) return;
        recorders.forEach(recorder => recorder.resume());
        const now = performance.now();
        setClock(previous => ({ ...previous, runningSince: now }));
        setPhase('recording');
      };
      recorders.forEach(recorder => recorder.start());
      setClock({ elapsed: 0, runningSince: performance.now() });
      setPhase('recording');
      if (document.hidden) capture.pause();
      const [sound] = await result;
      if (active.current !== capture) return;
      if (!sound.size) throw new Error('Empty recording');
      active.current = null;
      await send(sound);
    } catch {
      if (active.current === capture) {
        setNotice('Could not record. Check microphone or camera permissions and try again.');
        setPhase('idle');
      }
    } finally {
      capture.stream?.getTracks().forEach(track => track.stop());
      if (active.current === capture) active.current = null;
    }
  }

  const recording = phase === 'recording';
  const paused = phase === 'paused';
  return <div className="note-recorder">
    <div className="note-buttons">
      <button className="composer-icon note-mode" type="button"
        aria-label={'Switch to ' + (mode === 'voice' ? 'video' : 'voice') + ' note'} disabled={disabled || phase !== 'idle' || Boolean(failedNote)}
        onClick={() => { setMode(mode === 'voice' ? 'video' : 'voice'); setNotice(''); }}>
        <ComposerIcon name={mode === 'voice' ? 'video' : 'voice'} />
      </button>
      <button className="composer-icon note-record" type="button" aria-label={recording || paused ? 'Finish and send recording' : 'Record ' + mode + ' note'}
        title={recording || paused ? 'Finish and send' : 'Record ' + mode + ' note'} disabled={!recording && !paused && (disabled || phase !== 'idle' || Boolean(failedNote))} onClick={record}>
        <ComposerIcon name={recording || paused ? 'stop' : mode} />
      </button>
    </div>
    {(recording || paused || notice || phase !== 'idle') && <div className="note-preview">
      {(recording || paused) && <RecordingMeter stream={meterStream} elapsed={clock.elapsed}
        runningSince={clock.runningSince} waveform={mode === 'voice'} />}
      {recording && mode === 'video' && <video ref={video} autoPlay muted playsInline aria-label="Camera preview" />}
      {recording && <p role="status">Recording. Finishing sends the transcript automatically. Audio is processed by Spitch.{mode === 'video' && ' Video images stay on this device.'}</p>}
      {paused && <p role="status">Recording paused</p>}
      {paused && <button type="button" onClick={() => active.current?.resume()}>Continue recording</button>}
      {paused && <button type="button" onClick={() => { remove(); record(); }}>Restart recording</button>}
      {(recording || paused || phase === 'opening') && <button type="button" onClick={remove}>Delete recording</button>}
      {phase === 'processing' && <p role="status">Sending note…</p>}
      {notice && <p role="status">{notice}</p>}
      {failedNote && <>
        <button type="button" disabled={disabled || phase !== 'idle'} onClick={() => send(failedNote)}>Retry sending</button>
        <button type="button" disabled={phase !== 'idle'} onClick={remove}>Delete recording</button>
      </>}
    </div>}
  </div>;
}
