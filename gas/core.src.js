/**
 * GBELearning — GAS 雲端自動載入核心（由 gas/Code.gs 自動從 GitHub 抓取執行）
 * 分頁與欄位名稱統一採「中文在前、英文在後」格式，並相容舊版英文分頁無痛升級。
 */


/** 產生台北時間（Asia/Taipei, UTC+8）標準 ISO 時間字串，例：2026-12-30T20:25:00+08:00 */
function nowTaipeiIso_(dateObj) {
  const d = dateObj || new Date();
  try {
    return Utilities.formatDate(d, "Asia/Taipei", "yyyy-MM-dd'T'HH:mm:ss'+08:00'");
  } catch (e) {
    const t = new Date(d.getTime() + 8 * 3600 * 1000);
    return t.toISOString().replace("Z", "+08:00");
  }
}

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
  SQUADS: {
    name: '守望者小隊 (Squads)',
    legacy: 'Squads',
    headers: [
      '小隊編號 (squad_id)',
      '小隊名稱 (name)',
      '隊員名單 (member_ids_json)',
      '請假標記 (inactive_ids_json)',
      '魔王階級 (raid_tier)',
      '魔王狀態 (boss_json)',
      '接力日誌 (relay_logs_json)',
      '已領獎名單 (reward_claimed_json)',
      '更新時間 (updated_at)',
    ],
  },
  SQUAD_CONTRIBS: {
    name: '小隊貢獻紀錄 (SquadContributions)',
    legacy: 'SquadContributions',
    headers: [
      '小隊編號 (squad_id)',
      '使用者編號 (user_id)',
      '姓名暱稱 (display_name)',
      '總答題數 (total_answered)',
      '總輸出傷害 (total_damage)',
      '總交換次數 (total_trades)',
      '每日傷害 (daily_damage_json)',
      '每日交換 (daily_trade_json)',
      '最後活躍 (last_active_at)',
    ],
  },
  TRADE_OFFERS: {
    name: '營地物資交換架 (TradeOffers)',
    legacy: 'TradeOffers',
    headers: [
      '掛單編號 (offer_id)',
      '小隊編號 (squad_id)',
      '發起者編號 (from_user_id)',
      '發起者姓名 (from_display_name)',
      '物品類型 (offer_kind)',
      '提供物品 (offered_item_id)',
      '裝備稀有度 (offered_rarity)',
      '交換模式 (requested_mode)',
      '指定物品 (requested_item_id)',
      '掛單狀態 (status)',
      '建立時間 (created_at)',
      '過期時間 (expires_at)',
      '成交者編號 (completed_by_user_id)',
      '成交者姓名 (completed_by_name)',
    ],
  },
  ACTIVE_SESSIONS: {
    name: '線上工作階段與IP異常 (ActiveSessions)',
    legacy: 'ActiveSessions',
    headers: [
      '使用者編號 (user_id)',
      '工作階段編號 (session_id)',
      '身分角色 (role)',
      '姓名暱稱 (display_name)',
      '登入IP (ip_address)',
      '裝置指紋 (device_id)',
      '最後活躍時間 (last_seen_at)',
      '登入時間 (login_at)',
      'IP/裝置異常警示 (alert_note)',
      '先前IP (previous_ip)',
    ],
  },
  WORLD_BOSS: {
    name: '週末世界魔王戰 (WorldBoss)',
    legacy: 'WorldBoss',
    headers: [
      '週末週期 (weekend_id)',
      '魔王名稱 (boss_name)',
      '總血量 (max_hp)',
      '剩餘血量 (current_hp)',
      '全班傷害紀錄 (contributions_json)',
      '最新戰報 (recent_hits_json)',
      '已領獎名單 (reward_claimed_json)',
      '更新時間 (updated_at)',
    ],
  },
};

function setupSheets() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();

  ensureSheet_(ss, SHEET_DEFS.USERS);
  ensureSheet_(ss, SHEET_DEFS.PROGRESS);
  // 題庫分頁已全面改由外部共用題庫試算表或自訂分頁名稱（如「115上-六-國-翰林」）按需建立，
  // setupSheets 不再自動生成舊版預設三科題庫分頁，保持班級試算表精簡乾淨。
  ensureSheet_(ss, SHEET_DEFS.LOGS);
  ensureSheet_(ss, SHEET_DEFS.APP_CONFIG);
  ensureSheet_(ss, SHEET_DEFS.SQUADS);
  ensureSheet_(ss, SHEET_DEFS.SQUAD_CONTRIBS);
  ensureSheet_(ss, SHEET_DEFS.TRADE_OFFERS);
  ensureSheet_(ss, SHEET_DEFS.ACTIVE_SESSIONS);
  ensureSheet_(ss, SHEET_DEFS.WORLD_BOSS);

  const usersSheet = getSheet_(ss, SHEET_DEFS.USERS);
  if (usersSheet.getLastRow() === 1) {
    const now = nowTaipeiIso_();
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
    case 'logout':
      return jsonResponse_(handleLogout_(body));
    case 'fetchActiveSessions':
      return jsonResponse_(handleFetchActiveSessions_(body));
    case 'kickStudentSession':
      return jsonResponse_(handleKickStudentSession_(body));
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
    case 'getQuestionBankStatus':
      return jsonResponse_(handleGetQuestionBankStatus_(body));
    case 'setQuestionBankSpreadsheet':
      return jsonResponse_(handleSetQuestionBankSpreadsheet_(body));
    case 'migrateLocalQuestionsToExternal':
      return jsonResponse_(handleMigrateLocalQuestionsToExternal_(body));
    case 'upgradeBilingualHeaders':
      return jsonResponse_(handleUpgradeBilingualHeaders_(body));
    case 'fetchStudentSnapshot':
      return jsonResponse_(handleFetchStudentSnapshot_(body));
    case 'fetchPeerProfile':
      return jsonResponse_(handleFetchPeerProfile_(body));
    case 'getAppSettings':
      return jsonResponse_(handleGetAppSettings_(body));
    case 'saveAppSettings':
      return jsonResponse_(handleSaveAppSettings_(body));
    case 'fetchClassTruthTree':
      return jsonResponse_(handleFetchClassTruthTree_(body));
    case 'updateStudentPasswords':
      return jsonResponse_(handleUpdateStudentPasswords_(body));
    case 'fetchStudentPasswords':
      return jsonResponse_(handleFetchStudentPasswords_(body));
    case 'saveStudentPasswords':
      return jsonResponse_(handleSaveStudentPasswords_(body));
    case 'deleteStudents':
      return jsonResponse_(handleDeleteStudents_(body));
    case 'fetchClassWrongStats':
      return jsonResponse_(handleFetchClassWrongStats_(body));
    case 'fetchMySquad':
      return jsonResponse_(handleFetchMySquad_(body));
    case 'fetchAllSquads':
      return jsonResponse_(handleFetchAllSquads_(body));
    case 'saveSquadsConfig':
      return jsonResponse_(handleSaveSquadsConfig_(body));
    case 'submitSquadRelayAttack':
      return jsonResponse_(handleSubmitSquadRelayAttack_(body));
    case 'claimSquadBossReward':
      return jsonResponse_(handleClaimSquadBossReward_(body));
    case 'advanceSquadBoss':
      return jsonResponse_(handleAdvanceSquadBoss_(body));
    case 'createTradeOffer':
      return jsonResponse_(handleCreateTradeOffer_(body));
    case 'acceptTradeOffer':
      return jsonResponse_(handleAcceptTradeOffer_(body));
    case 'cancelTradeOffer':
      return jsonResponse_(handleCancelTradeOffer_(body));
    case 'fetchHonorBoard':
      return jsonResponse_(handleFetchHonorBoard_(body));
    case 'fetchWorldBoss':
      return jsonResponse_(handleFetchWorldBoss_(body));
    case 'submitWorldBossHit':
      return jsonResponse_(handleSubmitWorldBossHit_(body));
    case 'claimWorldBossReward':
      return jsonResponse_(handleClaimWorldBossReward_(body));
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

function handleFetchPeerProfile_(body) {
  const session = verifyToken_(body.token);
  if (!session) return { ok: false, error: '登入憑證無效，請重新登入' };
  const targetUserId = String(body.targetUserId || '').trim();
  if (!targetUserId) return { ok: false, error: '請指定隊友編號' };

  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const usersSheet = getSheet_(ss, SHEET_DEFS.USERS);
  const rows = usersSheet.getDataRange().getValues();
  let foundUser = null;
  for (let i = 1; i < rows.length; i++) {
    if (String(rows[i][0]) === targetUserId && String(rows[i][1]) === 'student') {
      foundUser = {
        userId: targetUserId,
        role: 'student',
        username: String(rows[i][2] || ''),
        displayName: String(rows[i][4] || rows[i][2] || ''),
        seatNo: String(rows[i][5] || ''),
      };
      break;
    }
  }
  if (!foundUser) return { ok: false, error: '找不到此同學的角色名片' };

  const rawProg = loadProgressRow_(ss, targetUserId) || createDefaultProgress_(targetUserId);
  // 僅回傳公開遊戲名片欄位，剝離個人錯題本與每日明細以保護隱私
  const publicProg = Object.assign({}, rawProg, {
    wrongBook: {},
    dailyBattleCounts: {},
  });
  return { ok: true, user: foundUser, progress: publicProg };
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
  const isTeacher = session.role === 'teacher';
  const cache = CacheService.getScriptCache();
  if (!isTeacher) {
    const cached = cache.get('app_settings_public_v1');
    if (cached) {
      const parsed = safeParseJson_(cached, null);
      if (parsed) return { ok: true, settings: parsed };
    }
  }
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sheet = getSheet_(ss, SHEET_DEFS.APP_CONFIG);
  const rows = sheet.getDataRange().getValues();
  const settings = {};
  for (let i = 1; i < rows.length; i++) {
    const k = String(rows[i][0] || '').trim();
    if (!k || k.indexOf('_internal_') === 0) continue;
    // 教師專屬密文設定（例如密碼保險箱）嚴禁回傳給學生端
    if (k.indexOf('teacher_') === 0 && !isTeacher) continue;
    settings[k] = String(rows[i][1] || '');
  }
  if (!isTeacher) {
    try { cache.put('app_settings_public_v1', JSON.stringify(settings), 60); } catch (e) {}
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
    const now = nowTaipeiIso_();
    for (let j = 0; j < keys.length; j++) {
      const k = keys[j];
      const v = String(incoming[k] || '').trim();
      if (keyRowMap[k]) {
        sheet.getRange(keyRowMap[k], 1, 1, 3).setValues([[k, v, now]]);
      } else {
        sheet.appendRow([k, v, now]);
      }
    }
    try { CacheService.getScriptCache().remove('app_settings_public_v1'); } catch (e) {}
    try { CacheService.getScriptCache().remove('world_boss_state_v1'); } catch (e) {}
    return { ok: true };
  });
}

/* ==================== 帳號與登入（防重複登入＋異地 IP 偵測） ==================== */

const ACTIVE_SESSION_TIMEOUT_MS_ = 15 * 60 * 1000; // 15 分鐘無活動視同離線

