// Saving is a separate action. It must never fall back to the first target.
export function witchAction({
  kind,
  options,
  me,
  mate,
  round,
  suspect,
  canSave = true,
}) {
  if (!["heal", "poison"].includes(kind)) throw Error("Unknown potion");
  const target =
    kind === "heal"
      ? (options.find((n) => n === me || n === mate) ??
        (round > 1 && options.length === 1 ? options[0] : null))
      : options.find((n) => n === suspect && n !== me && n !== mate);
  if (target != null) return { type: "use", target };
  if (!canSave) throw Error("Cannot save this potion");
  return { type: "save" };
}

export function checkPotion(action, names, options, text) {
  const valid =
    action.type === "save"
      ? !("target" in action) && text === "Guardar a poção"
      : action.type === "use" &&
        options.includes(action.target) &&
        names[action.target] === text;
  if (!valid)
    throw Error("A poção em revisão não corresponde à decisão da Bruxa.");
}
