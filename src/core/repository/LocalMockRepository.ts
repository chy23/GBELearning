import { createDefaultProgress, migrateProgress } from '../types';
import { getExpRequiredForLevel } from '../levelCurve';
import type { AnswerLog, PlayerProgress, Question, Subject, UserProfile } from '../types';
import {
  applyRelayAttackToSquad,
  canSwapGearSameTier,
  createRaidBoss,
  MAX_DAILY_TRADES,
  getTodayDateKey,
  isTradeOfferExpired,
  TRADE_EXPIRE_MS,
} from '@modules/coop-squad/logic/squadEngine';
import type { ItemRarity } from '@data/catalogs/equipmentCatalog';
import type {
  MemberContribution,
  Squad,
  TradeOffer,
  TradeOfferKind,
  TradeRequestMode,
} from '@modules/coop-squad/logic/squadEngine';
import { pickRandomTacticalItem } from '@modules/coop-squad/logic/tacticalCatalog';
import type {
  ActiveSessionRow,
  AuthCredentials,
  AuthResult,
  BatchCreateResult,
  ClassSummaryRow,
  ClassWrongStatRow,
  HonorBoardData,
  IRepository,
  RegisterPayload,
  StudentCreateInput,
  StudentSnapshotResult,
  WorldBossFetchResult,
  WorldBossState,
} from './types';
import { SAMPLE_QUESTIONS } from '@data/questions/sampleQuestions';

const USERS_KEY = 'gbe_mock_users_v1';
const PROGRESS_PREFIX = 'gbe_mock_progress_v1_';
const LOGS_KEY = 'gbe_mock_logs_v1';
const SQUADS_KEY = 'gbe_mock_squads_v1';
const SQUAD_CONTRIBS_KEY = 'gbe_mock_squad_contribs_v1';
const TRADE_OFFERS_KEY = 'gbe_mock_trade_offers_v1';

interface StoredMockUser extends UserProfile {
  password: string;
}

function readJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

export class LocalMockRepository implements IRepository {
  readonly mode = 'local_mock' as const;

  private getUsers(): StoredMockUser[] {
    const users = readJson<StoredMockUser[]>(USERS_KEY, []);
    if (users.length === 0) {
      const seed: StoredMockUser[] = [
        {
          userId: 'teacher-01',
          role: 'teacher',
          username: 'teacher',
          password: '1234',
          displayName: '班導師（示範）',
        },
        {
          userId: 'student-01',
          role: 'student',
          username: 's01',
          password: '1234',
          displayName: '小宇（示範）',
          seatNo: '01',
        },
      ];
      localStorage.setItem(USERS_KEY, JSON.stringify(seed));
      return seed;
    }
    return users;
  }

  async login(credentials: AuthCredentials): Promise<AuthResult> {
    const users = this.getUsers();
    const found = users.find(
      (u) => u.username === credentials.username.trim() && u.password === credentials.password,
    );
    if (!found) {
      return { ok: false, error: '帳號或密碼錯誤（本機示範帳號：s01 / 1234，老師：teacher / 1234）' };
    }
    const { password: _pw, ...profile } = found;
    const progress = await this.loadProgress(profile.userId);
    return { ok: true, token: `mock-${profile.userId}`, user: profile, progress };
  }

  async register(payload: RegisterPayload): Promise<AuthResult> {
    const users = this.getUsers();
    const username = payload.username.trim();
    if (!username || !payload.password) {
      return { ok: false, error: '請輸入帳號與密碼' };
    }
    if (users.some((u) => u.username === username)) {
      return { ok: false, error: '這個帳號已經被使用囉，請換一個帳號' };
    }
    const newUser: StoredMockUser = {
      userId: `stu-${Date.now()}`,
      role: 'student',
      username,
      password: payload.password,
      displayName: payload.displayName.trim() || username,
      seatNo: payload.seatNo?.trim(),
      lastLogin: new Date().toISOString(),
    };
    users.push(newUser);
    localStorage.setItem(USERS_KEY, JSON.stringify(users));

    const progress = createDefaultProgress(newUser.userId);
    localStorage.setItem(`${PROGRESS_PREFIX}${newUser.userId}`, JSON.stringify(progress));
    const { password: _pw, ...profile } = newUser;
    return { ok: true, token: `mock-${newUser.userId}`, user: profile, progress };
  }

  async loadProgress(userId: string): Promise<PlayerProgress> {
    const saved = readJson<Partial<PlayerProgress> | null>(`${PROGRESS_PREFIX}${userId}`, null);
    if (saved) return migrateProgress({ ...saved, userId });
    const fresh = createDefaultProgress(userId);
    localStorage.setItem(`${PROGRESS_PREFIX}${userId}`, JSON.stringify(fresh));
    return fresh;
  }

