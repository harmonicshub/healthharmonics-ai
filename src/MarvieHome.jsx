import { Link } from 'react-router-dom';
import CareActions from './CareActions.jsx';
import { languages } from './client.js';

const questions = [
  { question: 'What guidance will I get?', answer: 'MARVIE can explain general health information, ask a focused follow-up, and suggest what to do next or when to contact a healthcare professional. A healthcare professional assesses symptoms, diagnoses conditions, and provides treatment.' },
  { question: 'How do I describe where it hurts?', answer: 'Choose Mark a symptom in chat, select a body model, and tap the area. You can also choose a region from the list.' },
  { question: 'Can I change my chat language later?', answer: 'Yes. Open Profile and settings, choose your preferred language, and save. Your next chat reply uses that preference.' },
  { question: 'How do I remove a saved conversation?', answer: 'Open the conversation and choose Delete chat. To clear all saved conversations, use Privacy and security in Profile and settings.' }
];

const features = [
  { title: 'Ask in a language you’re comfortable with', detail: 'Choose English, Nigerian Pidgin, Igbo, Yoruba, or Hausa. MARVIE uses your preference when it replies.' },
  { title: 'Show where it hurts', detail: 'Rotate the 3D body model and tap the area you want to mark. Add how long the symptom has lasted, an intensity from 0 to 10, and any notes you want to share.' },
  { title: 'Get a clear next step', detail: 'MARVIE uses what you share to explain why certain details matter, suggest what to watch for, and point you toward professional care when needed.' },
  { title: 'Take MARVIE with you', detail: 'Use the website on your phone or computer. Supported browsers can install it as a web app. You can also link WhatsApp from your profile when that channel is available.' },
];

export default function MarvieHome() {
  return <div className="marvie-home">
    <header className="marvie-home-nav">
      <Link to="/marvie" className="brand"><img src="/healthharmonics-header-logo.webp" alt="HealthHarmonics AI home" /></Link>
      <nav aria-label="Homepage navigation"><a href="#features">Features</a><a href="#about">About</a><a href="#care">Find care</a><Link className="home-action" to="/">Open chat</Link></nav>
    </header>
    <main>
      <div className="marvie-hero-band">
      <section className="marvie-hero">
        <div>
          <h1>Your health. Your language. Your next step.</h1>
          <p>Ask a health question in English, Nigerian Pidgin, Igbo, Yoruba or Hausa and get help deciding what to do next. Start on the web or link WhatsApp from Settings when available.</p>
          <div className="home-actions"><Link className="home-action" to="/">Open MARVIE</Link><Link className="home-link" to="/?mode=signup">Create an account</Link></div>
        </div>
        <div className="marvie-example" aria-label="Example health guidance conversation">
          <div className="example-header"><img src="/icon-192.png" alt="" /> <strong>MARVIE</strong></div>
          <p className="example-question">What should I tell the nurse about a symptom that keeps coming back?</p>
          <p>Write down when it started, how often it happens, and whether it’s getting worse or affecting your daily activities. Bring those notes to your visit so the nurse can see the pattern and ask more focused questions.</p>
        </div>
      </section>
      </div>

      <div className="marvie-about-band">
      <section id="about" className="marvie-section marvie-about">
        <div><h2>About HealthHarmonics AI</h2>
          <p>HealthHarmonics AI is a multilingual digital health companion from Harmonics Hub and Technologies. It helps people in Nigeria access health information in a language they’re comfortable with, understand what it means, and decide what to do next. It’s designed for people who face long trips to clinics, limited access to doctors, or difficulty finding trustworthy information in their preferred language.</p></div>
        <div><h2>When to seek care</h2>
          <p>MARVIE provides general health information and practical guidance on what to do next. When appropriate, it can explain basic first-aid steps you can take while arranging care or waiting for help. In an emergency in Nigeria, call <a href="tel:112">112</a> immediately. A qualified healthcare professional can assess symptoms, diagnose, and provide treatment.</p></div>
      </section>
      </div>

      <div className="marvie-feature-band">
      <section id="features" className="marvie-section">
        <h2>How MARVIE helps</h2>
        <p>Tell MARVIE what’s happening. It can ask about details that affect the next step, explain what those details can and can’t tell you, and suggest a practical action you can take.</p>
        <ul className="home-languages" aria-label="Supported languages">{Object.values(languages).map(language => <li key={language}>{language}</li>)}</ul>
        <div className="marvie-features">{features.map(feature => <article key={feature.title}><h3>{feature.title}</h3><p>{feature.detail}</p></article>)}</div>
      </section>

      </div>
      <section id="care" className="marvie-section">
        <h2>Emergency help and nearby care</h2>
        <CareActions />
      </section>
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
