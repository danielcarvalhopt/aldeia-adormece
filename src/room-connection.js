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
  browser = globalThis.window,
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
  let handshake, idle;
  let canPing = false;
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

  function retireSocket() {
    clearTimeout(handshake);
    clearTimeout(idle);
    clearTimeout(reconnect);
    canPing = false;
    const previous = socket;
    socket = null; // Ignore late frames from a cancelled or timed-out request.
    previous?.close();
  }

  function disconnect() {
    retireSocket();
    setConnected(false);
    reconnect = setTimeout(connect, 2000);
  }

  // A change of network can leave a socket OPEN but unable to deliver data.
  // Never resend an unconfirmed decision on a new socket before resume.
  function refresh(changedNetwork = false) {
    if (!changedNetwork && socket?.readyState === WebSocket.CONNECTING) return;
    if (pending && !retryable()) return;
    retireSocket();
    // Drop the previous socket's timeout, keeping the command's absolute expiry.
    clearTimeout(deadline);
    if (pending) watch();
    setConnected(false);
    connect();
  }

  function onOnline() {
    // A handshake started before this route became available can hang.
    refresh(true);
  }

  function onVisibility() {
    if (browser.document.hidden) clearTimeout(idle);
    else if (session && !paused) refresh();
  }

  function onPageShow(event) {
    if (event.persisted && session && !paused) refresh();
  }

  // An idle observer has no pending-command timer. Probe only visible,
  // authenticated pages on servers that support the lightweight reply.
  function scheduleProbe() {
    clearTimeout(idle);
    if (
      !canPing ||
      !session ||
      paused ||
      pending ||
      awaitingState ||
      browser?.document.hidden
    )
      return;
    idle = setTimeout(() => {
      idle = setTimeout(refresh, 4000);
      transmit({ type: "ping" });
    }, 8000);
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
    handshake = setTimeout(interrupted, 10000);
    current.onopen = () => {
      if (socket !== current) return;
      clearTimeout(handshake);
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
        canPing = message.canPing === true;
        receiveState(message);
        scheduleProbe();
      } else if (message.type === "pong") {
        scheduleProbe();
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
        scheduleProbe();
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
  browser?.addEventListener("offline", interrupted);
  browser?.addEventListener("online", onOnline);
  browser?.addEventListener("pageshow", onPageShow);
  browser?.document.addEventListener("visibilitychange", onVisibility);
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
      clearTimeout(idle);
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
      clearTimeout(idle);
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
      browser?.removeEventListener("offline", interrupted);
      browser?.removeEventListener("online", onOnline);
      browser?.removeEventListener("pageshow", onPageShow);
      browser?.document.removeEventListener("visibilitychange", onVisibility);
      clearTimeout(deadline);
      retireSocket();
    },
  };
}
