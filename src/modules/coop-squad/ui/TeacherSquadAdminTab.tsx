import { useCallback, useEffect, useState } from 'react';
import { repository } from '@core/repository';
import type { ClassSummaryRow } from '@core/repository';
import {
  buildBalancedSquads,
  createRaidBoss,
  rescaleBossForActiveCount,
} from '../logic/squadEngine';
import type { MemberContribution, Squad, TradeOffer } from '../logic/squadEngine';
import {
  AlertTriangle,
  CloudUpload,
  Flame,
  Plus,
  RefreshCw,
  Shield,
  Sparkles,
  Trash2,
  UserMinus,
  Users,
  Wand2,
} from 'lucide-react';

interface TeacherSquadAdminTabProps {
  token: string;
  students: ClassSummaryRow[];
}

export function TeacherSquadAdminTab({ token, students }: TeacherSquadAdminTabProps) {
  const [squads, setSquads] = useState<Squad[]>([]);
  const [contributions, setContributions] = useState<MemberContribution[]>([]);
  const [tradeOffers, setTradeOffers] = useState<TradeOffer[]>([]);
  const [groupSize, setGroupSize] = useState<3 | 4 | 5>(4);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState('');

  const studentMap = new Map(students.map((s) => [s.userId, s]));

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const res = await repository.fetchAllSquads(token);
      if (res.ok) {
        setSquads(res.squads ?? []);
        setContributions(res.contributions ?? []);
        setTradeOffers(res.tradeOffers ?? []);
      } else if (res.error) {
        setNotice(`⚠️ ${res.error}`);
      }
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  function handleAutoBalance() {
    if (students.length === 0) {
      setNotice('⚠️ 尚無學生資料，請先至「學生建帳」建立名單或重新整理全班進度！');
      return;
    }
    const generated = buildBalancedSquads(
      students.map((s) => ({
        userId: s.userId,
        displayName: s.displayName,
        level: s.level,
        totalAnswered: s.totalAnswered,
      })),
      groupSize,
    );
    setSquads(generated);
    setNotice(
      `✨ 已依等級與答題活躍度完成 S 型平衡編組（共 ${generated.length} 隊，每隊約 ${groupSize} 人）！請記得點擊「儲存分組至試算表」生效。`,
    );
  }

  function handleAddEmptySquad() {
    const nextIdx = squads.length + 1;
    const newSquad: Squad = {
      squadId: `sq-${Date.now()}-${nextIdx}`,
      name: `第 ${nextIdx} 守望者小隊`,
      memberIds: [],
      inactiveMemberIds: [],
      raidTier: 1,
      boss: createRaidBoss(3, 1),
      relayLogs: [],
      rewardClaimedUserIds: [],
      updatedAt: new Date().toISOString(),
    };
    setSquads((prev) => [...prev, newSquad]);
  }

  function handleDeleteSquad(squadId: string) {
    setSquads((prev) => prev.filter((s) => s.squadId !== squadId));
  }

  function handleRenameSquad(squadId: string, name: string) {
    setSquads((prev) => prev.map((s) => (s.squadId === squadId ? { ...s, name } : s)));
  }

  function handleMoveMember(userId: string, targetSquadId: string) {
    setSquads((prev) =>
      prev.map((sq) => {
        const cleanedMembers = sq.memberIds.filter((id) => id !== userId);
        const cleanedInactive = sq.inactiveMemberIds.filter((id) => id !== userId);
        const nextMembers = sq.squadId === targetSquadId ? [...cleanedMembers, userId] : cleanedMembers;
        const activeCount = Math.max(1, nextMembers.filter((id) => !cleanedInactive.includes(id)).length);
        return {
          ...sq,
          memberIds: nextMembers,
          inactiveMemberIds: cleanedInactive,
          boss: rescaleBossForActiveCount(sq.boss, sq.raidTier, activeCount),
          updatedAt: new Date().toISOString(),
        };
      }),
    );
  }

  function handleToggleInactive(squadId: string, userId: string) {
    setSquads((prev) =>
      prev.map((sq) => {
        if (sq.squadId !== squadId) return sq;
        const exists = sq.inactiveMemberIds.includes(userId);
        const nextInactive = exists
          ? sq.inactiveMemberIds.filter((id) => id !== userId)
          : [...sq.inactiveMemberIds, userId];
        const activeCount = Math.max(1, sq.memberIds.filter((id) => !nextInactive.includes(id)).length);
        return {
          ...sq,
          inactiveMemberIds: nextInactive,
          boss: rescaleBossForActiveCount(sq.boss, sq.raidTier, activeCount),
          updatedAt: new Date().toISOString(),
        };
      }),
    );
  }

  function handleResetBoss(squadId: string, mode: 'same' | 'next' | 'tier1') {
    let targetName = '';
    let targetTier = 1;
    setSquads((prev) =>
      prev.map((sq) => {
        if (sq.squadId !== squadId) return sq;
        const nextTier = mode === 'tier1' ? 1 : Math.max(1, sq.raidTier + (mode === 'next' ? 1 : 0));
        targetName = sq.name;
        targetTier = nextTier;
        const activeCount = Math.max(1, sq.memberIds.filter((id) => !sq.inactiveMemberIds.includes(id)).length);
        return {
          ...sq,
          raidTier: nextTier,
          boss: createRaidBoss(activeCount, nextTier),
          rewardClaimedUserIds: [],
          updatedAt: new Date().toISOString(),
        };
      }),
    );
    if (targetName) {
      setNotice(
        mode === 'tier1'
          ? `↩️ 已將「${targetName}」重設回第 1 階魔王！請記得點擊上方「儲存分組至試算表」套用至雲端。`
          : `🔄 已將「${targetName}」切換為第 ${targetTier} 階滿血魔王！請記得點擊上方「儲存分組至試算表」套用至雲端。`,
      );
    }
  }

  async function handleSaveAll() {
    setSaving(true);
    setNotice('');
    try {
      const res = await repository.saveSquadsConfig(squads, token);
      if (res.ok) {
        setNotice(`✅ 已成功儲存 ${res.savedCount} 個守望者小隊至 Google 試算表！學生端重新整理即可加入團戰。`);
      } else {
        setNotice(`⚠️ 儲存失敗：${res.error ?? '請稍後再試'}`);
      }
    } finally {
      setSaving(false);
    }
  }

  const assignedSet = new Set(squads.flatMap((s) => s.memberIds));
  const unassignedStudents = students.filter((s) => !assignedSet.has(s.userId));

  return (
    <div className="space-y-5">
      {/* 頂部操作工具列 */}
      <div className="rounded-2xl bg-white border border-slate-200 p-5 space-y-4 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-base font-extrabold text-slate-900 flex items-center gap-2">
              <Users className="w-5 h-5 text-rose-600" /> 守望者小隊管理＆團戰活躍監控（3～5 人制）
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              支援 S 型平衡分組、學期中移隊／請假標記（自動依活躍人數等比例縮放魔王血量），以及即時揪出尚未出擊的隊員。
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={loading}
              onClick={() => void loadAll()}
              className="px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} /> 同步戰況
            </button>
            <button
              type="button"
              disabled={saving}
              onClick={() => void handleSaveAll()}
              className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <CloudUpload className="w-4 h-4" /> {saving ? '儲存中…' : '儲存分組至試算表'}
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-100">
          <span className="text-xs font-bold text-slate-600">每隊目標人數：</span>
          {([3, 4, 5] as const).map((sz) => (
            <button
              key={sz}
              type="button"
              onClick={() => setGroupSize(sz)}
              className={`px-3 py-1.5 rounded-lg text-xs font-extrabold border cursor-pointer ${
                groupSize === sz
                  ? 'bg-indigo-600 border-indigo-700 text-white'
                  : 'bg-white border-slate-200 text-slate-700'
              }`}
            >
              {sz} 人一隊
            </button>
          ))}
          <button
            type="button"
            onClick={handleAutoBalance}
            className="px-3.5 py-1.5 rounded-xl bg-amber-400 hover:bg-amber-500 text-slate-900 text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Wand2 className="w-3.5 h-3.5" /> 一鍵 S 型平衡分組（全班 {students.length} 人）
          </button>
          <button
            type="button"
            onClick={handleAddEmptySquad}
            className="px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" /> 新增空小隊
          </button>
        </div>

        {notice && (
          <div className="rounded-xl bg-sky-50 border border-sky-200 px-3.5 py-2 text-xs font-bold text-sky-900">
            {notice}
          </div>
        )}
      </div>

      {/* 未分組學生名單 */}
      {unassignedStudents.length > 0 && (
        <div className="rounded-2xl bg-amber-50 border border-amber-200 p-4 space-y-2">
          <div className="text-xs font-extrabold text-amber-900">
            尚未分組的學生（{unassignedStudents.length} 人）：可於下拉選單快速指派至小隊
          </div>
          <div className="flex flex-wrap gap-2">
            {unassignedStudents.map((st) => (
              <div
                key={st.userId}
                className="inline-flex items-center gap-2 bg-white border border-amber-300 rounded-xl px-2.5 py-1.5 text-xs"
              >
                <span className="font-bold text-slate-800">
                  {st.seatNo ? `${st.seatNo}號 ` : ''}
                  {st.displayName} (Lv.{st.level})
                </span>
                {squads.length > 0 && (
                  <select
                    value=""
                    onChange={(e) => {
                      if (e.target.value) handleMoveMember(st.userId, e.target.value);
                    }}
                    className="border border-slate-200 rounded-lg px-1.5 py-0.5 text-[11px] font-bold bg-slate-50"
                  >
                    <option value="">指派至…</option>
                    {squads.map((sq) => (
                      <option key={sq.squadId} value={sq.squadId}>
                        {sq.name}
                      </option>
                    ))}
                  </select>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 各小隊卡片與成員活躍監控表 */}
      {squads.length === 0 ? (
        <div className="rounded-2xl bg-white border border-slate-200 p-10 text-center text-sm font-bold text-slate-500">
          尚未建立任何守望者小隊，請點擊上方「一鍵 S 型平衡分組」快速完成全班編組！
        </div>
      ) : (
        <div className="grid gap-4">
          {squads.map((sq) => {
            const activeCount = Math.max(
              0,
              sq.memberIds.filter((id) => !(sq.inactiveMemberIds ?? []).includes(id)).length,
            );
            const hpPct = Math.max(
              0,
              Math.min(100, Math.round((sq.boss.currentHp / Math.max(1, sq.boss.maxHp)) * 100)),
            );
            const openTrades = tradeOffers.filter((o) => o.squadId === sq.squadId && o.status === 'open').length;

            return (
              <div key={sq.squadId} className="rounded-2xl bg-white border border-slate-200 p-5 space-y-4 shadow-xs">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <input
                      type="text"
                      value={sq.name}
                      onChange={(e) => handleRenameSquad(sq.squadId, e.target.value)}
                      className="font-extrabold text-base text-slate-900 px-2.5 py-1 rounded-lg border border-slate-200 focus:border-indigo-500 focus:outline-none"
                    />
                    <span className="text-xs font-bold px-2.5 py-1 rounded-full bg-indigo-50 text-indigo-700">
                      活躍 {activeCount} / 總計 {sq.memberIds.length} 人
                    </span>
                    <span className="text-xs font-bold px-2.5 py-1 rounded-full bg-amber-50 text-amber-800">
                      物資架掛單：{openTrades} 筆
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5">
                    {sq.raidTier > 1 && (
                      <button
                        type="button"
                        onClick={() => handleResetBoss(sq.squadId, 'tier1')}
                        className="px-2.5 py-1 rounded-lg bg-amber-50 hover:bg-amber-100 border border-amber-200 text-amber-800 text-[11px] font-bold cursor-pointer"
                        title="將此小隊的組隊魔王重設回第 1 階滿血狀態"
                      >
                        ↩️ 重回第 1 階
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => handleResetBoss(sq.squadId, 'same')}
                      className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-[11px] font-bold cursor-pointer"
                    >
                      重設本階魔王
                    </button>
                    <button
                      type="button"
                      onClick={() => handleResetBoss(sq.squadId, 'next')}
                      className="px-2.5 py-1 rounded-lg bg-indigo-50 hover:bg-indigo-100 text-indigo-700 text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer"
                    >
                      <Sparkles className="w-3 h-3" /> 召喚第 {sq.raidTier + 1} 階
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteSquad(sq.squadId)}
                      className="p-1.5 rounded-lg text-rose-500 hover:bg-rose-50 cursor-pointer"
                      title="刪除此小隊"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                {/* 魔王血條與護盾 */}
                <div className="rounded-xl bg-slate-50 border border-slate-200 p-3 space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-extrabold">
                    <span className="inline-flex items-center gap-1 text-slate-800">
                      <Flame className="w-3.5 h-3.5 text-rose-500" /> {sq.boss.name}
                    </span>
                    <span className="text-rose-600">
                      剩餘血量：{sq.boss.currentHp.toLocaleString()} / {sq.boss.maxHp.toLocaleString()} ({hpPct}%)
                    </span>
                  </div>
                  <div className="h-2.5 rounded-full bg-slate-200 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-rose-500 to-amber-400"
                      style={{ width: `${hpPct}%` }}
                    />
                  </div>
                  <div className="flex flex-wrap gap-3 text-[11px] font-bold text-slate-600">
                    <span className="inline-flex items-center gap-1">
                      <Shield className="w-3 h-3 text-rose-500" /> 國語盾：{sq.boss.shields.mandarin.current}/
                      {sq.boss.shields.mandarin.max}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Shield className="w-3 h-3 text-blue-500" /> 數學盾：{sq.boss.shields.math.current}/
                      {sq.boss.shields.math.max}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Shield className="w-3 h-3 text-emerald-500" /> 社會盾：{sq.boss.shields.social.current}/
                      {sq.boss.shields.social.max}
                    </span>
                    {sq.boss.isWeakened && (
                      <span className="text-amber-700 font-extrabold">⚡ 虛弱狀態 (×1.8)</span>
                    )}
                  </div>
                </div>

                {/* 隊員貢獻與活躍監控表 */}
                <div className="overflow-x-auto">
                  <table className="w-full text-xs text-left">
                    <thead>
                      <tr className="border-b border-slate-200 text-slate-500">
                        <th className="py-2 pr-3">隊員</th>
                        <th className="py-2 pr-3">狀態</th>
                        <th className="py-2 pr-3">團戰答題</th>
                        <th className="py-2 pr-3">累積傷害</th>
                        <th className="py-2 pr-3">交換互助</th>
                        <th className="py-2 pr-3">最後活躍</th>
                        <th className="py-2 text-right">管理操作</th>
                      </tr>
                    </thead>
                    <tbody>
                      {sq.memberIds.map((uid) => {
                        const st = studentMap.get(uid);
                        const c = contributions.find((x) => x.squadId === sq.squadId && x.userId === uid);
                        const isInactive = (sq.inactiveMemberIds ?? []).includes(uid);
                        const neverPlayed = (c?.totalAnswered ?? 0) === 0 && !isInactive;
                        return (
                          <tr key={uid} className="border-b border-slate-100 last:border-0">
                            <td className="py-2 pr-3 font-extrabold text-slate-800">
                              {st ? `${st.seatNo ? `${st.seatNo}號 ` : ''}${st.displayName}` : uid}
                            </td>
                            <td className="py-2 pr-3">
                              {isInactive ? (
                                <span className="px-2 py-0.5 rounded-full bg-slate-200 text-slate-600 text-[10px] font-bold">
                                  請假／轉學
                                </span>
                              ) : neverPlayed ? (
                                <span className="inline-flex items-center gap-0.5 px-2 py-0.5 rounded-full bg-orange-100 text-orange-800 text-[10px] font-extrabold">
                                  <AlertTriangle className="w-3 h-3" /> 尚未出擊
                                </span>
                              ) : (
                                <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-700 text-[10px] font-bold">
                                  活躍守望者
                                </span>
                              )}
                            </td>
                            <td className="py-2 pr-3 font-bold text-slate-700">{c?.totalAnswered ?? 0} 題</td>
                            <td className="py-2 pr-3 font-extrabold text-rose-600">{c?.totalDamage ?? 0}</td>
                            <td className="py-2 pr-3 font-bold text-amber-700">{c?.totalTrades ?? 0} 次</td>
                            <td className="py-2 pr-3 text-slate-500">
                              {c?.lastActiveAt ? c.lastActiveAt.slice(5, 16).replace('T', ' ') : '—'}
                            </td>
                            <td className="py-2 text-right">
                              <div className="inline-flex items-center gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => handleToggleInactive(sq.squadId, uid)}
                                  className="px-2 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer"
                                  title="標記請假或恢復活躍，自動等比例調整魔王血量"
                                >
                                  <UserMinus className="w-3 h-3" /> {isInactive ? '恢復活躍' : '請假標記'}
                                </button>
                                <select
                                  value={sq.squadId}
                                  onChange={(e) => handleMoveMember(uid, e.target.value)}
                                  className="border border-slate-200 rounded-lg px-1.5 py-1 text-[11px] font-bold bg-white"
                                >
                                  {squads.map((target) => (
                                    <option key={target.squadId} value={target.squadId}>
                                      移至：{target.name}
                                    </option>
                                  ))}
                                  <option value="__unassign__">移出小隊</option>
                                </select>
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
