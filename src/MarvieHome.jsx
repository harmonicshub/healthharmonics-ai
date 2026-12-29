import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import CareActions from './CareActions.jsx';

const questions = [
  { question: 'What guidance will I get?', answer: 'MARVIE can explain general health information, ask a focused follow-up, and suggest what to do next or when to contact a healthcare professional. A healthcare professional assesses symptoms, diagnoses conditions, and provides treatment.' },
  { question: 'How do I describe where it hurts?', answer: 'Choose Mark a symptom in chat, select a body model, and tap the area. You can also choose a region from the list.' },
  { question: 'Can I change my chat language later?', answer: 'Yes. Open Profile and settings, choose your preferred language, and save. Your next chat reply uses that preference.' },
  { question: 'How do I remove a saved conversation?', answer: 'Open the conversation and choose Delete chat. To clear all saved conversations, use Privacy and security in Profile and settings.' }
];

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
  return <div className="marvie-home">
    <header className="marvie-home-nav">
      <Link to="/marvie" className="brand"><img src="/healthharmonics-header-logo.webp" alt="HealthHarmonics AI home" /></Link>
      <nav aria-label="Homepage navigation"><a href="#features">Features</a><a href="#about">About</a><a href="#care">Find care</a><Link className="home-action" to="/?mode=login">Open chat</Link></nav>
    </header>
    <main>
      <div className="marvie-hero-band">
      <section className="marvie-hero">
        <div>
          <h1>Your health. Your language. Your next step.</h1>
          <p>Ask a health question in English, Nigerian Pidgin, Igbo, Yoruba or Hausa and get help deciding what to do next. Start on the web or link WhatsApp from Settings when available.</p>
          <div className="home-actions"><Link className="home-action" to="/?mode=login">Open MARVIE</Link><Link className="home-link" to="/?mode=signup">Create an account</Link></div>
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
        <FeatureSlideshow />
      </section>

      </div>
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
