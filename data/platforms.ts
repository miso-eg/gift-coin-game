import { gifts } from "./gifts";
import { plamuGifts } from "./plamu-gifts";
import type { QuizPlatform } from "../types/platform";

// Add a platform here with its own gifts, unit, and rules.
// Only platforms with a complete dataset should be listed.
export const platforms: QuizPlatform[] = [
  {
    id: "tiktok",
    name: "TikTok LIVE",
    iconUrl: "/images/platforms/tiktok.png",
    description: "いつものギフトを、もっと知ろう。",
    unit: "コイン",
    gifts: gifts.map(({ coin, ...gift }) => ({ ...gift, value: coin })),
    rules: {
      timeLimitSeconds: 30,
      toleranceRate: 0.1,
    },
  },
  {
    id: "plamu",
    name: "Palmu",
    iconUrl: "/images/platforms/palmu.png",
    description: "",
    unit: "コイン",
    gifts: plamuGifts.filter((gift) => gift.value > 0),
    rules: {
      timeLimitSeconds: 30,
      toleranceRate: 0.1,
    },
  },
];

export function getPlatform(id: string | null | undefined): QuizPlatform {
  return platforms.find((platform) => platform.id === id) ?? platforms[0];
}
