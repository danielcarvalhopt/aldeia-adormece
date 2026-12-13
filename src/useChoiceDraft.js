import { useLayoutEffect, useRef, useState } from "react";

export function useChoiceDraft(action, memory, autoScroll) {
  const sent = action.submitted;
  const panel = useRef(null);
  const [saved] = useState(() =>
    memory.current?.key === action.key ? memory.current : null,
  );
  const [targets, setTargets] = useState(saved?.targets || []);
  const [review, setReview] = useState(saved?.review ?? null);
  // A draft lives only in this tab, for this call. Store scroll separately
  // from the review so switching back never loses the chosen place.
  useLayoutEffect(() => {
    if (sent) {
      memory.current = null;
      return;
    }
    const room = panel.current.closest(".room-content");
    const entry = {
      key: action.key,
      targets,
      review: review === "new" ? "restored" : review,
      top: memory.current?.top || 0,
    };
    memory.current = entry;
    if (!autoScroll || review) return;
    const remember = () => {
      entry.top = room.scrollTop;
    };
    room.addEventListener("scroll", remember);
    return () => room.removeEventListener("scroll", remember);
  }, [memory, action.key, targets, review, sent, autoScroll]);
  useLayoutEffect(() => {
    if (!autoScroll) return;
    if (matchMedia("(max-width: 700px)").matches) {
      const room = panel.current.closest(".room-content");
      room.scrollTop = review || sent ? 0 : memory.current?.top || 0;
    } else if (review || sent)
      panel.current.scrollIntoView({ block: "start", behavior: "instant" });
  }, [review, sent, autoScroll, memory]);

  return { panel, targets, setTargets, review, setReview };
}
