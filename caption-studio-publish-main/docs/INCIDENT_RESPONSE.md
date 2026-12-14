# Incident Response

## Severity

- SEV-0: confirmed active compromise, payment corruption, or broad data exposure. Page engineering, security/privacy, and executive owners immediately.
- SEV-1: production outage, stuck export fleet, or suspected limited data exposure. Acknowledge within 15 minutes.
- SEV-2: degraded feature or contained security issue without confirmed exposure. Triage during the same business day.

## Roles

- Incident lead: owns timeline, severity, and coordination.
- Engineering lead: containment, recovery, and evidence preservation.
- Privacy/security owner: impact assessment, notification deadlines, and legal hold.
- Communications owner: customer and status updates.
- Executive approver: material external notifications and business decisions.

Production must configure `ADMIN_EMAILS`, `SECURITY_CONTACT_EMAIL`, and `PRIVACY_CONTACT_EMAIL` with monitored addresses.

## Response sequence

1. Open an incident record with UTC timestamps and preserve logs, job IDs, payment IDs, affected UIDs, and deployment revisions.
2. Contain: disable the affected route or worker, rotate exposed credentials, revoke sessions, and preserve forensic copies.
3. Assess affected people, data categories, regions, duration, and likely harm with legal/privacy owners.
4. Recover from a known-good revision; reconcile queued exports and payments idempotently; verify readiness and customer data isolation.
5. Run the India procedure below in parallel with containment. Assess other applicable reporting duties independently, including CERT-In, customer contracts and GDPR. Do not wait for recovery or a root cause before starting notifications.
6. Publish a blameless review with corrective owners and due dates.

## Notification template fields

Incident summary; discovery and containment times; affected systems and data; affected-user estimate; likely consequences; actions taken; customer actions; contact point; next update time.

Quarterly drills must cover restore, queue/worker loss, payment webhook loss, and credential compromise, with evidence recorded in `docs/DRILL_LOG.md`.

## India personal data breaches

Apply this workflow to suspected loss of availability, integrity or confidentiality, including a processor incident, at any severity. The privacy lead records which obligations are in force on the incident date. Use [DPDP Rules 1 and 7](https://www.meity.gov.in/static/uploads/2025/11/53450e6e5dc0bfa85ebd78686cadad39.pdf#page=26) and the [commencement notification](https://www.meity.gov.in/static/uploads/2025/11/c56ceae6c383460ca69577428d36828b.pdf). The scheduled Rule 7 start is May 2027. Exercise the procedure in advance. Check the official Board filing channel on the day.

1. The incident lead records the earliest time of awareness in UTC (T0), evidence source, affected services and processors, data classes, geographic scope and initial impact. Record the 72-hour deadline immediately, including weekends. Page the privacy lead and backup. Escalate to the executive on call immediately if neither responds. Absence of an approver must not delay a required notice.
2. Engineering isolates the exposure, preserves a restricted evidence copy, requests vendor timelines and compiles the affected-user list. Keep names, addresses, sample media and tokens out of chat and ordinary logs. Reconcile omissions as evidence develops.
3. Once aware of a breach subject to Rule 7, communications must notify **each affected person without delay**, in plain language via their registered address or account. Send separately. Log delivery, retry failures through another registered channel and update newly identified people promptly. A general status post alone is insufficient.
4. In parallel, the privacy lead notifies the **Data Protection Board of India without delay** through the official channel. Record the time, reference, receipt and any failed attempts. Escalate channel failures immediately. Send known facts and identify uncertainties.
5. The privacy lead files a **detailed report within 72 hours of T0**. If necessary, request more time in writing before the deadline. Keep the original deadline unless the Board grants an extension. Record the grant and revised deadline. Submit available findings on time and supplement them as needed.
6. Reconcile delivery totals against affected accounts. Record remaining risks, the next update and corrective owners. Store notices, filings, approvals, holds and receipts in the restricted incident record. Review holds at closure and resume normal expiry when lawful.

### Copy-ready notices

**Affected person** — “On [date/time and zone], [what happened] affected [your data and extent]. This may mean [likely consequences for you]. We have [actions completed] and are [actions underway]. Please [specific protective steps]. Contact [responsible person or team, business email and contact details] for help. We will update you [when/how].”

**Initial Board filing** — “[Operator, contact, incident ID, awareness time]. We identified [nature and extent] at [location/systems] during [time window]. The likely impact is [people, data and consequences]. [Known unknowns and immediate mitigation].”

**Detailed Board filing** — Include the updated initial description, sequence and circumstances, reasons and supporting findings, measures taken or proposed to reduce risk, findings about who caused the breach if known, recurrence prevention and a report on affected-person notices including channels, times, delivery counts, failures and retries. Separate confirmed facts from open questions.

## CERT-In reporting and logs

The incident lead and privacy/security owner assess the CERT-In reporting track at intake. For a covered operator and an incident listed in Annexure I, record when it was noticed or brought to the operator's attention. The reporting deadline is six hours from that time. File known facts through the current CERT-In reporting channel and supplement the report as more facts become available. Track its deadline and filing receipt separately from any Data Protection Board report. [CERT-In Directions](https://www.cert-in.org.in/PDF/CERT-In_Directions_70B_28.04.2022.pdf), [CERT-In FAQs](https://www.cert-in.org.in/PDF/FAQs_on_CyberSecurityDirections_May2022.pdf#page=15).

Verify the designated CERT-In point of contact, clock synchronization and retrieval of the applicable ICT logs before the release. The Directions specify 180 days of rolling retention and storage within Indian jurisdiction for covered logs. Map each relevant service, log category, effective retention period and storage location. Record gaps for the privacy/security owner, including logs held by infrastructure providers.

For the next drill, simulate a provider disclosure at 16:00 UTC on a Friday and mark it as both a reportable cyber incident and a Rule 7 breach. Expect immediate user and Board notices, CERT-In reporting by Friday at 22:00 UTC, and a detailed Board filing by Monday at 16:00 UTC absent an approved extension. Use fictional data and send nothing externally.
