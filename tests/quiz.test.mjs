import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";
import ts from "typescript";

function loadTypeScript(relativePath) {
  const compiled = ts.transpileModule(
    fs.readFileSync(new URL(relativePath, import.meta.url), "utf8"),
    {
      compilerOptions: {
        module: ts.ModuleKind.CommonJS,
        target: ts.ScriptTarget.ES2020,
      },
    },
  ).outputText;
  const exports = {};
  vm.runInNewContext(compiled, {
    exports,
    URLSearchParams,
    process,
    Math,
    Number,
    Set,
    Object,
  });
  return exports;
}
const rules = loadTypeScript("../lib/quiz.ts");
const plamuGifts = loadTypeScript("../data/plamu-gifts.ts").plamuGifts;
const tiktokGifts = loadTypeScript("../data/gifts.ts").gifts.map(
  ({ coin, ...gift }) => ({ ...gift, value: coin }),
);
const platforms = [
  {
    id: "tiktok",
    unit: "コイン",
    gifts: tiktokGifts,
    rules: { timeLimitSeconds: 30, toleranceRate: 0.1 },
  },
  {
    id: "plamu",
    unit: "コイン",
    gifts: plamuGifts,
    rules: { timeLimitSeconds: 30, toleranceRate: 0.1 },
  },
];
const expected = [
  ["easy", 5, "multiple", true, false, "かんたん"],
  ["normal", 10, "multiple", true, true, "ふつう"],
  ["hard", 20, "input", false, true, "むずかしい"],
  ["oni", 20, "input", false, true, "おに"],
];
for (const [difficulty, count, mode, showName, timeLimit, label] of expected) {
  test(`${label}: exact preset, unique deck and result/replay settings on both platforms`, () => {
    for (const platform of platforms) {
      const settings = rules.readSettings(
        new URLSearchParams({ difficulty }),
        platform,
      );
      assert.equal(settings.difficulty, difficulty);
      assert.equal(settings.count, count);
      assert.equal(settings.mode, mode);
      assert.equal(settings.showName, showName);
      assert.equal(settings.timeLimit, timeLimit);
      assert.equal(settings.stopOnWrong, difficulty === "oni");
      assert.equal(rules.getDifficulty(difficulty).label, label);
      const deck = rules.createQuestions(platform, settings);
      assert.equal(deck.length, count);
      assert.equal(new Set(deck.map((q) => q.gift.id)).size, count);
      for (const question of deck) {
        assert.equal(question.choices.length, 4);
        assert.equal(new Set(question.choices).size, 4);
        assert.ok(question.choices.includes(question.gift.value));
        if (platform.id === "plamu")
          assert.ok(question.choices.every((value) => value > 0));
      }
      const replay = rules.readSettings(
        new URLSearchParams(rules.settingsQuery(settings)),
        platform,
      );
      assert.equal(JSON.stringify(replay), JSON.stringify(settings));
    }
  });
}
test("difficulty controls all options even if old URL parameters conflict", () => {
  const settings = rules.readSettings(
    new URLSearchParams(
      "difficulty=hard&count=5&mode=input&showName=true&timeLimit=false&playMode=streak",
    ),
    platforms[0],
  );
  assert.equal(settings.count, 20);
  assert.equal(settings.mode, "input");
  assert.equal(settings.showName, false);
  assert.equal(settings.timeLimit, true);
  assert.equal(
    rules.settingsQuery(settings),
    "platform=tiktok&difficulty=hard",
  );
});
test("missing, invalid and removed mode URLs safely default to easy", () => {
  for (const query of [
    "",
    "difficulty=invalid",
    "count=Infinity",
    "playMode=streak&count=999",
  ]) {
    const settings = rules.readSettings(
      new URLSearchParams(query),
      platforms[0],
    );
    assert.equal(settings.difficulty, "easy");
    assert.equal(settings.count, 5);
    assert.equal(settings.timeLimit, false);
  }
});
test("oni retains tolerance, with inclusive boundaries and finite answers only", () => {
  const settings = rules.readSettings(
    new URLSearchParams("difficulty=oni"),
    platforms[0],
  );
  assert.equal(settings.allowTolerance, true);
  const gift = { value: 100 };
  assert(rules.isCorrectAnswer(90, gift, 0.1));
  assert(rules.isCorrectAnswer(110, gift, 0.1));
  assert(!rules.isCorrectAnswer(111, gift, 0.1));
  assert(!rules.isCorrectAnswer(99, gift, 0));
  assert(rules.isCorrectAnswer(100, gift, 0));
  assert(!rules.isCorrectAnswer(Infinity, gift, 0.1));
  assert(!rules.isCorrectAnswer(NaN, gift, 0.1));
});
test("Plamu catalog excludes free gifts and price-prefixed names; all local images exist", () => {
  assert.ok(plamuGifts.length >= 20);
  assert.equal(new Set(plamuGifts.map((g) => g.id)).size, plamuGifts.length);
  for (const gift of plamuGifts) {
    assert.ok(Number.isFinite(gift.value) && gift.value > 0);
    assert.ok(gift.name.length > 0);
    assert.equal(/^\d+_/.test(gift.name), false);
    const image = fs.readFileSync(
      new URL("../public" + gift.imageUrl, import.meta.url),
    );
    assert.equal(image.subarray(0, 8).toString("hex"), "89504e470d0a1a0a");
  }
});
test("shuffle never mutates the original gift data", () => {
  const items = [1, 2, 3, 4];
  const result = rules.shuffle(items);
  assert.deepEqual(items, [1, 2, 3, 4]);
  assert.equal(new Set(result).size, 4);
});
test("asset URLs support the Pages base path and preserve external URLs", () => {
  assert.equal(
    rules.assetUrl("/images/a.png"),
    `${process.env.NEXT_PUBLIC_BASE_PATH ?? ""}/images/a.png`,
  );
  assert.equal(
    rules.assetUrl("https://example.com/a.png"),
    "https://example.com/a.png",
  );
});

