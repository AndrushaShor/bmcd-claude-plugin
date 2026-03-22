#!/usr/bin/env node
/**
 * Stop hook: Session Guard
 * Runs end-of-response checks to ensure code quality before session ends.
 *
 * Checks:
 *   1. Uncommitted changes exist — remind to test and commit
 *   2. Modified files have debug statements — warn to remove
 *   3. Test suite status (if tests were recently modified)
 *
 * Input: Claude Code Stop JSON on stdin
 * Output: JSON with decision or additionalContext on stdout
 */

'use strict';

const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');

function run(cmd) {
  try {
    return execSync(cmd, { encoding: 'utf8', timeout: 10000, stdio: ['pipe', 'pipe', 'pipe'] }).trim();
  } catch {
    return '';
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
      const warnings = [];

      // Check for uncommitted changes
      const gitStatus = run('git status --porcelain');
      if (gitStatus) {
        const modifiedFiles = gitStatus.split('\n')
          .filter(line => /\.(ts|tsx|js|jsx|py|go|rs|java|kt)$/.test(line))
          .map(line => line.trim());

        if (modifiedFiles.length > 0) {
          warnings.push(
            `UNCOMMITTED CHANGES: ${modifiedFiles.length} source file(s) modified. ` +
            `Run tests and review before committing.`
          );
        }
      }

      // Check if tests were modified but not run
      const recentlyModified = run('git diff --name-only HEAD 2>/dev/null || git diff --name-only');
      if (recentlyModified) {
        const testFiles = recentlyModified.split('\n')
          .filter(f => /\.(test|spec)\.(ts|tsx|js|jsx)$/.test(f) || /^test_.*\.py$/.test(path.basename(f)));

        const sourceFiles = recentlyModified.split('\n')
          .filter(f => /\.(ts|tsx|js|jsx|py|go|rs)$/.test(f) && !/\.(test|spec)\./.test(f) && !/^test_/.test(path.basename(f)));

        if (sourceFiles.length > 0 && testFiles.length === 0) {
          warnings.push(
            `NO TEST CHANGES: ${sourceFiles.length} source file(s) modified but no test files changed. ` +
            `Ensure tests cover the changes (TDD: write tests first).`
          );
        }
      }

      // Check for debug statements in modified files
      const diffFiles = run('git diff --name-only HEAD 2>/dev/null || git diff --name-only --cached');
      if (diffFiles) {
        const debugPatterns = [
          { ext: /\.(js|jsx|ts|tsx)$/, pattern: /\bconsole\.(log|debug|trace)\s*\(|\bdebugger\b/ },
          { ext: /\.py$/, pattern: /\bbreakpoint\s*\(\)|\bpdb\.set_trace\s*\(\)|\bimport\s+pdb\b/ },
          { ext: /\.go$/, pattern: /\bfmt\.Print(ln|f)?\s*\(.*(?:DEBUG|TRACE|TODO)/i },
          { ext: /\.rs$/, pattern: /\bdbg!\s*\(/ },
        ];

        const filesWithDebug = [];
        for (const filePath of diffFiles.split('\n')) {
          if (!filePath || !fs.existsSync(filePath)) continue;

          for (const { ext, pattern } of debugPatterns) {
            if (ext.test(filePath)) {
              try {
                const content = fs.readFileSync(filePath, 'utf8');
                if (pattern.test(content)) {
                  filesWithDebug.push(path.basename(filePath));
                }
              } catch {
                // skip unreadable files
              }
              break;
            }
          }
        }

        if (filesWithDebug.length > 0) {
          warnings.push(
            `DEBUG STATEMENTS: Found debug code in ${filesWithDebug.join(', ')}. ` +
            `Remove before committing.`
          );
        }
      }

      // Check if we're on a protected branch
      const branch = run('git rev-parse --abbrev-ref HEAD');
      if (/^(main|master|production)$/.test(branch) && gitStatus) {
        warnings.push(
          `BRANCH WARNING: Working directly on '${branch}' with uncommitted changes. ` +
          `Consider creating a feature branch.`
        );
      }

      if (warnings.length > 0) {
        process.stdout.write(JSON.stringify({
          hookSpecificOutput: {
            hookEventName: 'Stop',
            additionalContext: '⚠ SESSION GUARD:\n' + warnings.map(w => `• ${w}`).join('\n')
          }
        }));
      }
    } catch (e) {
      process.stderr.write(`session-guard error: ${e.message}\n`);
    }

    process.exit(0);
  });
}

main();
