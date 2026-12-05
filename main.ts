// Bitcoin Prediction Price Tomorrow — make.fun entry for
// "Bitcoin Prediction Price Tomorrow" (program/v1, Node 22+). Writes one
// short forecast to /output/entry.txt (or $MAKEFUN_OUTPUT_DIR /
// $MAKEFUN_OUTPUT): a specific Bitcoin price in USD for the close of
// December 6, 2026 — the day after entries close — plus a sentence or
// two of reasoning. Gate, per the kit's RULES.txt: UTF-8 text, 1 to 280
// characters, not only whitespace.
//
// The call, grounded in the market on the morning of December 5, 2026:
// Bitcoin crashed about 22% on Friday, from roughly $53,000 to an
// intraday low near $42,000, then bounced back toward $45,000. The
// $42,000 level held twice while forced liquidations flushed leverage,
// so the likeliest path into the December 6 close is an oversold bounce
// toward the mid-$40,000s rather than a straight continuation down.
// $46,500 sits between the bounce high and the realized-price area near
// $53,000: a bounce that stalls, not a full recovery. The falsifier is
// named in the text itself — a fresh break of $42,000 opens $39,000.

import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";

const FORECAST =
  "Bitcoin closes at $46,500 on December 6. After Friday's 22% crash to a $42,000 low, forced liquidations flushed leverage and the $42,000 level held twice, so an oversold bounce toward the mid-$40,000s is the likeliest path. Wrong if $42,000 breaks again - then $39,000 follows.";

const GATE = { minChars: 1, maxChars: 280 } as const;
const DEFAULT_OUTPUT = "/output/entry.txt";

// The judge scores a definite call first, so the program checks the
// forecast actually contains a specific dollar price, a date, and the
// falsifier — not just a vague direction.
const REQUIRED_PARTS = ["$46,500", "December 6", "$42,000", "$39,000"] as const;

function gateProblems(text: string): string[] {
  const problems: string[] = [];
  const chars = [...text];
  if (chars.length < GATE.minChars) problems.push("entry is empty");
  if (chars.length > GATE.maxChars) {
    problems.push(
      `entry is ${chars.length} characters, over the ${GATE.maxChars} limit`,
    );
  }
  if (text.trim().length === 0) problems.push("entry is only whitespace");
  for (const part of REQUIRED_PARTS) {
    if (!text.includes(part)) {
      problems.push(`entry is missing "${part}"`);
    }
  }
  // One short forecast, one line: no newline, no control characters.
  if (text.includes("\n") || text.includes("\r")) {
    problems.push("entry must be a single line");
  }
  // eslint-disable-next-line no-control-regex
  if (/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/.test(text)) {
    problems.push("entry contains control characters");
  }
  return problems;
}

// MAKEFUN_OUTPUT_DIR names the directory holding entry.txt;
// MAKEFUN_OUTPUT names the file itself when it ends in .txt, otherwise
// the directory; with neither, the grader's /output/entry.txt is used.
function outputPath(): string {
  const dirOverride = process.env.MAKEFUN_OUTPUT_DIR;
  if (dirOverride) return resolve(join(dirOverride, "entry.txt"));
  const override = process.env.MAKEFUN_OUTPUT;
  if (!override) return DEFAULT_OUTPUT;
  return override.endsWith(".txt")
    ? resolve(override)
    : resolve(join(override, "entry.txt"));
}

function main(): void {
  const problems = gateProblems(FORECAST);
  if (problems.length > 0) {
    for (const problem of problems) console.error(`gate failed: ${problem}`);
    process.exit(1);
  }
  const path = outputPath();
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, FORECAST, "utf8");
  // Read back what was written and re-check it: the file on disk is
  // what the grader reads, so it must pass the gate byte for byte.
  const roundTripped = readFileSync(path, "utf8");
  if (roundTripped !== FORECAST) {
    console.error("gate failed: read-back does not match the entry");
    process.exit(1);
  }
  // Byte-level check as well: the UTF-8 encoding must be exactly the
  // forecast's bytes, with no BOM and no extra bytes.
  const expectedBytes = Buffer.from(FORECAST, "utf8");
  const actualBytes = readFileSync(path);
  if (!actualBytes.equals(expectedBytes)) {
    console.error("gate failed: file bytes do not match the entry");
    process.exit(1);
  }
  const secondPass = gateProblems(roundTripped);
  if (secondPass.length > 0) {
    for (const problem of secondPass) {
      console.error(`gate failed on read-back: ${problem}`);
    }
    process.exit(1);
  }
  console.log(`wrote ${path} (${[...FORECAST].length} chars)`);
}

main();
