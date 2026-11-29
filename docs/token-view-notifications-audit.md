# Token view notification review

Notifications represent successful token redemptions in the application. Viewer names and companies are optional, self-reported strings, distinct from the recipient labels assigned by the candidate. They do not verify a viewer's identity or prove that a resume was read. Notifications are created atomically with the view increment, with a deterministic token-and-view-number ID. Only the candidate can read their notifications or mark them read.

New token fields are optional for compatibility with existing schema-version-2 records. A supplied start timestamp must precede expiry, and both client validation and rules deny access before the start. Recipient names are limited to 200 characters. Token counts continue increasing when the limit is unlimited.

## Verification

`npm test`, `npm run build`, and `npm run test:security` pass. The Firestore emulator compiles the rules and exercises:

- Scheduled token and share reads denied to guests, while owner access remains available.
- Reversed date ranges, oversized recipient names, and incorrect company types rejected.
- Anonymous and named notification creation accepted with matching atomic count updates, including combined resume and portfolio tokens.
- Notification creation without a count update, replay, mismatched owner, incorrect count, oversized name, incorrect type, forged timestamp, and extra fields rejected.
- Guest and other-user notification reads, list queries, and updates rejected; owner-filtered queries and marking read accepted.
- Notification content immutable even for the owner.
- Existing isolation, concurrent limited redemption, revoked and expired access, approval and output-version checks continue passing.

Visual browser verification was unavailable because the browser runtime reported no available browsers. Changes have not been deployed.

## Assessment

```json
{
  "score": 4,
  "summary": "Changed fields and notification writes have bounded validation and owner-private reads; existing client-counting limitations remain.",
  "findings": [
    {
      "check": "Business logic vs. rules",
      "severity": "minor",
      "issue": "As in the existing Spark architecture, a bearer can directly read an authorized share without using the application redemption flow. View counts and notifications cover application redemptions rather than every possible direct read.",
      "recommendation": "If every read must be counted, serve redemptions through a trusted backend and deny direct public document reads."
    }
  ]
}
```
