import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

// Import only the gift catalog from MISSION PANEL MAKER, without executing its JS.
const source = process.argv[2];
if (!source) throw new Error("Usage: node scripts/import-plamu-gifts.mjs <palmu-gifts.js>");
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const content = fs.readFileSync(source, "utf8");
const match = content.match(/window\.PALMU_GIFTS\s*=\s*(\[[\s\S]*\]);?\s*$/);
if (!match) throw new Error("PALMU_GIFTS catalog not found");
const catalog = JSON.parse(match[1]);
if (!Array.isArray(catalog)) throw new Error("Gift catalog must be an array");
const paid = catalog.filter(gift => Number.isFinite(gift.price) && gift.price > 0);
if (paid.length < 20 || new Set(paid.map(gift => gift.price)).size < 4) throw new Error("Insufficient paid gifts for quiz modes");
const images = path.join(root, "public/images/plamu");
const entries = paid.map((gift, index) => {
  if (typeof gift.label !== "string") throw new Error("Missing gift name");
  const image = typeof gift.image === "string" && gift.image.match(/^data:image\/png;base64,([A-Za-z0-9+/=\r\n]+)$/);
  if (!image) throw new Error("Expected a bundled PNG image");
  const bytes = Buffer.from(image[1], "base64");
  if (bytes.subarray(0, 8).toString("hex") !== "89504e470d0a1a0a") throw new Error("Invalid PNG");
  const id = "plamu-" + String(index + 1).padStart(3, "0");
  return { gift: { id, name: gift.label.replace(/^\d+_/, ""), value: gift.price, imageUrl: "/images/plamu/" + id + ".png" }, bytes };
});
fs.mkdirSync(images, { recursive: true });
for (const entry of entries) fs.writeFileSync(path.join(images, entry.gift.id + ".png"), entry.bytes);
const output = '// Source: MISSION PANEL MAKER / palmu-gifts.js. Gifts priced at 0 are excluded.\nimport type { QuizGift } from "../types/platform";\n\nexport const plamuGifts: QuizGift[] = ' + JSON.stringify(entries.map(entry => entry.gift), null, 2) + ';\n';
fs.writeFileSync(path.join(root, "data/plamu-gifts.ts"), output);
console.log(JSON.stringify({ imported: entries.length, zeroExcluded: catalog.filter(gift => gift.price === 0).length, priceVariants: new Set(paid.map(gift => gift.price)).size }));
