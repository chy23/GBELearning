/**
 * GBELearning — Google Apps Script 後端 API（專為 25 人以內單一班級最佳化）
 *
 * 使用方式：
 * 1. 開啟一個新的 Google 試算表 → 擴充功能 → Apps Script
 * 2. 將本檔案全部貼上並儲存
 * 3. 在上方函式下拉選單選擇 `setupSheets` 並點選「執行」（首次授權後會自動建立 6 個工作表）
 * 4. 點選右上角「部署」→「新增部署作業」→ 類型選「網頁應用程式」
 *    - 執行身分：我
 *    - 誰可以存取：所有人
 * 5. 複製部署後的網址，貼到前端專案 `.env` 的 `VITE_GAS_API_URL`
 */

const CONFIG = {
  ALLOW_SELF_REGISTER: false, // 關閉學生自助註冊，統一由老師在教師後台建帳
  PASSWORD_SALT: 'GBELearning_v1_Salt', // 建議部署前改成只有老師知道的隨機字串
  SAVE_SCHEMA_VERSION: 2,
};

const SHEETS = {
  USERS: 'Users',
  PROGRESS: 'PlayerProgress',
  Q_MANDARIN: 'Questions_Mandarin',
  Q_MATH: 'Questions_Math',
  Q_SOCIAL: 'Questions_Social',
  LOGS: 'AnswerLogs',
};

/**
 * 一鍵初始化 6 個工作表與示範帳號（teacher / 1234）
 */
function setupSheets() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();

  ensureSheet_(ss, SHEETS.USERS, [
    'user_id', 'role', 'username', 'password_hash', 'display_name', 'seat_no', 'created_at', 'last_login',
  ]);

  ensureSheet_(ss, SHEETS.PROGRESS, [
    'user_id', 'schema_version', 'level', 'exp', 'coins',
    'badges_json', 'avatar_json', 'equipment_json', 'inventory_json',
    'pets_json', 'mounts_json', 'island_json', 'updated_at',
    'wrong_book_json', 'daily_battle_json',
  ]);

  const questionHeaders = [
    'id', 'unit', 'type', 'stem', 'zhuyin_json', 'image_url',
    'option_a', 'option_b', 'option_c', 'option_d',
    'answer', 'explanation', 'difficulty', 'accepted_answers',
  ];
  ensureSheet_(ss, SHEETS.Q_MANDARIN, questionHeaders);
  ensureSheet_(ss, SHEETS.Q_MATH, questionHeaders);
  ensureSheet_(ss, SHEETS.Q_SOCIAL, questionHeaders);

  ensureSheet_(ss, SHEETS.LOGS, [
    'log_id', 'user_id', 'subject', 'question_id',
    'selected_answer', 'is_correct', 'time_spent_sec', 'created_at',
  ]);

  // 若尚無老師帳號，自動建立一組預設老師帳號 (teacher / 1234)
  const usersSheet = ss.getSheetByName(SHEETS.USERS);
  if (usersSheet.getLastRow() === 1) {
    const now = new Date().toISOString();
    const teacherId = 'teacher-01';
    usersSheet.appendRow([
      teacherId,
      'teacher',
      'teacher',
      hashPassword_('1234'),
      '班導師',
      '',
      now,
      now,
    ]);
    saveProgressRow_(ss, createDefaultProgress_(teacherId));
  }

  Logger.log('GBELearning 6 個工作表初始化完成！預設老師帳號：teacher / 密碼：1234');
}

function doPost(e) {
  try {
    const body = JSON.parse(e.postData.contents || '{}');
    const action = body.action;

    switch (action) {
      case 'login':
        return jsonResponse_(handleLogin_(body));
      case 'register':
        return jsonResponse_(handleRegister_(body));
      case 'loadProgress':
        return jsonResponse_(handleLoadProgress_(body));
      case 'saveProgress':
        return jsonResponse_(handleSaveProgress_(body));
      case 'fetchQuestions':
        return jsonResponse_(handleFetchQuestions_(body));
      case 'appendAnswerLogs':
        return jsonResponse_(handleAppendAnswerLogs_(body));
      case 'fetchClassSummary':
        return jsonResponse_(handleFetchClassSummary_(body));
      case 'batchCreateStudents':
        return jsonResponse_(handleBatchCreateStudents_(body));
      case 'updateTeacherCredentials':
        return jsonResponse_(handleUpdateTeacherCredentials_(body));
      default:
        return jsonResponse_({ ok: false, error: '未知的 API 指令：' + action });
    }
  } catch (err) {
    return jsonResponse_({ ok: false, error: String(err) });
  }
}

