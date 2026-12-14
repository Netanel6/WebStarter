---
name: firebase-data-rules
description: Firestore and Storage data model, security rules, emulator tests and Firebase Hosting deploy for a Firebase-backed site. Use before changing collections, rules, Storage paths, hosting or deploy config.
---

# Firebase data and rules (template)

This is a template. Replace the placeholders with the project's own collections, and delete the parts that do not apply. Keep the rules of this skill even when the collections change.

## Find the source of truth first

- Data types and invariants: the project's domain folder (for example `domain/` types and an invariants file).
- Rules: `firestore.rules`, `storage.rules`. Hosting: `firebase.json`. Deploy: `.github/workflows/`.
- Project context: the project's docs file that lists which content lives in Firestore.

## Access model (default)

- Public read only for collections the public site shows. Mark each one in the rules with a comment.
- Writes need a custom claim (for example `admin`). The public web app never writes. Set the claim once on the owner's account.
- Anything not listed is denied by default. Keep the final `match` deny-all implicit, and do not add wildcard writes.
- Admin-only helper collections (for example a slug reservation index) are not readable by the public site.

## Data model rules

- The document id is the identity. Never key logic by a display name.
- Store Storage paths in Firestore, not full download URLs. Build URLs in one function.
- Prefer one field per concept; mark legacy fields and ignore them in new code.
- Money and quantities: store whole units or integer minor units, and say which in the type.

## Storage

- Public read for images only if the site shows them publicly. Write only for admin, and restrict `contentType` (for example `image/*`).
- Set a maximum size in the rules. A rule without a size limit is an open item to record, not a default.

## Testing

- Test rules with an emulator suite (for example `npm run test:rules`) before deploying rules. Cover: public read allowed, anonymous write denied, non-admin write denied, admin write allowed, unlisted path denied.
- Tests must not touch production. Use the emulator project id, not the real one.

## Writes and deploy

- One-off data scripts default to a dry run. They write only with an explicit `--apply` flag, after the owner approves the plan.
- Hosting deploy must run after the project's checks pass. Gate the deploy job on the check job, so a failing build never reaches the `live` channel.
- Keep project ids and secret names in repository or environment variables, not hardcoded in workflows, when the project allows it.

## Never

- Do not commit service account keys, admin SDK credentials, or `.env*` files.
- Do not put the Firebase web API key in docs as if it were a secret. It is public by design, but its referrer restriction is a separate step in the cloud console. Verify it there; do not assume it is set.
