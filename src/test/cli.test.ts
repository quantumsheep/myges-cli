import assert from "node:assert/strict";
import { execFile } from "node:child_process";
import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { after, before, test } from "node:test";
import { fileURLToPath } from "node:url";
import { promisify } from "node:util";

const run = promisify(execFile);
const cli = fileURLToPath(new URL("../cli.js", import.meta.url));
let home: string;

before(async () => {
  home = await mkdtemp(path.join(tmpdir(), "myges-cli-test-"));
});

after(async () => {
  await rm(home, { recursive: true, force: true });
});

function myges(...args: string[]) {
  return run(process.execPath, [cli, ...args], {
    env: {
      ...process.env,
      HOME: home,
      USERPROFILE: home,
      XDG_CONFIG_HOME: path.join(home, ".config"),
      NO_UPDATE_NOTIFIER: "1",
      NO_COLOR: "1",
    },
  });
}

test("--help lists the commands", async () => {
  const { stdout } = await myges("--help");

  assert.match(stdout, /Usage: /);
  for (const command of ["agenda", "grades", "projects", "request"]) {
    assert.match(stdout, new RegExp(`\\b${command}\\b`));
  }
});

test("--version prints the package version", async () => {
  const pkg = JSON.parse(
    await readFile(new URL("../../package.json", import.meta.url), "utf8"),
  ) as { version: string };

  const { stdout } = await myges("--version");

  assert.equal(stdout.trim(), pkg.version);
});

test("an unknown command shows the help instead of failing", async () => {
  const { stdout } = await myges("nosuch");

  assert.match(stdout, /Usage: /);
});

test("a failing command exits with a non-zero code", async () => {
  // Logged in, so that the command reaches its own error (no network involved).
  await writeFile(
    path.join(home, ".myges"),
    JSON.stringify({
      username: "student",
      access_token: "token",
      token_type: "bearer",
      expires: Date.now() + 60_000,
    }),
  );

  try {
    await assert.rejects(myges("agenda", "notaweek"), (e: unknown) => {
      const { code, stderr } = e as { code: number; stderr: string };
      assert.equal(code, 1);
      assert.match(stderr, /Invalid week/);
      return true;
    });
  } finally {
    await rm(path.join(home, ".myges"), { force: true });
  }
});

test("contribute prints the useful links", async () => {
  const { stdout } = await myges("contribute");

  assert.match(stdout, /https:\/\/github\.com\/quantumsheep\/myges-cli/);
});
