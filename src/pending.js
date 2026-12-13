// One short-lived request per tab. Never share an unconfirmed choice with
// another tab, a different room or a new occupant of the same seat.
const key = "aldeia-in-flight";

export function savePending(request) {
  try {
    if (request) sessionStorage.setItem(key, JSON.stringify(request));
    else sessionStorage.removeItem(key);
  } catch {
    // When storage is unavailable the live connection still holds the request.
  }
}

export function readPending(session, invite, now = Date.now()) {
  try {
    const request = JSON.parse(sessionStorage.getItem(key));
    if (request?.expires > now && request.expires <= now + 60000) {
      const { data, owner } = request;
      if (
        data.type === "join" &&
        data.joinKey &&
        (!invite || invite === data.code)
      )
        return request;
      if (
        data.delivery &&
        session &&
        owner?.code === session.code &&
        owner.token === session.token &&
        (!invite || invite === session.code)
      )
        return request;
    }
  } catch {
    // Ignore unavailable or corrupt tab storage.
  }
  savePending(null);
  return null;
}
