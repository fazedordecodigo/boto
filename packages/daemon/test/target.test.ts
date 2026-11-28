import { describe, expect, test } from "bun:test";
import { daemonTarget, daemonTargetForTriple } from "../src/target";

describe("daemon target mapping", () => {
  test.each([
    ["darwin", "arm64", "bun-darwin-arm64", "aarch64-apple-darwin"],
    ["linux", "x64", "bun-linux-x64", "x86_64-unknown-linux-gnu"],
    ["win32", "x64", "bun-windows-x64", "x86_64-pc-windows-msvc"],
  ])("%s/%s maps to its native bundle target", (platform, arch, bunTarget, rustTriple) => {
    expect(daemonTarget(platform, arch)).toEqual({ bunTarget, rustTriple });
    expect(daemonTargetForTriple(rustTriple).bunTarget).toBe(bunTarget);
  });

  test("rejects unsupported targets", () => {
    expect(() => daemonTarget("linux", "arm64")).toThrow("Unsupported daemon build target");
    expect(() => daemonTargetForTriple("x86_64-pc-windows-gnu")).toThrow(
      "Unsupported Rust target triple",
    );
  });
});