  async saveProgress(progress: PlayerProgress): Promise<{ ok: boolean }> {
    const updated: PlayerProgress = { ...progress, updatedAt: new Date().toISOString() };
    localStorage.setItem(`${PROGRESS_PREFIX}${progress.userId}`, JSON.stringify(updated));
    return { ok: true };
  }

  async fetchQuestions(subject: Subject, _token?: string): Promise<Question[]> {
    return SAMPLE_QUESTIONS.filter((q) => q.subject === subject);
  }

  async appendAnswerLogs(logs: AnswerLog[]): Promise<{ ok: boolean }> {
    const existing = readJson<AnswerLog[]>(LOGS_KEY, []);
    localStorage.setItem(LOGS_KEY, JSON.stringify([...existing, ...logs]));
    return { ok: true };
  }

  async fetchClassSummary(): Promise<ClassSummaryRow[]> {
    const users = this.getUsers().filter((u) => u.role === 'student');
    const logs = readJson<AnswerLog[]>(LOGS_KEY, []);
    return users.map((u) => {
      const progress = readJson<PlayerProgress>(
        `${PROGRESS_PREFIX}${u.userId}`,
        createDefaultProgress(u.userId),
      );
      const userLogs = logs.filter((l) => l.userId === u.userId);
      const correctCount = userLogs.filter((l) => l.isCorrect).length;
      return {
        userId: u.userId,
        username: u.username,
        displayName: u.displayName,
        seatNo: u.seatNo,
        level: progress.level,
        coins: progress.coins,
        totalAnswered: userLogs.length,
        correctRate: userLogs.length ? Math.round((correctCount / userLogs.length) * 100) : 0,
        updatedAt: progress.updatedAt,
      };
    });
  }

  async fetchStudentSnapshot(targetUserId: string): Promise<StudentSnapshotResult> {
    const users = this.getUsers();
    const found = users.find((u) => u.userId === targetUserId);
    if (!found) return { ok: false, error: '找不到該學生資料' };
    const { password: _pw, ...profile } = found;
    const progress = await this.loadProgress(profile.userId);
    return { ok: true, user: profile, progress };
  }

  async fetchPeerProfile(targetUserId: string): Promise<StudentSnapshotResult> {
    return this.fetchStudentSnapshot(targetUserId);
  }

  async refreshGasCore(): Promise<{ ok: boolean; message?: string; error?: string }> {
    return { ok: true, message: '本機測試模式無需刷新 GAS 核心' };
  }

  async batchCreateStudents(students: StudentCreateInput[]): Promise<BatchCreateResult> {
    const users = this.getUsers();
    const existingSet = new Set(users.map((u) => u.username));
    const skippedUsernames: string[] = [];
    let createdCount = 0;

    for (const s of students) {
      const username = s.username.trim();
      if (!username || !s.password.trim()) continue;
      if (existingSet.has(username)) {
        skippedUsernames.push(username);
        continue;
      }
      const userId = `stu-${Date.now()}-${createdCount}`;
      const newUser: StoredMockUser = {
        userId,
        role: 'student',
        username,
        password: s.password.trim(),
        displayName: s.displayName.trim() || username,
        seatNo: s.seatNo.trim(),
        lastLogin: '',
      };
      users.push(newUser);
      existingSet.add(username);
      localStorage.setItem(`${PROGRESS_PREFIX}${userId}`, JSON.stringify(createDefaultProgress(userId)));
      createdCount++;
    }

    localStorage.setItem(USERS_KEY, JSON.stringify(users));
    return { ok: true, createdCount, skippedUsernames };
  }

  async updateStudentPasswords(
    updates: Array<{ username: string; password?: string; displayName?: string; seatNo?: string }>,
  ): Promise<{ ok: boolean; updatedCount: number; error?: string }> {
    const users = readJson<StoredMockUser[]>(USERS_KEY, []);
    const map = new Map(
      updates.map((u) => [
        u.username.trim().toLowerCase(),
        {
          password: (u.password ?? '').trim(),
          displayName: (u.displayName ?? '').trim(),
          seatNo: (u.seatNo ?? '').trim(),
        },
      ]),
    );
    let updatedCount = 0;
    const next = users.map((u) => {
      const upd = map.get(u.username.trim().toLowerCase());
      if (u.role === 'student' && upd) {
        const changed =
          Boolean(upd.password) ||
          (Boolean(upd.displayName) && upd.displayName !== u.displayName) ||
          (Boolean(upd.seatNo) && upd.seatNo !== u.seatNo);
        if (changed) {
          updatedCount += 1;
          return {
            ...u,
            password: upd.password || u.password,
            displayName: upd.displayName || u.displayName,
            seatNo: upd.seatNo || u.seatNo,
          };
        }
      }
      return u;
    });
    localStorage.setItem(USERS_KEY, JSON.stringify(next));
    return { ok: true, updatedCount };
  }

