// HealthHarmonics AI — Privacy Policy Page
// Add this as src/Privacy.jsx in your project

export default function Privacy() {
  return (
    <div style={{
      minHeight: "100vh",
      background: "#f8fafc",
      fontFamily: "'Inter', system-ui, sans-serif",
    }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&display=swap');
        * { box-sizing: border-box; margin: 0; padding: 0; }
        .legal-section { margin-bottom: 36px; }
        .legal-section h2 { font-size: 17px; font-weight: 700; color: #064e3b; margin-bottom: 10px; padding-bottom: 6px; border-bottom: 1.5px solid #d1fae5; }
        .legal-section p { font-size: 14.5px; color: #334155; line-height: 1.8; margin-bottom: 10px; }
        .legal-section ul { padding-left: 20px; margin-bottom: 10px; }
        .legal-section ul li { font-size: 14.5px; color: #334155; line-height: 1.8; margin-bottom: 6px; }
        .green-box { background: #f0fdf4; border-left: 4px solid #059669; border-radius: 8px; padding: 14px 16px; margin: 16px 0; }
        .green-box p { color: #065f46 !important; font-weight: 500; margin: 0 !important; }
        a { color: #059669; text-decoration: none; }
        a:hover { text-decoration: underline; }
        table { width: 100%; border-collapse: collapse; margin: 16px 0; font-size: 14px; }
        th { background: #064e3b; color: #fff; padding: 10px 14px; text-align: left; font-weight: 600; }
        td { padding: 10px 14px; border-bottom: 1px solid #e2e8f0; color: #334155; vertical-align: top; }
        tr:nth-child(even) td { background: #f8fafc; }
      `}</style>

      {/* Header */}
      <div style={{
        background: "linear-gradient(135deg, #064e3b 0%, #065f46 100%)",
        padding: "32px 24px 28px",
      }}>
        <div style={{ maxWidth: 760, margin: "0 auto" }}>
          <a className="legal-brand" href="/">
            <img src="/healthharmonics-logo.webp" alt="HealthHarmonics AI" />
          </a>
          <h1 style={{ color: "#fff", fontSize: 28, fontWeight: 700, marginBottom: 8 }}>
            Privacy Policy
          </h1>
          <p style={{ color: "#a7f3d0", fontSize: 13 }}>
            Last updated: December 20, 2026
          </p>
        </div>
      </div>

      {/* Content */}
      <div style={{ maxWidth: 760, margin: "0 auto", padding: "40px 24px 80px" }}>

        <div className="green-box">
          <p>✅ HealthHarmonics AI does not sell your personal data to third parties. Your conversation history is saved to your account so you can return to it.</p>
        </div>

        <div className="legal-section">
          <h2>1. Who We Are</h2>
          <p>HealthHarmonics AI is operated by <strong>Harmonics Hub and Technologies</strong>, founded by Bassey Harmony Uchenna, based in Aba, Abia State, Nigeria. We are committed to protecting your privacy and handling your data responsibly, especially given the sensitive nature of health information.</p>
          <p>This Privacy Policy explains what data we collect, how we use it, and your rights regarding your personal information when you use HealthHarmonics AI via our website or WhatsApp channel.</p>
        </div>

        <div className="legal-section">
          <h2>2. Information We Collect</h2>
          <table>
            <thead>
              <tr>
                <th>Data Type</th>
                <th>What It Includes</th>
                <th>How It's Collected</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td><strong>Phone number</strong></td>
                <td>Your WhatsApp number (e.g. +234...)</td>
                <td>Automatically when you message us on WhatsApp</td>
              </tr>
              <tr>
                <td><strong>Messages</strong></td>
                <td>The health questions and symptoms you describe</td>
                <td>When you send messages to the Service</td>
              </tr>
              <tr>
                <td><strong>Language preference</strong></td>
                <td>Your chosen language (English, Pidgin, etc.)</td>
                <td>When you select a language</td>
              </tr>
              <tr>
                <td><strong>Chat history</strong></td>
                <td>Saved conversations, including symptom details that you add</td>
                <td>Automatically during your conversation</td>
              </tr>
              <tr>
                <td><strong>Usage data</strong></td>
                <td>Request counts and timestamps used to operate the service</td>
                <td>Automatically when you use the service</td>
              </tr>
            </tbody>
          </table>
          <p>If you choose to use the health timeline, we store the dates, categories and notes you enter, such as symptoms, medications, allergies, medical history and follow-ups. The timeline is separate from chat history and its contents are not automatically sent to the AI. If you draft a follow-up from a note, you can review or edit it before sending it to MARVIE.</p>
          <p>We collect your account email, optional display name, profile picture, date of birth and gender, and notification preferences. Date of birth is used to calculate your age, and gender can set the default body model. These saved details are not automatically included in AI requests. We do not request a government ID, financial information, or device location. If you open a nearby-care link, Google Maps handles any location permissions or location information you choose to provide there. If you search by town or area, that query goes to Google Maps. The trusted-contact shortcut opens a generic WhatsApp draft and does not attach your location, symptoms or chat history.</p>
        </div>

        <div className="legal-section">
          <h2>3. How We Use Your Information</h2>
          <p>We use the information collected for the following purposes:</p>
          <ul>
            <li><strong>To provide the Service:</strong> Your messages are sent to Anthropic's Claude AI to generate health guidance responses</li>
            <li><strong>To maintain conversation context:</strong> Recent messages are used to maintain context, and saved conversations appear in your account history</li>
            <li><strong>To provide optional voice features:</strong> When you finish a web recording, its audio goes to Spitch for transcription and the transcript goes to MARVIE automatically. Unsent recordings stay on your device. Files sent for processing are uploaded temporarily to private Supabase Storage. The app attempts to delete each upload after processing, and the production cleanup job removes older uploads that remain. When you submit an attached image, PDF or text file, Anthropic receives it for that reply. MARVIE stores the attachment name and conversation rather than the image or PDF file. Attached text and audio transcripts may be saved as part of chat history. When you send a WhatsApp voice note, Twilio handles the audio, Spitch receives voice notes for transcription and reply text if you turn on spoken replies, and transcripts and replies may be saved with your chat history, including guest chats.</li>
            <li><strong>To send notifications:</strong> If you enable a channel, we can send account notices through that channel</li>
            <li><strong>To ensure safety:</strong> Server logs help us detect abuse, errors, or system failures</li>
          </ul>
        </div>

        <div className="legal-section">
          <h2>4. How Long We Keep Your Data</h2>
          <ul>
            <li><strong>Chat history:</strong> Saved to your account until you delete it or request account deletion</li>
            <li><strong>WhatsApp guest chat (no account):</strong> If you reply YES, we store your number, reply language, daily message count and up to your last ten messages. Chat text older than 24 hours is no longer used and is cleared the next time the guest service is used. Send <strong>DELETE</strong> to erase it at once; your number, language and message count remain until you ask us to delete them.</li>
            <li><strong>Photos and documents:</strong> Files you send on the web or WhatsApp are processed by our AI provider to answer you. We do not keep the full file: web chat history keeps its name and a small preview picture until you delete the chat, and WhatsApp history keeps only a note that a file was sent and its caption. Twilio and WhatsApp keep their own copies under their policies.</li>
            <li><strong>Health timeline:</strong> Entries are stored in your account until you delete them or your account is deleted. Clearing chat history does not clear the timeline. Downloaded or shared copies remain with whoever has them.</li>
            <li><strong>Generated WhatsApp audio:</strong> MARVIE stores it in a private bucket and gives Twilio a link valid for five minutes. The configured production cleanup job removes expired files on a daily schedule. Preview test files are cleaned up separately.</li>
            <li><strong>WhatsApp message data:</strong> Subject to Twilio's and Meta's data retention policies</li>
          </ul>
        </div>

        <div className="legal-section">
          <h2>5. Who We Share Your Data With</h2>
          <p>We share your data with the following third-party services only as necessary to operate HealthHarmonics AI:</p>
          <table>
            <thead>
              <tr>
                <th>Third Party</th>
                <th>Purpose</th>
                <th>Data Shared</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td><strong>Anthropic</strong></td>
                <td>AI response generation</td>
                <td>Your message content (not your phone number)</td>
              </tr>
              <tr>
                <td><strong>Twilio</strong></td>
                <td>WhatsApp and SMS delivery</td>
                <td>Your phone number and message content</td>
              </tr>
              <tr>
                <td><strong>Supabase</strong></td>
                <td>Authentication and account storage</td>
                <td>Account details, preferences, saved chat history, timeline notes and generated WhatsApp audio</td>
              </tr>
              <tr>
                <td><strong>Spitch</strong></td>
                <td>WhatsApp voice note transcription and optional spoken replies</td>
                <td>Voice notes, language selection, and reply text needed to generate audio</td>
              </tr>
              <tr>
                <td><strong>Vercel</strong></td>
                <td>Website hosting</td>
                <td>Requests to the web app and its API</td>
              </tr>
              <tr>
                <td><strong>Resend and browser push providers</strong></td>
                <td>Optional notification delivery</td>
                <td>Email address or browser subscription data and generic notification content</td>
              </tr>
            </tbody>
          </table>
          <p>We do <strong>not</strong> sell, rent, or trade your personal data to advertisers, data brokers, or any other third parties.</p>
        </div>

        <div className="legal-section">
          <h2>6. Sensitive Health Information</h2>
          <p>We recognise that health information is particularly sensitive. We take the following precautions:</p>
          <ul>
            <li>Saved conversations are associated with your signed-in account. Linking WhatsApp associates that number with your account</li>
            <li>Avoid including identifying information about yourself or other people in your messages</li>
            <li>We do not use your health data for targeted advertising</li>
          </ul>
        </div>

        <div className="legal-section">
          <h2>7. Data Security</h2>
          <p>We implement reasonable technical and organisational measures to protect your data, including:</p>
          <ul>
            <li>All data transmitted between your device and our servers is encrypted using HTTPS/TLS</li>
            <li>Twilio webhook requests are validated using cryptographic signatures to prevent spoofing</li>
            <li>API keys and credentials are stored as environment variables, never in source code</li>
            <li>Access to server logs and databases is restricted to authorised personnel only</li>
          </ul>
          <p>However, no method of transmission over the internet is 100% secure. We cannot guarantee absolute security of your data.</p>
        </div>

        <div className="legal-section">
          <h2>8. Your Rights</h2>
          <p>You have the following rights regarding your personal data:</p>
          <ul>
            <li><strong>Right to know:</strong> You can ask us what data we hold about you</li>
            <li><strong>Right to deletion:</strong> You can request that we delete your data from our systems</li>
            <li><strong>Right to opt out:</strong> You can stop using the Service at any time by simply not messaging the WhatsApp number</li>
            <li><strong>Right to correction:</strong> If you believe we hold inaccurate data about you, you can request correction</li>
          </ul>
          <p>In Settings, you can edit or delete individual timeline entries and download only the entries you select. Send <strong>VOICE OFF</strong> in WhatsApp to stop spoken replies. A voice note you send is still transcribed, so type instead if you do not want your audio processed. This does not delete earlier chats, audio already delivered, or copies held by WhatsApp, Twilio or a recipient.</p>
          <p>Calendar reminders are created on your device. MARVIE does not store the schedule. Once you import a file, your chosen calendar app handles the event and any alerts under its own settings.</p>
          <p>If you send reply feedback, we store your account identifier, the selected reason and submission time. The feedback record contains no chat text or recording. Questions you add to a visit summary stay in the page and in the file you choose to download.</p>
          <p>To exercise any of these rights, contact us at admin@harmonicshub.com.ng.</p>
        </div>

        <div className="legal-section">
          <h2>9. Children's Privacy</h2>
          <p>HealthHarmonics AI is not directed at children under the age of 13. We do not knowingly collect personal data from children under 13. If a parent or guardian believes their child has provided us with personal information, please contact us and we will delete it promptly.</p>
          <p>For health questions concerning children, we encourage parents and caregivers to use the Service on behalf of their child.</p>
        </div>

        <div className="legal-section">
          <h2>10. WhatsApp and Third-Party Platforms</h2>
          <p>When you use HealthHarmonics AI via WhatsApp, your use is also governed by:</p>
          <ul>
            <li>WhatsApp's Privacy Policy (whatsapp.com/legal/privacy-policy)</li>
            <li>Meta's Data Policy (facebook.com/privacy/policy)</li>
            <li>Twilio's Privacy Policy (twilio.com/en-us/legal/privacy)</li>
          </ul>
          <p>We encourage you to review these policies as they apply to how WhatsApp handles your messages on their platform.</p>
        </div>

        <div className="legal-section">
          <h2>11. Changes to This Policy</h2>
          <p>We may update this Privacy Policy from time to time to reflect changes in our practices or applicable law. We will post the updated policy on our website with a new "Last updated" date.</p>
        </div>

        <div className="legal-section">
          <h2>12. Contact Us</h2>
          <p>If you have questions, concerns, or requests regarding this Privacy Policy or your personal data, contact us:</p>
          <p>
            <strong>Harmonics Hub and Technologies</strong><br />
            <a href="mailto:admin@harmonicshub.com.ng">admin@harmonicshub.com.ng</a><br />
            WhatsApp: via the HealthHarmonics AI channel<br />
            Subject line: "Privacy Request"
          </p>
          <p>We will respond to all privacy requests within 14 business days.</p>
        </div>

        {/* Footer nav */}
        <div style={{
          borderTop: "1.5px solid #e2e8f0",
          paddingTop: 24,
          marginTop: 40,
          display: "flex",
          gap: 24,
          flexWrap: "wrap",
        }}>
          <a href="/">← Back to HealthHarmonics AI</a>
          <a href="/terms">Terms of Service →</a>
        </div>
      </div>
    </div>
  );
}
