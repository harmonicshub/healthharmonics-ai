import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import CareActions from './CareActions.jsx';
import './home.css';

const questions = [
  { question: 'What guidance will I get?', answer: 'MARVIE can explain general health information, ask a focused follow-up, and suggest what to do next or when to contact a healthcare professional. A healthcare professional assesses symptoms, diagnoses conditions, and provides treatment.' },
  { question: 'How do I describe where it hurts?', answer: 'Choose Mark a symptom in chat, select a body model, and tap the area. You can also choose a region from the list.' },
  { question: 'Can I change my chat language later?', answer: 'Yes. Open Profile and settings, choose your preferred language, and save. Your next chat reply uses that preference.' },
  { question: 'How do I remove a saved conversation?', answer: 'Open the conversation and choose Delete chat. To clear all saved conversations, use Privacy and security in Profile and settings.' }
];

const highlights = [['5 languages', 'English, Pidgin, Igbo, Yoruba and Hausa'], ['Web and WhatsApp', 'Chat where it suits you'], ['Call 112', 'In an emergency, do not wait for a chat']];
const features = [
  ['💬', 'Talk in your language', 'Type, or send a voice note on the web or WhatsApp.'],
  ['🩹', 'First aid steps', 'Clear steps for burns, bleeding, fainting and more, and when to get help.'],
  ['🧍🏾', '3D body picker', 'Tap where it hurts to describe it better.'],
  ['📷', 'Photos and documents', 'Share a photo, PDF or text file for MARVIE to look at.'],
  ['🗓️', 'Reminders and timeline', 'Keep notes and reminders to take to your care visit.'],
  ['🚨', 'Emergency help', 'SOS points you to emergency care straight away.']
];
const steps = [
  ['1', 'Say how you feel', 'Open the chat, or message MARVIE on WhatsApp.'],
  ['2', 'Answer a question or two', 'MARVIE asks what it needs to understand.'],
  ['3', 'Know your next step', 'Get guidance, first aid and when to see a professional.']
];
const whatsapp = 'https://wa.me/2349031840301';

const slides = [
  { title: 'Ask in your language', detail: 'Choose English, Nigerian Pidgin, Igbo, Yoruba or Hausa. Ask a question or mark where it hurts on the 3D body picker to help describe what you’re feeling.', image: 'language', alt: 'A woman speaking into her phone at home' },
  { title: 'Plan reminders and appointments', detail: 'Create medication or wellbeing reminders and add appointments to your own calendar. Download the event from Settings and import it into your calendar app.', image: 'reminders', alt: 'A woman planning a reminder on her phone' },
  { title: 'Keep a private health timeline', detail: 'Track symptoms, medicines, allergies and follow-ups. Choose which notes to include in a summary you can bring to a care visit.', image: 'timeline', alt: 'A patient and clinician reviewing notes together' }
];

function FeatureSlideshow() {
  const [position, setPosition] = useState(0);
  const carousel = useRef(null);
  useEffect(() => {
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const hover = window.matchMedia('(hover: hover)');
    const timer = window.setInterval(() => {
      if (motion.matches || document.hidden || (hover.matches && carousel.current?.matches(':hover'))) return;
      setPosition(current => (current + 1) % slides.length);
    }, 5200);
    return () => window.clearInterval(timer);
  }, [position]);

  return <div ref={carousel} className="feature-slideshow" aria-roledescription="carousel" aria-label="HealthHarmonics features">
    {slides.map((slide, index) => <article className="feature-slide" key={slide.image} data-active={position === index}>
      <img src={'/marvie-' + slide.image + '.webp'} alt={slide.alt} loading="lazy" width="320" height="640" />
      <div><h3>{slide.title}</h3><p>{slide.detail}</p></div>
    </article>)}
    <div className="feature-nav">
      <button type="button" aria-label="Previous feature" onClick={() => setPosition(current => (current + slides.length - 1) % slides.length)}>←</button>
      <button type="button" aria-label="Next feature" onClick={() => setPosition(current => (current + 1) % slides.length)}>→</button>
    </div>
  </div>;
}

export default function MarvieHome() {
  return <div className="marvie-home mh">
    <header className="mh-header">
      <nav aria-label="Homepage navigation" className="mh-nav">
        <Link to="/marvie" className="mh-logo">Health<span>Harmonics</span></Link>
        <div className="mh-links"><a href="#about">About</a><a href="#features">Features</a><a href="#how">How it works</a><a href="#care">Find care</a></div>
        <div className="mh-account"><Link to="/?mode=login">Log in</Link><Link className="mh-button" to="/?mode=signup">Sign up</Link></div>
      </nav>
    </header>
    <main>
      <section className="mh-wrap mh-hero">
        <div>
          <p className="mh-badge">MARVIE · your AI health guide</p>
          <h1>Your health. Your language. <span>Your next step.</span></h1>
          <p>Ask a health question and get help deciding what to do next. MARVIE is not a doctor and does not diagnose.</p>
          <div className="mh-actions"><Link className="mh-button" to="/?mode=login">Start chatting</Link><a className="mh-outline" href={whatsapp} target="_blank" rel="noopener noreferrer">Chat on WhatsApp</a></div>
        </div>
        <div className="mh-phone" aria-label="Example conversation">
          <p className="mh-phone-title">MARVIE <span>· AI</span></p>
          <p className="me">Hot water pour my hand.</p>
          <p>Sorry about that. Put the hand under cool running water now, for 20 minutes.</p>
          <p className="me">Make I rub toothpaste?</p>
          <p>No, no rub anything. If e big or e blister well well, go clinic.</p>
        </div>
      </section>

      <section className="mh-wrap mh-highlights">{highlights.map(([big, small]) => <div key={big}><strong>{big}</strong><span>{small}</span></div>)}</section>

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
        <FeatureSlideshow />
      </section>
      </div>

      <section className="mh-wrap mh-block">
        <h2 className="mh-centre">One MARVIE, <span>many ways to help.</span></h2>
        <div className="mh-grid">{features.map(([icon, title, text]) => <article key={title}><span aria-hidden="true">{icon}</span><h3>{title}</h3><p>{text}</p></article>)}</div>
      </section>

      <section id="how" className="mh-wrap mh-block mh-how">
        <div><h2>From worry to <span>next step.</span></h2><p>Start with a simple message. No long form to chat on WhatsApp.</p></div>
        <ol>{steps.map(([number, title, text]) => <li key={number}><b>{number}</b><div><h3>{title}</h3><p>{text}</p></div></li>)}</ol>
      </section>

      <section className="mh-wrap mh-cta">
        <h2>How body today?</h2>
        <p>Ask your question in the language you are comfortable with.</p>
        <Link className="mh-button" to="/?mode=login">Start chatting</Link>
      </section>
    </main>
    <footer>
      <div className="marvie-section marvie-footer-resources">
        <section id="care" aria-labelledby="marvie-care-title">
          <h2 id="marvie-care-title">Find care</h2>
          <CareActions />
        </section>
        <section aria-labelledby="marvie-questions">
          <h2 id="marvie-questions">Common questions</h2>
          <div className="questions-list">{questions.map(({ question, answer }) =>
            <details key={question}><summary>{question}</summary><p>{answer}</p></details>
          )}</div>
        </section>
      </div>
      <div className="marvie-footer">
        <span>HealthHarmonics AI · Harmonics Hub and Technologies</span>
        <nav aria-label="Legal"><Link to="/privacy">Privacy policy</Link><Link to="/terms">Terms</Link></nav>
      </div>
    </footer>
  </div>;
}