function handleLogin_(body) {
  const username = String(body.username || '').trim();
  const password = String(body.password || '');
  const clientIp = String(body.clientIp || 'unknown').trim().slice(0, 64);
  const deviceId = String(body.deviceId || 'unknown').trim().slice(0, 64);
  if (!username || !password) {
    return { ok: false, error: '請輸入帳號與密碼' };
  }

  // 防止暴力猜密碼：單帳號 5 分鐘內連錯 5 次鎖定冷卻 3 分鐘
  const failCache = CacheService.getScriptCache();
  const failKey = 'login_fail_' + username.toLowerCase();
  const lockKey = 'login_lock_' + username.toLowerCase();
  const lockedUntil = Number(failCache.get(lockKey) || 0);
  if (lockedUntil && Date.now() < lockedUntil) {
    const remainSec = Math.max(1, Math.ceil((lockedUntil - Date.now()) / 1000));
    return {
      ok: false,
      error: '此帳號密碼連續錯誤次數過多，請等待 ' + remainSec + ' 秒後再試，或請老師協助重設密碼。',
    };
  }

  return withLock_(function () {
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
        const now = nowTaipeiIso_();
        const nowMs = Date.now();
        const user = {
          userId: String(row[0]),
          role: String(row[1]) === 'teacher' ? 'teacher' : 'student',
          username: storedUsername,
          displayName: String(row[4]),
          seatNo: String(row[5] || ''),
          lastLogin: now,
        };

        const sessSheet = ensureSheet_(ss, SHEET_DEFS.ACTIVE_SESSIONS);
        const sessRows = sessSheet.getDataRange().getValues();
        let sessRowIdx = -1;
        let existing = null;
        for (let j = 1; j < sessRows.length; j++) {
          if (String(sessRows[j][0]) === user.userId) {
            sessRowIdx = j + 1;
            existing = {
              sessionId: String(sessRows[j][1] || ''),
              ipAddress: String(sessRows[j][4] || 'unknown'),
              deviceId: String(sessRows[j][5] || 'unknown'),
              lastSeenAt: String(sessRows[j][6] || ''),
              alertNote: String(sessRows[j][8] || ''),
              previousIp: String(sessRows[j][9] || ''),
            };
            break;
          }
        }

        // 學生端防重複登入檢查：15 分鐘內已有其他裝置在線 → 立即阻擋並記錄異常警示
        let alertNote = '';
        let previousIp = existing ? existing.ipAddress : '';
        if (user.role === 'student' && existing && existing.sessionId) {
          const lastSeenMs = Date.parse(existing.lastSeenAt);
          const isStillActive = !isNaN(lastSeenMs) && nowMs - lastSeenMs < ACTIVE_SESSION_TIMEOUT_MS_;
          const isDiffDevice =
            deviceId !== 'unknown' && existing.deviceId !== 'unknown' && deviceId !== existing.deviceId;
          const isDiffIp =
            clientIp !== 'unknown' && existing.ipAddress !== 'unknown' && clientIp !== existing.ipAddress;

          if (isStillActive && (isDiffDevice || isDiffIp)) {
            const blockAlert =
              '🚫 重複登入攔截(' +
              now.slice(11, 19) +
              ')：嘗試由 IP ' +
              clientIp +
              ' 登入，原裝置仍在線(IP ' +
              existing.ipAddress +
              ')';
            sessSheet.getRange(sessRowIdx, 9).setValue(sanitizeCell_(blockAlert));
            return {
              ok: false,
              code: 'DUPLICATE_LOGIN',
              error:
                '此帳號目前已在另一台裝置登入中，系統已禁止重複登入（避免同學代打）！請先於原裝置登出，或等待 15 分鐘後再試；如需立即解鎖請聯繫老師。',
            };
          }
        }

        // 偵測不同 IP 登入（即使原裝置已登出或逾時，仍標記警示供老師留意是否異地／代打）
        if (
          user.role === 'student' &&
          previousIp &&
          previousIp !== 'unknown' &&
          clientIp !== 'unknown' &&
          previousIp !== clientIp
        ) {
          alertNote =
            '🚨 不同 IP 登入偵測(' + now.slice(5, 16).replace('T', ' ') + ')：' + previousIp + ' → ' + clientIp;
        } else if (
          user.role === 'student' &&
          existing &&
          existing.deviceId &&
          existing.deviceId !== 'unknown' &&
          deviceId !== 'unknown' &&
          existing.deviceId !== deviceId
        ) {
          alertNote = '⚠️ 更換裝置登入(' + now.slice(5, 16).replace('T', ' ') + ')：IP ' + clientIp;
        }

        const sid = Utilities.getUuid().slice(0, 12);
        const sessVal = [
          user.userId,
          sid,
          user.role,
          sanitizeCell_(user.displayName),
          sanitizeCell_(clientIp),
          sanitizeCell_(deviceId),
          now,
          now,
          sanitizeCell_(alertNote),
          sanitizeCell_(previousIp || clientIp),
        ];
        if (sessRowIdx > 0) {
          sessSheet.getRange(sessRowIdx, 1, 1, sessVal.length).setValues([sessVal]);
        } else {
          sessSheet.appendRow(sessVal);
        }
        try {
          CacheService.getScriptCache().put('sess_' + user.userId, sid, 900);
          failCache.remove(failKey);
          failCache.remove(lockKey);
        } catch (e) {}

        sheet.getRange(i + 1, 8).setValue(now);
        const progress = loadProgressRow_(ss, user.userId) || createDefaultProgress_(user.userId);
        const token = makeSessionToken_(user.userId, user.role, sid);
        return {
          ok: true,
          token: token,
          user: user,
          progress: progress,
          ipAlert: alertNote || undefined,
        };
      }
    }

    const prevFails = Number(failCache.get(failKey) || 0) + 1;
    try {
      failCache.put(failKey, String(prevFails), 300);
      if (prevFails >= 5) {
        failCache.put(lockKey, String(Date.now() + 180000), 180);
      }
    } catch (e) {}
    return { ok: false, error: '帳號或密碼錯誤，請再確認一次' };
  });
}

function handleLogout_(body) {
  const session = verifyToken_(body.token);
  if (!session) return { ok: true };
  return withLock_(function () {
    const ss = SpreadsheetApp.getActiveSpreadsheet();
    const sessSheet = ensureSheet_(ss, SHEET_DEFS.ACTIVE_SESSIONS);
    const rows = sessSheet.getDataRange().getValues();
    for (let i = 1; i < rows.length; i++) {
      if (String(rows[i][0]) === session.userId) {
        sessSheet.getRange(i + 1, 2).setValue('');
        break;
      }
    }
    try {
      CacheService.getScriptCache().put('sess_' + session.userId, '__LOGGED_OUT__', 900);
    } catch (e) {}
    return { ok: true };
  });
}

function handleFetchActiveSessions_(body) {
  const session = verifyToken_(body.token);
  if (!session || session.role !== 'teacher') {
    return { ok: false, error: '僅限教師檢視線上裝置與 IP 監控' };
  }
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const rows = ensureSheet_(ss, SHEET_DEFS.ACTIVE_SESSIONS).getDataRange().getValues().slice(1);
  const nowMs = Date.now();
  const sessions = [];
  for (let i = 0; i < rows.length; i++) {
    const r = rows[i];
    if (!r[0] || String(r[2]) === 'teacher') continue;
    const sid = String(r[1] || '');
    const lastSeenAt = String(r[6] || '');
    const lastMs = Date.parse(lastSeenAt);
    const isOnline = Boolean(sid) && !isNaN(lastMs) && nowMs - lastMs < ACTIVE_SESSION_TIMEOUT_MS_;
    sessions.push({
      userId: String(r[0]),
      displayName: String(r[3] || r[0]),
      ipAddress: String(r[4] || 'unknown'),
      deviceId: String(r[5] || 'unknown'),
      lastSeenAt: lastSeenAt,
      loginAt: String(r[7] || ''),
      alertNote: String(r[8] || ''),
      previousIp: String(r[9] || ''),
      isOnline: isOnline,
    });
  }
  return { ok: true, sessions: sessions };
}

function handleKickStudentSession_(body) {
  const session = verifyToken_(body.token);
  if (!session || session.role !== 'teacher') {
    return { ok: false, error: '僅限教師強制登出學生帳號' };
  }
  const targetUserId = String(body.targetUserId || '').trim();
  if (!targetUserId) return { ok: false, error: '缺少目標學生編號' };
  return withLock_(function () {
    const ss = SpreadsheetApp.getActiveSpreadsheet();
    const sessSheet = ensureSheet_(ss, SHEET_DEFS.ACTIVE_SESSIONS);
    const rows = sessSheet.getDataRange().getValues();
    for (let i = 1; i < rows.length; i++) {
      if (String(rows[i][0]) === targetUserId) {
        sessSheet.getRange(i + 1, 2).setValue('');
        sessSheet.getRange(i + 1, 9).setValue('教師已手動解鎖／強制登出 (' + nowTaipeiIso_().slice(11, 19) + ')');
        break;
      }
    }
    try {
      CacheService.getScriptCache().put('sess_' + targetUserId, '__KICKED__', 900);
    } catch (e) {}
    return { ok: true };
  });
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
    const now = nowTaipeiIso_();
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
  if (!session) return { ok: false, code: 'SESSION_EXPIRED', error: '登入憑證已失效或已被老師登出，請重新登入' };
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

    // 節流更新 ActiveSessions.last_seen_at（每 3 分鐘最多寫一次，確保連玩 > 15 分鐘不會被誤判離線）
    if (session.role === 'student') {
      try {
        const hbCache = CacheService.getScriptCache();
        const hbKey = 'hb_' + session.userId;
        if (!hbCache.get(hbKey)) {
          hbCache.put(hbKey, '1', 180);
          if (session.sid) hbCache.put('sess_' + session.userId, session.sid, 900);
          const sessSheet = ensureSheet_(ss, SHEET_DEFS.ACTIVE_SESSIONS);
          const sRows = sessSheet.getDataRange().getValues();
          for (let k = 1; k < sRows.length; k++) {
            if (String(sRows[k][0]) === session.userId) {
              sessSheet.getRange(k + 1, 7).setValue(nowTaipeiIso_());
              break;
            }
          }
        }
      } catch (e) {}
    }
    return { ok: true };
  });
}

/* ==================== 共用題庫跨試算表＆分段快取工具 ==================== */

const QUESTION_BANK_SETTING_KEY = 'teacher_question_bank_sheet_id';
const QUESTION_CACHE_CHUNK_SIZE = 85000;

function parseSpreadsheetId_(raw) {
  const s = String(raw || '').trim();
  if (!s) return '';
  const m = s.match(/\/spreadsheets\/d\/([a-zA-Z0-9-_]+)/);
  if (m && m[1]) return m[1];
  if (/^[a-zA-Z0-9-_]{20,}$/.test(s)) return s;
  return '';
}

function readAppSettingValue_(ss, key) {
  const sheet = ensureSheet_(ss, SHEET_DEFS.APP_CONFIG);
  const rows = sheet.getDataRange().getValues();
  for (let i = 1; i < rows.length; i++) {
    if (String(rows[i][0] || '').trim() === key) {
      return String(rows[i][1] || '').trim();
    }
  }
  return '';
}

function writeAppSettingValue_(ss, key, value) {
  const sheet = ensureSheet_(ss, SHEET_DEFS.APP_CONFIG);
  const rows = sheet.getDataRange().getValues();
  const now = nowTaipeiIso_();
  for (let i = 1; i < rows.length; i++) {
    if (String(rows[i][0] || '').trim() === key) {
      sheet.getRange(i + 1, 2, 1, 2).setValues([[String(value || ''), now]]);
      return;
    }
  }
  sheet.appendRow([key, String(value || ''), now]);
}

function getQuestionBankSpreadsheet_(localSs) {
  const cache = CacheService.getScriptCache();
  let bankId = '';
  try {
    const cachedId = cache.get('qb_ext_id_v1');
    if (cachedId !== null) {
      bankId = cachedId === '__LOCAL__' ? '' : cachedId;
    } else {
      bankId = parseSpreadsheetId_(readAppSettingValue_(localSs, QUESTION_BANK_SETTING_KEY));
      cache.put('qb_ext_id_v1', bankId || '__LOCAL__', 300);
    }
  } catch (e) {
    bankId = parseSpreadsheetId_(readAppSettingValue_(localSs, QUESTION_BANK_SETTING_KEY));
  }

  if (bankId && bankId !== localSs.getId()) {
    try {
      const extSs = SpreadsheetApp.openById(bankId);
      return { ss: extSs, isExternal: true, bankId: bankId, bankName: extSs.getName() };
    } catch (err) {
      Logger.log('開啟外部共用題庫試算表失敗，自動回退本表：' + err);
    }
  }
  return { ss: localSs, isExternal: false, bankId: '', bankName: localSs.getName() };
}

function putChunkedCache_(cache, key, serialized, ttlSeconds) {
  try {
    if (!serialized) return;
    const count = Math.ceil(serialized.length / QUESTION_CACHE_CHUNK_SIZE);
    if (count > 20) return; // 防止過大快取塞爆配額
    const entries = {};
    entries[key + '_n'] = String(count);
    for (let i = 0; i < count; i++) {
      entries[key + '_' + i] = serialized.slice(
        i * QUESTION_CACHE_CHUNK_SIZE,
        (i + 1) * QUESTION_CACHE_CHUNK_SIZE,
      );
    }
    cache.putAll(entries, ttlSeconds);
  } catch (e) {}
}

function getChunkedCache_(cache, key) {
  try {
    const nStr = cache.get(key + '_n');
    if (!nStr) return null;
    const count = Number(nStr);
    if (!count || count < 1 || count > 20) return null;
    const keys = [];
    for (let i = 0; i < count; i++) keys.push(key + '_' + i);
    const map = cache.getAll(keys);
    let out = '';
    for (let i = 0; i < count; i++) {
      const part = map[key + '_' + i];
      if (typeof part !== 'string') return null;
      out += part;
    }
    return out;
  } catch (e) {
    return null;
  }
}

function clearQuestionCaches_() {
  try {
    const cache = CacheService.getScriptCache();
    const subjects = ['mandarin', 'math', 'social'];
    const keys = ['qb_ext_id_v1'];
    for (let s = 0; s < subjects.length; s++) {
      const base = 'q_cache_v2_' + subjects[s];
      keys.push(base + '_n');
      for (let i = 0; i < 12; i++) keys.push(base + '_' + i);
    }
    cache.removeAll(keys);
  } catch (e) {}
}

/**
 * 解析「學年學期-年級-科目-版本」題庫分頁命名（例如：115上-六-國-翰林、115上-六-數-康軒、115上-六-社-南一）
 */
function parseQuestionTabName_(tabName) {
  const name = String(tabName || '').trim();
  const m = name.match(/^(\d{2,3})([上下])[-_]([一二三四五六1-6])[-_](國語?|數學?|社會?)[-_](.+)$/);
  if (!m) return null;
  const digitToZh = { '1': '一', '2': '二', '3': '三', '4': '四', '5': '五', '6': '六' };
  const zhGrade = digitToZh[m[3]] || m[3];
  const subjRaw = m[4];
  let subject = '';
  if (subjRaw === '國' || subjRaw === '國語') subject = 'mandarin';
  else if (subjRaw === '數' || subjRaw === '數學') subject = 'math';
  else if (subjRaw === '社' || subjRaw === '社會') subject = 'social';
  if (!subject) return null;
  return {
    academicTerm: m[1] + m[2],
    gradeSemester: zhGrade + m[2],
    subject: subject,
    publisher: m[5].trim(),
    packName: name,
  };
}

