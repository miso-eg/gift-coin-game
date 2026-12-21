import Image from "next/image";
import type { QuizSettings } from "@/lib/quiz";
import { getDifficulty, assetUrl } from "@/lib/quiz";
import type { QuizGift, QuizPlatform } from "@/types/platform";

export function Arrow() {
  return (
    <svg
      width="20"
      height="20"
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
    >
      <path
        d="M4 12h15m-6-6 6 6-6 6"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function GiftImage({
  gift,
  hiddenName = false,
  size = 160,
}: {
  gift: QuizGift;
  hiddenName?: boolean;
  size?: number;
}) {
  return (
    <Image
      src={assetUrl(gift.imageUrl)}
      alt={hiddenName ? "出題中のギフト" : gift.name}
      width={size}
      height={size}
      unoptimized
      className="gift-image"
    />
  );
}

export function SettingsSummary({
  settings,
  platform,
}: {
  settings: QuizSettings;
  platform: QuizPlatform;
}) {
  return (
    <dl className="settings-summary">
      <div>
        <dt>ギフト設定</dt>
        <dd>{platform.name}</dd>
      </div>
      <div>
        <dt>難易度</dt>
        <dd>{getDifficulty(settings.difficulty).label}</dd>
      </div>
      <div>
        <dt>問題数</dt>
        <dd>{settings.count}問</dd>
      </div>
      <div>
        <dt>回答形式</dt>
        <dd>{settings.mode === "input" ? "自由入力" : "4択"}</dd>
      </div>
      <div>
        <dt>ギフト名</dt>
        <dd>{settings.showName ? "表示する" : "回答後に表示"}</dd>
      </div>
      <div>
        <dt>誤差許容</dt>
        <dd>
          {settings.mode === "input"
            ? settings.allowTolerance
              ? `±${platform.rules.toleranceRate * 100}%`
              : "なし"
            : "使用しない"}
        </dd>
      </div>
      <div>
        <dt>制限時間</dt>
        <dd>
          {settings.timeLimit
            ? `1問 ${platform.rules.timeLimitSeconds}秒`
            : "なし"}
        </dd>
      </div>
    </dl>
  );
}

export function LoadingQuiz() {
  return (
    <main className="page-shell loading-page">
      <span className="loading-dot" />
      <p role="status">ギフトを準備しています…</p>
    </main>
  );
}
