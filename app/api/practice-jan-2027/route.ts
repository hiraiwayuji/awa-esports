import { NextResponse } from "next/server";
import { z } from "zod";
import { AWA_SUPABASE_URL, awaSupabaseHeaders } from "@/lib/awa-supabase";
import { createRateLimiter, clientIp } from "@/lib/rate-limit";
import {
  DATE_LABEL_BY_KEY,
  SF6_LABEL_BY_KEY,
  TIME_LABEL_BY_KEY,
} from "@/lib/practice-jan-2027";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const DateKeyEnum = z.enum(["jan03", "jan10", "absent"]);
const TimeKeyEnum = z.enum(["full", "morning", "afternoon"]);
const Sf6KeyEnum = z.enum(["join", "if_fits", "watch", "pass"]);

const PracticeJan2027Schema = z
  .object({
    name: z.string().trim().min(1).max(80),
    availableDates: z.array(DateKeyEnum).min(1).max(3),
    timeSlots: z.array(TimeKeyEnum).max(3).optional().default([]),
    sf6MatchWish: Sf6KeyEnum,
    memo: z.string().trim().max(2000).optional().default(""),
    submissionId: z.string().uuid().optional(),
  })
  .superRefine((val, ctx) => {
    const uniqueDates = Array.from(new Set(val.availableDates));
    const isAbsent = uniqueDates.includes("absent");
    if (isAbsent && uniqueDates.length > 1) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["availableDates"],
        message: "参加可能日と「どちらも参加できない」は同時に選択できません。",
      });
    }
    if (!isAbsent && val.timeSlots.length === 0) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["timeSlots"],
        message: "希望の時間帯を1つ以上選択してください。",
      });
    }
  });

const limiter = createRateLimiter(10, 5 * 60 * 1000);

export async function POST(req: Request) {
  const ip = clientIp(req);

  if (limiter.isLimited(ip)) {
    return NextResponse.json({ ok: false, error: "rate_limited" }, { status: 429 });
  }

  let json: unknown;
  try {
    json = await req.json();
  } catch {
    return NextResponse.json({ ok: false, error: "invalid_json" }, { status: 400 });
  }

  const parsed = PracticeJan2027Schema.safeParse(json);
  if (!parsed.success) {
    return NextResponse.json(
      { ok: false, error: "validation_failed", issues: parsed.error.flatten() },
      { status: 400 },
    );
  }

  limiter.record(ip);

  const payload = parsed.data;
  const uniqueDates = Array.from(new Set(payload.availableDates));
  const isAbsent = uniqueDates.includes("absent");
  const uniqueTimes = isAbsent ? [] : Array.from(new Set(payload.timeSlots));

  const dateLabels = uniqueDates.map((k) => DATE_LABEL_BY_KEY[k]);
  const timeLabels = uniqueTimes.map((k) => TIME_LABEL_BY_KEY[k]);
  const sf6Label = SF6_LABEL_BY_KEY[payload.sf6MatchWish];

  try {
    const res = await fetch(
      `${AWA_SUPABASE_URL}/rest/v1/awa_practice_jan_2027_survey`,
      {
        method: "POST",
        headers: awaSupabaseHeaders({ Prefer: "return=minimal" }),
        body: JSON.stringify({
          submission_id: payload.submissionId ?? null,
          name: payload.name,
          available_dates: dateLabels,
          time_slots: timeLabels,
          sf6_match_wish: sf6Label,
          memo: payload.memo || "",
          source: "self",
        }),
      },
    );
    // 409 = submission_id の一意制約違反（再送による重複）。二重送信として許容する。
    if (!res.ok && res.status !== 409) {
      console.error("practice_jan_2027_supabase_error", res.status, await res.text());
      return NextResponse.json({ ok: false, error: "save_failed" }, { status: 502 });
    }
  } catch (e) {
    console.error("practice_jan_2027_supabase_exception", e);
    return NextResponse.json({ ok: false, error: "save_exception" }, { status: 502 });
  }

  return NextResponse.json({ ok: true });
}