function doGet() {
  return jsonResponse_({ ok: true, service: 'GBELearning GAS API', status: 'running' });
}

/* ==================== 帳號與登入 ==================== */

function handleLogin_(body) {
  const username = String(body.username || '').trim();
  const password = String(body.password || '');
  if (!username || !password) {
    return { ok: false, error: '請輸入帳號與密碼' };
  }

  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sheet = ss.getSheetByName(SHEETS.USERS);
  const rows = sheet.getDataRange().getValues();
  const targetHash = hashPassword_(password);

  for (let i = 1; i < rows.length; i++) {
    const row = rows[i];
    const storedUsername = String(row[2]).trim();
    const storedPass = String(row[3]).trim();
    // 支援老師在試算表直接輸入明碼密碼，或系統產生的 SHA-256 雜湊
    const passwordMatch = storedPass === targetHash || storedPass === password;
    if (storedUsername === username && passwordMatch) {
      const now = new Date().toISOString();
      sheet.getRange(i + 1, 8).setValue(now);

      const user = {
        userId: String(row[0]),
        role: String(row[1]) === 'teacher' ? 'teacher' : 'student',
        username: storedUsername,
        displayName: String(row[4]),
        seatNo: String(row[5] || ''),
        lastLogin: now,
      };
      const progress = loadProgressRow_(ss, user.userId) || createDefaultProgress_(user.userId);
      const token = makeSessionToken_(user.userId, user.role);
      return { ok: true, token: token, user: user, progress: progress };
    }
  }

  return { ok: false, error: '帳號或密碼錯誤，請再確認一次' };
}

function handleRegister_(body) {
  if (!CONFIG.ALLOW_SELF_REGISTER) {
    return { ok: false, error: '老師目前關閉自助註冊，請向老師領取帳號密碼' };
  }

  const username = String(body.username || '').trim();
  const password = String(body.password || '');
  const displayName = String(body.displayName || '').trim() || username;
  const seatNo = String(body.seatNo || '').trim();

  if (!username || !password) {
    return { ok: false, error: '請填寫帳號與密碼' };
  }

  return withLock_(function () {
    const ss = SpreadsheetApp.getActiveSpreadsheet();
    const sheet = ss.getSheetByName(SHEETS.USERS);
    const rows = sheet.getDataRange().getValues();

    for (let i = 1; i < rows.length; i++) {
      if (String(rows[i][2]).trim() === username) {
        return { ok: false, error: '這個帳號已經有人使用了，請換一個帳號' };
      }
    }

    const userId = 'stu-' + Date.now();
    const now = new Date().toISOString();
    sheet.appendRow([
      userId,
      'student',
      username,
      hashPassword_(password),
      displayName,
      seatNo,
      now,
      now,
    ]);

    const progress = createDefaultProgress_(userId);
    saveProgressRow_(ss, progress);

    const user = {
      userId: userId,
      role: 'student',
      username: username,
      displayName: displayName,
      seatNo: seatNo,
      lastLogin: now,
    };
    const token = makeSessionToken_(userId, 'student');
    return { ok: true, token: token, user: user, progress: progress };
  });
}

/* ==================== 學生進度讀寫（含排隊鎖定） ==================== */

function handleLoadProgress_(body) {
  const session = verifyToken_(body.token);
  if (!session) return { ok: false, error: '登入憑證無效，請重新登入' };

  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const progress = loadProgressRow_(ss, session.userId) || createDefaultProgress_(session.userId);
  return { ok: true, progress: progress };
}

function handleSaveProgress_(body) {
  const session = verifyToken_(body.token);
  if (!session) return { ok: false, error: '登入憑證無效，請重新登入' };
  if (!body.progress || body.progress.userId !== session.userId) {
    return { ok: false, error: '無權限修改他人進度' };
  }

  return withLock_(function () {
    const ss = SpreadsheetApp.getActiveSpreadsheet();
    saveProgressRow_(ss, body.progress);
    return { ok: true };
  });
}

