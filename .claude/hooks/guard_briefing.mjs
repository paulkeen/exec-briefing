#!/usr/bin/env node
// PreToolUse guard. The prompt is the product, so an edit to server/src/briefing.ts
// must arrive with a test in the same turn. Exit 2 blocks the tool call and shows
// stderr to the agent; exit 1 would only log and let the edit through.
import { execSync } from 'node:child_process';

const GUARDED = 'server/src/briefing.ts';
const TEST_HINT = /(^|\/)server\/tests\/.*\.test\.ts$/;

let payload = '';
process.stdin.setEncoding('utf8');
for await (const chunk of process.stdin) payload += chunk;

let input;
try {
  input = JSON.parse(payload || '{}');
} catch {
  process.exit(0); // never block on a payload we cannot read
}

const target = String(input?.tool_input?.file_path ?? '');
if (!target.replace(/\\/g, '/').endsWith(GUARDED)) process.exit(0);

// The guard compares the working tree against the last commit, so it needs a
// baseline. In a repo with no commits yet, everything looks changed and the guard
// would wave every edit through — say so out loud instead of pretending to work.
try {
  execSync('git rev-parse --verify HEAD', { stdio: 'ignore' });
} catch {
  process.stderr.write(
    'guard_briefing: no commit yet, so there is nothing to diff against.\n' +
      'Run `git add -A && git commit -m "start"` to arm this guardrail.\n',
  );
  process.exit(0);
}

let changed = '';
try {
  changed = execSync('git status --porcelain', { encoding: 'utf8' });
} catch {
  process.exit(0); // not a git repo — nothing to compare against
}

const testTouched = changed
  .split('\n')
  .map((line) => line.slice(3).trim())
  .some((path) => TEST_HINT.test(path));

if (testTouched) process.exit(0);

process.stderr.write(
  `BLOCKED: ${GUARDED} holds the system prompt and the digest — the product.\n` +
    `CLAUDE.md: never change it without adding or updating a test.\n\n` +
    `Do this instead: change or add the assertion in server/tests/briefing.test.ts\n` +
    `first (run it, watch it fail), then edit ${GUARDED} and make it pass.\n`,
);
process.exit(2);
