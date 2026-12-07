// Drafts stay in this browser tab; never put narrator notes in shared localStorage.
export function readNoteDraft(storage, key, saved) {
  try {
    const draft = JSON.parse(storage.getItem(key));
    return draft?.base === saved && typeof draft.text === "string"
      ? draft.text
      : saved;
  } catch {
    return saved;
  }
}
export function writeNoteDraft(storage, key, text, saved) {
  try {
    if (text === saved) storage.removeItem(key);
    else storage.setItem(key, JSON.stringify({ base: saved, text }));
  } catch {
    /* The React draft remains available when storage is disabled. */
  }
}
