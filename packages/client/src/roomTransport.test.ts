import { test, type TestContext } from "node:test";
import assert from "node:assert/strict";
import { roomTransport } from "./roomTransport";
import { DEFAULT_SETTINGS } from "@iguess/shared";

function harness(t: TestContext) {
  const timers: (() => void)[] = [];
  const jobs: (() => void)[] = [];
  const connections: boolean[] = [];
  const failures: string[] = [];
  let rejectOpen = false;
  class Socket {
    static OPEN = 1;
    static CONNECTING = 0;
    static all: Socket[] = [];
    readyState = 1;
    bufferedAmount = 0;
    onopen?: () => void;
    onclose?: (event: { code: number }) => void;
    onmessage?: (event: { data: string }) => void;
    receive(message: object) {
      this.onmessage?.({ data: JSON.stringify(message) });
    }
    welcome() {
      this.receive({
        type: "welcome",
        roomId: "transport-test",
        you: { id: "one", name: "Artist" },
        mode: "classic",
        settings: DEFAULT_SETTINGS,
        reconnectToken: "a".repeat(64),
      });
    }
    send = () => {};
    close = () => {};
    constructor() {
      if (rejectOpen) throw new Error("Connection refused");
      Socket.all.push(this);
    }
  }
  const globals = {
    WebSocket: Socket,
    location: { protocol: "http:", host: "localhost" },
    document: Object.assign(new EventTarget(), { visibilityState: "visible" }),
    window: new EventTarget(),
    queueMicrotask: (job: () => void) => jobs.push(job),
    setTimeout: (job: () => void) => {
      timers.push(job);
      return job;
    },
    clearTimeout: (job: () => void) => {
      const index = timers.indexOf(job);
      if (index !== -1) timers.splice(index, 1);
    },
  };
  const restore: (() => void)[] = [];
  for (const [name, value] of Object.entries(globals)) {
    const descriptor = Object.getOwnPropertyDescriptor(globalThis, name);
    Object.defineProperty(globalThis, name, { value, configurable: true });
    restore.push(() => {
      if (descriptor) Object.defineProperty(globalThis, name, descriptor);
      else Reflect.deleteProperty(globalThis, name);
    });
  }
  const transport = roomTransport({
    room: "transport-test",
    name: "Artist",
    mode: "classic",
    avatar: "cat",
    connected: (value) => connections.push(value),
    fatal: (reason) => failures.push(reason),
    message: () => {},
  });
  t.after(() => {
    transport.dispose();
    restore.forEach((reset) => reset());
  });
  return {
    transport,
    Socket,
    connections,
    failures,
    jobs,
    timers,
    reject: () => {
      rejectOpen = true;
    },
    allow: () => {
      rejectOpen = false;
    },
  };
}

test("a disposed transport cannot report that it sent a message", (t) => {
  const h = harness(t);
  h.jobs.shift()!();
  h.transport.dispose();
  assert.equal(
    h.transport.send({ type: "chat", text: "Keep this draft" }),
    false,
  );
});

test("a stalled connection stops accepting ink and requests a fresh board", (t) => {
  const h = harness(t);
  h.jobs.shift()!();
  const first = h.Socket.all[0]!;
  first.welcome();
  first.receive({ type: "canvas_sync", ops: [] });
  first.bufferedAmount = 600_000;
  first.close = () => first.onclose!({ code: 1000 });
  assert.equal(h.transport.send({ type: "draw", op: { kind: "undo" } }), false);
  assert.equal(h.connections.at(-1), false);
  h.timers.shift()!();
  assert.equal(h.Socket.all.length, 2);
});

test("a send failure returns false so the composer preserves its draft", (t) => {
  const h = harness(t);
  h.jobs.shift()!();
  h.Socket.all[0]!.welcome();
  h.Socket.all[0]!.receive({ type: "canvas_sync", ops: [] });
  h.Socket.all[0]!.send = () => {
    throw new Error("Socket closed during send");
  };
  assert.equal(
    h.transport.send({ type: "chat", text: "Keep this draft" }),
    false,
  );
  assert.equal(h.connections.at(-1), false);
});

test("a refused socket constructor enters the reconnect loop", (t) => {
  const h = harness(t);
  h.reject();
  assert.doesNotThrow(() => h.jobs.shift()!());
  assert.equal(h.connections.at(-1), false);
  assert.equal(h.timers.length, 1);
  h.allow();
  h.timers.shift()!();
  assert.equal(h.Socket.all.length, 1);
});

test("a full room stops reconnecting and reports a distinct reason", (t) => {
  const h = harness(t);
  h.jobs.shift()!();
  h.Socket.all[0]!.onclose!({ code: 4009 });
  window.dispatchEvent(new Event("online"));
  assert.deepEqual(h.failures, ["full"]);
  assert.equal(h.timers.length, 0);
  assert.equal(h.Socket.all.length, 1);
});

test("a dropped connection retries before reporting an unreachable room", (t) => {
  const h = harness(t);
  h.jobs.shift()!();
  h.reject();
  h.Socket.all[0]!.onclose!({ code: 1006 });
  assert.deepEqual(h.failures, []);
  for (let n = 0; n < 5; n++) h.timers.shift()!();
  assert.deepEqual(h.failures, ["unreachable"]);
  assert.equal(h.timers.length, 0);
});

test("drawing waits for the replacement board even on a reopened socket", (t) => {
  const h = harness(t);
  h.jobs.shift()!();
  const first = h.Socket.all[0]!;
  const draw = () => h.transport.send({ type: "draw", op: { kind: "redo" } });
  first.welcome();
  assert.equal(draw(), false);
  first.receive({ type: "canvas_sync", ops: [] });
  assert.equal(draw(), true);
  first.onclose!({ code: 1006 });
  h.timers.shift()!();
  const second = h.Socket.all[1]!;
  second.welcome();
  first.receive({ type: "canvas_sync", ops: [] });
  assert.equal(draw(), false);
  assert.equal(h.connections.at(-1), false);
  second.receive({ type: "canvas_sync", ops: [] });
  assert.equal(h.connections.at(-1), true);
  assert.equal(draw(), true);
  assert.equal(h.timers.length, 0);
});