  async deleteStudents(usernames: string[]): Promise<{ ok: boolean; deletedCount: number; error?: string }> {
    const targetSet = new Set(usernames.map((u) => u.trim().toLowerCase()).filter(Boolean));
    const users = readJson<StoredMockUser[]>(USERS_KEY, []);
    let deletedCount = 0;
    const kept = users.filter((u) => {
      if (u.role === 'student' && targetSet.has(u.username.trim().toLowerCase())) {
        deletedCount += 1;
        localStorage.removeItem(`${PROGRESS_PREFIX}${u.userId}`);
        return false;
      }
      return true;
    });
    localStorage.setItem(USERS_KEY, JSON.stringify(kept));
    return { ok: true, deletedCount };
  }

  async fetchStudentPasswords(): Promise<{ ok: boolean; passwords: Record<string, string>; error?: string }> {
    const users = readJson<StoredMockUser[]>(USERS_KEY, []);
    const passwords: Record<string, string> = {};
    for (const u of users) {
      if (u.role === 'student' && u.username && u.password) {
        passwords[u.username.trim().toLowerCase()] = u.password;
      }
    }
    return { ok: true, passwords };
  }

  async saveStudentPasswords(): Promise<{ ok: boolean; error?: string }> {
    return { ok: true };
  }

  async updateTeacherCredentials(newUsername: string, newPassword: string): Promise<{ ok: boolean; error?: string }> {
    const users = this.getUsers();
    const idx = users.findIndex((u) => u.role === 'teacher');
    if (idx === -1) return { ok: false, error: '找不到教師帳號' };
    users[idx] = { ...users[idx], username: newUsername.trim(), password: newPassword.trim() };
    localStorage.setItem(USERS_KEY, JSON.stringify(users));
    return { ok: true };
  }

  async importQuestions(
    subject: Subject,
    questions: Question[],
    mode: 'append' | 'replace' | 'upsert',
  ): Promise<{ ok: boolean; importedCount: number; updatedCount?: number; error?: string }> {
    const key = `gbe_mock_questions_${subject}`;
    const existing = mode === 'replace' ? [] : readJson<Question[]>(key, []);
    const byId = new Map(existing.map((q, idx) => [q.id, idx]));
    const next = [...existing];
    let importedCount = 0;
    let updatedCount = 0;
    for (const q of questions) {
      const idx = byId.get(q.id);
      if (idx !== undefined) {
        if (mode === 'upsert') {
          next[idx] = q;
          updatedCount += 1;
        }
      } else {
        byId.set(q.id, next.length);
        next.push(q);
        importedCount += 1;
      }
    }
    localStorage.setItem(key, JSON.stringify(next));
    return { ok: true, importedCount, updatedCount };
  }

  async batchTagQuestions(payload: {
    subject: Subject;
    publisher: string;
    gradeSemester: string;
    packName: string;
    onlyUntagged?: boolean;
  }): Promise<{ ok: boolean; updatedCount: number; error?: string }> {
    const key = `gbe_mock_questions_${payload.subject}`;
    const existing = readJson<Question[]>(key, []);
    const onlyUntagged = payload.onlyUntagged !== false;
    let updatedCount = 0;
    const next = existing.map((q) => {
      const untagged = !q.publisher && !q.gradeSemester && !q.packName;
      if (!onlyUntagged || untagged) {
        updatedCount += 1;
        return {
          ...q,
          publisher: payload.publisher || q.publisher,
          gradeSemester: payload.gradeSemester || q.gradeSemester,
          packName: payload.packName || q.packName,
        };
      }
      return q;
    });
    localStorage.setItem(key, JSON.stringify(next));
    return { ok: true, updatedCount };
  }

  async deleteQuestionPack(
    subject: Subject,
    packName: string,
    _token?: string,
    unitName?: string,
  ): Promise<{ ok: boolean; deletedCount: number; error?: string }> {
    const key = `gbe_mock_questions_${subject}`;
    const existing = readJson<Question[]>(key, []);
    const kept = existing.filter((q) => {
      const samePack = (q.packName?.trim() || '未分類預設題庫') === packName;
      if (!samePack) return true;
      if (!unitName) return false;
      return (q.unit?.trim() || '綜合單元') !== unitName;
    });
    const deletedCount = existing.length - kept.length;
    localStorage.setItem(key, JSON.stringify(kept));
    return { ok: true, deletedCount };
  }

  async getAppSettings(): Promise<Record<string, string>> {
    return readJson<Record<string, string>>('gbe_mock_app_settings_v1', {});
  }

