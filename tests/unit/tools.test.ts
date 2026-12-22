import { execFileSync } from "node:child_process";
import { readdirSync } from "node:fs";
import { join } from "node:path";
import { describe, it } from "vitest";

// These tools are run as whole ES modules. A working isolated photograph
// cannot catch two sections of the same album declaring the same binding.
describe("offline publication tools", () => {
  for (const name of readdirSync("scripts").filter(f => f.endsWith(".mjs")).sort()) {
    it(`parses ${name} without executing it`, () => {
      execFileSync(process.execPath, ["--check", join("scripts", name)], { stdio: "pipe" });
    });
  }
});
