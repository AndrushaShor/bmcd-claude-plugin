#!/usr/bin/env node
/**
 * PostToolUse hook: Debug Statement Detector
 * Scans modified files for debug statements that should not be committed.
 *
 * Language-aware: different patterns for JS/TS, Python, Go, Rust.
 * Avoids false positives: ignores test files, comments, and legitimate uses.
 *
 * Input: Claude Code PostToolUse JSON on stdin
 * Output: JSON with additionalContext on stdout
 */

'use strict';

const fs = require('fs');
const path = require('path');

const DEBUG_PATTERNS = {
  '.js':  [
    { pattern: /\bconsole\.(log|debug|trace)\s*\(/, name: 'console.log/debug/trace' },
    { pattern: /\bdebugger\b/, name: 'debugger statement' },
  ],
  '.jsx': [
    { pattern: /\bconsole\.(log|debug|trace)\s*\(/, name: 'console.log/debug/trace' },
    { pattern: /\bdebugger\b/, name: 'debugger statement' },
  ],
  '.ts':  [
    { pattern: /\bconsole\.(log|debug|trace)\s*\(/, name: 'console.log/debug/trace' },
    { pattern: /\bdebugger\b/, name: 'debugger statement' },
    { pattern: /\/\/\s*@ts-ignore\b/, name: '@ts-ignore (suppresses type errors)' },
    { pattern: /\/\/\s*@ts-nocheck\b/, name: '@ts-nocheck (disables type checking)' },
  ],
  '.tsx': [
    { pattern: /\bconsole\.(log|debug|trace)\s*\(/, name: 'console.log/debug/trace' },
    { pattern: /\bdebugger\b/, name: 'debugger statement' },
    { pattern: /\/\/\s*@ts-ignore\b/, name: '@ts-ignore' },
    { pattern: /\/\/\s*@ts-nocheck\b/, name: '@ts-nocheck' },
  ],
  '.py':  [
    { pattern: /\bbreakpoint\s*\(\)/, name: 'breakpoint()' },
    { pattern: /\bpdb\.set_trace\s*\(\)/, name: 'pdb.set_trace()' },
    { pattern: /\bimport\s+pdb\b/, name: 'import pdb' },
    { pattern: /\bimport\s+ipdb\b/, name: 'import ipdb' },
    { pattern: /\bprint\s*\(\s*f?['"](?:DEBUG|TRACE|>>>)/, name: 'debug print statement' },
    { pattern: /#\s*type:\s*ignore\b/, name: '# type: ignore (suppresses type checking)' },
    { pattern: /#\s*noqa\b/, name: '# noqa (suppresses linter)' },
  ],
  '.go':  [
    { pattern: /\bfmt\.Print(ln|f)?\s*\(.*(?:DEBUG|TRACE|TODO|FIXME|>>>)/i, name: 'debug print statement' },
    { pattern: /\bspew\.Dump\s*\(/, name: 'spew.Dump (debug)' },
    { pattern: /\/\/nolint\b/, name: '//nolint (suppresses linter)' },
  ],
  '.rs':  [
    { pattern: /\bdbg!\s*\(/, name: 'dbg! macro' },
    { pattern: /\bprintln!\s*\(\s*"(?:DEBUG|TRACE|>>>)/, name: 'debug println!' },
    { pattern: /#\[allow\(unused/, name: '#[allow(unused...)] (suppresses warnings)' },
  ],
};

// Skip these files entirely
const SKIP_PATTERNS = [
  /\.test\./,
  /\.spec\./,
  /test_.*\.py$/,
  /__tests__\//,
  /tests?\//,
  /\.stories\./,
  /\.storybook\//,
  /debug-detector\.js$/,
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
      const filePath = (input.tool_input || {}).file_path || '';

      if (!filePath || !fs.existsSync(filePath)) {
        process.exit(0);
        return;
      }

      // Skip test files
      if (SKIP_PATTERNS.some(p => p.test(filePath))) {
        process.exit(0);
        return;
      }

      const ext = path.extname(filePath);
      const patterns = DEBUG_PATTERNS[ext];

      if (!patterns) {
        process.exit(0);
        return;
      }

      const content = fs.readFileSync(filePath, 'utf8');
      const lines = content.split('\n');
      const findings = [];

      for (let i = 0; i < lines.length; i++) {
        const line = lines[i];

        // Skip comment-only lines
        if (/^\s*(\/\/|#|\/\*|\*)\s/.test(line) && !/(@ts-ignore|@ts-nocheck|type:\s*ignore|noqa|nolint)/.test(line)) {
          continue;
        }

        for (const { pattern, name } of patterns) {
          if (pattern.test(line)) {
            findings.push({ name, line: i + 1, text: line.trim().substring(0, 80) });
          }
        }
      }

      if (findings.length > 0) {
        const summary = findings.slice(0, 5) // Cap at 5 to avoid noise
          .map(f => `  Line ${f.line}: ${f.name} — ${f.text}`)
          .join('\n');

        const extra = findings.length > 5 ? `\n  ...and ${findings.length - 5} more` : '';

        process.stdout.write(JSON.stringify({
          hookSpecificOutput: {
            hookEventName: 'PostToolUse',
            additionalContext:
              `⚠ DEBUG STATEMENTS in ${path.basename(filePath)}:\n${summary}${extra}\n` +
              `Remove these before committing.`
          }
        }));
      }
    } catch (e) {
      process.stderr.write(`debug-detector error: ${e.message}\n`);
    }

    process.exit(0);
  });
}

main();