  async saveAppSettings(settings: Record<string, string>): Promise<{ ok: boolean; error?: string }> {
    const existing = readJson<Record<string, string>>('gbe_mock_app_settings_v1', {});
    localStorage.setItem('gbe_mock_app_settings_v1', JSON.stringify({ ...existing, ...settings }));
    return { ok: true };
  }

  async fetchClassTruthTree() {
    const users = readJson<StoredMockUser[]>(USERS_KEY, []).filter((u) => u.role === 'student');
    let totalFloorsCleared = 0;
    for (const u of users) {
      const p = readJson<PlayerProgress | null>(PROGRESS_PREFIX + u.userId, null);
      if (!p) continue;
      totalFloorsCleared +=
        Math.max(0, (p.floors?.mandarin ?? 1) - 1) +
        Math.max(0, (p.floors?.math ?? 1) - 1) +
        Math.max(0, (p.floors?.social ?? 1) - 1) +
        Math.max(0, (p.floors?.demon ?? 1) - 1);
    }
    const activeGuardians = Math.max(1, users.length);
    const targetClassFloors = Math.max(45, activeGuardians * 15);
    const percent = Math.min(100, Math.round((totalFloorsCleared / targetClassFloors) * 100));
    return {
      activeGuardians,
      totalFloorsCleared,
      targetClassFloors,
      percent,
      stageLabel: percent >= 100 ? '終章：黎明新生' : percent >= 30 ? '中盤：知識之樹枝葉綻放' : '序章：啟程之森嫩芽初現',
    };
  }

  async fetchClassWrongStats(): Promise<ClassWrongStatRow[]> {
    const users = readJson<StoredMockUser[]>(USERS_KEY, []).filter((u) => u.role === 'student');
    const nameMap = new Map(users.map((u) => [u.userId, u.seatNo ? `${u.seatNo}號 ${u.displayName}` : u.displayName]));
    const logs = readJson<AnswerLog[]>(LOGS_KEY, []);
    const map = new Map<string, { subject: Subject; wrongCount: number; students: Set<string>; latest: string }>();

    for (const l of logs) {
      if (l.isCorrect) continue;
      const cur = map.get(l.questionId) ?? { subject: l.subject, wrongCount: 0, students: new Set<string>(), latest: l.createdAt };
      cur.wrongCount += 1;
      cur.students.add(nameMap.get(l.userId) ?? l.userId);
      if (l.createdAt > cur.latest) cur.latest = l.createdAt;
      map.set(l.questionId, cur);
    }

    return Array.from(map.entries())
      .map(([questionId, v]) => ({
        questionId,
        subject: v.subject,
        wrongCount: v.wrongCount,
        uniqueStudents: v.students.size,
        studentNames: Array.from(v.students),
        latestWrongAt: v.latest,
      }))
      .sort((a, b) => b.wrongCount - a.wrongCount)
      .slice(0, 30);
  }

  private getMockUserByToken(token: string): StoredMockUser | null {
    const userId = token.replace(/^mock-token-/, '');
    return this.getUsers().find((u) => u.userId === userId) ?? null;
  }

  private expireMockTrades(): TradeOffer[] {
    const offers = readJson<TradeOffer[]>(TRADE_OFFERS_KEY, []);
    let changed = false;
    const nowMs = Date.now();
    const next = offers.map((o) => {
      if (o.status === 'open' && isTradeOfferExpired(o, nowMs)) {
        changed = true;
        const ownerProg = readJson<PlayerProgress | null>(PROGRESS_PREFIX + o.fromUserId, null);
        if (ownerProg) {
          ownerProg.inventoryIds = [...(ownerProg.inventoryIds ?? []), o.offeredItemId];
          localStorage.setItem(PROGRESS_PREFIX + o.fromUserId, JSON.stringify(ownerProg));
        }
        return { ...o, status: 'expired' as const };
      }
      return o;
    });
    if (changed) localStorage.setItem(TRADE_OFFERS_KEY, JSON.stringify(next));
    return next;
  }

  async fetchMySquad(token: string) {
    const me = this.getMockUserByToken(token);
    if (!me) return { ok: false, squad: null, contributions: [], tradeOffers: [], memberNames: {}, error: '尚未登入' };
    const offers = this.expireMockTrades();
    const squads = readJson<Squad[]>(SQUADS_KEY, []);
    const mySquad = squads.find((s) => s.memberIds.includes(me.userId)) ?? null;
    if (!mySquad) return { ok: true, squad: null, contributions: [], tradeOffers: [], memberNames: {} };
    const users = this.getUsers();
    const memberNames: Record<string, string> = {};
    for (const uid of mySquad.memberIds) {
      const u = users.find((x) => x.userId === uid);
      memberNames[uid] = u ? (u.seatNo ? `${u.seatNo}號 ${u.displayName}` : u.displayName) : uid;
    }
    const contribs = readJson<MemberContribution[]>(SQUAD_CONTRIBS_KEY, []).filter(
      (c) => c.squadId === mySquad.squadId,
    );
    const squadOffers = offers.filter((o) => o.squadId === mySquad.squadId && o.status === 'open');
    return { ok: true, squad: mySquad, contributions: contribs, tradeOffers: squadOffers, memberNames };
  }

