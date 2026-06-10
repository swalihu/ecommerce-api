import { Writable } from "node:stream";
import { createLogger } from "../../src/config/logger";

describe("application logging", () => {
  it("initializes a logger with the requested level and standard methods", () => {
    const log = createLogger({ level: "debug" });
    expect(log.level).toBe("debug");
    expect(typeof log.info).toBe("function");
    expect(typeof log.debug).toBe("function");
    expect(typeof log.error).toBe("function");
    expect(typeof log.warn).toBe("function");
  });

  it("redacts sensitive values so they never appear in log output", () => {
    const chunks: Buffer[] = [];
    const stream = new Writable({
      write(chunk: Buffer, _encoding: string, callback: () => void) {
        chunks.push(chunk);
        callback();
      },
    });
    const log = createLogger({ level: "info", stream });
    log.info({ user: "alice", password: "hunter2", msg: "user login" });

    const output = Buffer.concat(chunks).toString();
    expect(output).not.toContain("hunter2");
    expect(output).toContain("[Redacted]");
    expect(output).toContain("alice");
    expect(output).toContain("user login");
  });
});
