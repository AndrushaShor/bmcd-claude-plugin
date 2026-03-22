#!/usr/bin/env node
/**
 * PreToolUse hook: Branch Protection
 * Warns when committing directly to main/master branches.
 * Blocks force pushes to protected branches.
 *
 * Input: Claude Code PreToolUse JSON on stdin
 * Output: JSON with additionalContext or permissionDecision on stdout
 */

'use strict';

const { execSync } = require('child_process');

function getCurrentBranch() {
  try {
    return execSync('git rev-parse --abbrev-ref HEAD', {
      encoding: 'utf8',
      timeout: 5000,
      stdio: ['pipe', 'pipe', 'pipe']
    }).trim();
  } catch {
    return null;
  }
}

function main() {
  let raw = '';
  process.stdin.setEncoding('utf8');
  process.stdin.on('data', chunk => {
    if (raw.length < 1024 * 1024) {
      raw += chunk.substring(0, 1024 * 1024 - raw.length);
    }
  });

  process.stdin.on('end', () => {
    try {
      const input = JSON.parse(raw);
      const command = (input.tool_input || {}).command || '';

      if (!command) {
        process.exit(0);
        return;
      }

      const isGitCommit = /git\s+commit\b/.test(command);
      const isGitPush = /git\s+push\b/.test(command);

      if (!isGitCommit && !isGitPush) {
        process.exit(0);
        return;
      }

      const branch = getCurrentBranch();
      if (!branch) {
        process.exit(0);
        return;
      }

      const isProtectedBranch = /^(main|master|production|staging|release)$/.test(branch);

      // Block force push to protected branches
      if (isGitPush && isProtectedBranch && /--force\b/.test(command)) {
        process.stdout.write(JSON.stringify({
          hookSpecificOutput: {
            hookEventName: 'PreToolUse',
            permissionDecision: 'deny',
            permissionDecisionReason:
              `BLOCKED: Force pushing to '${branch}' is not allowed. ` +
              `Create a feature branch and use a pull request instead.`
          }
        }));
        process.exit(0);
        return;
      }

      // Warn when committing directly to protected branches
      if (isGitCommit && isProtectedBranch) {
        process.stdout.write(JSON.stringify({
          hookSpecificOutput: {
            hookEventName: 'PreToolUse',
            additionalContext:
              `⚠ BRANCH WARNING: You are committing directly to '${branch}'. ` +
              `Consider creating a feature branch and using a pull request for code review.`
          }
        }));
        process.exit(0);
        return;
      }

      // Warn when pushing to protected branches
      if (isGitPush && isProtectedBranch) {
        process.stdout.write(JSON.stringify({
          hookSpecificOutput: {
            hookEventName: 'PreToolUse',
            additionalContext:
              `⚠ BRANCH WARNING: Pushing directly to '${branch}'. ` +
              `Ensure your changes have been reviewed.`
          }
        }));
      }
    } catch (e) {
      process.stderr.write(`branch-protection error: ${e.message}\n`);
    }

    process.exit(0);
  });
}

main();