/* ==================== 題庫與作答紀錄 ==================== */

function handleFetchQuestions_(body) {
  const map = {
    mandarin: SHEETS.Q_MANDARIN,
    math: SHEETS.Q_MATH,
    social: SHEETS.Q_SOCIAL,
  };
  const sheetName = map[body.subject];
  if (!sheetName) return { ok: false, error: '無效的領域：' + body.subject };

  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sheet = ss.getSheetByName(sheetName);
  const rows = sheet.getDataRange().getValues();
  const questions = [];

  for (let i = 1; i < rows.length; i++) {
    const r = rows[i];
    if (!r[0] || !r[3]) continue;
    const options = [r[6], r[7], r[8], r[9]].map(String).filter(function (v) { return v.trim() !== ''; });
    questions.push({
      id: String(r[0]),
      subject: body.subject,
      unit: String(r[1] || '綜合單元'),
      type: String(r[2] || 'choice'),
      stem: String(r[3]),
      zhuyinTokens: safeParseJson_(r[4], undefined),
      imageUrl: String(r[5] || '') || undefined,
      options: options,
      answer: String(r[10]),
      explanation: String(r[11] || ''),
      difficulty: Number(r[12]) || 1,
      acceptedAnswers: r[13] ? String(r[13]).split('|').map(function (s) { return s.trim(); }).filter(Boolean) : undefined,
    });
  }

  return { ok: true, questions: questions };
}

function handleAppendAnswerLogs_(body) {
  const session = verifyToken_(body.token);
  if (!session) return { ok: false, error: '登入憑證無效' };
  const logs = Array.isArray(body.logs) ? body.logs : [];
  if (logs.length === 0) return { ok: true };

  return withLock_(function () {
    const ss = SpreadsheetApp.getActiveSpreadsheet();
    const sheet = ss.getSheetByName(SHEETS.LOGS);
    const values = logs.map(function (l) {
      return [
        String(l.logId || 'log-' + Date.now()),
        session.userId,
        String(l.subject || ''),
        String(l.questionId || ''),
        String(l.selectedAnswer || ''),
        Boolean(l.isCorrect),
        Number(l.timeSpentSec || 0),
        String(l.createdAt || new Date().toISOString()),
      ];
    });
    sheet.getRange(sheet.getLastRow() + 1, 1, values.length, 8).setValues(values);
    return { ok: true };
  });
}

function handleFetchClassSummary_(body) {
  const session = verifyToken_(body.token);
  if (!session || session.role !== 'teacher') {
    return { ok: false, error: '僅限老師檢視全班報表' };
  }

  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const users = ss.getSheetByName(SHEETS.USERS).getDataRange().getValues().slice(1);
  const progressRows = ss.getSheetByName(SHEETS.PROGRESS).getDataRange().getValues().slice(1);
  const logs = ss.getSheetByName(SHEETS.LOGS).getDataRange().getValues().slice(1);

  const progressMap = {};
  progressRows.forEach(function (r) {
    progressMap[String(r[0])] = r;
  });

  const summary = users
    .filter(function (u) { return String(u[1]) !== 'teacher'; })
    .map(function (u) {
      const uid = String(u[0]);
      const p = progressMap[uid];
      const userLogs = logs.filter(function (l) { return String(l[1]) === uid; });
      const correct = userLogs.filter(function (l) { return l[5] === true || String(l[5]) === 'TRUE'; }).length;
      return {
        userId: uid,
        username: String(u[2]),
        displayName: String(u[4]),
        seatNo: String(u[5] || ''),
        level: p ? Number(p[2]) : 1,
        coins: p ? Number(p[4]) : 0,
        totalAnswered: userLogs.length,
        correctRate: userLogs.length ? Math.round((correct / userLogs.length) * 100) : 0,
        updatedAt: p ? String(p[12]) : '',
      };
    });

  return { ok: true, rows: summary };
}

/**
 * 老師後台批次在試算表建立學生帳號與初始進度
 */