  async fetchAllSquads() {
    const offers = this.expireMockTrades();
    return {
      ok: true,
      squads: readJson<Squad[]>(SQUADS_KEY, []),
      contributions: readJson<MemberContribution[]>(SQUAD_CONTRIBS_KEY, []),
      tradeOffers: offers,
    };
  }

  async saveSquadsConfig(squads: Squad[]) {
    localStorage.setItem(SQUADS_KEY, JSON.stringify(squads));
    return { ok: true, savedCount: squads.length };
  }

  async submitSquadRelayAttack(
    payload: {
      squadId: string;
      subject: Subject;
      damageDealt: number;
      correctCount: number;
      answeredCount: number;
      cheerTag: string;
    },
    token: string,
  ) {
    const me = this.getMockUserByToken(token);
    if (!me) return { ok: false, error: '尚未登入' };
    const squads = readJson<Squad[]>(SQUADS_KEY, []);
    const idx = squads.findIndex((s) => s.squadId === payload.squadId);
    if (idx === -1) return { ok: false, error: '找不到所屬小隊' };

    const todayKey = getTodayDateKey();
    const contribs = readJson<MemberContribution[]>(SQUAD_CONTRIBS_KEY, []);
    let cIdx = contribs.findIndex((c) => c.squadId === payload.squadId && c.userId === me.userId);
    const existing: MemberContribution =
      cIdx >= 0
        ? contribs[cIdx]
        : {
            squadId: payload.squadId,
            userId: me.userId,
            displayName: me.displayName,
            totalAnswered: 0,
            totalDamage: 0,
            totalTrades: 0,
            dailyDamageMap: {},
            dailyTradeMap: {},
            lastActiveAt: '',
          };

    const res = applyRelayAttackToSquad(squads[idx], existing, {
      subject: payload.subject,
      rawDamage: payload.damageDealt,
      correctCount: payload.correctCount,
      answeredCount: payload.answeredCount,
      cheerTag: payload.cheerTag,
      todayKey,
    });

    squads[idx] = res.nextSquad;
    localStorage.setItem(SQUADS_KEY, JSON.stringify(squads));

    if (cIdx >= 0) contribs[cIdx] = res.nextContrib;
    else contribs.push(res.nextContrib);
    localStorage.setItem(SQUAD_CONTRIBS_KEY, JSON.stringify(contribs));

    return {
      ok: true,
      effectiveDamage: res.appliedDamage,
      hitDailyCap: res.hitDailyCap,
      shieldBrokenNow: Boolean(res.shieldBrokenNow),
      bossDefeatedNow: res.bossDefeatedNow,
      squad: res.nextSquad,
    };
  }

  async claimSquadBossReward(squadId: string, token: string) {
    const me = this.getMockUserByToken(token);
    if (!me) return { ok: false, error: '尚未登入' };
    const squads = readJson<Squad[]>(SQUADS_KEY, []);
    const idx = squads.findIndex((s) => s.squadId === squadId);
    if (idx === -1) return { ok: false, error: '找不到小隊' };
    const squad = squads[idx];
    if (squad.boss.currentHp > 0) return { ok: false, error: '頭目尚未被擊敗喔！' };
    if ((squad.rewardClaimedUserIds ?? []).includes(me.userId)) {
      return { ok: false, error: '本輪全隊獎勵已領取過囉！' };
    }
    const rewardCoins = 180 + squad.raidTier * 40;
    const rewardExp = 120 + squad.raidTier * 30;
    const tac = pickRandomTacticalItem();
    const prog = await this.loadProgress(me.userId);
    let level = prog.level;
    let exp = prog.exp + rewardExp;
    while (exp >= getExpRequiredForLevel(level)) {
      exp -= getExpRequiredForLevel(level);
      level += 1;
    }
    const nextProg: PlayerProgress = {
      ...prog,
      level,
      exp,
      coins: prog.coins + rewardCoins,
      inventoryIds: [...(prog.inventoryIds ?? []), tac.id],
      updatedAt: new Date().toISOString(),
    };
    await this.saveProgress(nextProg);

    squads[idx] = {
      ...squad,
      rewardClaimedUserIds: [...(squad.rewardClaimedUserIds ?? []), me.userId],
      updatedAt: new Date().toISOString(),
    };
    localStorage.setItem(SQUADS_KEY, JSON.stringify(squads));
    return {
      ok: true,
      rewardCoins,
      rewardExp,
      tacticalItemId: tac.id,
      tacticalItemName: tac.name,
      progress: nextProg,
      squad: squads[idx],
    };
  }

