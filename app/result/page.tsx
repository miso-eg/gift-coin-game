"use client";

import Link from "next/link";
import { Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { getPlatform } from "@/data/platforms";
import { readQuestionResults, readSettings, settingsQuery } from "@/lib/quiz";
import { GiftImage, LoadingQuiz } from "@/components/quiz-ui";

function ResultContent() {
  const params = useSearchParams();
  const platform = getPlatform(params.get("platform"));
  const settings = readSettings(
    new URLSearchParams(params.toString()),
    platform,
  );
  const results = readQuestionResults(
    params.get("answers"),
    platform,
    settings,
  );
  const number = (key: string) => {
    const value = Number(params.get(key) ?? 0);
    return Number.isFinite(value) ? Math.max(0, Math.floor(value)) : 0;
  };
  const total =
    results?.length ??
    Math.min(number("total"), settings.count, platform.gifts.length);
  const correct = results
    ? results.filter((result) => result.correct).length
    : Math.min(number("correct"), total);
  const score = total > 0 ? Math.round((correct / total) * 100) : 0;
  const grade = score >= 80 ? "A" : score >= 50 ? "B" : "C";

  return (
    <main className="page-shell result-page result-review-page">
      <div className="play-topbar">
        <Link href="/" className="back-link">
          ← トップへ戻る
        </Link>
        <span className="platform-badge">{platform.name}</span>
      </div>
      <section className="result-overview" aria-labelledby="result-title">
        <div className="result-score-heading">
          <h1 id="result-title">結果</h1>
          <span className="result-grade">
            評価 <strong>{grade}</strong>
          </span>
        </div>
        <div className="result-stats">
          {[
            ["スコア", `${score}`, "pt"],
            ["正解数", `${correct} / ${total}`, "問"],
            ["正答率", `${score}`, "%"],
          ].map(([label, value, unit]) => (
            <div key={label}>
              <p>{label}</p>
              <strong>
                {value}
                <small>{unit}</small>
              </strong>
            </div>
          ))}
        </div>
      </section>
      {settings.stopOnWrong && results?.some((result) => !result.correct) && (
        <p role="status">
          {results.at(-1)?.timedOut
            ? "時間切れのため終了しました。"
            : "不正解のため終了しました。"}
          （{results.length} / {settings.count}問）
        </p>
      )}
      <section
        className="question-review"
        aria-labelledby="question-review-title"
      >
        <h2 id="question-review-title">出題と回答</h2>
        {results ? (
          <ol className="question-results">
            {results.map((result, index) => (
              <li className="question-result" key={result.gift.id}>
                <span className="review-number">
                  {String(index + 1).padStart(2, "0")}
                </span>
                <div className="review-gift">
                  <GiftImage gift={result.gift} size={56} />
                  <strong>{result.gift.name}</strong>
                </div>
                <dl className="review-values">
                  <div>
                    <dt>あなたの回答</dt>
                    <dd>
                      {result.timedOut ? (
                        "時間切れ"
                      ) : (
                        <>
                          {result.answer?.toLocaleString()}{" "}
                          <small>{platform.unit}</small>
                        </>
                      )}
                      {result.correct &&
                        result.answer !== result.gift.value && (
                          <span className="tolerance-note">誤差許容内</span>
                        )}
                    </dd>
                  </div>
                  <div>
                    <dt>正解のコイン数</dt>
                    <dd>
                      {result.gift.value.toLocaleString()}{" "}
                      <small>{platform.unit}</small>
                    </dd>
                  </div>
                </dl>
                <span
                  className={`review-status ${result.timedOut ? "timeout" : result.correct ? "correct" : "wrong"}`}
                >
                  {result.timedOut
                    ? "時間切れ"
                    : result.correct
                      ? "正解"
                      : "不正解"}
                </span>
              </li>
            ))}
          </ol>
        ) : (
          <p className="review-unavailable">
            この結果には回答履歴がありません。新しくゲームを始めると、出題と回答を確認できます。
          </p>
        )}
      </section>
      <div className="result-review-actions">
        <Link
          className="button button-dark"
          href={`/game?${settingsQuery(settings)}`}
        >
          同じ難易度でもう一度
        </Link>
        <Link className="button button-outline" href="/">
          ギフト・難易度を変更
        </Link>
      </div>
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
