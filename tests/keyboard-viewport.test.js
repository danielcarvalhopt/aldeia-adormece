import { test } from "node:test";
import assert from "node:assert/strict";
import { observeKeyboardViewport } from "../src/keyboard-viewport.js";

test("keyboard viewport follows focus and keyboard resize, preserves pinch zoom and cleans up", () => {
  const viewport = Object.assign(new EventTarget(), {
    height: 750,
    offsetTop: 0,
    scale: 1,
  });
  const attributes = new Map(),
    styles = new Map();
  let revealed = 0;
  const doc = Object.assign(new EventTarget(), {
    activeElement: {
      matches: () => true,
      closest: () => ({
        getBoundingClientRect: () => ({ top: 0, bottom: 390 }),
      }),
      getBoundingClientRect: () => ({ top: 400, bottom: 450 }),
      scrollIntoView: () => revealed++,
    },
    documentElement: {
      toggleAttribute: (key, present) => attributes.set(key, present),
      removeAttribute: (key) => attributes.delete(key),
      style: {
        setProperty: (k, v) => styles.set(k, v),
        removeProperty: (k) => styles.delete(k),
      },
    },
  });
  const win = {
    visualViewport: viewport,
    innerHeight: 750,
    requestAnimationFrame: (fn) => fn(),
    cancelAnimationFrame() {},
  };
  const stop = observeKeyboardViewport(win, doc);
  assert.equal(attributes.get("data-keyboard-open"), false);
  viewport.height = 390;
  viewport.offsetTop = 42;
  viewport.dispatchEvent(new Event("resize"));
  assert.equal(attributes.get("data-keyboard-open"), true);
  assert.equal(styles.get("--keyboard-height"), "390px");
  assert.equal(styles.get("--keyboard-top"), "42px");
  assert.equal(revealed, 1);
  viewport.dispatchEvent(new Event("scroll"));
  assert.equal(revealed, 1, "viewport scroll must not fight manual scrolling");
  doc.dispatchEvent(new Event("focusin"));
  assert.equal(revealed, 2, "moving to another clipped field reveals it");
  viewport.scale = 2;
  viewport.dispatchEvent(new Event("resize"));
  assert.equal(attributes.get("data-keyboard-open"), false);
  viewport.scale = 1;
  doc.activeElement = null;
  doc.dispatchEvent(new Event("focusout"));
  assert.equal(attributes.get("data-keyboard-open"), false);
  stop();
  viewport.dispatchEvent(new Event("resize"));
  assert.equal(attributes.size, 0);
  assert.equal(styles.size, 0);
  assert.doesNotThrow(() => observeKeyboardViewport({}, doc)());
});