function handleBatchCreateStudents_(body) {
  const session = verifyToken_(body.token);
  if (!session || session.role !== 'teacher') {
    return { ok: false, createdCount: 0, skippedUsernames: [], error: '僅限老師建立學生帳號' };
  }
  const students = Array.isArray(body.students) ? body.students : [];
  if (students.length === 0) {
    return { ok: true, createdCount: 0, skippedUsernames: [] };
  }

  return withLock_(function () {
    const ss = SpreadsheetApp.getActiveSpreadsheet();
    const usersSheet = ss.getSheetByName(SHEETS.USERS);
    const existingRows = usersSheet.getDataRange().getValues();
    const existingUsernames = {};
    for (let i = 1; i < existingRows.length; i++) {
      existingUsernames[String(existingRows[i][2]).trim()] = true;
    }

    const skipped = [];
    let createdCount = 0;
    const now = new Date().toISOString();

    for (let j = 0; j < students.length; j++) {
      const s = students[j];
      const username = String(s.username || '').trim();
      const password = String(s.password || '').trim();
      const displayName = String(s.displayName || '').trim() || username;
      const seatNo = String(s.seatNo || '').trim();
      if (!username || !password) continue;

      if (existingUsernames[username]) {
        skipped.push(username);
        continue;
      }

      const userId = 'stu-' + Date.now() + '-' + createdCount;
      usersSheet.appendRow([
        userId,
        'student',
        username,
        hashPassword_(password),
        displayName,
        seatNo,
        now,
        '',
      ]);
      saveProgressRow_(ss, createDefaultProgress_(userId));
      existingUsernames[username] = true;
      createdCount++;
    }

    return { ok: true, createdCount: createdCount, skippedUsernames: skipped };
  });
}

/**
 * 老師於後台修改教師登入帳號與密碼，加密寫回 Google 試算表 Users 分頁
 */
function handleUpdateTeacherCredentials_(body) {
  const session = verifyToken_(body.token);
  if (!session || session.role !== 'teacher') {
    return { ok: false, error: '僅限教師修改後台帳密' };
  }
  const newUsername = String(body.newUsername || '').trim();
  const newPassword = String(body.newPassword || '').trim();
  if (!newUsername || !newPassword) {
    return { ok: false, error: '新帳號與新密碼皆不可為空' };
  }

  return withLock_(function () {
    const ss = SpreadsheetApp.getActiveSpreadsheet();
    const sheet = ss.getSheetByName(SHEETS.USERS);
    const rows = sheet.getDataRange().getValues();
    for (let i = 1; i < rows.length; i++) {
      if (String(rows[i][0]) === session.userId) {
        sheet.getRange(i + 1, 3).setValue(newUsername);
        sheet.getRange(i + 1, 4).setValue(hashPassword_(newPassword));
        return { ok: true };
      }
    }
    return { ok: false, error: '找不到對應的教師帳號列' };
  });
}

/* ==================== 內部工具函式 ==================== */

function ensureSheet_(ss, name, headers) {
  let sheet = ss.getSheetByName(name);
  if (!sheet) {
    sheet = ss.insertSheet(name);
  }
  if (sheet.getLastRow() === 0) {
    sheet.appendRow(headers);
    sheet.setFrozenRows(1);
    sheet.getRange(1, 1, 1, headers.length).setFontWeight('bold').setBackground('#E0F2FE');
  }
  return sheet;
}

function loadProgressRow_(ss, userId) {
  const sheet = ss.getSheetByName(SHEETS.PROGRESS);
  const rows = sheet.getDataRange().getValues();
  for (let i = 1; i < rows.length; i++) {
    if (String(rows[i][0]) === userId) {
      const r = rows[i];
      const fallback = createDefaultProgress_(userId);
      return {
        schemaVersion: Number(r[1]) || CONFIG.SAVE_SCHEMA_VERSION,
        userId: userId,
        level: Number(r[2]) || 1,
        exp: Number(r[3]) || 0,
        coins: Number(r[4]) || 0,
        badges: safeParseJson_(r[5], fallback.badges),
        avatar: safeParseJson_(r[6], fallback.avatar),
        equipment: safeParseJson_(r[7], fallback.equipment),
        inventoryIds: safeParseJson_(r[8], fallback.inventoryIds),
        pets: safeParseJson_(r[9], fallback.pets),
        mounts: safeParseJson_(r[10], fallback.mounts),
        island: safeParseJson_(r[11], fallback.island),
        updatedAt: String(r[12] || new Date().toISOString()),
        wrongBook: safeParseJson_(r[13], fallback.wrongBook),
        dailyBattleCounts: safeParseJson_(r[14], fallback.dailyBattleCounts),
      };
    }
  }
  return null;
}

