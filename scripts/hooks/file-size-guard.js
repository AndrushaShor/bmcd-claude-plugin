#!/usr/bin/env node
/**
 * PostToolUse hook: File Size Guard
 * Warns when files exceed recommended size limits after write/edit.
 *
 * Thresholds:
 *   - 400 lines: warning (recommended max)
 *   - 800 lines: strong warning (absolute max)
 *
 * Input: Claude Code PostToolUse JSON on stdin
 * Output: JSON with additionalContext on stdout
 */

'use strict';

const fs = require('fs');
const path = require('path');

const WARNING_THRESHOLD = 400;
const HARD_THRESHOLD = 800;

// Files where size limits don't apply
const EXEMPT_PATTERNS = [
  /\.lock$/,
  /package-lock\.json$/,
  /yarn\.lock$/,
  /\.min\.(js|css)$/,
  /\.generated\./,
  /\.snap$/,
  /\.svg$/,
  /migrations?\//,
  /vendor\//,
  /node_modules\//,
];

// Only check source code files
const SOURCE_EXTENSIONS = new Set([
  '.js', '.jsx', '.ts', '.tsx', '.py', '.go', '.rs',
  '.java', '.kt', '.swift', '.rb', '.php', '.cs',
  '.c', '.cpp', '.h', '.hpp',
]);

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

      const ext = path.extname(filePath);
      if (!SOURCE_EXTENSIONS.has(ext)) {
        process.exit(0);
        return;
      }

      if (EXEMPT_PATTERNS.some(p => p.test(filePath))) {
        process.exit(0);
        return;
      }

      const content = fs.readFileSync(filePath, 'utf8');
      const lineCount = content.split('\n').length;

      if (lineCount > HARD_THRESHOLD) {
        process.stdout.write(JSON.stringify({
          hookSpecificOutput: {
            hookEventName: 'PostToolUse',
            additionalContext:
              `⚠ FILE TOO LARGE: ${path.basename(filePath)} has ${lineCount} lines ` +
              `(hard limit: ${HARD_THRESHOLD}). Split this file into smaller, focused modules. ` +
              `High cohesion, low coupling — each file should have one clear responsibility.`
          }
        }));
      } else if (lineCount > WARNING_THRESHOLD) {
        process.stdout.write(JSON.stringify({
          hookSpecificOutput: {
            hookEventName: 'PostToolUse',
            additionalContext:
              `File size note: ${path.basename(filePath)} has ${lineCount} lines ` +
              `(recommended max: ${WARNING_THRESHOLD}). Consider extracting utilities or splitting by domain.`
          }
        }));
      }
    } catch (e) {
      process.stderr.write(`file-size-guard error: ${e.message}\n`);
    }

    process.exit(0);
  });
}

main();
