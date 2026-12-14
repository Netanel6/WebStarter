// @vitest-environment node
import { describe, expect, it } from 'vitest';
import {
  buildPatchRequest,
  toFirestoreFields,
  toFirestoreValue,
} from '../../scripts/migration/write-document-fields.mjs';

describe('toFirestoreValue', () => {
  it('maps JS values to Firestore REST value types', () => {
    expect(toFirestoreValue('hi')).toEqual({ stringValue: 'hi' });
    expect(toFirestoreValue(true)).toEqual({ booleanValue: true });
    expect(toFirestoreValue(null)).toEqual({ nullValue: null });
    expect(toFirestoreValue(3)).toEqual({ integerValue: '3' });
    expect(toFirestoreValue(2.5)).toEqual({ doubleValue: 2.5 });
    expect(toFirestoreValue(['a', 1])).toEqual({
      arrayValue: { values: [{ stringValue: 'a' }, { integerValue: '1' }] },
    });
  });

  it('rejects values Firestore cannot store', () => {
    expect(() => toFirestoreValue(Number.NaN)).toThrow('Non-finite');
    expect(() => toFirestoreValue(() => 1)).toThrow('Unsupported');
  });
});

describe('toFirestoreFields', () => {
  it('nests objects as maps', () => {
    expect(toFirestoreFields({ links: { whatsapp: 'x' } })).toEqual({
      links: { mapValue: { fields: { whatsapp: { stringValue: 'x' } } } },
    });
  });
});

describe('buildPatchRequest', () => {
  it('lists every written field in updateMask and encodes the document path', () => {
    const request = buildPatchRequest({
      project: 'my-project',
      docPath: 'siteSettings/landing page',
      fields: { title: 'Hello', order: 2 },
    });
    expect(request.url).toBe(
      'https://firestore.googleapis.com/v1/projects/my-project/databases/(default)/documents/siteSettings/landing%20page' +
        '?updateMask.fieldPaths=title&updateMask.fieldPaths=order',
    );
    expect(request.names).toEqual(['title', 'order']);
    expect(JSON.parse(request.body)).toEqual({
      fields: { title: { stringValue: 'Hello' }, order: { integerValue: '2' } },
    });
  });

  it('refuses an empty payload', () => {
    expect(() =>
      buildPatchRequest({ project: 'p', docPath: 'a/b', fields: {} }),
    ).toThrow('No fields');
  });
});
