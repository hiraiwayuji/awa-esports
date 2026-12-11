import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "2027年1月 練習会アンケート集計（運営用） — AWAKEN GLOW",
  description: "2027年1月 練習会アンケートの運営向け集計画面です。",
  robots: { index: false, follow: false },
};

export default function PracticeJan2027ResultsLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
