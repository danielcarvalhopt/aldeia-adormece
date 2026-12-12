// Test server only. Feed the original Fisher–Yates permutation exclusively to game.js.
import { registerHooks } from "node:module";
import { readFileSync } from "node:fs";
import assert from "node:assert/strict";
const index = Number(process.env.QA_DEAL);
assert(
  index >= 1 &&
    index <= 5 &&
    process.env.DATA_DIR?.startsWith(
      process.env.QA_MEMORY === "initial" ? "tmp/fifthControl/" : "tmp/fifth/",
    ),
);
const { seats } = JSON.parse(
  readFileSync(new URL("./deals.json", import.meta.url)),
)[index - 1];
const deck = [
  "vidente",
  "bruxa",
  "cacador",
  "cupido",
  ...Array(5).fill("lobeco"),
  ...Array(16).fill("aldeao"),
];
const draws = [];
for (const [, role] of seats) {
  const i = deck.indexOf(role);
  assert(i >= 0);
  draws.push(i);
  deck[i] = deck.at(-1);
  deck.pop();
}
const game = new URL("../../../server/game.js", import.meta.url).href;
const mock =
  "data:text/javascript," +
  encodeURIComponent(`
 export {randomUUID} from "node:crypto"
 const indices=${JSON.stringify(draws)}
 export function randomInt(size){
  const i=indices[25-size]
  if(!(i>=0 && i<size))throw Error('Unexpected deck')
  return i
 }`);
registerHooks({
  resolve(id, context, next) {
    return id === "node:crypto" && context.parentURL === game
      ? { url: mock, shortCircuit: true }
      : next(id, context);
  },
});
