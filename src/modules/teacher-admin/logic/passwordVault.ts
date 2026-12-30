/**
 * 教師專屬加密密碼保險箱（Web Crypto API: PBKDF2-SHA256 + AES-256-GCM）
 * - 僅將密文（salt + iv + ciphertext）存入 Google 試算表 AppConfig[teacher_password_vault_enc]
 * - 試算表端完全看不到明碼，且 GAS 嚴格限制僅 role === 'teacher' 才能讀取此設定鍵
 * - 保險箱密鑰只存於目前分頁 React 記憶體，關閉分頁即自動清除
 */

export const TEACHER_VAULT_KEY = 'teacher_password_vault_enc' as const;

export type PasswordVaultMap = Record<string, string>;

interface EncryptedVaultPayload {
  v: 1;
  salt: string;
  iv: string;
  data: string;
}

function bytesToBase64(bytes: Uint8Array): string {
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

function base64ToBytes(b64: string): Uint8Array {
  const binary = atob(b64);
  const out = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    out[i] = binary.charCodeAt(i);
  }
  return out;
}

async function deriveAesKey(passphrase: string, salt: Uint8Array): Promise<CryptoKey> {
  const enc = new TextEncoder();
  const baseKey = await crypto.subtle.importKey(
    'raw',
    enc.encode(passphrase),
    { name: 'PBKDF2' },
    false,
    ['deriveKey'],
  );
  return crypto.subtle.deriveKey(
    {
      name: 'PBKDF2',
      salt: salt as unknown as BufferSource,
      iterations: 100_000,
      hash: 'SHA-256',
    },
    baseKey,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt'],
  );
}

export async function encryptPasswordVault(
  map: PasswordVaultMap,
  passphrase: string,
): Promise<string> {
  const trimmed = passphrase.trim();
  if (!trimmed) throw new Error('請輸入保險箱密鑰');

  const salt = crypto.getRandomValues(new Uint8Array(16));
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const key = await deriveAesKey(trimmed, salt);
  const plaintext = new TextEncoder().encode(JSON.stringify(map));

  const cipherBuf = await crypto.subtle.encrypt(
    { name: 'AES-GCM', iv: iv as unknown as BufferSource },
    key,
    plaintext,
  );

  const payload: EncryptedVaultPayload = {
    v: 1,
    salt: bytesToBase64(salt),
    iv: bytesToBase64(iv),
    data: bytesToBase64(new Uint8Array(cipherBuf)),
  };
  return JSON.stringify(payload);
}

export async function decryptPasswordVault(
  encryptedJson: string,
  passphrase: string,
): Promise<{ ok: true; map: PasswordVaultMap } | { ok: false; error: string }> {
  const trimmed = passphrase.trim();
  if (!trimmed) return { ok: false, error: '請輸入保險箱密鑰' };

  try {
    const parsed = JSON.parse(encryptedJson) as Partial<EncryptedVaultPayload>;
    if (parsed.v !== 1 || !parsed.salt || !parsed.iv || !parsed.data) {
      return { ok: false, error: '保險箱資料格式無效' };
    }
    const salt = base64ToBytes(parsed.salt);
    const iv = base64ToBytes(parsed.iv);
    const cipherBytes = base64ToBytes(parsed.data);
    const key = await deriveAesKey(trimmed, salt);

    const plainBuf = await crypto.subtle.decrypt(
      { name: 'AES-GCM', iv: iv as unknown as BufferSource },
      key,
      cipherBytes as unknown as BufferSource,
    );
    const decoded = new TextDecoder().decode(plainBuf);
    const map = JSON.parse(decoded) as PasswordVaultMap;
    return { ok: true, map: map && typeof map === 'object' ? map : {} };
  } catch {
    return { ok: false, error: '密鑰錯誤或無法解密，請確認您輸入的保險箱密鑰是否正確！' };
  }
}
