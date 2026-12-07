const KEY = "aldeia-session";
export function readSession(tabStore, deviceStore, inviteCode = null) {
  try {
    const raw = tabStore.getItem(KEY) ?? deviceStore.getItem(KEY);
    const session = JSON.parse(raw);
    if (!session?.code || !session?.token) return null;
    return inviteCode && inviteCode !== session.code ? null : session;
  } catch {
    return null;
  }
}
export function saveSession(tabStore, deviceStore, session) {
  const previous = tabStore.getItem(KEY);
  tabStore.setItem(KEY, JSON.stringify(session));
  if (session) deviceStore.setItem(KEY, JSON.stringify(session));
  else if (previous && deviceStore.getItem(KEY) === previous)
    deviceStore.removeItem(KEY);
}
