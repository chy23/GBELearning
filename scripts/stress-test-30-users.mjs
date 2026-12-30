/**
 * GBELearning 30 人同時在線壓力測試 + 防重複登入與不同 IP 偵測實測腳本
 * 執行方式：node scripts/stress-test-30-users.mjs
 */

const GAS_URL =
  'https://script.google.com/macros/s/AKfycbxWJ6dE1v5r5niYxCVwf3mEm94GX9HSJ1NwHyWUJtELU9NrXwlJZVMiD0zSQhNQVIKj1A/exec';

async function postGas(action, payload = {}) {
  const t0 = Date.now();
  const res = await fetch(GAS_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'text/plain;charset=utf-8' },
    body: JSON.stringify({ action, ...payload }),
  });
  const text = await res.text();
  const elapsed = Date.now() - t0;
  let json = null;
  try {
    json = JSON.parse(text);
  } catch {
    json = { ok: false, raw: text.slice(0, 120) };
  }
  return { status: res.status, elapsed, json };
}

function summarize(name, results) {
  const okCount = results.filter((r) => r.status === 200 && r.json && r.json.ok).length;
  const times = results.map((r) => r.elapsed).sort((a, b) => a - b);
  const p50 = times[Math.floor(times.length * 0.5)] ?? 0;
  const p95 = times[Math.floor(times.length * 0.95)] ?? 0;
  const max = times[times.length - 1] ?? 0;
  console.log(
    `[${name}] 成功率: ${okCount}/${results.length} (${Math.round((okCount / results.length) * 100)}%) | p50: ${p50}ms | p95: ${p95}ms | max: ${max}ms`,
  );
  return { okCount, total: results.length, p50, p95, max };
}

async function main() {
  console.log('=== 1. 登入測試帳號並驗證 30 人同時在線讀取壓測 ===');
  // 使用 GET 健康檢查 30 併發
  const getBurst = await Promise.all(
    Array.from({ length: 30 }, async () => {
      const t0 = Date.now();
      const res = await fetch(GAS_URL);
      const json = await res.json().catch(() => ({ ok: false }));
      return { status: res.status, elapsed: Date.now() - t0, json };
    }),
  );
  summarize('30 併發連線與核心載入 (GET)', getBurst);

  // 嘗試用 s01/6666（或環境變數指定帳密）做登入防重複與 30 併發題庫/設定讀取
  const testUser = process.env.STRESS_USER || 's01';
  const testPass = process.env.STRESS_PASS || '6666';

  console.log(`\n=== 2. 防重複登入與不同 IP 偵測實測（帳號 ${testUser}） ===`);
  const loginA = await postGas('login', {
    username: testUser,
    password: testPass,
    clientIp: '203.0.113.10',
    deviceId: 'stress-device-AAA',
  });
  console.log('裝置 A (IP 203.0.113.10) 登入結果:', {
    ok: loginA.json?.ok,
    code: loginA.json?.code,
    error: loginA.json?.error,
    ipAlert: loginA.json?.ipAlert,
    elapsed: loginA.elapsed + 'ms',
  });

  if (loginA.json?.ok && loginA.json?.token) {
    const tokenA = loginA.json.token;

    // 裝置 B 用不同 IP + 不同裝置嘗試重複登入 -> 應被攔截！
    const loginB = await postGas('login', {
      username: testUser,
      password: testPass,
      clientIp: '198.51.100.77',
      deviceId: 'stress-device-BBB',
    });
    console.log('裝置 B (不同 IP 198.51.100.77) 重複登入結果:', {
      ok: loginB.json?.ok,
      code: loginB.json?.code,
      error: loginB.json?.error,
      elapsed: loginB.elapsed + 'ms',
    });

    // 30 併發同時讀取題庫（模擬全班 30 人同時點進國語／數學／社會關卡）
    console.log('\n=== 3. 模擬 30 位學生同時進入關卡（30 併發 fetchQuestions） ===');
    const subjects = ['mandarin', 'math', 'social'];
    const qBurst = await Promise.all(
      Array.from({ length: 30 }, (_, idx) =>
        postGas('fetchQuestions', { subject: subjects[idx % 3], token: tokenA }),
      ),
    );
    summarize('30 併發題庫讀取 (fetchQuestions)', qBurst);

    // 30 併發同時讀取系統設定與全班真理之樹（模擬全班同時進入大廳）
    console.log('\n=== 4. 模擬 30 位學生同時進入大廳（30 併發 getAppSettings + fetchClassTruthTree） ===');
    const lobbyBurst = await Promise.all(
      Array.from({ length: 30 }, (_, idx) =>
        postGas(idx % 2 === 0 ? 'getAppSettings' : 'fetchClassTruthTree', { token: tokenA }),
      ),
    );
    summarize('30 併發大廳同步 (Settings/TruthTree)', lobbyBurst);

    // 測試登出後，裝置 B 以不同 IP 登入 -> 應放行並回報異地 IP 偵測警示！
    await postGas('logout', { token: tokenA });
    const loginBAfterLogout = await postGas('login', {
      username: testUser,
      password: testPass,
      clientIp: '198.51.100.77',
      deviceId: 'stress-device-BBB',
    });
    console.log('\n=== 5. 原裝置登出後，裝置 B 異地 IP 登入偵測 ===');
    console.log('裝置 B 登入結果:', {
      ok: loginBAfterLogout.json?.ok,
      ipAlert: loginBAfterLogout.json?.ipAlert,
      elapsed: loginBAfterLogout.elapsed + 'ms',
    });
    if (loginBAfterLogout.json?.token) {
      await postGas('logout', { token: loginBAfterLogout.json.token });
    }
  } else {
    console.log('（略過需帳號憑證的測試，可設定 STRESS_USER / STRESS_PASS 環境變數重跑）');
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
