import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";
const script = readFileSync(
  new URL("../public/theme-init.js", import.meta.url),
  "utf8",
);
for (const [label, saved, expected] of [
  ["new visitor keeps dark theme", null, "dark"],
  ["saved light preference applies before rendering", "light", "light"],
  ["saved dark preference applies", "dark", "dark"],
  ["invalid stored preference falls back safely", "invalid", "dark"],
  [
    "unavailable storage does not prevent rendering",
    new Error("denied"),
    "dark",
  ],
]) {
  test(label, () => {
    const root = { dataset: {} };
    let colour;
    runInNewContext(script, {
      localStorage: {
        getItem() {
          if (saved instanceof Error) throw saved;
          return saved;
        },
      },
      document: {
        documentElement: root,
        querySelector: () => ({
          setAttribute: (_, value) => {
            colour = value;
          },
        }),
      },
    });
    assert.equal(root.dataset.theme, expected);
    assert.equal(colour, expected === "light" ? "#f6f2e9" : "#142431");
  });
}
