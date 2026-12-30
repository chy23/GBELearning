/**
 * GBELearning — GAS 永久啟動器（只需貼上並部署這一次，以後永遠不用再新增部署作業！）
 *
 * 運作原理：
 * - 自動從你自己的 GitHub 倉庫抓取最新 `gas/core.js` 並快取 10 分鐘。
 * - 未來平台新增功能推送到 GitHub 後，你的試算表後端會自動更新，免手動複製貼上與重新部署。
 *
 * 首次設定（僅需做一次）：
 * 1. Google 試算表 → 擴充功能 → Apps Script → 貼上本檔案並儲存
 * 2. 上方函式選單選 `setupSheets` → 點「執行」並完成授權（會建立 6 個工作表與預設教師帳號）
 * 3. 右上角「部署 → 新增部署作業 → 網頁應用程式」
 *    - 執行身分：我
 *    - 誰可以存取：所有人
 * 4. 複製部署網址，貼到教師後台的 GAS 連線框（或 GitHub Variables 的 VITE_GAS_API_URL）
 */

const CONFIG = {
  REMOTE_CORE_URL: 'https://raw.githubusercontent.com/chy23/GBELearning/beta/gas/core.js',
  CACHE_KEY: 'GBE_REMOTE_CORE_V1',
  CACHE_SECONDS: 600, // 快取 10 分鐘，兼顧速度與自動更新
  ALLOW_SELF_REGISTER: false,
  PASSWORD_SALT: 'GBELearning_v1_Salt', // 建議改成只有老師知道的隨機字串
  SAVE_SCHEMA_VERSION: 2,
};

function getChunkedCoreCache_(cache, baseKey) {
  try {
    const countRaw = cache.get(baseKey + '_n');
    if (countRaw) {
      const n = Number(countRaw);
      if (n > 0 && n <= 20) {
        const keys = [];
        for (let i = 0; i < n; i++) keys.push(baseKey + '_' + i);
        const map = cache.getAll(keys);
        let joined = '';
        for (let i = 0; i < n; i++) {
          const part = map[keys[i]];
          if (typeof part !== 'string') return null;
          joined += part;
        }
        return joined;
      }
    }
    return cache.get(baseKey);
  } catch (e) {
    return null;
  }
}

function putChunkedCoreCache_(cache, baseKey, text, ttlSeconds) {
  try {
    const CHUNK_LEN = 30000; // 每段 ~30k 字元（即使全中文字也遠低於 GAS 100 KB 單鍵上限）
    if (text.length <= CHUNK_LEN) {
      cache.put(baseKey + '_n', '1', ttlSeconds);
      cache.put(baseKey + '_0', text, ttlSeconds);
      return;
    }
    const n = Math.ceil(text.length / CHUNK_LEN);
    const batch = {};
    batch[baseKey + '_n'] = String(n);
    for (let i = 0; i < n; i++) {
      batch[baseKey + '_' + i] = text.slice(i * CHUNK_LEN, (i + 1) * CHUNK_LEN);
    }
    cache.putAll(batch, ttlSeconds);
  } catch (e) {
    // 快取失敗時忽略，直接執行本次抓回的核心，不阻斷登入或操作
  }
}

function loadRemoteCore_(forceRefresh) {
  const cache = CacheService.getScriptCache();
  let code = forceRefresh ? null : getChunkedCoreCache_(cache, CONFIG.CACHE_KEY);

  if (!code) {
    const res = UrlFetchApp.fetch(CONFIG.REMOTE_CORE_URL + '?t=' + Date.now(), {
      muteHttpExceptions: true,
    });
    if (res.getResponseCode() !== 200) {
      throw new Error('無法從 GitHub 抓取最新 GAS 核心（HTTP ' + res.getResponseCode() + '）');
    }
    code = res.getContentText('UTF-8');
    putChunkedCoreCache_(cache, CONFIG.CACHE_KEY, code, CONFIG.CACHE_SECONDS);
  }

  const factory = new Function(
    'CONFIG',
    'SpreadsheetApp',
    'LockService',
    'Utilities',
    'ContentService',
    'Logger',
    'PropertiesService',
    code + '\nreturn { setupSheets: setupSheets, handlePost: handlePost, handleGet: handleGet };',
  );
  return factory(
    CONFIG,
    SpreadsheetApp,
    LockService,
    Utilities,
    ContentService,
    Logger,
    PropertiesService,
  );
}

/** 首次授權與初始化 6 個試算表分頁 */
function setupSheets() {
  // 顯式呼叫讓 GAS 靜態掃描自動要求 Google 試算表讀寫權限
  SpreadsheetApp.getActiveSpreadsheet();
  return loadRemoteCore_(true).setupSheets();
}

function doPost(e) {
  try {
    const body = JSON.parse((e && e.postData && e.postData.contents) || '{}');
    if (body.action === 'refreshRemote') {
      loadRemoteCore_(true);
      return ContentService.createTextOutput(
        JSON.stringify({ ok: true, message: '已從 GitHub 載入最新版 GAS 雲端核心！' }),
      ).setMimeType(ContentService.MimeType.JSON);
    }
    return loadRemoteCore_(false).handlePost(body);
  } catch (err) {
    return ContentService.createTextOutput(
      JSON.stringify({ ok: false, error: String(err) }),
    ).setMimeType(ContentService.MimeType.JSON);
  }
}

function doGet(e) {
  try {
    const force = Boolean(e && e.parameter && e.parameter.refresh === '1');
    return loadRemoteCore_(force).handleGet(e);
  } catch (err) {
    return ContentService.createTextOutput(
      JSON.stringify({ ok: false, error: String(err) }),
    ).setMimeType(ContentService.MimeType.JSON);
  }
}
