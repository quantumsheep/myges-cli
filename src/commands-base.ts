import { Command } from "commander";
import { HttpError } from "@/ges-api.js";
import { pkg } from "@/package-info.js";

export interface GlobalCommandOptions {
  debug?: boolean;
}

export function init() {
  const program = new Command()
    .version(pkg.version)
    .allowExcessArguments()
    .option("-d, --debug", "debug mode")
    .on("option:debug", () => {
      process.env.DEBUG = "true";
    });

  program.action(() => program.help());

  return program;
}

/** Prints an error: the full error in debug mode, else only its message. */
export function printError(e: unknown, debug = !!process.env.DEBUG) {
  if (debug) {
    console.error(e);
  } else if (e instanceof HttpError && e.response.status === 401) {
    console.error(`${e.message}: your session is no longer valid, sign in again. (myges login)`);
  } else {
    console.error(e instanceof Error ? e.message : e);
  }
}

/** Prints the error that stopped a command and makes the process exit with 1. */
export function fail(e: unknown, debug?: boolean) {
  printError(e, debug);
  process.exitCode = 1;
}

export function errorHandler<A extends unknown[]>(action: (...args: A) => void | Promise<void>) {
  return async (...args: A) => {
    try {
      await action(...args);
    } catch (e) {
      fail(e);
    }
  };
}
