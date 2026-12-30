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

function portIsTaken(port: number): Promise<boolean> {
  return new Promise((resolve, reject) => {
    const server = createServer();
    server.once("error", (error: NodeJS.ErrnoException) => {
      if (error.code === "EADDRINUSE") resolve(true);
      else reject(error);
    });
    server.listen(port, "127.0.0.1", () => {
      server.close(() => resolve(false));
    });
  });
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
        `Port ${port} (${entry.label}) is already in use on 127.0.0.1. ` +
          `Stop what is using it, or pick another port with ${entry.setting}, ` +
          `for example ${entry.setting}=${port + 1} bun run dev.`,
      );
    }
  }

  return problems;
}
