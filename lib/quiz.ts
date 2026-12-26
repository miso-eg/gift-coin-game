import type { QuizGift, QuizPlatform } from "../types/platform";

export const difficulties = [
  {
    id: "easy",
    label: "かんたん",
    count: 5,
    mode: "multiple",
    showName: true,
    timeLimit: false,
  },
  {
    id: "normal",
    label: "ふつう",
    count: 10,
    mode: "multiple",
    showName: true,
    timeLimit: true,
  },
  {
    id: "hard",
    label: "むずかしい",
    count: 20,
    mode: "input",
    showName: false,
    timeLimit: true,
  },
  {
    id: "oni",
    label: "おに",
    count: 20,
    mode: "input",
    showName: false,
    timeLimit: true,
  },
] as const;

export type Difficulty = (typeof difficulties)[number]["id"];
export type QuizSettings = {
  platform: string;
  difficulty: Difficulty;
  count: number;
  showName: boolean;
  mode: "multiple" | "input";
  allowTolerance: boolean;
  timeLimit: boolean;
  stopOnWrong: boolean;
};

export function getDifficulty(id: string | null | undefined) {
  return (
    difficulties.find((difficulty) => difficulty.id === id) ?? difficulties[0]
  );
}

export function readSettings(
  params: URLSearchParams,
  platform: QuizPlatform,
): QuizSettings {
  const difficulty = getDifficulty(params.get("difficulty"));
  return {
    platform: platform.id,
    difficulty: difficulty.id,
    count: difficulty.count,
    mode: difficulty.mode,
    showName: difficulty.showName,
    timeLimit: difficulty.timeLimit,
    allowTolerance: difficulty.mode === "input",
    stopOnWrong: difficulty.id === "oni",
  };
}

export function settingsQuery(settings: QuizSettings): string {
  return new URLSearchParams({
    platform: settings.platform,
    difficulty: settings.difficulty,
  }).toString();
}

export function shuffle<T>(items: readonly T[]): T[] {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

export function createQuestions(
  platform: QuizPlatform,
  settings: QuizSettings,
) {
  const pool = shuffle(platform.gifts);
  return pool.slice(0, settings.count).map((gift) => ({
    gift,
    choices: shuffle([
      ...shuffle([
        ...new Set(
          platform.gifts
            .map((item) => item.value)
            .filter((value) => value !== gift.value),
        ),
      ]).slice(0, 3),
      gift.value,
    ]),
  }));
}

export function isCorrectAnswer(
  answer: number,
  gift: QuizGift,
  tolerance: number,
): boolean {
  return (
    Number.isFinite(answer) &&
    Math.abs(answer - gift.value) <= gift.value * tolerance
  );
}

// Show different price tiers without changing the quiz dataset or its order.
export function selectPreviewGifts(gifts: readonly QuizGift[]): QuizGift[] {
  const byValue = new Map<number, QuizGift>();
  for (const gift of gifts) {
    if (
      Number.isFinite(gift.value) &&
      gift.value > 0 &&
      !byValue.has(gift.value)
    ) {
      byValue.set(gift.value, gift);
    }
  }
  const sorted = [...byValue.values()].sort((a, b) => a.value - b.value);
  if (sorted.length <= 3) return sorted;
  return [
    sorted[0],
    sorted[Math.floor((sorted.length - 1) / 2)],
    sorted[sorted.length - 1],
  ];
}

export function assetUrl(url: string): string {
  return url.startsWith("/")
    ? `${process.env.NEXT_PUBLIC_BASE_PATH ?? ""}${url}`
    : url;
}

export type QuizAnswer = {
  giftId: QuizGift["id"];
  value: number | null;
  timedOut: boolean;
};

export type QuestionResult = {
  gift: QuizGift;
  answer: number | null;
  timedOut: boolean;
  correct: boolean;
};

// Keep the result in the URL so reload/back also work on static hosting.
export function encodeAnswers(answers: readonly QuizAnswer[]): string {
  return JSON.stringify(
    answers.map(({ giftId, value, timedOut }) => [giftId, value, timedOut]),
  );
}

export function readQuestionResults(
  raw: string | null,
  platform: QuizPlatform,
  settings: QuizSettings,
): QuestionResult[] | null {
  if (!raw || raw.length > 20000) return null;
  try {
    const records: unknown = JSON.parse(raw);
    if (
      !Array.isArray(records) ||
      records.length < 1 ||
      records.length > Math.min(settings.count, platform.gifts.length) ||
      (!settings.stopOnWrong &&
        records.length !== Math.min(settings.count, platform.gifts.length))
    )
      return null;
    const gifts = new Map(
      platform.gifts.map((gift) => [String(gift.id), gift]),
    );
    const seen = new Set<string>();
    const results: QuestionResult[] = [];
    const tolerance =
      settings.mode === "input" && settings.allowTolerance
        ? platform.rules.toleranceRate
        : 0;
    for (const record of records) {
      if (!Array.isArray(record) || record.length !== 3) return null;
      const [id, value, timedOut] = record;
      if (
        (typeof id !== "string" && typeof id !== "number") ||
        typeof timedOut !== "boolean"
      )
        return null;
      const gift = gifts.get(String(id));
      if (!gift || seen.has(String(id))) return null;
      if (
        timedOut
          ? !settings.timeLimit || value !== null
          : typeof value !== "number" || !Number.isFinite(value) || value < 0
      )
        return null;
      seen.add(String(id));
      results.push({
        gift,
        answer: value,
        timedOut,
        correct: !timedOut && isCorrectAnswer(value as number, gift, tolerance),
      });
    }
    if (settings.stopOnWrong) {
      if (results.slice(0, -1).some((result) => !result.correct)) return null;
      if (
        results.length < Math.min(settings.count, platform.gifts.length) &&
        results.at(-1)?.correct
      )
        return null;
    }
    return results;
  } catch {
    return null;
  }
}
