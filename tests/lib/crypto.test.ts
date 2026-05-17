import { describe, it, expect } from 'vitest';
import { encrypt, decrypt, createSession, verifySession } from '../../src/lib/crypto';

const TEST_SECRET = 'a'.repeat(64);

describe('encrypt / decrypt', () => {
  it('round-trips a string', () => {
    const plaintext = 'gho_abc123tokenvalue';
    const ciphertext = encrypt(plaintext, TEST_SECRET);
    expect(ciphertext).not.toBe(plaintext);
    expect(decrypt(ciphertext, TEST_SECRET)).toBe(plaintext);
  });

  it('produces different ciphertexts for the same input', () => {
    const plaintext = 'same-input';
    const a = encrypt(plaintext, TEST_SECRET);
    const b = encrypt(plaintext, TEST_SECRET);
    expect(a).not.toBe(b);
  });

  it('throws on tampered ciphertext', () => {
    const ciphertext = encrypt('secret', TEST_SECRET);
    const tampered = ciphertext.slice(0, -2) + 'ff';
    expect(() => decrypt(tampered, TEST_SECRET)).toThrow();
  });
});

describe('createSession / verifySession', () => {
  it('creates a verifiable session token', () => {
    const token = createSession(42, TEST_SECRET);
    expect(verifySession(token, TEST_SECRET)).toBe(42);
  });

  it('rejects a tampered token', () => {
    const token = createSession(42, TEST_SECRET);
    const tampered = token.replace(/\d+/, '99');
    expect(verifySession(tampered, TEST_SECRET)).toBeNull();
  });

  it('rejects garbage input', () => {
    expect(verifySession('not-a-token', TEST_SECRET)).toBeNull();
  });
});
