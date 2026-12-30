import { createDefaultProgress, migrateProgress } from '../types';
import type { AnswerLog, PlayerProgress, Question, Subject, UserProfile } from '../types';
import type {
  AuthCredentials,
  AuthResult,
  BatchCreateResult,
  ClassSummaryRow,
  ClassWrongStatRow,
  IRepository,
  RegisterPayload,
  StudentCreateInput,
  StudentSnapshotResult,
} from './types';
import { SAMPLE_QUESTIONS } from '@data/questions/sampleQuestions';

const USERS_KEY = 'gbe_mock_users_v1';
const PROGRESS_PREFIX = 'gbe_mock_progress_v1_';
const LOGS_KEY = 'gbe_mock_logs_v1';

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
    updates: Array<{ username: string; password: string }>,
  ): Promise<{ ok: boolean; updatedCount: number; error?: string }> {
    const users = readJson<StoredMockUser[]>(USERS_KEY, []);
    const map = new Map(updates.map((u) => [u.username.trim().toLowerCase(), u.password.trim()]));
    let updatedCount = 0;
    const next = users.map((u) => {
      const nextPwd = map.get(u.username.trim().toLowerCase());
      if (u.role === 'student' && nextPwd) {
        updatedCount += 1;
        return { ...u, password: nextPwd };
      }
      return u;
    });
    localStorage.setItem(USERS_KEY, JSON.stringify(next));
    return { ok: true, updatedCount };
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
    mode: 'append' | 'replace',
  ): Promise<{ ok: boolean; importedCount: number; error?: string }> {
    const key = `gbe_mock_questions_${subject}`;
    const existing = mode === 'replace' ? [] : readJson<Question[]>(key, []);
    const seen = new Set(existing.map((q) => q.id));
    const added = questions.filter((q) => !seen.has(q.id));
    localStorage.setItem(key, JSON.stringify([...existing, ...added]));
    return { ok: true, importedCount: added.length };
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
  ): Promise<{ ok: boolean; deletedCount: number; error?: string }> {
    const key = `gbe_mock_questions_${subject}`;
    const existing = readJson<Question[]>(key, []);
    const kept = existing.filter((q) => (q.packName?.trim() || '未分類預設題庫') !== packName);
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

  async flushPendingQueue(): Promise<void> {
    // Local mode saves immediately.
  }
}
