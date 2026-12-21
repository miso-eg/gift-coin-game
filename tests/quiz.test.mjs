import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";
import ts from "typescript";

function loadTypeScript(relativePath) {
  const compiled = ts.transpileModule(fs.readFileSync(new URL(relativePath, import.meta.url), "utf8"), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 },
  }).outputText;
  const exports = {};
  vm.runInNewContext(compiled, { exports, URLSearchParams, process, Math, Number, Set, Object });
  return exports;
}
const rules = loadTypeScript("../lib/quiz.ts");
const plamuGifts = loadTypeScript("../data/plamu-gifts.ts").plamuGifts;
const tiktokGifts = loadTypeScript("../data/gifts.ts").gifts.map(({coin, ...gift}) => ({...gift, value: coin}));
const platforms = [
  { id: "tiktok", unit: "コイン", gifts: tiktokGifts, rules: {timeLimitSeconds:30,toleranceRate:0.1} },
  { id: "plamu", unit: "コイン", gifts: plamuGifts, rules: {timeLimitSeconds:30,toleranceRate:0.1} },
];
const expected = [
  ["easy", 5, "multiple", true, false, "かんたん"],
  ["normal", 10, "multiple", true, true, "ふつう"],
  ["hard", 20, "multiple", false, true, "むずかしい"],
  ["oni", 20, "input", false, true, "おに"],
];
for (const [difficulty, count, mode, showName, timeLimit, label] of expected) {
  test(`${label}: exact preset, unique deck and result/replay settings on both platforms`, () => {
    for (const platform of platforms) {
      const settings = rules.readSettings(new URLSearchParams({difficulty}),platform);
      assert.equal(settings.difficulty, difficulty);
      assert.equal(settings.count, count);
      assert.equal(settings.mode, mode);
      assert.equal(settings.showName, showName);
      assert.equal(settings.timeLimit, timeLimit);
      assert.equal(rules.getDifficulty(difficulty).label,label);
      const deck = rules.createQuestions(platform,settings);
      assert.equal(deck.length,count);
      assert.equal(new Set(deck.map(q=>q.gift.id)).size,count);
      for (const question of deck) {
        assert.equal(question.choices.length,4);
        assert.equal(new Set(question.choices).size,4);
        assert.ok(question.choices.includes(question.gift.value));
        if(platform.id==='plamu') assert.ok(question.choices.every(value=>value>0));
      }
      const replay = rules.readSettings(new URLSearchParams(rules.settingsQuery(settings)),platform);
      assert.equal(JSON.stringify(replay),JSON.stringify(settings));
    }
  });
}
test("difficulty controls all options even if old URL parameters conflict",()=>{
  const settings=rules.readSettings(new URLSearchParams("difficulty=hard&count=5&mode=input&showName=true&timeLimit=false&playMode=streak"),platforms[0]);
  assert.equal(settings.count,20);assert.equal(settings.mode,"multiple");assert.equal(settings.showName,false);assert.equal(settings.timeLimit,true);
  assert.equal(rules.settingsQuery(settings),"platform=tiktok&difficulty=hard");
});
test("missing, invalid and removed mode URLs safely default to easy",()=>{
  for(const query of ["","difficulty=invalid","count=Infinity","playMode=streak&count=999"]){
    const settings=rules.readSettings(new URLSearchParams(query),platforms[0]);
    assert.equal(settings.difficulty,"easy");assert.equal(settings.count,5);assert.equal(settings.timeLimit,false);
  }
});
test("oni retains tolerance, with inclusive boundaries and finite answers only",()=>{
  const settings=rules.readSettings(new URLSearchParams("difficulty=oni"),platforms[0]);assert.equal(settings.allowTolerance,true);
  const gift={value:100};assert(rules.isCorrectAnswer(90,gift,.1));assert(rules.isCorrectAnswer(110,gift,.1));
  assert(!rules.isCorrectAnswer(111,gift,.1));assert(!rules.isCorrectAnswer(99,gift,0));assert(rules.isCorrectAnswer(100,gift,0));
  assert(!rules.isCorrectAnswer(Infinity,gift,.1));assert(!rules.isCorrectAnswer(NaN,gift,.1));
});
test("Plamu catalog excludes free gifts and price-prefixed names; all local images exist",()=>{
  assert.ok(plamuGifts.length>=20);assert.equal(new Set(plamuGifts.map(g=>g.id)).size,plamuGifts.length);
  for(const gift of plamuGifts){
    assert.ok(Number.isFinite(gift.value)&&gift.value>0);assert.ok(gift.name.length>0);assert.equal(/^\d+_/.test(gift.name),false);
    const image=fs.readFileSync(new URL('../public'+gift.imageUrl,import.meta.url));assert.equal(image.subarray(0,8).toString('hex'),'89504e470d0a1a0a');
  }
});
test("shuffle never mutates the original gift data",()=>{
  const items=[1,2,3,4];const result=rules.shuffle(items);assert.deepEqual(items,[1,2,3,4]);assert.equal(new Set(result).size,4);
});
test("asset URLs support the Pages base path and preserve external URLs",()=>{
  assert.equal(rules.assetUrl('/images/a.png'),`${process.env.NEXT_PUBLIC_BASE_PATH??''}/images/a.png`);
  assert.equal(rules.assetUrl('https://example.com/a.png'),'https://example.com/a.png');
});
