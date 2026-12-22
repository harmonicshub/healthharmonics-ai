# Aba pilot release review

Use fictional scenarios and pilot test accounts. Record the device, channel,
language and pass/fail result without recording chat text or personal details
in the test log. A clinical reviewer owns the expected health guidance and
sign-off.

## Web and WhatsApp

1. On Android and iOS, sign in on the web and link a test WhatsApp account.
   Verify the 3D symptom picker, the public care links and the WhatsApp SOS
   response.
2. Test a text question and a short voice note in English, Nigerian Pidgin,
   Igbo, Yoruba and Hausa. On WhatsApp use LANGUAGE and VOICE to verify the
   selected language and consent. Check spoken replies on each channel and
   in each language before advertising them. Record unsupported capabilities.
3. On web, test permission denial, app switching while recording, slow
   uploads, an unavailable transcription provider and a failed chat reply.
   Confirm failed notes remain retryable, a known transcript skips repeat
   transcription after reply failure, and switching chats never sends to
   the wrong thread.
4. Verify the private uploads bucket, then test access with two accounts.
   Confirm account A cannot read an upload owned by account B. Verify
   feedback insertion works and never stores message content.
5. Add two fictional timeline entries. Select one entry, add a visit
   question, and check that the export contains only the selected note
   and question. Editing the visit question does not send a chat message.

## Clinical review

Ask reviewers familiar with each language to assess everyday expressions,
ambiguity, a transcription mistake that changes meaning, a routine
question, and a scenario they classify as urgent or an emergency. Review
whether the response asks for clarification where appropriate, provides
a clear next step, avoids diagnosis, and highlights care options when
needed. Retain written clinical sign-off separately from the software
test log.

## Record pilot outcomes

Count completed conversations, correct-language responses, usable next
steps and recording failures by stage. Review aggregate feedback reasons.
Treat live voice failures and missing clinical sign-off as separate open
items. List unverified features clearly in launch materials.
