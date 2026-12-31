/**
 * 個人小通知單快速登入連結編解碼工具（UTF-8 安全 Base64）。
 * 支援選配附帶 GAS 試算表網址，讓學生在全新電腦掃碼時自動連線老師的試算表！
 */

export interface QuickLoginCredentials {
  username: string;
  password: string;
  gasUrl?: string;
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

const GAS_EXEC_PREFIX = 'https://script.google.com/macros/s/';
const GAS_EXEC_SUFFIX = '/exec';

export function buildQuickLoginUrl(
  baseUrl: string,
  username: string,
  password: string,
  gasUrl?: string,
  defaultBuiltInGasUrl?: string,
): string {
  const cleanBase = baseUrl.split('?')[0].split('#')[0];
  const payload: { u: string; p: string; g?: string; gd?: string } = {
    u: username.trim(),
    p: password,
  };
  const trimmedGas = gasUrl?.trim() ?? '';
  const trimmedDefault = defaultBuiltInGasUrl?.trim() ?? '';
  // 若目前 GAS 網址與網站內建預設相同，省略不塞進 QR Code，大幅降低 QR 密度、秒掃成功！
  if (trimmedGas && trimmedGas !== trimmedDefault) {
    if (trimmedGas.startsWith(GAS_EXEC_PREFIX) && trimmedGas.endsWith(GAS_EXEC_SUFFIX)) {
      payload.gd = trimmedGas.slice(GAS_EXEC_PREFIX.length, -GAS_EXEC_SUFFIX.length);
    } else {
      payload.g = trimmedGas;
    }
  }
  const token = toBase64Url(JSON.stringify(payload));
  return `${cleanBase}?ql=${encodeURIComponent(token)}`;
}

export function parseQuickLoginFromSearch(search: string): QuickLoginCredentials | null {
  const params = new URLSearchParams(search);
  const ql = params.get('ql');
  if (!ql) return null;
  try {
    const parsed = JSON.parse(fromBase64Url(ql)) as {
      u?: string;
      p?: string;
      g?: string;
      gd?: string;
    };
    if (typeof parsed.u === 'string' && typeof parsed.p === 'string' && parsed.u.trim()) {
      const reconstructedGas =
        typeof parsed.gd === 'string' && parsed.gd.trim()
          ? `${GAS_EXEC_PREFIX}${parsed.gd.trim()}${GAS_EXEC_SUFFIX}`
          : typeof parsed.g === 'string' && parsed.g.trim()
            ? parsed.g.trim()
            : undefined;
      return {
        username: parsed.u.trim(),
        password: parsed.p,
        gasUrl: reconstructedGas,
      };
    }
  } catch {
    return null;
  }
  return null;
}