  async advanceSquadBoss(squadId: string) {
    const squads = readJson<Squad[]>(SQUADS_KEY, []);
    const idx = squads.findIndex((s) => s.squadId === squadId);
    if (idx === -1) return { ok: false, error: '找不到小隊' };
    const sq = squads[idx];
    const nextTier = sq.raidTier + 1;
    const activeCount = Math.max(1, sq.memberIds.filter((id) => !sq.inactiveMemberIds.includes(id)).length);
    squads[idx] = {
      ...sq,
      raidTier: nextTier,
      boss: createRaidBoss(activeCount, nextTier),
      rewardClaimedUserIds: [],
      updatedAt: new Date().toISOString(),
    };
    localStorage.setItem(SQUADS_KEY, JSON.stringify(squads));
    return { ok: true, squad: squads[idx] };
  }

  async createTradeOffer(
    payload: {
      squadId: string;
      offerKind: TradeOfferKind;
      offeredItemId: string;
      offeredRarity?: string;
      requestedMode: TradeRequestMode;
      requestedItemId?: string;
    },
    token: string,
  ) {
    const me = this.getMockUserByToken(token);
    if (!me) return { ok: false, error: '尚未登入' };
    const prog = await this.loadProgress(me.userId);
    const itemIdx = (prog.inventoryIds ?? []).indexOf(payload.offeredItemId);
    if (itemIdx === -1) return { ok: false, error: '背包中沒有此物品' };

    const todayKey = getTodayDateKey();
    const contribs = readJson<MemberContribution[]>(SQUAD_CONTRIBS_KEY, []);
    const myC = contribs.find((c) => c.squadId === payload.squadId && c.userId === me.userId);
    if ((myC?.dailyTradeMap[todayKey] ?? 0) >= MAX_DAILY_TRADES) {
      return { ok: false, error: `今日交換／上架次數已達上限（${MAX_DAILY_TRADES} 次）` };
    }

    const nextInv = [...prog.inventoryIds];
    nextInv.splice(itemIdx, 1);
    const nextProg: PlayerProgress = { ...prog, inventoryIds: nextInv, updatedAt: new Date().toISOString() };
    await this.saveProgress(nextProg);

    const now = Date.now();
    const offer: TradeOffer = {
      offerId: `tr-${now}-${Math.floor(Math.random() * 1000)}`,
      squadId: payload.squadId,
      fromUserId: me.userId,
      fromDisplayName: me.displayName,
      offerKind: payload.offerKind,
      offeredItemId: payload.offeredItemId,
      offeredRarity: (payload.offeredRarity as ItemRarity | undefined) ?? null,
      requestedMode: payload.requestedMode,
      requestedItemId: payload.requestedItemId ?? null,
      status: 'open',
      createdAt: new Date(now).toISOString(),
      expiresAt: new Date(now + TRADE_EXPIRE_MS).toISOString(),
    };
    const offers = this.expireMockTrades();
    offers.unshift(offer);
    localStorage.setItem(TRADE_OFFERS_KEY, JSON.stringify(offers));
    return { ok: true, offer, progress: nextProg };
  }

  async acceptTradeOffer(payload: { offerId: string; counterItemId?: string }, token: string) {
    const me = this.getMockUserByToken(token);
    if (!me) return { ok: false, error: '尚未登入' };
    const offers = this.expireMockTrades();
    const idx = offers.findIndex((o) => o.offerId === payload.offerId);
    if (idx === -1) return { ok: false, error: '找不到此交換單' };
    const offer = offers[idx];
    if (offer.status !== 'open') return { ok: false, error: '此交換單已完成或已過期' };
    if (offer.fromUserId === me.userId) return { ok: false, error: '無法與自己交換喔！' };

    const buyerProg = await this.loadProgress(me.userId);
    const sellerProg = await this.loadProgress(offer.fromUserId);
    const buyerInv = [...buyerProg.inventoryIds];
    const sellerInv = [...sellerProg.inventoryIds];

    if (offer.requestedMode === 'specific') {
      const reqId = offer.requestedItemId || '';
      const pos = buyerInv.indexOf(reqId);
      if (pos === -1) return { ok: false, error: '你背包中沒有對方指定的交換道具' };
      buyerInv.splice(pos, 1);
      sellerInv.push(reqId);
    } else if (offer.requestedMode === 'same_rarity_any') {
      const cId = payload.counterItemId || '';
      if (!canSwapGearSameTier(offer.offeredItemId, cId)) {
        return { ok: false, error: '僅限使用「相同稀有度」的非新手裝備進行交換！' };
      }
      const pos = buyerInv.indexOf(cId);
      if (pos === -1) return { ok: false, error: '你背包中沒有此交換裝備' };
      buyerInv.splice(pos, 1);
      sellerInv.push(cId);
    }

    buyerInv.push(offer.offeredItemId);
    const nextBuyer: PlayerProgress = { ...buyerProg, inventoryIds: buyerInv, updatedAt: new Date().toISOString() };
    const nextSeller: PlayerProgress = { ...sellerProg, inventoryIds: sellerInv, updatedAt: new Date().toISOString() };
    await this.saveProgress(nextBuyer);
    await this.saveProgress(nextSeller);

    offers[idx] = {
      ...offer,
      status: 'completed',
      completedByUserId: me.userId,
      completedByDisplayName: me.displayName,
    };
    localStorage.setItem(TRADE_OFFERS_KEY, JSON.stringify(offers));
    return { ok: true, progress: nextBuyer };
  }