function saveProgressRow_(ss, progress) {
  const sheet = ss.getSheetByName(SHEETS.PROGRESS);
  const rows = sheet.getDataRange().getValues();
  const rowData = [
    progress.userId,
    progress.schemaVersion || CONFIG.SAVE_SCHEMA_VERSION,
    progress.level || 1,
    progress.exp || 0,
    progress.coins || 0,
    JSON.stringify(progress.badges || { mandarin: 0, math: 0, social: 0 }),
    JSON.stringify(progress.avatar || {}),
    JSON.stringify(progress.equipment || {}),
    JSON.stringify(progress.inventoryIds || []),
    JSON.stringify(progress.pets || []),
    JSON.stringify(progress.mounts || []),
    JSON.stringify(progress.island || { themeId: 'sunny_meadow', comfortScore: 0, placements: [] }),
    new Date().toISOString(),
    JSON.stringify(progress.wrongBook || {}),
    JSON.stringify(progress.dailyBattleCounts || {}),
  ];

  for (let i = 1; i < rows.length; i++) {
    if (String(rows[i][0]) === progress.userId) {
      sheet.getRange(i + 1, 1, 1, rowData.length).setValues([rowData]);
      return;
    }
  }
  sheet.appendRow(rowData);
}

function createDefaultProgress_(userId) {
  return {
    schemaVersion: CONFIG.SAVE_SCHEMA_VERSION,
    userId: userId,
    level: 1,
    exp: 0,
    coins: 100,
    badges: { mandarin: 0, math: 0, social: 0 },
    avatar: {
      skinColor: '#FDE2C4',
      hairStyle: 'short_bob',
      hairColor: '#3B2F2F',
      eyeStyle: 'bright',
      mouthStyle: 'smile',
      outfitId: 'starter_tunic',
      outfitPrimaryColor: '#38BDF8',
      outfitSecondaryColor: '#FBBF24',
      outfitPattern: 'none',
    },
    equipment: { weaponId: null, armorId: null, accessoryId: null },
    inventoryIds: ['starter_tunic'],
    pets: [],
    mounts: [],
    island: { themeId: 'sunny_meadow', comfortScore: 0, placements: [] },
    wrongBook: {},
    dailyBattleCounts: {},
    updatedAt: new Date().toISOString(),
  };
}

function withLock_(fn) {
  const lock = LockService.getScriptLock();
  lock.waitLock(15000);
  try {
    return fn();
  } finally {
    lock.releaseLock();
  }
}

function hashPassword_(plain) {
  const bytes = Utilities.computeDigest(
    Utilities.DigestAlgorithm.SHA_256,
    CONFIG.PASSWORD_SALT + ':' + plain,
    Utilities.Charset.UTF_8,
  );
  return bytes.map(function (b) {
    const v = (b < 0 ? b + 256 : b).toString(16);
    return v.length === 1 ? '0' + v : v;
  }).join('');
}

function makeSessionToken_(userId, role) {
  const payload = userId + '|' + role;
  const sig = hashPassword_(payload).slice(0, 16);
  return Utilities.base64EncodeWebSafe(payload + '|' + sig);
}

function verifyToken_(token) {
  if (!token) return null;
  try {
    const decoded = Utilities.newBlob(Utilities.base64DecodeWebSafe(String(token))).getDataAsString();
    const parts = decoded.split('|');
    if (parts.length !== 3) return null;
    const expectedSig = hashPassword_(parts[0] + '|' + parts[1]).slice(0, 16);
    if (parts[2] !== expectedSig) return null;
    return { userId: parts[0], role: parts[1] };
  } catch (e) {
    return null;
  }
}

function safeParseJson_(value, fallback) {
  if (!value) return fallback;
  try {
    return JSON.parse(String(value));
  } catch (e) {
    return fallback;
  }
}

function jsonResponse_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}
