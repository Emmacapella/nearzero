import { createServer } from "node:net";

/**
 * The port checks `bun run dev` makes before starting anything: a taken port used to
 * leave the console pointing at whatever else was listening there, or the control
 * plane dead behind a working console. Saying so up front, with the setting that
 * picks another port, is the whole point.
 */

export interface DevPort {
  /** What listens there, for example "console". */
  label: string;
  /** The environment variable that picks another port. */
  setting: string;
  /** The configured value, as given. */
  value: string;
}

/**
 * Where another program can hold the port. macOS lets 127.0.0.1 be taken beside a program that
 * listens on every address, yet the console's server sees that one and moves to the next port.
 */
const HOSTS = ["127.0.0.1", "0.0.0.0", "::"];

/** Any other error, such as no IPv6 or a port only root may use, is left for the server to say. */
function isTakenOn(port: number, host: string): Promise<boolean> {
  return new Promise((resolve) => {
    const server = createServer();
    server.once("error", (error: NodeJS.ErrnoException) => resolve(error.code === "EADDRINUSE"));
    server.listen({ port, host, ipv6Only: host === "::" }, () => {
      server.close(() => resolve(false));
    });
  });
}

async function portIsTaken(port: number): Promise<boolean> {
  for (const host of HOSTS) if (await isTakenOn(port, host)) return true;
  return false;
}

/** One message per problem, each saying what is wrong and what to do next. */
export async function findPortProblems(ports: DevPort[]): Promise<string[]> {
  const problems: string[] = [];
  const seen = new Map<number, DevPort>();

  for (const entry of ports) {
    const port = Number(entry.value);
    if (!Number.isInteger(port) || port < 1 || port > 65535) {
      problems.push(
        `${entry.setting} must be a port number between 1 and 65535, not "${entry.value}".`,
      );
      continue;
    }
    const other = seen.get(port);
    if (other) {
      problems.push(
        `${other.setting} and ${entry.setting} are both set to port ${port}. ` +
          `Give the ${entry.label} its own port, for example ${entry.setting}=${port + 1} bun run dev.`,
      );
      continue;
    }
    seen.set(port, entry);
    if (await portIsTaken(port)) {
      problems.push(
        `Port ${port} (${entry.label}) is already in use. ` +
          `Stop what is using it, or pick another port with ${entry.setting}, ` +
          `for example ${entry.setting}=${port + 1} bun run dev.`,
      );
    }
  }

  return problems;
}
