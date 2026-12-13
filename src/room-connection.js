import { savePending } from "./pending.js";

// One credential per submission. getRandomValues works on HTTP on a LAN too.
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
  initialPending = null,
  setSession,
  setConnected,
  setBusy,
  setError,
  setState,
  onEntry,
}) {
  let session = initialSession;
  let socket, reconnect, deadline, sync;
  let pending = initialPending;
  let paused = pending?.data.type === "join";
  let awaitingState = false;
  let retries = 0;
  const entering = () => ["create", "join"].includes(pending?.data.type);
  const retryable = () =>
    pending?.data.createKey || pending?.data.joinKey || pending?.data.delivery;

  function finish() {
    clearTimeout(deadline);
    if (pending) savePending(null);
    pending = null;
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

  function watch() {
    clearTimeout(deadline);
    const remaining = pending ? pending.expires - Date.now() : 10000;
    deadline = setTimeout(interrupted, Math.min(10000, remaining));
  }

  function interrupted() {
    disconnect();
    if (
      retryable() &&
      Date.now() < pending.expires &&
      (pending.data.type !== "create" || retries++ < 2)
    ) {
      watch();
      return;
    }
    if (pending)
      setError(
        entering()
          ? "A ligação foi interrompida. Tenta novamente."
          : "Não foi possível confirmar a jogada. Verifica a mesa ao regressar.",
      );
    finish();
  }

  function transmit(data) {
    if (pending && Date.now() >= pending.expires) return interrupted();
    if (retryable() || awaitingState) watch();
    try {
      socket.send(JSON.stringify(data));
    } catch {
      interrupted();
    }
  }

  function resume() {
    paused = false;
    awaitingState = true;
    setConnected(false);
    transmit({ type: "resume", ...session });
  }

  function receiveState(message) {
    if (paused || message.state.code !== session?.code) return;
    const resumed = awaitingState;
    awaitingState = false;
    sync = message.sync;
    setState(message.state);
    setConnected(true);
    const command = pending?.data;
    const receipt = command?.delivery;
    if (!receipt || sync?.last === receipt.id) return finish();

    // Other players' broadcasts can arrive while our write is still queued.
    // Only the first fresh snapshot after resuming may trigger a retry.
    if (!resumed) return;
    if (
      !sync ||
      sync.turn !== receipt.turn ||
      sync.last !== receipt.last ||
      (command.type === "packConfirm" &&
        command.version !== message.state.pack?.version)
    ) {
      finish();
      setError("A mesa mudou durante a interrupção. Revê a tua escolha.");
      return;
    }
    transmit(command);
  }

  function connect() {
    const current = socketFactory();
    socket = current;
    current.onopen = () => {
      if (socket !== current) return;
      if (entering()) transmit(pending.data);
      else if (!paused && session) resume();
      else setConnected(true);
    };
    current.onmessage = (event) => {
      if (socket !== current) return;
      const message = JSON.parse(event.data);
      if (message.type === "session") {
        session = { code: message.code, token: message.token };
        setSession(session);
        paused = false;
        sync = null;
        finish();
        awaitingState = true;
        watch();
        onEntry();
      } else if (message.type === "state") {
        receiveState(message);
      } else if (message.type === "error" || message.type === "revoked") {
        const revoked = message.type === "revoked";
        if (revoked || message.invalidSession) {
          session = null;
          setSession(null);
          setState(null);
          if (entering()) return;
        }
        awaitingState = false;
        setConnected(true);
        finish();
        setError(
          revoked ? "O narrador retirou-te desta aldeia." : message.message,
        );
      }
    };
    current.onclose = () => {
      if (socket === current) interrupted();
    };
  }
  if (pending) {
    setBusy(true);
    watch();
  }
  connect();
  return {
    send(data) {
      if (pending) return false;
      const entry = data.type === "create" || data.type === "join";
      if (
        socket?.readyState !== WebSocket.OPEN ||
        (!entry && ((paused && data.type !== "resume") || awaitingState))
      ) {
        setError(
          "A ligação está a ser restabelecida. Tenta novamente dentro de instantes.",
        );
        return false;
      }
      setBusy(true);
      setError("");
      if (data.type === "resume") {
        resume();
        return true;
      }
      if (entry) {
        clearTimeout(deadline);
        awaitingState = false;
        paused = true;
        setConnected(true);
      } else if (sync) {
        data = { ...data, delivery: { ...sync, id: newCreationKey() } };
      }
      retries = 0;
      pending = {
        data,
        expires: Date.now() + 60000,
        owner: entry ? null : session,
      };
      if (data.joinKey || data.delivery) savePending(pending);
      transmit(data);
      return true;
    },
    pause() {
      paused = true;
      awaitingState = false;
      sync = null;
      if (pending) disconnect();
      finish();
    },
    cancelEntry() {
      if (!entering()) return;
      finish();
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
