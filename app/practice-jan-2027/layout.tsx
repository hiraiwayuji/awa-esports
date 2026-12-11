import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "2027年1月 練習会アンケート — AWAKEN GLOW",
  description:
    "2027年1月（1/3・1/10）の練習会日程・時間帯・スト6対抗戦の希望アンケートです。",
  robots: { index: false, follow: false },
};

export default function PracticeJan2027Layout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
