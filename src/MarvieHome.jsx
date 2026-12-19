import { Link } from 'react-router-dom';
import { languages } from './client.js';

const questions = [
  { question: 'How do I describe where it hurts?', answer: 'Choose Mark a symptom in chat, select a body model, and tap the area. You can also choose a region from the list.' },
  { question: 'Can I change my chat language later?', answer: 'Yes. Open Profile and settings, choose your preferred language, and save. Your next chat reply uses that preference.' },
  { question: 'How do I remove a saved conversation?', answer: 'Open the conversation and choose Delete chat. To clear all saved conversations, use Privacy and security in Profile and settings.' }
];

const features = [
  { title: 'Ask in a language you’re comfortable with', detail: 'Choose English, Nigerian Pidgin, Igbo, Yoruba, or Hausa. MARVIE uses your preference when it replies.' },
  { title: 'Show where it hurts', detail: 'Rotate the 3D body model and tap the area you want to mark. Add how long the symptom has lasted, an intensity from 0 to 10, and any notes you want to share.' },
  { title: 'Pick up where you left off', detail: 'Your saved conversations are available when you sign in. You can return to a chat or remove it from your history.' },
  { title: 'Take MARVIE with you', detail: 'Use the website on your phone or computer. Supported browsers can install it as a web app. You can also link WhatsApp from your profile when that channel is available.' },
];

export default function MarvieHome() {
  return <div className="marvie-home">
    <header className="marvie-home-nav">
      <Link to="/marvie" className="brand"><img src="/healthharmonics-header-logo.webp" alt="HealthHarmonics AI home" /></Link>
      <nav aria-label="Homepage navigation"><a href="#features">Features</a><a href="#about">About</a><Link className="home-action" to="/">Open chat</Link></nav>
    </header>
    <main>
      <div className="marvie-hero-band">
      <section className="marvie-hero">
        <div>
          <h1>Health questions, in your own words.</h1>
          <p>Meet MARVIE, the AI health information assistant from HealthHarmonics AI. Ask in one of five languages, show where it hurts, and get help putting your symptoms into words.</p>
          <div className="home-actions"><Link className="home-action" to="/">Open MARVIE</Link><Link className="home-link" to="/?mode=signup">Create an account</Link></div>
        </div>
        <div className="marvie-example" aria-label="Example symptom details">
          <div className="example-header"><img src="/icon-192.png" alt="" /> <strong>MARVIE</strong></div>
          <p className="example-question">I’ve had pain in my left shoulder for two days.</p>
          <dl><div><dt>Location</dt><dd>Left shoulder</dd></div><div><dt>Duration</dt><dd>2 days</dd></div><div><dt>Intensity</dt><dd>6/10</dd></div></dl>
          <p className="example-caption">Example of details you can add before sending a message.</p>
        </div>
      </section>
      </div>

      <div className="marvie-feature-band">
      <section id="features" className="marvie-section">
        <h2>What makes MARVIE different</h2>
        <p>Health questions don’t always start with the right words. MARVIE combines local-language chat with a way to point to a symptom, so you can share where it is, how long it has lasted, and how it feels.</p>
        <ul className="home-languages" aria-label="Supported languages">{Object.values(languages).map(language => <li key={language}>{language}</li>)}</ul>
        <div className="marvie-features">{features.map(feature => <article key={feature.title}><h3>{feature.title}</h3><p>{feature.detail}</p></article>)}</div>
      </section>

      </div>
      <div className="marvie-about-band">
      <section id="about" className="marvie-section marvie-about">
        <div><h2>About HealthHarmonics AI</h2>
          <p>HealthHarmonics AI is a Harmonics Hub and Technologies project built to make everyday health information easier to understand and access, especially for people who prefer to ask questions in a Nigerian language.</p></div>
        <div><h2>When to seek care</h2>
          <p>MARVIE provides general health information. For diagnosis or treatment, speak with a qualified healthcare professional. In a Nigerian emergency, call <a href="tel:112">112</a> immediately.</p></div>
      </section>
      </div>
      <section className="marvie-section marvie-questions" aria-labelledby="marvie-questions">
        <h2 id="marvie-questions">Common questions</h2>
        <div className="questions-list">{questions.map(({ question, answer }) =>
          <details key={question}><summary>{question}</summary><p>{answer}</p></details>
        )}</div>
      </section>
    </main>
    <footer className="marvie-footer">
      <span>HealthHarmonics AI · Harmonics Hub and Technologies</span>
      <nav aria-label="Legal"><Link to="/privacy">Privacy policy</Link><Link to="/terms">Terms</Link></nav>
    </footer>
  </div>;
}
