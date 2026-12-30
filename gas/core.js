/**
 * GBELearning — GAS 雲端自動載入核心（由 gas/Code.gs 自動從 GitHub 抓取執行）
 * 分頁與欄位名稱統一採「中文在前、英文在後」格式，並相容舊版英文分頁無痛升級。
 */

const SHEET_DEFS = {
  USERS: {
    name: '帳號與權限 (Users)',
    legacy: 'Users',
    headers: [
      '使用者編號 (user_id)',
      '身分角色 (role)',
      '登入帳號 (username)',
      '密碼雜湊 (password_hash)',
      '姓名暱稱 (display_name)',
      '座號 (seat_no)',
      '建立時間 (created_at)',
      '最後登入 (last_login)',
    ],
  },
  PROGRESS: {
    name: '學生進度總表 (PlayerProgress)',
    legacy: 'PlayerProgress',
    headers: [
      '使用者編號 (user_id)',
      '存檔版本 (schema_version)',
      '等級 (level)',
      '經驗值 (exp)',
      '金幣 (coins)',
      '三科徽章 (badges_json)',
      '主角外觀 (avatar_json)',
      '裝備欄位 (equipment_json)',
      '背包道具 (inventory_json)',
      '寵物資料 (pets_json)',
      '坐騎資料 (mounts_json)',
      '小島佈局 (island_json)',
      '更新時間 (updated_at)',
      '錯題本 (wrong_book_json)',
      '每日挑戰數 (daily_battle_json)',
      '樓層進度 (floors_json)',
      '職業 (hero_class)',
      '技能與轉職 (skills_json)',
    ],
  },
  Q_MANDARIN: {
    name: '國語題庫 (Questions_Mandarin)',
    legacy: 'Questions_Mandarin',
    headers: [
      '題號 (id)',
      '單元 (unit)',
      '題型 (type)',
      '題目內容 (stem)',
      '注音資料 (zhuyin_json)',
      '圖片網址 (image_url)',
      '選項A (option_a)',
      '選項B (option_b)',
      '選項C (option_c)',
      '選項D (option_d)',
      '標準答案 (answer)',
      '錯題說明 (explanation)',
      '難度 (difficulty)',
      '簡答同義詞 (accepted_answers)',
      '出版社 (publisher)',
      '年級學期 (grade_semester)',
      '題庫包名稱 (pack_name)',
    ],
  },
  Q_MATH: {
    name: '數學題庫 (Questions_Math)',
    legacy: 'Questions_Math',
    headers: [
      '題號 (id)',
      '單元 (unit)',
      '題型 (type)',
      '題目內容 (stem)',
      '注音資料 (zhuyin_json)',
      '圖片網址 (image_url)',
      '選項A (option_a)',
      '選項B (option_b)',
      '選項C (option_c)',
      '選項D (option_d)',
      '標準答案 (answer)',
      '錯題說明 (explanation)',
      '難度 (difficulty)',
      '簡答同義詞 (accepted_answers)',
      '出版社 (publisher)',
      '年級學期 (grade_semester)',
      '題庫包名稱 (pack_name)',
    ],
  },
  Q_SOCIAL: {
    name: '社會題庫 (Questions_Social)',
    legacy: 'Questions_Social',
    headers: [
      '題號 (id)',
      '單元 (unit)',
      '題型 (type)',
      '題目內容 (stem)',
      '注音資料 (zhuyin_json)',
      '圖片網址 (image_url)',
      '選項A (option_a)',
      '選項B (option_b)',
      '選項C (option_c)',
      '選項D (option_d)',
      '標準答案 (answer)',
      '錯題說明 (explanation)',
      '難度 (difficulty)',
      '簡答同義詞 (accepted_answers)',
      '出版社 (publisher)',
      '年級學期 (grade_semester)',
      '題庫包名稱 (pack_name)',
    ],
  },
  LOGS: {
    name: '作答紀錄 (AnswerLogs)',
    legacy: 'AnswerLogs',
    headers: [
      '紀錄編號 (log_id)',
      '使用者編號 (user_id)',
      '領域 (subject)',
      '題號 (question_id)',
      '學生答案 (selected_answer)',
      '是否答對 (is_correct)',
      '作答秒數 (time_spent_sec)',
      '作答時間 (created_at)',
    ],
  },
  APP_CONFIG: {
    name: '系統設定 (AppConfig)',
    legacy: 'AppConfig',
    headers: ['設定鍵 (key)', '設定值 (value)', '更新時間 (updated_at)'],
  },
};

