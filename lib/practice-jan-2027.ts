// 2027年1月 練習会アンケートの共通定数（フォーム・API・集計画面で共通利用）

export const JAN_2027_DATE_OPTIONS = [
  { key: "jan03", label: "1月3日（日）" },
  { key: "jan10", label: "1月10日（日）" },
  { key: "absent", label: "どちらも参加できない" },
] as const;

export type Jan2027DateKey = (typeof JAN_2027_DATE_OPTIONS)[number]["key"];

export const JAN_2027_TIME_OPTIONS = [
  { key: "full", label: "10:00〜18:00（一日通し）" },
  { key: "morning", label: "10:00〜14:00（午前）" },
  { key: "afternoon", label: "14:00〜18:00（午後）" },
] as const;

export type Jan2027TimeKey = (typeof JAN_2027_TIME_OPTIONS)[number]["key"];

export const JAN_2027_SF6_OPTIONS = [
  { key: "join", label: "参加したい！" },
  { key: "if_fits", label: "日程が合えば参加したい" },
  { key: "watch", label: "観戦・応援で参加したい" },
  { key: "pass", label: "今回は見送り" },
] as const;

export type Jan2027Sf6Key = (typeof JAN_2027_SF6_OPTIONS)[number]["key"];

export const DATE_LABEL_BY_KEY: Record<Jan2027DateKey, string> = {
  jan03: "1月3日（日）",
  jan10: "1月10日（日）",
  absent: "どちらも参加できない",
};

export const TIME_LABEL_BY_KEY: Record<Jan2027TimeKey, string> = {
  full: "10:00〜18:00（一日通し）",
  morning: "10:00〜14:00（午前）",
  afternoon: "14:00〜18:00（午後）",
};

export const SF6_LABEL_BY_KEY: Record<Jan2027Sf6Key, string> = {
  join: "参加したい！",
  if_fits: "日程が合えば参加したい",
  watch: "観戦・応援で参加したい",
  pass: "今回は見送り",
};

export const DATE_LABELS = JAN_2027_DATE_OPTIONS.map((o) => o.label);
export const TIME_LABELS = JAN_2027_TIME_OPTIONS.map((o) => o.label);
export const SF6_LABELS = JAN_2027_SF6_OPTIONS.map((o) => o.label);
export const ABSENT_DATE_LABEL = DATE_LABEL_BY_KEY.absent;
