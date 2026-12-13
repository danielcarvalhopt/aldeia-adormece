import React from "react";
import { RoleAction } from "./RoleAction";
export { RoleMonitor } from "./RoleAction";
import { SeerAction } from "./Seer";
import { WitchAction } from "./Witch";
import { isPotion } from "./Potions";
import { BondAction, BondRecord, isBond } from "./Bond";

export function PowerAction(props) {
  if (props.action.id === "vidente") return <SeerAction {...props} />;
  if (isPotion(props.action.id)) return <WitchAction {...props} />;
  return isBond(props.action.id) ? (
    <BondAction {...props} />
  ) : (
    <RoleAction {...props} />
  );
}
export function PowerMonitor({ turn, state, act, busy, choiceDraft }) {
  const bond = isBond(state.step.id);
  if (!bond && !turn.actors.some((p) => p.offline && !p.submitted)) return null;
  return (
    <section className="power-monitor">
      {bond && <BondRecord key={turn.key} state={state} />}
      {turn.actors
        .filter((p) => p.offline && !p.submitted)
        .map((p) => (
          <div className="power-player" key={p.id}>
            <details>
              <summary>Registar na app por {p.name} (sem telemóvel)</summary>
              <PowerAction
                key={`${turn.key}:${p.id}`}
                action={p.action}
                potions={state.potions}
                draft={choiceDraft}
                autoScroll={false}
                busy={busy}
                submit={(data) => act("manualPower", { ...data, id: p.id })}
              />
            </details>
          </div>
        ))}
    </section>
  );
}
