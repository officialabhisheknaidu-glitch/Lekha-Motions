# Support Ticket Workflow

Use the in-product Help & Support form as the primary intake channel. The API
creates a durable Firestore record in `support_requests`, returns a public ticket
ID such as `SUP-20260806-AB12CD34`, records the support metric, and sends the
configured operator alert. The browser shows the submitter's recorded fields
and offers a text download. Keep copies out of analytics and shared logs.
The receipt remains in page memory only. Do not send an automatic reply
containing case details to an unverified address.

## Daily operator routine

1. Check the `support_requests` collection and the shared customer-care and grievance inbox at the
   start and end of every day, including weekends, and on each alert. Route
   consumer complaints and privacy matters to the Grievance Officer. For
   email, telephone and offline complaints record the original receipt time and provide a copy of
   the recorded complaint through the verified channel.
2. Work `open` tickets oldest-first unless payment, privacy, or account-access
   impact makes the ticket urgent.
3. Set an owner, change the status to `in_progress`, and record the first response
   time. Acknowledge complaints within 48 hours of receipt (`acknowledge_by`).
   Resolve consumer complaints within one calendar month (`resolve_by`).
   Privacy requests also carry a 30-calendar-day `respond_by` target.
   Track both dates when both apply. For older tickets without those fields,
   calculate deadlines from the original receipt time. The automated receipt
   does not close the case or replace a substantive reply.
4. Copy the ticket ID into every reply and into any related job, payment, refund,
   or incident record.
5. Set the final status to `resolved` or `closed`, record a short resolution, and
   add any refund ID. Never store passwords, OTPs, full card numbers, or CVVs.

## Status and priority values

- Status: `open`, `in_progress`, `waiting_for_customer`, `resolved`, `closed`
- Priority: `urgent` for access/privacy or captured-payment entitlement failures;
  `high` for blocked exports; `normal` for other product issues; `low` for general
  questions.

## CSV fallback

If Firestore intake is unavailable, use a restricted copy of the
`docs/SUPPORT_TICKET_LOG.csv` template outside the repository with the
same ticket ID and fields. Record the intake channel, when the copy was provided,
the applicable deadlines, acknowledgement and resolution timestamps in UTC.
Leave inapplicable fields blank. Import customer-entered values as plain text
to avoid spreadsheet formula execution. Never commit customer data. Move the
record into Firestore after service recovery and dispose of the restricted copy
under the incident retention policy, subject to any active hold.

## Weekly review

- Count new, resolved, reopened, and overdue tickets.
- Link repeated failures to their job/request references.
- Review refunds and payment-entitlement tickets against Razorpay records.
- Remove accidental sensitive data and escalate any security/privacy report
  through `docs/INCIDENT_RESPONSE.md`.
