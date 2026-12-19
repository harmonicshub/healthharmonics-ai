import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { api, auth, languages, preview } from './client.js';
import './App.css';

const BodyPicker = lazy(() => import('./BodyPicker.jsx'));
const defaults = { display_name: '', language: 'en', notifications: {} };
const logo = '/healthharmonics-logo.webp';
const previewSession = { user: { id: 'local-preview', email: 'preview@example.test' } };

function Brand() {
  return <div className="brand"><img src={logo} alt="HealthHarmonics AI" /></div>;
}

function SignIn({ onPreview }) {
  const [mode, setMode] = useState('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(false);
  async function signIn(event) {
    event.preventDefault();
    setNotice(''); setBusy(true);
    try {
      const credentials = { email: email.trim(), password };
      const { error, data } = mode === 'signup'
        ? await auth.auth.signUp({ ...credentials, options: { emailRedirectTo: location.origin } })
        : await auth.auth.signInWithPassword(credentials);
      if (error) throw error;
      if (mode === 'signup' && !data.session) setNotice('Check your email to confirm your account.');
    } catch (error) {
      setNotice(error.message);
    } finally { setBusy(false); }
  }
  async function google() {
    setNotice('');
    try {
      const { error } = await auth.auth.signInWithOAuth({ provider: 'google', options: { redirectTo: location.origin } });
      if (error) throw error;
    } catch (error) { setNotice(error.message); }
  }
  return <main className="auth-layout">
    <section className="auth-panel"><Brand /><h1>Say Hello To MARVIE</h1>
      <div className="mode-switch">
        <button type="button" aria-pressed={mode === 'signup'} onClick={() => setMode('signup')}>Create account</button>
        <button type="button" aria-pressed={mode === 'login'} onClick={() => setMode('login')}>Log in</button>
      </div>
      <form onSubmit={signIn}>
        <label>Email address<input type="email" autoComplete="email" value={email} required onChange={event => setEmail(event.target.value)} /></label>
        <label>Password<input type="password" autoComplete={mode === 'signup' ? 'new-password' : 'current-password'} minLength={8} value={password} required onChange={event => setPassword(event.target.value)} /></label>
        <button className="primary" disabled={!auth || busy}>{mode === 'signup' ? 'Create account' : 'Log in'}</button>
      </form>
      <button type="button" disabled={!auth || busy} onClick={google} className="google-button"><img src="/google-g.png" alt="" width="20" height="20" />Continue with Google</button>
      {preview && <button type="button" onClick={onPreview}>Open local UI preview</button>}
      {!auth && <p className="muted">Account sign-in is unavailable until the authentication service is connected.</p>}
      <p role="status">{notice}</p>
      <footer><Link to="/privacy">Privacy policy</Link><Link to="/terms">Terms</Link></footer>
    </section>
    <aside className="auth-art" aria-hidden="true"><img src={logo} alt="" /></aside>
  </main>;
}

function greeting(name) {
  const hour = new Date().getHours();
  const time = hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening';
  return name.trim() ? time + ', ' + name.trim().split(/\s+/)[0] : time;
}

function base64Key(value) {
  return Uint8Array.from(atob(value.replace(/-/g, '+').replace(/_/g, '/').padEnd(Math.ceil(value.length / 4) * 4, '=')), character => character.charCodeAt(0));
}

function Settings({ profile, session, onSave, install }) {
  const [draft, setDraft] = useState(profile);
  const [notice, setNotice] = useState('');
  const [link, setLink] = useState('');
  const [linkStatus, setLinkStatus] = useState('checking');
  const [busy, setBusy] = useState(false);
  const isPreview = session === previewSession;

  useEffect(() => {
    if (isPreview) return;
    let active = true;
    async function refreshStatus() {
      try {
        const { linked } = await api('whatsapp-link', { action: 'status' }, session);
        if (!active) return;
        setLinkStatus(linked ? 'linked' : 'unlinked');
        if (linked) setLink('');
      } catch {
        if (active) setLinkStatus(previous => previous === 'checking' ? 'unavailable' : previous);
      }
    }
    refreshStatus();
    window.addEventListener('focus', refreshStatus);
    const poll = link ? setInterval(refreshStatus, 3500) : undefined;
    return () => {
      active = false;
      window.removeEventListener('focus', refreshStatus);
      clearInterval(poll);
    };
  }, [isPreview, link, session]);

  async function save(event) {
    event.preventDefault(); setBusy(true); setNotice('');
    try {
      await onSave(draft);
      setNotice('Settings saved.');
    } catch { setNotice('Could not save settings. Please try again.'); }
    finally { setBusy(false); }
  }
  async function connect() {
    setNotice(''); setLink('');
    try {
      const data = await api('whatsapp-link', { action: 'create' }, session);
      if (data.linked) setLinkStatus('linked');
      else setLink(data.url);
    } catch (error) { setNotice(error.message); }
  }
  async function test(channel) {
    setNotice('');
    try {
      let subscription;
      if (channel === 'push') {
        if (!('Notification' in window) || !('serviceWorker' in navigator) || !import.meta.env.VITE_VAPID_PUBLIC_KEY) {
          throw new Error('Push notifications are unavailable on this browser or deployment.');
        }
        if (await Notification.requestPermission() !== 'granted') throw new Error('Notification permission was not granted.');
        const registration = await navigator.serviceWorker.ready;
        subscription = await registration.pushManager.getSubscription()
          || await registration.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: base64Key(import.meta.env.VITE_VAPID_PUBLIC_KEY) });
      }
      await api('notifications', { channel, subscription }, session);
      setNotice('Test notification accepted for delivery.');
    } catch (error) { setNotice(error.message); }
  }
  return <section className="settings">
    <h1>Edit profile</h1><p className="muted">{session.user.email}</p>
    <form onSubmit={save}>
      <label>Display name<input maxLength={60} value={draft.display_name} onChange={event => setDraft({ ...draft, display_name: event.target.value })} /></label>
      <label>Preferred language<select value={draft.language} onChange={event => setDraft({ ...draft, language: event.target.value })}>
        {Object.entries(languages).map(([code, label]) => <option key={code} value={code}>{label}</option>)}
      </select></label>
      <h2>Notifications</h2>
      {['push', 'email', 'sms'].map(channel => <div key={channel} className="setting-row">
        <label className="check"><input type="checkbox" checked={Boolean(draft.notifications[channel])} onChange={event => setDraft({
          ...draft, notifications: { ...draft.notifications, [channel]: event.target.checked }
        })} /> {channel === 'sms' ? 'SMS' : channel[0].toUpperCase() + channel.slice(1)} notifications</label>
        <button type="button" disabled={isPreview || !profile.notifications[channel]} onClick={() => test(channel)}>Send test</button>
      </div>)}
      <button className="primary" disabled={busy}>Save settings</button>
    </form>
    <div className="setting-row"><span>WhatsApp</span><span role="status">
      {isPreview ? 'Unavailable in local preview' : linkStatus === 'linked' ? 'Linked' :
        link ? 'Waiting for confirmation' : linkStatus === 'checking' ? 'Checking…' :
        linkStatus === 'unavailable' ? 'Status unavailable' : 'Not linked'}
    </span>{linkStatus !== 'linked' && <button disabled={isPreview || linkStatus === 'checking'} onClick={connect}>Link WhatsApp</button>}</div>
    {link && <a href={link} target="_blank" rel="noopener noreferrer">Open WhatsApp and send the one-time code</a>}
    <div className="setting-row"><span>Install on this device</span><button onClick={async () => setNotice(await install())}>Install web app</button></div>
    <p role="status">{notice}</p>
  </section>;
}

