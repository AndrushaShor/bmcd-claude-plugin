#!/usr/bin/env node
/**
 * PostToolUse hook: Auto-Format on Save
 * Runs the project's formatter after Write/Edit operations.
 *
 * Detects and uses: prettier, biome, black, gofmt, rustfmt.
 * Falls back to no-op if no formatter is found.
 *
 * Input: Claude Code PostToolUse JSON on stdin
 * Output: JSON with additionalContext on stdout (format results)
 */

'use strict';

const { execSync, spawnSync } = require('child_process');
const path = require('path');
const fs = require('fs');

const FORMATTERS = {
  '.js':   ['prettier', 'biome'],
  '.jsx':  ['prettier', 'biome'],
  '.ts':   ['prettier', 'biome'],
  '.tsx':  ['prettier', 'biome'],
  '.json': ['prettier', 'biome'],
  '.css':  ['prettier'],
  '.scss': ['prettier'],
  '.html': ['prettier'],
  '.md':   ['prettier'],
  '.py':   ['black', 'ruff'],
  '.go':   ['gofmt'],
  '.rs':   ['rustfmt'],
};

function findCommand(name) {
  // Check node_modules/.bin first (local install)
  const localBin = path.join(process.cwd(), 'node_modules', '.bin', name);
  if (fs.existsSync(localBin)) return localBin;

  // Check if globally available
  try {
    execSync(`which ${name}`, { stdio: 'pipe', timeout: 3000 });
    return name;
  } catch {
    return null;
  }
}

function formatFile(filePath) {
  const ext = path.extname(filePath);
  const candidates = FORMATTERS[ext];

  if (!candidates) return null;

  for (const formatter of candidates) {
    const cmd = findCommand(formatter);
    if (!cmd) continue;

    try {
      let args;
      switch (formatter) {
        case 'prettier':
          args = [cmd, '--write', filePath];
          break;
        case 'biome':
          args = [cmd, 'check', '--write', filePath];
          break;
        case 'black':
          args = [cmd, '--quiet', filePath];
          break;
        case 'ruff':
          args = [cmd, 'format', filePath];
          break;
        case 'gofmt':
          args = [cmd, '-w', filePath];
          break;
        case 'rustfmt':
          args = [cmd, filePath];
          break;
        default:
          continue;
      }

      const result = spawnSync(args[0], args.slice(1), {
        timeout: 10000,
        stdio: 'pipe',
        cwd: process.cwd()
      });

      if (result.status === 0) {
        return formatter;
      }
      // If formatter fails, try next candidate
    } catch {
      continue;
    }
  }

  return null;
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
      const filePath = (input.tool_input || {}).file_path || '';

      if (!filePath || !fs.existsSync(filePath)) {
        process.exit(0);
        return;
      }

      const formatter = formatFile(filePath);
      if (formatter) {
        process.stdout.write(JSON.stringify({
          hookSpecificOutput: {
            hookEventName: 'PostToolUse',
            additionalContext: `Auto-formatted ${path.basename(filePath)} with ${formatter}.`
          }
        }));
      }
    } catch (e) {
      process.stderr.write(`auto-format error: ${e.message}\n`);
    }

    process.exit(0);
  });
}

main();
