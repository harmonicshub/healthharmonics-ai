import { lazy, Suspense, useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { Link } from 'react-router-dom';
import { api, auth, languages, preview } from './client.js';
import { installMethod, installWebApp, subscribeToInstall } from './install.js';
import PrivacySettings from './PrivacySettings.jsx';
import AccountDetails from './AccountDetails.jsx';
import CareCalendar from './CareCalendar.jsx';
import HealthTimeline from './HealthTimeline.jsx';
import CareActions from './CareActions.jsx';
import NoteRecorder, { ComposerIcon } from './NoteRecorder.jsx';
import { avatarChoices, isProfilePhoto, prepareProfilePhoto } from './profile-avatar.js';
import './App.css';
import MarvieHome from './MarvieHome.jsx';
import { useLocation, useNavigate } from 'react-router-dom';
import ChatList from './ChatList.jsx';
import { prepareMedia, toWav } from './media.js';

const BodyPicker = lazy(() => import('./BodyPicker.jsx'));
const defaults = { display_name: '', language: 'en', notifications: {} };
const logo = '/healthharmonics-logo.webp';
const previewSession = { user: { id: 'local-preview', email: 'preview@example.test' } };

function Brand({ compact = false }) {
  return <Link to="/marvie" className="brand" aria-label="MARVIE homepage"><img src={compact ? "/healthharmonics-header-logo.webp" : logo} alt="HealthHarmonics AI" /></Link>;
}

function Avatar({ name, image, choice, assistant = false }) {
  const [failedImage, setFailedImage] = useState(null);
  const preset = Object.hasOwn(avatarChoices, choice) ? avatarChoices[choice] : null;
  let picture = null;
  if (assistant) picture = '/icon-192.png';
  else if (isProfilePhoto(choice) && choice !== failedImage) picture = choice;
  else if (!choice && typeof image === 'string' && image.startsWith('https://') && image !== failedImage) picture = image;
  const initials = name?.trim().split(/\s+/).slice(0, 2).map(part => Array.from(part)[0]).join('').toUpperCase() || 'U';
  return <span className={assistant ? 'avatar marvie-avatar' : 'avatar'} aria-hidden="true"
    style={preset ? { backgroundColor: preset.color } : undefined}>
    {picture ? <img src={picture} alt="" referrerPolicy="no-referrer" onError={() => setFailedImage(picture)} /> : preset?.symbol || initials}
  </span>;
}

function MediaPreview({ media }) {
  const { kind, name, thumb, url } = media;
  if (thumb) return <img className="chat-media" src={url || thumb} alt={name} />;
  const label = kind === 'pdf' ? 'PDF' : 'Text';
  return url ? <a className="chat-file" href={url} target="_blank" rel="noopener noreferrer"><strong>{label}</strong> {name}</a>
    : <span className="chat-file"><strong>{label}</strong> {name}</span>;
}

function ChatMessage({ role, content, name, picture, choice, media }) {
  const assistant = role === 'assistant';
  const text = media ? content.replace('Attachment: ' + media.name, '').trim() : content;
  return <div className={'message-row ' + (assistant ? 'assistant-row' : 'user-row')}>
    <Avatar name={name} image={picture} choice={choice} assistant={assistant} />
    <p className={'message ' + (assistant ? 'assistant' : 'user')}><span className="sr-only">{assistant ? 'MARVIE: ' : 'You: '}</span>{media && <MediaPreview media={media} />}{text}</p>
  </div>;
}

function AvatarSettings({ name, image, choice, onSave }) {
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState('');
  async function save(next) {
    setBusy(true); setNotice('');
    try {
      await onSave(await next());
      setNotice('Profile picture saved.');
    } catch (error) {
      setNotice(error.message || 'Could not save your profile picture.');
    } finally { setBusy(false); }
  }
  return <section className="avatar-settings" aria-labelledby="avatar-heading">
    <h2 id="avatar-heading">Profile picture</h2>
    <Avatar name={name} image={image} choice={choice} />
    <div className="avatar-choices" aria-label="Choose an avatar">
      {Object.entries(avatarChoices).map(([id, item]) => <button key={id} type="button" disabled={busy}
        title={item.label} aria-label={item.label} aria-pressed={choice === id} onClick={() => save(() => id)}>
        <Avatar name={name} choice={id} />
      </button>)}
    </div>
    <label>Upload a photo<input type="file" accept="image/jpeg,image/png,image/webp" disabled={busy} onChange={event => {
      const file = event.currentTarget.files?.[0];
      event.currentTarget.value = '';
      if (file) save(() => prepareProfilePhoto(file));
    }} /></label>
    <div className="avatar-choices">
      <button type="button" disabled={busy} onClick={() => save(() => 'initials')}>Use initials</button>
      {image && <button type="button" disabled={busy} onClick={() => save(() => null)}>Use Google photo</button>}
    </div>
    <p role="status">{notice}</p>
  </section>;
}

const abaPilotSignupKey = 'hh_aba_pilot_signup_started';

function SignIn({ onPreview }) {
  const abaPilot = new URLSearchParams(location.search).get('pilot') === 'aba';
  const [mode, setMode] = useState(() => new URLSearchParams(location.search).get('mode') === 'signup' ? 'signup' : 'login');
  const [language, setLanguage] = useState('en');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [notice, setNotice] = useState(() => new URLSearchParams(location.search).has('reset')
    ? 'That reset link has expired or was already used. Enter your email and choose Forgot password to get a new one.' : '');
  const [busy, setBusy] = useState(false);
  async function forgotPassword() {
    if (!email.trim()) { setNotice('Enter your email address above, then choose Forgot password.'); return; }
    setNotice(''); setBusy(true);
    const { error } = await auth.auth.resetPasswordForEmail(email.trim(), { redirectTo: location.origin + '/?reset=1' });
    setNotice(error ? error.message : 'If an account exists for that email, a password reset link is on its way.');
    setBusy(false);
  }
  async function signIn(event) {
    event.preventDefault();
    setNotice(''); setBusy(true);
    try {
      const credentials = { email: email.trim(), password };
      const { error, data } = mode === 'signup'
        ? await auth.auth.signUp({ ...credentials, options: { emailRedirectTo: location.origin, data: { preferred_language: language, ...(abaPilot && { hh_pilot: 'aba' }) } } })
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
      if (mode === 'signup') sessionStorage.setItem('hh_google_signup_language', language);
      else sessionStorage.removeItem('hh_google_signup_language');
      if (abaPilot && mode === 'signup') sessionStorage.setItem(abaPilotSignupKey, String(Date.now()));
      else sessionStorage.removeItem(abaPilotSignupKey);
      if (new URLSearchParams(location.search).get('body') === '1') sessionStorage.setItem('hh_open_body', '1');
      const { error } = await auth.auth.signInWithOAuth({ provider: 'google', options: { redirectTo: location.origin } });
      if (error) throw error;
    } catch (error) {
      sessionStorage.removeItem('hh_google_signup_language');
      sessionStorage.removeItem(abaPilotSignupKey);
      setNotice(error.message);
    }
  }
  return <main className="auth-layout">
    <div className="auth-form-side">
      <section className="auth-panel"><Brand /><h1>Say Hello To MARVIE</h1>
        <p className="muted">Ask a health question in your preferred language and get help deciding what to do next.</p>
        {abaPilot && <p className="muted">Aba pilot registration</p>}
        <div className="mode-switch">
          <button type="button" aria-pressed={mode === 'signup'} onClick={() => setMode('signup')}>Create account</button>
          <button type="button" aria-pressed={mode === 'login'} onClick={() => setMode('login')}>Log in</button>
        </div>
        <form onSubmit={signIn}>
          <label>Email address<input type="email" autoComplete="email" value={email} required onChange={event => setEmail(event.target.value)} /></label>
          <label>Password<input type="password" autoComplete={mode === 'signup' ? 'new-password' : 'current-password'} minLength={8} value={password} required onChange={event => setPassword(event.target.value)} /></label>
          {mode === 'signup' && <label>Preferred language<select value={language} onChange={event => setLanguage(event.target.value)}>
            {Object.entries(languages).map(([code, label]) => <option key={code} value={code}>{label}</option>)}
          </select></label>}
          <button className="primary" disabled={!auth || busy}>{mode === 'signup' ? 'Create account' : 'Log in'}</button>
          {mode === 'login' && <button type="button" disabled={!auth || busy} onClick={forgotPassword}>Forgot password?</button>}
        </form>
        <button type="button" disabled={!auth || busy} onClick={google} className="google-button"><img src="/google-g.png" alt="" width="20" height="20" />Continue with Google</button>
        {preview && <button type="button" onClick={onPreview}>Open local UI preview</button>}
        {!auth && <p className="muted">Account sign-in is unavailable until the authentication service is connected.</p>}
        <p role="status">{notice}</p>
        <footer><Link to="/privacy">Privacy policy</Link><Link to="/terms">Terms</Link><a href="/marvie#care">Find care</a></footer>
      </section>
    </div>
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

function Settings({ profile, session, onSave, onClearHistory, onFollowUp, avatarName, picture, avatarChoice, onSaveAvatar, accountDetails, onSaveAccountDetails }) {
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
    <AvatarSettings name={avatarName} image={picture} choice={avatarChoice} onSave={onSaveAvatar} />
    <div className="profile-fields">
      <label>Display name<input form="profile-settings-form" maxLength={60} value={draft.display_name} onChange={event => setDraft({ ...draft, display_name: event.target.value })} /></label>
      <label>Preferred language<select form="profile-settings-form" value={draft.language} onChange={event => setDraft({ ...draft, language: event.target.value })}>
        {Object.entries(languages).map(([code, label]) => <option key={code} value={code}>{label}</option>)}
      </select></label>
    </div>
    <AccountDetails {...accountDetails} onSave={onSaveAccountDetails} />
    <form id="profile-settings-form" onSubmit={save}>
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
    <p role="status">{notice}</p>
    <CareCalendar />
    {!isPreview && <HealthTimeline key={session.user.id} userId={session.user.id} onFollowUp={onFollowUp} />}
    <PrivacySettings enabled={!isPreview} onClearHistory={onClearHistory} />
  </section>;
}

function Workspace({ session, onLogout }) {
  const isPreview = session === previewSession;
  const accountId = session.user.id;
  const signupLanguage = session.user.user_metadata?.preferred_language;
  const [previewAvatar, setPreviewAvatar] = useState(null);
  const [previewDetails, setPreviewDetails] = useState({ dateOfBirth: null, gender: '' });
  const [profile, setProfile] = useState(defaults);
  const [chats, setChats] = useState([]);
  const [id, setId] = useState(null);
  const [messages, setMessages] = useState([]);
  const [draft, setDraft] = useState('');
  const [voiceSession, setVoiceSession] = useState(0);
  const [recordingActive, setRecordingActive] = useState(false);
  const [attachment, setAttachment] = useState(null);
  const attachmentInput = useRef(null);

  const [symptom, setSymptom] = useState(null);
  const [picker, setPicker] = useState(() => new URLSearchParams(location.search).get('body') === '1' || sessionStorage.getItem('hh_open_body') === '1');
  useEffect(() => { sessionStorage.removeItem('hh_open_body'); }, []);
  const [modelType, setModelType] = useState('');
  const [settings, setSettings] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const mobileMenu = useRef(null);
  const sosDialog = useRef(null);
  useEffect(() => {
    const mobile = matchMedia('(max-width: 640px)');
    const closeOnDesktop = event => { if (!event.matches) mobileMenu.current?.close(); };
    mobile.addEventListener('change', closeOnDesktop);
    return () => mobile.removeEventListener('change', closeOnDesktop);
  }, []);
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(false);
  const [ready, setReady] = useState(isPreview);
  const tail = useRef(null);
  const pending = useRef(false);
  const { created_at: accountCreatedAt, app_metadata: accountProvider } = session.user;
  useEffect(() => {
    if (isPreview) return;
    const started = Number(sessionStorage.getItem(abaPilotSignupKey));
    if (!started) return;
    sessionStorage.removeItem(abaPilotSignupKey);
    const created = Date.parse(accountCreatedAt);
    if (accountProvider?.provider !== 'google' || !(created >= started && created - started < 15 * 60_000)) return;
    auth.auth.updateUser({ data: { hh_pilot: 'aba' } }).then(({ error }) => {
      if (error) setNotice('Your account is signed in, but Aba pilot enrollment could not be recorded.');
    });
  }, [accountCreatedAt, accountProvider?.provider, isPreview]);

  useEffect(() => {
    if (isPreview) return;
    let active = true;
    Promise.all([
      auth.from('hh_profiles').select('display_name,language,notifications').maybeSingle(),
      auth.from('hh_chats').select('*').order('updated_at', { ascending: false }).limit(50)
    ]).then(async ([person, history]) => {
      if (!active) return;
      if (person.error || history.error) setNotice('Some account data could not be loaded. Please reload to retry.');
      if (history.data) setChats(history.data);
      if (!person.error) {
        const googleLanguage = sessionStorage.getItem('hh_google_signup_language');
        if (person.data) {
          setProfile(person.data);
          sessionStorage.removeItem('hh_google_signup_language');
        } else {
          const requested = googleLanguage || signupLanguage;
          if (Object.hasOwn(languages, requested)) {
            const { error } = await auth.from('hh_profiles').upsert({
              user_id: accountId, language: requested
            }, { ignoreDuplicates: true });
            if (!active) return;
            if (error) {
              setNotice('Your preferred language could not be saved. You can retry in Profile and settings.');
            } else {
              sessionStorage.removeItem('hh_google_signup_language');
            }
            setProfile({ ...defaults, language: requested });
          }
        }
      }
      setReady(!person.error && !history.error);
    });
    return () => { active = false; };
  }, [accountId, isPreview, signupLanguage]);
  useEffect(() => { tail.current?.scrollIntoView({ block: 'nearest' }); }, [messages, busy]);
  function openChat(chat) {
    setVoiceSession(previous => previous + 1);
    setAttachment(null);
    setSettings(false); setPicker(false); setId(chat?.id ?? null);
    setMessages(chat?.messages ?? []); setDraft(''); setSymptom(null); setNotice('');
    if (chat?.unread) changeChats([[chat.id, { unread: false }]]);
  }
  async function changeChats(changes) {
    const before = chats;
    setChats(previous => previous.map(chat => ({ ...chat, ...Object.fromEntries(changes)[chat.id] })));
    if (isPreview) return;
    const results = await Promise.all(changes.map(([chatId, change]) => auth.from('hh_chats').update(change).eq('id', chatId)));
    if (results.some(result => result.error)) {
      setChats(before);
      setNotice('That change could not be saved. Please try again.');
    }
  }
  async function saveProfile(next) {
    if (!isPreview) {
      const { error } = await auth.from('hh_profiles').upsert({ user_id: session.user.id, ...next });
      if (error) throw error;
    }
    setProfile(next);
  }
  async function withChatUpload(file, type, processUpload) {
    if (isPreview) throw new Error('Uploads require a signed-in account.');
    const id = crypto.randomUUID();
    const path = session.user.id + '/' + id;
    const bucket = auth.storage.from('marvie-chat-uploads');
    const { error } = await bucket.upload(path, file, { contentType: type, cacheControl: '0' });
    if (error) throw new Error('Upload could not complete. ' + error.message);
    try {
      return await processUpload(id);
    } finally {
      await bucket.remove([path]).catch(() => {});
    }
  }

  async function transcriptFor(recording, recordingType = recording.type, onProgress = () => {}) {
    // Fall back to the original file if this browser cannot decode it.
    const sound = await toWav(recording).catch(error => {
      if (error.message.includes('five minutes')) throw error;
      return recording;
    });
    const type = sound === recording ? recordingType : 'audio/wav';
    return withChatUpload(sound, type, async uploadId => {
      onProgress('Transcribing recording…');
      const response = await api('voice-transcript', { uploadId, type, language: profile.language }, session);
      return response.transcript;
    });
  }

  async function send(event, voiceText) {
    event?.preventDefault();
    if (pending.current || (event && recordingActive) || (!voiceText && !draft.trim() && !symptom && !attachment)) return;
    const attached = voiceText ? null : attachment;
    const messageDraft = voiceText || draft.trim();

    const content = [
      messageDraft,
      attached && 'Attachment: ' + attached.name,
      !voiceText && symptom && `Selected body region: ${symptom.location}${symptom.surface ? ' (' + symptom.surface.toLowerCase() + ')' : ''}. Duration: ${symptom.duration} ${symptom.unit}. Pain intensity: ${symptom.intensity}/10.${symptom.notes ? ' Notes: ' + symptom.notes : ''}`
    ].filter(Boolean).join('\n\n');
    if (!voiceText && content.length > 4000) {
      setNotice('The message and attachment text are too long together. Shorten the message and try again.');
      return;
    }
    pending.current = true; setBusy(true); setNotice('');
    const language = profile.language;
    const media = attached && { kind: attached.kind, name: attached.name, thumb: attached.thumb, url: attached.url };
    const next = [...messages, { role: 'user', content, ...(voiceText && { voice: true }), ...(media && { media }) }];
    setMessages(next);
    try {
      const request = attachmentId => api('chat', {
        language,
        messages: next.slice(-11).map(({ role, content }, index, recent) => ({
          role,
          content: index === recent.length - 1 ? content : content.slice(-4000)
        })),
        voiceNote: Boolean(voiceText),
        attachment: attachmentId ? { uploadId: attachmentId, type: attached.type } : undefined
      }, session);
      const result = isPreview
        ? { reply: 'That sounds uncomfortable. Can you tell me when you first noticed it? (Local preview response.)' }
        : attached?.file ? await withChatUpload(attached.file, attached.type, request) : await request();
      const complete = [...next, { role: 'assistant', content: result.reply, urgency: result.urgency ?? null, language: isPreview ? 'en' : language }];
      setMessages(complete);
      if (!voiceText) { setDraft(''); setSymptom(null); setAttachment(null); }
      // Keep only the small preview in history; the full file is not stored.
      const stored = complete.slice(-100).map(message => message.media ? { ...message, media: { ...message.media, url: undefined } } : message);
      const existing = chats.find(item => item.id === id);
      const chat = { id: id || crypto.randomUUID(), title: existing?.title ?? complete[0].content.slice(0, 66), messages: stored, updated_at: new Date().toISOString() };
      if (!isPreview) {
        const { error } = await auth.from('hh_chats').upsert({ ...chat, user_id: session.user.id });
        if (error) { setNotice('Reply received, but this conversation could not be saved.'); return; }
      }
      setId(chat.id);
      // A chat with a new message returns to the top of its group.
      if (!isPreview && existing?.sort_key != null) await auth.from('hh_chats').update({ sort_key: null }).eq('id', chat.id);
      setChats(previous => [{ ...existing, ...chat, sort_key: null, unread: false }, ...previous.filter(item => item.id !== chat.id)].slice(0, 50));
    } catch (error) {
      setMessages(messages);
      if (voiceText) throw error;
      setNotice(error.message);
    } finally { pending.current = false; setBusy(false); }
  }
  async function removeChat(chatId = id) {
    if (!chatId || !window.confirm('Delete this conversation from your account?')) return;
    if (!isPreview) {
      const { error } = await auth.from('hh_chats').delete().eq('id', chatId);
      if (error) { setNotice('Could not delete this conversation.'); return; }
    }
    setChats(previous => previous.filter(item => item.id !== chatId));
    if (chatId === id) openChat(null);
  }
  async function clearHistory() {
    if (!isPreview) {
      const { error } = await auth.from('hh_chats').delete().eq('user_id', session.user.id);
      if (error) throw error;
    }
    setChats([]); setId(null); setMessages([]); setDraft(''); setSymptom(null); setNotice('');
  }
  const metadata = session.user.user_metadata || {};
  const avatarName = profile.display_name || metadata.full_name || session.user.email?.split('@')[0];
  const picture = metadata.avatar_url || metadata.picture;
  const avatarChoice = isPreview ? previewAvatar : metadata.hh_avatar;
  const accountDetails = isPreview ? previewDetails : { dateOfBirth: metadata.hh_date_of_birth, gender: metadata.hh_gender };
  const bodyDefault = ['male', 'female'].includes(accountDetails.gender) ? accountDetails.gender : '';

  async function saveAccountDetails({ dateOfBirth, gender }) {
    if (isPreview) setPreviewDetails({ dateOfBirth, gender });
    else {
      const { error } = await auth.auth.updateUser({ data: { hh_date_of_birth: dateOfBirth, hh_age: null, hh_gender: gender || null } });
      if (error) throw error;
    }
    setModelType('');
  }
  async function saveAvatar(choice) {
    if (isPreview) {
      setPreviewAvatar(choice);
      return;
    }
    const { error } = await auth.auth.updateUser({ data: { hh_avatar: choice } });
    if (error) throw error;
  }
  function chatNavigation(contentId, hidden = false) {
    function selectChat(chat) {
      mobileMenu.current?.close();
      openChat(chat);
    }
    return <div id={contentId} className="sidebar-content" hidden={hidden}>
      <button className="primary" disabled={busy || !ready} onClick={() => selectChat(null)}>New chat</button>
      <h2>Chat history</h2>
      <ChatList chats={chats} activeId={id} busy={busy} onOpen={selectChat} onChange={changeChats} onDelete={removeChat} />
    </div>;
  }

  function accountMenu() {
    function choose(event, action) {
      event.currentTarget.closest('details').open = false;
      mobileMenu.current?.close();
      action();
    }
    return <details className="account-menu">
      <summary aria-label="Account menu"><Avatar name={avatarName} image={picture} choice={avatarChoice} /><span className="account-name">{avatarName}</span></summary>
      <div>
        <p className="muted">{session.user.email}</p>
        <button type="button" disabled={busy || !ready} onClick={event => choose(event, () => { setSettings(true); setPicker(false); })}>Profile and settings</button>
        <button type="button" disabled={busy} onClick={event => choose(event, onLogout)}>Log out</button>
      </div>
    </details>;
  }
  const title = settings ? 'Profile and settings' : chats.find(chat => chat.id === id)?.title || 'MARVIE';

  return <div className="app-shell chat-shell">
    <dialog ref={mobileMenu} className="mobile-chat-menu" aria-label="Chat menu"
      onClick={event => { if (event.target === event.currentTarget) mobileMenu.current.close(); }}>
      <div className="mobile-menu-content">
        <div className="rail-head"><Brand compact /><button className="mobile-menu-close" type="button" autoFocus onClick={() => mobileMenu.current.close()}>Close menu</button></div>
        {chatNavigation()}
        <div className="sidebar-actions">
          <button className="sidebar-sos" type="button" aria-haspopup="dialog" onClick={() => {
            mobileMenu.current.close();
            sosDialog.current.showModal();
          }}>SOS</button>
          {accountMenu()}
        </div>
      </div>
    </dialog>
    <dialog ref={sosDialog} className="sos-dialog" aria-labelledby="sos-title"
      onClick={event => { if (event.target === event.currentTarget) sosDialog.current.close(); }}>
      <div className="sos-panel">
        <header className="section-header"><h2 id="sos-title">Emergency help</h2>
          <button type="button" autoFocus onClick={() => sosDialog.current.close()}>Close</button>
        </header>
        <CareActions />
      </div>
    </dialog>
    <div className={collapsed ? 'workspace sidebar-collapsed' : 'workspace'}>
      <aside className="history" aria-label="Chat sidebar">
        <div className="rail-head">
          {!collapsed && <Brand compact />}
          <button className="sidebar-toggle" type="button" aria-controls="sidebar-content" aria-expanded={!collapsed}
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'} title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            onClick={() => setCollapsed(!collapsed)}><span aria-hidden="true">{collapsed ? '»' : '«'}</span></button>
        </div>
        {collapsed && <button className="rail-new" type="button" aria-label="New chat" title="New chat" disabled={busy || !ready} onClick={() => openChat(null)}>✎</button>}
        {chatNavigation('sidebar-content', collapsed)}
        <div className="sidebar-actions">
          <button className="sidebar-sos" type="button" title="Emergency help" aria-haspopup="dialog"
            onClick={() => sosDialog.current.showModal()}>SOS</button>
          {accountMenu()}
        </div>
      </aside>
      <div className="pane">
        <header className="pane-head">
          <button className="mobile-menu-trigger" type="button" aria-label="Open chat menu" aria-haspopup="dialog"
            onClick={() => mobileMenu.current.showModal()}>
            <svg width="20" height="20" viewBox="0 0 20 20" aria-hidden="true"><path d="M3 5h14M3 10h14M3 15h14" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" /></svg>
          </button>
          <p title={title}>{title}</p>
          {settings ? <button type="button" onClick={() => setSettings(false)}>Back to chat</button>
            : id && <button type="button" disabled={busy} onClick={() => removeChat()}>Delete chat</button>}
          <button className="head-sos" type="button" aria-haspopup="dialog" onClick={() => sosDialog.current.showModal()}>SOS</button>
        </header>
      {settings ? <Settings profile={profile} session={session} onSave={saveProfile} onClearHistory={clearHistory}
        onFollowUp={note => {
          openChat(null);
          setDraft('I’d like to follow up on this personal health note:\n' + note);
        }}
        avatarName={avatarName} picture={picture} avatarChoice={avatarChoice} onSaveAvatar={saveAvatar}
        accountDetails={accountDetails} onSaveAccountDetails={saveAccountDetails} /> : <main className={picker ? 'chat-layout picker-open' : 'chat-layout'}>
        <section className="chat">
          {isPreview && <p className="muted">Local preview. Replies are simulated and conversations are kept only while this page is open.</p>}
          <div className="messages" role="log" aria-live="polite">
            {!messages.length && <div className="chat-empty">
              <img src="/icon-192.png" alt="" />
              <h1>{greeting(profile.display_name)}</h1>
              <p>{profile.language === 'pcm' ? 'I be MARVIE. How body today?' : 'I’m MARVIE. How are you feeling today?'}</p>
              <div>{['I have had a headache since yesterday', 'First aid for a burn', 'Help me prepare for a clinic visit'].map(starter =>
                <button type="button" key={starter} disabled={busy || !ready} onClick={() => setDraft(starter)}>{starter}</button>)}</div>
            </div>}
            {messages.map((message, i) => <div key={i}>
              <ChatMessage {...message} name={avatarName} picture={picture} choice={avatarChoice} />
              {message.voice && <button className="transcript-edit" type="button" disabled={busy || recordingActive}
                onClick={() => setDraft(previous => previous ? previous + '\n' + message.content.replace(/^Voice note transcript \(may contain errors\): /, '') : 'Correction to my voice note: ' + message.content.replace(/^Voice note transcript \(may contain errors\): /, ''))}>Correct transcript</button>}
            </div>)}
            {busy && <p className="muted">MARVIE is replying…</p>}
            <div ref={tail} />
          </div>
          <p role="status">{notice}</p>
          <button className="symptom-trigger" disabled={busy || !ready} onClick={() => setPicker(!picker)}>{picker ? 'Close symptom details' : 'Mark a symptom'}</button>
          {symptom && <div className="setting-row"><span>{symptom.location} · {symptom.duration} {symptom.unit} · {symptom.intensity}/10</span><button disabled={busy} onClick={() => setSymptom(null)}>Remove</button></div>}
          <form className={draft.trim() || symptom || attachment ? 'composer has-message' : 'composer'} data-recording={recordingActive} onSubmit={send}>
            <textarea aria-label="Message MARVIE" placeholder="Message MARVIE" maxLength={2500} rows={1} value={draft} disabled={busy || !ready} onKeyDown={event => {
              if (event.key !== 'Enter' || event.shiftKey || event.nativeEvent.isComposing ||
                  !matchMedia('(pointer: fine)').matches) return;
              event.preventDefault();
              event.currentTarget.form.requestSubmit();
            }} onChange={event => setDraft(event.target.value)} />
            <input ref={attachmentInput} type="file" hidden accept="image/jpeg,image/png,image/gif,image/webp,application/pdf,text/plain,.txt,.pdf,audio/webm,audio/ogg,audio/mp4"
              onChange={async event => {
                const file = event.target.files?.[0];
                event.target.value = '';
                if (!file) return;
                setNotice('');
                try {
                  const type = file.type || (file.name.toLowerCase().endsWith('.txt') ? 'text/plain' : file.name.toLowerCase().endsWith('.pdf') ? 'application/pdf' : '');
                  const name = file.name.slice(0, 120);
                  if (type.startsWith('audio/')) {
                    const transcript = await transcriptFor(file, type);
                    const transcriptFile = new Blob([transcript], { type: 'text/plain' });
                    setAttachment({ name, type: 'text/plain', kind: 'text', file: transcriptFile });
                  } else if (/^(image\/(jpeg|png|gif|webp)|application\/pdf|text\/plain)$/.test(type)) {
                    setAttachment({ name, ...await prepareMedia(file, type) });
                  } else throw new Error('Choose an image, PDF, text document, or supported audio file.');
                } catch (error) { setNotice(error.message); }
              }} />
            <details className="composer-more">
              <summary className="composer-icon" aria-label="More message options" title="More message options">⋯</summary>
              <button type="button" disabled={busy || !ready || recordingActive} onClick={event => {
                event.currentTarget.closest('details').open = false;
                attachmentInput.current?.click();
              }}><ComposerIcon name="attach" /> Attach a file</button>
            </details>
            <NoteRecorder key={voiceSession} disabled={busy || !ready} onActive={setRecordingActive}
              onEdit={transcript => setDraft(previous => previous ? previous + '\n' + transcript : transcript)}
              onSend={async (sound, isCurrent, progress, retry) => {
              retry.transcript ??= await transcriptFor(sound, sound.type, progress);
              if (isCurrent()) {
                progress('Waiting for MARVIE’s reply…');
                await send(null, 'Voice note transcript (may contain errors): ' + retry.transcript);
              }
            }} />
            {!recordingActive && (draft.trim() || symptom || attachment) && <button className="composer-icon composer-send" type="submit" aria-label="Send message" title="Send message"
              disabled={busy || !ready}><ComposerIcon name="send" /></button>}
            {attachment && <div className="note-preview">
              {attachment.thumb && <img className="chat-thumb" src={attachment.thumb} alt="" />}<span>{attachment.name}</span> <button type="button" disabled={busy || recordingActive} onClick={() => setAttachment(null)}>Remove attachment</button>
            </div>}
          </form>
          <p className="muted chat-note">MARVIE offers general guidance. A healthcare professional can diagnose and treat symptoms. Keep identifying details out of chat.</p>
        </section>
        {picker && <Suspense fallback={<p>Loading body model…</p>}><BodyPicker modelType={modelType || bodyDefault} onModelChange={setModelType} onClose={() => setPicker(false)} onAdd={value => { setSymptom(value); setPicker(false); }} /></Suspense>}
      </main>}
      </div>
    </div>
  </div>;
}

function InstallBanner() {
  const method = useSyncExternalStore(subscribeToInstall, installMethod);
  const [dismissed, setDismissed] = useState(() => sessionStorage.getItem('hh_install_dismissed') === '1');
  const [instructions, setInstructions] = useState('');
  const [busy, setBusy] = useState(false);

  function dismiss() {
    sessionStorage.setItem('hh_install_dismissed', '1');
    setDismissed(true);
  }

  async function install() {
    if (method === 'home-screen') {
      setInstructions('In Safari, tap Share, then Add to Home Screen.');
      return;
    }
    setBusy(true);
    try {
      if (await installWebApp()) dismiss();
      else setInstructions('Look for the install option in your browser menu.');
    } catch {
      setInstructions('Look for the install option in your browser menu.');
    } finally {
      setBusy(false);
    }
  }

  if (dismissed || (!method && !instructions && !busy)) return null;
  return <aside className="install-banner" aria-label="Install MARVIE">
    <div><strong>Install MARVIE</strong>
      <p role="status">{instructions || 'Add MARVIE to your device for quick access.'}</p>
    </div>
    <div className="install-banner-actions">
      {!instructions && <button type="button" className="primary" disabled={busy} onClick={install}>Install</button>}
      <button type="button" onClick={dismiss}>{instructions ? 'Close' : 'Not now'}</button>
    </div>
  </aside>;
}

function ResetPassword({ onDone }) {
  const [password, setPassword] = useState('');
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(false);
  async function save(event) {
    event.preventDefault();
    setNotice(''); setBusy(true);
    const { error } = await auth.auth.updateUser({ password });
    setBusy(false);
    if (error) setNotice(error.message);
    else onDone();
  }
  return <main className="auth-layout"><div className="auth-form-side">
    <section className="auth-panel"><Brand /><h1>Choose a new password</h1>
      <form onSubmit={save}>
        <label>New password<input type="password" autoComplete="new-password" minLength={8} required value={password} onChange={event => setPassword(event.target.value)} /></label>
        <button className="primary" disabled={busy}>{busy ? 'Saving…' : 'Save password'}</button>
      </form>
      <p role="status">{notice}</p>
      <button type="button" disabled={busy} onClick={onDone}>Cancel</button>
    </section>
  </div></main>;
}

export default function App() {
  const [session, setSession] = useState(null);
  const [loading, setLoading] = useState(Boolean(auth));
  const [splash, setSplash] = useState(() => !sessionStorage.getItem('hh_intro'));
  // Visitors see the homepage; sign-in appears only when they ask for it.
  const query = new URLSearchParams(useLocation().search);
  const wantsSignIn = query.has('mode') || query.has('pilot') || query.has('body') || query.has('reset');
  const navigate = useNavigate();
  const [recovering, setRecovering] = useState(false);
  useEffect(() => {
    const intro = setTimeout(() => { sessionStorage.setItem('hh_intro', '1'); setSplash(false); },
      matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 2250);
    let subscription;
    if (auth) {
      subscription = auth.auth.onAuthStateChange((event, next) => {
        if (event === 'PASSWORD_RECOVERY') setRecovering(true);
        setSession(next); setLoading(false);
      }).data.subscription;
    }
    return () => {
      clearTimeout(intro); subscription?.unsubscribe();
    };
  }, []);
  async function logout() {
    if (session === previewSession) setSession(null);
    else await auth.auth.signOut();
  }
  if (splash || loading) return <main className="splash" aria-label="Loading HealthHarmonics AI"><img src={logo} alt="HealthHarmonics AI" /></main>;
  if (session && session !== previewSession && (recovering || query.has('reset'))) {
    return <ResetPassword onDone={() => { setRecovering(false); navigate('/', { replace: true }); }} />;
  }
  return <>
    <InstallBanner />
    {session
      ? <Workspace key={session.user.id} session={session} onLogout={logout} />
      : wantsSignIn ? <SignIn onPreview={() => setSession(previewSession)} /> : <MarvieHome />}
  </>;
}
