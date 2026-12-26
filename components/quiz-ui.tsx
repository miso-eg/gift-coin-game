import Image from "next/image";
import { assetUrl } from "@/lib/quiz";
import type { QuizGift } from "@/types/platform";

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

export function LoadingQuiz() {
  return (
    <main className="page-shell loading-page">
      <span className="loading-dot" />
      <p role="status">ギフトを準備しています…</p>
    </main>
  );
}