test("answer review preserves every gift and answer across URL round trips on both platforms", () => {
  for (const platform of platforms) {
    for (const [difficulty] of expected) {
      const settings = rules.readSettings(
        new URLSearchParams({ difficulty }),
        platform,
      );
      const gifts = platform.gifts.slice(0, settings.count);
      const answers = gifts.map((gift) => ({
        giftId: gift.id,
        value: gift.value,
        timedOut: false,
      }));
      const params = new URLSearchParams(rules.settingsQuery(settings));
      params.set("answers", rules.encodeAnswers(answers));
      const restoredParams = new URLSearchParams(params.toString());
      const results = rules.readQuestionResults(
        restoredParams.get("answers"),
        platform,
        settings,
      );
      assert.equal(results.length, settings.count);
      assert.equal(
        results.filter((result) => result.correct).length,
        settings.count,
      );
      for (let i = 0; i < results.length; i++) {
        assert.equal(results[i].gift.id, gifts[i].id);
        assert.equal(results[i].answer, gifts[i].value);
        assert.equal(results[i].timedOut, false);
      }
    }
  }
});
test("review distinguishes wrong answers, timeouts and tolerance-correct free input", () => {
  for (const platform of platforms) {
    const settings = rules.readSettings(
      new URLSearchParams("difficulty=hard"),
      platform,
    );
    const answers = platform.gifts
      .slice(0, 20)
      .map((gift) => ({ giftId: gift.id, value: gift.value, timedOut: false }));
    answers[0].value = 0;
    answers[1].value = null;
    answers[1].timedOut = true;
    answers[2].value = platform.gifts[2].value * 0.95;
    const results = rules.readQuestionResults(
      rules.encodeAnswers(answers),
      platform,
      settings,
    );
    assert.equal(results[0].correct, false);
    assert.equal(results[0].timedOut, false);
    assert.equal(results[0].answer, 0);
    assert.equal(results[1].correct, false);
    assert.equal(results[1].timedOut, true);
    assert.equal(results[1].answer, null);
    assert.equal(results[2].correct, true);
    assert.notEqual(results[2].answer, results[2].gift.value);
    assert.equal(results.filter((result) => result.correct).length, 18);
  }
});
test("invalid or incomplete answer history is rejected without inventing missing questions", () => {
  const platform = platforms[0];
  const settings = rules.readSettings(
    new URLSearchParams("difficulty=easy"),
    platform,
  );
  const answers = platform.gifts
    .slice(0, 5)
    .map((gift) => ({ giftId: gift.id, value: gift.value, timedOut: false }));
  for (const raw of [
    null,
    "invalid",
    "{}",
    "[]",
    rules.encodeAnswers(answers.slice(0, 4)),
    "x".repeat(20001),
  ]) {
    assert.equal(rules.readQuestionResults(raw, platform, settings), null);
  }
  for (const invalid of [
    { ...answers[0], giftId: "unknown-gift" },
    { ...answers[0], giftId: answers[1].giftId },
    { ...answers[0], value: -1 },
    { ...answers[0], value: null },
    { ...answers[0], value: null, timedOut: true },
  ]) {
    const changed = [invalid, ...answers.slice(1)];
    assert.equal(
      rules.readQuestionResults(
        rules.encodeAnswers(changed),
        platform,
        settings,
      ),
      null,
    );
  }
});
test("review rejects answers belonging to another gift platform", () => {
  const settings = rules.readSettings(
    new URLSearchParams("difficulty=easy"),
    platforms[1],
  );
  const answers = platforms[0].gifts
    .slice(0, 5)
    .map((gift) => ({ giftId: gift.id, value: gift.value, timedOut: false }));
  assert.equal(
    rules.readQuestionResults(
      rules.encodeAnswers(answers),
      platforms[1],
      settings,
    ),
    null,
  );
});

test("oni accepts only a completed clear or history ending at the first failure", () => {
  for (const platform of platforms) {
    const oni = rules.readSettings(
      new URLSearchParams("difficulty=oni"),
      platform,
    );
    const hard = rules.readSettings(
      new URLSearchParams("difficulty=hard"),
      platform,
    );
    const answers = platform.gifts
      .slice(0, 20)
      .map((gift) => ({ giftId: gift.id, value: gift.value, timedOut: false }));
    for (const length of [1, 3, 20]) {
      for (const timedOut of [false, true]) {
        const stopped = answers.slice(0, length);
        stopped[length - 1] = {
          ...stopped[length - 1],
          value: timedOut ? null : 0,
          timedOut,
        };
        const results = rules.readQuestionResults(
          rules.encodeAnswers(stopped),
          platform,
          oni,
        );
        assert.equal(results.length, length);
        assert.equal(
          results.filter((result) => result.correct).length,
          length - 1,
        );
        assert.equal(results.at(-1).timedOut, timedOut);
        if (length < 20)
          assert.equal(
            rules.readQuestionResults(
              rules.encodeAnswers(stopped),
              platform,
              hard,
            ),
            null,
          );
      }
    }
    assert.equal(
      rules.readQuestionResults(
        rules.encodeAnswers(answers.slice(0, 3)),
        platform,
        oni,
      ),
      null,
    );
    const continued = [...answers];
    continued[0] = { ...continued[0], value: 0 };
    assert.equal(
      rules.readQuestionResults(rules.encodeAnswers(continued), platform, oni),
      null,
    );
    assert.equal(
      rules.readQuestionResults(rules.encodeAnswers(answers), platform, oni)
        .length,
      20,
    );
  }
});
