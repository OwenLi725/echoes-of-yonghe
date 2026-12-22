import {readFileSync} from "node:fs";
import {expect,it} from "vitest";

it("identifies the same release in the Mac launcher and in the game package",()=>{
  const {version}=JSON.parse(readFileSync("package.json","utf8"));
  const launcher=readFileSync("開啟雍和拾音.command","utf8");
  const embedded=launcher.match(/^VERSION = "([^"]+)"$/m)?.[1];
  expect(embedded).toBe(version);
  expect(launcher).toContain('"version": VERSION');
  expect(launcher).toContain('YongheEcho/{VERSION}');
});
