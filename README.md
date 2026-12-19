# HealthHarmonics AI · MARVIE

Standalone web chat and installable PWA. The Harmonics Hub waitlist is in a separate repository.

## Local review

Run `npm ci`, then `VITE_LOCAL_PREVIEW=true npm run dev`. After the splash, choose **Open local UI preview**. Preview responses are simulated, integrations are disabled, and history is discarded on reload. Use fictional information. Run `npm run lint` and `npm run build` before deployment.

## Staging setup

1. Create a private staging Supabase project and run `supabase/chat.sql` once. Enable email confirmation, configure the Google provider, and allow the staging origin as an authentication redirect. Use different staging and production credentials.
2. Configure the values in `.env.example` as deployment environment variables. Only browser-safe configuration belongs in `VITE_*`. Rotate any Anthropic key previously used by the old browser client. The server sends authenticated messages to Anthropic and limits chat usage per account.
3. Connect the Twilio WhatsApp sender to `POST /api/whatsapp`, using the exact public HTTPS webhook URL as `TWILIO_WHATSAPP_WEBHOOK_URL`. Set `WHATSAPP_NUMBER` to the sender in international format. A user creates a web account, then links WhatsApp with a single-use code. A linked number can send `UNLINK` to disconnect.
4. Configure Resend with a verified sender, a Twilio SMS sender, and matching public/private VAPID keys for web push. Settings include opt-in toggles and one user-triggered test delivery per channel per day. SMS uses the verified WhatsApp number. Test messages contain no symptom or chat text. Automated notification triggers are not configured.
5. Review the privacy notice and provider retention settings before accepting real health data. Test account isolation, email and Google sign-in, chat history, incoming WhatsApp, all notification channels and the mobile body picker on staging. The service worker does not cache conversation data.

Keep the launch URL on the waitlist until approval and launch-day cutover.

## Body model attribution

The neutral mannequin is adapted from MakeHuman’s CC0 base mesh and tights helper. See the [MakeHuman licence and attribution](https://github.com/makehumancommunity/makehuman/blob/master/LICENSE.md). `scripts/build-body-model.py` records how the clothed model is built.
