import React, { useEffect, useRef } from "react";
import { EyeOff } from "lucide-react";

export default function PrivateScreen() {
  const cover = useRef(null);
  useEffect(() => {
    const hide = () => {
      if (document.hidden && !cover.current.open) cover.current.showModal();
    };
    document.addEventListener("visibilitychange", hide);
    hide();
    return () => document.removeEventListener("visibilitychange", hide);
  }, []);
  return (
    <dialog className="private-screen" ref={cover} aria-label="Ecrã protegido">
      <form method="dialog">
        <EyeOff size={28} />
        <p>Confirma que ninguém está a espreitar.</p>
        <button className="primary">Retomar a partida</button>
      </form>
    </dialog>
  );
}