function setupSheets() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();

  ensureSheet_(ss, SHEET_DEFS.USERS);
  ensureSheet_(ss, SHEET_DEFS.PROGRESS);
  ensureSheet_(ss, SHEET_DEFS.Q_MANDARIN);
  ensureSheet_(ss, SHEET_DEFS.Q_MATH);
  ensureSheet_(ss, SHEET_DEFS.Q_SOCIAL);
  ensureSheet_(ss, SHEET_DEFS.LOGS);
  ensureSheet_(ss, SHEET_DEFS.APP_CONFIG);

  const usersSheet = getSheet_(ss, SHEET_DEFS.USERS);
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

  Logger.log('GBELearning 6 個中英雙語工作表初始化完成！');
}

function handlePost(body) {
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
    case 'importQuestions':
      return jsonResponse_(handleImportQuestions_(body));
    case 'batchTagQuestions':
      return jsonResponse_(handleBatchTagQuestions_(body));
    case 'deleteQuestionPack':
      return jsonResponse_(handleDeleteQuestionPack_(body));
    case 'upgradeBilingualHeaders':
      return jsonResponse_(handleUpgradeBilingualHeaders_(body));
    case 'fetchStudentSnapshot':
      return jsonResponse_(handleFetchStudentSnapshot_(body));
    case 'getAppSettings':
      return jsonResponse_(handleGetAppSettings_(body));
    case 'saveAppSettings':
      return jsonResponse_(handleSaveAppSettings_(body));
    case 'fetchClassTruthTree':
      return jsonResponse_(handleFetchClassTruthTree_(body));
    case 'updateStudentPasswords':
      return jsonResponse_(handleUpdateStudentPasswords_(body));
    case 'fetchClassWrongStats':
      return jsonResponse_(handleFetchClassWrongStats_(body));
    default:
      return jsonResponse_({ ok: false, error: '未知的 API 指令：' + action });
  }
}

function handleGet() {
  return jsonResponse_({
    ok: true,
    service: 'GBELearning GAS Cloud Core',
    version: '2.1-bilingual',
    status: 'running',
  });
}

function handleUpgradeBilingualHeaders_(body) {
  const session = verifyToken_(body.token);
  if (!session || session.role !== 'teacher') {
    return { ok: false, error: '僅限教師執行試算表標題升級' };
  }
  return withLock_(function () {
    setupSheets();
    return { ok: true, message: '已將 6 個工作表與欄位標題全面更新為「中文 (English)」格式！' };
  });
}

function handleFetchStudentSnapshot_(body) {
  const session = verifyToken_(body.token);
  if (!session || session.role !== 'teacher') {
    return { ok: false, error: '僅限教師模擬檢視學生畫面' };
  }
  const targetUserId = String(body.targetUserId || '').trim();
  if (!targetUserId) {
    return { ok: false, error: '缺少學生使用者編號 (targetUserId)' };
  }

  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sheet = getSheet_(ss, SHEET_DEFS.USERS);
  const rows = sheet.getDataRange().getValues();
  for (let i = 1; i < rows.length; i++) {
    const row = rows[i];
    if (String(row[0]) === targetUserId) {
      const user = {
        userId: String(row[0]),
        role: 'student',
        username: String(row[2]),
        displayName: String(row[4]),
        seatNo: String(row[5] || ''),
        lastLogin: String(row[7] || ''),
      };
      const progress = loadProgressRow_(ss, targetUserId) || createDefaultProgress_(targetUserId);
      return { ok: true, user: user, progress: progress };
    }
  }
  return { ok: false, error: '找不到該學生資料' };
}

function handleGetAppSettings_(body) {
  const session = verifyToken_(body.token);
  if (!session) return { ok: false, settings: {}, error: '登入憑證無效' };
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sheet = getSheet_(ss, SHEET_DEFS.APP_CONFIG);
  const rows = sheet.getDataRange().getValues();
  const settings = {};
  for (let i = 1; i < rows.length; i++) {
    const k = String(rows[i][0] || '').trim();
    if (k && k.indexOf('_internal_') !== 0) settings[k] = String(rows[i][1] || '');
  }
  return { ok: true, settings: settings };
}

function handleSaveAppSettings_(body) {
  const session = verifyToken_(body.token);
  if (!session || session.role !== 'teacher') {
    return { ok: false, error: '僅限教師修改系統設定' };
  }
  const incoming = body.settings && typeof body.settings === 'object' ? body.settings : {};
  const keys = Object.keys(incoming).filter(function (k) {
    return k && k.indexOf('_internal_') !== 0;
  });
  if (keys.length === 0) return { ok: true };

  return withLock_(function () {
    const ss = SpreadsheetApp.getActiveSpreadsheet();
    const sheet = getSheet_(ss, SHEET_DEFS.APP_CONFIG);
    const rows = sheet.getDataRange().getValues();
    const keyRowMap = {};
    for (let i = 1; i < rows.length; i++) {
      const k = String(rows[i][0] || '').trim();
      if (k) keyRowMap[k] = i + 1;
    }
    const now = new Date().toISOString();
    for (let j = 0; j < keys.length; j++) {
      const k = keys[j];
      const v = String(incoming[k] || '').trim();
      if (keyRowMap[k]) {
        sheet.getRange(keyRowMap[k], 1, 1, 3).setValues([[k, v, now]]);
      } else {
        sheet.appendRow([k, v, now]);
      }
    }
    return { ok: true };
  });
}

