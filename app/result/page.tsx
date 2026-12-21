"use client";

import Link from "next/link";
import { Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { getPlatform } from "@/data/platforms";
import { readSettings, settingsQuery } from "@/lib/quiz";
import { Arrow, LoadingQuiz, SettingsSummary } from "@/components/quiz-ui";

function ResultContent() {
  const params = useSearchParams();
  const platform = getPlatform(params.get("platform"));
  const settings = readSettings(
    new URLSearchParams(params.toString()),
    platform,
  );
  const number = (key: string) => {
    const value = Number(params.get(key) ?? 0);
    return Number.isFinite(value) ? Math.max(0, Math.floor(value)) : 0;
  };
  const total = Math.min(number("total"), platform.gifts.length);
  const correct = Math.min(number("correct"), total);
  const score = total > 0 ? Math.round((correct / total) * 100) : 0;
  const grade = score >= 80 ? "A" : score >= 50 ? "B" : "C";
  return (
    <main className="page-shell result-page">
      <div className="play-topbar">
        <Link href="/" className="back-link">
          ← トップへ戻る
        </Link>
        <span className="platform-badge">{platform.id === "tiktok" ? "♪ " : ""}{platform.name}</span>
      </div>
      <section className="result-card">
        <div className="result-hero">
          <div className="result-emblem">
            <span>評価</span>
            <strong>{grade}</strong>
            <i aria-hidden="true">✳</i>
          </div>
          <h1>結果</h1>
          <div className="result-stats">
            {[["スコア", `${score}`, "pt"], ["正解数", `${correct} / ${total}`, "問"], ["正答率", `${score}`, "%"]].map(([label, value, unit]) => (
              <div key={label}>
                <p>{label}</p>
                <strong>
                  {value}
                  <small>{unit}</small>
                </strong>
              </div>
            ))}
          </div>
        </div>
        <div className="result-details">
          <h2>今回の設定</h2>
          <SettingsSummary platform={platform} settings={settings} />
          <Link
            className="button button-dark"
            href={`/game?${settingsQuery(settings)}`}
          >
            同じ設定でもう一度 <Arrow />
          </Link>
          <Link className="button button-outline" href="/">
            設定を変えて遊ぶ <span>↗</span>
          </Link>
        </div>
      </section>
    </main>
  );
}
export default function ResultPage() {
  return (
    <Suspense fallback={<LoadingQuiz />}>
      <ResultContent />
    </Suspense>
  );
}
