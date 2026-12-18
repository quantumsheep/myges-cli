import assert from "node:assert/strict";
import { afterEach, beforeEach, test } from "node:test";
import { errorHandler, fail, printError } from "@/commands-base.js";
import { HttpError } from "@/ges-api.js";

const realError = console.error;
let printed: unknown[] = [];

beforeEach(() => {
  printed = [];
  console.error = (...args: unknown[]) => {
    printed.push(...args);
  };
});

afterEach(() => {
  console.error = realError;
  // A leftover exit code would fail the test run itself.
  process.exitCode = undefined;
});

test("printError() prints the message and leaves the exit code alone", () => {
  printError(new Error("boom"), false);

  assert.deepEqual(printed, ["boom"]);
  assert.equal(process.exitCode, undefined);
});

test("printError() prints the whole error in debug mode", () => {
  const error = new Error("boom");

  printError(error, true);

  assert.deepEqual(printed, [error]);
});

test("printError() says to log in again when the token is rejected", () => {
  printError(new HttpError({ status: 401, data: { error: "invalid_token" } }), false);

  assert.equal(printed.length, 1);
  assert.match(String(printed[0]), /Request failed with status code 401/);
  assert.match(String(printed[0]), /myges login/);
});

test("printError() adds nothing to the other HTTP errors", () => {
  printError(new HttpError({ status: 500, data: null }), false);

  assert.deepEqual(printed, ["Request failed with status code 500"]);
});

test("fail() prints the error and sets a non-zero exit code", () => {
  fail(new Error("boom"), false);

  assert.deepEqual(printed, ["boom"]);
  assert.equal(process.exitCode, 1);
});

test("errorHandler() sets a non-zero exit code when the action throws", async () => {
  await errorHandler(() => {
    throw new Error("boom");
  })();

  assert.deepEqual(printed, ["boom"]);
  assert.equal(process.exitCode, 1);
});

test("errorHandler() leaves the exit code alone when the action succeeds", async () => {
  await errorHandler(() => undefined)();

  assert.deepEqual(printed, []);
  assert.equal(process.exitCode, undefined);
});