function Workspace({ session, onLogout, install }) {
  const isPreview = session === previewSession;
  const [profile, setProfile] = useState(defaults);
  const [chats, setChats] = useState([]);
  const [id, setId] = useState(null);
  const [messages, setMessages] = useState([]);
  const [draft, setDraft] = useState('');
  const [symptom, setSymptom] = useState(null);
  const [picker, setPicker] = useState(false);
  const [settings, setSettings] = useState(false);
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(false);
  const [ready, setReady] = useState(isPreview);
  const tail = useRef(null);
  const pending = useRef(false);
  useEffect(() => {
    if (isPreview) return;
    let active = true;
    Promise.all([
      auth.from('hh_profiles').select('display_name,language,notifications').maybeSingle(),
      auth.from('hh_chats').select('id,title,messages,updated_at').order('updated_at', { ascending: false }).limit(50)
    ]).then(([person, history]) => {
      if (!active) return;
      if (person.error || history.error) setNotice('Some account data could not be loaded. Please reload to retry.');
      if (person.data) setProfile(person.data);
      if (history.data) setChats(history.data);
      setReady(!person.error && !history.error);
    });
    return () => { active = false; };
  }, [isPreview]);
  useEffect(() => { tail.current?.scrollIntoView({ block: 'nearest' }); }, [messages, busy]);
  function openChat(chat) {
    setSettings(false); setPicker(false); setId(chat?.id ?? null);
    setMessages(chat?.messages ?? []); setDraft(''); setSymptom(null); setNotice('');
  }
  async function saveProfile(next) {
    if (!isPreview) {
      const { error } = await auth.from('hh_profiles').upsert({ user_id: session.user.id, ...next });
      if (error) throw error;
    }
    setProfile(next);
  }
  async function send(event) {
    event.preventDefault();
    if (pending.current || (!draft.trim() && !symptom)) return;
    pending.current = true; setBusy(true); setNotice('');
    const content = [
      draft.trim(),
      symptom && `Selected body region: ${symptom.location}${symptom.surface ? ' (' + symptom.surface.toLowerCase() + ')' : ''}. Duration: ${symptom.duration} ${symptom.unit}. Pain intensity: ${symptom.intensity}/10.${symptom.notes ? ' Notes: ' + symptom.notes : ''}`
    ].filter(Boolean).join('\n\n');
    const next = [...messages, { role: 'user', content }];
    setMessages(next);
    try {
      const reply = isPreview
        ? 'That sounds uncomfortable. Can you tell me when you first noticed it? (Local preview response.)'
        : (await api('chat', { language: profile.language, messages: next.slice(-11) }, session)).reply;
      const complete = [...next, { role: 'assistant', content: reply }];
      setMessages(complete); setDraft(''); setSymptom(null);
      const chat = { id: id || crypto.randomUUID(), title: complete[0].content.slice(0, 66), messages: complete.slice(-100), updated_at: new Date().toISOString() };
      if (!isPreview) {
        const { error } = await auth.from('hh_chats').upsert({ ...chat, user_id: session.user.id });
        if (error) { setNotice('Reply received, but this conversation could not be saved.'); return; }
      }
      setId(chat.id);
      setChats(previous => [chat, ...previous.filter(item => item.id !== chat.id)].slice(0, 50));
    } catch (error) {
      setMessages(messages); setNotice(error.message);
    } finally { pending.current = false; setBusy(false); }
  }
  async function removeChat() {
    if (!id || !window.confirm('Delete this conversation from your account?')) return;
    if (!isPreview) {
      const { error } = await auth.from('hh_chats').delete().eq('id', id);
      if (error) { setNotice('Could not delete this conversation.'); return; }
    }
    setChats(previous => previous.filter(item => item.id !== id)); openChat(null);
  }
  return <div className="app-shell">
    <header className="app-header"><Brand /><nav>
      <button disabled={busy || !ready} onClick={() => { setSettings(!settings); setPicker(false); }}>{settings ? 'Back to chat' : 'Profile and settings'}</button>
      <button disabled={busy} onClick={onLogout}>Log out</button>
    </nav></header>
    <div className="workspace">
      <aside className="history"><button className="primary" disabled={busy || !ready} onClick={() => openChat(null)}>New chat</button>
        <h2>Chat history</h2>{!chats.length && <p className="muted">No saved conversations yet.</p>}
        {chats.map(chat => <button key={chat.id} disabled={busy} aria-current={chat.id === id ? 'true' : undefined} onClick={() => openChat(chat)}>{chat.title}</button>)}
      </aside>
      {settings ? <Settings profile={profile} session={session} onSave={saveProfile} install={install} /> : <main className={picker ? 'chat-layout picker-open' : 'chat-layout'}>
        <section className="chat">
          <div className="section-header"><h1>{greeting(profile.display_name)}</h1>
            {id && <button disabled={busy} onClick={removeChat}>Delete chat</button>}</div>
          <p className="emergency">For an emergency in Nigeria, call <a href="tel:112">112</a>. Do not wait for a chat reply.</p>
          {isPreview && <p className="muted">Local preview. Replies are simulated and conversations are kept only while this page is open.</p>}
          <div className="messages" role="log" aria-live="polite">
            {!messages.length && <p className="message assistant">I’m MARVIE. What would you like to talk about today?</p>}
            {messages.map((message, i) => <p key={i} className={'message ' + message.role}>{message.content}</p>)}
            {busy && <p className="muted">MARVIE is replying…</p>}
            <div ref={tail} />
          </div>
          <p role="status">{notice}</p>
          <button className="symptom-trigger" disabled={busy || !ready} onClick={() => setPicker(!picker)}>{picker ? 'Close symptom details' : 'Mark a symptom'}</button>
          {symptom && <div className="setting-row"><span>{symptom.location} · {symptom.duration} {symptom.unit} · {symptom.intensity}/10</span><button disabled={busy} onClick={() => setSymptom(null)}>Remove</button></div>}
          <form className="composer" onSubmit={send}>
            <textarea aria-label="Message MARVIE" placeholder="Message MARVIE…" maxLength={2500} rows={2} value={draft} disabled={busy || !ready} onKeyDown={event => {
              if (event.key !== 'Enter' || event.shiftKey || event.nativeEvent.isComposing ||
                  !matchMedia('(pointer: fine)').matches) return;
              event.preventDefault();
              event.currentTarget.form.requestSubmit();
            }} onChange={event => setDraft(event.target.value)} />
            <button className="primary" disabled={busy || !ready || (!draft.trim() && !symptom)}>Send</button>
          </form>
          <p className="muted chat-note">General health information. Keep identifying details out of chat.</p>
        </section>
        {picker && <Suspense fallback={<p>Loading body model…</p>}><BodyPicker onClose={() => setPicker(false)} onAdd={value => { setSymptom(value); setPicker(false); }} /></Suspense>}
      </main>}
    </div>
  </div>;
}

