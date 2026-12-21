export type QuizGift = {
  id: number | string;
  name: string;
  value: number;
  imageUrl: string;
};

export type QuizPlatform = {
  id: string;
  name: string;
  iconUrl: string;
  description: string;
  unit: string;
  gifts: QuizGift[];
  rules: {
    timeLimitSeconds: number;
    toleranceRate: number;
  };
};
