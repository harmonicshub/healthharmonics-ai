# MARVIE on WhatsApp

Send HELP from a linked account. LANGUAGE EN, LANGUAGE PCM, LANGUAGE IG,
LANGUAGE YO and LANGUAGE HA change the reply language for WhatsApp alone.
BODY explains how to describe the location and opens the interactive 3D
picker on the website. Set MARVIE_WEB_ORIGIN to the intended web origin if
it differs from the webhook origin.

## Deployment

1. Apply supabase/whatsapp-voice.sql in Supabase SQL Editor.
2. Configure SPITCH_API_KEY and CRON_SECRET as server-side secrets. Use the
   existing Twilio account SID, auth token and signed webhook URL.
3. Configure SPITCH_VOICE_EN, SPITCH_VOICE_PCM, SPITCH_VOICE_IG,
   SPITCH_VOICE_YO and SPITCH_VOICE_HA only for voices verified with the
   provider. Set SPITCH_LANGUAGE_PCM to the verified provider language code
   for Nigerian Pidgin if available. Other language codes default to en, ig,
   yo and ha, and can be overridden using SPITCH_LANGUAGE_<CODE>.
4. Verify the cleanup schedule runs against the same Supabase project before
   enabling voice for real users. Review the speech provider's handling of
   health-related audio and text before a live pilot.
5. With fictional examples, send VOICE, then VOICE ON, and test short
   recordings and audio playback in each configured language. Test local
   expressions and verify symptom names, timing and numbers in transcripts.
   Check the text fallback and test VOICE OFF. Keep unverified languages
   on text until their speech paths are tested.

## Data and delivery

The webhook accepts one short audio note up to 4 MiB and sends it to Spitch
for transcription after the user opts in. It returns the transcript with
the text reply so the user can correct it. Audio generation uses the
configured language voice when available. Possible emergencies return
text immediately. Voice synthesis failure leaves the text reply available.

Generated MP3s are stored in a private bucket. Twilio receives a signed
URL valid for five minutes. The production cleanup job deletes objects
older than one hour each day. Preview deployments require a separate
cleanup schedule or removal of test objects through Supabase Storage.
