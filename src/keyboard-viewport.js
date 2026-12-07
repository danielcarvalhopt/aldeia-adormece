// Safari resizes the visual viewport for the keyboard, but leaves dvh unchanged.
export function observeKeyboardViewport(win, doc) {
  const viewport = win.visualViewport;
  if (!viewport) return () => {};
  const root = doc.documentElement;
  let frame;
  let revealFocus = false;
  function update(event) {
    revealFocus ||= event?.type !== "scroll";
    win.cancelAnimationFrame(frame);
    frame = win.requestAnimationFrame(() => {
      const editable = doc.activeElement?.matches(
        'input:not([type="checkbox"]):not([type="range"]), textarea, [contenteditable="true"]',
      );
      const open =
        editable &&
        win.innerHeight - viewport.height > 150 &&
        viewport.scale < 1.1;
      root.toggleAttribute("data-keyboard-open", Boolean(open));
      root.style.setProperty("--keyboard-height", `${viewport.height}px`);
      root.style.setProperty("--keyboard-top", `${viewport.offsetTop}px`);
      if (open && revealFocus) {
        const field = doc.activeElement;
        const container = field.closest?.(".modal, .room-content");
        if (container) {
          const box = field.getBoundingClientRect();
          const clip = container.getBoundingClientRect();
          if (box.bottom > clip.bottom - 12 || box.top < clip.top + 12) {
            field.scrollIntoView({
              block: "nearest",
              inline: "nearest",
              behavior: "instant",
            });
          }
        }
      }
      revealFocus = false;
    });
  }
  viewport.addEventListener("resize", update);
  viewport.addEventListener("scroll", update);
  doc.addEventListener("focusin", update);
  doc.addEventListener("focusout", update);
  update();
  return () => {
    win.cancelAnimationFrame(frame);
    viewport.removeEventListener("resize", update);
    viewport.removeEventListener("scroll", update);
    doc.removeEventListener("focusin", update);
    doc.removeEventListener("focusout", update);
    root.removeAttribute("data-keyboard-open");
    root.style.removeProperty("--keyboard-height");
    root.style.removeProperty("--keyboard-top");
  };
}
