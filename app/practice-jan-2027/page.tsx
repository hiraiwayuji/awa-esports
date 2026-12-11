"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import SectionTitle from "@/components/SectionTitle";
import PageTransition from "@/components/PageTransition";
import { newSubmissionId } from "@/lib/submission-id";
import {
  JAN_2027_DATE_OPTIONS,
  JAN_2027_SF6_OPTIONS,
  JAN_2027_TIME_OPTIONS,
  type Jan2027DateKey,
  type Jan2027Sf6Key,
  type Jan2027TimeKey,
} from "@/lib/practice-jan-2027";

type FormState = {
  name: string;
  availableDates: Jan2027DateKey[];
  timeSlots: Jan2027TimeKey[];
  sf6MatchWish: Jan2027Sf6Key | "";
  memo: string;
};

const INITIAL: FormState = {
  name: "",
  availableDates: [],
  timeSlots: [],
  sf6MatchWish: "",
  memo: "",
};

export default function PracticeJan2027SurveyPage() {
  const [form, setForm] = useState<FormState>(INITIAL);
  const [submitting, setSubmitting] = useState(false);
  const [done, setDone] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [submissionId] = useState(newSubmissionId);

  const isAbsent = form.availableDates.includes("absent");

  const canSubmit = useMemo(() => {
    if (submitting) return false;
    if (!form.name.trim()) return false;
    if (form.availableDates.length === 0) return false;
    if (!isAbsent && form.timeSlots.length === 0) return false;
    if (!form.sf6MatchWish) return false;
    return true;
  }, [form, isAbsent, submitting]);

  function toggleDate(key: Jan2027DateKey) {
    setForm((prev) => {
      if (key === "absent") {
        const nextAbsent = prev.availableDates.includes("absent");
        return {
          ...prev,
          availableDates: nextAbsent ? [] : ["absent"],
          timeSlots: nextAbsent ? prev.timeSlots : [],
        };
      }
      const withoutAbsent = prev.availableDates.filter((d) => d !== "absent");
      const exists = withoutAbsent.includes(key);
      const nextDates = exists
        ? withoutAbsent.filter((d) => d !== key)
        : [...withoutAbsent, key];
      return { ...prev, availableDates: nextDates };
    });
  }

  function toggleTime(key: Jan2027TimeKey) {
    setForm((prev) => {
      const exists = prev.timeSlots.includes(key);
      const nextSlots = exists
        ? prev.timeSlots.filter((t) => t !== key)
        : [...prev.timeSlots, key];
      return { ...prev, timeSlots: nextSlots };
    });
  }

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!canSubmit) return;
    setErrorMessage(null);
    setSubmitting(true);
    try {
      const res = await fetch("/api/practice-jan-2027", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: form.name.trim(),
          availableDates: form.availableDates,
          timeSlots: isAbsent ? [] : form.timeSlots,
          sf6MatchWish: form.sf6MatchWish,
          memo: form.memo.trim(),
          submissionId,
        }),
      });
      const json = (await res.json().catch(() => ({}))) as { ok?: boolean };
      if (!res.ok || !json.ok) {
        setErrorMessage(
          "送信に失敗しました。入力内容をご確認のうえ、もう一度お試しください。",
        );
        setSubmitting(false);
        return;
      }
      setDone(true);
    } catch {
      setErrorMessage(
        "送信に失敗しました。通信環境をご確認のうえ、もう一度お試しください。",
      );
      setSubmitting(false);
    }
  }

  return (
    <PageTransition>
      {/* HERO */}
      <section className="relative pt-36 pb-10 overflow-hidden">
        <div className="mx-auto max-w-7xl px-5 md:px-8 relative">
          <span
            aria-hidden
            className="pointer-events-none absolute -top-6 left-0 right-0 select-none font-display font-black text-[14vw] md:text-[10vw] lg:text-[8rem] leading-none tracking-tighter text-awa-glow/[0.05] uppercase whitespace-nowrap overflow-hidden"
          >
            JAN 2027 PRACTICE
          </span>
          <div className="relative">
            <SectionTitle
              eyebrow="2027年1月 / 練習会アンケート"
              title="JANUARY PRACTICE"
              subtitle={
                <>
                  来月（1月）の練習会の日程・時間帯と、
                  <br className="hidden sm:inline" />
                  スト6対抗戦の希望を教えてください。
                </>
              }
            />
          </div>
        </div>
      </section>

      {/* 案内カード */}
      <section className="relative pb-8">
        <div className="mx-auto max-w-3xl px-5 md:px-8">
          <div className="rounded-2xl border border-neon-cyan/30 bg-awa-indigo-900/40 backdrop-blur-md p-6 md:p-8 space-y-4 text-sm md:text-[15px] text-white/85 leading-relaxed">
            <p className="text-xs tracking-[0.2em] text-awa-glow font-display">
              候補日程・時間帯
            </p>
            <ul className="space-y-1.5 text-white/80">
              <li>
                ・候補日：<strong className="text-white">1月3日（日）</strong> ／{" "}
                <strong className="text-white">1月10日（日）</strong>
              </li>
              <li>
                ・時間帯候補：<strong className="text-white">10:00〜18:00</strong> ／{" "}
                <strong className="text-white">10:00〜14:00</strong> ／{" "}
                <strong className="text-white">14:00〜18:00</strong>
              </li>
              <li>
                ・スト6対抗戦の希望もあわせてお聞きしています（観戦・応援だけの参加も大歓迎です！）
              </li>
            </ul>
            <p className="text-xs text-white/55">
              ※ 所要時間は約1分です。日によって希望時間帯が違う場合は、最後のメモ欄にひとこと添えてください。
            </p>
          </div>
        </div>
      </section>

      {/* FORM or THANKS */}
      {done ? (
        <ThanksCard />
      ) : (
        <section className="relative pb-28">
          <div className="mx-auto max-w-3xl px-5 md:px-8">
            <form
              onSubmit={onSubmit}
              className="rounded-2xl border border-white/15 bg-awa-indigo-900/40 backdrop-blur-md p-6 md:p-9 flex flex-col gap-7"
            >
              {/* お名前 */}
              <label className="flex flex-col gap-2">
                <span className="text-xs tracking-[0.15em] text-white/75">
                  お名前 / プレイヤーネーム
                  <span className="text-awa-glow ml-1">*</span>
                </span>
                <input
                  type="text"
                  value={form.name}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, name: e.target.value }))
                  }
                  maxLength={80}
                  placeholder="お名前またはコールサインを入力"
                  className="rounded-lg border border-white/15 bg-awa-indigo-950/70 text-white placeholder:text-white/35 px-3.5 py-2.5 text-sm focus:outline-none focus:border-neon-cyan focus:shadow-[0_0_0_3px_rgba(0,240,255,0.15)] transition"
                />
              </label>

              {/* ① 参加できる日程 */}
              <div>
                <div className="text-xs tracking-[0.15em] text-white/75 mb-1.5">
                  <span className="text-awa-glow mr-1.5">①</span>
                  参加できる日程（複数選択OK）
                  <span className="text-awa-glow ml-1">*</span>
                </div>
                <p className="text-[11px] text-white/50 mb-3">
                  どちらの日も参加できそうな場合は、両方チェックしてください。
                </p>
                <div className="grid gap-2.5">
                  {JAN_2027_DATE_OPTIONS.map((opt) => {
                    const active = form.availableDates.includes(opt.key);
                    return (
                      <button
                        key={opt.key}
                        type="button"
                        aria-pressed={active}
                        onClick={() => toggleDate(opt.key)}
                        className={`flex items-center gap-3 rounded-xl border px-4 py-3 text-left text-sm transition ${
                          active
                            ? "border-awa-glow bg-awa-glow/15 text-white shadow-[0_0_18px_rgba(45,255,183,0.18)]"
                            : "border-white/15 bg-awa-indigo-950/50 text-white/80 hover:border-neon-cyan/50 hover:bg-awa-indigo-950/80"
                        }`}
                      >
                        <span
                          className={`flex h-5 w-5 shrink-0 items-center justify-center rounded border text-xs font-bold transition ${
                            active
                              ? "border-awa-glow bg-awa-glow text-awa-indigo-950"
                              : "border-white/30 bg-transparent text-transparent"
                          }`}
                        >
                          ✓
                        </span>
                        <span className="font-medium">{opt.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* ② 希望の時間帯 */}
              {!isAbsent && (
                <div>
                  <div className="text-xs tracking-[0.15em] text-white/75 mb-1.5">
                    <span className="text-awa-glow mr-1.5">②</span>
                    希望の時間帯（複数選択OK）
                    <span className="text-awa-glow ml-1">*</span>
                  </div>
                  <p className="text-[11px] text-white/50 mb-3">
                    参加しやすい時間帯をすべて選んでください。
                  </p>
                  <div className="grid gap-2.5">
                    {JAN_2027_TIME_OPTIONS.map((opt) => {
                      const active = form.timeSlots.includes(opt.key);
                      return (
                        <button
                          key={opt.key}
                          type="button"
                          aria-pressed={active}
                          onClick={() => toggleTime(opt.key)}
                          className={`flex items-center gap-3 rounded-xl border px-4 py-3 text-left text-sm transition ${
                            active
                              ? "border-neon-cyan bg-neon-cyan/15 text-white shadow-[0_0_18px_rgba(0,240,255,0.18)]"
                              : "border-white/15 bg-awa-indigo-950/50 text-white/80 hover:border-neon-cyan/50 hover:bg-awa-indigo-950/80"
                          }`}
                        >
                          <span
                            className={`flex h-5 w-5 shrink-0 items-center justify-center rounded border text-xs font-bold transition ${
                              active
                                ? "border-neon-cyan bg-neon-cyan text-awa-indigo-950"
                                : "border-white/30 bg-transparent text-transparent"
                            }`}
                          >
                            ✓
                          </span>
                          <span className="font-medium">{opt.label}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* ③ スト6対抗戦の希望 */}
              <div>
                <div className="text-xs tracking-[0.15em] text-white/75 mb-1.5">
                  <span className="text-awa-glow mr-1.5">③</span>
                  スト6対抗戦の希望
                  <span className="text-awa-glow ml-1">*</span>
                </div>
                <p className="text-[11px] text-white/50 mb-3">
                  1月の練習会にあわせてスト6対抗戦を実施する場合のご希望を教えてください。
                </p>
                <div className="grid gap-2.5">
                  {JAN_2027_SF6_OPTIONS.map((opt) => {
                    const active = form.sf6MatchWish === opt.key;
                    return (
                      <button
                        key={opt.key}
                        type="button"
                        aria-pressed={active}
                        onClick={() =>
                          setForm((prev) => ({ ...prev, sf6MatchWish: opt.key }))
                        }
                        className={`flex items-center gap-3 rounded-xl border px-4 py-3 text-left text-sm transition ${
                          active
                            ? "border-awa-glow bg-awa-glow/15 text-white shadow-[0_0_18px_rgba(45,255,183,0.18)]"
                            : "border-white/15 bg-awa-indigo-950/50 text-white/80 hover:border-neon-cyan/50 hover:bg-awa-indigo-950/80"
                        }`}
                      >
                        <span
                          className={`flex h-4 w-4 shrink-0 items-center justify-center rounded-full border transition ${
                            active ? "border-awa-glow" : "border-white/35"
                          }`}
                        >
                          {active && (
                            <span className="h-2 w-2 rounded-full bg-awa-glow" />
                          )}
                        </span>
                        <span className="font-medium">{opt.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* ④ メモ・自由記入 */}
              <label className="flex flex-col gap-2">
                <span className="text-xs tracking-[0.15em] text-white/75">
                  <span className="text-awa-glow mr-1.5">④</span>
                  メモ・補足（任意）
                </span>
                <textarea
                  value={form.memo}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, memo: e.target.value }))
                  }
                  rows={3}
                  maxLength={2000}
                  placeholder="例：1/3は14:00〜18:00希望、1/10は一日OK／対抗戦でやってみたいこと など"
                  className="rounded-lg border border-white/15 bg-awa-indigo-950/70 text-white placeholder:text-white/35 px-3.5 py-2.5 text-sm focus:outline-none focus:border-neon-cyan focus:shadow-[0_0_0_3px_rgba(0,240,255,0.15)] transition"
                />
              </label>

              {errorMessage && (
                <p className="text-sm text-rose-300">{errorMessage}</p>
              )}

              <button
                type="submit"
                disabled={!canSubmit}
                className="mt-1 rounded-xl border border-awa-glow bg-awa-glow/10 hover:bg-awa-glow/20 disabled:opacity-30 disabled:cursor-not-allowed text-awa-glow font-display tracking-[0.22em] text-sm py-3.5 transition-all shadow-[0_0_24px_rgba(45,255,183,0.15)] hover:shadow-[0_0_28px_rgba(45,255,183,0.35)]"
              >
                {submitting ? "送信中…" : "アンケートを送信する"}
              </button>
            </form>
          </div>
        </section>
      )}
    </PageTransition>
  );
}

function ThanksCard() {
  return (
    <section className="relative pb-32">
      <div className="mx-auto max-w-2xl px-5 md:px-8">
        <div className="rounded-2xl border border-awa-glow/40 bg-gradient-to-br from-awa-glow/[0.08] via-awa-indigo-900/40 to-neon-cyan/[0.05] backdrop-blur-md p-8 md:p-10 text-center space-y-5">
          <div className="text-[11px] font-display tracking-[0.4em] text-awa-glow">
            THANK YOU
          </div>
          <h2 className="text-2xl md:text-3xl font-display font-black text-white">
            回答ありがとうございました！
          </h2>
          <p className="text-sm md:text-base text-white/80 leading-relaxed">
            みんなの回答をもとに、1月の練習会日程・時間帯と
            <br className="hidden sm:inline" />
            スト6対抗戦の開催を決めてご連絡します。
            <br />
            内容を変更したいときは運営までご連絡ください。
          </p>
          <div className="pt-2">
            <Link
              href="/"
              className="inline-block rounded-full border border-neon-cyan/60 text-neon-cyan px-5 py-2 text-xs tracking-[0.25em] font-display hover:bg-neon-cyan/10 transition"
            >
              トップへ戻る →
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
