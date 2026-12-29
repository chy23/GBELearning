/**
 * 個人小通知單快速登入連結編解碼工具（UTF-8 安全 Base64）。
 */

export interface QuickLoginCredentials {
  username: string;
  password: string;
}

function toBase64Url(text: string): string {
  const bytes = new TextEncoder().encode(text);
  let binary = '';
  for (const b of bytes) {
    binary += String.fromCharCode(b);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function fromBase64Url(encoded: string): string {
  const padded = encoded.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((encoded.length + 3) % 4);
  const binary = atob(padded);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return new TextDecoder().decode(bytes);
}

export function buildQuickLoginUrl(baseUrl: string, username: string, password: string): string {
  const cleanBase = baseUrl.split('?')[0].split('#')[0];
  const token = toBase64Url(JSON.stringify({ u: username.trim(), p: password }));
  return `${cleanBase}?ql=${encodeURIComponent(token)}`;
}

export function parseQuickLoginFromSearch(search: string): QuickLoginCredentials | null {
  const params = new URLSearchParams(search);
  const ql = params.get('ql');
  if (!ql) return null;
  try {
    const parsed = JSON.parse(fromBase64Url(ql)) as { u?: string; p?: string };
    if (typeof parsed.u === 'string' && typeof parsed.p === 'string' && parsed.u.trim()) {
      return { username: parsed.u.trim(), password: parsed.p };
    }
  } catch {
    return null;
  }
  return null;
}
