// A broken glob can exit successfully without running tests. Floors only move up.
import { spawnSync } from "node:child_process";
import { ROOT } from "./paths.mjs";
const pnpm = process.env.npm_execpath;
if (!pnpm) throw new Error("Run via pnpm run check-tests");

const FLOORS = {
  "@iguess/ai-worker": 50,
  "@iguess/client": 81,
  "@iguess/game-server": 211,
};

const problems = [];
const counts = [];

for (const [pkg, floor] of Object.entries(FLOORS)) {
  // Run pnpm through Node so Windows needs no shell or .cmd launcher.
  const run = spawnSync(process.execPath, [pnpm, "--filter", pkg, "test"], {
    cwd: ROOT,
    encoding: "utf8",
    maxBuffer: 32 * 1024 * 1024,
  });
  const out = `${run.stdout ?? ""}${run.stderr ?? ""}`;
  if (run.status !== 0) {
    console.error(out);
    const reason = run.signal ?? run.status ?? run.error?.message;
    problems.push(`${pkg} test process failed (${reason}).`);
  }
  const pass = Number(out.match(/^.*# pass (\d+)$/m)?.[1] ?? NaN);
  const fail = Number(out.match(/^.*# fail (\d+)$/m)?.[1] ?? NaN);

  if (Number.isNaN(pass) || Number.isNaN(fail)) {
    problems.push(
      `${pkg} printed no test summary. Did its test script run at all?`,
    );
    continue;
  }
  counts.push(`${pkg} ${pass}`);
  if (fail > 0) problems.push(`${pkg} had ${fail} failing test(s).`);
  else if (pass < floor)
    problems.push(`${pkg} ran ${pass} tests, below its floor of ${floor}.`);
  else if (pass > floor)
    problems.push(`${pkg} now runs ${pass} tests. Raise its floor to ${pass}.`);
}

if (problems.length) {
  console.error("check-tests failed:");
  for (const p of problems) console.error(`  ${p}`);
  process.exit(1);
}
console.log(`check-tests: ${counts.join(", ")}`);