/* ==================== 帳號與登入 ==================== */

function handleLogin_(body) {
  const username = String(body.username || '').trim();
  const password = String(body.password || '');
  if (!username || !password) {
    return { ok: false, error: '請輸入帳號與密碼' };
  }

  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sheet = getSheet_(ss, SHEET_DEFS.USERS);
  const rows = sheet.getDataRange().getValues();
  const targetHash = hashPassword_(password);

  for (let i = 1; i < rows.length; i++) {
    const row = rows[i];
    const storedUsername = String(row[2]).trim();
    const storedPass = String(row[3]).trim();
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
    return { ok: false, error: '請由老師於教師後台建立學生帳號' };
  }

  const username = String(body.username || '').trim();
  const password = String(body.password || '');
  const displayName = String(body.displayName || '').trim() || username;
  const seatNo = String(body.seatNo || '').trim();
  if (!username || !password) return { ok: false, error: '請填寫帳號與密碼' };

  return withLock_(function () {
    const ss = SpreadsheetApp.getActiveSpreadsheet();
    const sheet = getSheet_(ss, SHEET_DEFS.USERS);
    const rows = sheet.getDataRange().getValues();
    for (let i = 1; i < rows.length; i++) {
      if (String(rows[i][2]).trim() === username) {
        return { ok: false, error: '這個帳號已經有人使用了' };
      }
    }
    const userId = 'stu-' + Date.now();
    const now = new Date().toISOString();
    sheet.appendRow([userId, 'student', username, hashPassword_(password), displayName, seatNo, now, now]);
    const progress = createDefaultProgress_(userId);
    saveProgressRow_(ss, progress);
    return {
      ok: true,
      token: makeSessionToken_(userId, 'student'),
      user: { userId: userId, role: 'student', username: username, displayName: displayName, seatNo: seatNo, lastLogin: now },
      progress: progress,
    };
  });
}

/* ==================== 學生進度讀寫 ==================== */

function handleLoadProgress_(body) {
  const session = verifyToken_(body.token);
  if (!session) return { ok: false, error: '登入憑證無效，請重新登入' };
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  return { ok: true, progress: loadProgressRow_(ss, session.userId) || createDefaultProgress_(session.userId) };
}

function handleSaveProgress_(body) {
  const session = verifyToken_(body.token);
  if (!session) return { ok: false, error: '登入憑證無效，請重新登入' };
  if (!body.progress || body.progress.userId !== session.userId) {
    return { ok: false, error: '無權限修改他人進度' };
  }
  return withLock_(function () {
    const ss = SpreadsheetApp.getActiveSpreadsheet();
    const existing = loadProgressRow_(ss, session.userId);
    const incoming = body.progress;

    // 伺服器端防竄改檢核：
    // 1. 已正式轉職鎖定（classLocked === true）後，禁止再更改職業或解除鎖定
    if (existing && existing.classLocked) {
      incoming.classLocked = true;
      incoming.heroClass = existing.heroClass;
    }
    // 2. 限制單次存檔異常數值暴增（防 DevTools 封包竄改）
    const prevCoins = existing ? Number(existing.coins || 0) : 100;
    const prevLevel = existing ? Number(existing.level || 1) : 1;
    const nextCoins = Math.max(0, Number(incoming.coins || 0));
    const nextLevel = Math.max(1, Math.min(99, Math.floor(Number(incoming.level || 1))));
    if (nextCoins - prevCoins > 25000) {
      return { ok: false, error: '偵測到異常金幣變動，已拒絕寫入' };
    }
    if (nextLevel - prevLevel > 10) {
      return { ok: false, error: '偵測到異常等級變動，已拒絕寫入' };
    }
    incoming.coins = nextCoins;
    incoming.level = nextLevel;

    saveProgressRow_(ss, incoming);
    return { ok: true };
  });
}

/* ==================== 題庫與作答紀錄 ==================== */