export default function App() {
  const [session, setSession] = useState(null);
  const [loading, setLoading] = useState(Boolean(auth));
  const [splash, setSplash] = useState(() => !sessionStorage.getItem('hh_intro'));
  const installEvent = useRef(null);
  useEffect(() => {
    const intro = setTimeout(() => { sessionStorage.setItem('hh_intro', '1'); setSplash(false); },
      matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 2250);
    function capture(event) { event.preventDefault(); installEvent.current = event; }
    window.addEventListener('beforeinstallprompt', capture);
    let subscription;
    if (auth) {
      subscription = auth.auth.onAuthStateChange((_event, next) => {
        setSession(next); setLoading(false);
      }).data.subscription;
    }
    return () => {
      clearTimeout(intro); subscription?.unsubscribe();
      window.removeEventListener('beforeinstallprompt', capture);
    };
  }, []);
  async function install() {
    if (matchMedia('(display-mode: standalone)').matches) return 'The web app is already installed.';
    const event = installEvent.current;
    if (!event) return 'Use your browser menu to install this site or add it to your Home Screen.';
    installEvent.current = null;
    await event.prompt();
    return (await event.userChoice).outcome === 'accepted' ? 'Installation accepted.' : 'Installation dismissed.';
  }
  async function logout() {
    if (session === previewSession) setSession(null);
    else await auth.auth.signOut();
  }
  if (splash || loading) return <main className="splash" aria-label="Loading HealthHarmonics AI"><img src={logo} alt="HealthHarmonics AI" /></main>;
  return session
    ? <Workspace key={session.user.id} session={session} onLogout={logout} install={install} />
    : <SignIn onPreview={() => setSession(previewSession)} />;
}
