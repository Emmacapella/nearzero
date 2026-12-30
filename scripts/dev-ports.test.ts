import { describe, expect, test } from "bun:test";
import { createServer, type Server } from "node:net";
import { findPortProblems } from "./dev-ports.ts";

/** The checks `bun run dev` makes before starting (issue #8). */

function listenOnFreePort(host = "127.0.0.1"): Promise<{ server: Server; port: number }> {
  return new Promise((resolve) => {
    const server = createServer();
    server.listen(0, host, () => {
      const address = server.address();
      if (!address || typeof address === "string") throw new Error("no port assigned");
      resolve({ server, port: address.port });
    });
  });
}

const consolePort = (value: string) => ({
  label: "console",
  setting: "NEARZERO_CONSOLE_PORT",
  value,
});

describe("the dev port checks", () => {
  test("a taken port is named, with the setting that picks another", async () => {
    const { server, port } = await listenOnFreePort();
    try {
      const problems = await findPortProblems([consolePort(String(port))]);
      expect(problems).toHaveLength(1);
      expect(problems[0]).toContain(`Port ${port} (console) is already in use`);
      expect(problems[0]).toContain(`NEARZERO_CONSOLE_PORT=${port + 1} bun run dev`);
    } finally {
      server.close();
    }
  });

  test("a program listening on every address counts too", async () => {
    const { server, port } = await listenOnFreePort("0.0.0.0");
    try {
      expect(await findPortProblems([consolePort(String(port))])).toHaveLength(1);
    } finally {
      server.close();
    }
  });

  test("a free port has no problems", async () => {
    const { server, port } = await listenOnFreePort();
    await new Promise<void>((resolve) => server.close(() => resolve()));
    expect(await findPortProblems([consolePort(String(port))])).toEqual([]);
  });

  test("both services on one port is a problem even when it is free", async () => {
    const { server, port } = await listenOnFreePort();
    await new Promise<void>((resolve) => server.close(() => resolve()));
    const problems = await findPortProblems([
      { label: "control plane", setting: "NEARZERO_CONTROL_PORT", value: String(port) },
      consolePort(String(port)),
    ]);
    expect(problems).toHaveLength(1);
    expect(problems[0]).toContain("are both set to port");
  });

  test("a value that is not a port number is refused by name", async () => {
    for (const value of ["abc", "0", "65536", "44.5", ""]) {
      const problems = await findPortProblems([consolePort(value)]);
      expect(problems).toHaveLength(1);
      expect(problems[0]).toContain("NEARZERO_CONSOLE_PORT must be a port number");
    }
  });
});
