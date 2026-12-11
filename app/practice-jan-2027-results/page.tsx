"use client";

import { useMemo, useState } from "react";
import PageTransition from "@/components/PageTransition";
import SectionTitle from "@/components/SectionTitle";
import { AWA_SUPABASE_URL, awaSupabaseHeaders } from "@/lib/awa-supabase";
import {
  ABSENT_DATE_LABEL,
  DATE_LABELS,
  SF6_LABELS,
  TIME_LABELS,
} from "@/lib/practice-jan-2027";

type Row = {
  id: string;
  created_at: string;
  updated_at: string;
  name: string;
  available_dates: string[];
  time_slots: string[];
  sf6_match_wish: string;
  memo: string;
  source: string;
};

type EditState = {
  id: string | "new";
  name: string;
  available_dates: string[];
  time_slots: string[];
  sf6_match_wish: string;
  memo: string;
};

function emptyEdit(): EditState {
  return {
    id: "new",
    name: "",
    available_dates: [DATE_LABELS[0]],
    time_slots: [TIME_LABELS[0]],
    sf6_match_wish: SF6_LABELS[0],
    memo: "",
  };
}

export default function PracticeJan2027ResultsPage() {
  const [pass, setPass] = useState("");
  const [rows, setRows] = useState<Row[] | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [editing, setEditing] = useState<EditState | null>(null);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  async function load(e?: React.FormEvent) {
    e?.preventDefault();
    if (!pass.trim()) return;
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(
        `${AWA_SUPABASE_URL}/rest/v1/rpc/admin_list_awa_practice_jan_2027_survey`,
        {
          method: "POST",
          headers: awaSupabaseHeaders(),
          body: JSON.stringify({ pass: pass.trim() }),
        },
      );
      if (!res.ok) {
        setError("合言葉が違うようです。もう一度お試しください。");
        setRows(null);
        setLoading(false);
        return;
      }
      const data = (await res.json()) as Row[];
      setRows(data);
    } catch {
      setError("読み込みに失敗しました。通信環境をご確認ください。");
      setRows(null);
    }
    setLoading(false);
  }

  async function remove(id: string) {
    if (!window.confirm("この回答を削除します。よろしいですか？")) return;
    try {
      const res = await fetch(
        `${AWA_SUPABASE_URL}/rest/v1/rpc/admin_delete_awa_practice_jan_2027_survey`,
        {
          method: "POST",
          headers: awaSupabaseHeaders(),
          body: JSON.stringify({ pass: pass.trim(), target_id: id }),
        },
      );
      if (!res.ok) {
        window.alert("削除に失敗しました。");
        return;
      }
      setRows((prev) => (prev ? prev.filter((r) => r.id !== id) : prev));
    } catch {
      window.alert("削除に失敗しました。");
    }
  }

  async function save() {
    if (!editing) return;
    if (!editing.name.trim()) {
      setSaveError("お名前を入力してください。");
      return;
    }
    if (editing.available_dates.length === 0) {
      setSaveError("日程を1つ以上選択してください。");
      return;
    }
    const isAbsent = editing.available_dates.includes(ABSENT_DATE_LABEL);
    if (!isAbsent && editing.time_slots.length === 0) {
      setSaveError("希望の時間帯を1つ以上選択してください。");
      return;
    }
    setSaving(true);
    setSaveError(null);
    try {
      const isNew = editing.id === "new";
      const fn = isNew
        ? "admin_insert_awa_practice_jan_2027_survey"
        : "admin_update_awa_practice_jan_2027_survey";
      const body: Record<string, unknown> = {
        pass: pass.trim(),
        p_name: editing.name.trim(),
        p_available_dates: editing.available_dates,
        p_time_slots: isAbsent ? [] : editing.time_slots,
        p_sf6_match_wish: editing.sf6_match_wish,
        p_memo: editing.memo,
      };
      if (!isNew) body.target_id = editing.id;

      const res = await fetch(`${AWA_SUPABASE_URL}/rest/v1/rpc/${fn}`, {
        method: "POST",
        headers: awaSupabaseHeaders(),
        body: JSON.stringify(body),
      });
      if (!res.ok) {
        setSaveError("保存に失敗しました。");
        setSaving(false);
        return;
      }
      const saved = (await res.json()) as Row;
      setRows((prev) => {
        if (!prev) return prev;
        if (isNew) return [saved, ...prev];
        return prev.map((r) => (r.id === saved.id ? saved : r));
      });
      setEditing(null);
    } catch {
      setSaveError("保存に失敗しました。");
    }
    setSaving(false);
  }

  const dateTally = useMemo(() => {
    if (!rows) return [];
    return DATE_LABELS.map((label) => {
      const n = rows.filter((r) => r.available_dates?.includes(label)).length;
      return [label, n] as const;
    });
  }, [rows]);

  const timeTally = useMemo(() => {
    if (!rows) return [];
    return TIME_LABELS.map((label) => {
      const n = rows.filter((r) => r.time_slots?.includes(label)).length;
      return [label, n] as const;
    });
  }, [rows]);

  const sf6Tally = useMemo(() => {
    if (!rows) return [];
    return SF6_LABELS.map((label) => {
      const n = rows.filter((r) => r.sf6_match_wish === label).length;
      return [label, n] as const;
    });
  }, [rows]);

  const sf6ActiveCount = useMemo(() => {
    if (!rows) return 0;
    return rows.filter(
      (r) =>
        r.sf6_match_wish === SF6_LABELS[0] || r.sf6_match_wish === SF6_LABELS[1],
    ).length;
  }, [rows]);

  function downloadCsv() {
    if (!rows) return;
    const headers = [
      "回答日時",
      "お名前",
      "参加できる日程",
      "希望の時間帯",
      "スト6対抗戦の希望",
      "メモ",
      "入力者",
    ];
    const esc = (s: string) => `"${(s ?? "").replace(/"/g, '""')}"`;
    const lines = rows.map((r) =>
      [
        new Date(r.created_at).toLocaleString("ja-JP"),
        r.name || "（無記名）",
        (r.available_dates ?? []).join(" / "),
        (r.time_slots ?? []).join(" / ") || "—",
        r.sf6_match_wish || "—",
        r.memo,
        r.source === "admin" ? "事務局代理入力" : "本人",
      ]
        .map(esc)
        .join(","),
    );
    const csv = "\uFEFF" + [headers.map(esc).join(","), ...lines].join("\r\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "practice-jan-2027-survey.csv";
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <PageTransition>
      <section className="relative pt-36 pb-10">
        <div className="mx-auto max-w-7xl px-5 md:px-8">
          <SectionTitle
            eyebrow="ADMIN / 2027年1月 練習会アンケート集計"
            title="JANUARY SURVEY RESULTS"
            subtitle="合言葉を入れると、日程・時間帯・スト6対抗戦希望の集計と編集ができます。"
          />
        </div>
      </section>

      <section className="relative pb-24">
        <div className="mx-auto max-w-5xl px-5 md:px-8">
          {/* 合言葉フォーム */}
          <form
            onSubmit={load}
            className="flex flex-wrap items-end gap-3 rounded-2xl border border-neon-cyan/30 bg-awa-indigo-900/40 backdrop-blur-md p-5 md:p-6"
          >
            <label className="flex flex-col gap-1.5 grow">
              <span className="text-xs tracking-[0.15em] text-white/70">合言葉</span>
              <input
                type="password"
                value={pass}
                onChange={(e) => setPass(e.target.value)}
                placeholder="運営合言葉を入力"
                className="rounded-lg border border-white/15 bg-awa-indigo-950/60 text-white px-3 py-2.5 text-sm focus:outline-none focus:border-neon-cyan focus:shadow-[0_0_0_3px_rgba(0,240,255,0.15)] transition"
              />
            </label>
            <button
              type="submit"
              disabled={loading || !pass.trim()}
              className="rounded-xl border border-awa-glow bg-awa-glow/10 hover:bg-awa-glow/20 disabled:opacity-30 text-awa-glow font-display tracking-[0.2em] text-sm px-6 py-2.5 transition"
            >
              {loading ? "読み込み中…" : "表示する"}
            </button>
          </form>

          {error && <p className="mt-4 text-sm text-rose-300">{error}</p>}

          {rows && (
            <div className="mt-8 space-y-8">
              {/* サマリー */}
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3 flex-wrap">
                  <p className="text-white/85 text-sm">
                    回答数：
                    <span className="text-awa-glow font-display text-xl mx-1.5">
                      {rows.length}
                    </span>
                    件
                  </p>
                  <span className="rounded-full border border-awa-glow/40 bg-awa-glow/10 text-awa-glow px-3 py-1 text-xs">
                    スト6対抗戦 参加希望（日程次第含む）：{sf6ActiveCount}名
                  </span>
                </div>
                <div className="flex items-center gap-2 flex-wrap">
                  <button
                    type="button"
                    onClick={() => {
                      setSaveError(null);
                      setEditing(emptyEdit());
                    }}
                    className="rounded-lg border border-awa-glow/60 text-awa-glow px-4 py-2 text-xs tracking-[0.15em] font-display hover:bg-awa-glow/10 transition"
                  >
                    ＋ 回答を代理で追加
                  </button>
                  {rows.length > 0 && (
                    <button
                      type="button"
                      onClick={downloadCsv}
                      className="rounded-lg border border-neon-cyan/60 text-neon-cyan px-4 py-2 text-xs tracking-[0.15em] font-display hover:bg-neon-cyan/10 transition"
                    >
                      CSVダウンロード
                    </button>
                  )}
                </div>
              </div>

              {/* 集計バー3種 */}
              {rows.length > 0 && (
                <div className="grid gap-5 md:grid-cols-3">
                  <div className="rounded-xl border border-white/10 bg-awa-indigo-900/40 p-5">
                    <div className="text-xs tracking-[0.15em] text-neon-cyan mb-3">
                      ① 参加できる日程（複数回答）
                    </div>
                    <div className="space-y-3">
                      {dateTally.map(([label, n]) => (
                        <TallyBar key={label} label={label} n={n} total={rows.length} />
                      ))}
                    </div>
                  </div>
                  <div className="rounded-xl border border-white/10 bg-awa-indigo-900/40 p-5">
                    <div className="text-xs tracking-[0.15em] text-neon-cyan mb-3">
                      ② 希望の時間帯（複数回答）
                    </div>
                    <div className="space-y-3">
                      {timeTally.map(([label, n]) => (
                        <TallyBar key={label} label={label} n={n} total={rows.length} />
                      ))}
                    </div>
                  </div>
                  <div className="rounded-xl border border-white/10 bg-awa-indigo-900/40 p-5">
                    <div className="text-xs tracking-[0.15em] text-neon-cyan mb-3">
                      ③ スト6対抗戦の希望
                    </div>
                    <div className="space-y-3">
                      {sf6Tally.map(([label, n]) => (
                        <TallyBar key={label} label={label} n={n} total={rows.length} />
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {/* 代理追加・編集カード */}
              {editing && (
                <EditCard
                  editing={editing}
                  setEditing={setEditing}
                  onCancel={() => setEditing(null)}
                  onSave={save}
                  saving={saving}
                  error={saveError}
                />
              )}

              {/* 個別回答一覧 */}
              {rows.length === 0 ? (
                <p className="text-white/60 text-sm">まだ回答がありません。</p>
              ) : (
                <div className="space-y-4">
                  <h3 className="text-sm tracking-[0.2em] text-white/70 font-display">
                    個別の回答
                  </h3>
                  {rows.map((r) => (
                    <div
                      key={r.id}
                      className="rounded-xl border border-white/10 bg-awa-indigo-950/50 p-5 text-sm"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                        <span className="flex items-center gap-2 flex-wrap">
                          <span className="font-bold text-white">
                            {r.name || "（無記名）"}
                          </span>
                          {r.source === "admin" && (
                            <span className="rounded-full border border-white/20 bg-white/5 text-white/60 px-2 py-0.5 text-[10px] tracking-wide">
                              事務局代理入力
                            </span>
                          )}
                        </span>
                        <div className="flex items-center gap-3">
                          <span className="text-white/40 text-xs">
                            {new Date(r.created_at).toLocaleString("ja-JP")}
                          </span>
                          <button
                            type="button"
                            onClick={() => {
                              setSaveError(null);
                              setEditing({
                                id: r.id,
                                name: r.name,
                                available_dates: r.available_dates ?? [],
                                time_slots: r.time_slots ?? [],
                                sf6_match_wish: r.sf6_match_wish,
                                memo: r.memo,
                              });
                            }}
                            className="text-neon-cyan/80 hover:text-neon-cyan text-xs"
                          >
                            編集
                          </button>
                          <button
                            type="button"
                            onClick={() => remove(r.id)}
                            className="text-rose-300/80 hover:text-rose-300 text-xs"
                          >
                            削除
                          </button>
                        </div>
                      </div>
                      <dl className="grid gap-2 text-xs md:text-sm text-white/80">
                        <div className="flex flex-wrap gap-2">
                          <dt className="text-white/50 w-28 shrink-0">参加できる日程</dt>
                          <dd className="text-white font-medium">
                            {(r.available_dates ?? []).join(" ／ ") || "—"}
                          </dd>
                        </div>
                        <div className="flex flex-wrap gap-2">
                          <dt className="text-white/50 w-28 shrink-0">希望の時間帯</dt>
                          <dd className="text-neon-cyan">
                            {(r.time_slots ?? []).join(" ／ ") || "—"}
                          </dd>
                        </div>
                        <div className="flex flex-wrap gap-2">
                          <dt className="text-white/50 w-28 shrink-0">スト6対抗戦</dt>
                          <dd className="text-awa-glow">{r.sf6_match_wish || "—"}</dd>
                        </div>
                        {r.memo && (
                          <div className="flex flex-wrap gap-2">
                            <dt className="text-white/50 w-28 shrink-0">メモ</dt>
                            <dd className="text-white/80 whitespace-pre-wrap">{r.memo}</dd>
                          </div>
                        )}
                      </dl>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </section>
    </PageTransition>
  );
}

function TallyBar({ label, n, total }: { label: string; n: number; total: number }) {
  const pct = total > 0 ? Math.round((n / total) * 100) : 0;
  return (
    <div className="space-y-1">
      <div className="flex items-center justify-between gap-2 text-xs">
        <span className="text-white/85">{label}</span>
        <span className="text-awa-glow font-display shrink-0">
          {n}名 ({pct}%)
        </span>
      </div>
      <div className="h-2 rounded-full bg-white/10 overflow-hidden">
        <div
          className="h-full rounded-full bg-gradient-to-r from-neon-cyan to-awa-glow transition-all"
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  );
}

function EditCard({
  editing,
  setEditing,
  onCancel,
  onSave,
  saving,
  error,
}: {
  editing: EditState;
  setEditing: React.Dispatch<React.SetStateAction<EditState | null>>;
  onCancel: () => void;
  onSave: () => void;
  saving: boolean;
  error: string | null;
}) {
  const isAbsent = editing.available_dates.includes(ABSENT_DATE_LABEL);

  function toggleDate(label: string) {
    setEditing((prev) => {
      if (!prev) return prev;
      if (label === ABSENT_DATE_LABEL) {
        const exists = prev.available_dates.includes(label);
        return {
          ...prev,
          available_dates: exists ? [] : [label],
          time_slots: exists ? prev.time_slots : [],
        };
      }
      const base = prev.available_dates.filter((d) => d !== ABSENT_DATE_LABEL);
      const next = base.includes(label)
        ? base.filter((d) => d !== label)
        : [...base, label];
      return { ...prev, available_dates: next };
    });
  }

  function toggleTime(label: string) {
    setEditing((prev) => {
      if (!prev) return prev;
      const next = prev.time_slots.includes(label)
        ? prev.time_slots.filter((t) => t !== label)
        : [...prev.time_slots, label];
      return { ...prev, time_slots: next };
    });
  }

  return (
    <div className="rounded-2xl border border-awa-glow/40 bg-awa-indigo-900/60 p-6 space-y-5">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-bold text-awa-glow">
          {editing.id === "new" ? "回答を代理で追加" : "回答を編集"}
        </h3>
        <button
          type="button"
          onClick={onCancel}
          className="text-xs text-white/60 hover:text-white"
        >
          閉じる
        </button>
      </div>

      <label className="flex flex-col gap-1.5">
        <span className="text-xs text-white/70">お名前</span>
        <input
          type="text"
          value={editing.name}
          onChange={(e) =>
            setEditing((prev) => (prev ? { ...prev, name: e.target.value } : prev))
          }
          className="rounded-lg border border-white/15 bg-awa-indigo-950/70 text-white px-3 py-2 text-sm"
        />
      </label>

      <div className="space-y-2">
        <span className="text-xs text-white/70 block">参加できる日程</span>
        <div className="flex flex-wrap gap-2">
          {DATE_LABELS.map((label) => {
            const active = editing.available_dates.includes(label);
            return (
              <button
                key={label}
                type="button"
                onClick={() => toggleDate(label)}
                className={`rounded-lg border px-3 py-1.5 text-xs transition ${
                  active
                    ? "border-awa-glow bg-awa-glow/20 text-white"
                    : "border-white/15 bg-awa-indigo-950/60 text-white/70"
                }`}
              >
                {label}
              </button>
            );
          })}
        </div>
      </div>

      {!isAbsent && (
        <div className="space-y-2">
          <span className="text-xs text-white/70 block">希望の時間帯</span>
          <div className="flex flex-wrap gap-2">
            {TIME_LABELS.map((label) => {
              const active = editing.time_slots.includes(label);
              return (
                <button
                  key={label}
                  type="button"
                  onClick={() => toggleTime(label)}
                  className={`rounded-lg border px-3 py-1.5 text-xs transition ${
                    active
                      ? "border-neon-cyan bg-neon-cyan/20 text-white"
                      : "border-white/15 bg-awa-indigo-950/60 text-white/70"
                  }`}
                >
                  {label}
                </button>
              );
            })}
          </div>
        </div>
      )}

      <label className="flex flex-col gap-1.5">
        <span className="text-xs text-white/70">スト6対抗戦の希望</span>
        <select
          value={editing.sf6_match_wish}
          onChange={(e) =>
            setEditing((prev) =>
              prev ? { ...prev, sf6_match_wish: e.target.value } : prev,
            )
          }
          className="rounded-lg border border-white/15 bg-awa-indigo-950/70 text-white px-3 py-2 text-sm"
        >
          {SF6_LABELS.map((label) => (
            <option key={label} value={label}>
              {label}
            </option>
          ))}
        </select>
      </label>

      <label className="flex flex-col gap-1.5">
        <span className="text-xs text-white/70">メモ</span>
        <textarea
          rows={2}
          value={editing.memo}
          onChange={(e) =>
            setEditing((prev) => (prev ? { ...prev, memo: e.target.value } : prev))
          }
          className="rounded-lg border border-white/15 bg-awa-indigo-950/70 text-white px-3 py-2 text-sm"
        />
      </label>

      {error && <p className="text-xs text-rose-300">{error}</p>}

      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={onSave}
          disabled={saving}
          className="rounded-lg border border-awa-glow bg-awa-glow/15 hover:bg-awa-glow/25 text-awa-glow px-5 py-2 text-xs font-bold transition disabled:opacity-40"
        >
          {saving ? "保存中…" : "保存する"}
        </button>
        <button
          type="button"
          onClick={onCancel}
          className="rounded-lg border border-white/20 text-white/70 hover:text-white px-4 py-2 text-xs transition"
        >
          キャンセル
        </button>
      </div>
    </div>
  );
}
