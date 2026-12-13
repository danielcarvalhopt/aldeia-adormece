import { useLayoutEffect, useState } from "react";
import { createPortal } from "react-dom";

// Leave the controls inline on desktop. On phones the room reserves a row
// between the scrolling script and the tabs, including Safari's safe area.
export default function GuideActions({ dock, children }) {
  const [target, setTarget] = useState(null);
  useLayoutEffect(() => {
    if (!dock) return;
    const mobile = matchMedia(
      "(max-width: 700px), (max-width: 1000px) and (max-height: 500px)",
    );
    const sync = () => setTarget(mobile.matches ? dock : null);
    sync();
    mobile.addEventListener("change", sync);
    return () => mobile.removeEventListener("change", sync);
  }, [dock]);
  return target ? createPortal(children, target) : children;
}