  async cancelTradeOffer(offerId: string, token: string) {
    const me = this.getMockUserByToken(token);
    if (!me) return { ok: false, error: '尚未登入' };
    const offers = this.expireMockTrades();
    const idx = offers.findIndex((o) => o.offerId === offerId);
    if (idx === -1) return { ok: false, error: '找不到此交換單' };
    const offer = offers[idx];
    if (offer.fromUserId !== me.userId || offer.status !== 'open') {
      return { ok: false, error: '無法撤回此掛單' };
    }
    const prog = await this.loadProgress(me.userId);
    const nextProg: PlayerProgress = {
      ...prog,
      inventoryIds: [...prog.inventoryIds, offer.offeredItemId],
      updatedAt: new Date().toISOString(),
    };
    await this.saveProgress(nextProg);
    offers[idx] = { ...offer, status: 'cancelled' };
    localStorage.setItem(TRADE_OFFERS_KEY, JSON.stringify(offers));
    return { ok: true, progress: nextProg };
  }

  async logout(): Promise<{ ok: boolean }> {
    return { ok: true };
  }

  async fetchActiveSessions(): Promise<{ ok: boolean; sessions: ActiveSessionRow[]; error?: string }> {
    return { ok: true, sessions: [] };
  }

  async kickStudentSession(): Promise<{ ok: boolean; error?: string }> {
    return { ok: true };
  }

  async fetchHonorBoard(): Promise<{ ok: boolean; board: HonorBoardData | null; error?: string }> {
    const users = this.getUsers().filter((u) => u.role === 'student');
    const logs = readJson<AnswerLog[]>(LOGS_KEY, []);
    const sevenDaysAgo = Date.now() - 7 * 24 * 3600 * 1000;
    const rows = users.map((u) => {
      const p = readJson<PlayerProgress | null>(PROGRESS_PREFIX + u.userId, null);
      const uLogs = logs.filter((l) => l.userId === u.userId && Date.parse(l.createdAt) >= sevenDaysAgo);
      const weeklyCorrect = uLogs.filter((l) => l.isCorrect).length;
      const floors =
        Math.max(0, (p?.floors?.mandarin ?? 1) - 1) +
        Math.max(0, (p?.floors?.math ?? 1) - 1) +
        Math.max(0, (p?.floors?.social ?? 1) - 1) +
        Math.max(0, (p?.floors?.demon ?? 1) - 1);
      return {
        userId: u.userId,
        displayName: u.displayName,
        seatNo: u.seatNo ?? '',
        level: p?.level ?? 1,
        totalFloors: floors,
        wrongRemaining: Object.keys(p?.wrongBook ?? {}).length,
        weeklyAnswered: uLogs.length,
        weeklyCorrect,
        weeklyRate: uLogs.length > 0 ? Math.round((weeklyCorrect / uLogs.length) * 100) : 0,
        growthScore: weeklyCorrect * 15 + uLogs.length * 5,
      };
    });
    const squads = readJson<Squad[]>(SQUADS_KEY, []);
    return {
      ok: true,
      board: {
        updatedAt: new Date().toISOString(),
        weeklyMostImproved: [...rows].sort((a, b) => b.growthScore - a.growthScore).slice(0, 12),
        powerRankings: [...rows]
          .map((r) => ({ ...r, score: r.level * 100 + r.totalFloors * 15 }))
          .sort((a, b) => b.score - a.score)
          .slice(0, 12),
        diligenceRankings: [...rows]
          .sort((a, b) => b.weeklyRate - a.weeklyRate || b.weeklyAnswered - a.weeklyAnswered)
          .slice(0, 12),
        squadProgress: squads.map((sq) => {
          const maxHp = Math.max(1, sq.boss.maxHp);
          const brokenShields =
            (sq.boss.shields.mandarin.current === 0 ? 1 : 0) +
            (sq.boss.shields.math.current === 0 ? 1 : 0) +
            (sq.boss.shields.social.current === 0 ? 1 : 0);
          return {
            squadId: sq.squadId,
            name: sq.name,
            memberCount: sq.memberIds.length,
            raidTier: sq.raidTier,
            bossName: sq.boss.name,
            currentHp: sq.boss.currentHp,
            maxHp,
            progressPct: Math.min(100, Math.round(((maxHp - sq.boss.currentHp) / maxHp) * 100)),
            brokenShields,
            isWeakened: sq.boss.isWeakened,
          };
        }),
      },
    };
  }

