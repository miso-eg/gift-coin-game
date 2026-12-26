"use client";

import Link from "next/link";
import { Suspense, useEffect, useState, useSyncExternalStore } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { getPlatform } from "@/data/platforms";
import {
  createQuestions,
  encodeAnswers,
  isCorrectAnswer,
  readSettings,
  settingsQuery,
} from "@/lib/quiz";
import type { QuizAnswer, QuizSettings } from "@/lib/quiz";
import type { QuizPlatform } from "@/types/platform";
import { Arrow, GiftImage, LoadingQuiz } from "@/components/quiz-ui";

const subscribe = () => () => {};
const clientSnapshot = () => true;
const serverSnapshot = () => false;
type Outcome = { correct: boolean; value: number | null; timedOut: boolean };

function resultUrl(
  settings: QuizSettings,
  answers: QuizAnswer[],
  correct: number,
) {
  const params = new URLSearchParams(settingsQuery(settings));
  params.set("correct", String(correct));
  params.set("total", String(answers.length));
  params.set("answers", encodeAnswers(answers));
  return `/result?${params.toString()}`;
}

function GameSession({
  settings,
  platform,
}: {
  settings: QuizSettings;
  platform: QuizPlatform;
}) {
  const router = useRouter();
  const [questions] = useState(() => createQuestions(platform, settings));
  const [index, setIndex] = useState(0);
  const [answers, setAnswers] = useState<QuizAnswer[]>([]);
  const [correct, setCorrect] = useState(0);
  const [input, setInput] = useState("");
  const [error, setError] = useState("");
  const [outcome, setOutcome] = useState<Outcome | null>(null);
  const [deadline, setDeadline] = useState(
    () => Date.now() + platform.rules.timeLimitSeconds * 1000,
  );
  const [timeLeft, setTimeLeft] = useState(platform.rules.timeLimitSeconds);
  const question = questions[index];
  const tolerance =
    settings.allowTolerance && settings.mode === "input"
      ? platform.rules.toleranceRate
      : 0;
  const finished = index === questions.length - 1;

  useEffect(() => {
    if (!settings.timeLimit || outcome || !question) return;
    const timer = window.setInterval(() => {
      const seconds = Math.max(0, Math.ceil((deadline - Date.now()) / 1000));
      setTimeLeft(seconds);
      if (seconds === 0)
        setOutcome(
          (previous) =>
            previous ?? { correct: false, value: null, timedOut: true },
        );
    }, 150);
    return () => window.clearInterval(timer);
  }, [deadline, settings.timeLimit, outcome, question]);

  useEffect(() => {
    if (!settings.stopOnWrong || !outcome || outcome.correct || !question)
      return;
    router.push(
      resultUrl(
        settings,
        [
          ...answers,
          {
            giftId: question.gift.id,
            value: outcome.value,
            timedOut: outcome.timedOut,
          },
        ],
        correct,
      ),
    );
  }, [settings, outcome, question, router, answers, correct]);

  function answer(value: number) {
    if (outcome) return;
    // Event handler only: reject answers submitted after the deadline between timer ticks.
    // eslint-disable-next-line react-hooks/purity
    if (settings.timeLimit && Date.now() >= deadline) {
      setTimeLeft(0);
      setOutcome({ correct: false, value: null, timedOut: true });
      return;
    }
    const right = isCorrectAnswer(value, question.gift, tolerance);
    setOutcome({ correct: right, value, timedOut: false });
    if (right) setCorrect((previous) => previous + 1);
    setError("");
  }

  function next() {
    if (!outcome) return;
    const completed = [
      ...answers,
      {
        giftId: question.gift.id,
        value: outcome.value,
        timedOut: outcome.timedOut,
      },
    ];
    if (finished) {
      router.push(resultUrl(settings, completed, correct));
      return;
    }
    setAnswers(completed);
    setIndex(index + 1);
    setInput("");
    setError("");
    setOutcome(null);
    setTimeLeft(platform.rules.timeLimitSeconds);
    setDeadline(Date.now() + platform.rules.timeLimitSeconds * 1000);
  }

  if (!question)
    return (
      <main className="page-shell loading-page">
        <h1>ギフトの準備中です</h1>
        <p>この媒体にはまだ出題できるギフトがありません。</p>
        <Link className="button button-dark" href="/">
          トップへ戻る
        </Link>
      </main>
    );

  return (
    <main className="page-shell play-page">
      <div className="play-topbar">
        <Link href="/" className="back-link">
          ← トップへ戻る
        </Link>
        <span className="platform-badge">
          {platform.id === "tiktok" ? "♪ " : ""}
          {platform.name}
        </span>
      </div>
      <div className="play-heading">
        <div>
          <h1>
            このギフト、<span>いくら？</span>
          </h1>
        </div>
        <div className="question-counter">
          <strong>{String(index + 1).padStart(2, "0")}</strong>
          <span>/ {String(questions.length).padStart(2, "0")}</span>
        </div>
      </div>

      <div
        className="progress-track"
        role="progressbar"
        aria-label="出題の進捗"
        aria-valuenow={index + 1}
        aria-valuemin={0}
        aria-valuemax={questions.length}
      >
        <span style={{ width: `${((index + 1) / questions.length) * 100}%` }} />
      </div>
      <div className="play-grid">
        <section className="gift-stage" aria-label="出題ギフト">
          <div className="stage-top">
            {settings.timeLimit && (
              <span
                className={`timer ${timeLeft <= 5 ? "urgent" : ""}`}
                role="timer"
                aria-label={`残り${timeLeft}秒`}
              >
                <span aria-hidden="true">◷</span> {timeLeft}
                <small>秒</small>
              </span>
            )}
          </div>
          <div className="gift-pedestal">
            <GiftImage
              gift={question.gift}
              hiddenName={!settings.showName && !outcome}
              size={200}
            />
          </div>
          <p className="gift-stage-caption">
            {settings.showName || outcome
              ? question.gift.name
              : "ギフト名は非表示"}
          </p>
          <span className="stage-unit">
            ??? <small>{platform.unit}</small>
          </span>
        </section>
        <section className="answer-panel" aria-labelledby="answer-title">
          <div className="answer-heading">
            <h2 id="answer-title">
              {settings.mode === "multiple"
                ? "正解を選んでください。"
                : `${platform.unit}数を入力してください。`}
            </h2>
            {settings.mode === "input" && tolerance > 0 && (
              <p className="muted small">誤差±{tolerance * 100}%まで正解</p>
            )}
          </div>
          {settings.mode === "multiple" ? (
            <div className="answer-choices">
              {question.choices.map((value, choiceIndex) => {
                const isRight = value === question.gift.value;
                const selectedWrong = outcome?.value === value && !isRight;
                return (
                  <button
                    type="button"
                    key={value}
                    disabled={!!outcome}
                    onClick={() => answer(value)}
                    className={`answer-choice ${outcome ? (isRight ? "correct" : selectedWrong ? "wrong" : "unselected") : ""}`}
                  >
                    <span className="choice-letter">{"ABCD"[choiceIndex]}</span>
                    <span>
                      <strong>{value.toLocaleString()}</strong>
                      <small>{platform.unit}</small>
                    </span>
                    <span className="choice-status" aria-hidden="true">
                      {outcome && isRight ? "✓" : selectedWrong ? "×" : "↗"}
                    </span>
                  </button>
                );
              })}
            </div>
          ) : (
            <form
              className="answer-form"
              onSubmit={(event) => {
                event.preventDefault();
                if (
                  !input.trim() ||
                  !Number.isFinite(Number(input)) ||
                  Number(input) < 0
                ) {
                  setError("0以上の数字を入力してください。");
                  return;
                }
                answer(Number(input));
              }}
            >
              <label htmlFor="coin-answer">あなたの予想</label>
              <div className="input-with-unit">
                <input
                  id="coin-answer"
                  type="number"
                  min="0"
                  step="any"
                  inputMode="decimal"
                  autoComplete="off"
                  placeholder="例：100"
                  value={input}
                  onChange={(event) => setInput(event.target.value)}
                  disabled={!!outcome}
                  aria-describedby={error ? "answer-error" : undefined}
                />
                <span>{platform.unit}</span>
              </div>
              {error && (
                <p id="answer-error" className="input-error" role="alert">
                  {error}
                </p>
              )}
              {!outcome && (
                <button type="submit" className="button button-dark">
                  この答えで決定 <Arrow />
                </button>
              )}
            </form>
          )}
          {outcome && (
            <div
              className={`answer-feedback ${outcome.correct ? "correct" : "wrong"}`}
              role="status"
            >
              <span className="feedback-symbol">
                {outcome.correct ? "✓" : "×"}
              </span>
              <div>
                <strong>
                  {outcome.timedOut
                    ? "時間切れ"
                    : outcome.correct
                      ? "正解"
                      : "不正解"}
                </strong>
                <p>
                  正解は{" "}
                  <b>
                    {question.gift.value.toLocaleString()} {platform.unit}
                  </b>
                </p>
                {tolerance > 0 && (
                  <small>
                    許容範囲：
                    {Math.ceil(
                      question.gift.value * (1 - tolerance),
                    ).toLocaleString()}
                    〜
                    {Math.floor(
                      question.gift.value * (1 + tolerance),
                    ).toLocaleString()}{" "}
                    {platform.unit}
                  </small>
                )}
              </div>
            </div>
          )}
          <div className="answer-bottom">
            <span className="small muted">
              現在の正解数 <b>{correct}</b>
            </span>
            {outcome && !(settings.stopOnWrong && !outcome.correct) ? (
              <button
                type="button"
                className="button button-dark next-button"
                onClick={next}
              >
                {finished ? "結果を見る" : "次の問題へ"} <Arrow />
              </button>
            ) : null}
          </div>
        </section>
      </div>
    </main>
  );
}

function GamePageContent() {
  const params = useSearchParams();
  const platform = getPlatform(params.get("platform"));
  const settings = readSettings(
    new URLSearchParams(params.toString()),
    platform,
  );
  const mounted = useSyncExternalStore(
    subscribe,
    clientSnapshot,
    serverSnapshot,
  );
  if (!mounted) return <LoadingQuiz />;
  return (
    <GameSession
      key={settingsQuery(settings)}
      settings={settings}
      platform={platform}
    />
  );
}

export default function GamePage() {
  return (
    <Suspense fallback={<LoadingQuiz />}>
      <GamePageContent />
    </Suspense>
  );
}
