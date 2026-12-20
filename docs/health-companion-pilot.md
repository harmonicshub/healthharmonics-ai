# HealthHarmonics AI pilot

## Available in preview

- The web app offers a direct 112 link, model-triggered care guidance,
  a nearby care search, and a WhatsApp draft the user can review and send
  to a trusted contact. The draft excludes location and health details.
- A signed Twilio WhatsApp message containing SOS or EMERGENCY returns
  emergency information before accessing the chat database or model.
- Apply supabase/health-timeline.sql in the preview database to enable the
  private timeline in Settings. Users can record, edit and delete notes and
  download only the notes they select as a visit summary. Entries are
  separate from chat history and are not included in MARVIE prompts.
  Validate isolation with two test accounts before using real records.

## Calendar reminders and follow-up

Users can download generic calendar reminders for medication, wellbeing
check-ins, appointments and follow-ups. Calendar providers handle alerts
after import. Verify recurring and one-time imports on target devices.
Users can also review a draft follow-up from a selected timeline entry
before deciding to send it to MARVIE.

## Emergency coordination

Use the existing Aba emergency escalation pilot checklist to arrange
partner verification and clinical review. Before showing facility
availability as current, agree a reliable source, place a timestamp next
to the information and define how stale or missing status is displayed.
Test action, acknowledgement and fallback with fictional cases before
activating partner messages.

## Continuity and sponsored access

- Pilot self-managed reminders first. Let the account holder choose the
  schedule, time zone, channel, neutral notification wording and how to
  pause reminders. Never change a medication schedule based on AI output.
- For sponsored access, separate payment records from the recipient's
  account and health data. Let the recipient accept or decline an
  invitation without disclosing their decision or health status beyond
  what is necessary to administer the subscription.
- Make check-ins, appointment assistance and emergency contact sharing
  separate opt-ins held by the recipient. Review and revoke permissions
  from the recipient's account. Keep chat, voice transcripts, medications,
  and visit summaries private by default. A sponsorship payment does not
  grant access to them.
- Before charging sponsors, choose the billing provider, define enrolment
  and cancellation, and test consent withdrawal and sponsor cancellation
  without deleting the recipient's health data.

## Release review

When adding a data field, processor, retention rule, sharing option or paid
plan, verify the implementation and update the Privacy Policy and Terms in
the same release. Check that user-facing wording distinguishes preview
capabilities from features that still need approval or configuration.
