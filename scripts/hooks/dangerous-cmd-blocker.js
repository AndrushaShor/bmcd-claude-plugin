#!/usr/bin/env node
/**
 * PreToolUse hook: Dangerous Command Blocker
 * Blocks destructive bash commands that could cause data loss or security issues.
 *
 * Blocks: rm -rf on critical paths, force push, hard reset, DROP/DELETE SQL,
 * piping remote scripts to shell, --no-verify, chmod 777, etc.
 *
 * Input: Claude Code PreToolUse JSON on stdin
 * Output: JSON with permissionDecision on stdout
 */

'use strict';

const BLOCKED_PATTERNS = [
  // Git destructive operations
  {
    pattern: /git\s+push\s+.*--force(?!\s*-with-lease)\b/,
    reason: 'Force push without --force-with-lease can overwrite others\' work. Use --force-with-lease instead.'
  },
  {
    pattern: /git\s+push\s+.*(?:origin\s+)?(?:main|master)\s+--force/,
    reason: 'Force pushing to main/master is extremely dangerous and can destroy the shared history.'
  },
  {
    pattern: /git\s+reset\s+--hard/,
    reason: 'git reset --hard discards all uncommitted changes permanently. Commit or stash first.'
  },
  {
    pattern: /git\s+clean\s+-[a-z]*f/,
    reason: 'git clean -f permanently deletes untracked files. Review with git clean -n first.'
  },
  {
    pattern: /git\s+checkout\s+\.\s*$/,
    reason: 'git checkout . discards all uncommitted changes. Commit or stash first.'
  },
  {
    pattern: /git\s+.*--no-verify/,
    reason: 'Bypassing git hooks is blocked. Fix the underlying issue that the hook is catching.'
  },
  {
    pattern: /git\s+.*--no-gpg-sign/,
    reason: 'Bypassing GPG signing is blocked. Configure your signing key properly.'
  },

  // Destructive file operations
  {
    pattern: /rm\s+-[a-z]*r[a-z]*f?\s+(?:\/|~|\$HOME|\$\(|`)/,
    reason: 'Recursive deletion from root, home, or variable paths is too dangerous. Be more specific.'
  },
  {
    pattern: /rm\s+-[a-z]*f[a-z]*\s+(?:\/|~)/,
    reason: 'Force-deleting from root or home directory is too dangerous.'
  },

  // Remote code execution
  {
    pattern: /curl\s+.*\|\s*(?:ba)?sh/,
    reason: 'Piping remote content directly to shell is a security risk. Download, review, then execute.'
  },
  {
    pattern: /wget\s+.*\|\s*(?:ba)?sh/,
    reason: 'Piping remote content directly to shell is a security risk. Download, review, then execute.'
  },
  {
    pattern: /curl\s+.*--output\s*-\s*\|\s*(?:ba)?sh/,
    reason: 'Piping remote content directly to shell is a security risk.'
  },

  // Dangerous SQL
  {
    pattern: /DROP\s+(?:TABLE|DATABASE|SCHEMA|INDEX)\b/i,
    reason: 'DROP operations are destructive and irreversible. Use migrations instead.'
  },
  {
    pattern: /DELETE\s+FROM\s+\w+\s*(?:;|$)/i,
    reason: 'DELETE without WHERE clause deletes all rows. Add a WHERE clause or use TRUNCATE intentionally.'
  },
  {
    pattern: /TRUNCATE\s+TABLE\b/i,
    reason: 'TRUNCATE removes all data from a table. This is irreversible.'
  },

  // Permission escalation
  {
    pattern: /chmod\s+777\b/,
    reason: 'chmod 777 makes files world-readable/writable/executable. Use specific permissions (e.g., 755 or 644).'
  },
  {
    pattern: /chmod\s+-R\s+777\b/,
    reason: 'Recursively setting 777 permissions is a serious security vulnerability.'
  },

  // Data exfiltration patterns
  {
    pattern: /curl\s+.*-X\s*POST.*(?:\.env|\.key|\.pem|credentials|secrets)/i,
    reason: 'Sending credential files via HTTP POST is blocked for security.'
  },

  // Package manager security
  {
    pattern: /npm\s+install\s+.*--ignore-scripts/,
    reason: 'Ignoring install scripts can mask malicious package behavior. Remove --ignore-scripts.'
  },
];

// Commands that should trigger a warning (additionalContext) but not block
const WARNING_PATTERNS = [
  {
    pattern: /git\s+push\s+--force-with-lease/,
    warning: 'Using --force-with-lease (safer than --force). Make sure you understand what you\'re overwriting.'
  },
  {
    pattern: /sudo\b/,
    warning: 'Running with sudo — ensure this is necessary and you understand the implications.'
  },
  {
    pattern: /npm\s+publish/,
    warning: 'Publishing a package — verify version, changelog, and that no secrets are included.'
  },
  {
    pattern: /docker\s+system\s+prune/,
    warning: 'Docker system prune will remove all unused containers, networks, and images.'
  },
];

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

      // Check for blocked patterns
      for (const { pattern, reason } of BLOCKED_PATTERNS) {
        if (pattern.test(command)) {
          process.stdout.write(JSON.stringify({
            hookSpecificOutput: {
              hookEventName: 'PreToolUse',
              permissionDecision: 'deny',
              permissionDecisionReason: `BLOCKED: ${reason}\nCommand: ${command.substring(0, 200)}`
            }
          }));
          process.exit(0);
          return;
        }
      }

      // Check for warning patterns
      const warnings = [];
      for (const { pattern, warning } of WARNING_PATTERNS) {
        if (pattern.test(command)) {
          warnings.push(warning);
        }
      }

      if (warnings.length > 0) {
        process.stdout.write(JSON.stringify({
          hookSpecificOutput: {
            hookEventName: 'PreToolUse',
            additionalContext: `⚠ ${warnings.join(' | ')}`
          }
        }));
      }
    } catch (e) {
      process.stderr.write(`dangerous-cmd-blocker error: ${e.message}\n`);
    }

    process.exit(0);
  });
}

main();
