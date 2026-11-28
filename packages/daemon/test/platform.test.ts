import { afterEach, describe, expect, test } from "bun:test";
import { resolveCommandIn, spawnEnv } from "../src/env/login-path";
import { resolveWindowsCommandInEnv } from "../src/env/spawn";

describe("resolveCommandIn on Windows", () => {
  test("prefers PATHEXT shims over extensionless files", () => {
    const files = new Set(["C:\\tools\\claude", "C:\\tools\\claude.CMD"]);
    expect(
      resolveCommandIn("claude", ["C:\\tools"], {
        platform: "win32",
        exists: (path) => files.has(path),
      }),
    ).toBe("C:\\tools\\claude.CMD");
  });

  test("PATH directory order takes precedence over PATHEXT order", () => {
    const files = new Set(["C:\\first\\tool.CMD", "C:\\second\\tool.COM"]);
    expect(
      resolveCommandIn("tool", ["C:\\first", "C:\\second"], {
        platform: "win32",
        pathext: ".COM;.CMD",
        exists: (path) => files.has(path),
      }),
    ).toBe("C:\\first\\tool.CMD");
  });

  test("matches PATHEXT case-insensitively and checks explicit paths", () => {
    const files = new Set(["C:\\tools\\Agent.cMd", "C:\\tools\\other.EXE"]);
    const exists = (path: string) =>
      [...files].some((file) => file.toLowerCase() === path.toLowerCase());
    expect(
      resolveCommandIn("Agent.CMD", ["C:\\tools"], {
        platform: "win32",
        pathext: ".cmd;.exe",
        exists,
      }),
    ).toBe("C:\\tools\\Agent.CMD");
    expect(
      resolveCommandIn("C:\\tools\\other", [], {
        platform: "win32",
        pathext: ".EXE;.CMD",
        exists,
      }),
    ).toBe("C:\\tools\\other.EXE");
    expect(
      resolveCommandIn("C:\\tools\\Agent.cMd", [], {
        platform: "win32",
        exists,
      }),
    ).toBe("C:\\tools\\Agent.cMd");
  });
});

describe("Windows spawn command resolution", () => {
  test("reads PATH and PATHEXT case-insensitively from the supplied environment", () => {
    const files = new Set(["C:\\first\\claude.CMD", "C:\\second\\claude.EXE"]);
    const exists = (path: string) =>
      [...files].some((file) => file.toLowerCase() === path.toLowerCase());
    expect(
      resolveWindowsCommandInEnv(
        "claude",
        { pAtH: "C:\\first;C:\\second", PaThExT: ".EXE;.CMD" },
        "C:\\work",
        exists,
      ),
    ).toBe("C:\\first\\claude.CMD");
  });

  test("requires explicit paths to exist and resolves relative paths from cwd", () => {
    const files = new Set(["C:\\work\\tools\\agent.CMD"]);
    const exists = (path: string) =>
      [...files].some((file) => file.toLowerCase() === path.toLowerCase());
    expect(
      resolveWindowsCommandInEnv(
        ".\\tools\\agent",
        { PATH: "C:\\tools", PATHEXT: ".EXE;.CMD" },
        "C:\\work",
        exists,
      ),
    ).toBe("C:\\work\\tools\\agent.CMD");
    expect(
      resolveWindowsCommandInEnv(
        "C:\\missing\\agent.exe",
        { PATH: "C:\\tools", PATHEXT: ".EXE;.CMD" },
        "C:\\work",
        exists,
      ),
    ).toBeNull();
    expect(
      resolveWindowsCommandInEnv("agent", { PATHEXT: ".EXE;.CMD" }, "C:\\work", exists),
    ).toBeNull();
  });
});

describe("spawnEnv on Windows", () => {
  const originalPath = process.env.PATH;
  const originalAltPath = process.env.Path;
  afterEach(() => {
    if (originalPath === undefined) delete process.env.PATH;
    else process.env.PATH = originalPath;
    if (originalAltPath === undefined) delete process.env.Path;
    else process.env.Path = originalAltPath;
  });

  test("deduplicates case-insensitive PATH keys before setting PATH", () => {
    process.env.PATH = "base-path";
    process.env.Path = "alternate-path";
    const env = spawnEnv({ Path: "extra-path" }, "win32", "C:\\tools");
    expect(Object.keys(env).filter((key) => key.toLowerCase() === "path")).toEqual(["PATH"]);
    expect(env.PATH).toBe("C:\\tools");
  });
});