function handleFetchQuestions_(body) {
  const session = verifyToken_(body.token);
  if (!session) {
    return { ok: false, error: '請先登入後再讀取題庫' };
  }
  const map = {
    mandarin: SHEET_DEFS.Q_MANDARIN,
    math: SHEET_DEFS.Q_MATH,
    social: SHEET_DEFS.Q_SOCIAL,
  };
  const def = map[body.subject];
  if (!def) return { ok: false, error: '無效的領域：' + body.subject };

  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sheet = getSheet_(ss, def);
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
      publisher: r[14] ? String(r[14]).trim() || undefined : undefined,
      gradeSemester: r[15] ? String(r[15]).trim() || undefined : undefined,
      packName: r[16] ? String(r[16]).trim() || undefined : undefined,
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
    const sheet = getSheet_(ss, SHEET_DEFS.LOGS);
    const values = logs.map(function (l) {
      return [
        sanitizeCell_(String(l.logId || 'log-' + Date.now())),
        session.userId,
        sanitizeCell_(String(l.subject || '')),
        sanitizeCell_(String(l.questionId || '')),
        sanitizeCell_(String(l.selectedAnswer || '')),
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
  const users = getSheet_(ss, SHEET_DEFS.USERS).getDataRange().getValues().slice(1);
  const progressRows = getSheet_(ss, SHEET_DEFS.PROGRESS).getDataRange().getValues().slice(1);
  const logs = getSheet_(ss, SHEET_DEFS.LOGS).getDataRange().getValues().slice(1);

  const progressMap = {};
  progressRows.forEach(function (r) { progressMap[String(r[0])] = r; });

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

function handleBatchCreateStudents_(body) {
  const session = verifyToken_(body.token);
  if (!session || session.role !== 'teacher') {
    return { ok: false, createdCount: 0, skippedUsernames: [], error: '僅限老師建立學生帳號' };
  }
  const students = Array.isArray(body.students) ? body.students : [];
  if (students.length === 0) return { ok: true, createdCount: 0, skippedUsernames: [] };

  return withLock_(function () {
    const ss = SpreadsheetApp.getActiveSpreadsheet();
    const usersSheet = getSheet_(ss, SHEET_DEFS.USERS);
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
        sanitizeCell_(username),
        hashPassword_(password),
        sanitizeCell_(displayName),
        sanitizeCell_(seatNo),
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

function handleUpdateTeacherCredentials_(body) {
  const session = verifyToken_(body.token);
  if (!session || session.role !== 'teacher') {
    return { ok: false, error: '僅限教師修改後台帳密' };
  }
  const newUsername = String(body.newUsername || '').trim();
  const newPassword = String(body.newPassword || '').trim();
  if (!newUsername || !newPassword) return { ok: false, error: '新帳號與新密碼皆不可為空' };

  return withLock_(function () {
    const ss = SpreadsheetApp.getActiveSpreadsheet();
    const sheet = getSheet_(ss, SHEET_DEFS.USERS);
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

function handleImportQuestions_(body) {
  const session = verifyToken_(body.token);
  if (!session || session.role !== 'teacher') {
    return { ok: false, importedCount: 0, error: '僅限教師匯入雲端題庫' };
  }
  const map = {
    mandarin: SHEET_DEFS.Q_MANDARIN,
    math: SHEET_DEFS.Q_MATH,
    social: SHEET_DEFS.Q_SOCIAL,
  };
  const def = map[body.subject];
  if (!def) return { ok: false, importedCount: 0, error: '無效的領域：' + body.subject };

  const questions = Array.isArray(body.questions) ? body.questions : [];
  const mode = body.mode === 'replace' ? 'replace' : 'append';
  if (questions.length === 0) return { ok: true, importedCount: 0 };

  return withLock_(function () {
    const ss = SpreadsheetApp.getActiveSpreadsheet();
    const sheet = getSheet_(ss, def);

    const existingIds = {};
    if (mode === 'replace') {
      const lastRow = sheet.getLastRow();
      if (lastRow > 1) {
        sheet.deleteRows(2, lastRow - 1);
      }
    } else {
      const existingRows = sheet.getDataRange().getValues();
      for (let i = 1; i < existingRows.length; i++) {
        existingIds[String(existingRows[i][0]).trim()] = true;
      }
    }

    const toWrite = [];
    for (let j = 0; j < questions.length; j++) {
      const q = questions[j];
      const qid = String(q.id || ('Q-' + Date.now() + '-' + j)).trim();
      if (mode === 'append' && existingIds[qid]) continue;
      const opts = Array.isArray(q.options) ? q.options : [];
      toWrite.push([
        sanitizeCell_(qid),
        sanitizeCell_(String(q.unit || '綜合單元')),
        sanitizeCell_(String(q.type || 'choice')),
        sanitizeCell_(String(q.stem || '')),
        q.zhuyinTokens ? JSON.stringify(q.zhuyinTokens) : '',
        sanitizeCell_(String(q.imageUrl || '')),
        sanitizeCell_(String(opts[0] || '')),
        sanitizeCell_(String(opts[1] || '')),
        sanitizeCell_(String(opts[2] || '')),
        sanitizeCell_(String(opts[3] || '')),
        sanitizeCell_(String(q.answer || '')),
        sanitizeCell_(String(q.explanation || '')),
        Number(q.difficulty || 1),
        sanitizeCell_(Array.isArray(q.acceptedAnswers) ? q.acceptedAnswers.join('|') : ''),
        sanitizeCell_(String(q.publisher || '').trim()),
        sanitizeCell_(String(q.gradeSemester || '').trim()),
        sanitizeCell_(String(q.packName || '').trim()),
      ]);
      existingIds[qid] = true;
    }

    if (toWrite.length > 0) {
      sheet.getRange(sheet.getLastRow() + 1, 1, toWrite.length, 17).setValues(toWrite);
    }

    return { ok: true, importedCount: toWrite.length };
  });
}

function handleBatchTagQuestions_(body) {
  const session = verifyToken_(body.token);
  if (!session || session.role !== 'teacher') {
    return { ok: false, updatedCount: 0, error: '僅限教師補標題庫來源' };
  }
  const map = {
    mandarin: SHEET_DEFS.Q_MANDARIN,
    math: SHEET_DEFS.Q_MATH,
    social: SHEET_DEFS.Q_SOCIAL,
  };
  const def = map[body.subject];
  if (!def) return { ok: false, updatedCount: 0, error: '無效的領域：' + body.subject };

  const publisher = sanitizeCell_(String(body.publisher || '').trim());
  const gradeSemester = sanitizeCell_(String(body.gradeSemester || '').trim());
  const packName = sanitizeCell_(String(body.packName || '').trim());
  const onlyUntagged = body.onlyUntagged !== false;

  return withLock_(function () {
    const ss = SpreadsheetApp.getActiveSpreadsheet();
    const sheet = getSheet_(ss, def);
    // 確保第 15～17 欄標題已存在
    sheet.getRange(1, 1, 1, def.headers.length).setValues([def.headers]);
    const lastRow = sheet.getLastRow();
    if (lastRow <= 1) return { ok: true, updatedCount: 0 };

    const range = sheet.getRange(2, 15, lastRow - 1, 3);
    const metaValues = range.getValues();
    let updatedCount = 0;

    for (let i = 0; i < metaValues.length; i++) {
      const curPub = String(metaValues[i][0] || '').trim();
      const curGrade = String(metaValues[i][1] || '').trim();
      const curPack = String(metaValues[i][2] || '').trim();
      const isUntagged = !curPub && !curGrade && !curPack;

      if (!onlyUntagged || isUntagged) {
        metaValues[i][0] = publisher || curPub;
        metaValues[i][1] = gradeSemester || curGrade;
        metaValues[i][2] = packName || curPack;
        updatedCount += 1;
      }
    }

    if (updatedCount > 0) {
      range.setValues(metaValues);
    }
    return { ok: true, updatedCount: updatedCount };
  });
}

function handleDeleteQuestionPack_(body) {
  const session = verifyToken_(body.token);
  if (!session || session.role !== 'teacher') {
    return { ok: false, deletedCount: 0, error: '僅限教師刪除題庫包' };
  }
  const map = {
    mandarin: SHEET_DEFS.Q_MANDARIN,
    math: SHEET_DEFS.Q_MATH,
    social: SHEET_DEFS.Q_SOCIAL,
  };
  const def = map[body.subject];
  if (!def) return { ok: false, deletedCount: 0, error: '無效的領域：' + body.subject };

  const targetPack = String(body.packName || '').trim();
  if (!targetPack) return { ok: false, deletedCount: 0, error: '缺少題庫包名稱' };

  return withLock_(function () {
    const ss = SpreadsheetApp.getActiveSpreadsheet();
    const sheet = getSheet_(ss, def);
    const rows = sheet.getDataRange().getValues();
    let deletedCount = 0;
    // 由下往上刪除避免列索引位移
    for (let i = rows.length - 1; i >= 1; i--) {
      const rowPack = String(rows[i][16] || '').trim() || '未分類預設題庫';
      if (rowPack === targetPack) {
        sheet.deleteRow(i + 1);
        deletedCount += 1;
      }
    }
    return { ok: true, deletedCount: deletedCount };
  });
}

/* ==================== 內部工具函式 ==================== */

function getSheet_(ss, def) {
  return ss.getSheetByName(def.name) || ss.getSheetByName(def.legacy) || ensureSheet_(ss, def);
}

function ensureSheet_(ss, def) {
  let sheet = ss.getSheetByName(def.name);
  if (!sheet && def.legacy) {
    const legacySheet = ss.getSheetByName(def.legacy);
    if (legacySheet) {
      legacySheet.setName(def.name);
      sheet = legacySheet;
    }
  }
  if (!sheet) {
    sheet = ss.insertSheet(def.name);
  }
  if (sheet.getLastRow() === 0) {
    sheet.appendRow(def.headers);
  } else {
    sheet.getRange(1, 1, 1, def.headers.length).setValues([def.headers]);
  }
  sheet.setFrozenRows(1);
  sheet.getRange(1, 1, 1, def.headers.length).setFontWeight('bold').setBackground('#E0F2FE');
  return sheet;
}

function getActiveStoryProfileId_(ss) {
  try {
    const sheet = getSheet_(ss, SHEET_DEFS.APP_CONFIG);
    const rows = sheet.getDataRange().getValues();
    for (let i = 1; i < rows.length; i++) {
      if (String(rows[i][0] || '').trim() === 'active_story_profile_id') {
        const val = String(rows[i][1] || '').trim();
        return val || 'default';
      }
    }
  } catch (e) {
    // ignore
  }
  return 'default';
}

function getProgressRowKey_(userId, profileId) {
  const pid = String(profileId || 'default').trim();
  if (!pid || pid === 'default') return String(userId);
  return String(userId) + '::' + pid;
}

function loadProgressRow_(ss, userId) {
  const sheet = getSheet_(ss, SHEET_DEFS.PROGRESS);
  const rows = sheet.getDataRange().getValues();
  const profileId = getActiveStoryProfileId_(ss);
  const rowKey = getProgressRowKey_(userId, profileId);
  for (let i = 1; i < rows.length; i++) {
    if (String(rows[i][0]) === rowKey) {
      const r = rows[i];
      const fallback = createDefaultProgress_(userId);
      const skillsObj = safeParseJson_(r[17], {});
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
        floors: safeParseJson_(r[15], fallback.floors),
        heroClass: String(r[16] || fallback.heroClass),
        classLocked: Boolean(skillsObj.classLocked),
        skillLevels: skillsObj.skillLevels || {},
        spentSkillPoints: Number(skillsObj.spentSkillPoints || 0),
      };
    }
  }
  return null;
}

function saveProgressRow_(ss, progress) {
  const sheet = getSheet_(ss, SHEET_DEFS.PROGRESS);
  const rows = sheet.getDataRange().getValues();
  const profileId = getActiveStoryProfileId_(ss);
  const rowKey = getProgressRowKey_(progress.userId, profileId);
  const skillsPayload = {
    classLocked: Boolean(progress.classLocked),
    skillLevels: progress.skillLevels || {},
    spentSkillPoints: Number(progress.spentSkillPoints || 0),
  };
  const rowData = [
    rowKey,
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
    JSON.stringify(progress.floors || { mandarin: 1, math: 1, social: 1, demon: 1 }),
    String(progress.heroClass || 'swordsman'),
    JSON.stringify(skillsPayload),
  ];

  for (let i = 1; i < rows.length; i++) {
    if (String(rows[i][0]) === rowKey) {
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
    heroClass: 'swordsman',
    level: 1,
    exp: 0,
    coins: 100,
    badges: { mandarin: 0, math: 0, social: 0 },
    floors: { mandarin: 1, math: 1, social: 1, demon: 1 },
    avatar: {
      skinColor: '#FFE0C4',
      hairStyle: 'fluffy_short',
      hairColor: '#3B2C35',
      eyeStyle: 'sparkle',
      eyeColor: '#2563EB',
      mouthStyle: 'smile',
      outfitId: 'adventurer_cape',
      outfitPrimaryColor: '#38BDF8',
      outfitSecondaryColor: '#FBBF24',
      outfitPattern: 'stars',
    },
    equipment: { weaponId: 'star_wand', armorId: null, accessoryId: null },
    inventoryIds: ['adventurer_cape'],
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

/** 防止 Google 試算表公式注入（=、+、-、@ 開頭加上單引號跳脫） */
function sanitizeCell_(value) {
  const str = String(value == null ? '' : value);
  if (!str) return '';
  if (/^[=+\-@\t\r]/.test(str)) {
    return "'" + str;
  }
  return str;
}

/** 取得每個試算表獨一無二的隨機 Token 簽章密鑰（自動生成並永久保存，絕不外洩於公開倉庫） */
function getTokenSecret_() {
  try {
    if (typeof PropertiesService !== 'undefined' && PropertiesService) {
      const props = PropertiesService.getScriptProperties();
      let sec = props.getProperty('GBE_TOKEN_SECRET');
      if (!sec) {
        sec = Utilities.getUuid() + '-' + Utilities.getUuid();
        props.setProperty('GBE_TOKEN_SECRET', sec);
      }
      return sec;
    }
  } catch (e) {
    // fallback to hidden AppConfig row
  }
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sheet = getSheet_(ss, SHEET_DEFS.APP_CONFIG);
  const rows = sheet.getDataRange().getValues();
  for (let i = 1; i < rows.length; i++) {
    if (String(rows[i][0] || '').trim() === '_internal_token_secret' && rows[i][1]) {
      return String(rows[i][1]).trim();
    }
  }
  const generated = Utilities.getUuid() + '-' + Utilities.getUuid();
  sheet.appendRow(['_internal_token_secret', generated, new Date().toISOString()]);
  return generated;
}

function signTokenPayload_(payload) {
  const secret = getTokenSecret_();
  const bytes = Utilities.computeDigest(
    Utilities.DigestAlgorithm.SHA_256,
    secret + ':' + payload,
    Utilities.Charset.UTF_8,
  );
  return bytes
    .map(function (b) {
      const v = (b < 0 ? b + 256 : b).toString(16);
      return v.length === 1 ? '0' + v : v;
    })
    .join('')
    .slice(0, 24);
}

const SESSION_TTL_MS = 12 * 60 * 60 * 1000; // 12 小時有效

function makeSessionToken_(userId, role) {
  const exp = Date.now() + SESSION_TTL_MS;
  const payload = userId + '|' + role + '|' + exp;
  const sig = signTokenPayload_(payload);
  return Utilities.base64EncodeWebSafe(payload + '|' + sig);
}

function verifyToken_(token) {
  if (!token) return null;
  try {
    const decoded = Utilities.newBlob(Utilities.base64DecodeWebSafe(String(token))).getDataAsString();
    const parts = decoded.split('|');
    if (parts.length !== 4) return null;
    const exp = Number(parts[2]);
    if (!exp || Date.now() > exp) return null;
    const payload = parts[0] + '|' + parts[1] + '|' + parts[2];
    const expectedSig = signTokenPayload_(payload);
    if (parts[3] !== expectedSig) return null;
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

/**
 * 全班「點亮真理之樹」共同進度彙整 API（任一登入學生／教師皆可讀取，不含個資）
 * 依 user_id 取最高進度列，加總全班守望者已淨化關卡數與點亮階段。
 */
function handleFetchClassTruthTree_(body) {
  const session = verifyToken_(body.token);
  if (!session) {
    return { ok: false, error: '登入憑證無效' };
  }
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sheet = getSheet_(ss, SHEET_DEFS.PROGRESS);
  const rows = sheet.getDataRange().getValues();

  const bestByUser = {};
  for (let i = 1; i < rows.length; i++) {
    const uid = String(rows[i][0] || '').trim();
    if (!uid || uid.indexOf('teacher') === 0) continue;
    const floors = safeParseJson_(rows[i][15], { mandarin: 1, math: 1, social: 1, demon: 1 });
    const cleared =
      Math.max(0, Number(floors.mandarin || 1) - 1) +
      Math.max(0, Number(floors.math || 1) - 1) +
      Math.max(0, Number(floors.social || 1) - 1) +
      Math.max(0, Number(floors.demon || 1) - 1);
    const level = Number(rows[i][2] || 1);
    const prev = bestByUser[uid];
    if (!prev || cleared > prev.cleared || (cleared === prev.cleared && level > prev.level)) {
      bestByUser[uid] = { cleared: cleared, level: level };
    }
  }

  const userIds = Object.keys(bestByUser);
  const activeGuardians = userIds.length;
  let totalFloorsCleared = 0;
  for (let j = 0; j < userIds.length; j++) {
    totalFloorsCleared += bestByUser[userIds[j]].cleared;
  }

  const targetClassFloors = Math.max(45, activeGuardians * 15);
  const percent = Math.min(100, Math.round((totalFloorsCleared / targetClassFloors) * 100));
  const stageLabel =
    percent >= 100
      ? '終章：黎明新生・啟蒙石碑閃耀'
      : percent >= 65
        ? '高潮：迷霧之塔共鳴覺醒'
        : percent >= 30
          ? '中盤：知識之樹枝葉綻放'
          : '序章：啟程之森嫩芽初現';

  return {
    ok: true,
    truthTree: {
      activeGuardians: activeGuardians,
      totalFloorsCleared: totalFloorsCleared,
      targetClassFloors: targetClassFloors,
      percent: percent,
      stageLabel: stageLabel,
    },
  };
}

/**
 * 教師批次／個別修改既有學生密碼（寫入 帳號與權限 (Users) 的 password_hash）
 */
function handleUpdateStudentPasswords_(body) {
  const session = verifyToken_(body.token);
  if (!session || session.role !== 'teacher') {
    return { ok: false, updatedCount: 0, error: '僅限教師修改學生密碼' };
  }
  const updates = Array.isArray(body.updates) ? body.updates : [];
  if (updates.length === 0) {
    return { ok: false, updatedCount: 0, error: '未提供欲修改的學生密碼清單' };
  }

  return withLock_(function () {
    const ss = SpreadsheetApp.getActiveSpreadsheet();
    const usersSheet = getSheet_(ss, SHEET_DEFS.USERS);
    const rows = usersSheet.getDataRange().getValues();

    const updateMap = {};
    for (let i = 0; i < updates.length; i++) {
      const uname = String(updates[i].username || '').trim().toLowerCase();
      const pwd = String(updates[i].password || '').trim();
      if (uname && pwd) updateMap[uname] = pwd;
    }

    let updatedCount = 0;
    for (let r = 1; r < rows.length; r++) {
      const role = String(rows[r][1] || '').trim();
      const uname = String(rows[r][2] || '').trim().toLowerCase();
      if (role === 'student' && updateMap[uname]) {
        usersSheet.getRange(r + 1, 4).setValue(hashPassword_(updateMap[uname]));
        updatedCount += 1;
      }
    }

    return { ok: true, updatedCount: updatedCount };
  });
}

/**
 * 教師後台：全班高頻錯題排行榜（彙整 AnswerLogs 錯誤紀錄＋各學生錯題本）
 */
function handleFetchClassWrongStats_(body) {
  const session = verifyToken_(body.token);
  if (!session || session.role !== 'teacher') {
    return { ok: false, rows: [], error: '僅限教師檢視全班高頻錯題統計' };
  }

  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const usersRows = getSheet_(ss, SHEET_DEFS.USERS).getDataRange().getValues().slice(1);
  const userNameMap = {};
  for (let i = 0; i < usersRows.length; i++) {
    if (String(usersRows[i][1]) === 'student') {
      const uid = String(usersRows[i][0]);
      const seat = String(usersRows[i][5] || '').trim();
      const dname = String(usersRows[i][4] || usersRows[i][2] || uid);
      userNameMap[uid] = seat ? seat + '號 ' + dname : dname;
    }
  }

  const statsMap = {};
  const logsRows = getSheet_(ss, SHEET_DEFS.LOGS).getDataRange().getValues().slice(1);
  for (let i = 0; i < logsRows.length; i++) {
    const row = logsRows[i];
    const isCorrect = row[5] === true || String(row[5]).toUpperCase() === 'TRUE';
    if (isCorrect) continue;
    const uid = String(row[1] || '').trim();
    const subject = String(row[2] || '').trim();
    const qid = String(row[3] || '').trim();
    const createdAt = String(row[7] || '');
    if (!qid) continue;

    if (!statsMap[qid]) {
      statsMap[qid] = {
        questionId: qid,
        subject: subject || 'mandarin',
        wrongCount: 0,
        studentSet: {},
        latestWrongAt: createdAt,
      };
    }
    statsMap[qid].wrongCount += 1;
    if (uid) statsMap[qid].studentSet[uid] = userNameMap[uid] || uid;
    if (createdAt > statsMap[qid].latestWrongAt) statsMap[qid].latestWrongAt = createdAt;
  }

  // 若 AnswerLogs 較少，補充各學生 PlayerProgress 內的 wrong_book_json（取較大值避免重複加總）
  const progRows = getSheet_(ss, SHEET_DEFS.PROGRESS).getDataRange().getValues().slice(1);
  for (let i = 0; i < progRows.length; i++) {
    const uid = String(progRows[i][0] || '').trim();
    if (!userNameMap[uid]) continue;
    const wb = safeParseJson_(progRows[i][13], {});
    if (!wb || typeof wb !== 'object') continue;
    const qids = Object.keys(wb);
    for (let j = 0; j < qids.length; j++) {
      const qid = qids[j];
      const entry = wb[qid];
      if (!entry) continue;
      if (!statsMap[qid]) {
        statsMap[qid] = {
          questionId: qid,
          subject: String(entry.subject || 'mandarin'),
          wrongCount: Number(entry.wrongCount || 1),
          studentSet: {},
          latestWrongAt: String(entry.lastWrongAt || ''),
        };
      }
      statsMap[qid].studentSet[uid] = userNameMap[uid];
      if (statsMap[qid].wrongCount < Number(entry.wrongCount || 1)) {
        statsMap[qid].wrongCount = Number(entry.wrongCount || 1);
      }
    }
  }

  const result = Object.keys(statsMap)
    .map(function (qid) {
      const s = statsMap[qid];
      const names = Object.keys(s.studentSet).map(function (u) { return s.studentSet[u]; });
      return {
        questionId: s.questionId,
        subject: s.subject,
        wrongCount: s.wrongCount,
        uniqueStudents: names.length,
        studentNames: names,
        latestWrongAt: s.latestWrongAt,
      };
    })
    .sort(function (a, b) {
      if (b.wrongCount !== a.wrongCount) return b.wrongCount - a.wrongCount;
      return b.uniqueStudents - a.uniqueStudents;
    })
    .slice(0, 30);

  return { ok: true, rows: result };
}

function jsonResponse_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}
