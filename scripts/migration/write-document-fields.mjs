// Writes only the named fields of one Firestore document, through the REST API.
// Other fields in the document are left alone (updateMask). Dry run by default.
//
// Usage (dry run):
//   node scripts/migration/write-document-fields.mjs --project my-project \
//     --doc siteSettings/landingPage --file content.json
// Usage (write, after the owner approves the dry-run output):
//   ACCESS_TOKEN=$(gcloud auth print-access-token) node scripts/migration/write-document-fields.mjs \
//     --project my-project --doc siteSettings/landingPage --file content.json --apply
//
// content.json is a plain JSON object. Only its top-level keys are written.

import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

export function toFirestoreValue(value) {
  if (value === null) return { nullValue: null };
  if (typeof value === 'string') return { stringValue: value };
  if (typeof value === 'boolean') return { booleanValue: value };
  if (typeof value === 'number') {
    if (!Number.isFinite(value)) throw new Error(`Non-finite number: ${value}`);
    return Number.isInteger(value)
      ? { integerValue: String(value) }
      : { doubleValue: value };
  }
  if (Array.isArray(value)) {
    return { arrayValue: { values: value.map(toFirestoreValue) } };
  }
  if (typeof value === 'object') {
    return { mapValue: { fields: toFirestoreFields(value) } };
  }
  throw new Error(`Unsupported value type: ${typeof value}`);
}

export function toFirestoreFields(object) {
  return Object.fromEntries(
    Object.entries(object).map(([key, value]) => [
      key,
      toFirestoreValue(value),
    ]),
  );
}

// Builds the PATCH URL. Each field is listed in updateMask, so Firestore does not
// remove fields that are not in the payload.
export function buildPatchRequest({ project, docPath, fields }) {
  const names = Object.keys(fields);
  if (names.length === 0) throw new Error('No fields to write.');
  const mask = names
    .map((name) => `updateMask.fieldPaths=${encodeURIComponent(name)}`)
    .join('&');
  const url =
    `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(project)}` +
    `/databases/(default)/documents/${docPath.split('/').map(encodeURIComponent).join('/')}` +
    `?${mask}`;
  return {
    url,
    body: JSON.stringify({ fields: toFirestoreFields(fields) }),
    names,
  };
}

function parseArgs(argv) {
  const args = { apply: false };
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === '--apply') args.apply = true;
    else if (arg.startsWith('--')) {
      args[arg.slice(2)] = argv[i + 1];
      i += 1;
    }
  }
  return args;
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  for (const required of ['project', 'doc', 'file']) {
    if (!args[required]) throw new Error(`Missing --${required}`);
  }
  if (!args.doc.includes('/') || args.doc.split('/').length % 2 !== 0) {
    throw new Error(
      '--doc must name a document, for example siteSettings/landingPage',
    );
  }
  const fields = JSON.parse(readFileSync(args.file, 'utf8'));
  const request = buildPatchRequest({
    project: args.project,
    docPath: args.doc,
    fields,
  });

  console.log(`Document: ${args.doc} (project ${args.project})`);
  console.log(
    `Fields to write (others are left alone): ${request.names.join(', ')}`,
  );
  if (!args.apply) {
    console.log('Dry run. Nothing was written. Add --apply to write.');
    return;
  }
  const token = process.env.ACCESS_TOKEN;
  if (!token) throw new Error('Set ACCESS_TOKEN to write.');
  const response = await fetch(request.url, {
    method: 'PATCH',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: request.body,
  });
  if (!response.ok) {
    throw new Error(
      `Firestore returned ${response.status}: ${await response.text()}`,
    );
  }
  console.log(`Wrote ${request.names.length} fields.`);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  main().catch((error) => {
    console.error(error.message);
    process.exit(1);
  });
}
