import { mkdir, readFile, open, rename, unlink } from "node:fs/promises";
import path from "node:path";

// One writer per application. Rename publishes a complete snapshot atomically.
export async function openStore(directory) {
  await mkdir(directory, { recursive: true });
  const file = path.join(directory, "rooms.json");
  const temporary = path.join(directory, "rooms.tmp");
  let rooms = {};
  try {
    rooms = JSON.parse(await readFile(file, "utf8"));
    if (
      !rooms ||
      Array.isArray(rooms) ||
      typeof rooms !== "object" ||
      Object.entries(rooms).some(
        ([code, room]) =>
          !room ||
          room.code !== code ||
          typeof room.host !== "string" ||
          !Array.isArray(room.players),
      )
    ) {
      throw Error("Formato inválido do ficheiro de salas.");
    }
  } catch (error) {
    if (error.code !== "ENOENT") throw error;
  }
  // Check write access without replacing the recovered state.
  const probe = await open(path.join(directory, ".write-probe"), "w", 0o600);
  await probe.close();
  await unlink(path.join(directory, ".write-probe"));
  return {
    rooms: new Map(Object.entries(rooms)),
    async save(snapshot) {
      const handle = await open(temporary, "w", 0o600);
      try {
        await handle.writeFile(JSON.stringify(Object.fromEntries(snapshot)));
        await handle.sync();
      } finally {
        await handle.close();
      }
      await rename(temporary, file);
    },
  };
}
