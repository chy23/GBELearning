import { describe, expect, it } from 'vitest';
import { decryptPasswordVault, encryptPasswordVault } from './passwordVault';

describe('teacher-admin/logic/passwordVault (AES-256-GCM)', () => {
  it('encrypts and decrypts student password map with matching passphrase', async () => {
    const sample = { s01: 'ab12cd', s02: 'xy98zw' };
    const ciphertext = await encryptPasswordVault(sample, 'my-secret-teacher-key');
    expect(ciphertext).not.toContain('ab12cd');
    expect(ciphertext).not.toContain('xy98zw');

    const res = await decryptPasswordVault(ciphertext, 'my-secret-teacher-key');
    expect(res.ok).toBe(true);
    if (res.ok) {
      expect(res.map).toEqual(sample);
    }
  });

  it('rejects wrong passphrase cleanly', async () => {
    const ciphertext = await encryptPasswordVault({ s01: 'ab12cd' }, 'correct-key');
    const res = await decryptPasswordVault(ciphertext, 'wrong-key');
    expect(res.ok).toBe(false);
  });
});
