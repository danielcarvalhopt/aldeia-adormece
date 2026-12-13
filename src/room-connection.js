// One credential per submission, not per connection. Keep it in the form
// only. getRandomValues is also available on plain HTTP on a local network.
export function newCreationKey() {
  return Array.from(crypto.getRandomValues(new Uint8Array(32)), (byte) =>
    byte.toString(16).padStart(2, "0"),
  ).join("");
}

function openSocket() {
  const scheme = location.protocol === "https:" ? "wss:" : "ws:";
  return new WebSocket(`${scheme}//${location.host}/ws`);
}

export function openRoomConnection({
  socketFactory = openSocket,
  initialSession,
  setSession,
  setConnected,
  setBusy,
  setError,
  setState,
  onEntry,
}) {
  let session = initialSession;
  let socket, reconnect, deadline;
  let paused = false;
  let entry = null;

  function finishEntry() {
    clearTimeout(deadline);
    entry = null;
    setBusy(false);
  }

  function disconnect() {
    const previous = socket;
    socket = null; // Ignore late frames from a cancelled or timed-out request.
    previous?.close();
    setConnected(false);
    clearTimeout(reconnect);
    reconnect = setTimeout(connect, 2000);
  }

  function transmitEntry() {
    socket.send(JSON.stringify(entry.data));
    if (entry.data.type !== "create") return;
    clearTimeout(deadline);
    deadline = setTimeout(interrupted, 10000);
  }

  function interrupted() {
    disconnect();
    if (entry?.data.type === "create" && entry.retriesLeft > 0) {
      // Only a creation can be replayed. Keep the form busy across reconnects.
      // Include failed handshakes so a long outage cannot lock the form.
      entry.retriesLeft--;
      clearTimeout(deadline);
      deadline = setTimeout(interrupted, 10000);
      return;
    }
    if (entry) setError("A ligação foi interrompida. Tenta novamente.");
    finishEntry();
  }

  function connect() {
    const current = socketFactory();
    socket = current;
    current.onopen = () => {
      if (socket !== current) return;
      setConnected(true);
      if (entry) transmitEntry();
      else if (!paused && session)
        current.send(JSON.stringify({ type: "resume", ...session }));
    };
    current.onmessage = (event) => {
      if (socket !== current) return;
      const message = JSON.parse(event.data);
      if (message.type === "session") {
        // The new token is enough to resume even if the first state is lost.
        session = { code: message.code, token: message.token };
        setSession(session);
        paused = false;
        finishEntry();
        onEntry();
      } else if (message.type === "state") {
        if (paused || message.state.code !== session?.code) return;
        setBusy(false);
        setState(message.state);
      } else if (message.type === "error" || message.type === "revoked") {
        const revoked = message.type === "revoked";
        if (revoked || message.invalidSession) {
          session = null;
          setSession(null);
          setState(null);
          // A late rejection of the old session cannot settle a new request.
          if (entry) return;
        }
        finishEntry();
        setError(
          revoked ? "O narrador retirou-te desta aldeia." : message.message,
        );
      }
    };
    current.onclose = () => {
      if (socket === current) interrupted();
    };
  }
  connect();
  return {
    send(data) {
      if (entry) return;
      if (socket?.readyState !== WebSocket.OPEN) {
        setError(
          "A ligação está a ser restabelecida. Tenta novamente dentro de instantes.",
        );
        return;
      }
      setBusy(true);
      setError("");
      if (data.type === "create" || data.type === "join") {
        // An old table can still broadcast while the dialog is open.
        paused = true;
        entry = { data, retriesLeft: 2 };
        transmitEntry();
      } else {
        if (data.type === "resume") paused = false;
        socket.send(JSON.stringify(data));
      }
    },
    pause() {
      paused = true;
    },
    cancelEntry() {
      if (entry?.data.type !== "create") return;
      finishEntry();
      disconnect();
    },
    close() {
      clearTimeout(reconnect);
      clearTimeout(deadline);
      const previous = socket;
      socket = null;
      previous?.close();
    },
  };
}
