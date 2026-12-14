import { readFileSync } from 'node:fs';
import { afterAll, beforeAll, beforeEach, describe, it } from 'vitest';
import {
  assertFails,
  assertSucceeds,
  initializeTestEnvironment,
  type RulesTestEnvironment,
} from '@firebase/rules-unit-testing';
import { doc, getDoc, setDoc } from 'firebase/firestore';

let env: RulesTestEnvironment;

beforeAll(async () => {
  env = await initializeTestEnvironment({
    projectId: 'demo-starter',
    firestore: { rules: readFileSync('firestore.rules', 'utf8') },
  });
});

afterAll(async () => {
  await env.cleanup();
});

beforeEach(async () => {
  await env.clearFirestore();
  await env.withSecurityRulesDisabled(async (context) => {
    await setDoc(doc(context.firestore(), 'items/i1'), { title: 'Seed item' });
    await setDoc(doc(context.firestore(), 'adminOnly/a1'), { note: 'Seed' });
  });
});

describe('public collections', () => {
  it('lets an anonymous visitor read items', async () => {
    const db = env.unauthenticatedContext().firestore();
    await assertSucceeds(getDoc(doc(db, 'items/i1')));
  });

  it('refuses an anonymous write to items', async () => {
    const db = env.unauthenticatedContext().firestore();
    await assertFails(setDoc(doc(db, 'items/i2'), { title: 'Injected' }));
  });

  it('refuses a signed-in user without the admin claim', async () => {
    const db = env.authenticatedContext('user-1').firestore();
    await assertFails(setDoc(doc(db, 'items/i2'), { title: 'Injected' }));
  });

  it('lets an admin write items', async () => {
    const db = env.authenticatedContext('owner', { admin: true }).firestore();
    await assertSucceeds(setDoc(doc(db, 'items/i2'), { title: 'Owner item' }));
  });
});

describe('admin-only collections', () => {
  it('refuses an anonymous read of adminOnly', async () => {
    const db = env.unauthenticatedContext().firestore();
    await assertFails(getDoc(doc(db, 'adminOnly/a1')));
  });

  it('lets an admin read adminOnly', async () => {
    const db = env.authenticatedContext('owner', { admin: true }).firestore();
    await assertSucceeds(getDoc(doc(db, 'adminOnly/a1')));
  });
});

describe('unlisted paths', () => {
  it('refuses reads and writes under an unlisted collection, even for admin', async () => {
    const db = env.authenticatedContext('owner', { admin: true }).firestore();
    await assertFails(getDoc(doc(db, 'unlisted/x1')));
    await assertFails(setDoc(doc(db, 'unlisted/x1'), { v: 1 }));
  });
});