/**
 * 取得指定科目的全部題庫分頁（包含所有「學年學期-年級-科目-版本」命名分頁＋相容既有固定分頁）
 */
function getQuestionSheetsForSubject_(ss, subject, def) {
  const allSheets = ss.getSheets();
  const result = [];
  const seenNames = {};

  for (let i = 0; i < allSheets.length; i++) {
    const sh = allSheets[i];
    const name = sh.getName();
    const tabMeta = parseQuestionTabName_(name);
    if (tabMeta && tabMeta.subject === subject) {
      result.push({ sheet: sh, tabMeta: tabMeta });
      seenNames[name] = true;
    }
  }

  const defaultSh = ss.getSheetByName(def.name) || (def.legacy ? ss.getSheetByName(def.legacy) : null);
  if (defaultSh && !seenNames[defaultSh.getName()]) {
    result.push({ sheet: defaultSh, tabMeta: null });
  }
  return result;
}

function ensureNamedQuestionSheet_(ss, tabName, def) {
  let sheet = ss.getSheetByName(tabName);
  if (!sheet) {
    sheet = ss.insertSheet(tabName);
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

function countQuestionsInSs_(ss) {
  const counts = { mandarin: 0, math: 0, social: 0 };
  const map = {
    mandarin: SHEET_DEFS.Q_MANDARIN,
    math: SHEET_DEFS.Q_MATH,
    social: SHEET_DEFS.Q_SOCIAL,
  };
  for (const subj in map) {
    const list = getQuestionSheetsForSubject_(ss, subj, map[subj]);
    let total = 0;
    for (let i = 0; i < list.length; i++) {
      total += Math.max(0, list[i].sheet.getLastRow() - 1);
    }
    counts[subj] = total;
  }
  return counts;
}

function handleGetQuestionBankStatus_(body) {
  const session = verifyToken_(body.token);
  if (!session || session.role !== 'teacher') {
    return { ok: false, error: '僅限教師檢視題庫來源設定' };
  }
  const localSs = SpreadsheetApp.getActiveSpreadsheet();
  const info = getQuestionBankSpreadsheet_(localSs);
  return {
    ok: true,
    isExternal: info.isExternal,
    bankId: info.bankId,
    bankName: info.bankName,
    counts: countQuestionsInSs_(info.ss),
  };
}

function handleSetQuestionBankSpreadsheet_(body) {
  const session = verifyToken_(body.token);
  if (!session || session.role !== 'teacher') {
    return { ok: false, error: '僅限教師設定共用題庫試算表' };
  }
  const rawInput = String(body.sheetUrlOrId || '').trim();
  const parsedId = parseSpreadsheetId_(rawInput);
  if (rawInput && !parsedId) {
    return { ok: false, error: '無法辨識試算表網址或 ID，請貼上完整的 Google 試算表網址' };
  }

  return withLock_(function () {
    const localSs = SpreadsheetApp.getActiveSpreadsheet();
    if (!parsedId || parsedId === localSs.getId()) {
      writeAppSettingValue_(localSs, QUESTION_BANK_SETTING_KEY, '');
      clearQuestionCaches_();
      return {
        ok: true,
        isExternal: false,
        bankId: '',
        bankName: localSs.getName(),
        counts: countQuestionsInSs_(localSs),
      };
    }

    let extSs;
    try {
      extSs = SpreadsheetApp.openById(parsedId);
    } catch (err) {
      return {
        ok: false,
        error: '無法開啟該共用題庫試算表！請確認網址正確，且您的 Google 帳號擁有該試算表的存取權限（檢視或編輯）。',
      };
    }

    // 不再於綁定外部題庫試算表時強行建立舊版三科分頁；實際匯入題庫包時會依分頁名稱按需建立
    writeAppSettingValue_(localSs, QUESTION_BANK_SETTING_KEY, parsedId);
    clearQuestionCaches_();
    return {
      ok: true,
      isExternal: true,
      bankId: parsedId,
      bankName: extSs.getName(),
      counts: countQuestionsInSs_(extSs),
    };
  });
}

function handleMigrateLocalQuestionsToExternal_(body) {
  const session = verifyToken_(body.token);
  if (!session || session.role !== 'teacher') {
    return { ok: false, totalCopied: 0, error: '僅限教師執行題庫搬移' };
  }
  return withLock_(function () {
    const localSs = SpreadsheetApp.getActiveSpreadsheet();
    const info = getQuestionBankSpreadsheet_(localSs);
    if (!info.isExternal) {
      return { ok: false, totalCopied: 0, error: '請先連線外部共用題庫試算表後再執行一鍵搬移！' };
    }

    const map = {
      mandarin: SHEET_DEFS.Q_MANDARIN,
      math: SHEET_DEFS.Q_MATH,
      social: SHEET_DEFS.Q_SOCIAL,
    };
    const copiedCounts = { mandarin: 0, math: 0, social: 0 };
    let totalCopied = 0;

    for (const subj in map) {
      const def = map[subj];
      const srcSheet = getSheet_(localSs, def);
      const dstSheet = getSheet_(info.ss, def);
      const srcRows = srcSheet.getDataRange().getValues();
      if (srcRows.length <= 1) continue;

      const dstRows = dstSheet.getDataRange().getValues();
      const existingIds = {};
      for (let i = 1; i < dstRows.length; i++) {
        const id = String(dstRows[i][0] || '').trim();
        if (id) existingIds[id] = true;
      }

      const toAppend = [];
      for (let r = 1; r < srcRows.length; r++) {
        const row = srcRows[r];
        const qid = String(row[0] || '').trim();
        if (!qid || !row[3] || existingIds[qid]) continue;
        const padded = row.slice(0, 17);
        while (padded.length < 17) padded.push('');
        toAppend.push(padded);
        existingIds[qid] = true;
      }

      if (toAppend.length > 0) {
        dstSheet.getRange(dstSheet.getLastRow() + 1, 1, toAppend.length, 17).setValues(toAppend);
        copiedCounts[subj] = toAppend.length;
        totalCopied += toAppend.length;
      }
    }

    clearQuestionCaches_();
    return {
      ok: true,
      bankName: info.bankName,
      copiedCounts: copiedCounts,
      totalCopied: totalCopied,
      counts: countQuestionsInSs_(info.ss),
    };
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

  const cacheKey = 'q_cache_v2_' + body.subject;
  const cache = CacheService.getScriptCache();
  try {
    const cached = getChunkedCache_(cache, cacheKey);
    if (cached) {
      const parsed = safeParseJson_(cached, null);
      if (Array.isArray(parsed)) return { ok: true, questions: parsed };
    }
  } catch (e) {}

  const localSs = SpreadsheetApp.getActiveSpreadsheet();
  const qb = getQuestionBankSpreadsheet_(localSs);
  const sheetEntries = getQuestionSheetsForSubject_(qb.ss, body.subject, def);
  const questions = [];
  const seenIds = {};

  for (let sIdx = 0; sIdx < sheetEntries.length; sIdx++) {
    const entry = sheetEntries[sIdx];
    const tabMeta = entry.tabMeta;
    const rows = entry.sheet.getDataRange().getValues();

    for (let i = 1; i < rows.length; i++) {
      const r = rows[i];
      if (!r[0] || !r[3]) continue;
      const qid = String(r[0]).trim();
      if (!qid || seenIds[qid]) continue;
      seenIds[qid] = true;

      const options = [r[6], r[7], r[8], r[9]].map(String).filter(function (v) { return v.trim() !== ''; });
      const rowPub = r[14] ? String(r[14]).trim() : '';
      const rowGrade = r[15] ? String(r[15]).trim() : '';
      const rowPack = r[16] ? String(r[16]).trim() : '';

      questions.push({
        id: qid,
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
        publisher: rowPub || (tabMeta ? tabMeta.publisher : undefined),
        gradeSemester: rowGrade || (tabMeta ? tabMeta.gradeSemester : undefined),
        packName: rowPack || (tabMeta ? tabMeta.packName : undefined),
      });
    }
  }
  putChunkedCache_(cache, cacheKey, JSON.stringify(questions), 300);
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
        String(l.createdAt || nowTaipeiIso_()),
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
    const now = nowTaipeiIso_();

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
        sanitizeCell_(password),
        sanitizeCell_(displayName),
        sanitizeCell_(seatNo),
        now,
        '',
      ]);
      saveProgressRow_(ss, createDefaultProgress_(userId));
      existingUsernames[username] = true;
      createdCount++;
    }

    if (createdCount > 0) {
      const pwdMap = readServerPasswordMap_(ss);
      for (let k = 0; k < students.length; k++) {
        const u = String(students[k].username || '').trim().toLowerCase();
        const p = String(students[k].password || '').trim();
        if (u && p) pwdMap[u] = p;
      }
      writeServerPasswordMap_(ss, pwdMap);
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
  const mode = body.mode === 'replace' ? 'replace' : body.mode === 'upsert' ? 'upsert' : 'append';
  if (questions.length === 0) return { ok: true, importedCount: 0, updatedCount: 0 };

  return withLock_(function () {
    const localSs = SpreadsheetApp.getActiveSpreadsheet();
    const qb = getQuestionBankSpreadsheet_(localSs);
    const firstPack = questions[0] ? String(questions[0].packName || '').trim() : '';
    const parsedTab = parseQuestionTabName_(firstPack);
    const sheet =
      parsedTab && parsedTab.subject === body.subject
        ? ensureNamedQuestionSheet_(qb.ss, parsedTab.packName, def)
        : getSheet_(qb.ss, def);

    const existingRowIdxById = {};
    let existingMatrix = [];
    if (mode === 'replace') {
      const lastRow = sheet.getLastRow();
      if (lastRow > 1) {
        sheet.deleteRows(2, lastRow - 1);
      }
    } else {
      const rawExisting = sheet.getDataRange().getValues();
      existingMatrix = rawExisting.slice(1).map(function (r) {
        const padded = r.slice(0, 17);
        while (padded.length < 17) padded.push('');
        return padded;
      });
      for (let i = 0; i < existingMatrix.length; i++) {
        const eid = String(existingMatrix[i][0] || '').trim();
        if (eid) existingRowIdxById[eid] = i;
      }
    }

    const toWrite = [];
    let updatedCount = 0;
    for (let j = 0; j < questions.length; j++) {
      const q = questions[j];
      const qid = String(q.id || ('Q-' + Date.now() + '-' + j)).trim();
      const opts = Array.isArray(q.options) ? q.options : [];
      const rowData = [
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
      ];

      if (existingRowIdxById[qid] !== undefined) {
        if (mode === 'upsert') {
          existingMatrix[existingRowIdxById[qid]] = rowData;
          updatedCount += 1;
        }
        continue;
      }

      toWrite.push(rowData);
      existingRowIdxById[qid] = -1;
    }

    if (updatedCount > 0 && existingMatrix.length > 0) {
      sheet.getRange(2, 1, existingMatrix.length, 17).setValues(existingMatrix);
    }
    if (toWrite.length > 0) {
      sheet.getRange(sheet.getLastRow() + 1, 1, toWrite.length, 17).setValues(toWrite);
    }
    if (updatedCount > 0 || toWrite.length > 0) {
      clearQuestionCaches_();
    }

    return { ok: true, importedCount: toWrite.length, updatedCount: updatedCount };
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
    const localSs = SpreadsheetApp.getActiveSpreadsheet();
    const qb = getQuestionBankSpreadsheet_(localSs);
    const sheet = getSheet_(qb.ss, def);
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
      clearQuestionCaches_();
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
  const targetUnit = String(body.unitName || '').trim();
  if (!targetPack) return { ok: false, deletedCount: 0, error: '缺少題庫包名稱' };

  return withLock_(function () {
    const localSs = SpreadsheetApp.getActiveSpreadsheet();
    const qb = getQuestionBankSpreadsheet_(localSs);
    const sheetEntries = getQuestionSheetsForSubject_(qb.ss, body.subject, def);
    let deletedCount = 0;

    for (let sIdx = 0; sIdx < sheetEntries.length; sIdx++) {
      const sheet = sheetEntries[sIdx].sheet;
      const tabMeta = sheetEntries[sIdx].tabMeta;
      const rows = sheet.getDataRange().getValues();
      // 由下往上刪除避免列索引位移
      for (let i = rows.length - 1; i >= 1; i--) {
        const rowPack =
          String(rows[i][16] || '').trim() || (tabMeta ? tabMeta.packName : '未分類預設題庫');
        const rowUnit = String(rows[i][1] || '').trim() || '綜合單元';
        if (rowPack === targetPack && (!targetUnit || rowUnit === targetUnit)) {
          sheet.deleteRow(i + 1);
          deletedCount += 1;
        }
      }
    }
    if (deletedCount > 0) {
      clearQuestionCaches_();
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
        updatedAt: String(r[12] || nowTaipeiIso_()),
        wrongBook: safeParseJson_(r[13], fallback.wrongBook),
        dailyBattleCounts: safeParseJson_(r[14], fallback.dailyBattleCounts),
        floors: safeParseJson_(r[15], fallback.floors),
        heroClass: String(r[16] || fallback.heroClass),
        classLocked: Boolean(skillsObj.classLocked),
        skillLevels: skillsObj.skillLevels || {},
        spentSkillPoints: Number(skillsObj.spentSkillPoints || 0),
        growth: skillsObj.growth || undefined,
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
    growth: progress.growth || undefined,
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
    nowTaipeiIso_(),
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
    updatedAt: nowTaipeiIso_(),
  };
}

function withLock_(fn) {
  const lock = LockService.getScriptLock();
  lock.waitLock(22000);
  try {
    return fn();
  } finally {
    lock.releaseLock();
  }
}

/**
 * 冪等保護（防平板網路抖動重送或連點造成重複扣道具／重複算傷害）：
 * 若前端帶有 requestId，90 秒內重複送達會直接回傳第一次的結果而不重寫試算表。
 */
function withIdempotency_(action, body, fn) {
  const reqId = String((body && body.requestId) || '').trim();
  if (!reqId || reqId.length < 6 || reqId.length > 80) {
    return fn();
  }
  const cacheKey = 'idem_' + action + '_' + reqId;
  let cache = null;
  try {
    cache = CacheService.getScriptCache();
    const hit = cache.get(cacheKey);
    if (hit) return JSON.parse(hit);
  } catch (e) {}
  const res = fn();
  try {
    if (cache && res && res.ok) {
      const json = JSON.stringify(res);
      if (json.length < 90000) cache.put(cacheKey, json, 90);
    }
  } catch (e) {}
  return res;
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
  sheet.appendRow(['_internal_token_secret', generated, nowTaipeiIso_()]);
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

function makeSessionToken_(userId, role, sid) {
  const exp = Date.now() + SESSION_TTL_MS;
  const sessionId = sid || Utilities.getUuid().slice(0, 12);
  const payload = userId + '|' + role + '|' + exp + '|' + sessionId;
  const sig = signTokenPayload_(payload);
  return Utilities.base64EncodeWebSafe(payload + '|' + sig);
}

function verifyToken_(token) {
  if (!token) return null;
  try {
    const decoded = Utilities.newBlob(Utilities.base64DecodeWebSafe(String(token))).getDataAsString();
    const parts = decoded.split('|');
    if (parts.length !== 4 && parts.length !== 5) return null;
    const userId = parts[0];
    const role = parts[1];
    const exp = Number(parts[2]);
    if (!exp || Date.now() > exp) return null;

    if (parts.length === 5) {
      const sid = parts[3];
      const payload = userId + '|' + role + '|' + exp + '|' + sid;
      const expectedSig = signTokenPayload_(payload);
      if (parts[4] !== expectedSig) return null;
      if (role === 'student') {
        const cachedSid = CacheService.getScriptCache().get('sess_' + userId);
        if (cachedSid && cachedSid !== sid) return null;
      }
      return { userId: userId, role: role, sid: sid };
    }

    const payload = userId + '|' + role + '|' + exp;
    const expectedSig = signTokenPayload_(payload);
    if (parts[3] !== expectedSig) return null;
    return { userId: userId, role: role };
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
  const cache = CacheService.getScriptCache();
  try {
    const cached = cache.get('class_truth_tree_v1');
    if (cached) {
      const parsed = safeParseJson_(cached, null);
      if (parsed) return { ok: true, truthTree: parsed };
    }
  } catch (e) {}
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

  const truthTreeObj = {
    activeGuardians: activeGuardians,
    totalFloorsCleared: totalFloorsCleared,
    targetClassFloors: targetClassFloors,
    percent: percent,
    stageLabel: stageLabel,
  };
  try {
    cache.put('class_truth_tree_v1', JSON.stringify(truthTreeObj), 30);
  } catch (e) {}
  return {
    ok: true,
    truthTree: truthTreeObj,
  };
}

/**
 * 教師批次／個別修改既有學生資料（密碼、姓名暱稱、座號，寫入 帳號與權限 (Users)）
 */
function handleUpdateStudentPasswords_(body) {
  const session = verifyToken_(body.token);
  if (!session || session.role !== 'teacher') {
    return { ok: false, updatedCount: 0, error: '僅限教師修改學生資料' };
  }
  const updates = Array.isArray(body.updates) ? body.updates : [];
  if (updates.length === 0) {
    return { ok: false, updatedCount: 0, error: '未提供欲修改的學生資料清單' };
  }

  return withLock_(function () {
    const ss = SpreadsheetApp.getActiveSpreadsheet();
    const usersSheet = getSheet_(ss, SHEET_DEFS.USERS);
    const rows = usersSheet.getDataRange().getValues();

    const updateMap = {};
    for (let i = 0; i < updates.length; i++) {
      const uname = String(updates[i].username || '').trim().toLowerCase();
      if (!uname) continue;
      const pwd = String(updates[i].password || '').trim();
      const dName = updates[i].displayName !== undefined ? String(updates[i].displayName || '').trim() : '';
      const sNo = updates[i].seatNo !== undefined ? String(updates[i].seatNo || '').trim() : '';
      if (pwd || dName || sNo) {
        updateMap[uname] = { password: pwd, displayName: dName, seatNo: sNo };
      }
    }

    let updatedCount = 0;
    for (let r = 1; r < rows.length; r++) {
      const role = String(rows[r][1] || '').trim();
      const uname = String(rows[r][2] || '').trim().toLowerCase();
      const upd = updateMap[uname];
      if (role === 'student' && upd) {
        let changed = false;
        if (upd.password) {
          usersSheet.getRange(r + 1, 4).setValue(sanitizeCell_(upd.password));
          changed = true;
        }
        if (upd.displayName && String(rows[r][4] || '').trim() !== upd.displayName) {
          usersSheet.getRange(r + 1, 5).setValue(upd.displayName);
          changed = true;
        }
        if (upd.seatNo && String(rows[r][5] || '').trim() !== upd.seatNo) {
          usersSheet.getRange(r + 1, 6).setValue(upd.seatNo);
          changed = true;
        }
        if (changed) updatedCount += 1;
      }
    }

    if (updatedCount > 0) {
      const pwdMap = readServerPasswordMap_(ss);
      let pwdChanged = false;
      for (const uname in updateMap) {
        if (updateMap[uname].password) {
          pwdMap[uname] = updateMap[uname].password;
          pwdChanged = true;
        }
      }
      if (pwdChanged) writeServerPasswordMap_(ss, pwdMap);
    }

    return { ok: true, updatedCount: updatedCount };
  });
}

/* ==================== 教師登入綁定學生密碼自動備份（試算表存密文、金鑰鎖在 ScriptProperties） ==================== */

const SERVER_PWD_VAULT_KEY = 'teacher_server_pwd_vault_v1';

function getOrCreateServerVaultSecret_() {
  try {
    const props = PropertiesService.getScriptProperties();
    let sec = props.getProperty('GBE_SERVER_VAULT_SECRET');
    if (!sec) {
      sec = Utilities.getUuid() + '-' + Utilities.getUuid();
      props.setProperty('GBE_SERVER_VAULT_SECRET', sec);
    }
    return sec;
  } catch (e) {
    return String(CONFIG.PASSWORD_SALT || 'GBE_DEFAULT_SALT') + '_vault_v1';
  }
}

function serverVaultXorBytes_(bytes, secret, nonce) {
  const out = [];
  let blockIdx = 0;
  let mask = [];
  for (let i = 0; i < bytes.length; i++) {
    if (i % 32 === 0) {
      mask = Utilities.computeDigest(
        Utilities.DigestAlgorithm.SHA_256,
        secret + ':' + nonce + ':' + blockIdx,
        Utilities.Charset.UTF_8,
      );
      blockIdx++;
    }
    const b = (bytes[i] + 256) % 256;
    const m = (mask[i % 32] + 256) % 256;
    out.push(b ^ m);
  }
  return out;
}

function serverVaultEncrypt_(plainText) {
  const secret = getOrCreateServerVaultSecret_();
  const nonce = Utilities.getUuid().slice(0, 12);
  const rawBytes = Utilities.newBlob(plainText, 'text/plain', 'v.txt').getBytes();
  const encBytes = serverVaultXorBytes_(rawBytes, secret, nonce);
  return 'v1:' + nonce + ':' + Utilities.base64Encode(encBytes);
}

function serverVaultDecrypt_(cipherText) {
  const raw = String(cipherText || '').trim();
  if (!raw || raw.indexOf('v1:') !== 0) return null;
  const parts = raw.split(':');
  if (parts.length < 3) return null;
  const nonce = parts[1];
  const b64 = parts.slice(2).join(':');
  try {
    const secret = getOrCreateServerVaultSecret_();
    const encBytes = Utilities.base64Decode(b64);
    const plainBytes = serverVaultXorBytes_(encBytes, secret, nonce);
    return Utilities.newBlob(plainBytes).getDataAsString('UTF-8');
  } catch (e) {
    return null;
  }
}

function readServerPasswordMap_(ss) {
  const cipher = readAppSettingValue_(ss, SERVER_PWD_VAULT_KEY);
  if (!cipher) return {};
  const plain = serverVaultDecrypt_(cipher);
  const parsed = safeParseJson_(plain, {});
  return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed : {};
}

function writeServerPasswordMap_(ss, map) {
  const cipher = serverVaultEncrypt_(JSON.stringify(map || {}));
  writeAppSettingValue_(ss, SERVER_PWD_VAULT_KEY, cipher);
}

function handleFetchStudentPasswords_(body) {
  const session = verifyToken_(body.token);
  if (!session || session.role !== 'teacher') {
    return { ok: false, passwords: {}, error: '僅限教師檢視學生密碼' };
  }
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const vault = readServerPasswordMap_(ss);
  const result = {};
  for (const k in vault) {
    if (k && vault[k]) result[k] = vault[k];
  }
  // 同時掃描 Users 分頁：
  // 1) 若老師直接在試算表 Users 的 passwordHash 欄輸入明碼（非 64 碼 SHA-256 雜湊），直接回傳該明碼！
  // 2) 若老師在試算表改過登入帳號，也可透過 userId（id:<userId>）找回原本備份的明碼！
  try {
    const usersSheet = getSheet_(ss, SHEET_DEFS.USERS);
    const rows = usersSheet.getDataRange().getValues();
    for (let i = 1; i < rows.length; i++) {
      const uid = String(rows[i][0] || '').trim();
      const role = String(rows[i][1] || '').trim().toLowerCase();
      const uname = String(rows[i][2] || '').trim().toLowerCase();
      const storedPass = String(rows[i][3] || '').trim();
      if (!uname || role === 'teacher') continue;
      const isSha256Hex = /^[0-9a-f]{64}$/i.test(storedPass);
      if (storedPass && !isSha256Hex) {
        result[uname] = storedPass;
      } else if (!result[uname] && uid && vault['id:' + uid]) {
        result[uname] = vault['id:' + uid];
      }
    }
  } catch (e) {}
  return { ok: true, passwords: result };
}

function handleSaveStudentPasswords_(body) {
  const session = verifyToken_(body.token);
  if (!session || session.role !== 'teacher') {
    return { ok: false, error: '僅限教師儲存學生密碼備份' };
  }
  const incoming = body.passwords && typeof body.passwords === 'object' ? body.passwords : {};
  return withLock_(function () {
    const ss = SpreadsheetApp.getActiveSpreadsheet();
    const current = readServerPasswordMap_(ss);
    // 建立 username -> userId 對照，一併存成 id:<userId>，之後即使老師在試算表直接改帳號也不會遺失明碼
    const unameToUid = {};
    try {
      const rows = getSheet_(ss, SHEET_DEFS.USERS).getDataRange().getValues();
      for (let i = 1; i < rows.length; i++) {
        const uid = String(rows[i][0] || '').trim();
        const uname = String(rows[i][2] || '').trim().toLowerCase();
        if (uid && uname) unameToUid[uname] = uid;
      }
    } catch (e) {}
    for (const k in incoming) {
      const u = String(k || '').trim().toLowerCase();
      const p = String(incoming[k] || '').trim();
      if (u && p) {
        current[u] = p;
        if (unameToUid[u]) current['id:' + unameToUid[u]] = p;
      }
    }
    writeServerPasswordMap_(ss, current);
    return { ok: true };
  });
}

/**
 * 教師批次刪除已移除之學生帳號（同步清理 Users、PlayerProgress 與 ActiveSessions）
 */
function handleDeleteStudents_(body) {
  const session = verifyToken_(body.token);
  if (!session || session.role !== 'teacher') {
    return { ok: false, deletedCount: 0, error: '僅限教師刪除學生帳號' };
  }
  const rawNames = Array.isArray(body.usernames) ? body.usernames : [];
  const targetSet = {};
  for (let i = 0; i < rawNames.length; i++) {
    const u = String(rawNames[i] || '').trim().toLowerCase();
    if (u) targetSet[u] = true;
  }
  if (Object.keys(targetSet).length === 0) {
    return { ok: true, deletedCount: 0 };
  }

  return withLock_(function () {
    const ss = SpreadsheetApp.getActiveSpreadsheet();
    const usersSheet = getSheet_(ss, SHEET_DEFS.USERS);
    const rows = usersSheet.getDataRange().getValues();
    const deletedUserIds = {};
    let deletedCount = 0;

    // 由下往上刪列，避免列號位移
    for (let r = rows.length - 1; r >= 1; r--) {
      const role = String(rows[r][1] || '').trim();
      const uname = String(rows[r][2] || '').trim().toLowerCase();
      if (role === 'student' && targetSet[uname]) {
        const uid = String(rows[r][0] || '').trim();
        if (uid) deletedUserIds[uid] = true;
        usersSheet.deleteRow(r + 1);
        deletedCount += 1;
      }
    }

    if (deletedCount > 0) {
      const pwdMap = readServerPasswordMap_(ss);
      let removedAny = false;
      for (const uname in targetSet) {
        if (pwdMap[uname] !== undefined) {
          delete pwdMap[uname];
          removedAny = true;
        }
      }
      if (removedAny) writeServerPasswordMap_(ss, pwdMap);
    }

    if (deletedCount > 0 && Object.keys(deletedUserIds).length > 0) {
      // 同步清理 PlayerProgress 與 ActiveSessions 對應列
      const progSheet = getSheet_(ss, SHEET_DEFS.PROGRESS);
      const pRows = progSheet.getDataRange().getValues();
      for (let i = pRows.length - 1; i >= 1; i--) {
        const key = String(pRows[i][0] || '');
        const baseUid = key.indexOf('::') >= 0 ? key.split('::')[0] : key;
        if (deletedUserIds[baseUid]) {
          progSheet.deleteRow(i + 1);
        }
      }

      const sessSheet = ensureSheet_(ss, SHEET_DEFS.ACTIVE_SESSIONS);
      const sRows = sessSheet.getDataRange().getValues();
      for (let i = sRows.length - 1; i >= 1; i--) {
        const uid = String(sRows[i][0] || '').trim();
        if (deletedUserIds[uid]) {
          sessSheet.deleteRow(i + 1);
        }
      }
    }

    return { ok: true, deletedCount: deletedCount };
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

/* ==================== 守望者小隊組隊系統 (Co-op Squad & Trading Post) ==================== */

const SQUAD_TACTICAL_IDS_ = ['tac_magnifier', 'tac_hourglass', 'tac_wisdom_potion', 'tac_guardian_leaf'];
const SQUAD_TACTICAL_NAMES_ = {
  tac_magnifier: '破霧放大鏡',
  tac_hourglass: '時光沙漏',
  tac_wisdom_potion: '智慧藥水',
  tac_guardian_leaf: '守護葉片',
};
const SQUAD_STARTER_GEAR_ = [
  'sw_common_blade',
  'mg_common_wand',
  'ar_common_bow',
  'rg_common_dagger',
  'starter_cloth',
  'adventurer_cape',
  'starter_clover',
];

function calcSquadBossMaxHp_(activeCount, tier) {
  const n = Math.max(1, Math.min(5, Math.floor(Number(activeCount) || 3)));
  const t = Math.max(1, Math.floor(Number(tier) || 1));
  return n * (1200 + (t - 1) * 350);
}

function calcSquadDailyCap_(maxHp, ratio) {
  const r = Number(ratio) > 0 ? Number(ratio) : 0.4;
  return Math.max(200, Math.round(Number(maxHp || 3600) * r));
}

/**
 * 小隊缺席保底支援：若隊內已有活動紀錄且有隊員超過 3 天（72 小時）未出擊，
 * 自動放寬活躍隊員單日輸出上限（40% → 最多 75%），避免認真學生被卡關。
 */
function calcSquadInactiveSupport_(ss, squad) {
  const members = squad.memberIds || [];
  if (members.length <= 1) return { inactiveCount: 0, capRatio: 0.4 };
  const rows = ensureSheet_(ss, SHEET_DEFS.SQUAD_CONTRIBS).getDataRange().getValues().slice(1);
  const lastActiveByUser = {};
  let hasAnyActivity = false;
  for (let i = 0; i < rows.length; i++) {
    const c = rowToContrib_(rows[i]);
    if (c.squadId === squad.squadId && c.lastActiveAt) {
      lastActiveByUser[c.userId] = c.lastActiveAt;
      hasAnyActivity = true;
    }
  }
  if (!hasAnyActivity) return { inactiveCount: 0, capRatio: 0.4 };
  const cutoffMs = Date.now() - 72 * 3600 * 1000;
  let inactiveCount = 0;
  for (let j = 0; j < members.length; j++) {
    const ts = Date.parse(lastActiveByUser[members[j]] || '');
    if (isNaN(ts) || ts < cutoffMs) inactiveCount += 1;
  }
  if (inactiveCount <= 0) return { inactiveCount: 0, capRatio: 0.4 };
  const capRatio = Math.min(0.75, 0.4 + inactiveCount * 0.125);
  return { inactiveCount: inactiveCount, capRatio: capRatio };
}

function createDefaultRaidBoss_(tier, activeCount) {
  const maxHp = calcSquadBossMaxHp_(activeCount, tier);
  const shieldMax = Math.max(6, Math.ceil(Math.max(1, activeCount) * 3));
  const names = ['混淆巨獸・霧影領主', '迷思融合魔像', '錯題風暴巨龍', '混沌遺忘古神'];
  return {
    id: 'raid_chaos_behemoth',
    name: names[(Math.max(1, tier) - 1) % names.length] + ' Lv.' + Math.max(1, tier),
    maxHp: maxHp,
    currentHp: maxHp,
    isWeakened: false,
    shields: {
      mandarin: { max: shieldMax, current: shieldMax },
      math: { max: shieldMax, current: shieldMax },
      social: { max: shieldMax, current: shieldMax },
    },
  };
}

function rowToSquad_(r) {
  return {
    squadId: String(r[0] || ''),
    name: String(r[1] || '守望者小隊'),
    memberIds: safeParseJson_(r[2], []),
    inactiveMemberIds: safeParseJson_(r[3], []),
    raidTier: Math.max(1, Number(r[4] || 1)),
    boss: safeParseJson_(r[5], createDefaultRaidBoss_(1, 3)),
    relayLogs: safeParseJson_(r[6], []),
    rewardClaimedUserIds: safeParseJson_(r[7], []),
    updatedAt: String(r[8] || ''),
  };
}

function squadToRow_(s) {
  return [
    sanitizeCell_(s.squadId),
    sanitizeCell_(s.name),
    JSON.stringify(Array.isArray(s.memberIds) ? s.memberIds : []),
    JSON.stringify(Array.isArray(s.inactiveMemberIds) ? s.inactiveMemberIds : []),
    Math.max(1, Number(s.raidTier || 1)),
    JSON.stringify(s.boss || createDefaultRaidBoss_(1, 3)),
    JSON.stringify(Array.isArray(s.relayLogs) ? s.relayLogs.slice(0, 30) : []),
    JSON.stringify(Array.isArray(s.rewardClaimedUserIds) ? s.rewardClaimedUserIds : []),
    String(s.updatedAt || nowTaipeiIso_()),
  ];
}

function rowToContrib_(r) {
  return {
    squadId: String(r[0] || ''),
    userId: String(r[1] || ''),
    displayName: String(r[2] || ''),
    totalAnswered: Number(r[3] || 0),
    totalDamage: Number(r[4] || 0),
    totalTrades: Number(r[5] || 0),
    dailyDamageMap: safeParseJson_(r[6], {}),
    dailyTradeMap: safeParseJson_(r[7], {}),
    lastActiveAt: String(r[8] || ''),
  };
}

function rowToTradeOffer_(r) {
  return {
    offerId: String(r[0] || ''),
    squadId: String(r[1] || ''),
    fromUserId: String(r[2] || ''),
    fromDisplayName: String(r[3] || ''),
    offerKind: String(r[4] || 'consumable'),
    offeredItemId: String(r[5] || ''),
    offeredRarity: String(r[6] || '') || undefined,
    requestedMode: String(r[7] || 'free_gift'),
    requestedItemId: String(r[8] || '') || undefined,
    status: String(r[9] || 'open'),
    createdAt: String(r[10] || ''),
    expiresAt: String(r[11] || ''),
    completedByUserId: String(r[12] || '') || undefined,
    completedByDisplayName: String(r[13] || '') || undefined,
  };
}

function expireStaleTradeOffers_(ss) {
  const sheet = ensureSheet_(ss, SHEET_DEFS.TRADE_OFFERS);
  const rows = sheet.getDataRange().getValues();
  const nowMs = Date.now();
  const result = [];
  for (let i = 1; i < rows.length; i++) {
    const offer = rowToTradeOffer_(rows[i]);
    if (!offer.offerId) continue;
    const expMs = Date.parse(offer.expiresAt);
    if (offer.status === 'open' && !isNaN(expMs) && nowMs >= expMs) {
      offer.status = 'expired';
      sheet.getRange(i + 1, 10).setValue('expired');
      const ownerProg = loadProgressRow_(ss, offer.fromUserId);
      if (ownerProg) {
        ownerProg.inventoryIds = (ownerProg.inventoryIds || []).concat([offer.offeredItemId]);
        ownerProg.updatedAt = nowTaipeiIso_();
        saveProgressRow_(ss, ownerProg);
      }
    }
    result.push(offer);
  }
  return result;
}

function upsertSquadContrib_(ss, squadId, userId, displayName, mutator) {
  const sheet = ensureSheet_(ss, SHEET_DEFS.SQUAD_CONTRIBS);
  const rows = sheet.getDataRange().getValues();
  let rowIndex = -1;
  let contrib = {
    squadId: squadId,
    userId: userId,
    displayName: displayName,
    totalAnswered: 0,
    totalDamage: 0,
    totalTrades: 0,
    dailyDamageMap: {},
    dailyTradeMap: {},
    lastActiveAt: '',
  };
  for (let i = 1; i < rows.length; i++) {
    if (String(rows[i][0]) === squadId && String(rows[i][1]) === userId) {
      rowIndex = i + 1;
      contrib = rowToContrib_(rows[i]);
      if (displayName) contrib.displayName = displayName;
      break;
    }
  }
  mutator(contrib);
  const vals = [
    sanitizeCell_(contrib.squadId),
    sanitizeCell_(contrib.userId),
    sanitizeCell_(contrib.displayName),
    contrib.totalAnswered,
    contrib.totalDamage,
    contrib.totalTrades,
    JSON.stringify(contrib.dailyDamageMap || {}),
    JSON.stringify(contrib.dailyTradeMap || {}),
    String(contrib.lastActiveAt || nowTaipeiIso_()),
  ];
  if (rowIndex > 0) {
    sheet.getRange(rowIndex, 1, 1, vals.length).setValues([vals]);
  } else {
    sheet.appendRow(vals);
  }
  return contrib;
}

function getUserDisplayName_(ss, userId) {
  const rows = getSheet_(ss, SHEET_DEFS.USERS).getDataRange().getValues();
  for (let i = 1; i < rows.length; i++) {
    if (String(rows[i][0]) === userId) {
      return String(rows[i][4] || rows[i][2] || userId);
    }
  }
  return userId;
}

function handleFetchMySquad_(body) {
  const session = verifyToken_(body.token);
  if (!session) return { ok: false, error: '登入憑證已過期，請重新登入' };

  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let allOffers = null;
  try {
    const cache = CacheService.getScriptCache();
    if (!cache.get('trade_expire_check_v1')) {
      cache.put('trade_expire_check_v1', '1', 180);
      try {
        allOffers = withLock_(function () {
          return expireStaleTradeOffers_(ss);
        });
      } catch (e) {
        allOffers = null;
      }
    }
  } catch (e) {
    allOffers = null;
  }

  if (!allOffers) {
    const nowMs = Date.now();
    const offerRows = ensureSheet_(ss, SHEET_DEFS.TRADE_OFFERS).getDataRange().getValues();
    allOffers = [];
    for (let i = 1; i < offerRows.length; i++) {
      const offer = rowToTradeOffer_(offerRows[i]);
      if (!offer.offerId) continue;
      const expMs = Date.parse(offer.expiresAt);
      if (offer.status === 'open' && !isNaN(expMs) && nowMs >= expMs) continue;
      allOffers.push(offer);
    }
  }

  const squadRows = ensureSheet_(ss, SHEET_DEFS.SQUADS).getDataRange().getValues().slice(1);
  let mySquad = null;
  for (let i = 0; i < squadRows.length; i++) {
    const sq = rowToSquad_(squadRows[i]);
    if (sq.memberIds.indexOf(session.userId) >= 0) {
      mySquad = sq;
      break;
    }
  }
  if (!mySquad) {
    return { ok: true, squad: null, contributions: [], tradeOffers: [], memberNames: {} };
  }

  const userRows = getSheet_(ss, SHEET_DEFS.USERS).getDataRange().getValues().slice(1);
  const memberNames = {};
  for (let i = 0; i < userRows.length; i++) {
    const uid = String(userRows[i][0] || '');
    if (mySquad.memberIds.indexOf(uid) >= 0) {
      const seat = String(userRows[i][5] || '').trim();
      const dname = String(userRows[i][4] || userRows[i][2] || uid);
      memberNames[uid] = seat ? seat + '號 ' + dname : dname;
    }
  }

  const contribRows = ensureSheet_(ss, SHEET_DEFS.SQUAD_CONTRIBS).getDataRange().getValues().slice(1);
  const contributions = [];
  for (let i = 0; i < contribRows.length; i++) {
    const c = rowToContrib_(contribRows[i]);
    if (c.squadId === mySquad.squadId) contributions.push(c);
  }

  const tradeOffers = allOffers.filter(function (o) {
    return o.squadId === mySquad.squadId && o.status === 'open';
  });

  return {
    ok: true,
    squad: mySquad,
    contributions: contributions,
    tradeOffers: tradeOffers,
    memberNames: memberNames,
  };
}

function handleFetchAllSquads_(body) {
  const session = verifyToken_(body.token);
  if (!session || session.role !== 'teacher') {
    return { ok: false, error: '僅限教師讀取全班小隊監控資料' };
  }
  return withLock_(function () {
    const ss = SpreadsheetApp.getActiveSpreadsheet();
    const tradeOffers = expireStaleTradeOffers_(ss);
    const squads = ensureSheet_(ss, SHEET_DEFS.SQUADS)
      .getDataRange()
      .getValues()
      .slice(1)
      .map(rowToSquad_)
      .filter(function (s) { return Boolean(s.squadId); });
    const contributions = ensureSheet_(ss, SHEET_DEFS.SQUAD_CONTRIBS)
      .getDataRange()
      .getValues()
      .slice(1)
      .map(rowToContrib_)
      .filter(function (c) { return Boolean(c.squadId && c.userId); });
    return { ok: true, squads: squads, contributions: contributions, tradeOffers: tradeOffers };
  });
}

function handleSaveSquadsConfig_(body) {
  const session = verifyToken_(body.token);
  if (!session || session.role !== 'teacher') {
    return { ok: false, error: '僅限教師修改小隊分組設定' };
  }
  const squads = Array.isArray(body.squads) ? body.squads : [];
  return withLock_(function () {
    const ss = SpreadsheetApp.getActiveSpreadsheet();
    const sheet = ensureSheet_(ss, SHEET_DEFS.SQUADS);
    if (sheet.getLastRow() > 1) {
      sheet.getRange(2, 1, sheet.getLastRow() - 1, SHEET_DEFS.SQUADS.headers.length).clearContent();
    }
    const rows = squads.map(squadToRow_);
    if (rows.length > 0) {
      sheet.getRange(2, 1, rows.length, SHEET_DEFS.SQUADS.headers.length).setValues(rows);
    }
    return { ok: true, savedCount: rows.length };
  });
}

function handleSubmitSquadRelayAttack_(body) {
  const session = verifyToken_(body.token);
  if (!session) return { ok: false, error: '登入憑證已過期，請重新登入' };
  const squadId = String(body.squadId || '').trim();
  const subject = String(body.subject || 'mandarin').trim();
  const rawDamage = Math.max(0, Math.min(5000, Math.round(Number(body.damageDealt) || 0)));
  const correctCount = Math.max(0, Math.min(50, Math.round(Number(body.correctCount) || 0)));
  const answeredCount = Math.max(0, Math.min(50, Math.round(Number(body.answeredCount) || 0)));
  const cheerTag = String(body.cheerTag || '換你接力啦！').slice(0, 40);

  return withIdempotency_('squad_hit', body, function () {
  return withLock_(function () {
    const ss = SpreadsheetApp.getActiveSpreadsheet();
    const sheet = ensureSheet_(ss, SHEET_DEFS.SQUADS);
    const rows = sheet.getDataRange().getValues();
    let rowIdx = -1;
    let squad = null;
    for (let i = 1; i < rows.length; i++) {
      if (String(rows[i][0]) === squadId) {
        rowIdx = i + 1;
        squad = rowToSquad_(rows[i]);
        break;
      }
    }
    if (!squad) return { ok: false, error: '找不到對應的守望者小隊' };
    if (squad.memberIds.indexOf(session.userId) === -1) {
      return { ok: false, error: '你不屬於此守望者小隊' };
    }

    const displayName = getUserDisplayName_(ss, session.userId);
    const todayKey = nowTaipeiIso_().slice(0, 10);
    const support = calcSquadInactiveSupport_(ss, squad);
    const dailyCap = calcSquadDailyCap_(squad.boss.maxHp, support.capRatio);

    let effectiveDamage = 0;
    let hitDailyCap = false;
    let shieldBrokenNow = false;
    let bossDefeatedNow = false;

    upsertSquadContrib_(ss, squadId, session.userId, displayName, function (c) {
      const already = Number((c.dailyDamageMap && c.dailyDamageMap[todayKey]) || 0);
      const remaining = Math.max(0, dailyCap - already);
      const mult = squad.boss.isWeakened ? 1.8 : 1;
      const scaled = Math.round(rawDamage * mult);
      effectiveDamage = Math.min(remaining, scaled);
      hitDailyCap = already + effectiveDamage >= dailyCap;

      c.totalAnswered = Number(c.totalAnswered || 0) + answeredCount;
      c.totalDamage = Number(c.totalDamage || 0) + effectiveDamage;
      c.dailyDamageMap = c.dailyDamageMap || {};
      c.dailyDamageMap[todayKey] = already + effectiveDamage;
      c.lastActiveAt = nowTaipeiIso_();
    });

    if (squad.boss.shields && squad.boss.shields[subject]) {
      const prevShield = Number(squad.boss.shields[subject].current || 0);
      const nextShield = Math.max(0, prevShield - correctCount);
      squad.boss.shields[subject].current = nextShield;
      if (prevShield > 0 && nextShield === 0) shieldBrokenNow = true;
    }

    const allBroken =
      squad.boss.shields &&
      squad.boss.shields.mandarin.current === 0 &&
      squad.boss.shields.math.current === 0 &&
      squad.boss.shields.social.current === 0;
    squad.boss.isWeakened = Boolean(allBroken);

    const prevHp = Number(squad.boss.currentHp || 0);
    squad.boss.currentHp = Math.max(0, prevHp - effectiveDamage);
    bossDefeatedNow = prevHp > 0 && squad.boss.currentHp === 0;

    const logEntry = {
      logId: 'rl-' + Date.now(),
      userId: session.userId,
      displayName: displayName,
      subject: subject,
      damageDealt: effectiveDamage,
      answeredCount: answeredCount,
      shieldBroken: shieldBrokenNow ? subject : null,
      cheerTag: cheerTag,
      createdAt: nowTaipeiIso_(),
    };
    squad.relayLogs = [logEntry].concat(squad.relayLogs || []).slice(0, 30);
    squad.updatedAt = nowTaipeiIso_();

    sheet.getRange(rowIdx, 1, 1, SHEET_DEFS.SQUADS.headers.length).setValues([squadToRow_(squad)]);
    return {
      ok: true,
      effectiveDamage: effectiveDamage,
      hitDailyCap: hitDailyCap,
      shieldBrokenNow: shieldBrokenNow,
      bossDefeatedNow: bossDefeatedNow,
      squad: squad,
    };
  });
  });
}

function handleClaimSquadBossReward_(body) {
  const session = verifyToken_(body.token);
  if (!session) return { ok: false, error: '登入憑證已過期，請重新登入' };
  const squadId = String(body.squadId || '').trim();

  return withIdempotency_('squad_claim', body, function () {
  return withLock_(function () {
    const ss = SpreadsheetApp.getActiveSpreadsheet();
    const sheet = ensureSheet_(ss, SHEET_DEFS.SQUADS);
    const rows = sheet.getDataRange().getValues();
    let rowIdx = -1;
    let squad = null;
    for (let i = 1; i < rows.length; i++) {
      if (String(rows[i][0]) === squadId) {
        rowIdx = i + 1;
        squad = rowToSquad_(rows[i]);
        break;
      }
    }
    if (!squad) return { ok: false, error: '找不到小隊' };
    if (squad.memberIds.indexOf(session.userId) === -1) return { ok: false, error: '非此小隊成員' };
    if (Number(squad.boss.currentHp || 0) > 0) return { ok: false, error: '魔王尚未被討伐喔！' };
    if ((squad.rewardClaimedUserIds || []).indexOf(session.userId) >= 0) {
      return { ok: false, error: '你已經領取過本輪全隊討伐獎勵囉！' };
    }

    const rewardCoins = 180 + squad.raidTier * 40;
    const rewardExp = 120 + squad.raidTier * 30;
    const tacId = SQUAD_TACTICAL_IDS_[Math.floor(Math.random() * SQUAD_TACTICAL_IDS_.length)];
    const prog = loadProgressRow_(ss, session.userId) || createDefaultProgress_(session.userId);
    prog.coins = Number(prog.coins || 0) + rewardCoins;
    prog.exp = Number(prog.exp || 0) + rewardExp;
    while (prog.exp >= getExpRequiredForLevel_(prog.level)) {
      prog.exp -= getExpRequiredForLevel_(prog.level);
      prog.level += 1;
    }
    prog.inventoryIds = (prog.inventoryIds || []).concat([tacId]);
    prog.updatedAt = nowTaipeiIso_();
    saveProgressRow_(ss, prog);

    squad.rewardClaimedUserIds = (squad.rewardClaimedUserIds || []).concat([session.userId]);
    squad.updatedAt = nowTaipeiIso_();
    sheet.getRange(rowIdx, 1, 1, SHEET_DEFS.SQUADS.headers.length).setValues([squadToRow_(squad)]);

    return {
      ok: true,
      rewardCoins: rewardCoins,
      rewardExp: rewardExp,
      tacticalItemId: tacId,
      tacticalItemName: SQUAD_TACTICAL_NAMES_[tacId] || tacId,
      progress: prog,
      squad: squad,
    };
  });
  });
}

function handleAdvanceSquadBoss_(body) {
  const session = verifyToken_(body.token);
  if (!session) return { ok: false, error: '登入憑證已過期' };
  const squadId = String(body.squadId || '').trim();

  return withLock_(function () {
    const ss = SpreadsheetApp.getActiveSpreadsheet();
    const sheet = ensureSheet_(ss, SHEET_DEFS.SQUADS);
    const rows = sheet.getDataRange().getValues();
    let rowIdx = -1;
    let squad = null;
    for (let i = 1; i < rows.length; i++) {
      if (String(rows[i][0]) === squadId) {
        rowIdx = i + 1;
        squad = rowToSquad_(rows[i]);
        break;
      }
    }
    if (!squad) return { ok: false, error: '找不到小隊' };
    if (session.role !== 'teacher' && squad.memberIds.indexOf(session.userId) === -1) {
      return { ok: false, error: '權限不足' };
    }
    if (session.role !== 'teacher' && Number(squad.boss.currentHp || 0) > 0) {
      return { ok: false, error: '請先擊敗目前魔王再召喚下一階！' };
    }
    const activeCount = Math.max(
      1,
      squad.memberIds.filter(function (id) {
        return (squad.inactiveMemberIds || []).indexOf(id) === -1;
      }).length,
    );
    squad.raidTier = Math.max(1, Number(squad.raidTier || 1)) + 1;
    squad.boss = createDefaultRaidBoss_(squad.raidTier, activeCount);
    squad.rewardClaimedUserIds = [];
    squad.updatedAt = nowTaipeiIso_();
    sheet.getRange(rowIdx, 1, 1, SHEET_DEFS.SQUADS.headers.length).setValues([squadToRow_(squad)]);
    return { ok: true, squad: squad };
  });
}

function handleCreateTradeOffer_(body) {
  const session = verifyToken_(body.token);
  if (!session) return { ok: false, error: '登入憑證已過期' };
  const squadId = String(body.squadId || '').trim();
  const offerKind = String(body.offerKind || 'consumable');
  const offeredItemId = String(body.offeredItemId || '').trim();
  const offeredRarity = String(body.offeredRarity || '').trim();
  const requestedMode = String(body.requestedMode || 'free_gift');
  const requestedItemId = String(body.requestedItemId || '').trim();

  if (!offeredItemId || SQUAD_STARTER_GEAR_.indexOf(offeredItemId) >= 0) {
    return { ok: false, error: '新手基礎裝備或無效物品不可上架交換' };
  }

  return withIdempotency_('trade_create', body, function () {
  return withLock_(function () {
    const ss = SpreadsheetApp.getActiveSpreadsheet();
    expireStaleTradeOffers_(ss);
    const prog = loadProgressRow_(ss, session.userId);
    if (!prog) return { ok: false, error: '找不到學生進度' };

    const inv = (prog.inventoryIds || []).slice();
    const pos = inv.indexOf(offeredItemId);
    if (pos === -1) return { ok: false, error: '你的背包裡沒有此物品喔！' };

    const todayKey = nowTaipeiIso_().slice(0, 10);
    const displayName = getUserDisplayName_(ss, session.userId);
    let overLimit = false;
    upsertSquadContrib_(ss, squadId, session.userId, displayName, function (c) {
      const used = Number((c.dailyTradeMap && c.dailyTradeMap[todayKey]) || 0);
      if (used >= 3) {
        overLimit = true;
        return;
      }
      c.dailyTradeMap = c.dailyTradeMap || {};
      c.dailyTradeMap[todayKey] = used + 1;
      c.totalTrades = Number(c.totalTrades || 0) + 1;
      c.lastActiveAt = nowTaipeiIso_();
    });
    if (overLimit) {
      return { ok: false, error: '今日物資交換／上架次數已達上限（3 次），明天再來互助吧！' };
    }

    inv.splice(pos, 1);
    prog.inventoryIds = inv;
    prog.updatedAt = nowTaipeiIso_();
    saveProgressRow_(ss, prog);

    const nowMs = Date.now();
    const offer = {
      offerId: 'tr-' + nowMs + '-' + Math.floor(Math.random() * 1000),
      squadId: squadId,
      fromUserId: session.userId,
      fromDisplayName: displayName,
      offerKind: offerKind,
      offeredItemId: offeredItemId,
      offeredRarity: offeredRarity || undefined,
      requestedMode: requestedMode,
      requestedItemId: requestedItemId || undefined,
      status: 'open',
      createdAt: new Date(nowMs).toISOString(),
      expiresAt: new Date(nowMs + 48 * 3600 * 1000).toISOString(),
    };

    const sheet = ensureSheet_(ss, SHEET_DEFS.TRADE_OFFERS);
    sheet.appendRow([
      sanitizeCell_(offer.offerId),
      sanitizeCell_(offer.squadId),
      sanitizeCell_(offer.fromUserId),
      sanitizeCell_(offer.fromDisplayName),
      sanitizeCell_(offer.offerKind),
      sanitizeCell_(offer.offeredItemId),
      sanitizeCell_(offer.offeredRarity || ''),
      sanitizeCell_(offer.requestedMode),
      sanitizeCell_(offer.requestedItemId || ''),
      'open',
      offer.createdAt,
      offer.expiresAt,
      '',
      '',
    ]);

    return { ok: true, offer: offer, progress: prog };
  });
  });
}

function handleAcceptTradeOffer_(body) {
  const session = verifyToken_(body.token);
  if (!session) return { ok: false, error: '登入憑證已過期' };
  const offerId = String(body.offerId || '').trim();
  const counterItemId = String(body.counterItemId || '').trim();

  return withIdempotency_('trade_accept', body, function () {
  return withLock_(function () {
    const ss = SpreadsheetApp.getActiveSpreadsheet();
    expireStaleTradeOffers_(ss);
    const sheet = ensureSheet_(ss, SHEET_DEFS.TRADE_OFFERS);
    const rows = sheet.getDataRange().getValues();
    let rowIdx = -1;
    let offer = null;
    for (let i = 1; i < rows.length; i++) {
      if (String(rows[i][0]) === offerId) {
        rowIdx = i + 1;
        offer = rowToTradeOffer_(rows[i]);
        break;
      }
    }
    if (!offer) return { ok: false, error: '找不到此交換單' };
    if (offer.status !== 'open') return { ok: false, error: '此交換單已成交或已過期' };
    if (offer.fromUserId === session.userId) return { ok: false, error: '不能領取自己上架的物品喔！' };

    // 伺服器端驗證雙方屬於同一守望者小隊
    const sqRows = ensureSheet_(ss, SHEET_DEFS.SQUADS).getDataRange().getValues().slice(1);
    let inSameSquad = false;
    for (let s = 0; s < sqRows.length; s++) {
      const sq = rowToSquad_(sqRows[s]);
      if (sq.squadId === offer.squadId && sq.memberIds.indexOf(session.userId) >= 0) {
        inSameSquad = true;
        break;
      }
    }
    if (!inSameSquad) return { ok: false, error: '僅限同一守望者小隊的隊友進行交換' };

    const buyerProg = loadProgressRow_(ss, session.userId);
    const sellerProg = loadProgressRow_(ss, offer.fromUserId);
    if (!buyerProg || !sellerProg) return { ok: false, error: '找不到雙方玩家存檔' };

    const todayKey = nowTaipeiIso_().slice(0, 10);
    const buyerName = getUserDisplayName_(ss, session.userId);
    let overLimit = false;
    upsertSquadContrib_(ss, offer.squadId, session.userId, buyerName, function (c) {
      const used = Number((c.dailyTradeMap && c.dailyTradeMap[todayKey]) || 0);
      if (used >= 3) {
        overLimit = true;
        return;
      }
      c.dailyTradeMap = c.dailyTradeMap || {};
      c.dailyTradeMap[todayKey] = used + 1;
      c.totalTrades = Number(c.totalTrades || 0) + 1;
      c.lastActiveAt = nowTaipeiIso_();
    });
    if (overLimit) {
      return { ok: false, error: '今日交換／領取次數已達上限（3 次）！' };
    }

    const buyerInv = (buyerProg.inventoryIds || []).slice();
    const sellerInv = (sellerProg.inventoryIds || []).slice();

    if (offer.requestedMode === 'specific') {
      const reqId = offer.requestedItemId || '';
      const pos = buyerInv.indexOf(reqId);
      if (pos === -1) return { ok: false, error: '你的背包裡沒有對方指定的交換道具' };
      buyerInv.splice(pos, 1);
      sellerInv.push(reqId);
    } else if (offer.requestedMode === 'same_rarity_any') {
      if (!counterItemId || SQUAD_STARTER_GEAR_.indexOf(counterItemId) >= 0) {
        return { ok: false, error: '請選擇一件同階級的非新手裝備進行交換' };
      }
      // 伺服器端二次校驗同稀有度（依裝備 ID 階層標記比對，防封包竄改以低換高）
      const rarityMatch = function (id) {
        const m = String(id).match(/(common|uncommon|rare|epic|legendary|mythic|eternal)/);
        return m ? m[1] : '';
      };
      const expectedRarity = offer.offeredRarity || rarityMatch(offer.offeredItemId);
      const counterRarity = rarityMatch(counterItemId);
      if (expectedRarity && counterRarity && expectedRarity !== counterRarity) {
        return { ok: false, error: '伺服器檢核失敗：僅限使用相同稀有度的裝備進行公平交換！' };
      }
      const pos = buyerInv.indexOf(counterItemId);
      if (pos === -1) return { ok: false, error: '你的背包裡沒有這件裝備' };
      buyerInv.splice(pos, 1);
      sellerInv.push(counterItemId);
    }

    buyerInv.push(offer.offeredItemId);
    const nowIso = nowTaipeiIso_();
    buyerProg.inventoryIds = buyerInv;
    buyerProg.updatedAt = nowIso;
    sellerProg.inventoryIds = sellerInv;
    sellerProg.updatedAt = nowIso;
    saveProgressRow_(ss, buyerProg);
    saveProgressRow_(ss, sellerProg);

    sheet.getRange(rowIdx, 10).setValue('completed');
    sheet.getRange(rowIdx, 13).setValue(sanitizeCell_(session.userId));
    sheet.getRange(rowIdx, 14).setValue(sanitizeCell_(buyerName));

    return { ok: true, progress: buyerProg };
  });
  });
}

function handleCancelTradeOffer_(body) {
  const session = verifyToken_(body.token);
  if (!session) return { ok: false, error: '登入憑證已過期' };
  const offerId = String(body.offerId || '').trim();

  return withLock_(function () {
    const ss = SpreadsheetApp.getActiveSpreadsheet();
    expireStaleTradeOffers_(ss);
    const sheet = ensureSheet_(ss, SHEET_DEFS.TRADE_OFFERS);
    const rows = sheet.getDataRange().getValues();
    let rowIdx = -1;
    let offer = null;
    for (let i = 1; i < rows.length; i++) {
      if (String(rows[i][0]) === offerId) {
        rowIdx = i + 1;
        offer = rowToTradeOffer_(rows[i]);
        break;
      }
    }
    if (!offer) return { ok: false, error: '找不到此交換單' };
    if (offer.fromUserId !== session.userId || offer.status !== 'open') {
      return { ok: false, error: '只能撤回自己尚未成交的掛單' };
    }
    const prog = loadProgressRow_(ss, session.userId);
    if (!prog) return { ok: false, error: '找不到存檔' };
    prog.inventoryIds = (prog.inventoryIds || []).concat([offer.offeredItemId]);
    prog.updatedAt = nowTaipeiIso_();
    saveProgressRow_(ss, prog);
    sheet.getRange(rowIdx, 10).setValue('cancelled');
    return { ok: true, progress: prog };
  });
}

/* ==================== 每週進步王・雙軌榮譽榜・小組攻略進度 (Honor Board) ==================== */

function handleFetchHonorBoard_(body) {
  const session = verifyToken_(body.token);
  if (!session) return { ok: false, code: 'SESSION_EXPIRED', error: '登入憑證已失效' };

  const cache = CacheService.getScriptCache();
  try {
    const cached = cache.get('honor_board_v1');
    if (cached) {
      const parsed = safeParseJson_(cached, null);
      if (parsed) return { ok: true, board: parsed };
    }
  } catch (e) {}

  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const userRows = getSheet_(ss, SHEET_DEFS.USERS).getDataRange().getValues().slice(1);
  const students = {};
  for (let i = 0; i < userRows.length; i++) {
    if (String(userRows[i][1]) !== 'student') continue;
    const uid = String(userRows[i][0] || '');
    if (!uid) continue;
    students[uid] = {
      userId: uid,
      displayName: String(userRows[i][4] || userRows[i][2] || uid),
      seatNo: String(userRows[i][5] || ''),
      level: 1,
      totalFloors: 0,
      wrongRemaining: 0,
      weeklyAnswered: 0,
      weeklyCorrect: 0,
    };
  }

  const progRows = getSheet_(ss, SHEET_DEFS.PROGRESS).getDataRange().getValues().slice(1);
  const profileId = getActiveStoryProfileId_(ss);
  for (let i = 0; i < progRows.length; i++) {
    const rawKey = String(progRows[i][0] || '');
    let uid = rawKey;
    if (profileId && profileId !== 'default') {
      const suffix = '::' + profileId;
      if (rawKey.indexOf(suffix) === -1) continue;
      uid = rawKey.slice(0, rawKey.length - suffix.length);
    } else if (rawKey.indexOf('::') >= 0) {
      continue;
    }
    const st = students[uid];
    if (!st) continue;
    const floors = safeParseJson_(progRows[i][15], { mandarin: 1, math: 1, social: 1, demon: 1 });
    const cleared =
      Math.max(0, Number(floors.mandarin || 1) - 1) +
      Math.max(0, Number(floors.math || 1) - 1) +
      Math.max(0, Number(floors.social || 1) - 1) +
      Math.max(0, Number(floors.demon || 1) - 1);
    st.level = Math.max(1, Number(progRows[i][2] || 1));
    st.totalFloors = cleared;
    const wb = safeParseJson_(progRows[i][13], {});
    st.wrongRemaining = wb && typeof wb === 'object' ? Object.keys(wb).length : 0;
  }

  const sevenDaysAgoMs = Date.now() - 7 * 24 * 3600 * 1000;
  const logRows = getSheet_(ss, SHEET_DEFS.LOGS).getDataRange().getValues().slice(1);
  for (let i = 0; i < logRows.length; i++) {
    const uid = String(logRows[i][1] || '');
    const st = students[uid];
    if (!st) continue;
    const ts = Date.parse(String(logRows[i][7] || ''));
    if (!isNaN(ts) && ts >= sevenDaysAgoMs) {
      st.weeklyAnswered += 1;
      if (logRows[i][5] === true || String(logRows[i][5]).toUpperCase() === 'TRUE') {
        st.weeklyCorrect += 1;
      }
    }
  }

  const list = Object.keys(students).map(function (k) { return students[k]; });

  // 1. 每週進步王（近 7 天成長積分 = 答對題數 × 15 + 總答題數 × 5）
  const weeklyMostImproved = list
    .map(function (s) {
      const growthScore = s.weeklyCorrect * 15 + s.weeklyAnswered * 5;
      const weeklyRate = s.weeklyAnswered > 0 ? Math.round((s.weeklyCorrect / s.weeklyAnswered) * 100) : 0;
      return {
        userId: s.userId,
        displayName: s.displayName,
        seatNo: s.seatNo,
        level: s.level,
        weeklyAnswered: s.weeklyAnswered,
        weeklyCorrect: s.weeklyCorrect,
        weeklyRate: weeklyRate,
        growthScore: growthScore,
      };
    })
    .sort(function (a, b) { return b.growthScore - a.growthScore || b.weeklyCorrect - a.weeklyCorrect; })
    .slice(0, 12);

  // 2. 雙軌榮譽榜 A：智慧總戰力榜（等級＋通關數）
  const powerRankings = list
    .map(function (s) {
      return {
        userId: s.userId,
        displayName: s.displayName,
        seatNo: s.seatNo,
        level: s.level,
        totalFloors: s.totalFloors,
        score: s.level * 100 + s.totalFloors * 15,
      };
    })
    .sort(function (a, b) { return b.score - a.score; })
    .slice(0, 12);

  // 3. 雙軌榮譽榜 B：勤學正確率榜（近 7 天至少 5 題以上者優先，依正確率與題數排序）
  const diligenceRankings = list
    .map(function (s) {
      const rate = s.weeklyAnswered > 0 ? Math.round((s.weeklyCorrect / s.weeklyAnswered) * 100) : 0;
      return {
        userId: s.userId,
        displayName: s.displayName,
        seatNo: s.seatNo,
        weeklyAnswered: s.weeklyAnswered,
        weeklyRate: rate,
        wrongRemaining: s.wrongRemaining,
      };
    })
    .sort(function (a, b) {
      const aQual = a.weeklyAnswered >= 5 ? 1 : 0;
      const bQual = b.weeklyAnswered >= 5 ? 1 : 0;
      if (bQual !== aQual) return bQual - aQual;
      if (b.weeklyRate !== a.weeklyRate) return b.weeklyRate - a.weeklyRate;
      return b.weeklyAnswered - a.weeklyAnswered;
    })
    .slice(0, 12);

  // 4. 小組攻略進度榜
  const squadRows = ensureSheet_(ss, SHEET_DEFS.SQUADS).getDataRange().getValues().slice(1);
  const squadProgress = squadRows
    .map(rowToSquad_)
    .filter(function (sq) { return Boolean(sq.squadId); })
    .map(function (sq) {
      const maxHp = Math.max(1, Number(sq.boss.maxHp || 1));
      const curHp = Math.max(0, Number(sq.boss.currentHp || 0));
      const progressPct = Math.min(100, Math.round(((maxHp - curHp) / maxHp) * 100));
      const brokenShields =
        (sq.boss.shields && sq.boss.shields.mandarin.current === 0 ? 1 : 0) +
        (sq.boss.shields && sq.boss.shields.math.current === 0 ? 1 : 0) +
        (sq.boss.shields && sq.boss.shields.social.current === 0 ? 1 : 0);
      return {
        squadId: sq.squadId,
        name: sq.name,
        memberCount: sq.memberIds.length,
        raidTier: sq.raidTier,
        bossName: sq.boss.name,
        currentHp: curHp,
        maxHp: maxHp,
        progressPct: progressPct,
        brokenShields: brokenShields,
        isWeakened: Boolean(sq.boss.isWeakened),
      };
    })
    .sort(function (a, b) { return b.raidTier - a.raidTier || b.progressPct - a.progressPct; });

  const board = {
    updatedAt: nowTaipeiIso_(),
    weeklyMostImproved: weeklyMostImproved,
    powerRankings: powerRankings,
    diligenceRankings: diligenceRankings,
    squadProgress: squadProgress,
  };
  try {
    cache.put('honor_board_v1', JSON.stringify(board), 45);
  } catch (e) {}
  return { ok: true, board: board };
}

/* ==================== 週末限時「全班世界魔王戰」（週六、日 08:00～18:00 台灣時間） ==================== */

function getTaipeiNowInfo_() {
  const taipeiMs = Date.now() + 8 * 3600 * 1000;
  const d = new Date(taipeiMs);
  const day = d.getUTCDay(); // 0=Sun, 6=Sat
  const hour = d.getUTCHours();
  const minute = d.getUTCMinutes();
  // 計算當週週六的日期作為 weekendId（週日則退回一天取週六）
  const offsetToSat = day === 0 ? -1 : 6 - day;
  const satDate = new Date(taipeiMs + offsetToSat * 24 * 3600 * 1000);
  const weekendId = satDate.toISOString().slice(0, 10);
  const isScheduledOpen = (day === 6 || day === 0) && hour >= 8 && hour < 18;
  return { day: day, hour: hour, minute: minute, weekendId: weekendId, isScheduledOpen: isScheduledOpen };
}

function isWorldBossForceOpen_(ss) {
  const rows = getSheet_(ss, SHEET_DEFS.APP_CONFIG).getDataRange().getValues();
  for (let i = 1; i < rows.length; i++) {
    if (String(rows[i][0] || '').trim() === 'world_boss_force_open') {
      return String(rows[i][1] || '').trim() === '1';
    }
  }
  return false;
}

function normalizeWeekendIdCell_(val) {
  if (val instanceof Date && !isNaN(val.getTime())) {
    const taipeiMs = val.getTime() + 8 * 3600 * 1000;
    return new Date(taipeiMs).toISOString().slice(0, 10);
  }
  return String(val || '')
    .trim()
    .replace(/^'+/, '')
    .replace(/^wb-/, '');
}

function getOrCreateWeekendWorldBoss_(ss, weekendId) {
  const sheet = ensureSheet_(ss, SHEET_DEFS.WORLD_BOSS);
  const rows = sheet.getDataRange().getValues();
  // 若先前因試算表將日期自動轉為 Date 物件而產生多筆同週末紀錄，優先取剩餘血量最低（已有戰果）的那一列
  let matched = null;
  for (let i = 1; i < rows.length; i++) {
    if (normalizeWeekendIdCell_(rows[i][0]) === weekendId) {
      const candidate = {
        rowIdx: i + 1,
        boss: {
          weekendId: weekendId,
          bossName: String(rows[i][1] || '週末滅世混沌巨龍'),
          maxHp: Math.max(1000, Number(rows[i][2] || 36000)),
          currentHp: Math.max(0, Number(rows[i][3] || 0)),
          contributions: safeParseJson_(rows[i][4], {}),
          recentHits: safeParseJson_(rows[i][5], []),
          rewardClaimedUserIds: safeParseJson_(rows[i][6], []),
          updatedAt: String(rows[i][7] || ''),
        },
      };
      if (!matched || candidate.boss.currentHp < matched.boss.currentHp) {
        matched = candidate;
      }
    }
  }
  if (matched) return matched;
  const studentCount = Math.max(
    10,
    getSheet_(ss, SHEET_DEFS.USERS)
      .getDataRange()
      .getValues()
      .slice(1)
      .filter(function (r) { return String(r[1]) === 'student'; }).length,
  );
  const maxHp = studentCount * 1800;
  const now = nowTaipeiIso_();
  const boss = {
    weekendId: weekendId,
    bossName: '週末限時世界王・真理裂隙巨龍',
    maxHp: maxHp,
    currentHp: maxHp,
    contributions: {},
    recentHits: [],
    rewardClaimedUserIds: [],
    updatedAt: now,
  };
  sheet.appendRow([
    "'" + boss.weekendId,
    boss.bossName,
    boss.maxHp,
    boss.currentHp,
    '{}',
    '[]',
    '[]',
    now,
  ]);
  return { rowIdx: sheet.getLastRow(), boss: boss };
}

function handleFetchWorldBoss_(body) {
  const session = verifyToken_(body.token);
  if (!session) return { ok: false, code: 'SESSION_EXPIRED', error: '登入憑證已失效' };
  let cache = null;
  try {
    cache = CacheService.getScriptCache();
    const cached = cache.get('world_boss_state_v1');
    if (cached) return JSON.parse(cached);
  } catch (e) {}

  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const info = getTaipeiNowInfo_();
  const forceOpen = isWorldBossForceOpen_(ss);
  const isOpen = info.isScheduledOpen || forceOpen;
  const rec = getOrCreateWeekendWorldBoss_(ss, info.weekendId);
  const result = {
    ok: true,
    isOpen: isOpen,
    forceOpen: forceOpen,
    taipeiDay: info.day,
    taipeiHour: info.hour,
    boss: rec.boss,
  };
  try {
    if (cache) cache.put('world_boss_state_v1', JSON.stringify(result), 15);
  } catch (e) {}
  return result;
}

function handleSubmitWorldBossHit_(body) {
  const session = verifyToken_(body.token);
  if (!session) return { ok: false, code: 'SESSION_EXPIRED', error: '登入憑證已失效' };
  const rawDamage = Math.max(0, Math.min(8000, Math.round(Number(body.damageDealt) || 0)));
  const subject = String(body.subject || 'mandarin');

  return withIdempotency_('wb_hit', body, function () {
  return withLock_(function () {
    const ss = SpreadsheetApp.getActiveSpreadsheet();
    const info = getTaipeiNowInfo_();
    const isOpen = info.isScheduledOpen || isWorldBossForceOpen_(ss);
    if (!isOpen) {
      return { ok: false, error: '全班世界魔王戰僅於每週六、日 08:00～18:00 限時開放喔！' };
    }
    const rec = getOrCreateWeekendWorldBoss_(ss, info.weekendId);
    const boss = rec.boss;
    const displayName = getUserDisplayName_(ss, session.userId);
    const prevHp = boss.currentHp;
    const applied = Math.min(prevHp, rawDamage);
    boss.currentHp = Math.max(0, prevHp - applied);
    const prevEntry = boss.contributions[session.userId] || { displayName: displayName, totalDamage: 0, hits: 0 };
    boss.contributions[session.userId] = {
      displayName: displayName,
      totalDamage: Number(prevEntry.totalDamage || 0) + applied,
      hits: Number(prevEntry.hits || 0) + 1,
    };
    boss.recentHits = [
      {
        id: 'wb-' + Date.now(),
        userId: session.userId,
        displayName: displayName,
        subject: subject,
        damage: applied,
        createdAt: nowTaipeiIso_(),
      },
    ]
      .concat(boss.recentHits || [])
      .slice(0, 25);
    boss.updatedAt = nowTaipeiIso_();

    const sheet = ensureSheet_(ss, SHEET_DEFS.WORLD_BOSS);
    sheet.getRange(rec.rowIdx, 1, 1, 8).setValues([
      [
        "'" + boss.weekendId,
        boss.bossName,
        boss.maxHp,
        boss.currentHp,
        JSON.stringify(boss.contributions),
        JSON.stringify(boss.recentHits),
        JSON.stringify(boss.rewardClaimedUserIds),
        boss.updatedAt,
      ],
    ]);
    try { CacheService.getScriptCache().remove('world_boss_state_v1'); } catch (e) {}
    return {
      ok: true,
      appliedDamage: applied,
      defeatedNow: prevHp > 0 && boss.currentHp === 0,
      boss: boss,
    };
  });
  });
}

function handleClaimWorldBossReward_(body) {
  const session = verifyToken_(body.token);
  if (!session) return { ok: false, code: 'SESSION_EXPIRED', error: '登入憑證已失效' };

  return withIdempotency_('wb_claim', body, function () {
  return withLock_(function () {
    const ss = SpreadsheetApp.getActiveSpreadsheet();
    const info = getTaipeiNowInfo_();
    const rec = getOrCreateWeekendWorldBoss_(ss, info.weekendId);
    const boss = rec.boss;
    if (boss.currentHp > 0) return { ok: false, error: '全班世界大魔王尚未被討伐喔！' };
    if (!boss.contributions[session.userId]) {
      return { ok: false, error: '本週末至少參與過 1 次世界王討伐才能領取全班勝利獎勵喔！' };
    }
    if ((boss.rewardClaimedUserIds || []).indexOf(session.userId) >= 0) {
      return { ok: false, error: '本週末的世界王獎勵已經領取過囉！' };
    }

    const rewardCoins = 300;
    const rewardExp = 200;
    const tac1 = SQUAD_TACTICAL_IDS_[Math.floor(Math.random() * SQUAD_TACTICAL_IDS_.length)];
    const tac2 = SQUAD_TACTICAL_IDS_[Math.floor(Math.random() * SQUAD_TACTICAL_IDS_.length)];
    const prog = loadProgressRow_(ss, session.userId) || createDefaultProgress_(session.userId);
    prog.coins = Number(prog.coins || 0) + rewardCoins;
    prog.exp = Number(prog.exp || 0) + rewardExp;
    while (prog.exp >= getExpRequiredForLevel_(prog.level)) {
      prog.exp -= getExpRequiredForLevel_(prog.level);
      prog.level += 1;
    }
    prog.inventoryIds = (prog.inventoryIds || []).concat([tac1, tac2]);
    prog.updatedAt = nowTaipeiIso_();
    saveProgressRow_(ss, prog);

    boss.rewardClaimedUserIds = (boss.rewardClaimedUserIds || []).concat([session.userId]);
    boss.updatedAt = nowTaipeiIso_();
    const sheet = ensureSheet_(ss, SHEET_DEFS.WORLD_BOSS);
    sheet.getRange(rec.rowIdx, 7, 1, 2).setValues([[JSON.stringify(boss.rewardClaimedUserIds), boss.updatedAt]]);
    try { CacheService.getScriptCache().remove('world_boss_state_v1'); } catch (e) {}

    return {
      ok: true,
      rewardCoins: rewardCoins,
      rewardExp: rewardExp,
      tacticalNames: [SQUAD_TACTICAL_NAMES_[tac1] || tac1, SQUAD_TACTICAL_NAMES_[tac2] || tac2],
      progress: prog,
      boss: boss,
    };
  });
  });
}

function getExpRequiredForLevel_(level) {
  const lv = Math.max(1, Math.floor(Number(level) || 1));
  const table = [110, 135, 160, 190, 220, 250, 280, 310, 345];
  if (lv <= table.length) return table[lv - 1];
  return 350 + (lv - 9) * 50;
}

function jsonResponse_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}
