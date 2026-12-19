# MARVIE emergency escalation pilot

The preview provides user-directed calling and facility search. No facility messages or automated calls are enabled.

## Choose and verify the receiving partner

- Select a pilot city or LGA. Confirm one facility’s emergency department and operating hours through its official directory or switchboard.
- Ask the facility to appoint a receiving lead. Confirm that the facility agrees to accept MARVIE referrals and verify a dedicated secure endpoint or inbox through an independent official contact.
- Record the service area, hours and time zone, approved destination, expected acknowledgement, outage contacts, and escalation fallback in the partner agreement. A directory listing alone does not establish permission or capacity to receive referrals.
- Keep the integration on fictional test data until the receiving lead and clinical reviewer sign off.

## Clinical and consent review

- Ask the clinical lead to define and review referral eligibility, urgent versus emergency messaging, handling of uncertainty, the human review path, and the fallback when delivery or acknowledgement fails. Validate the workflow across supported languages with fictional cases.
- Show the recipient and the exact information proposed for sharing before each send. Request location access only if the user chooses to share it. Allow review, editing, cancellation, and continuation to call options without sharing.
- The payload should contain only information the agreed workflow needs. Do not include the complete chat, account profile, or date of birth by default. Keep clinical data out of general-purpose notification logs.
- Record the consent decision and timestamp, recipient, message identifier, delivery result, and acknowledgement under a reviewed retention policy. Show acceptance and acknowledgement as separate states. Never suggest that emergency help is on the way based on an API response alone.
- Review the need for a data privacy impact assessment with the organisation’s privacy lead before collecting or transmitting real health data. [Nigeria Data Protection Act 2023](https://ndpc.gov.ng/wp-content/uploads/2024/03/Nigeria_Data_Protection_Act_2023.pdf), section 28. See also [WHO guidance on AI for health](https://www.who.int/publications/i/item/9789240029200).

Start with a human-confirmed test referral to one verified receiver. Keep the direct emergency call action visible throughout. Do not enable automated dispatch based only on model output.