  async fetchWorldBoss(): Promise<WorldBossFetchResult> {
    const settings = await this.getAppSettings();
    const forceOpen = settings.world_boss_force_open === '1';
    const taipeiMs = Date.now() + 8 * 3600 * 1000;
    const d = new Date(taipeiMs);
    const day = d.getUTCDay();
    const hour = d.getUTCHours();
    const isScheduledOpen = (day === 6 || day === 0) && hour >= 8 && hour < 18;
    const weekendId = new Date(taipeiMs + (day === 0 ? -1 : 6 - day) * 86400000).toISOString().slice(0, 10);
    const boss = readJson<WorldBossState>('gbe_mock_world_boss_v1', {
      weekendId,
      bossName: '週末限時世界王・真理裂隙巨龍',
      maxHp: 36000,
      currentHp: 36000,
      contributions: {},
      recentHits: [],
      rewardClaimedUserIds: [],
      updatedAt: new Date().toISOString(),
    });
    return { ok: true, isOpen: isScheduledOpen || forceOpen, forceOpen, taipeiDay: day, taipeiHour: hour, boss };
  }

  async submitWorldBossHit(payload: { subject: Subject; damageDealt: number }, token: string) {
    const me = this.getMockUserByToken(token);
    if (!me) return { ok: false, error: '尚未登入' };
    const wb = await this.fetchWorldBoss();
    if (!wb.isOpen || !wb.boss) return { ok: false, error: '世界魔王戰目前未開放' };
    const boss = wb.boss;
    const prevHp = boss.currentHp;
    const applied = Math.min(prevHp, Math.max(0, Math.round(payload.damageDealt)));
    boss.currentHp = Math.max(0, prevHp - applied);
    const prev = boss.contributions[me.userId] ?? { displayName: me.displayName, totalDamage: 0, hits: 0 };
    boss.contributions[me.userId] = {
      displayName: me.displayName,
      totalDamage: prev.totalDamage + applied,
      hits: prev.hits + 1,
    };
    boss.recentHits = [
      {
        id: `wb-${Date.now()}`,
        userId: me.userId,
        displayName: me.displayName,
        subject: payload.subject,
        damage: applied,
        createdAt: new Date().toISOString(),
      },
      ...boss.recentHits,
    ].slice(0, 25);
    boss.updatedAt = new Date().toISOString();
    localStorage.setItem('gbe_mock_world_boss_v1', JSON.stringify(boss));
    return { ok: true, appliedDamage: applied, defeatedNow: prevHp > 0 && boss.currentHp === 0, boss };
  }

  async claimWorldBossReward(token: string) {
    const me = this.getMockUserByToken(token);
    if (!me) return { ok: false, error: '尚未登入' };
    const wb = await this.fetchWorldBoss();
    if (!wb.boss || wb.boss.currentHp > 0) return { ok: false, error: '世界魔王尚未被擊敗' };
    if (wb.boss.rewardClaimedUserIds.includes(me.userId)) return { ok: false, error: '已領取過獎勵' };
    const tac1 = pickRandomTacticalItem();
    const tac2 = pickRandomTacticalItem();
    const prog = await this.loadProgress(me.userId);
    const nextProg: PlayerProgress = {
      ...prog,
      coins: prog.coins + 300,
      exp: prog.exp + 200,
      inventoryIds: [...prog.inventoryIds, tac1.id, tac2.id],
      updatedAt: new Date().toISOString(),
    };
    await this.saveProgress(nextProg);
    wb.boss.rewardClaimedUserIds.push(me.userId);
    localStorage.setItem('gbe_mock_world_boss_v1', JSON.stringify(wb.boss));
    return {
      ok: true,
      rewardCoins: 300,
      rewardExp: 200,
      tacticalNames: [tac1.name, tac2.name],
      progress: nextProg,
      boss: wb.boss,
    };
  }

  async flushPendingQueue(): Promise<void> {
    // Local mode saves immediately.
  }
}
